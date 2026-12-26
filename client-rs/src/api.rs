use js_sys::{Array, Date, Math, Reflect};
use std::cell::RefCell;
use std::rc::Rc;
use wasm_bindgen::prelude::*;
use wasm_bindgen::JsCast;
use wasm_bindgen_futures::JsFuture;
use web_sys::{
    window, CanvasRenderingContext2d, Headers, HtmlAnchorElement, HtmlCanvasElement, HtmlElement,
    Request, RequestCredentials, RequestInit, Response, ScrollBehavior, ScrollIntoViewOptions,
    ScrollLogicalPosition, ScrollToOptions, Storage, Url,
};

pub const ADMIN_TOKEN_KEY: &str = "midas_admin_token";

pub struct ApiResponse {
    pub status: u16,
    pub ok: bool,
    pub content_type: String,
    pub body: String,
}

pub async fn fetch_text(
    url: &str,
    method: &str,
    bearer_token: Option<&str>,
    json_body: Option<&str>,
    include_credentials: bool,
) -> Result<ApiResponse, String> {
    let win = window().ok_or_else(|| "Missing browser window".to_string())?;
    let opts = RequestInit::new();
    opts.set_method(method);
    if include_credentials {
        opts.set_credentials(RequestCredentials::Include);
    }

    let headers = Headers::new().map_err(|_| "Failed to create headers".to_string())?;
    if let Some(body) = json_body {
        headers
            .set("Content-Type", "application/json")
            .map_err(|_| "Failed to set Content-Type".to_string())?;
        opts.set_body(&JsValue::from_str(body));
    }
    if let Some(token) = bearer_token {
        let trimmed = token.trim();
        if !trimmed.is_empty() {
            headers
                .set("Authorization", &format!("Bearer {trimmed}"))
                .map_err(|_| "Failed to set Authorization".to_string())?;
        }
    }
    opts.set_headers(&headers);

    let req = Request::new_with_str_and_init(url, &opts)
        .map_err(|e| format!("Request creation failed: {e:?}"))?;
    let resp_val = JsFuture::from(win.fetch_with_request(&req))
        .await
        .map_err(|e| format!("Network request failed: {e:?}"))?;
    let resp: Response = resp_val
        .dyn_into()
        .map_err(|_| "Invalid fetch response".to_string())?;

    let content_type = resp
        .headers()
        .get("content-type")
        .ok()
        .flatten()
        .unwrap_or_default();
    let status = resp.status();
    let ok = resp.ok();
    let text_promise = resp
        .text()
        .map_err(|_| "Failed reading response text".to_string())?;
    let body = JsFuture::from(text_promise)
        .await
        .map_err(|_| "Failed decoding response text".to_string())?
        .as_string()
        .unwrap_or_default();

    Ok(ApiResponse {
        status,
        ok,
        content_type,
        body,
    })
}

pub async fn download_authenticated_file(
    url: &str,
    fallback_filename: &str,
    bearer_token: Option<&str>,
) -> Result<(u16, String), String> {
    let win = window().ok_or_else(|| "Missing browser window".to_string())?;
    let doc = win.document().ok_or_else(|| "Missing document".to_string())?;
    let opts = RequestInit::new();
    opts.set_method("GET");
    opts.set_credentials(RequestCredentials::Include);

    let headers = Headers::new().map_err(|_| "Failed to create headers".to_string())?;
    if let Some(token) = bearer_token {
        let trimmed = token.trim();
        if !trimmed.is_empty() {
            let _ = headers.set("Authorization", &format!("Bearer {trimmed}"));
        }
    }
    opts.set_headers(&headers);

    let req = Request::new_with_str_and_init(url, &opts)
        .map_err(|_| "Request creation failed".to_string())?;
    let resp_val = JsFuture::from(win.fetch_with_request(&req))
        .await
        .map_err(|_| "Network error while downloading file".to_string())?;
    let resp: Response = resp_val
        .dyn_into()
        .map_err(|_| "Invalid download response".to_string())?;

    if !resp.ok() {
        let status = resp.status();
        let text = if let Ok(p) = resp.text() {
            JsFuture::from(p)
                .await
                .ok()
                .and_then(|v| v.as_string())
                .unwrap_or_default()
        } else {
            String::new()
        };
        let msg = serde_json::from_str::<serde_json::Value>(&text)
            .ok()
            .and_then(|v| v.get("message").and_then(|m| m.as_str()).map(String::from))
            .unwrap_or_else(|| "Failed to download export file.".to_string());
        return Ok((status, msg));
    }

    let disposition = resp
        .headers()
        .get("content-disposition")
        .ok()
        .flatten()
        .unwrap_or_default();
    let filename = extract_filename(&disposition).unwrap_or_else(|| fallback_filename.to_string());

    let blob_val = JsFuture::from(
        resp.blob()
            .map_err(|_| "Failed reading download blob".to_string())?,
    )
    .await
    .map_err(|_| "Failed decoding blob".to_string())?;
    let blob: web_sys::Blob = blob_val
        .dyn_into()
        .map_err(|_| "Invalid blob object".to_string())?;

    let object_url = Url::create_object_url_with_blob(&blob)
        .map_err(|_| "Failed creating object URL".to_string())?;
    let anchor: HtmlAnchorElement = doc
        .create_element("a")
        .map_err(|_| "Failed creating anchor".to_string())?
        .dyn_into()
        .map_err(|_| "Invalid anchor element".to_string())?;
    anchor.set_href(&object_url);
    anchor.set_download(&filename);
    if let Some(body) = doc.body() {
        let _ = body.append_child(&anchor);
        anchor.click();
        anchor.remove();
    }
    let _ = Url::revoke_object_url(&object_url);
    Ok((200, filename))
}

fn extract_filename(disposition: &str) -> Option<String> {
    let lower = disposition.to_lowercase();
    let idx = lower.find("filename=\"")?;
    let start = idx + 10;
    let rest = &disposition[start..];
    let end = rest.find('"')?;
    let name = rest[..end].trim();
    if name.is_empty() {
        None
    } else {
        Some(name.to_string())
    }
}

fn session_storage() -> Option<Storage> {
    window()?.session_storage().ok().flatten()
}

pub fn get_admin_token() -> String {
    session_storage()
        .and_then(|s| s.get_item(ADMIN_TOKEN_KEY).ok().flatten())
        .unwrap_or_default()
}

pub fn set_admin_token(token: &str) {
    if let Some(s) = session_storage() {
        let _ = s.set_item(ADMIN_TOKEN_KEY, token);
    }
}

pub fn clear_admin_session_storage() {
    if let Some(s) = session_storage() {
        let _ = s.remove_item(ADMIN_TOKEN_KEY);
        let _ = s.remove_item("midas_admin_auth");
    }
}

pub fn encode_uri_component(s: &str) -> String {
    js_sys::encode_uri_component(s)
        .as_string()
        .unwrap_or_else(|| s.to_string())
}

pub fn scroll_to_top_smooth() {
    if let Some(win) = window() {
        let opts = ScrollToOptions::new();
        opts.set_top(0.0);
        opts.set_behavior(ScrollBehavior::Smooth);
        win.scroll_to_with_scroll_to_options(&opts);
    }
}

pub fn scroll_into_view_smooth(id: &str, center: bool) {
    if let Some(el) = window().and_then(|w| w.document()).and_then(|d| d.get_element_by_id(id)) {
        let opts = ScrollIntoViewOptions::new();
        opts.set_behavior(ScrollBehavior::Smooth);
        if center {
            opts.set_block(ScrollLogicalPosition::Center);
        }
        el.scroll_into_view_with_scroll_into_view_options(&opts);
    }
}

pub fn focus_element_by_id(id: &str) {
    if let Some(el) = window().and_then(|w| w.document()).and_then(|d| d.get_element_by_id(id)) {
        if let Ok(html_el) = el.dyn_into::<HtmlElement>() {
            let _ = html_el.focus();
        }
    }
}

pub fn window_print() {
    if let Some(win) = window() {
        let _ = win.print();
    }
}

pub fn format_bytes(bytes: u64) -> String {
    if bytes == 0 {
        "—".to_string()
    } else if bytes < 1024 {
        format!("{bytes} B")
    } else {
        format!("{:.1} KB", bytes as f64 / 1024.0)
    }
}

/// Formats an ISO-8601 timestamp using the browser's `en-IN` locale.
fn format_locale_en_in(iso: &str, options: &[(&str, &str)], fallback: &str) -> String {
    if iso.trim().is_empty() {
        return fallback.to_string();
    }
    let date = Date::new(&JsValue::from_str(iso));
    if date.get_time().is_nan() {
        return fallback.to_string();
    }
    let opts = js_sys::Object::new();
    for (k, v) in options {
        let _ = Reflect::set(&opts, &JsValue::from_str(k), &JsValue::from_str(v));
    }
    if let Ok(val) = Reflect::get(&opts, &JsValue::from_str("hour12")) {
        if val.as_string().as_deref() == Some("true") {
            let _ = Reflect::set(&opts, &JsValue::from_str("hour12"), &JsValue::TRUE);
        }
    }
    let locales = Array::of1(&JsValue::from_str("en-IN"));
    date.to_locale_string("en-IN", &opts)
        .as_string()
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| {
            let _ = locales;
            fallback.to_string()
        })
}

pub fn format_pass_datetime(iso: &str) -> String {
    format_locale_en_in(
        iso,
        &[
            ("day", "2-digit"),
            ("month", "short"),
            ("year", "numeric"),
            ("hour", "2-digit"),
            ("minute", "2-digit"),
            ("hour12", "true"),
        ],
        "Confirmed",
    )
}

pub fn format_sync_time(iso: Option<&str>) -> String {
    let Some(s) = iso else {
        return "Not synced yet".to_string();
    };
    if s.trim().is_empty() {
        return "Not synced yet".to_string();
    }
    format_locale_en_in(
        s,
        &[
            ("day", "2-digit"),
            ("month", "short"),
            ("hour", "2-digit"),
            ("minute", "2-digit"),
            ("hour12", "true"),
        ],
        "—",
    )
}

pub fn format_short_date(iso: &str, include_year: bool) -> String {
    if iso.trim().is_empty() {
        return "—".to_string();
    }
    let date = Date::new(&JsValue::from_str(iso));
    if date.get_time().is_nan() {
        return "—".to_string();
    }
    let opts = js_sys::Object::new();
    let _ = Reflect::set(&opts, &JsValue::from_str("day"), &JsValue::from_str("2-digit"));
    let _ = Reflect::set(&opts, &JsValue::from_str("month"), &JsValue::from_str("short"));
    if include_year {
        let _ = Reflect::set(&opts, &JsValue::from_str("year"), &JsValue::from_str("numeric"));
    }
    date.to_locale_date_string("en-IN", &opts)
        .as_string()
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "—".to_string())
}

pub fn iso_timestamp_ms(iso: &str) -> f64 {
    if iso.trim().is_empty() {
        return 0.0;
    }
    let t = Date::new(&JsValue::from_str(iso)).get_time();
    if t.is_nan() { 0.0 } else { t }
}

pub fn now_ms() -> f64 {
    Date::now()
}

pub fn prefers_reduced_motion() -> bool {
    window()
        .and_then(|w| w.match_media("(prefers-reduced-motion: reduce)").ok().flatten())
        .map(|m| m.matches())
        .unwrap_or(false)
}

/// Lightweight pure-Rust canvas confetti burst (replaces `canvas-confetti`).
pub fn launch_confetti() {
    if prefers_reduced_motion() {
        return;
    }
    let Some(win) = window() else { return };
    let Some(doc) = win.document() else { return };
    let Some(body) = doc.body() else { return };

    let Ok(el) = doc.create_element("canvas") else { return };
    let Ok(canvas) = el.dyn_into::<HtmlCanvasElement>() else { return };
    let width = win.inner_width().ok().and_then(|v| v.as_f64()).unwrap_or(1024.0);
    let height = win.inner_height().ok().and_then(|v| v.as_f64()).unwrap_or(768.0);
    canvas.set_width(width as u32);
    canvas.set_height(height as u32);
    let _ = canvas.set_attribute(
        "style",
        "position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;",
    );
    let _ = body.append_child(&canvas);

    let Ok(Some(ctx_obj)) = canvas.get_context("2d") else {
        canvas.remove();
        return;
    };
    let Ok(ctx) = ctx_obj.dyn_into::<CanvasRenderingContext2d>() else {
        canvas.remove();
        return;
    };

    const COLORS: &[&str] = &["#C9A24A", "#7A1620", "#F5EEDB", "#121A2E", "#E4C26B"];
    struct Particle {
        x: f64,
        y: f64,
        vx: f64,
        vy: f64,
        size: f64,
        angle: f64,
        spin: f64,
        color: &'static str,
    }

    let origin_x = width * 0.5;
    let origin_y = height * 0.6;
    let mut particles: Vec<Particle> = (0..78)
        .map(|i| {
            let spread = (Math::random() - 0.5) * 1.15;
            let speed = 6.0 + Math::random() * 9.5;
            Particle {
                x: origin_x,
                y: origin_y,
                vx: spread.sin() * speed * 1.45,
                vy: -spread.cos() * speed - 3.5,
                size: 5.0 + Math::random() * 6.0,
                angle: Math::random() * std::f64::consts::TAU,
                spin: (Math::random() - 0.5) * 0.25,
                color: COLORS[i % COLORS.len()],
            }
        })
        .collect();

    let cb: Rc<RefCell<Option<Closure<dyn FnMut()>>>> = Rc::new(RefCell::new(None));
    let cb_clone = cb.clone();
    let frame = Rc::new(RefCell::new(0u32));
    let frame_clone = frame.clone();
    let max_frames = 95u32;

    *cb.borrow_mut() = Some(Closure::new(move || {
        let mut f = frame_clone.borrow_mut();
        *f += 1;
        let progress = *f as f64 / max_frames as f64;
        ctx.clear_rect(0.0, 0.0, width, height);
        ctx.set_global_alpha((1.0 - progress).max(0.0));

        for p in &mut particles {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.28;
            p.vx *= 0.99;
            p.angle += p.spin;
            ctx.save();
            let _ = ctx.translate(p.x, p.y);
            let _ = ctx.rotate(p.angle);
            ctx.set_fill_style_str(p.color);
            ctx.fill_rect(-p.size / 2.0, -p.size / 3.0, p.size, p.size * 0.65);
            ctx.restore();
        }

        if *f < max_frames {
            if let Some(w) = window() {
                if let Some(closure) = cb_clone.borrow().as_ref() {
                    let _ = w.request_animation_frame(closure.as_ref().unchecked_ref());
                }
            }
        } else {
            canvas.remove();
            let _ = cb_clone.borrow_mut().take();
        }
    }));

    if let Some(closure) = cb.borrow().as_ref() {
        let _ = win.request_animation_frame(closure.as_ref().unchecked_ref());
    };
}
