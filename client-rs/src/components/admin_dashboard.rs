use crate::api::{
    clear_admin_session_storage, download_authenticated_file, encode_uri_component, fetch_text,
    format_short_date, format_sync_time, get_admin_token, iso_timestamp_ms, now_ms,
    scroll_to_top_smooth, set_admin_token,
};
use crate::components::delegate_pass_modal::DelegatePassModal;
use crate::components::edit_event_modal::{EditEventModal, SavedEventPayload};
use crate::icons::{
    IconAlertCircle, IconAlertTriangle, IconArrowLeft, IconCalendar, IconCheckCircle2,
    IconChevronDown, IconChevronUp, IconDownload, IconEdit, IconEye, IconEyeOff,
    IconFileSpreadsheet, IconLoader2, IconLock, IconMapPin, IconPlus, IconRefreshCw, IconSearch,
    IconTrash2, IconTrophy, IconUsers, IconX,
};
use crate::models::{
    BasicApiResponse, DashboardStats, EventRecord, EventsResponse, ExportSheetIndexItem,
    ExportsIndexResponse, LoginResponse, PassModalData, RegistrationRecord, RegistrationsResponse,
    SessionResponse, StatsResponse,
};
use crate::schema::format_team_type_label;
use leptos::prelude::*;
use leptos::task::spawn_local;
use serde_json::json;
use std::collections::HashMap;
use std::time::Duration;
use web_sys::SubmitEvent;

#[derive(Clone)]
struct ConfirmConfig {
    is_event: bool,
    id: String,
    title: String,
    message: String,
    warning_note: Option<String>,
    confirm_label: String,
}

#[derive(Clone)]
struct ToastActions {
    csv_url: String,
    csv_filename: String,
    excel_url: String,
    excel_filename: String,
}

#[derive(Clone)]
struct ToastItem {
    id: String,
    message: String,
    is_error: bool,
    actions: Option<ToastActions>,
}

#[component]
fn StatusBadge(status: &'static str) -> impl IntoView {
    let (wrap, dot) = match status {
        "Full" => ("border-[#7A1620]/30 bg-[#FCEEEF] text-[#7A1620]", "bg-[#9E1420]"),
        "Filling fast" => ("border-[#B86614]/35 bg-[#FEF3E1] text-[#8A4608]", "bg-[#C46E17]"),
        _ => ("border-[#2D6A4F]/30 bg-[#EAF5EE] text-[#22543D]", "bg-[#2D6A4F]"),
    };
    view! {
        <span class=format!("inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold {wrap}")>
            <span class=format!("h-1.5 w-1.5 rounded-full {dot}") />
            <span>{status}</span>
        </span>
    }
}

#[component]
pub fn AdminDashboard(on_back_to_site: Callback<()>) -> impl IntoView {
    let admin_token = RwSignal::new(get_admin_token());
    let is_authenticated = RwSignal::new(false);
    let checking_session = RwSignal::new(true);
    let signing_in = RwSignal::new(false);
    let passcode = RwSignal::new(String::new());
    let show_passcode = RwSignal::new(false);
    let auth_error = RwSignal::new(String::new());

    let active_tab = RwSignal::new("events".to_string());
    let stats = RwSignal::new(Option::<DashboardStats>::None);
    let registrations = RwSignal::new(Vec::<RegistrationRecord>::new());
    let events = RwSignal::new(Vec::<EventRecord>::new());
    let export_sheets = RwSignal::new(Vec::<ExportSheetIndexItem>::new());
    let loading = RwSignal::new(false);

    let search_query = RwSignal::new(String::new());
    let selected_event_filter = RwSignal::new("all".to_string());
    let sort_option = RwSignal::new("newest".to_string());
    let expanded_sheet_id = RwSignal::new(Option::<String>::None);

    let editing_event = RwSignal::new(Option::<EventRecord>::None);
    let viewing_pass = RwSignal::new(Option::<PassModalData>::None);
    let confirm_state = RwSignal::new(Option::<ConfirmConfig>::None);
    let confirm_busy = RwSignal::new(false);
    let downloading_key = RwSignal::new(String::new());
    let toasts = RwSignal::new(Vec::<ToastItem>::new());

    let push_toast = move |msg: String, is_error: bool, actions: Option<ToastActions>| {
        let id = format!("{:.0}-{:.0}", now_ms(), js_sys::Math::random() * 100000.0);
        let ttl = if actions.is_some() { 6500 } else { 3800 };
        let item = ToastItem {
            id: id.clone(),
            message: msg,
            is_error,
            actions,
        };
        toasts.update(|list| {
            if list.len() >= 3 {
                list.remove(0);
            }
            list.push(item);
        });
        set_timeout(
            move || {
                toasts.update(|list| list.retain(|t| t.id != id));
            },
            Duration::from_millis(ttl),
        );
    };

    let handle_unauth = move || {
        clear_admin_session_storage();
        admin_token.set(String::new());
        is_authenticated.set(false);
        auth_error.set("Session expired. Please sign in again.".to_string());
    };

    let refresh_data = move || {
        if !is_authenticated.get_untracked() {
            return;
        }
        loading.set(true);
        let ev_filter = selected_event_filter.get_untracked();
        let search = search_query.get_untracked();
        let token = {
            let t = admin_token.get_untracked();
            if t.is_empty() { get_admin_token() } else { t }
        };
        let tok_opt = (!token.is_empty()).then_some(token);

        spawn_local(async move {
            let tok_ref = tok_opt.as_deref();
            let reg_url = format!(
                "/api/registrations?eventId={}&search={}",
                encode_uri_component(&ev_filter),
                encode_uri_component(&search)
            );
            let (s_res, r_res, e_res, sh_res) = (
                fetch_text("/api/stats", "GET", tok_ref, None, true).await,
                fetch_text(&reg_url, "GET", tok_ref, None, true).await,
                fetch_text("/api/events", "GET", None, None, false).await,
                fetch_text("/api/exports/index", "GET", tok_ref, None, true).await,
            );

            let mut expired = false;
            if let Ok(r) = s_res {
                if r.status == 401 {
                    expired = true;
                } else if let Ok(data) = serde_json::from_str::<StatsResponse>(&r.body) {
                    if data.success {
                        stats.set(data.stats);
                    }
                }
            }
            if let Ok(r) = r_res {
                if r.status == 401 {
                    expired = true;
                } else if let Ok(data) = serde_json::from_str::<RegistrationsResponse>(&r.body) {
                    if data.success {
                        registrations.set(data.registrations);
                    }
                }
            }
            if let Ok(r) = e_res {
                if let Ok(data) = serde_json::from_str::<EventsResponse>(&r.body) {
                    if data.success {
                        events.set(data.events);
                    }
                }
            }
            if let Ok(r) = sh_res {
                if r.status == 401 {
                    expired = true;
                } else if let Ok(data) = serde_json::from_str::<ExportsIndexResponse>(&r.body) {
                    if data.success {
                        export_sheets.set(data.sheets);
                    }
                }
            }

            if expired {
                handle_unauth();
            }
            loading.set(false);
        });
    };

    // Initial session check
    Effect::new(move |_| {
        let saved = get_admin_token();
        let tok = (!saved.is_empty()).then_some(saved);
        spawn_local(async move {
            let res = fetch_text("/api/admin/session", "GET", tok.as_deref(), None, true).await;
            match res {
                Ok(r) if r.ok => {
                    if let Ok(parsed) = serde_json::from_str::<SessionResponse>(&r.body) {
                        if parsed.authenticated {
                            is_authenticated.set(true);
                        } else {
                            clear_admin_session_storage();
                            admin_token.set(String::new());
                            is_authenticated.set(false);
                        }
                    } else {
                        is_authenticated.set(false);
                    }
                }
                _ => {
                    clear_admin_session_storage();
                    admin_token.set(String::new());
                    is_authenticated.set(false);
                }
            }
            checking_session.set(false);
        });
    });

    // Reload when auth/filter/search changes
    Effect::new(move |_| {
        let authed = is_authenticated.get();
        let _ = selected_event_filter.get();
        let _ = search_query.get();
        if authed {
            refresh_data();
        }
    });

    let on_login = move |ev: SubmitEvent| {
        ev.prevent_default();
        auth_error.set(String::new());
        let code = passcode.get_untracked();
        if code.trim().is_empty() {
            auth_error.set("Please enter your passcode.".to_string());
            return;
        }
        signing_in.set(true);
        spawn_local(async move {
            let body = json!({ "passcode": code }).to_string();
            let res = fetch_text("/api/admin/login", "POST", None, Some(&body), true).await;
            signing_in.set(false);
            match res {
                Ok(r) => match serde_json::from_str::<LoginResponse>(&r.body) {
                    Ok(data) if r.ok && data.success => {
                        if let Some(tok) = data.token {
                            set_admin_token(&tok);
                            admin_token.set(tok);
                        }
                        passcode.set(String::new());
                        is_authenticated.set(true);
                    }
                    Ok(data) => {
                        auth_error.set(if data.message.is_empty() {
                            "Wrong passcode. Please try again.".to_string()
                        } else {
                            data.message
                        });
                    }
                    Err(_) => {
                        auth_error.set("Cannot reach the server. Please try again.".to_string());
                    }
                },
                Err(_) => {
                    auth_error.set("Cannot reach the server. Please try again.".to_string());
                }
            }
        });
    };

    let on_logout = move |_| {
        spawn_local(async move {
            let _ = fetch_text("/api/admin/logout", "POST", None, None, true).await;
        });
        clear_admin_session_storage();
        admin_token.set(String::new());
        is_authenticated.set(false);
    };

    let download_file = move |url: String, fallback: String, key: String| {
        downloading_key.set(key);
        let token = {
            let t = admin_token.get_untracked();
            if t.is_empty() { get_admin_token() } else { t }
        };
        let tok_opt = (!token.is_empty()).then_some(token);
        spawn_local(async move {
            match download_authenticated_file(&url, &fallback, tok_opt.as_deref()).await {
                Ok((200, filename)) => push_toast(format!("Downloaded {filename}"), false, None),
                Ok((401, _)) => handle_unauth(),
                Ok((_, msg)) => push_toast(msg, true, None),
                Err(_) => push_toast("Download failed. Please try again.".to_string(), true, None),
            }
            downloading_key.set(String::new());
        });
    };

    let build_filtered_export_url = move |endpoint: &str| {
        let mut params = Vec::new();
        let ev_f = selected_event_filter.get_untracked();
        if !ev_f.is_empty() && ev_f != "all" {
            params.push(format!("eventId={}", encode_uri_component(&ev_f)));
        }
        let sq = search_query.get_untracked();
        if !sq.trim().is_empty() {
            params.push(format!("search={}", encode_uri_component(sq.trim())));
        }
        if params.is_empty() {
            endpoint.to_string()
        } else {
            format!("{endpoint}?{}", params.join("&"))
        }
    };

    let sorted_registrations = Memo::new(move |_| {
        let mut list = registrations.get();
        let opt = sort_option.get();
        list.sort_by(|a, b| match opt.as_str() {
            "name" => a.full_name.to_lowercase().cmp(&b.full_name.to_lowercase()),
            "college" => {
                let ca = if a.college.is_empty() { &a.department } else { &a.college };
                let cb = if b.college.is_empty() { &b.department } else { &b.college };
                ca.to_lowercase().cmp(&cb.to_lowercase())
            }
            "ticketId" => a.ticket_id.cmp(&b.ticket_id),
            "oldest" => iso_timestamp_ms(&a.registered_at)
                .partial_cmp(&iso_timestamp_ms(&b.registered_at))
                .unwrap_or(std::cmp::Ordering::Equal),
            _ => iso_timestamp_ms(&b.registered_at)
                .partial_cmp(&iso_timestamp_ms(&a.registered_at))
                .unwrap_or(std::cmp::Ordering::Equal),
        });
        list
    });

    let sheet_map = Memo::new(move |_| {
        export_sheets
            .get()
            .into_iter()
            .map(|s| (s.event_id.clone(), s))
            .collect::<HashMap<_, _>>()
    });

    let active_filter_event = Memo::new(move |_| {
        let id = selected_event_filter.get();
        events.get().into_iter().find(|e| e.id == id)
    });

    let open_create_event = move |_| {
        let next_num = events
            .get_untracked()
            .iter()
            .map(|e| e.event_number)
            .max()
            .unwrap_or(0)
            + 1;
        editing_event.set(Some(EventRecord {
            id: String::new(),
            event_number: next_num,
            date: "March 2027".to_string(),
            time: "10:00 AM".to_string(),
            venue: "KASC Campus, Coimbatore".to_string(),
            team_type: "Individual".to_string(),
            max_seats: 50,
            prize_pool: "Trophies + Merit Certificates".to_string(),
            ..Default::default()
        }));
    };

    let request_delete_reg = move |reg: RegistrationRecord| {
        confirm_state.set(Some(ConfirmConfig {
            is_event: false,
            id: reg.id,
            title: "Cancel registration?".to_string(),
            message: format!(
                "Remove {} ({})? Their seat will open back up.",
                reg.full_name, reg.ticket_id
            ),
            warning_note: None,
            confirm_label: "Remove".to_string(),
        }));
    };

    let request_delete_event = move |ev: EventRecord| {
        let count = ev.registered_count;
        let note = (count > 0).then(|| {
            format!(
                "{count} participant{} registered for this event. Their pass will stay saved.",
                if count == 1 { " is" } else { "s are" }
            )
        });
        confirm_state.set(Some(ConfirmConfig {
            is_event: true,
            id: ev.id,
            title: format!("Delete \"{}\"?", ev.name),
            message: "This removes the event from the website and deletes its Excel/CSV files.".to_string(),
            warning_note: note,
            confirm_label: "Delete".to_string(),
        }));
    };

    let handle_confirm = move |_| {
        let Some(cfg) = confirm_state.get_untracked() else { return };
        confirm_busy.set(true);
        let token = {
            let t = admin_token.get_untracked();
            if t.is_empty() { get_admin_token() } else { t }
        };
        let tok_opt = (!token.is_empty()).then_some(token);
        let endpoint = if cfg.is_event {
            format!("/api/events/{}", cfg.id)
        } else {
            format!("/api/registrations/{}", cfg.id)
        };
        spawn_local(async move {
            let res = fetch_text(&endpoint, "DELETE", tok_opt.as_deref(), None, true).await;
            confirm_busy.set(false);
            match res {
                Ok(r) if r.status == 401 => handle_unauth(),
                Ok(r) => {
                    let parsed = serde_json::from_str::<BasicApiResponse>(&r.body).ok();
                    if r.ok && parsed.as_ref().map(|d| d.success).unwrap_or(false) {
                        if cfg.is_event {
                            if selected_event_filter.get_untracked() == cfg.id {
                                selected_event_filter.set("all".to_string());
                            }
                            if editing_event.get_untracked().as_ref().map(|e| e.id.as_str()) == Some(cfg.id.as_str()) {
                                editing_event.set(None);
                            }
                        }
                        let msg = if cfg.is_event { "Event deleted." } else { "Registration removed." };
                        push_toast(msg.to_string(), false, None);
                        confirm_state.set(None);
                        refresh_data();
                    } else {
                        let msg = parsed
                            .map(|d| d.message)
                            .filter(|m| !m.is_empty())
                            .unwrap_or_else(|| "Could not complete action.".to_string());
                        push_toast(msg, true, None);
                    }
                }
                Err(_) => push_toast("Request failed. Check your connection.".to_string(), true, None),
            }
        });
    };

    let render_events_tab = move || {
        let ev_list = events.get();
        let sheets_lookup = sheet_map.get();
    view! {
            <section class="mt-anim-fade-in">
                <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 class="font-royal-serif text-[26px] font-bold leading-tight text-[#2E1C11]">
                            "Events"
                        </h2>
                        <p class="text-[13.5px] text-[#6B4A35]">
                            "Add, edit, or download participant lists for each event."
                        </p>
                    </div>
                    <button
                        type="button"
                        on:click=open_create_event
                        class="ui-transition inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[8px] bg-[#7A1620] px-5 py-2 text-[14px] font-semibold text-[#FFFFFF] hover:bg-[#961D29] cursor-pointer"
                    >
                        <IconPlus class="h-4 w-4" />
                        <span>"Add event"</span>
                    </button>
                </div>

                {if ev_list.is_empty() {
    view! {
                        <div class="rounded-[12px] border border-dashed border-[#D9C7AC] bg-[#FFFFFF] p-10 text-center">
                            <IconCalendar class="mx-auto mb-2.5 h-7 w-7 text-[#C9971C]" />
                            <h3 class="font-royal-serif text-[22px] font-bold text-[#2E1C11]">
                                "No events yet"
                            </h3>
                            <p class="mt-1 text-[14px] text-[#6B4A35]">
                                "Add your first event so students can start registering."
                            </p>
                            <button
                                type="button"
                                on:click=open_create_event
                                class="mt-4 inline-flex items-center gap-1.5 rounded-[8px] bg-[#7A1620] px-5 py-2 text-[14px] font-semibold text-[#FFFFFF] hover:bg-[#961D29] cursor-pointer"
                            >
                                <IconPlus class="h-4 w-4" />
                                <span>"Add first event"</span>
                            </button>
                        </div>
                    }.into_any()
                } else {
    view! {
                        <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                            {ev_list
                                .into_iter()
                                .map(|ev| {
                                    let count = ev.registered_count;
                                    let max = ev.max_seats.max(1);
                                    let pct = ((count as f64 / max as f64) * 100.0).round().clamp(0.0, 100.0) as u32;
                                    let status = if count >= max { "Full" } else if pct >= 80 { "Filling fast" } else { "Open" };
                                    let bar_cls = match status {
                                        "Full" => "bg-[#9E1420]",
                                        "Filling fast" => "bg-[#C46E17]",
                                        _ => "bg-[#C9971C]",
                                    };
                                    let num_label = format!("{:02}", ev.event_number.max(1));
                                    let team_lbl = format_team_type_label(&ev.team_type);
                                    let ev_id_view = ev.id.clone();
                                    let ev_id_csv = ev.id.clone();
                                    let ev_id_xls = ev.id.clone();
                                    let ev_id_csv_k = ev.id.clone();
                                    let ev_id_xls_k = ev.id.clone();
                                    let ev_id_exp = ev.id.clone();
                                    let ev_for_edit = ev.clone();
                                    let ev_for_del = ev.clone();
                                    let (col_labels, updated_at, csv_fname, xls_fname) = match (sheets_lookup.get(&ev.id), &ev.export_sheet) {
                                        (Some(s), _) => (
                                            s.column_labels.clone(),
                                            s.updated_at.clone(),
                                            if s.csv_filename.is_empty() { format!("event-{num_label}.csv") } else { s.csv_filename.clone() },
                                            if s.excel_filename.is_empty() { format!("event-{num_label}.xls") } else { s.excel_filename.clone() },
                                        ),
                                        (None, Some(es)) => (
                                            es.column_labels.clone(),
                                            es.updated_at.clone(),
                                            if es.csv_filename.is_empty() { format!("event-{num_label}.csv") } else { es.csv_filename.clone() },
                                            if es.excel_filename.is_empty() { format!("event-{num_label}.xls") } else { es.excel_filename.clone() },
                                        ),
                                        (None, None) => (Vec::new(), None, format!("event-{num_label}.csv"), format!("event-{num_label}.xls")),
                                    };
                                    let has_cols = !col_labels.is_empty();
                                    let col_count = col_labels.len();
                                    let sync_str = format_sync_time(updated_at.as_deref());
    view! {
                                        <article class="flex flex-col justify-between rounded-[12px] border border-[#E3D5BE] bg-[#FFFFFF] p-5 shadow-[0_2px_10px_rgba(46,28,17,0.04)] transition-colors hover:border-[#C9971C]">
                                            <div>
                                                <div class="mb-2.5 flex items-center justify-between gap-2">
                                                    <span class="text-[12px] font-bold uppercase tracking-wide text-[#7A5A46]">
                                                        {format!("#{num_label} · {}", ev.category)}
                                                    </span>
                                                    <StatusBadge status=status />
                                                </div>

                                                <h3 class="font-royal-serif text-[23px] font-bold leading-snug text-[#2E1C11]">
                                                    {ev.name.clone()}
                                                </h3>

                                                <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#5C3D2E]">
                                                    <span class="inline-flex items-center gap-1">
                                                        <IconCalendar class="h-3.5 w-3.5 text-[#7A1620]" />
                                                        <span>{ev.date.clone()}</span>
                                                    </span>
                                                    <span class="inline-flex items-center gap-1">
                                                        <IconMapPin class="h-3.5 w-3.5 text-[#7A1620]" />
                                                        <span class="max-w-[170px] truncate">{ev.venue.clone()}</span>
                                                    </span>
                                                    <span class="text-[#7A5A46]">{team_lbl}</span>
                                                </div>

                                                <div class="mt-4">
                                                    <div class="mb-1 flex items-center justify-between text-[13px]">
                                                        <span class="font-semibold text-[#2E1C11]">{format!("{count} / {max} seats")}</span>
                                                        <span class="text-[12px] text-[#7A5A46]">{format!("{pct}%")}</span>
                                                    </div>
                                                    <div class="h-2 w-full overflow-hidden rounded-full bg-[#EFE3CE]">
                                                        <div class=format!("h-full w-full origin-left rounded-full will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] {bar_cls}") style=format!("transform: scaleX({});", (pct as f64 / 100.0).clamp(0.0, 1.0)) />
                                                    </div>
                                                </div>
                                            </div>

                                            <div class="mt-5 space-y-2 border-t border-[#EFE3CE] pt-3.5">
                                                <button
                                                    type="button"
                                                    on:click=move |_| {
                                                        selected_event_filter.set(ev_id_view.clone());
                                                        search_query.set(String::new());
                                                        active_tab.set("participants".to_string());
                                                        scroll_to_top_smooth();
                                                    }
                                                    class="ui-transition inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#D9C7AC] bg-[#FAF6EF] px-3 text-[13.5px] font-semibold text-[#4A2F1D] hover:border-[#7A1620] hover:bg-[#FCEEEF] hover:text-[#7A1620] cursor-pointer"
                                                >
                                                    <IconUsers class="h-4 w-4" />
                                                    <span>{format!("View participants ({count})")}</span>
                                                </button>

                                                <div class="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        on:click=move |_| editing_event.set(Some(ev_for_edit.clone()))
                                                        class="ui-transition inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-[7px] border border-[#D9C7AC] bg-[#FFFFFF] px-2.5 text-[12.5px] font-semibold text-[#4A2F1D] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
                                                    >
                                                        <IconEdit class="h-3.5 w-3.5" />
                                                        <span>"Edit"</span>
                                                    </button>

                                                    <button
                                                        type="button"
                                                        disabled={
                                                            let k = format!("ev-xls-{ev_id_xls_k}");
                                                            move || downloading_key.get() == k
                                                        }
                                                        on:click=move |_| {
                                                            download_file(
                                                                format!("/api/events/{}/export/excel", encode_uri_component(&ev_id_xls)),
                                                                xls_fname.clone(),
                                                                format!("ev-xls-{ev_id_xls}"),
                                                            );
                                                        }
                                                        class="ui-transition inline-flex min-h-[38px] flex-1 items-center justify-center gap-1 rounded-[7px] border border-[#C9971C] bg-[#F4D160] px-2.5 text-[12.5px] font-bold text-[#3D2605] hover:bg-[#E5B82E] disabled:opacity-60 cursor-pointer"
                                                    >
                                                        <Show
                                                            when={
                                                                let k = format!("ev-xls-{ev_id_xls_k}");
                                                                move || downloading_key.get() == k
                                                            }
                                                            fallback=|| view! { <IconFileSpreadsheet class="h-3.5 w-3.5" /> }
                                                        >
                                                            <IconLoader2 class="h-3.5 w-3.5 animate-spin" />
                                                        </Show>
                                                        <span>"Excel"</span>
                                                    </button>

                                                    <button
                                                        type="button"
                                                        title="Download CSV"
                                                        disabled={
                                                            let k = format!("ev-csv-{ev_id_csv_k}");
                                                            move || downloading_key.get() == k
                                                        }
                                                        on:click=move |_| {
                                                            download_file(
                                                                format!("/api/events/{}/export/csv", encode_uri_component(&ev_id_csv)),
                                                                csv_fname.clone(),
                                                                format!("ev-csv-{ev_id_csv}"),
                                                            );
                                                        }
                                                        class="ui-transition inline-flex min-h-[38px] items-center justify-center gap-1 rounded-[7px] border border-[#D9C7AC] bg-[#FFFFFF] px-2.5 text-[12.5px] font-semibold text-[#5C3D2E] hover:border-[#5C3D2E] hover:text-[#2E1C11] disabled:opacity-60 cursor-pointer"
                                                    >
                                                        <Show
                                                            when={
                                                                let k = format!("ev-csv-{ev_id_csv_k}");
                                                                move || downloading_key.get() == k
                                                            }
                                                            fallback=|| view! { <IconDownload class="h-3.5 w-3.5" /> }
                                                        >
                                                            <IconLoader2 class="h-3.5 w-3.5 animate-spin" />
                                                        </Show>
                                                        <span>"CSV"</span>
                                                    </button>

                                                    <button
                                                        type="button"
                                                        on:click=move |_| request_delete_event(ev_for_del.clone())
                                                        aria-label=format!("Delete {}", ev.name)
                                                        title="Delete event"
                                                        class="ui-transition flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[7px] border border-[#D9C7AC] bg-[#FFFFFF] text-[#7A5A46] hover:border-[#7A1620] hover:bg-[#FCEEEF] hover:text-[#7A1620] cursor-pointer"
                                                    >
                                                        <IconTrash2 class="h-3.5 w-3.5" />
                                                    </button>
                                                </div>

                                                {has_cols.then(|| {
                                                    let id_toggle = ev_id_exp.clone();
                                                    let id_icon = ev_id_exp.clone();
                                                    let id_panel = ev_id_exp.clone();
                                                    let labels = col_labels.clone();
    view! {
                                                        <div class="pt-1">
                                                            <button
                                                                type="button"
                                                                on:click=move |_| expanded_sheet_id.update(|cur| {
                                                                    if cur.as_deref() == Some(id_toggle.as_str()) {
                                                                        *cur = None;
                                                                    } else {
                                                                        *cur = Some(id_toggle.clone());
                                                                    }
                                                                })
                                                                class="no-depth flex w-full items-center justify-between text-[12px] font-medium text-[#7A5A46] hover:text-[#7A1620] cursor-pointer"
                                                            >
                                                                <span>{format!("Sheet columns ({col_count})")}</span>
                                                                <Show
                                                                    when={
                                                                        let k = id_icon.clone();
                                                                        move || expanded_sheet_id.get().as_deref() == Some(k.as_str())
                                                                    }
                                                                    fallback=|| view! { <IconChevronDown class="h-3.5 w-3.5" /> }
                                                                >
                                                                    <IconChevronUp class="h-3.5 w-3.5" />
                                                                </Show>
                                                            </button>
                                                            <Show when={
                                                                let k = id_panel.clone();
                                                                move || expanded_sheet_id.get().as_deref() == Some(k.as_str())
                                                            }>
                                                                <div class="mt-2 rounded-[8px] border border-[#EFE3CE] bg-[#FAF6EF] p-2.5 text-[11px]">
                                                                    <div class="flex flex-wrap gap-1">
                                                                        {labels
                                                                            .iter()
                                                                            .map(|lbl| view! {
                                                                                <span class="rounded border border-[#DFCCB2] bg-[#FFFFFF] px-1.5 py-0.5 text-[#4A2F1D]">
                                                                                    {lbl.clone()}
                                                                                </span>
                                                                            })
                                                                            .collect_view()}
                                                                    </div>
                                                                    <div class="mt-1.5 text-[#7A5A46]">{format!("Updated {sync_str}")}</div>
                                                                </div>
                                                            </Show>
                                                        </div>
                                                    }
                                                })}
                                            </div>
                                        </article>
                                    }
                                })
                                .collect_view()}
                        </div>
                    }.into_any()
                }}
            </section>
        }
    };

    let render_participants_tab = move || {
        let sorted = sorted_registrations.get();
        let sorted_count = sorted.len();
        let ev_list = events.get();
        let has_filters = selected_event_filter.get() != "all" || !search_query.get().trim().is_empty();
    view! {
            <section class="mt-anim-fade-in">
                <div class="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                        <h2 class="font-royal-serif text-[26px] font-bold leading-tight text-[#2E1C11]">
                            "Participants"
                        </h2>
                        <p class="text-[13.5px] text-[#6B4A35]">
                            {move || {
                                if let Some(ev) = active_filter_event.get() {
                                    format!("Showing people registered for {}.", ev.name)
                                } else {
                                    "Search, filter, view passes, or download the list.".to_string()
                                }
                            }}
                        </p>
                    </div>
                    <div class="grid grid-cols-2 gap-2 sm:flex">
                        <button
                            type="button"
                            disabled=move || downloading_key.get() == "global-excel"
                            on:click=move |_| download_file(build_filtered_export_url("/api/export/excel"), "Midas-Touch-27-Report.xls".into(), "global-excel".into())
                            class="ui-transition inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[8px] border border-[#C9971C] bg-[#F4D160] px-4 text-[13.5px] font-bold text-[#3D2605] hover:bg-[#E5B82E] disabled:opacity-60 cursor-pointer"
                        >
                            <Show
                                when=move || downloading_key.get() == "global-excel"
                                fallback=|| view! { <IconFileSpreadsheet class="h-4 w-4" /> }
                            >
                                <IconLoader2 class="h-4 w-4 animate-spin" />
                            </Show>
                            <span>"Excel"</span>
                        </button>
                        <button
                            type="button"
                            disabled=move || downloading_key.get() == "global-csv"
                            on:click=move |_| download_file(build_filtered_export_url("/api/export"), "Midas-Touch-27-Registrations.csv".into(), "global-csv".into())
                            class="ui-transition inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[8px] border border-[#D9C7AC] bg-[#FFFFFF] px-4 text-[13.5px] font-semibold text-[#4A2F1D] hover:border-[#7A1620] hover:text-[#7A1620] disabled:opacity-60 cursor-pointer"
                        >
                            <Show
                                when=move || downloading_key.get() == "global-csv"
                                fallback=|| view! { <IconDownload class="h-4 w-4" /> }
                            >
                                <IconLoader2 class="h-4 w-4 animate-spin" />
                            </Show>
                            <span>"CSV"</span>
                        </button>
                    </div>
                </div>

                <div class="mb-4 grid grid-cols-1 gap-2.5 sm:grid-cols-12">
                    <div class="relative flex items-center sm:col-span-6">
                        <IconSearch class="pointer-events-none absolute left-3 h-4 w-4 text-[#7A5A46]" />
                        <input
                            type="text"
                            placeholder="Search name, college, phone, or pass ID..."
                            prop:value=move || search_query.get()
                            on:input=move |ev| search_query.set(event_target_value(&ev))
                            class="ui-transition w-full rounded-[8px] border border-[#D9C7AC] bg-[#FFFFFF] py-2.5 pl-9 pr-8 text-[14px] text-[#2E1C11] placeholder-[#9B7E68] outline-none focus:border-[#7A1620] focus:ring-2 focus:ring-[#D4A017]/20"
                        />
                        <Show when=move || !search_query.get().is_empty()>
                            <button
                                type="button"
                                on:click=move |_| search_query.set(String::new())
                                aria-label="Clear search"
                                class="no-depth absolute right-2.5 text-[#7A5A46] hover:text-[#7A1620] cursor-pointer"
                            >
                                <IconX class="h-4 w-4" />
                            </button>
                        </Show>
                    </div>

                    <div class="sm:col-span-3">
                        <select
                            prop:value=move || selected_event_filter.get()
                            on:change=move |ev| selected_event_filter.set(event_target_value(&ev))
                            aria-label="Filter by event"
                            class="ui-transition w-full rounded-[8px] border border-[#D9C7AC] bg-[#FFFFFF] px-3 py-2.5 text-[14px] font-medium text-[#2E1C11] outline-none focus:border-[#7A1620] cursor-pointer"
                        >
                            <option value="all">"All events"</option>
                            {ev_list
                                .into_iter()
                                .map(|ev| {
                                    let id = ev.id.clone();
    view! {
                                        <option value=id.clone() selected=move || selected_event_filter.get() == id>
                                            {ev.name}
                                        </option>
                                    }
                                })
                                .collect_view()}
                        </select>
                    </div>

                    <div class="sm:col-span-3">
                        <select
                            prop:value=move || sort_option.get()
                            on:change=move |ev| sort_option.set(event_target_value(&ev))
                            aria-label="Sort participants"
                            class="ui-transition w-full rounded-[8px] border border-[#D9C7AC] bg-[#FFFFFF] px-3 py-2.5 text-[14px] font-medium text-[#2E1C11] outline-none focus:border-[#7A1620] cursor-pointer"
                        >
                            <option value="newest">"Newest first"</option>
                            <option value="oldest">"Oldest first"</option>
                            <option value="name">"Name (A–Z)"</option>
                            <option value="college">"College / Dept"</option>
                            <option value="ticketId">"Pass ID"</option>
                        </select>
                    </div>
                </div>

                {move || active_filter_event.get().map(|ev| view! {
                    <div class="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#D4A017]/50 bg-[#FEF5D6] px-3.5 py-2 text-[13px] text-[#5E3E04]">
                        <span>
                            "Showing "
                            <strong>{sorted_count}</strong>
                            {format!(" participant{} for ", if sorted_count == 1 { "" } else { "s" })}
                            <strong>{ev.name}</strong>
                        </span>
                        <button
                            type="button"
                            on:click=move |_| selected_event_filter.set("all".to_string())
                            class="no-depth font-bold text-[#7A1620] underline underline-offset-2 hover:text-[#4E1017] cursor-pointer"
                        >
                            "Show all"
                        </button>
                    </div>
                })}

                {if sorted.is_empty() {
    view! {
                        <div class="rounded-[12px] border border-[#E3D5BE] bg-[#FFFFFF] px-4 py-12 text-center">
                            <IconUsers class="mx-auto mb-2.5 h-7 w-7 text-[#C9971C] opacity-80" />
                            <p class="text-[15px] font-semibold text-[#2E1C11]">
                                {if has_filters { "No matches found" } else { "No participants yet" }}
                            </p>
                            <p class="mt-1 text-[13.5px] text-[#7A5A46]">
                                {if has_filters {
                                    "Try a different name or show all events."
                                } else {
                                    "Registrations will appear here as soon as students sign up."
                                }}
                            </p>
                            {has_filters.then(|| view! {
                                <button
                                    type="button"
                                    on:click=move |_| {
                                        selected_event_filter.set("all".to_string());
                                        search_query.set(String::new());
                                    }
                                    class="mt-4 rounded-[8px] border border-[#D9C7AC] bg-[#FAF6EF] px-4 py-2 text-[13.5px] font-semibold text-[#4A2F1D] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
                                >
                                    "Clear filters"
                                </button>
                            })}
                        </div>
                    }.into_any()
                } else {
                    let mobile_rows = sorted.clone();
    view! {
                        <div>
                            // Mobile Cards
                            <div class="space-y-3 md:hidden">
                                {mobile_rows
                                    .into_iter()
                                    .map(|reg| {
                                        let reg_view = reg.clone();
                                        let reg_del = reg.clone();
                                        let tel_href = format!("tel:{}", reg.phone.replace(' ', ""));
                                        let mut inst_line = if !reg.college.is_empty() {
                                            reg.college.clone()
                                        } else if !reg.department.is_empty() {
                                            reg.department.clone()
                                        } else {
                                            "—".to_string()
                                        };
                                        if !reg.year_or_role.is_empty() {
                                            inst_line.push_str(&format!(" · {}", reg.year_or_role));
                                        }
                                        let date_str = format_short_date(&reg.registered_at, false);
    view! {
                                            <article class="rounded-[12px] border border-[#E3D5BE] bg-[#FFFFFF] p-4 shadow-[0_2px_8px_rgba(46,28,17,0.04)]">
                                                <div class="flex items-start justify-between gap-2">
                                                    <div class="min-w-0">
                                                        <span class="font-mono text-[12px] font-bold text-[#7A1620]">{reg.ticket_id.clone()}</span>
                                                        <h3 class="truncate text-[16px] font-bold text-[#2E1C11]">{reg.full_name.clone()}</h3>
                                                    </div>
                                                    <span class="shrink-0 text-[12px] text-[#7A5A46]">{date_str}</span>
                                                </div>
                                                <div class="mt-2 space-y-0.5 text-[13px] text-[#5C3D2E]">
                                                    <a href=format!("mailto:{}", reg.email) class="block break-all hover:text-[#7A1620]">{reg.email.clone()}</a>
                                                    {(!reg.phone.is_empty()).then(|| view! {
                                                        <a href=tel_href class="inline-block font-medium text-[#7A5A46] hover:text-[#7A1620]">{reg.phone.clone()}</a>
                                                    })}
                                                    <p class="text-[12.5px] text-[#4A2F1D]">{inst_line}</p>
                                                </div>
                                                <div class="mt-2.5 flex flex-wrap gap-1.5">
                                                    {if reg.event_details.is_empty() {
    view! { <span class="text-[12px] italic text-[#9B7E68]">"No active event"</span> }.into_any()
                                                    } else {
                                                        reg.event_details
                                                            .iter()
                                                            .map(|ev| view! {
                                                                <span class="rounded-[5px] bg-[#FCEEEF] px-2 py-0.5 text-[11.5px] font-semibold text-[#7A1620]">
                                                                    {ev.name.clone()}
                                                                </span>
                                                            })
                                                            .collect_view()
                                                            .into_any()
                                                    }}
                                                    {(!reg.team_name.is_empty()).then(|| view! {
                                                        <span class="rounded-[5px] bg-[#F4ECE3] px-2 py-0.5 text-[11.5px] font-semibold text-[#4E2F1B]">
                                                            {format!("Team: {}", reg.team_name)}
                                                        </span>
                                                    })}
                                                </div>
                                                <div class="mt-3 grid grid-cols-2 gap-2 border-t border-[#EFE3CE] pt-3">
                                                    <button
                                                        type="button"
                                                        on:click=move |_| viewing_pass.set(Some(PassModalData {
                                                            registered_events: reg_view.event_details.clone(),
                                                            registration: reg_view.clone(),
                                                        }))
                                                        class="ui-transition inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[7px] border border-[#D4A017]/55 bg-[#FEF5D6] text-[13px] font-semibold text-[#5E3E04] hover:bg-[#F4D160] cursor-pointer"
                                                    >
                                                        <IconEye class="h-3.5 w-3.5" />
                                                        <span>"View pass"</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        on:click=move |_| request_delete_reg(reg_del.clone())
                                                        class="ui-transition inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-[7px] border border-[#D9C7AC] bg-[#FFFFFF] text-[13px] font-semibold text-[#7A1620] hover:border-[#7A1620] hover:bg-[#FCEEEF] cursor-pointer"
                                                    >
                                                        <IconTrash2 class="h-3.5 w-3.5" />
                                                        <span>"Remove"</span>
                                                    </button>
                                                </div>
                                            </article>
                                        }
                                    })
                                    .collect_view()}
                            </div>

                            // Clean 6-Column Desktop Table
                            <div class="hidden overflow-hidden rounded-[12px] border border-[#E3D5BE] bg-[#FFFFFF] shadow-[0_2px_10px_rgba(46,28,17,0.04)] md:block">
                                <div class="overflow-x-auto">
                                    <table class="w-full text-left text-[14px]">
                                        <thead class="border-b border-[#E3D5BE] bg-[#FAF6EF] text-[12px] font-bold uppercase tracking-wide text-[#6B4A35]">
                                            <tr>
                                                <th class="px-4 py-3">"Pass ID"</th>
                                                <th class="px-4 py-3">"Participant"</th>
                                                <th class="px-4 py-3">"College / Dept"</th>
                                                <th class="px-4 py-3">"Events"</th>
                                                <th class="px-4 py-3">"Date"</th>
                                                <th class="px-4 py-3 text-right">"Actions"</th>
                                            </tr>
                                        </thead>
                                        <tbody class="divide-y divide-[#F0E6D6]">
                                            {sorted
                                                .into_iter()
                                                .map(|reg| {
                                                    let reg_view = reg.clone();
                                                    let reg_del = reg.clone();
                                                    let inst = if !reg.college.is_empty() {
                                                        reg.college.clone()
                                                    } else if !reg.department.is_empty() {
                                                        reg.department.clone()
                                                    } else {
                                                        "—".to_string()
                                                    };
                                                    let mut sub_inst = if reg.year_or_role.is_empty() {
                                                        "—".to_string()
                                                    } else {
                                                        reg.year_or_role.clone()
                                                    };
                                                    if !reg.college.is_empty() && !reg.department.is_empty() {
                                                        sub_inst.push_str(&format!(" · {}", reg.department));
                                                    }
                                                    let team_note = if !reg.team_name.is_empty() {
                                                        reg.team_name.clone()
                                                    } else {
                                                        reg.team_members.join(", ")
                                                    };
                                                    let date_str = format_short_date(&reg.registered_at, false);
    view! {
                                                        <tr class="transition-colors hover:bg-[#FDFAF5]">
                                                            <td class="whitespace-nowrap px-4 py-3.5 font-mono text-[13px] font-bold text-[#7A1620]">
                                                                {reg.ticket_id.clone()}
                                                            </td>
                                                            <td class="px-4 py-3.5">
                                                                <div class="font-semibold text-[#2E1C11]">{reg.full_name.clone()}</div>
                                                                <div class="text-[12.5px] text-[#5C3D2E]">{reg.email.clone()}</div>
                                                                {(!reg.phone.is_empty()).then(|| view! {
                                                                    <div class="text-[12px] text-[#7A5A46]">{reg.phone.clone()}</div>
                                                                })}
                                                            </td>
                                                            <td class="px-4 py-3.5">
                                                                <div class="max-w-[220px] truncate font-medium text-[#2E1C11]">{inst}</div>
                                                                <div class="text-[12px] text-[#7A5A46]">{sub_inst}</div>
                                                            </td>
                                                            <td class="px-4 py-3.5">
                                                                <div class="flex max-w-[240px] flex-wrap gap-1">
                                                                    {if reg.event_details.is_empty() {
    view! { <span class="text-[12px] italic text-[#9B7E68]">"No active event"</span> }.into_any()
                                                                    } else {
                                                                        reg.event_details
                                                                            .iter()
                                                                            .map(|ev| view! {
                                                                                <span class="rounded-[5px] bg-[#FCEEEF] px-2 py-0.5 text-[12px] font-semibold text-[#7A1620]">
                                                                                    {ev.name.clone()}
                                                                                </span>
                                                                            })
                                                                            .collect_view()
                                                                            .into_any()
                                                                    }}
                                                                </div>
                                                                {(!team_note.is_empty()).then(|| view! {
                                                                    <div class="mt-1 max-w-[240px] truncate text-[12px] text-[#6B4A35]">
                                                                        {format!("Team: {team_note}")}
                                                                    </div>
                                                                })}
                                                            </td>
                                                            <td class="whitespace-nowrap px-4 py-3.5 text-[13px] text-[#6B4A35]">{date_str}</td>
                                                            <td class="whitespace-nowrap px-4 py-3.5 text-right">
                                                                <div class="inline-flex items-center gap-1.5">
                                                                    <button
                                                                        type="button"
                                                                        on:click=move |_| viewing_pass.set(Some(PassModalData {
                                                                            registered_events: reg_view.event_details.clone(),
                                                                            registration: reg_view.clone(),
                                                                        }))
                                                                        class="ui-transition inline-flex items-center gap-1 rounded-[7px] border border-[#D4A017]/55 bg-[#FEF5D6] px-2.5 py-1.5 text-[12.5px] font-semibold text-[#5E3E04] hover:bg-[#F4D160] cursor-pointer"
                                                                    >
                                                                        <IconEye class="h-3.5 w-3.5" />
                                                                        <span>"Pass"</span>
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        on:click=move |_| request_delete_reg(reg_del.clone())
                                                                        aria-label=format!("Remove {}", reg.full_name)
                                                                        title="Remove registration"
                                                                        class="ui-transition flex h-8 w-8 items-center justify-center rounded-[7px] border border-[#D9C7AC] bg-[#FFFFFF] text-[#7A5A46] hover:border-[#7A1620] hover:bg-[#FCEEEF] hover:text-[#7A1620] cursor-pointer"
                                                                    >
                                                                        <IconTrash2 class="h-3.5 w-3.5" />
                                                                    </button>
                                                                </div>
                                                            </td>
                                                        </tr>
                                                    }
                                                })
                                                .collect_view()}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    }.into_any()
                }}
            </section>
        }
    };

    view! {
        <Show
            when=move || !checking_session.get()
            fallback=|| view! {
                <div class="flex min-h-[100dvh] items-center justify-center bg-[#FAF6EF] p-4 text-[#5C3D2E]">
                    <div class="flex items-center gap-2.5 text-[14px] font-medium">
                        <IconLoader2 class="h-5 w-5 animate-spin text-[#7A1620]" />
                        <span>"Loading admin..."</span>
                    </div>
                </div>
            }
        >
            <Show
                when=move || is_authenticated.get()
                fallback=move || view! {
                    <div class="flex min-h-[100dvh] items-center justify-center bg-[#FAF6EF] p-4">
                        <div class="w-full max-w-sm overflow-hidden rounded-[14px] border border-[#DFCCB2] bg-[#FFFFFF] shadow-[0_18px_50px_rgba(46,28,17,0.12)]">
                            <div class="h-1 w-full bg-gradient-to-r from-[#7A1620] via-[#D4A017] to-[#7A1620]" />
                            <div class="p-6 sm:p-8">
                                <div class="mb-6 flex flex-col items-center text-center">
                                    <img
                                        src="assets/midas-touch-logo.webp"
                                        alt="Midas Touch crest"
                                        width="58"
                                        height="58"
                                        decoding="async"
                                        class="h-14 w-14 rounded-full object-contain"
                                    />
                                    <h1 class="font-royal-serif mt-3 text-[26px] font-bold leading-tight text-[#7A1620]">
                                        "Admin Sign In"
                                    </h1>
                                    <p class="mt-0.5 text-[13px] text-[#7A5A46]">"Midas Touch"</p>
                                </div>

                                <Show when=move || !auth_error.get().is_empty()>
                                    <div
                                        role="alert"
                                        class="mb-4 flex items-center gap-2 rounded-[8px] border border-[#7A1620]/30 bg-[#FCEEEF] p-3 text-[13px] font-medium text-[#7A1620]"
                                    >
                                        <IconAlertCircle class="h-4 w-4 shrink-0" />
                                        <span>{move || auth_error.get()}</span>
                                    </div>
                                </Show>

                                <form on:submit=on_login class="space-y-4">
                                    <div>
                                        <label for="admin-passcode" class="mb-1.5 block text-[13px] font-semibold text-[#4A2F1D]">
                                            "Passcode"
                                        </label>
                                        <div class="relative">
                                            <IconLock class="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B7E68]" />
                                            <input
                                                id="admin-passcode"
                                                type=move || if show_passcode.get() { "text" } else { "password" }
                                                prop:value=move || passcode.get()
                                                on:input=move |ev| passcode.set(event_target_value(&ev))
                                                placeholder="Enter passcode"
                                                class="ui-transition w-full rounded-[8px] border border-[#D9C7AC] bg-[#FAF6EF] py-2.5 pl-9 pr-10 text-[15px] text-[#2E1C11] placeholder-[#9B7E68] outline-none focus:border-[#7A1620] focus:bg-[#FFFFFF] focus:ring-2 focus:ring-[#D4A017]/25"
                                                autofocus=true
                                            />
                                            <button
                                                type="button"
                                                on:click=move |_| show_passcode.update(|v| *v = !*v)
                                                aria-label=move || if show_passcode.get() { "Hide passcode" } else { "Show passcode" }
                                                class="no-depth absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#7A5A46] hover:text-[#7A1620] cursor-pointer"
                                            >
                                                <Show
                                                    when=move || show_passcode.get()
                                                    fallback=|| view! { <IconEye class="h-4 w-4" /> }
                                                >
                                                    <IconEyeOff class="h-4 w-4" />
                                                </Show>
                                            </button>
                                        </div>
                                    </div>

                                    <button
                                        type="submit"
                                        disabled=move || signing_in.get()
                                        class="ui-transition inline-flex h-11 w-full items-center justify-center gap-2 rounded-[8px] bg-[#7A1620] text-[15px] font-semibold text-[#FFFFFF] hover:bg-[#961D29] disabled:opacity-60 cursor-pointer"
                                    >
                                        <Show
                                            when=move || signing_in.get()
                                            fallback=|| view! { <span>"Sign in"</span> }
                                        >
                                            <IconLoader2 class="h-4 w-4 animate-spin" />
                                            <span>"Signing in..."</span>
                                        </Show>
                                    </button>
                                </form>

                                <div class="mt-5 text-center">
                                    <button
                                        type="button"
                                        on:click=move |_| on_back_to_site.run(())
                                        class="no-depth ui-transition text-[13.5px] font-medium text-[#6B4A35] hover:text-[#7A1620] cursor-pointer"
                                    >
                                        "← Back to website"
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                }
            >
                <div class="min-h-[100dvh] bg-[#FAF6EF] pb-16 text-[#2E1C11]">
                    <header class="sticky top-0 z-30 border-b border-[#D4A017]/55 bg-[#6E141D] text-[#FFFFFF] shadow-sm">
                        <div class="site-container flex h-15 items-center justify-between gap-3">
                            <div class="flex min-w-0 items-center gap-2.5 sm:gap-3">
                                <button
                                    type="button"
                                    on:click=move |_| on_back_to_site.run(())
                                    class="ui-transition inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[7px] border border-[#9E4750] bg-[#550F16] px-2.5 text-[13px] font-semibold text-[#FFFFFF] hover:bg-[#440C12] cursor-pointer"
                                >
                                    <IconArrowLeft class="h-4 w-4" />
                                    <span class="hidden sm:inline">"Site"</span>
                                </button>
                                <div class="flex min-w-0 items-center gap-2">
                                    <img
                                        src="assets/midas-touch-logo.webp"
                                        alt=""
                                        width="30"
                                        height="30"
                                        decoding="async"
                                        class="h-7.5 w-7.5 shrink-0 rounded-full object-contain"
                                    />
                                    <span class="font-royal-serif truncate text-[18px] font-bold sm:text-[20px]">
                                        "Midas Touch"
                                    </span>
                                    <span class="hidden rounded-full border border-[#C9A24A]/70 bg-[#550F16] px-2 py-0.5 text-[11px] font-semibold text-[#F4D160] sm:inline">
                                        "Admin"
                                    </span>
                                </div>
                            </div>

                            <div class="flex shrink-0 items-center gap-2">
                                <button
                                    type="button"
                                    on:click=move |_| refresh_data()
                                    disabled=move || loading.get()
                                    aria-label="Refresh"
                                    title="Refresh"
                                    class="ui-transition flex h-9 w-9 items-center justify-center rounded-[7px] border border-[#9E4750] bg-[#550F16] text-[#FFFFFF] hover:bg-[#440C12] cursor-pointer"
                                >
                                    <Show
                                        when=move || loading.get()
                                        fallback=|| view! { <IconRefreshCw class="h-4 w-4" /> }
                                    >
                                        <IconRefreshCw class="h-4 w-4 animate-spin" />
                                    </Show>
                                </button>
                                <button
                                    type="button"
                                    on:click=on_logout
                                    class="ui-transition h-9 rounded-[7px] border border-[#9E4750] bg-[#550F16] px-3 text-[13px] font-semibold text-[#FFFFFF] hover:bg-[#440C12] cursor-pointer"
                                >
                                    "Sign out"
                                </button>
                            </div>
                        </div>
                    </header>

                    <main class="site-container pt-5 sm:pt-7">
                        // Summary Strip
                        {move || {
                            let st = stats.get();
                            let ev_count = events.get().len();
                            let total_count = st.as_ref().map(|s| s.total_registrations).unwrap_or_else(|| registrations.get().len() as u32);
                            let unique_count = st.as_ref().map(|s| s.unique_participants).unwrap_or(0);
                            let seats_filled = st.as_ref().map(|s| s.total_seats_filled).unwrap_or(0);
                            let total_cap = st.as_ref().map(|s| s.total_capacity).unwrap_or(0);
                            let pct = st.as_ref().map(|s| s.overall_fill_percentage.min(100)).unwrap_or(0);
                            let top_name = st.as_ref().and_then(|s| s.top_event.as_ref()).map(|t| t.name.clone()).unwrap_or_else(|| "—".to_string());
                            let top_sub = st.as_ref().and_then(|s| s.top_event.as_ref()).map(|t| format!("{} joined", t.registered_count)).unwrap_or_else(|| "No entries yet".to_string());
                            let p_sub = if unique_count > 0 && unique_count != total_count {
                                format!("{unique_count} unique people")
                            } else {
                                "View everyone".to_string()
                            };
    view! {
                                <div class="mb-6 grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
                                    <button
                                        type="button"
                                        on:click=move |_| active_tab.set("events".to_string())
                                        class="ui-transition rounded-[12px] border border-[#E3D5BE] bg-[#FFFFFF] p-4 text-left hover:border-[#C9971C] cursor-pointer"
                                    >
                                        <div class="flex items-center justify-between text-[12.5px] font-semibold text-[#6B4A35]">
                                            <span>"Events"</span>
                                            <IconCalendar class="h-4 w-4 text-[#7A1620]" />
                                        </div>
                                        <div class="font-royal-serif mt-1.5 text-[30px] font-bold leading-none text-[#2E1C11]">{ev_count}</div>
                                        <div class="mt-1 text-[12px] text-[#7A5A46]">"Manage events"</div>
                                    </button>

                                    <button
                                        type="button"
                                        on:click=move |_| {
                                            selected_event_filter.set("all".to_string());
                                            active_tab.set("participants".to_string());
                                        }
                                        class="ui-transition rounded-[12px] border border-[#E3D5BE] bg-[#FFFFFF] p-4 text-left hover:border-[#C9971C] cursor-pointer"
                                    >
                                        <div class="flex items-center justify-between text-[12.5px] font-semibold text-[#6B4A35]">
                                            <span>"Participants"</span>
                                            <IconUsers class="h-4 w-4 text-[#7A1620]" />
                                        </div>
                                        <div class="font-royal-serif mt-1.5 text-[30px] font-bold leading-none text-[#7A1620]">{total_count}</div>
                                        <div class="mt-1 text-[12px] text-[#7A5A46]">{p_sub}</div>
                                    </button>

                                    <div class="rounded-[12px] border border-[#E3D5BE] bg-[#FFFFFF] p-4">
                                        <div class="flex items-center justify-between text-[12.5px] font-semibold text-[#6B4A35]">
                                            <span>"Seats filled"</span>
                                            <span class="text-[12px] font-bold text-[#7A1620]">{format!("{pct}%")}</span>
                                        </div>
                                        <div class="font-royal-serif mt-1.5 text-[30px] font-bold leading-none text-[#2E1C11]">
                                            {seats_filled}
                                            <span class="ml-1 font-sans text-[13px] font-normal text-[#7A5A46]">{format!("/ {total_cap}")}</span>
                                        </div>
                                        <div class="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE3CE]">
                                            <div class="h-full w-full origin-left rounded-full bg-[#7A1620] will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]" style=format!("transform: scaleX({});", (pct as f64 / 100.0).clamp(0.0, 1.0)) />
                                        </div>
                                    </div>

                                    <div class="rounded-[12px] border border-[#E3D5BE] bg-[#FFFFFF] p-4">
                                        <div class="flex items-center justify-between text-[12.5px] font-semibold text-[#6B4A35]">
                                            <span>"Most popular"</span>
                                            <IconTrophy class="h-4 w-4 text-[#C9971C]" />
                                        </div>
                                        <div class="font-royal-serif mt-1.5 truncate text-[20px] font-bold leading-snug text-[#2E1C11] sm:text-[22px]">{top_name}</div>
                                        <div class="mt-0.5 text-[12px] text-[#7A5A46]">{top_sub}</div>
                                    </div>
                                </div>
                            }
                        }}

                        // Two Clear Tabs
                        <div
                            role="tablist"
                            aria-label="Admin sections"
                            class="mb-6 grid w-full grid-cols-2 gap-1 rounded-[10px] border border-[#DFCCB2] bg-[#FFFFFF] p-1 sm:inline-flex sm:w-auto"
                        >
                            <button
                                type="button"
                                role="tab"
                                aria-selected=move || if active_tab.get() == "events" { "true" } else { "false" }
                                on:click=move |_| active_tab.set("events".to_string())
                                class=move || {
                                    if active_tab.get() == "events" {
                                        "ui-transition inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[7px] bg-[#7A1620] px-4 py-2 text-[14px] font-semibold text-[#FFFFFF] shadow-xs cursor-pointer"
                                    } else {
                                        "ui-transition inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[7px] px-4 py-2 text-[14px] font-semibold text-[#5C3D2E] hover:bg-[#FAF6EF] hover:text-[#7A1620] cursor-pointer"
                                    }
                                }
                            >
                                <IconCalendar class="h-4 w-4 shrink-0" />
                                <span>{move || format!("Events ({})", events.get().len())}</span>
                            </button>

                            <button
                                type="button"
                                role="tab"
                                aria-selected=move || if active_tab.get() == "participants" { "true" } else { "false" }
                                on:click=move |_| active_tab.set("participants".to_string())
                                class=move || {
                                    if active_tab.get() == "participants" {
                                        "ui-transition inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[7px] bg-[#7A1620] px-4 py-2 text-[14px] font-semibold text-[#FFFFFF] shadow-xs cursor-pointer"
                                    } else {
                                        "ui-transition inline-flex min-h-[40px] items-center justify-center gap-2 rounded-[7px] px-4 py-2 text-[14px] font-semibold text-[#5C3D2E] hover:bg-[#FAF6EF] hover:text-[#7A1620] cursor-pointer"
                                    }
                                }
                            >
                                <IconUsers class="h-4 w-4 shrink-0" />
                                <span>{move || {
                                    let n = stats.get().map(|s| s.total_registrations).unwrap_or_else(|| registrations.get().len() as u32);
                                    format!("Participants ({n})")
                                }}</span>
                            </button>
                        </div>

                        {move || match active_tab.get().as_str() {
                            "participants" => render_participants_tab().into_any(),
                            _ => render_events_tab().into_any(),
                        }}
                    </main>

                    // Edit Event Modal
                    {move || editing_event.get().map(|ev| view! {
                        <EditEventModal
                            event=ev
                            on_close=Callback::new(move |_| editing_event.set(None))
                            on_save=Callback::new(move |saved: SavedEventPayload| {
                                editing_event.set(None);
                                refresh_data();
                                let nm = saved.event.map(|e| e.name).filter(|s| !s.is_empty()).unwrap_or_else(|| "event".to_string());
                                let msg = if saved.is_new { format!("Added \"{nm}\".") } else { format!("Saved \"{nm}\".") };
                                let actions = saved.export_sheet.map(|s| ToastActions {
                                    csv_url: s.csv_url,
                                    csv_filename: s.csv_filename,
                                    excel_url: s.excel_url,
                                    excel_filename: s.excel_filename,
                                });
                                push_toast(msg, false, actions);
                            })
                            on_delete_request=Callback::new(move |ev_del: EventRecord| {
                                let live = events.get_untracked().into_iter().find(|e| e.id == ev_del.id).unwrap_or(ev_del);
                                request_delete_event(live);
                            })
                        />
                    })}

                    // Pass Preview Modal
                    {move || viewing_pass.get().map(|pass| view! {
                        <DelegatePassModal data=pass on_close=Callback::new(move |_| viewing_pass.set(None)) />
                    })}

                    // Confirm Modal
                    {move || confirm_state.get().map(|cfg| view! {
                        <div class="fixed inset-0 z-[60] flex items-center justify-center p-4">
                            <div
                                on:click=move |_| {
                                    if !confirm_busy.get_untracked() {
                                        confirm_state.set(None);
                                    }
                                }
                                class="mt-anim-fade-in fixed inset-0 bg-[#2E1C11]/60"
                            />
                            <div
                                role="alertdialog"
                                aria-modal="true"
                                class="mt-anim-scale-in relative z-10 w-full max-w-md rounded-[14px] border border-[#DFCCB2] bg-[#FFFFFF] p-6 text-[#2E1C11] shadow-[0_24px_60px_rgba(46,28,17,0.3)]"
                            >
                                <div class="mb-4 flex items-start gap-3">
                                    <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[#FCEEEF] text-[#7A1620]">
                                        <IconAlertTriangle class="h-5 w-5" />
                                    </div>
                                    <div>
                                        <h3 class="font-royal-serif text-[22px] font-bold leading-snug text-[#2E1C11]">{cfg.title}</h3>
                                        <p class="mt-1 text-[14px] leading-relaxed text-[#5C3D2E]">{cfg.message}</p>
                                    </div>
                                </div>
                                {cfg.warning_note.map(|w| view! {
                                    <div class="mb-5 rounded-[8px] border border-[#D4A017]/50 bg-[#FEF5D6] px-3.5 py-2.5 text-[13px] text-[#5E3E04]">
                                        {w}
                                    </div>
                                })}
                                <div class="flex items-center justify-end gap-2.5">
                                    <button
                                        type="button"
                                        disabled=move || confirm_busy.get()
                                        on:click=move |_| confirm_state.set(None)
                                        class="ui-transition rounded-[8px] border border-[#D9C7AC] bg-[#FFFFFF] px-4 py-2 text-[14px] font-semibold text-[#5C3D2E] hover:border-[#5C3D2E] hover:text-[#2E1C11] disabled:opacity-50 cursor-pointer"
                                    >
                                        "Keep it"
                                    </button>
                                    <button
                                        type="button"
                                        disabled=move || confirm_busy.get()
                                        on:click=handle_confirm
                                        class="ui-transition inline-flex items-center gap-1.5 rounded-[8px] bg-[#7A1620] px-4 py-2 text-[14px] font-semibold text-[#FFFFFF] hover:bg-[#961D29] disabled:opacity-60 cursor-pointer"
                                    >
                                        <Show
                                            when=move || confirm_busy.get()
                                            fallback=move || view! {
                                                <IconTrash2 class="h-4 w-4" />
                                                <span>{cfg.confirm_label.clone()}</span>
                                            }
                                        >
                                            <IconLoader2 class="h-4 w-4 animate-spin" />
                                            <span>"Removing..."</span>
                                        </Show>
                                    </button>
                                </div>
                            </div>
                        </div>
                    })}

                    // Toasts
                    <div
                        aria-live="polite"
                        class="pointer-events-none fixed bottom-4 right-4 z-[70] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-2 pb-[env(safe-area-inset-bottom)]"
                    >
                        <For
                            each=move || toasts.get()
                            key=|t| t.id.clone()
                            children=move |toast| {
                                let tid = toast.id.clone();
                                let wrap = if toast.is_error {
                                    "pointer-events-auto mt-anim-toast rounded-[10px] border border-[#7A1620]/35 bg-[#FCEEEF] p-3.5 text-[#5B0F17] shadow-[0_12px_30px_rgba(46,28,17,0.18)]"
                                } else {
                                    "pointer-events-auto mt-anim-toast rounded-[10px] border border-[#D9C7AC] bg-[#FFFFFF] p-3.5 text-[#2E1C11] shadow-[0_12px_30px_rgba(46,28,17,0.18)]"
                                };
    view! {
                                    <div class=wrap>
                                        <div class="flex items-start gap-2.5">
                                            {if toast.is_error {
    view! { <IconAlertCircle class="mt-0.5 h-4 w-4 shrink-0 text-[#9E1420]" /> }.into_any()
                                            } else {
    view! { <IconCheckCircle2 class="mt-0.5 h-4 w-4 shrink-0 text-[#2D6A4F]" /> }.into_any()
                                            }}
                                            <div class="min-w-0 flex-1">
                                                <p class="text-[13.5px] font-medium leading-snug">{toast.message}</p>
                                                {toast.actions.map(|acts| {
                                                    let cu = acts.csv_url;
                                                    let cf = acts.csv_filename;
                                                    let eu = acts.excel_url;
                                                    let ef = acts.excel_filename;
    view! {
                                                        <div class="mt-2 flex flex-wrap gap-2">
                                                            <button
                                                                type="button"
                                                                on:click=move |_| download_file(eu.clone(), ef.clone(), format!("toast-{ef}"))
                                                                class="ui-transition inline-flex items-center gap-1 rounded-[6px] border border-[#D4A017]/60 bg-[#FEF5D6] px-2.5 py-1 text-[12px] font-semibold text-[#5E3E04] hover:bg-[#F4D160] cursor-pointer"
                                                            >
                                                                <IconFileSpreadsheet class="h-3 w-3" />
                                                                <span>"Download Excel"</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                on:click=move |_| download_file(cu.clone(), cf.clone(), format!("toast-{cf}"))
                                                                class="ui-transition inline-flex items-center gap-1 rounded-[6px] border border-[#D9C7AC] bg-[#FAF6EF] px-2.5 py-1 text-[12px] font-semibold text-[#5C3D2E] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
                                                            >
                                                                <IconDownload class="h-3 w-3" />
                                                                <span>"CSV"</span>
                                                            </button>
                                                        </div>
                                                    }
                                                })}
                                            </div>
                                            <button
                                                type="button"
                                                on:click=move |_| toasts.update(|list| list.retain(|t| t.id != tid))
                                                aria-label="Dismiss"
                                                class="no-depth text-[#7A5A46] hover:text-[#7A1620] cursor-pointer"
                                            >
                                                <IconX class="h-4 w-4" />
                                            </button>
                                        </div>
                                    </div>
                                }
                            }
                        />
                    </div>
                </div>
            </Show>
        </Show>
    }
}
