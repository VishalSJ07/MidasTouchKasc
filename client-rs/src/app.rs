use crate::api::fetch_text;
use crate::components::admin_dashboard::AdminDashboard;
use crate::components::delegate_pass_modal::DelegatePassModal;
use crate::components::desktop_dock::DesktopDock;
use crate::components::event_card::EventCard;
use crate::components::event_details_modal::EventDetailsModal;
use crate::components::footer::Footer;
use crate::components::gallery_section::GallerySection;
use crate::components::hero::Hero;
use crate::components::institutional_header::InstitutionalHeader;
use crate::components::mobile_dock::MobileDock;
use crate::components::navbar::Navbar;
use crate::components::registration_form::RegistrationForm;
use crate::icons::{
    IconArrowRight, IconCalendar, IconCamera, IconExternalLink, IconFeather, IconHome,
    IconKeyRound, IconPhone, IconScale, IconSettings, IconTrophy, IconUserCheck, IconX,
};
use crate::models::{fallback_events, EventRecord, EventsResponse, PassModalData};
use leptos::html;
use leptos::prelude::*;
use leptos::task::spawn_local;
use std::time::Duration;
use wasm_bindgen::closure::Closure;
use wasm_bindgen::JsCast;
use web_sys::{MouseEvent, PointerEvent};

const MOBILE_DRAWER_ITEMS: &[(&str, &str)] = &[
    ("home", "Home"),
    ("events", "Events"),
    ("about", "About"),
    ("gallery", "Gallery"),
    ("contact", "Contact"),
    ("register", "Register"),
];

const MOBILE_DRAWER_LAST_INDEX: f64 = 5.0;

fn drawer_slot_from_rect(client_y: i32, rect_top: f64, rect_height: f64) -> f64 {
    if rect_height <= 0.0 {
        return 0.0;
    }
    let slot_height = rect_height / (MOBILE_DRAWER_ITEMS.len() as f64);
    let raw = (client_y as f64 - rect_top) / slot_height - 0.5;
    raw.clamp(0.0, MOBILE_DRAWER_LAST_INDEX)
}

fn is_valid_page(s: &str) -> bool {
    matches!(
        s,
        "home" | "events" | "about" | "gallery" | "contact" | "register" | "admin"
    )
}

fn page_title(page: &str) -> &'static str {
    match page {
        "events" => "Events — Midas Touch",
        "about" => "About & Schedule — Midas Touch",
        "gallery" => "Gallery — Midas Touch",
        "contact" => "Contact — Midas Touch",
        "register" => "Register — Midas Touch",
        "admin" => "Admin — Midas Touch",
        _ => "Midas Touch — National Inter-Collegiate Conclave | Kongunadu Arts and Science College",
    }
}

fn page_href(page: &str) -> String {
    if page.is_empty() || page == "home" {
        "/".to_string()
    } else {
        format!("/{page}")
    }
}

fn route_from_pathname(pathname: &str) -> Option<String> {
    let seg = pathname
        .trim_matches('/')
        .split('/')
        .next()
        .unwrap_or("")
        .to_lowercase();
    if seg.is_empty() || seg == "index.html" || seg == "home" {
        Some("home".to_string())
    } else if is_valid_page(&seg) {
        Some(seg)
    } else {
        None
    }
}

fn parse_route() -> String {
    let Some(win) = web_sys::window() else {
        return "home".to_string();
    };
    let loc = win.location();
    let path = loc.pathname().unwrap_or_default();
    if let Some(p) = route_from_pathname(&path) {
        if p != "home" {
            return p;
        }
    }
    let hash = loc.hash().unwrap_or_default();
    let trimmed = hash.trim().trim_start_matches('#').trim_start_matches('/').to_lowercase();
    if !trimmed.is_empty() {
        let key = trimmed.split(['/', '?']).next().unwrap_or("");
        if is_valid_page(key) {
            return key.to_string();
        }
    }
    "home".to_string()
}

fn scroll_to_top_instant() {
    if let Some(win) = web_sys::window() {
        win.scroll_to_with_x_and_y(0.0, 0.0);
    }
}

#[component]
fn GoldDiamondDivider(#[prop(optional)] light: bool) -> impl IntoView {
    let line_cls = if light {
        "h-px w-20 sm:w-28 bg-[#C9A24A]/65"
    } else {
        "h-px w-20 sm:w-28 bg-[#B48A3B]/65"
    };
    view! {
        <div class="mx-auto mt-3 flex items-center justify-center gap-3" aria-hidden="true">
            <span class=line_cls />
            <span class="h-2 w-2 rotate-45 bg-[#C9A24A]" />
            <span class=line_cls />
        </div>
    }
}

#[component]
fn RomanSeal(numeral: &'static str) -> impl IntoView {
    let grad_id = format!("seal-{numeral}");
    let fill_url = format!("url(#{grad_id})");
    view! {
        <div class="relative mx-auto flex h-16 w-16 items-center justify-center">
            <svg viewBox="0 0 72 72" aria-hidden="true" class="h-16 w-16 drop-shadow-[0_4px_8px_rgba(0,0,0,0.45)]">
                <defs>
                    <radialGradient id=grad_id cx="38%" cy="35%" r="65%">
                        <stop offset="0%" stop-color="#A6222D" />
                        <stop offset="72%" stop-color="#75131D" />
                        <stop offset="100%" stop-color="#4A0A10" />
                    </radialGradient>
                </defs>
                <path
                    d="M36 3 L42 7 L49 5 L52 11 L59 12 L60 19 L66 23 L64 30 L69 36 L64 42 L66 49 L60 53 L59 60 L52 61 L49 67 L42 65 L36 69 L30 65 L23 67 L20 61 L13 60 L12 53 L6 49 L8 42 L3 36 L8 30 L6 23 L12 19 L13 12 L20 11 L23 5 L30 7 Z"
                    fill=fill_url
                    stroke="#46090F"
                    stroke-width="1.2"
                />
                <circle cx="36" cy="36" r="22" fill="none" stroke="#D5AE58" stroke-width="1.2" opacity="0.85" />
            </svg>
            <span class="font-royal-serif absolute text-[22px] font-bold text-[#F5E3B3]">
                {numeral}
            </span>
        </div>
    }
}

#[component]
pub fn App() -> impl IntoView {
    let current_page = RwSignal::new(parse_route());
    let events = RwSignal::new(Vec::<EventRecord>::new());
    let loading_events = RwSignal::new(true);
    let selected_category = RwSignal::new("all".to_string());
    let active_details_event = RwSignal::new(Option::<EventRecord>::None);
    let preselected_event_id = RwSignal::new(Option::<String>::None);
    let new_pass_data = RwSignal::new(Option::<PassModalData>::None);
    let mobile_menu_open = RwSignal::new(false);
    let mobile_menu_locked = RwSignal::new(false);
    let saved_scroll_y = RwSignal::new(0.0_f64);
    let dock_saved_scroll_y = StoredValue::new(Option::<f64>::None);
    let close_gen = RwSignal::new(0u32);
    let preview_page = RwSignal::new(Option::<&'static str>::None);
    let deck_active = RwSignal::new(false);
    let deck_phase_settling = RwSignal::new(false);
    let deck_base_idx = RwSignal::new(0usize);
    let deck_start_idx = RwSignal::new(0usize);
    let deck_target_idx = RwSignal::new(0usize);
    let deck_saved_scroll = RwSignal::new(0.0f64);
    let deck_slot = StoredValue::new(0.0f64);
    let deck_card_a_ref: NodeRef<html::Div> = NodeRef::new();
    let deck_card_b_ref: NodeRef<html::Div> = NodeRef::new();
    let deck_settle_gen = RwSignal::new(0u32);
    let mobile_slide_dir = RwSignal::new(Option::<&'static str>::None);
    let drawer_drag_highlight = RwSignal::new(Option::<usize>::None);
    let drawer_track_ref: NodeRef<html::Nav> = NodeRef::new();
    let drawer_capsule_ref: NodeRef<html::Div> = NodeRef::new();
    let drawer_raf_pending = StoredValue::new(false);
    let drawer_drag_active = StoredValue::new(false);
    let drawer_drag_pointer_id = StoredValue::new(0i32);
    let drawer_drag_start_y = StoredValue::new(0i32);
    let drawer_drag_rect_top = StoredValue::new(0.0f64);
    let drawer_drag_rect_height = StoredValue::new(0.0f64);
    let drawer_drag_moved = StoredValue::new(false);
    let drawer_drag_last_slot = StoredValue::new(0.0f64);
    let drawer_drag_last_idx = StoredValue::new(-1i32);
    let drawer_suppress_click = StoredValue::new(false);

    let open_mobile_menu = move || {
        close_gen.update(|g| *g += 1);
        let y = web_sys::window()
            .and_then(|w| w.scroll_y().ok())
            .unwrap_or(0.0);
        saved_scroll_y.set(y);
        mobile_menu_locked.set(true);
        let cb = Closure::once_into_js(move || {
            mobile_menu_open.set(true);
        });
        if let Some(win) = web_sys::window() {
            let _ = win.request_animation_frame(cb.unchecked_ref());
        }
    };

    let close_mobile_menu = move |reset_scroll: bool| {
        drawer_drag_active.set_value(false);
        drawer_drag_moved.set_value(false);
        drawer_drag_last_idx.set_value(-1);
        drawer_drag_highlight.set(None);
        preview_page.set(None);
        if reset_scroll {
            saved_scroll_y.set(0.0);
        }
        mobile_menu_open.set(false);
        let my_gen = close_gen.get_untracked().wrapping_add(1);
        close_gen.set(my_gen);
        set_timeout(
            move || {
                if close_gen.get_untracked() == my_gen {
                    mobile_menu_locked.set(false);
                    if let Some(win) = web_sys::window() {
                        let target_y = if reset_scroll { 0.0 } else { saved_scroll_y.get_untracked() };
                        win.scroll_to_with_x_and_y(0.0, target_y);
                    }
                }
            },
            Duration::from_millis(275),
        );
    };

    let toggle_mobile_menu = Callback::new(move |_: ()| {
        if mobile_menu_open.get_untracked() {
            close_mobile_menu(false);
        } else {
            open_mobile_menu();
        }
    });

    // Close mobile push drawer on Escape or resize to desktop (>= 768px)
    Effect::new(move |_| {
        if !mobile_menu_open.get() {
            return;
        }
        let key_cb = Closure::<dyn FnMut(web_sys::KeyboardEvent)>::new(move |e: web_sys::KeyboardEvent| {
            if e.key() == "Escape" {
                close_mobile_menu(false);
            }
        });
        let resize_cb = Closure::<dyn FnMut()>::new(move || {
            if let Some(win) = web_sys::window() {
                let is_desktop = win
                    .match_media("(min-width: 768px)")
                    .ok()
                    .flatten()
                    .map(|m| m.matches())
                    .unwrap_or(false);
                if is_desktop {
                    close_gen.update(|g| *g += 1);
                    mobile_menu_open.set(false);
                    mobile_menu_locked.set(false);
                }
            }
        });
        if let Some(win) = web_sys::window() {
            let _ = win.add_event_listener_with_callback("keydown", key_cb.as_ref().unchecked_ref());
            let _ = win.add_event_listener_with_callback("resize", resize_cb.as_ref().unchecked_ref());
            let kjs = key_cb.into_js_value();
            let rjs = resize_cb.into_js_value();
            on_cleanup(move || {
                if let Some(w) = web_sys::window() {
                    let _ = w.remove_event_listener_with_callback("keydown", kjs.unchecked_ref());
                    let _ = w.remove_event_listener_with_callback("resize", rjs.unchecked_ref());
                }
            });
        }
    });

    let load_events = move || {
        loading_events.set(true);
        spawn_local(async move {
            let res = fetch_text("/api/events", "GET", None, None, false).await;
            match res {
                Ok(r) if r.ok && r.content_type.contains("application/json") => {
                    if let Ok(data) = serde_json::from_str::<EventsResponse>(&r.body) {
                        if data.success {
                            events.set(data.events);
                        }
                    }
                }
                _ => {
                    events.update(|prev| {
                        if prev.is_empty() {
                            *prev = fallback_events();
                        }
                    });
                }
            }
            loading_events.set(false);
        });
    };

    // Dismiss initial HTML preloader once the app has mounted and painted its first frame
    Effect::new(move |_| {
        let cb = Closure::once_into_js(move || {
            if let Some(win) = web_sys::window() {
                if let Ok(val) = js_sys::Reflect::get(&win, &wasm_bindgen::JsValue::from_str("__mtHidePreloader")) {
                    if let Ok(func) = val.dyn_into::<js_sys::Function>() {
                        let _ = func.call0(&win);
                    }
                }
            }
        });
        if let Some(win) = web_sys::window() {
            let _ = win.request_animation_frame(cb.unchecked_ref());
        }
    });

    // Update document.title when page changes
    Effect::new(move |_| {
        let page = current_page.get();
        if let Some(doc) = web_sys::window().and_then(|w| w.document()) {
            doc.set_title(page_title(&page));
        }
    });

    // Route sync (clean path URLs, legacy #hash normalization, delegated link clicks)
    Effect::new(move |_| {
        if let Some(win) = web_sys::window() {
            let hash = win.location().hash().unwrap_or_default();
            if !hash.is_empty() {
                let target = parse_route();
                if let Ok(hist) = win.history() {
                    let _ = hist.replace_state_with_url(
                        &wasm_bindgen::JsValue::NULL,
                        "",
                        Some(&page_href(&target)),
                    );
                }
            }
        }

        let cb = Closure::<dyn FnMut()>::new(move || {
            current_page.set(parse_route());
            scroll_to_top_instant();
        });

        let click_cb = Closure::<dyn FnMut(MouseEvent)>::new(move |ev: MouseEvent| {
            if ev.default_prevented()
                || ev.button() != 0
                || ev.meta_key()
                || ev.ctrl_key()
                || ev.shift_key()
                || ev.alt_key()
            {
                return;
            }
            let Some(target) = ev.target() else { return };
            let mut cur = target.dyn_into::<web_sys::Element>().ok();
            let mut found_anchor = None;
            while let Some(el) = cur {
                if el.tag_name().eq_ignore_ascii_case("A") && el.has_attribute("href") {
                    found_anchor = Some(el);
                    break;
                }
                cur = el.parent_element();
            }
            let Some(anchor) = found_anchor else { return };
            if anchor.has_attribute("download") {
                return;
            }
            if let Some(t) = anchor.get_attribute("target") {
                if !t.is_empty() && t != "_self" {
                    return;
                }
            }
            let raw_href = anchor.get_attribute("href").unwrap_or_default();
            if raw_href.is_empty()
                || raw_href.starts_with("mailto:")
                || raw_href.starts_with("tel:")
                || raw_href.starts_with('#')
                || raw_href.starts_with("http://")
                || raw_href.starts_with("https://")
            {
                return;
            }
            let Some(page) = route_from_pathname(&raw_href) else {
                return;
            };
            ev.prevent_default();
            let dest = page_href(&page);
            if let Some(win) = web_sys::window() {
                if win.location().pathname().unwrap_or_default() != dest {
                    if let Ok(hist) = win.history() {
                        let _ = hist.push_state_with_url(
                            &wasm_bindgen::JsValue::NULL,
                            "",
                            Some(&dest),
                        );
                    }
                }
            }
            current_page.set(page);
            scroll_to_top_instant();
        });

        if let Some(win) = web_sys::window() {
            let _ = win.add_event_listener_with_callback("hashchange", cb.as_ref().unchecked_ref());
            let _ = win.add_event_listener_with_callback("popstate", cb.as_ref().unchecked_ref());
            if let Some(doc) = win.document() {
                let _ = doc.add_event_listener_with_callback(
                    "click",
                    click_cb.as_ref().unchecked_ref(),
                );
            }
            let js_cb = cb.into_js_value();
            let js_click_cb = click_cb.into_js_value();
            on_cleanup(move || {
                if let Some(w) = web_sys::window() {
                    let _ = w.remove_event_listener_with_callback("hashchange", js_cb.unchecked_ref());
                    let _ = w.remove_event_listener_with_callback("popstate", js_cb.unchecked_ref());
                    if let Some(doc) = w.document() {
                        let _ = doc.remove_event_listener_with_callback(
                            "click",
                            js_click_cb.unchecked_ref(),
                        );
                    }
                }
            });
        }
    });

    // Load events initially and poll every 25s
    Effect::new(move |_| {
        load_events();
        if let Ok(handle) = set_interval_with_handle(
            move || {
                load_events();
            },
            Duration::from_secs(25),
        ) {
            on_cleanup(move || handle.clear());
        }
    });

    let navigate_to_page = move |page: &'static str| {
        let dest = page_href(page);
        if let Some(win) = web_sys::window() {
            let cur = format!(
                "{}{}",
                win.location().pathname().unwrap_or_default(),
                win.location().hash().unwrap_or_default()
            );
            if cur != dest {
                if let Ok(hist) = win.history() {
                    let _ = hist.push_state_with_url(
                        &wasm_bindgen::JsValue::NULL,
                        "",
                        Some(&dest),
                    );
                }
            }
        }
        current_page.set(page.to_string());
        scroll_to_top_instant();
    };

    let navigate_to_site = Callback::new(move |_: ()| {
        navigate_to_page("home");
    });

    let go_to_register = Callback::new(move |_: ()| {
        navigate_to_page("register");
    });

    let select_event_for_reg = Callback::new(move |event_id: String| {
        active_details_event.set(None);
        preselected_event_id.set(Some(event_id));
        navigate_to_page("register");
    });

    let filtered_events = Memo::new(move |_| {
        let sel = selected_category.get();
        events
            .get()
            .into_iter()
            .filter(|ev| {
                if sel == "all" {
                    return true;
                }
                let cat = ev.category.to_lowercase();
                match sel.as_str() {
                    "tech" => cat.contains("coding") || cat.contains("hack") || cat.contains("tech"),
                    "business" => cat.contains("business") || cat.contains("pitch"),
                    "creative" => cat.contains("design") || cat.contains("debate") || cat.contains("literary"),
                    "gaming" => cat.contains("gaming") || cat.contains("mystery") || cat.contains("scavenger"),
                    _ => true,
                }
            })
            .collect::<Vec<_>>()
    });

    let banners: &[(&str, &str, bool)] = &[
        ("tech", "Tech and hackathon", true),
        ("business", "Business and pitch", false),
        ("creative", "Design and debate", true),
        ("gaming", "Gaming and mystery", false),
    ];

    let schedule_days: &[(&str, &str, &str, &str, &str)] = &[
        ("I", "Day 1", "Opening and preliminary rounds", "Grand inauguration and preliminary rounds.", "Main Auditorium"),
        ("II", "Day 2", "Main events", "Full-day inter-collegiate competitions and project showcases.", "Central Quad"),
        ("III", "Day 3", "Finals and valediction", "Final rounds and Rolling Championship Trophy presentation.", "Awards gala"),
    ];

    let active_page_sig: Signal<String> = current_page.read_only().into();
    let displayed_page_sig: Signal<String> = Signal::derive(move || {
        preview_page.get().map(|p| p.to_string()).unwrap_or_else(|| current_page.get())
    });
    let mobile_dock_page_sig: Signal<String> = Signal::derive(move || {
        if mobile_menu_open.get() {
            displayed_page_sig.get()
        } else {
            current_page.get()
        }
    });
    let on_dock_preview_change = Callback::new(move |(page_opt, restore_scroll): (Option<&'static str>, bool)| {
        match page_opt {
            None => {
                preview_page.set(None);
                if restore_scroll {
                    if let Some(y) = dock_saved_scroll_y.get_value() {
                        if let Some(win) = web_sys::window() {
                            win.scroll_to_with_x_and_y(0.0, y);
                        }
                    }
                }
                dock_saved_scroll_y.set_value(None);
            }
            Some(page) => {
                if dock_saved_scroll_y.get_value().is_none() {
                    let y = web_sys::window()
                        .and_then(|w| w.scroll_y().ok())
                        .unwrap_or(0.0);
                    dock_saved_scroll_y.set_value(Some(y));
                }
                preview_page.set(Some(page));
                if let Some(win) = web_sys::window() {
                    if page != current_page.get_untracked() {
                        win.scroll_to_with_x_and_y(0.0, 0.0);
                    } else if let Some(y) = dock_saved_scroll_y.get_value() {
                        win.scroll_to_with_x_and_y(0.0, y);
                    }
                }
            }
        }
    });
    let apply_deck_card_el = move |el_opt: Option<web_sys::HtmlDivElement>, idx: usize, slot: f64, settling_target: Option<usize>| {
        let Some(el) = el_opt else { return };
        let style = web_sys::HtmlElement::style(&el);
        match settling_target {
            None => {
                let delta = idx as f64 - slot;
                let _ = style.set_property("transition", "none");
                let _ = style.set_property(
                    "transform",
                    &format!("translate3d({}%, 0, 0)", delta * 100.0),
                );
            }
            Some(target) => {
                let delta = idx as f64 - target as f64;
                let _ = style.set_property(
                    "transition",
                    "transform 210ms cubic-bezier(0.2, 0.9, 0.25, 1)",
                );
                let _ = style.set_property(
                    "transform",
                    &format!("translate3d({}%, 0, 0)", delta * 100.0),
                );
            }
        }
    };

    let apply_deck_transforms = move |slot: f64, settling_target: Option<usize>| {
        let base = deck_base_idx.get_untracked();
        let start = deck_start_idx.get_untracked();
        let target = deck_target_idx.get_untracked();
        let pair_a = if settling_target.is_some() && start != target { start } else { base };
        let pair_b = if settling_target.is_some() && start != target { target } else { (base + 1).min(5) };
        apply_deck_card_el(deck_card_a_ref.get_untracked(), pair_a, slot, settling_target);
        if pair_b != pair_a {
            apply_deck_card_el(deck_card_b_ref.get_untracked(), pair_b, slot, settling_target);
        }
    };

    let on_dock_switch_start = Callback::new(move |start_slot: f64| {
        deck_settle_gen.update(|g| *g = g.wrapping_add(1));
        let clamped = start_slot.clamp(0.0, 5.0);
        let base = (clamped.floor() as usize).min(4);
        let cur = current_page.get_untracked();
        let start_idx = MOBILE_DRAWER_ITEMS
            .iter()
            .position(|(id, _)| *id == cur)
            .unwrap_or(0);
        let y = web_sys::window()
            .and_then(|w| w.scroll_y().ok())
            .unwrap_or(0.0);
        deck_slot.set_value(clamped);
        mobile_slide_dir.set(None);
        deck_saved_scroll.set(y);
        deck_start_idx.set(start_idx);
        deck_target_idx.set(start_idx);
        deck_base_idx.set(base);
        deck_phase_settling.set(false);
        deck_active.set(true);
        request_animation_frame(move || {
            apply_deck_transforms(clamped, None);
        });
    });

    let on_dock_switch_move = Callback::new(move |slot: f64| {
        let clamped = slot.clamp(0.0, 5.0);
        deck_slot.set_value(clamped);
        let next_base = (clamped.floor() as usize).min(4);
        if deck_base_idx.get_untracked() != next_base {
            deck_base_idx.set(next_base);
            request_animation_frame(move || {
                apply_deck_transforms(deck_slot.get_value(), None);
            });
        } else {
            apply_deck_transforms(clamped, None);
        }
    });

    let on_dock_switch_end = Callback::new(move |(target_idx, commit): (usize, bool)| {
        let clamped = target_idx.min(5);
        let target_id = MOBILE_DRAWER_ITEMS.get(clamped).map(|(id, _)| *id);
        let will_change = commit && target_id.is_some_and(|id| current_page.get_untracked() != id);
        let resolved_target = if will_change {
            clamped
        } else {
            deck_start_idx.get_untracked()
        };
        let cur_base = deck_base_idx.get_untracked();
        if resolved_target < cur_base || resolved_target > cur_base + 1 {
            deck_base_idx.set(resolved_target.min(4));
        }
        deck_target_idx.set(resolved_target);
        deck_phase_settling.set(true);
        request_animation_frame(move || {
            apply_deck_transforms(deck_slot.get_value(), Some(resolved_target));
        });
        let my_gen = deck_settle_gen.get_untracked().wrapping_add(1);
        deck_settle_gen.set(my_gen);
        let saved_y = deck_saved_scroll.get_untracked();
        set_timeout(
            move || {
                if deck_settle_gen.get_untracked() != my_gen {
                    return;
                }
                if will_change {
                    if let Some(id) = target_id {
                        mobile_slide_dir.set(Some("settled"));
                        navigate_to_page(id);
                    }
                } else if let Some(win) = web_sys::window() {
                    win.scroll_to_with_x_and_y(0.0, saved_y);
                }
                deck_active.set(false);
                deck_phase_settling.set(false);
            },
            Duration::from_millis(225),
        );
    });

    let on_mobile_tab_tap = Callback::new(move |target_id: &'static str| {
        let cur = current_page.get_untracked();
        let from_idx = MOBILE_DRAWER_ITEMS.iter().position(|(id, _)| *id == cur).unwrap_or(0);
        let Some(to_idx) = MOBILE_DRAWER_ITEMS.iter().position(|(id, _)| *id == target_id) else {
            return;
        };
        if target_id == cur {
            return;
        }
        deck_settle_gen.update(|g| *g = g.wrapping_add(1));
        let y = web_sys::window()
            .and_then(|w| w.scroll_y().ok())
            .unwrap_or(0.0);
        deck_slot.set_value(from_idx as f64);
        mobile_slide_dir.set(None);
        deck_saved_scroll.set(y);
        deck_start_idx.set(from_idx);
        deck_target_idx.set(to_idx);
        deck_base_idx.set(from_idx.min(to_idx).min(4));
        deck_phase_settling.set(true);
        deck_active.set(true);
        request_animation_frame(move || {
            apply_deck_transforms(from_idx as f64, None);
            request_animation_frame(move || {
                apply_deck_transforms(from_idx as f64, Some(to_idx));
            });
        });
        let my_gen = deck_settle_gen.get_untracked().wrapping_add(1);
        deck_settle_gen.set(my_gen);
        set_timeout(
            move || {
                if deck_settle_gen.get_untracked() != my_gen {
                    return;
                }
                mobile_slide_dir.set(Some("settled"));
                navigate_to_page(target_id);
                deck_active.set(false);
                deck_phase_settling.set(false);
            },
            Duration::from_millis(225),
        );
    });

    let mobile_menu_sig: Signal<bool> = mobile_menu_open.read_only().into();

    let drawer_active_index = move || {
        let cur = current_page.get();
        MOBILE_DRAWER_ITEMS.iter().position(|(id, _)| *id == cur)
    };
    let drawer_highlighted_index = move || {
        drawer_drag_highlight.get().or_else(drawer_active_index)
    };

    let apply_drawer_capsule_drag = move |slot: f64| {
        let Some(el) = drawer_capsule_ref.get_untracked() else {
            return;
        };
        let style = web_sys::HtmlElement::style(&el);
        let _ = style.set_property("opacity", "1");
        let _ = style.set_property(
            "transform",
            &format!("translate3d(0, {}%, 0) scale(1.02)", slot * 100.0),
        );
    };

    let snap_drawer_capsule = move |slot: f64, visible: bool| {
        let Some(el) = drawer_capsule_ref.get_untracked() else {
            return;
        };
        let style = web_sys::HtmlElement::style(&el);
        let _ = style.set_property(
            "transition",
            "transform 180ms cubic-bezier(0.2, 0.9, 0.25, 1), opacity 140ms ease",
        );
        let _ = style.set_property("opacity", if visible { "1" } else { "0" });
        let _ = style.set_property(
            "transform",
            &format!("translate3d(0, {}%, 0) scale(1)", slot * 100.0),
        );
    };

    Effect::new(move |_| {
        let cur_idx = drawer_active_index();
        if drawer_drag_active.get_value() && drawer_drag_moved.get_value() {
            return;
        }
        snap_drawer_capsule(cur_idx.unwrap_or(0) as f64, cur_idx.is_some());
    });

    let on_drawer_pointer_down = move |ev: PointerEvent| {
        if ev.pointer_type() == "mouse" && ev.button() != 0 {
            return;
        }
        if !mobile_menu_open.get_untracked() {
            return;
        }
        let Some(track) = drawer_track_ref.get_untracked() else {
            return;
        };
        let rect = track.get_bounding_client_rect();
        drawer_suppress_click.set_value(false);
        let init = drawer_slot_from_rect(ev.client_y(), rect.top(), rect.height());
        drawer_drag_active.set_value(true);
        drawer_drag_pointer_id.set_value(ev.pointer_id());
        drawer_drag_start_y.set_value(ev.client_y());
        drawer_drag_rect_top.set_value(rect.top());
        drawer_drag_rect_height.set_value(rect.height());
        drawer_drag_moved.set_value(false);
        drawer_drag_last_slot.set_value(init);
        drawer_drag_last_idx.set_value(init.round() as i32);
    };

    let on_drawer_pointer_move = move |ev: PointerEvent| {
        if !drawer_drag_active.get_value() || drawer_drag_pointer_id.get_value() != ev.pointer_id() {
            return;
        }
        let next = drawer_slot_from_rect(
            ev.client_y(),
            drawer_drag_rect_top.get_value(),
            drawer_drag_rect_height.get_value(),
        );
        let next_idx = next.round().clamp(0.0, MOBILE_DRAWER_LAST_INDEX) as usize;
        if !drawer_drag_moved.get_value() {
            if (ev.client_y() - drawer_drag_start_y.get_value()).abs() < 3 {
                return;
            }
            drawer_drag_moved.set_value(true);
            drawer_drag_last_slot.set_value(next);
            drawer_drag_last_idx.set_value(next_idx as i32);
            drawer_suppress_click.set_value(true);
            if let Some(el) = drawer_track_ref.get_untracked() {
                let _ = el.set_pointer_capture(ev.pointer_id());
            }
            if let Some(cap) = drawer_capsule_ref.get_untracked() {
                let _ = web_sys::HtmlElement::style(&cap).set_property("transition", "none");
            }
            apply_drawer_capsule_drag(next);
            drawer_drag_highlight.set(Some(next_idx));
            if let Some((id, _)) = MOBILE_DRAWER_ITEMS.get(next_idx).copied() {
                preview_page.set(Some(id));
            }
            return;
        }
        drawer_drag_last_slot.set_value(next);

        if !drawer_raf_pending.get_value() {
            drawer_raf_pending.set_value(true);
            request_animation_frame(move || {
                drawer_raf_pending.set_value(false);
                if drawer_drag_active.get_value() && drawer_drag_moved.get_value() {
                    apply_drawer_capsule_drag(drawer_drag_last_slot.get_value());
                }
            });
        }

        if drawer_drag_last_idx.get_value() != next_idx as i32 {
            drawer_drag_last_idx.set_value(next_idx as i32);
            drawer_drag_highlight.set(Some(next_idx));
            if let Some((id, _)) = MOBILE_DRAWER_ITEMS.get(next_idx).copied() {
                preview_page.set(Some(id));
            }
        }
    };

    let finish_drawer_drag = move |ev: PointerEvent, commit: bool| {
        if !drawer_drag_active.get_value() || drawer_drag_pointer_id.get_value() != ev.pointer_id() {
            return;
        }
        let was_moved = drawer_drag_moved.get_value();
        let target_idx = drawer_drag_last_slot.get_value().round().clamp(0.0, MOBILE_DRAWER_LAST_INDEX) as usize;
        if was_moved {
            if let Some(el) = drawer_track_ref.get_untracked() {
                let _ = el.release_pointer_capture(ev.pointer_id());
            }
            set_timeout(
                move || drawer_suppress_click.set_value(false),
                Duration::from_millis(180),
            );
        }
        drawer_drag_active.set_value(false);
        drawer_drag_moved.set_value(false);
        drawer_drag_last_idx.set_value(-1);
        let cur_pos = {
            let cur = current_page.get_untracked();
            MOBILE_DRAWER_ITEMS.iter().position(|(id, _)| *id == cur)
        };
        let rest_idx = if was_moved && commit {
            target_idx
        } else {
            cur_pos.unwrap_or(0)
        };
        snap_drawer_capsule(rest_idx as f64, (was_moved && commit) || cur_pos.is_some());
        drawer_drag_highlight.set(None);
        preview_page.set(None);
        if was_moved && commit {
            if let Some((id, _)) = MOBILE_DRAWER_ITEMS.get(target_idx).copied() {
                let changed = current_page.get_untracked() != id;
                if changed {
                    navigate_to_page(id);
                }
                close_mobile_menu(changed);
            }
        }
    };

    let render_home = move || {
        view! {
            <Hero on_register_click=go_to_register />

            <section class="bg-parchment-textured flex-1 py-12 text-[#241914] sm:py-16">
                <div class="site-container">
                    <div class="mx-auto max-w-2xl text-center">
                        <h2 class="font-blackletter text-[34px] leading-tight text-[#7A1620] sm:text-[42px]">
                            "Explore the Conclave"
                        </h2>
                        <GoldDiamondDivider />
                    </div>

                    <div class="mt-9 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        <a
                            href="/events"
                            class="ui-transition group rounded-[8px] border border-[#B5A074] bg-[#F1E6CE] p-1.5 shadow-xs hover:-translate-y-1 hover:border-[#7A1620] hover:shadow-md"
                        >
                            <div class="flex h-full flex-col justify-between rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-5">
                                <div>
                                    <span class="flex h-11 w-11 items-center justify-center rounded-full border border-[#C9A24A] bg-[#7A1620] text-[#F5E3B3]">
                                        <IconTrophy class="h-5 w-5" />
                                    </span>
                                    <h3 class="font-royal-serif mt-4 text-[22px] font-bold text-[#241914] group-hover:text-[#7A1620]">"Events"</h3>
                                    <p class="mt-1.5 text-[14.5px] leading-relaxed text-[#5C4B3B]">
                                        {move || {
                                            let n = events.get().len();
                                            if n > 0 {
                                                format!("Explore {n} competition{}, categories, rules, and venues.", if n == 1 { "" } else { "s" })
                                            } else {
                                                "Browse categories, rules, and event venues.".to_string()
                                            }
                                        }}
                                    </p>
                                </div>
                                <span class="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#7A1620]">
                                    <span>"Go to"</span>
                                    <IconArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                </span>
                            </div>
                        </a>

                        <a
                            href="/about"
                            class="ui-transition group rounded-[8px] border border-[#B5A074] bg-[#F1E6CE] p-1.5 shadow-xs hover:-translate-y-1 hover:border-[#7A1620] hover:shadow-md"
                        >
                            <div class="flex h-full flex-col justify-between rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-5">
                                <div>
                                    <span class="flex h-11 w-11 items-center justify-center rounded-full border border-[#C9A24A] bg-[#7A1620] text-[#F5E3B3]">
                                        <IconCalendar class="h-5 w-5" />
                                    </span>
                                    <h3 class="font-royal-serif mt-4 text-[22px] font-bold text-[#241914] group-hover:text-[#7A1620]">"About & Schedule"</h3>
                                    <p class="mt-1.5 text-[14.5px] leading-relaxed text-[#5C4B3B]">
                                        "Learn about KASC and the three-day conclave schedule."
                                    </p>
                                </div>
                                <span class="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#7A1620]">
                                    <span>"Go to"</span>
                                    <IconArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                </span>
                            </div>
                        </a>

                        <a
                            href="/gallery"
                            class="ui-transition group rounded-[8px] border border-[#B5A074] bg-[#F1E6CE] p-1.5 shadow-xs hover:-translate-y-1 hover:border-[#7A1620] hover:shadow-md"
                        >
                            <div class="flex h-full flex-col justify-between rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-5">
                                <div>
                                    <span class="flex h-11 w-11 items-center justify-center rounded-full border border-[#C9A24A] bg-[#7A1620] text-[#F5E3B3]">
                                        <IconCamera class="h-5 w-5" />
                                    </span>
                                    <h3 class="font-royal-serif mt-4 text-[22px] font-bold text-[#241914] group-hover:text-[#7A1620]">"Gallery"</h3>
                                    <p class="mt-1.5 text-[14.5px] leading-relaxed text-[#5C4B3B]">
                                        "Stage moments, competitions, and highlights from the conclave."
                                    </p>
                                </div>
                                <span class="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#7A1620]">
                                    <span>"Go to"</span>
                                    <IconArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                </span>
                            </div>
                        </a>

                        <a
                            href="/contact"
                            class="ui-transition group rounded-[8px] border border-[#B5A074] bg-[#F1E6CE] p-1.5 shadow-xs hover:-translate-y-1 hover:border-[#7A1620] hover:shadow-md"
                        >
                            <div class="flex h-full flex-col justify-between rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-5">
                                <div>
                                    <span class="flex h-11 w-11 items-center justify-center rounded-full border border-[#C9A24A] bg-[#7A1620] text-[#F5E3B3]">
                                        <IconPhone class="h-5 w-5" />
                                    </span>
                                    <h3 class="font-royal-serif mt-4 text-[22px] font-bold text-[#241914] group-hover:text-[#7A1620]">"Contact"</h3>
                                    <p class="mt-1.5 text-[14.5px] leading-relaxed text-[#5C4B3B]">
                                        "Reach coordinators, the college office, and view the campus map."
                                    </p>
                                </div>
                                <span class="mt-4 inline-flex items-center gap-1.5 text-[14px] font-semibold text-[#7A1620]">
                                    <span>"Go to"</span>
                                    <IconArrowRight class="h-4 w-4 transition-transform group-hover:translate-x-1" />
                                </span>
                            </div>
                        </a>
                    </div>

                    <div class="mt-10 rounded-[10px] border border-[#C9A24A] bg-crimson-damask px-6 py-7 text-center text-[#FAF1DC] shadow-sm sm:flex sm:items-center sm:justify-between sm:px-8 sm:text-left">
                        <div>
                            <h3 class="font-royal-serif text-[25px] font-bold text-[#F4E3B4]">
                                "Ready to claim your delegate pass?"
                            </h3>
                            <p class="mt-1 text-[15px] text-[#EDE6D4]">
                                "Register online in minutes and receive your official Midas Touch pass."
                            </p>
                        </div>
                        <button
                            type="button"
                            on:click=move |_| navigate_to_page("register")
                            class="ui-transition mt-4 inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[5px] border border-[#F3D991]/60 bg-[#C9A24A] px-6 text-[15px] font-bold text-[#1C1108] hover:bg-[#DDB963] sm:mt-0 cursor-pointer"
                        >
                            <span>"Register now"</span>
                            <IconArrowRight class="h-4 w-4" />
                        </button>
                    </div>
                </div>
            </section>
        }
    };

    let render_events = move || {
        view! {
            <section id="events" class="bg-parchment-textured flex-1 py-12 text-[#241914] sm:py-14 lg:py-20">
                <div class="site-container">
                    <div class="mx-auto max-w-2xl text-center">
                        <h1 class="font-blackletter text-[38px] leading-tight text-[#7A1620] sm:text-[50px]">
                            "Events"
                        </h1>
                        <GoldDiamondDivider />
                        <p class="font-royal-serif mt-4 text-[18px] font-medium text-[#5C4B3B]">
                            {move || {
                                if events.get().is_empty() {
                                    "The event line-up will be announced soon."
                                } else {
                                    "Select a heraldic category banner to filter competitions, or view rules on any event card."
                                }
                            }}
                        </p>
                    </div>

                    <div class="mt-10 sm:mt-12">
                        <div class="relative mx-auto hidden h-2.5 max-w-[1060px] rounded-full border border-[#7E5D28] bg-gradient-to-b from-[#DFBA64] via-[#B48A3B] to-[#745420] shadow-xs lg:block">
                            <span class="absolute -left-2 -top-1 h-4 w-4 rounded-full border border-[#6E4F1C] bg-gradient-to-br from-[#F2D588] to-[#9E752E]" />
                            <span class="absolute -right-2 -top-1 h-4 w-4 rounded-full border border-[#6E4F1C] bg-gradient-to-br from-[#F2D588] to-[#9E752E]" />
                        </div>

                        <div class="mx-auto grid max-w-[1020px] grid-cols-2 gap-4 sm:gap-7 lg:-mt-0.5 lg:grid-cols-4">
                            {banners
                                .iter()
                                .enumerate()
                                .map(|(idx, &(id, title, is_crimson))| {
                                    let delay = idx * 60;
                                    let bg_cls = if is_crimson { "bg-[#7E1721]" } else { "bg-[#1B2D59]" };
                                    let icon_cls = if is_crimson {
                                        "relative z-10 h-5 w-5 sm:h-7 sm:w-7 text-[#7E1721]"
                                    } else {
                                        "relative z-10 h-5 w-5 sm:h-7 sm:w-7 text-[#1B2D59]"
                                    };
                                    view! {
                                        <div
                                            class="mt-anim-fade-down relative flex flex-col items-center"
                                            style=format!("animation-delay: {delay}ms;")
                                        >
                                            <div class="hidden w-full justify-between px-6 lg:flex" aria-hidden="true">
                                                <span class="h-3.5 w-2 rounded-b-sm border border-[#7C5A25] bg-[#D8B25C]" />
                                                <span class="h-3.5 w-2 rounded-b-sm border border-[#7C5A25] bg-[#D8B25C]" />
                                            </div>
                                            <button
                                                type="button"
                                                on:click=move |_| {
                                                    if !events.get_untracked().is_empty() {
                                                        selected_category.update(|cur| {
                                                            *cur = if cur == id { "all".to_string() } else { id.to_string() };
                                                        });
                                                    }
                                                }
                                                aria-pressed=move || {
                                                    if events.get().is_empty() {
                                                        None
                                                    } else if selected_category.get() == id {
                                                        Some("true")
                                                    } else {
                                                        Some("false")
                                                    }
                                                }
                                                style="transform-origin: top center;"
                                                class=move || {
                                                    let cursor = if events.get().is_empty() { "cursor-default" } else { "cursor-pointer mt-pennant-hover" };
                                                    format!("no-depth ui-transition group relative w-full drop-shadow-[0_10px_14px_rgba(32,20,12,0.22)] {cursor}")
                                                }
                                            >
                                                <div class=format!("heraldic-pennant relative flex min-h-[172px] flex-col items-center justify-center px-3 pt-5 pb-8 text-center sm:min-h-[245px] sm:px-5 sm:pt-7 sm:pb-12 {bg_cls}")>
                                                    <div
                                                        aria-hidden="true"
                                                        class=move || {
                                                            let border = if selected_category.get() == id { "border-[#F2D583]" } else { "border-[#C9A24A]/65" };
                                                            format!("heraldic-pennant pointer-events-none absolute inset-1.5 border sm:inset-2 {border}")
                                                        }
                                                    />
                                                    <div class="relative z-10 flex h-12 w-10 items-center justify-center sm:h-16 sm:w-14">
                                                        <svg viewBox="0 0 64 74" class="absolute inset-0 h-full w-full" aria-hidden="true">
                                                            <path d="M6 6 L58 6 L58 38 C58 55 32 68 32 68 C32 68 6 55 6 38 Z" fill="#F5EBCD" stroke="#C9A24A" stroke-width="3" />
                                                        </svg>
                                                        {match id {
                                                            "tech" => view! { <IconSettings class=icon_cls /> }.into_any(),
                                                            "business" => view! { <IconScale class=icon_cls /> }.into_any(),
                                                            "creative" => view! { <IconFeather class=icon_cls /> }.into_any(),
                                                            _ => view! { <IconKeyRound class=icon_cls /> }.into_any(),
                                                        }}
                                                    </div>
                                                    <span class="font-royal-serif relative z-10 mt-3 text-[14.5px] font-semibold leading-snug text-[#FAF0D7] sm:mt-4 sm:text-[19px]">
                                                        {title}
                                                    </span>
                                                </div>
                                            </button>
                                        </div>
                                    }
                                })
                                .collect_view()}
                        </div>

                        <Show when=move || !events.get().is_empty() && selected_category.get() != "all">
                            <div class="mt-6 text-center">
                                <button
                                    type="button"
                                    on:click=move |_| selected_category.set("all".to_string())
                                    class="ui-transition inline-flex items-center rounded-[5px] border border-[#7A1620] bg-[#F4EBDA] px-4 py-1.5 text-[14px] font-semibold text-[#7A1620] hover:bg-[#7A1620] hover:text-[#FAF1DC] cursor-pointer"
                                >
                                    {move || format!("Show all events ({})", events.get().len())}
                                </button>
                            </div>
                        </Show>
                    </div>

                    <Show when=move || !loading_events.get() && !events.get().is_empty()>
                        <div class="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                            {move || {
                                filtered_events
                                    .get()
                                    .into_iter()
                                    .enumerate()
                                    .map(|(idx, ev)| view! {
                                        <EventCard
                                            event=ev
                                            index=idx
                                            on_show_details=Callback::new(move |e: EventRecord| active_details_event.set(Some(e)))
                                        />
                                    })
                                    .collect_view()
                            }}
                        </div>
                    </Show>

                    <Show when=move || !loading_events.get() && !events.get().is_empty() && filtered_events.get().is_empty()>
                        <p class="mt-10 text-center text-[15px] text-[#5C4B3B]">
                            "No events in this category yet. Select \"Show all events\" to browse all competitions."
                        </p>
                    </Show>
                </div>
            </section>
        }
    };

    let render_about = move || {
        view! {
            <section id="about" class="bg-royal-night flex-1 py-12 text-[#F5EEDB] sm:py-16 lg:py-24">
                <div class="site-container">
                    <div class="text-center">
                        <h1 class="font-blackletter text-[38px] leading-tight text-[#F4E3B4] sm:text-[50px]">
                            "About Midas Touch"
                        </h1>
                        <GoldDiamondDivider light=true />
                    </div>

                    <div class="mx-auto mt-10 grid max-w-[960px] grid-cols-1 items-center gap-8 md:grid-cols-12 md:gap-10">
                        <div class="flex items-start gap-4 md:col-span-7">
                            <div
                                aria-hidden="true"
                                class="flex h-16 w-16 shrink-0 items-center justify-center rounded-[4px] border-2 border-[#C9A24A] bg-[#7A1620] shadow-sm transition-transform hover:-rotate-3 hover:scale-105 sm:h-[72px] sm:w-[72px]"
                            >
                                <span class="font-blackletter text-[38px] leading-none text-[#F5E3B3] sm:text-[42px]">
                                    "M"
                                </span>
                            </div>
                            <p class="font-royal-serif text-[18px] leading-[1.6] text-[#EDE6D4] sm:text-[20px]">
                                <span class="sr-only">"M"</span>
                                "idas Touch 2027 is a national level inter-collegiate talent conclave organized by Kongunadu Arts and Science College (Autonomous), Coimbatore."
                            </p>
                        </div>

                        <div class="space-y-4 border-t border-[#C9A24A]/50 pt-6 md:col-span-5 md:border-t-0 md:border-l md:pt-0 md:pl-8">
                            <div class="flex items-baseline gap-4">
                                <span class="font-blackletter w-20 shrink-0 text-[28px] text-[#E4C26B]">"1973"</span>
                                <span class="font-royal-serif text-[17px] text-[#CBD2E4]">"Established"</span>
                            </div>
                            <div class="flex items-baseline gap-4">
                                <span class="font-blackletter w-20 shrink-0 text-[28px] text-[#E4C26B]">"A+"</span>
                                <span class="font-royal-serif text-[17px] text-[#CBD2E4]">"NAAC, 4th cycle"</span>
                            </div>
                            <div class="flex items-baseline gap-4">
                                <span class="font-blackletter w-20 shrink-0 text-[26px] text-[#E4C26B]">"UGC"</span>
                                <span class="font-royal-serif text-[17px] text-[#CBD2E4]">"College of Excellence"</span>
                            </div>
                        </div>
                    </div>

                    <div class="mt-16 sm:mt-20">
                        <div class="text-center">
                            <h2 class="font-blackletter text-[36px] leading-tight text-[#F4E3B4] sm:text-[46px]">
                                "Schedule"
                            </h2>
                            <GoldDiamondDivider light=true />
                        </div>

                        <div class="relative mx-auto mt-10 max-w-[1000px]">
                            <div
                                aria-hidden="true"
                                class="pointer-events-none absolute top-8 right-[16%] left-[16%] hidden border-t-2 border-dotted border-[#C9A24A]/65 md:block"
                            />
                            <div class="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-8">
                                {schedule_days
                                    .iter()
                                    .map(|&(numeral, day, title, detail, venue)| view! {
                                        <div class="mt-card-hover relative z-10 rounded-[10px] border border-[#C9A24A]/25 bg-[#152040]/55 p-5 text-center md:rounded-none md:border-0 md:bg-transparent md:p-0">
                                            <RomanSeal numeral=numeral />
                                            <p class="font-royal-serif mt-4 text-[16px] font-semibold text-[#E4C26B]">{day}</p>
                                            <h3 class="font-royal-serif mt-1 text-[22px] font-bold leading-snug text-[#FAF1DC]">{title}</h3>
                                            <p class="mt-2 text-[15px] leading-relaxed text-[#CBD2E4]">{detail}</p>
                                            <p class="font-royal-serif mt-2 text-[15px] italic text-[#E4C26B]/90">{venue}</p>
                                        </div>
                                    })
                                    .collect_view()}
                            </div>
                        </div>
                    </div>

                    <div class="mt-14 flex flex-wrap items-center justify-center gap-3.5">
                        <button
                            type="button"
                            on:click=move |_| navigate_to_page("register")
                            class="ui-transition inline-flex h-11 items-center justify-center rounded-[5px] border border-[#C9A24A] bg-[#7D1822] px-6 text-[15px] font-semibold text-[#FAF1DC] hover:bg-[#961D29] cursor-pointer"
                        >
                            "Register now"
                        </button>
                        <a
                            href="/events"
                            class="btn-depth ui-transition inline-flex h-11 items-center justify-center rounded-[5px] border border-[#C9A24A] bg-[#F4EBDA] px-6 text-[15px] font-semibold text-[#4E1017] hover:bg-[#FFF9ED]"
                        >
                            "View events"
                        </a>
                    </div>
                </div>
            </section>
        }
    };

    let render_contact = move || {
        view! {
            <section id="contact" class="bg-parchment-textured flex-1 py-12 text-[#241914] sm:py-16 lg:py-24">
                <div class="site-container">
                    <div class="text-center">
                        <h1 class="font-blackletter text-[40px] leading-tight text-[#7A1620] sm:text-[50px]">
                            "Contact"
                        </h1>
                        <GoldDiamondDivider />
                    </div>

                    <div class="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-3">
                        <div class="mt-card-hover rounded-[6px] border border-[#B5A074] bg-[#F1E6CE] p-1.5 shadow-xs">
                            <div class="h-full rounded-[4px] border border-[#D4C39D] p-6">
                                <div>
                                    <h2 class="font-blackletter text-[26px] leading-snug text-[#7A1620]">"Student coordinators"</h2>
                                    <ul class="mt-4 space-y-3.5">
                                        <li>
                                            <p class="text-[16px] font-bold text-[#241914]">"Saurabh Maurya"</p>
                                            <p class="text-[14px] text-[#5C4B3B]">"Midas Touch Secretary"</p>
                                            <a
                                                href="tel:+919342754901"
                                                class="ui-transition mt-1 inline-block text-[15px] font-semibold text-[#7A1620] underline decoration-[#C9A24A] underline-offset-4 hover:text-[#4E1017]"
                                            >
                                                "+91 93427 54901"
                                            </a>
                                        </li>
                                    </ul>
                                </div>

                                <div class="mt-6 border-t border-[#C9B387] pt-5">
                                    <h2 class="font-blackletter text-[26px] leading-snug text-[#7A1620]">"Staff coordinators"</h2>
                                    <ul class="mt-4 space-y-3.5">
                                        <li class="border-b border-[#D8C8A6] pb-3">
                                            <p class="text-[16px] font-bold text-[#241914]">"Nihil CM"</p>
                                            <p class="text-[14px] text-[#5C4B3B]">"Staff Coordinator"</p>
                                        </li>
                                        <li>
                                            <p class="text-[16px] font-bold text-[#241914]">"Dr. Jennie UR"</p>
                                            <p class="text-[14px] text-[#5C4B3B]">"Staff Coordinator"</p>
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        </div>

                        <div class="mt-card-hover rounded-[6px] border border-[#B5A074] bg-[#F1E6CE] p-1.5 shadow-xs">
                            <div class="h-full rounded-[4px] border border-[#D4C39D] p-6">
                                <h2 class="font-blackletter text-[26px] leading-snug text-[#7A1620]">"College"</h2>
                                <div class="mt-5 space-y-5">
                                    <div class="border-b border-[#D8C8A6] pb-4">
                                        <p class="text-[16px] font-bold text-[#241914]">"Conclave Secretariat"</p>
                                        <p class="text-[14px] text-[#5C4B3B]">"Kongunadu Arts and Science College"</p>
                                        <a
                                            href="tel:+914222642095"
                                            class="ui-transition mt-1 inline-block text-[15px] font-semibold text-[#7A1620] underline decoration-[#C9A24A] underline-offset-4 hover:text-[#4E1017]"
                                        >
                                            "+91 422 2642095"
                                        </a>
                                    </div>
                                    <div>
                                        <p class="text-[16px] font-bold text-[#241914]">"Email support"</p>
                                        <p class="text-[14px] text-[#5C4B3B]">"For general queries"</p>
                                        <a
                                            href="mailto:info@kongunaducollege.ac.in"
                                            class="ui-transition mt-1 inline-block break-all text-[15px] font-semibold text-[#7A1620] underline decoration-[#C9A24A] underline-offset-4 hover:text-[#4E1017]"
                                        >
                                            "info@kongunaducollege.ac.in"
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="mt-card-hover rounded-[6px] border border-[#B5A074] bg-[#F1E6CE] p-1.5 shadow-xs">
                            <div class="flex h-full flex-col justify-between rounded-[4px] border border-[#D4C39D] p-6">
                                <div>
                                    <h2 class="font-blackletter text-[26px] leading-snug text-[#7A1620]">"Venue"</h2>
                                    <p class="mt-4 text-[15px] leading-relaxed text-[#3C2B1E]">
                                        "Kongunadu Arts and Science College (Autonomous), G.N. Mills Post, Mettupalayam Road, Coimbatore – 641 029, Tamil Nadu, India."
                                    </p>
                                    <a
                                        href="https://maps.google.com/?q=Kongunadu+Arts+and+Science+College+Coimbatore"
                                        target="_blank"
                                        rel="noreferrer"
                                        aria-label="View Kongunadu Arts and Science College on Google Maps"
                                        class="ui-transition mt-4 block overflow-hidden rounded-[5px] border border-[#B9A378] bg-[#E8DAC0] hover:border-[#7A1620]"
                                    >
                                        <svg
                                            viewBox="0 0 320 130"
                                            class="h-32 w-full"
                                            role="img"
                                            aria-label="Campus locator map showing Kongunadu Arts and Science College on Mettupalayam Road, G.N. Mills Post, Coimbatore"
                                        >
                                            <rect width="320" height="130" fill="#E6D7B8" />
                                            <g stroke="#CBB991" stroke-width="0.7" opacity="0.7">
                                                <line x1="0" y1="32" x2="320" y2="32" />
                                                <line x1="0" y1="65" x2="320" y2="65" />
                                                <line x1="0" y1="98" x2="320" y2="98" />
                                                <line x1="80" y1="0" x2="80" y2="130" />
                                                <line x1="160" y1="0" x2="160" y2="130" />
                                                <line x1="240" y1="0" x2="240" y2="130" />
                                            </g>
                                            <path d="M18 96 Q110 88 195 104 T308 86" fill="none" stroke="#C5B083" stroke-width="4" />
                                            <path d="M126 12 L134 120" fill="none" stroke="#C5B083" stroke-width="3.5" />
                                            <path d="M22 114 C96 86, 178 66, 298 22" fill="none" stroke="#A68C58" stroke-width="8" stroke-linecap="round" />
                                            <path d="M22 114 C96 86, 178 66, 298 22" fill="none" stroke="#F4EBDA" stroke-width="4.5" stroke-linecap="round" />
                                            <text x="84" y="102" transform="rotate(-17 84 102)" fill="#6E5738" font-size="8.5" font-weight="600" style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                                                "Mettupalayam Rd · NH 181"
                                            </text>
                                            <rect x="132" y="34" width="54" height="30" rx="3" fill="#D9C59A" stroke="#9C8454" stroke-width="1" />
                                            <path d="M159 14 C152 14 147 19 147 26 C147 35 159 48 159 48 C159 48 171 35 171 26 C171 19 166 14 159 14 Z" fill="#7A1620" stroke="#C9A24A" stroke-width="1.8" />
                                            <circle cx="159" cy="26" r="4" fill="#FAF1DC" />
                                            <rect x="178" y="14" width="84" height="27" rx="3" fill="#FAF4E6" fill-opacity="0.92" stroke="#B9A378" stroke-width="0.8" />
                                            <text x="184" y="26" fill="#241914" font-size="10" font-weight="700" style="font-family: 'Lora', 'Playfair Display', Georgia, serif;">
                                                "KASC Campus"
                                            </text>
                                            <text x="184" y="36" fill="#5C4B3B" font-size="8" style="font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                                                "G.N. Mills Post"
                                            </text>
                                            <g transform="translate(284, 98)" stroke="#7A1620" stroke-width="1.1" fill="none">
                                                <circle cx="0" cy="0" r="14" stroke="#A68C58" stroke-dasharray="2 2" />
                                                <polygon points="0,-11 3,0 0,3 -3,0" fill="#7A1620" />
                                                <polygon points="0,11 3,0 0,-3 -3,0" fill="#B9A378" stroke="#8C7348" />
                                                <text x="0" y="-15" text-anchor="middle" fill="#7A1620" font-size="7.5" font-weight="700" stroke="none">"N"</text>
                                            </g>
                                        </svg>
                                    </a>
                                </div>

                                <div class="mt-4">
                                    <a
                                        href="https://maps.google.com/?q=Kongunadu+Arts+and+Science+College+Coimbatore"
                                        target="_blank"
                                        rel="noreferrer"
                                        class="ui-transition inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#7A1620] underline decoration-[#C9A24A] underline-offset-4 hover:text-[#4E1017]"
                                    >
                                        <span>"Open in Google Maps"</span>
                                        <IconExternalLink class="h-3.5 w-3.5" />
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        }
    };

    view! {
        <Show
            when=move || current_page.get() != "admin"
            fallback=move || view! { <AdminDashboard on_back_to_site=navigate_to_site /> }
        >
            // Mobile-Only Side Push Drawer Backdrop (< 768px)
            <div
                id="mobile-side-navigation"
                aria-hidden=move || if mobile_menu_open.get() { "false" } else { "true" }
                class=move || {
                    if mobile_menu_open.get() {
                        "mt-mobile-drawer-backdrop is-open"
                    } else {
                        "mt-mobile-drawer-backdrop"
                    }
                }
            >
                <div class="flex h-full flex-col justify-between px-4 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))]">
                    <div class="flex items-center justify-between gap-2">
                        <div class="flex min-w-0 items-center gap-2.5">
                            <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#C9A24A] bg-[#3B0A10] p-1 shadow-sm">
                                <img
                                    src="assets/midas-touch-logo.webp"
                                    alt="Midas Touch crest"
                                    width="36"
                                    height="36"
                                    decoding="async"
                                    class="h-9 w-9 rounded-full object-contain"
                                />
                            </div>
                            <div class="min-w-0 leading-tight">
                                <p class="font-royal-serif truncate text-[16.5px] font-bold text-[#F5EEDB]">
                                    "Midas Touch"
                                </p>
                                <p class="truncate text-[11px] text-[#E8C56E]/80">"KASC Coimbatore"</p>
                            </div>
                        </div>

                        <button
                            type="button"
                            tabindex=move || if mobile_menu_open.get() { "0" } else { "-1" }
                            on:click=move |_| close_mobile_menu(false)
                            aria-label="Close navigation menu"
                            class="ui-transition flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#C9A24A]/60 bg-[#3B0A10] text-[#F5EEDB] hover:bg-[#7A1620] cursor-pointer"
                        >
                            <IconX class="h-5 w-5" />
                        </button>
                    </div>

                    <nav
                        node_ref=drawer_track_ref
                        aria-label="Mobile navigation"
                        on:pointerdown=on_drawer_pointer_down
                        on:pointermove=on_drawer_pointer_move
                        on:pointerup=move |ev| finish_drawer_drag(ev, true)
                        on:pointercancel=move |ev| finish_drawer_drag(ev, false)
                        style="touch-action: none; overscroll-behavior: contain; -webkit-touch-callout: none;"
                        class="mt-slide-track mt-mobile-drawer-inner relative my-auto flex select-none flex-col"
                    >
                        <div
                            aria-hidden="true"
                            style="height: calc(100% / 6);"
                            class="pointer-events-none absolute inset-x-0 bottom-0 z-0 py-1"
                        >
                            <div
                                style="background: linear-gradient(165deg, #F6E2A6 0%, #DFBE67 100%); box-shadow: inset 0 1px 0 rgba(255, 250, 234, 0.72), 0 2px 6px rgba(20, 6, 8, 0.25);"
                                class="h-full w-full rounded-[12px] border border-[#F3D991]/55"
                            />
                        </div>

                        <div
                            aria-hidden="true"
                            style="top: calc(5 * 100% / 6);"
                            class="pointer-events-none absolute inset-x-2 z-0 h-px bg-[#E8C56E]/25"
                        />

                        <div
                            node_ref=drawer_capsule_ref
                            aria-hidden="true"
                            style="height: calc(100% / 6); opacity: 0; backface-visibility: hidden;"
                            class="pointer-events-none absolute inset-x-0 top-0 z-10 py-1 will-change-transform"
                        >
                            <div
                                style="background: linear-gradient(165deg, #4A0D14 0%, #2B060B 100%); box-shadow: 0 6px 14px rgba(10, 2, 4, 0.42), inset 0 1px 0 rgba(244, 209, 96, 0.3);"
                                class="h-full w-full rounded-[12px] border border-[#C9A24A]/70"
                            />
                        </div>

                        {MOBILE_DRAWER_ITEMS
                            .iter()
                            .copied()
                            .enumerate()
                            .map(|(index, (id, label))| {
                                let is_register = id == "register";
                                view! {
                                    <div class="relative z-20 h-[56px] py-1">
                                        <button
                                            type="button"
                                            tabindex=move || if mobile_menu_open.get() { "0" } else { "-1" }
                                            aria-current=move || (current_page.get() == id).then_some("page")
                                            on:click=move |ev: MouseEvent| {
                                                if drawer_suppress_click.get_value() {
                                                    ev.prevent_default();
                                                    ev.stop_propagation();
                                                    drawer_suppress_click.set_value(false);
                                                    return;
                                                }
                                                let changed = current_page.get_untracked() != id;
                                                if changed {
                                                    navigate_to_page(id);
                                                }
                                                close_mobile_menu(changed);
                                            }
                                            class=move || {
                                                let hi = drawer_highlighted_index() == Some(index);
                                                if hi {
                                                    "no-depth flex h-full w-full items-center gap-3 rounded-[12px] px-3.5 text-left text-[15.5px] font-bold text-[#F4D160] outline-none transition-colors duration-75 focus-visible:ring-2 focus-visible:ring-[#C9A24A] cursor-pointer"
                                                } else if is_register {
                                                    "no-depth flex h-full w-full items-center gap-3 rounded-[12px] px-3.5 text-left text-[15.5px] font-bold text-[#1C1108] outline-none transition-colors duration-75 focus-visible:ring-2 focus-visible:ring-[#C9A24A] cursor-pointer"
                                                } else {
                                                    "no-depth flex h-full w-full items-center gap-3 rounded-[12px] bg-[#5E141B]/40 px-3.5 text-left text-[15.5px] font-semibold text-[#F5EEDB] outline-none transition-colors duration-75 hover:text-[#F4D160] focus-visible:ring-2 focus-visible:ring-[#C9A24A] cursor-pointer"
                                                }
                                            }
                                        >
                                            {move || {
                                                let hi = drawer_highlighted_index() == Some(index);
                                                let cls = if hi {
                                                    "h-[19px] w-[19px] shrink-0 text-[#F4D160] [stroke-width:2.15]"
                                                } else if is_register {
                                                    "h-[19px] w-[19px] shrink-0 text-[#1C1108] [stroke-width:1.95]"
                                                } else {
                                                    "h-[19px] w-[19px] shrink-0 text-[#F5EEDB]/85 [stroke-width:1.8]"
                                                };
                                                match id {
                                                    "home" => view! { <IconHome class=cls /> }.into_any(),
                                                    "events" => view! { <IconTrophy class=cls /> }.into_any(),
                                                    "about" => view! { <IconCalendar class=cls /> }.into_any(),
                                                    "gallery" => view! { <IconCamera class=cls /> }.into_any(),
                                                    "contact" => view! { <IconPhone class=cls /> }.into_any(),
                                                    _ => view! { <IconUserCheck class=cls /> }.into_any(),
                                                }
                                            }}
                                            <span class="truncate">{label}</span>
                                        </button>
                                    </div>
                                }
                            })
                            .collect_view()}
                    </nav>

                    <p class="w-[min(calc(60vw-24px),235px)] text-[11.5px] leading-snug text-[#F5EEDB]/60">
                        "PG Department of English · March 2027"
                    </p>
                </div>
            </div>

            // Stacked Ghost Card behind the live site card (Mobile Only)
            <div
                aria-hidden="true"
                class=move || {
                    if mobile_menu_open.get() {
                        "mt-mobile-ghost-card is-open"
                    } else {
                        "mt-mobile-ghost-card"
                    }
                }
            />

            // Main Live Site Shell
            <div class=move || {
                let mut cls = String::from("mt-app-shell min-h-screen bg-[#0B1124] text-[#F5EEDB] flex flex-col");
                if mobile_menu_locked.get() {
                    cls.push_str(" is-locked");
                }
                if mobile_menu_open.get() {
                    cls.push_str(" is-open");
                }
                cls
            }>
                <Show when=move || mobile_menu_open.get()>
                    <button
                        type="button"
                        class="mt-app-shell-dismiss md:hidden"
                        aria-label="Return to page"
                        on:click=move |_| close_mobile_menu(false)
                    />
                </Show>

                <div
                    class=move || {
                        if deck_active.get() {
                            "flex min-h-screen flex-1 flex-col invisible"
                        } else {
                            "flex min-h-screen flex-1 flex-col"
                        }
                    }
                    style=move || {
                        if mobile_menu_locked.get() {
                            let is_other = mobile_menu_open.get()
                                && preview_page.get().is_some_and(|p| p != current_page.get());
                            let offset = if is_other { 0.0 } else { saved_scroll_y.get() };
                            format!("transform: translateY(-{offset}px);")
                        } else {
                            String::new()
                        }
                    }
                >
                <InstitutionalHeader />
                <Navbar
                    mobile_menu_open=mobile_menu_sig
                    on_toggle_mobile_menu=toggle_mobile_menu
                />

                <main class="flex-1 flex flex-col">
                    {move || {
                        let page = displayed_page_sig.get();
                        let is_preview = preview_page.get().is_some();
                        let dir = mobile_slide_dir.get();
                        let enter_cls = if is_preview || dir == Some("settled") {
                            "flex-1 flex flex-col"
                        } else if dir == Some("right") {
                            "mt-switch-from-right md:mt-page-enter flex-1 flex flex-col"
                        } else if dir == Some("left") {
                            "mt-switch-from-left md:mt-page-enter flex-1 flex flex-col"
                        } else {
                            "mt-page-enter flex-1 flex flex-col"
                        };
                        let body = match page.as_str() {
                            "events" => render_events().into_any(),
                            "about" => render_about().into_any(),
                            "gallery" => view! { <GallerySection /> }.into_any(),
                            "register" => view! {
                                <RegistrationForm
                                    events=events
                                    preselected_event_id=preselected_event_id
                                    on_success=Callback::new(move |result: PassModalData| {
                                        new_pass_data.set(Some(result));
                                        load_events();
                                    })
                                />
                            }.into_any(),
                            "contact" => render_contact().into_any(),
                            _ => render_home().into_any(),
                        };
                        view! { <div class=enter_cls>{body}</div> }
                    }}
                </main>

                {move || {
                    let top_color = match displayed_page_sig.get().as_str() {
                        "about" => "#121C38",
                        "register" => "#3A0A10",
                        _ => "#E8DAC0",
                    };
                    view! { <Footer top_color=top_color /> }
                }}
                </div>

                // iPhone-Style Mobile App Switcher Deck (mounted only while sliding MobileDock)
                <Show when=move || deck_active.get()>
                    <div class="mt-app-deck md:hidden" aria-hidden="true">
                        {move || {
                            let base = deck_base_idx.get();
                            let start_idx = deck_start_idx.get();
                            let target_idx = deck_target_idx.get();
                            let settling = deck_phase_settling.get();
                            let (pair_a, pair_b) = if settling && start_idx != target_idx {
                                (start_idx, target_idx)
                            } else {
                                (base, (base + 1).min(5))
                            };
                            let saved_y = deck_saved_scroll.get();
                            let noop_toggle = Callback::new(|_: ()| {});
                            let noop_reg = Callback::new(|_: ()| {});

                            let render_card_body = move |page_id: &'static str| {
                                match page_id {
                                    "home" => view! {
                                        <Hero on_register_click=noop_reg />
                                        <section class="bg-parchment-textured flex-1 py-12 text-[#241914]">
                                            <div class="site-container">
                                                <div class="mx-auto max-w-2xl text-center">
                                                    <h2 class="font-blackletter text-[34px] leading-tight text-[#7A1620]">
                                                        "Explore the Conclave"
                                                    </h2>
                                                    <GoldDiamondDivider />
                                                </div>
                                                <div class="mt-8 grid grid-cols-1 gap-4">
                                                    <div class="rounded-[8px] border border-[#B5A074] bg-[#F1E6CE] p-1.5">
                                                        <div class="rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-5">
                                                            <h3 class="font-royal-serif text-[22px] font-bold text-[#241914]">"Events"</h3>
                                                            <p class="mt-1 text-[14px] text-[#5C4B3B]">"Browse categories, rules, and event venues."</p>
                                                        </div>
                                                    </div>
                                                    <div class="rounded-[8px] border border-[#B5A074] bg-[#F1E6CE] p-1.5">
                                                        <div class="rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-5">
                                                            <h3 class="font-royal-serif text-[22px] font-bold text-[#241914]">"About & Schedule"</h3>
                                                            <p class="mt-1 text-[14px] text-[#5C4B3B]">"Learn about KASC and the three-day conclave schedule."</p>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </section>
                                    }.into_any(),
                                    "events" => view! {
                                        <section class="bg-parchment-textured flex-1 py-12 text-[#241914]">
                                            <div class="site-container">
                                                <div class="mx-auto max-w-2xl text-center">
                                                    <h2 class="font-blackletter text-[38px] leading-tight text-[#7A1620]">"The Competitions"</h2>
                                                    <GoldDiamondDivider />
                                                    <p class="font-royal-serif mt-2 text-[17px] text-[#4E3D2F]">"Choose a track or browse every announced event."</p>
                                                </div>
                                                <div class="mt-8 grid grid-cols-2 gap-3.5">
                                                    {banners.iter().copied().map(|(_, title, is_crimson)| {
                                                        let bg = if is_crimson { "bg-[#7E1721]" } else { "bg-[#1B2D59]" };
                                                        view! {
                                                            <div class=format!("heraldic-pennant relative flex min-h-[164px] flex-col items-center justify-center px-3 pt-5 pb-8 text-center {bg}")>
                                                                <div class="heraldic-pennant pointer-events-none absolute inset-1.5 border border-[#C9A24A]/65" />
                                                                <span class="font-royal-serif relative z-10 text-[15px] font-semibold leading-snug text-[#FAF0D7]">{title}</span>
                                                            </div>
                                                        }
                                                    }).collect_view()}
                                                </div>
                                            </div>
                                        </section>
                                    }.into_any(),
                                    "about" => view! {
                                        <section class="bg-royal-night flex-1 py-12 text-[#F5EEDB]">
                                            <div class="site-container">
                                                <div class="mx-auto max-w-2xl text-center">
                                                    <h2 class="font-blackletter text-[38px] leading-tight text-[#E4C26B]">"About Midas Touch"</h2>
                                                    <GoldDiamondDivider />
                                                    <p class="font-royal-serif mt-3 text-[17px] leading-relaxed text-[#E9E2CE]">
                                                        "Hosted by the PG Department of English, Kongunadu Arts and Science College (Autonomous), Coimbatore in March 2027."
                                                    </p>
                                                </div>
                                                <div class="mt-8 grid grid-cols-1 gap-4">
                                                    {schedule_days.iter().copied().map(|(num, _day, title, detail, venue)| view! {
                                                        <div class="rounded-[8px] border border-[#C9A24A]/40 bg-[#121D3A] p-5">
                                                            <p class="font-royal-serif text-[13px] font-semibold uppercase tracking-[0.14em] text-[#E4C26B]">{format!("Day {num} · {venue}")}</p>
                                                            <h3 class="font-royal-serif mt-1 text-[21px] font-bold text-[#FAF1DC]">{title}</h3>
                                                            <p class="mt-1 text-[14px] text-[#CBD2E4]">{detail}</p>
                                                        </div>
                                                    }).collect_view()}
                                                </div>
                                            </div>
                                        </section>
                                    }.into_any(),
                                    "gallery" => view! { <GallerySection /> }.into_any(),
                                    "contact" => view! {
                                        <section class="bg-parchment-textured flex-1 py-12 text-[#241914]">
                                            <div class="site-container text-center">
                                                <h2 class="font-blackletter text-[38px] leading-tight text-[#7A1620]">"Contact & Venue"</h2>
                                                <GoldDiamondDivider />
                                                <p class="font-royal-serif mt-3 text-[17px] text-[#4E3D2F]">
                                                    "Kongunadu Arts and Science College (Autonomous), G.N. Mills Post, Coimbatore – 641029."
                                                </p>
                                            </div>
                                        </section>
                                    }.into_any(),
                                    _ => view! {
                                        <section class="bg-crimson-damask flex-1 py-12 text-[#FAF1DC]">
                                            <div class="site-container text-center">
                                                <h2 class="font-blackletter text-[38px] leading-tight text-[#F4E3B4]">"Register Online"</h2>
                                                <GoldDiamondDivider />
                                                <div class="mx-auto mt-6 max-w-md rounded-[8px] border border-[#B59D6D] bg-[#EAE0C5] p-6 text-[#241914]">
                                                    <p class="font-royal-serif text-[20px] font-bold text-[#7A1620]">"Official Delegate Pass"</p>
                                                    <p class="mt-2 text-[14px] text-[#4E3D2F]">"Complete your team or solo registration and receive your printable pass instantly."</p>
                                                </div>
                                            </div>
                                        </section>
                                    }.into_any(),
                                }
                            };

                            let card_a_id = MOBILE_DRAWER_ITEMS[pair_a].0;
                            let card_a_top = match card_a_id { "about" => "#121C38", "register" => "#3A0A10", _ => "#E8DAC0" };
                            let card_a_style = if pair_a == start_idx && saved_y > 0.0 {
                                format!("transform: translateY(-{saved_y}px);")
                            } else {
                                String::new()
                            };

                            let card_b_id = MOBILE_DRAWER_ITEMS[pair_b].0;
                            let card_b_top = match card_b_id { "about" => "#121C38", "register" => "#3A0A10", _ => "#E8DAC0" };
                            let card_b_style = if pair_b == start_idx && saved_y > 0.0 {
                                format!("transform: translateY(-{saved_y}px);")
                            } else {
                                String::new()
                            };

                            let cur_slot = deck_slot.get_value();
                            let card_a_init = format!("transform: translate3d({}%, 0, 0);", (pair_a as f64 - cur_slot) * 100.0);
                            let card_b_init = format!("transform: translate3d({}%, 0, 0);", (pair_b as f64 - cur_slot) * 100.0);

                            let menu_closed: Signal<bool> = Signal::derive(|| false);

                            view! {
                                <div node_ref=deck_card_a_ref class="mt-app-deck-card" style=card_a_init>
                                    <div class="flex min-h-screen flex-col" style=card_a_style>
                                        <InstitutionalHeader />
                                        <Navbar mobile_menu_open=menu_closed on_toggle_mobile_menu=noop_toggle />
                                        <div class="flex flex-1 flex-col">{render_card_body(card_a_id)}</div>
                                        <Footer top_color=card_a_top />
                                    </div>
                                </div>
                                {(pair_b != pair_a).then(|| view! {
                                    <div node_ref=deck_card_b_ref class="mt-app-deck-card" style=card_b_init>
                                        <div class="flex min-h-screen flex-col" style=card_b_style>
                                            <InstitutionalHeader />
                                            <Navbar mobile_menu_open=menu_closed on_toggle_mobile_menu=noop_toggle />
                                            <div class="flex flex-1 flex-col">{render_card_body(card_b_id)}</div>
                                            <Footer top_color=card_b_top />
                                        </div>
                                    </div>
                                })}
                            }
                        }}
                    </div>
                </Show>

                // Mobile-Only Floating Pill Dock (< 768px; slides with the app card)
                <MobileDock
                    active_page=mobile_dock_page_sig
                    on_register_click=go_to_register
                    on_preview_change=on_dock_preview_change
                    on_switch_start=on_dock_switch_start
                    on_switch_move=on_dock_switch_move
                    on_switch_end=on_dock_switch_end
                    on_tab_tap=on_mobile_tab_tap
                />
            </div>

            // Desktop-Only macOS-Style Floating Dock (>= 768px)
            <DesktopDock
                active_page=active_page_sig
                on_register_click=go_to_register
                on_preview_change=on_dock_preview_change
            />

            {move || active_details_event.get().map(|ev| view! {
                <EventDetailsModal
                    event=ev
                    on_close=Callback::new(move |_| active_details_event.set(None))
                    on_register=select_event_for_reg
                />
            })}

            {move || new_pass_data.get().map(|pass| view! {
                <DelegatePassModal
                    data=pass
                    on_close=Callback::new(move |_| new_pass_data.set(None))
                />
            })}
        </Show>
    }
}
