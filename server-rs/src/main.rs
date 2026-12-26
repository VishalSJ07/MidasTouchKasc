mod auth;
mod exports;
mod schema;

use auth::{
    create_admin_session_token, extract_admin_token, verify_admin_passcode,
    verify_admin_session_token, AdminAuthRecord, SESSION_TTL_SECS,
};
use axum::{
    extract::{Path as AxumPath, Query, Request, State},
    http::{header, HeaderMap, HeaderValue, Method, StatusCode},
    middleware::{self, Next},
    response::{Html, IntoResponse, Response},
    routing::{delete, get, post},
    Json, Router,
};
use exports::{
    build_event_export_sheet_meta, build_master_exports, build_single_event_export_payload,
    export_file_path, infer_study_level, normalize_gender, read_manifest, safe_unlink_export,
    write_manifest, EventRecord, ExportSheetMeta, RegistrationRecord,
};
use percent_encoding::{utf8_percent_encode, NON_ALPHANUMERIC};
use rand::Rng;
use serde::Deserialize;
use serde_json::{json, Value};
use std::{
    collections::{HashMap, HashSet},
    env,
    net::SocketAddr,
    path::{Path, PathBuf},
    sync::Arc,
};
use tokio::{fs, sync::Mutex};
use tower_http::{
    compression::CompressionLayer,
    cors::{Any, CorsLayer},
    services::ServeDir,
    set_header::SetResponseHeaderLayer,
};

struct AppState {
    data_dir: PathBuf,
    events_file: PathBuf,
    registrations_file: PathBuf,
    admin_auth_file: PathBuf,
    exports_dir: PathBuf,
    manifest_file: PathBuf,
    /// Serializes JSON + per-event export writes to prevent lost updates.
    io_lock: Mutex<()>,
}

impl AppState {
    fn new(data_dir: PathBuf) -> Self {
        let exports_dir = data_dir.join("exports");
        Self {
            events_file: data_dir.join("events.json"),
            registrations_file: data_dir.join("registrations.json"),
            admin_auth_file: data_dir.join("admin-auth.json"),
            manifest_file: exports_dir.join("manifest.json"),
            exports_dir,
            data_dir,
            io_lock: Mutex::new(()),
        }
    }

    async fn read_events(&self) -> Vec<EventRecord> {
        read_json_vec(&self.events_file).await
    }

    async fn write_events(&self, events: &[EventRecord]) -> Result<(), String> {
        write_json(&self.events_file, events).await
    }

    async fn read_registrations(&self) -> Vec<RegistrationRecord> {
        read_json_vec(&self.registrations_file).await
    }

    async fn write_registrations(&self, regs: &[RegistrationRecord]) -> Result<(), String> {
        write_json(&self.registrations_file, regs).await
    }

    async fn read_admin_auth(&self) -> Result<AdminAuthRecord, String> {
        let raw = fs::read_to_string(&self.admin_auth_file)
            .await
            .map_err(|e| format!("Failed reading admin auth file: {e}"))?;
        serde_json::from_str(&raw).map_err(|e| format!("Failed parsing admin auth file: {e}"))
    }

    async fn is_authenticated(&self, headers: &HeaderMap) -> bool {
        let Some(token) = extract_admin_token(headers) else {
            return false;
        };
        let Ok(record) = self.read_admin_auth().await else {
            return false;
        };
        verify_admin_session_token(&token, &record.session_secret)
    }

    async fn sync_event_exports_unlocked(&self, event_id: &str) -> Option<exports::SingleEventExportPayload> {
        let events = self.read_events().await;
        let event = events.iter().find(|e| e.id == event_id)?;
        let regs = self.read_registrations().await;
        let (payload, entry) = build_single_event_export_payload(event, &regs);

        let _ = fs::create_dir_all(&self.exports_dir).await;
        let mut manifest = read_manifest(&self.manifest_file).await;
        if let Some(prev) = manifest.get(&event.id) {
            if prev.csv_filename != payload.schema.csv_filename {
                safe_unlink_export(&self.exports_dir, &prev.csv_filename).await;
            }
            if prev.excel_filename != payload.schema.excel_filename {
                safe_unlink_export(&self.exports_dir, &prev.excel_filename).await;
            }
        }

        let _ = fs::write(
            export_file_path(&self.exports_dir, &payload.schema.csv_filename),
            &payload.csv_content,
        )
        .await;
        let _ = fs::write(
            export_file_path(&self.exports_dir, &payload.schema.excel_filename),
            &payload.excel_content,
        )
        .await;

        manifest.insert(event.id.clone(), entry);
        write_manifest(&self.exports_dir, &self.manifest_file, &manifest).await;
        Some(payload)
    }

    async fn remove_event_exports_unlocked(&self, event_id: &str) {
        let mut manifest = read_manifest(&self.manifest_file).await;
        if let Some(entry) = manifest.remove(event_id) {
            safe_unlink_export(&self.exports_dir, &entry.csv_filename).await;
            safe_unlink_export(&self.exports_dir, &entry.excel_filename).await;
            write_manifest(&self.exports_dir, &self.manifest_file, &manifest).await;
        }
    }

    async fn sync_all_event_exports(&self) {
        let _guard = self.io_lock.lock().await;
        let _ = fs::create_dir_all(&self.data_dir).await;
        let _ = fs::create_dir_all(&self.exports_dir).await;
        let events = self.read_events().await;
        let active_ids: HashSet<String> = events.iter().map(|e| e.id.clone()).collect();
        for ev in &events {
            let _ = self.sync_event_exports_unlocked(&ev.id).await;
        }
        let mut manifest = read_manifest(&self.manifest_file).await;
        let stale_ids: Vec<String> = manifest
            .keys()
            .filter(|id| !active_ids.contains(*id))
            .cloned()
            .collect();
        if !stale_ids.is_empty() {
            for id in stale_ids {
                if let Some(entry) = manifest.remove(&id) {
                    safe_unlink_export(&self.exports_dir, &entry.csv_filename).await;
                    safe_unlink_export(&self.exports_dir, &entry.excel_filename).await;
                }
            }
            write_manifest(&self.exports_dir, &self.manifest_file, &manifest).await;
        }
    }
}

async fn read_json_vec<T: for<'de> Deserialize<'de>>(path: &Path) -> Vec<T> {
    match fs::read_to_string(path).await {
        Ok(raw) => match serde_json::from_str(&raw) {
            Ok(data) => data,
            Err(err) => {
                eprintln!("Failed to parse JSON file {}: {err}", path.display());
                Vec::new()
            }
        },
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => {
            let _ = fs::write(path, "[]").await;
            Vec::new()
        }
        Err(e) => {
            eprintln!("Failed to read JSON file {}: {e}", path.display());
            Vec::new()
        }
    }
}

async fn write_json<T: serde::Serialize + ?Sized>(path: &Path, data: &T) -> Result<(), String> {
    let serialized = serde_json::to_string_pretty(data).map_err(|e| e.to_string())?;
    fs::write(path, serialized).await.map_err(|e| e.to_string())
}

fn generate_ticket_id() -> String {
    const CHARS: &[u8] = b"ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let mut rng = rand::thread_rng();
    let suffix: String = (0..4)
        .map(|_| CHARS[rng.gen_range(0..CHARS.len())] as char)
        .collect();
    format!("MIDAS-2027-{suffix}")
}

fn random_hex(len_bytes: usize) -> String {
    let mut buf = vec![0u8; len_bytes];
    rand::thread_rng().fill(&mut buf[..]);
    hex::encode(buf)
}

fn unauthorized() -> Response {
    (
        StatusCode::UNAUTHORIZED,
        Json(json!({ "success": false, "message": "Administrator authentication required" })),
    )
        .into_response()
}

fn bad_request(message: &str) -> Response {
    (
        StatusCode::BAD_REQUEST,
        Json(json!({ "success": false, "message": message })),
    )
        .into_response()
}

fn not_found(message: &str) -> Response {
    (
        StatusCode::NOT_FOUND,
        Json(json!({ "success": false, "message": message })),
    )
        .into_response()
}

fn attachment_response(content_type: &str, filename: &str, body: String) -> Response {
    let mut res = (StatusCode::OK, body).into_response();
    if let Ok(v) = HeaderValue::from_str(content_type) {
        res.headers_mut().insert(header::CONTENT_TYPE, v);
    }
    if let Ok(v) = HeaderValue::from_str(&format!("attachment; filename=\"{filename}\"")) {
        res.headers_mut().insert(header::CONTENT_DISPOSITION, v);
    }
    res
}

// ---- Middleware: smart caching for blazing mobile/desktop reloads ----
async fn cache_control_middleware(req: Request, next: Next) -> Response {
    let path = req.uri().path().to_string();
    let mut res = next.run(req).await;

    let cache_val = if path.starts_with("/api/") {
        "no-store"
    } else if path.starts_with("/assets/") {
        "public, max-age=31536000, immutable"
    } else if path.ends_with(".webp")
        || path.ends_with(".svg")
        || path.ends_with(".webmanifest")
    {
        "public, max-age=604800"
    } else {
        "no-cache"
    };

    res.headers_mut()
        .insert(header::CACHE_CONTROL, HeaderValue::from_static(cache_val));
    res
}

// ---- Auth Handlers ----
#[derive(Deserialize)]
struct LoginBody {
    passcode: Option<String>,
}

async fn admin_login(State(state): State<Arc<AppState>>, Json(body): Json<LoginBody>) -> Response {
    let passcode = body.passcode.unwrap_or_default();
    let Ok(record) = state.read_admin_auth().await else {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "success": false, "message": "Failed to authenticate administrator" })),
        )
            .into_response();
    };
    if !verify_admin_passcode(&passcode, &record) {
        return (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "success": false, "message": "Invalid administrator passcode." })),
        )
            .into_response();
    }

    let token = create_admin_session_token(&record.session_secret);
    let encoded = utf8_percent_encode(&token, NON_ALPHANUMERIC).to_string();
    let cookie = format!(
        "midas_admin_session={encoded}; HttpOnly; SameSite=Lax; Path=/; Max-Age={SESSION_TTL_SECS}"
    );
    let mut res = (StatusCode::OK, Json(json!({ "success": true, "token": token }))).into_response();
    if let Ok(v) = HeaderValue::from_str(&cookie) {
        res.headers_mut().insert(header::SET_COOKIE, v);
    }
    res
}

async fn admin_session(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    if state.is_authenticated(&headers).await {
        (StatusCode::OK, Json(json!({ "success": true, "authenticated": true }))).into_response()
    } else {
        (
            StatusCode::UNAUTHORIZED,
            Json(json!({ "success": false, "authenticated": false })),
        )
            .into_response()
    }
}

async fn admin_logout() -> Response {
    let mut res = (StatusCode::OK, Json(json!({ "success": true }))).into_response();
    res.headers_mut().insert(
        header::SET_COOKIE,
        HeaderValue::from_static("midas_admin_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0"),
    );
    res
}

// ---- Events Handlers ----
async fn get_events(State(state): State<Arc<AppState>>) -> Response {
    let events = state.read_events().await;
    let regs = state.read_registrations().await;
    let manifest = read_manifest(&state.manifest_file).await;

    let mut counts: HashMap<String, usize> = HashMap::new();
    let mut has_college: HashSet<String> = HashSet::new();
    for r in &regs {
        let non_empty_col = !r.college.trim().is_empty();
        for ev_id in &r.events {
            *counts.entry(ev_id.clone()).or_insert(0) += 1;
            if non_empty_col {
                has_college.insert(ev_id.clone());
            }
        }
    }

    let enriched: Vec<Value> = events
        .iter()
        .map(|ev| {
            let reg_count = *counts.get(&ev.id).unwrap_or(&0);
            let max = ev.max_seats.max(1);
            let avail = max.saturating_sub(reg_count as u32);
            let fill_pct = ((reg_count as f64 / max as f64) * 100.0)
                .round()
                .clamp(0.0, 100.0) as u32;
            let export_sheet: ExportSheetMeta =
                build_event_export_sheet_meta(ev, manifest.get(&ev.id), has_college.contains(&ev.id));

            let mut val = serde_json::to_value(ev).unwrap_or(json!({}));
            if let Some(obj) = val.as_object_mut() {
                obj.insert("registeredCount".to_string(), json!(reg_count));
                obj.insert("availableSeats".to_string(), json!(avail));
                obj.insert("fillPercentage".to_string(), json!(fill_pct));
                obj.insert("isFull".to_string(), json!(reg_count as u32 >= max));
                obj.insert("exportSheet".to_string(), serde_json::to_value(export_sheet).unwrap_or(json!(null)));
            }
            val
        })
        .collect();

    Json(json!({ "success": true, "events": enriched })).into_response()
}

async fn get_event_by_id(
    State(state): State<Arc<AppState>>,
    AxumPath(id): AxumPath<String>,
) -> Response {
    let events = state.read_events().await;
    let Some(ev) = events.iter().find(|e| e.id == id) else {
        return not_found("Event not found");
    };
    let regs = state.read_registrations().await;
    let event_regs: Vec<&RegistrationRecord> = regs
        .iter()
        .filter(|r| r.events.iter().any(|eid| eid == &ev.id))
        .collect();

    let mut val = serde_json::to_value(ev).unwrap_or(json!({}));
    if let Some(obj) = val.as_object_mut() {
        obj.insert("registeredCount".to_string(), json!(event_regs.len()));
        obj.insert("registrations".to_string(), json!(event_regs));
    }
    Json(json!({ "success": true, "event": val })).into_response()
}

fn clean_rules(val: Option<&Value>, fallback: Vec<String>) -> Vec<String> {
    match val.and_then(|v| v.as_array()) {
        Some(arr) => arr
            .iter()
            .filter_map(|v| v.as_str())
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect(),
        None => fallback,
    }
}

fn str_or(val: Option<&Value>, fallback: &str) -> String {
    val.and_then(|v| v.as_str())
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| fallback.to_string())
}

fn str_allow_empty(val: Option<&Value>, fallback: &str) -> String {
    match val.and_then(|v| v.as_str()) {
        Some(s) => s.trim().to_string(),
        None => fallback.to_string(),
    }
}

async fn create_event(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Json(body): Json<Value>,
) -> Response {
    if !state.is_authenticated(&headers).await {
        return unauthorized();
    }
    let name = body
        .get("name")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .trim()
        .to_string();
    if name.is_empty() {
        return bad_request("Event name is required");
    }

    let _guard = state.io_lock.lock().await;
    let mut events = state.read_events().await;
    let next_num = events.iter().map(|e| e.event_number).max().unwrap_or(0) + 1;
    let max_seats = body
        .get("maxSeats")
        .and_then(|v| v.as_f64())
        .map(|n| n.round().clamp(1.0, 5000.0) as u32)
        .unwrap_or(50);

    let new_event = EventRecord {
        id: format!("event-{}", chrono::Utc::now().timestamp_millis()),
        event_number: next_num,
        name: name.clone(),
        category: str_or(body.get("category"), "General"),
        tagline: str_allow_empty(body.get("tagline"), ""),
        description: str_allow_empty(body.get("description"), ""),
        date: str_or(body.get("date"), "March 2027"),
        time: str_or(body.get("time"), "10:00 AM"),
        venue: str_or(body.get("venue"), "KASC Campus, Coimbatore"),
        team_type: str_or(body.get("teamType"), "Individual"),
        max_seats,
        prize_pool: str_or(body.get("prizePool"), "Trophies + Certificates"),
        rules: clean_rules(body.get("rules"), Vec::new()),
        coordinator_name: str_allow_empty(body.get("coordinatorName"), ""),
        coordinator_contact: str_allow_empty(body.get("coordinatorContact"), ""),
    };
    let created_id = new_event.id.clone();
    events.push(new_event.clone());
    if let Err(e) = state.write_events(&events).await {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "success": false, "message": e })),
        )
            .into_response();
    }
    let synced = state.sync_event_exports_unlocked(&created_id).await;

    (
        StatusCode::CREATED,
        Json(json!({
            "success": true,
            "message": format!("Event \"{name}\" created with tailored CSV & Excel sheets."),
            "event": new_event,
            "exportSheet": synced.map(|s| s.export_sheet),
        })),
    )
        .into_response()
}

async fn update_event(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    AxumPath(id): AxumPath<String>,
    Json(body): Json<Value>,
) -> Response {
    if !state.is_authenticated(&headers).await {
        return unauthorized();
    }
    let _guard = state.io_lock.lock().await;
    let mut events = state.read_events().await;
    let Some(idx) = events.iter().position(|e| e.id == id) else {
        return not_found("Event not found");
    };

    let existing = events[idx].clone();
    let next_name = if body.get("name").is_some() {
        let trimmed = body
            .get("name")
            .and_then(|v| v.as_str())
            .unwrap_or("")
            .trim()
            .to_string();
        if trimmed.is_empty() {
            return bad_request("Event name is required");
        }
        trimmed
    } else {
        existing.name.clone()
    };

    let max_seats = body
        .get("maxSeats")
        .and_then(|v| v.as_f64())
        .map(|n| n.round().clamp(1.0, 5000.0) as u32)
        .unwrap_or(existing.max_seats);

    let updated = EventRecord {
        id: existing.id.clone(),
        event_number: existing.event_number,
        name: next_name,
        category: if body.get("category").is_some() {
            str_or(body.get("category"), "General")
        } else {
            existing.category
        },
        tagline: str_allow_empty(body.get("tagline"), &existing.tagline),
        description: str_allow_empty(body.get("description"), &existing.description),
        date: if body.get("date").is_some() {
            str_or(body.get("date"), &existing.date)
        } else {
            existing.date
        },
        time: if body.get("time").is_some() {
            str_or(body.get("time"), &existing.time)
        } else {
            existing.time
        },
        venue: if body.get("venue").is_some() {
            str_or(body.get("venue"), &existing.venue)
        } else {
            existing.venue
        },
        team_type: if body.get("teamType").is_some() {
            str_or(body.get("teamType"), &existing.team_type)
        } else {
            existing.team_type
        },
        max_seats,
        prize_pool: if body.get("prizePool").is_some() {
            str_or(body.get("prizePool"), &existing.prize_pool)
        } else {
            existing.prize_pool
        },
        rules: clean_rules(body.get("rules"), existing.rules),
        coordinator_name: str_allow_empty(body.get("coordinatorName"), &existing.coordinator_name),
        coordinator_contact: str_allow_empty(
            body.get("coordinatorContact"),
            &existing.coordinator_contact,
        ),
    };

    events[idx] = updated.clone();
    if let Err(e) = state.write_events(&events).await {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "success": false, "message": e })),
        )
            .into_response();
    }
    let synced = state.sync_event_exports_unlocked(&updated.id).await;

    Json(json!({
        "success": true,
        "message": format!("Event #{} \"{}\" updated and its CSV/Excel sheet refreshed.", updated.event_number, updated.name),
        "event": updated,
        "exportSheet": synced.map(|s| s.export_sheet),
    }))
    .into_response()
}

async fn delete_event(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    AxumPath(id): AxumPath<String>,
) -> Response {
    if !state.is_authenticated(&headers).await {
        return unauthorized();
    }
    let _guard = state.io_lock.lock().await;
    let mut events = state.read_events().await;
    let Some(idx) = events.iter().position(|e| e.id == id) else {
        return not_found("Event not found");
    };
    let removed = events.remove(idx);
    if let Err(e) = state.write_events(&events).await {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "success": false, "message": e })),
        )
            .into_response();
    }

    let mut regs = state.read_registrations().await;
    let mut affected = 0usize;
    for r in &mut regs {
        let before = r.events.len();
        r.events.retain(|eid| eid != &removed.id);
        if r.events.len() != before {
            affected += 1;
        }
    }
    if affected > 0 {
        let _ = state.write_registrations(&regs).await;
    }
    state.remove_event_exports_unlocked(&removed.id).await;

    let msg = if affected > 0 {
        format!(
            "Event \"{}\" deleted ({affected} registration{} updated).",
            removed.name,
            if affected == 1 { "" } else { "s" }
        )
    } else {
        format!("Event \"{}\" deleted and its export sheets removed.", removed.name)
    };
    Json(json!({
        "success": true,
        "message": msg,
        "affectedRegistrations": affected,
        "deletedEventId": removed.id,
    }))
    .into_response()
}

async fn export_single_event_csv(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    AxumPath(id): AxumPath<String>,
) -> Response {
    if !state.is_authenticated(&headers).await {
        return unauthorized();
    }
    let _guard = state.io_lock.lock().await;
    let Some(synced) = state.sync_event_exports_unlocked(&id).await else {
        return not_found("Event not found");
    };
    attachment_response(
        "text/csv; charset=utf-8",
        &synced.schema.csv_filename,
        synced.csv_content,
    )
}

async fn export_single_event_excel(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    AxumPath(id): AxumPath<String>,
) -> Response {
    if !state.is_authenticated(&headers).await {
        return unauthorized();
    }
    let _guard = state.io_lock.lock().await;
    let Some(synced) = state.sync_event_exports_unlocked(&id).await else {
        return not_found("Event not found");
    };
    attachment_response(
        "application/vnd.ms-excel; charset=utf-8",
        &synced.schema.excel_filename,
        synced.excel_content,
    )
}

async fn exports_index(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    if !state.is_authenticated(&headers).await {
        return unauthorized();
    }
    let events = state.read_events().await;
    let regs = state.read_registrations().await;
    let manifest = read_manifest(&state.manifest_file).await;

    let mut sheets = Vec::with_capacity(events.len());
    for ev in &events {
        let ev_regs: Vec<&RegistrationRecord> = regs
            .iter()
            .filter(|r| r.events.iter().any(|id| id == &ev.id))
            .collect();
        let has_col = ev_regs.iter().any(|r| !r.college.trim().is_empty());
        let meta = build_event_export_sheet_meta(ev, manifest.get(&ev.id), has_col);

        let csv_meta = fs::metadata(export_file_path(&state.exports_dir, &meta.csv_filename)).await;
        let xls_meta = fs::metadata(export_file_path(&state.exports_dir, &meta.excel_filename)).await;

        let mut val = serde_json::to_value(&meta).unwrap_or(json!({}));
        if let Some(obj) = val.as_object_mut() {
            obj.insert("eventId".to_string(), json!(ev.id));
            obj.insert("eventNumber".to_string(), json!(ev.event_number));
            obj.insert("eventName".to_string(), json!(ev.name));
            obj.insert("category".to_string(), json!(ev.category));
            obj.insert("description".to_string(), json!(ev.description));
            obj.insert("teamType".to_string(), json!(ev.team_type));
            obj.insert("registeredCount".to_string(), json!(ev_regs.len()));
            obj.insert("maxSeats".to_string(), json!(ev.max_seats.max(1)));
            obj.insert("csvExists".to_string(), json!(csv_meta.is_ok()));
            obj.insert("excelExists".to_string(), json!(xls_meta.is_ok()));
            obj.insert("csvSizeBytes".to_string(), json!(csv_meta.map(|m| m.len()).unwrap_or(0)));
            obj.insert("excelSizeBytes".to_string(), json!(xls_meta.map(|m| m.len()).unwrap_or(0)));
        }
        sheets.push(val);
    }

    Json(json!({ "success": true, "sheets": sheets })).into_response()
}

// ---- Registration & Analytics Handlers ----
async fn register_attendee(State(state): State<Arc<AppState>>, Json(body): Json<Value>) -> Response {
    let full_name = str_allow_empty(body.get("fullName"), "");
    let gender = normalize_gender(&str_allow_empty(body.get("gender"), ""));
    let email = str_allow_empty(body.get("email"), "").to_lowercase();
    let phone = str_allow_empty(body.get("phone"), "");
    let college = str_allow_empty(body.get("college"), "");
    let year_or_role = str_allow_empty(body.get("yearOrRole"), "");
    let explicit_level = str_allow_empty(body.get("studyLevel"), "");
    let department = str_allow_empty(body.get("department"), "");
    let team_name = str_allow_empty(body.get("teamName"), "");
    let accepted_rules = body.get("acceptedRules").and_then(|v| v.as_bool()).unwrap_or(false);

    let selected_ids: Vec<String> = body
        .get("events")
        .and_then(|v| v.as_array())
        .map(|arr| {
            arr.iter()
                .filter_map(|v| v.as_str())
                .map(|s| s.trim().to_string())
                .filter(|s| !s.is_empty())
                .collect()
        })
        .unwrap_or_default();

    if full_name.is_empty() {
        return bad_request("Name is required");
    }
    if gender.is_empty() {
        return bad_request("Please select Gender (M / F)");
    }
    if email.is_empty() || !email.contains('@') {
        return bad_request("Valid email address is required");
    }
    if phone.is_empty() {
        return bad_request("Phone number is required");
    }
    if year_or_role.is_empty() {
        return bad_request("Year of study (UG / PG) is required");
    }
    if department.is_empty() {
        return bad_request("Department is required");
    }
    if selected_ids.is_empty() {
        return bad_request("Please select at least one event");
    }
    if !accepted_rules {
        return bad_request("Please accept the declaration and event rules");
    }

    let _guard = state.io_lock.lock().await;
    let events = state.read_events().await;
    let mut regs = state.read_registrations().await;

    let valid_events: Vec<&EventRecord> = events
        .iter()
        .filter(|e| selected_ids.iter().any(|sid| sid == &e.id))
        .collect();
    if valid_events.len() != selected_ids.len() {
        return bad_request("One or more selected events are invalid");
    }

    if let Some(existing) = regs.iter().find(|r| r.email.trim().to_lowercase() == email) {
        let conflicts: Vec<&str> = selected_ids
            .iter()
            .filter(|sid| existing.events.iter().any(|eid| eid == *sid))
            .filter_map(|sid| events.iter().find(|e| &e.id == sid).map(|e| e.name.as_str()))
            .collect();
        if !conflicts.is_empty() {
            return bad_request(&format!(
                "This email is already registered for: {}. You can register for different events.",
                conflicts.join(", ")
            ));
        }
    }

    let mut counts: HashMap<&str, usize> = HashMap::new();
    for r in &regs {
        for eid in &r.events {
            *counts.entry(eid.as_str()).or_insert(0) += 1;
        }
    }
    for ev in &valid_events {
        let current = *counts.get(ev.id.as_str()).unwrap_or(&0);
        if current as u32 >= ev.max_seats.max(1) {
            return bad_request(&format!(
                "Registration for \"{}\" is already full ({} seats reached).",
                ev.name, ev.max_seats
            ));
        }
    }

    let team_members: Vec<String> = match body.get("teamMembers") {
        Some(Value::Array(arr)) => arr
            .iter()
            .filter_map(|v| v.as_str())
            .flat_map(|s| s.split(','))
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect(),
        Some(Value::String(s)) => s
            .split(',')
            .map(|m| m.trim().to_string())
            .filter(|m| !m.is_empty())
            .collect(),
        _ => Vec::new(),
    };

    let new_reg = RegistrationRecord {
        id: format!("reg-{}-{}", chrono::Utc::now().timestamp_millis(), random_hex(2)),
        ticket_id: generate_ticket_id(),
        full_name,
        gender,
        email,
        phone,
        college,
        study_level: infer_study_level(&year_or_role, &explicit_level),
        year_or_role,
        department,
        events: selected_ids.clone(),
        team_name,
        team_members,
        accepted_rules: true,
        registered_at: chrono::Utc::now().to_rfc3339_opts(chrono::SecondsFormat::Millis, true),
        status: "Confirmed".to_string(),
    };

    regs.insert(0, new_reg.clone());
    if let Err(e) = state.write_registrations(&regs).await {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "success": false, "message": e })),
        )
            .into_response();
    }

    let unique_ids: HashSet<String> = selected_ids.into_iter().collect();
    for ev_id in unique_ids {
        let _ = state.sync_event_exports_unlocked(&ev_id).await;
    }

    let reg_events: Vec<Value> = valid_events
        .iter()
        .map(|e| {
            json!({
                "id": e.id,
                "eventNumber": e.event_number,
                "name": e.name,
                "category": e.category,
                "date": e.date,
                "time": e.time,
                "venue": e.venue,
                "teamType": e.team_type,
                "prizePool": e.prize_pool,
                "coordinatorName": e.coordinator_name,
                "coordinatorContact": e.coordinator_contact,
            })
        })
        .collect();

    (
        StatusCode::CREATED,
        Json(json!({
            "success": true,
            "message": "Registration confirmed for Midas Touch 2027!",
            "registration": new_reg,
            "registeredEvents": reg_events,
        })),
    )
        .into_response()
}

#[derive(Deserialize)]
struct FilterQuery {
    search: Option<String>,
    #[serde(rename = "eventId")]
    event_id: Option<String>,
}

async fn get_registrations(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(q): Query<FilterQuery>,
) -> Response {
    if !state.is_authenticated(&headers).await {
        return unauthorized();
    }
    let regs = state.read_registrations().await;
    let events = state.read_events().await;
    let ev_map: HashMap<&str, &EventRecord> = events.iter().map(|e| (e.id.as_str(), e)).collect();

    let mut filtered: Vec<&RegistrationRecord> = regs.iter().collect();
    if let Some(eid) = q.event_id.as_deref() {
        if !eid.is_empty() && eid != "all" {
            filtered.retain(|r| r.events.iter().any(|x| x == eid));
        }
    }
    if let Some(search) = q.search.as_deref() {
        let needle = search.trim().to_lowercase();
        if !needle.is_empty() {
            filtered.retain(|r| {
                r.full_name.to_lowercase().contains(&needle)
                    || r.email.to_lowercase().contains(&needle)
                    || r.phone.to_lowercase().contains(&needle)
                    || r.college.to_lowercase().contains(&needle)
                    || r.department.to_lowercase().contains(&needle)
                    || r.year_or_role.to_lowercase().contains(&needle)
                    || r.gender.to_lowercase().contains(&needle)
                    || r.ticket_id.to_lowercase().contains(&needle)
                    || r.team_name.to_lowercase().contains(&needle)
                    || r.team_members
                        .iter()
                        .any(|m| m.to_lowercase().contains(&needle))
            });
        }
    }

    let enriched: Vec<Value> = filtered
        .iter()
        .map(|r| {
            let mut val = serde_json::to_value(r).unwrap_or(json!({}));
            if let Some(obj) = val.as_object_mut() {
                obj.insert(
                    "studyLevel".to_string(),
                    json!(infer_study_level(&r.year_or_role, &r.study_level)),
                );
                let details: Vec<&EventRecord> = r
                    .events
                    .iter()
                    .filter_map(|id| ev_map.get(id.as_str()).copied())
                    .collect();
                obj.insert("eventDetails".to_string(), json!(details));
            }
            val
        })
        .collect();

    Json(json!({
        "success": true,
        "total": enriched.len(),
        "registrations": enriched,
    }))
    .into_response()
}

async fn delete_registration(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    AxumPath(id): AxumPath<String>,
) -> Response {
    if !state.is_authenticated(&headers).await {
        return unauthorized();
    }
    let _guard = state.io_lock.lock().await;
    let mut regs = state.read_registrations().await;
    let Some(idx) = regs.iter().position(|r| r.id == id) else {
        return not_found("Registration record not found");
    };
    let removed = regs.remove(idx);
    if let Err(e) = state.write_registrations(&regs).await {
        return (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(json!({ "success": false, "message": e })),
        )
            .into_response();
    }
    let affected: HashSet<String> = removed.events.into_iter().collect();
    for ev_id in affected {
        let _ = state.sync_event_exports_unlocked(&ev_id).await;
    }

    Json(json!({
        "success": true,
        "message": format!("Registration for {} ({}) removed", removed.full_name, removed.ticket_id),
    }))
    .into_response()
}

async fn get_stats(State(state): State<Arc<AppState>>, headers: HeaderMap) -> Response {
    if !state.is_authenticated(&headers).await {
        return unauthorized();
    }
    let events = state.read_events().await;
    let regs = state.read_registrations().await;

    let unique_emails: HashSet<String> = regs.iter().map(|r| r.email.to_lowercase()).collect();
    let unique_colleges: HashSet<String> = regs
        .iter()
        .map(|r| r.college.trim().to_lowercase())
        .filter(|s| !s.is_empty())
        .collect();

    let mut counts: HashMap<&str, usize> = HashMap::new();
    for r in &regs {
        for eid in &r.events {
            *counts.entry(eid.as_str()).or_insert(0) += 1;
        }
    }

    let mut total_capacity = 0usize;
    let mut total_seats_filled = 0usize;
    let mut breakdown: Vec<Value> = events
        .iter()
        .map(|ev| {
            let count = *counts.get(ev.id.as_str()).unwrap_or(&0);
            let max = ev.max_seats.max(1) as usize;
            total_capacity += max;
            total_seats_filled += count;
            let pct = ((count as f64 / max as f64) * 100.0).round().clamp(0.0, 100.0) as u32;
            let status = if count >= max {
                "Sold Out"
            } else if pct >= 80 {
                "Filling Fast"
            } else {
                "Open"
            };
            json!({
                "id": ev.id,
                "eventNumber": ev.event_number,
                "name": ev.name,
                "category": ev.category,
                "venue": ev.venue,
                "date": ev.date,
                "time": ev.time,
                "prizePool": ev.prize_pool,
                "maxSeats": max,
                "registeredCount": count,
                "availableSeats": max.saturating_sub(count),
                "fillPercentage": pct,
                "status": status,
            })
        })
        .collect();

    breakdown.sort_by(|a, b| {
        let ca = a.get("registeredCount").and_then(|v| v.as_u64()).unwrap_or(0);
        let cb = b.get("registeredCount").and_then(|v| v.as_u64()).unwrap_or(0);
        cb.cmp(&ca)
    });
    let top_event = breakdown.first().cloned();
    let overall_pct = if total_capacity > 0 {
        ((total_seats_filled as f64 / total_capacity as f64) * 100.0).round() as u32
    } else {
        0
    };
    let recent: Vec<&RegistrationRecord> = regs.iter().take(5).collect();

    Json(json!({
        "success": true,
        "stats": {
            "totalRegistrations": regs.len(),
            "uniqueParticipants": unique_emails.len(),
            "uniqueColleges": unique_colleges.len(),
            "totalEvents": events.len(),
            "totalCapacity": total_capacity,
            "totalSeatsFilled": total_seats_filled,
            "overallFillPercentage": overall_pct,
            "topEvent": top_event,
            "eventBreakdown": breakdown,
            "recentRegistrations": recent,
        }
    }))
    .into_response()
}

async fn export_master_csv(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(q): Query<FilterQuery>,
) -> Response {
    if !state.is_authenticated(&headers).await {
        return unauthorized();
    }
    let events = state.read_events().await;
    let regs = state.read_registrations().await;
    let (csv, _, csv_name, _) =
        build_master_exports(&events, &regs, q.event_id.as_deref(), q.search.as_deref());
    attachment_response("text/csv; charset=utf-8", &csv_name, csv)
}

async fn export_master_excel(
    State(state): State<Arc<AppState>>,
    headers: HeaderMap,
    Query(q): Query<FilterQuery>,
) -> Response {
    if !state.is_authenticated(&headers).await {
        return unauthorized();
    }
    let events = state.read_events().await;
    let regs = state.read_registrations().await;
    let (_, xls, _, xls_name) =
        build_master_exports(&events, &regs, q.event_id.as_deref(), q.search.as_deref());
    attachment_response("application/vnd.ms-excel; charset=utf-8", &xls_name, xls)
}

fn resolve_dir(env_key: &str, candidates: &[&str]) -> PathBuf {
    if let Ok(val) = env::var(env_key) {
        let p = PathBuf::from(val);
        if !p.as_os_str().is_empty() {
            return p;
        }
    }
    for c in candidates {
        let p = PathBuf::from(c);
        if p.exists() {
            return p;
        }
    }
    PathBuf::from(candidates[0])
}

#[tokio::main]
async fn main() {
    let port: u16 = env::var("PORT")
        .ok()
        .and_then(|v| v.parse().ok())
        .unwrap_or(5000);
    let data_dir = resolve_dir("DATA_DIR", &["server/data", "../server/data"]);
    let dist_dir = resolve_dir(
        "DIST_DIR",
        &[
            "client-rs/dist",
            "../client-rs/dist",
            "client/dist",
            "../client/dist",
        ],
    );

    let state = Arc::new(AppState::new(data_dir));
    state.sync_all_event_exports().await;

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods([Method::GET, Method::POST, Method::PUT, Method::DELETE, Method::OPTIONS])
        .allow_headers(Any);

    let index_file = dist_dir.join("index.html");
    let spa_index = Arc::new(index_file);
    let serve_dir = ServeDir::new(&dist_dir);

    let spa_fallback = {
        let spa_index = spa_index.clone();
        move |req: Request| {
            let spa_index = spa_index.clone();
            async move {
                if req.uri().path().starts_with("/api/") {
                    return (
                        StatusCode::NOT_FOUND,
                        Json(json!({ "success": false, "message": "API endpoint not found" })),
                    )
                        .into_response();
                }
                match fs::read_to_string(&*spa_index).await {
                    Ok(html) => (StatusCode::OK, Html(html)).into_response(),
                    Err(_) => (
                        StatusCode::OK,
                        "Midas Touch Rust/Axum API Server is running. Frontend dev server is at http://localhost:3000",
                    )
                        .into_response(),
                }
            }
        }
    };

    let app = Router::new()
        .route("/api/admin/login", post(admin_login))
        .route("/api/admin/session", get(admin_session))
        .route("/api/admin/logout", post(admin_logout))
        .route("/api/events", get(get_events).post(create_event))
        .route(
            "/api/events/{id}",
            get(get_event_by_id).put(update_event).delete(delete_event),
        )
        .route("/api/events/{id}/export/csv", get(export_single_event_csv))
        .route("/api/events/{id}/export/excel", get(export_single_event_excel))
        .route("/api/exports/index", get(exports_index))
        .route("/api/register", post(register_attendee))
        .route("/api/registrations", get(get_registrations))
        .route("/api/registrations/{id}", delete(delete_registration))
        .route("/api/stats", get(get_stats))
        .route("/api/export", get(export_master_csv))
        .route("/api/export/excel", get(export_master_excel))
        .fallback_service(serve_dir.fallback(axum::routing::any(spa_fallback)))
        .layer(middleware::from_fn(cache_control_middleware))
        .layer(SetResponseHeaderLayer::if_not_present(
            header::X_CONTENT_TYPE_OPTIONS,
            HeaderValue::from_static("nosniff"),
        ))
        .layer(SetResponseHeaderLayer::if_not_present(
            header::REFERRER_POLICY,
            HeaderValue::from_static("strict-origin-when-cross-origin"),
        ))
        .layer(CompressionLayer::new())
        .layer(cors)
        .with_state(state.clone());

    let addr = SocketAddr::from(([0, 0, 0, 0], port));
    println!(
        "Midas Touch Rust/Axum server listening on http://localhost:{port} (data: {}, dist: {})",
        state.data_dir.display(),
        dist_dir.display()
    );

    let listener = tokio::net::TcpListener::bind(addr)
        .await
        .expect("Failed to bind server port");
    axum::serve(listener, app).await.expect("Server error");
}
