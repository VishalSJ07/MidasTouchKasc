use crate::api::{
    fetch_text, focus_element_by_id, launch_confetti, prefers_reduced_motion, scroll_into_view_smooth,
};
use crate::icons::{IconAlertCircle, IconCheck, IconLoader2, IconPlus, IconTrash2, IconUsers};
use crate::models::{EventRecord, PassModalData, RegisterResponse};
use crate::schema::{
    format_team_type_label, get_max_team_size, infer_study_level, is_strict_team_event,
    is_team_event_type,
};
use leptos::prelude::*;
use leptos::task::spawn_local;
use serde_json::json;
use std::time::Duration;
use wasm_bindgen::closure::Closure;
use wasm_bindgen::JsCast;
use web_sys::{IntersectionObserver, IntersectionObserverEntry, IntersectionObserverInit, SubmitEvent};

fn field_target_ids(field: &str) -> (&'static str, &'static str) {
    match field {
        "fullName" => ("reg-fullName", "reg-fullName"),
        "gender" => ("reg-gender-group", "reg-gender-M"),
        "email" => ("reg-email", "reg-email"),
        "phone" => ("reg-phone", "reg-phone"),
        "yearOrRole" => ("reg-year", "reg-year"),
        "department" => ("reg-department", "reg-department"),
        "selectedEvents" => ("reg-events-group", "reg-events-first"),
        "teammates" => ("reg-teammate-0", "reg-teammate-0"),
        "acceptedRules" => ("reg-acceptedRules-box", "reg-acceptedRules"),
        _ => ("reg-alert", ""),
    }
}

fn infer_error_field(message: &str) -> &'static str {
    let m = message.to_lowercase();
    if m.contains("email") {
        "email"
    } else if m.contains("phone") {
        "phone"
    } else if m.contains("gender") {
        "gender"
    } else if m.contains("department") {
        "department"
    } else if m.contains("teammate") || m.contains("team") {
        "teammates"
    } else if m.contains("event") || m.contains("seat") || m.contains("full") {
        "selectedEvents"
    } else if m.contains("rule") || m.contains("accept") {
        "acceptedRules"
    } else if m.contains("year") || m.contains("study") {
        "yearOrRole"
    } else if m.contains("name") {
        "fullName"
    } else {
        "alert"
    }
}

#[component]
fn ScrollCylinder(is_top: bool, unrolled: RwSignal<bool>) -> impl IntoView {
    let bg = if is_top {
        "background-image: linear-gradient(180deg, #F5EBD3 0%, #DFCCA1 52%, #AE9159 100%);"
    } else {
        "background-image: repeating-linear-gradient(180deg, #AE9159 0px, #DFCCA1 5px, #F8F0DB 10px, #E3D0A4 15px, #AE9159 20px); background-size: 100% 20px;"
    };
    let cls = if is_top {
        "relative mx-[-6px] sm:mx-[-18px] h-5 rounded-full border border-[#8E6F3A] z-30 shadow-[0_6px_12px_rgba(0,0,0,0.42)]"
    } else {
        "relative mx-[-6px] sm:mx-[-18px] h-5 rounded-full border border-[#8E6F3A] z-20 shadow-[0_10px_20px_rgba(0,0,0,0.52)]"
    };
    let _ = unrolled;

    view! {
        <div aria-hidden="true" style=bg class=cls>
            <span
                class="pointer-events-none absolute inset-0 overflow-hidden rounded-full"
                style="background: linear-gradient(180deg, rgba(255,250,235,0.44) 0%, rgba(255,250,235,0.08) 38%, rgba(44,24,8,0.18) 72%, rgba(26,12,4,0.42) 100%);"
            />
            <span class="absolute -left-1.5 top-0.5 h-4 w-3.5 rounded-l-full border border-[#7C5A25] bg-gradient-to-b from-[#E9C978] via-[#C89C46] to-[#8C6726] shadow-[inset_0_1px_1px_rgba(255,248,220,0.65)]" />
            <span class="absolute -right-1.5 top-0.5 h-4 w-3.5 rounded-r-full border border-[#7C5A25] bg-gradient-to-b from-[#E9C978] via-[#C89C46] to-[#8C6726] shadow-[inset_0_1px_1px_rgba(255,248,220,0.65)]" />
        </div>
    }
}

#[component]
fn WaxSealStamp(unrolled: RwSignal<bool>) -> impl IntoView {
    view! {
        <svg
            viewBox="0 0 88 88"
            aria-hidden="true"
            class=move || {
                let anim = if unrolled.get() { "mt-wax-stamp" } else { "opacity-0" };
                format!("{anim} h-12 w-12 shrink-0 select-none drop-shadow-[0_3px_6px_rgba(38,10,12,0.45)] transition-transform hover:-rotate-6 hover:scale-105 sm:h-[72px] sm:w-[72px]")
            }
        >
            <defs>
                <radialGradient id="waxGrad" cx="38%" cy="35%" r="65%">
                    <stop offset="0%" stop-color="#A8242F" />
                    <stop offset="70%" stop-color="#77141E" />
                    <stop offset="100%" stop-color="#4F0B12" />
                </radialGradient>
            </defs>
            <path
                d="M44 4 L51 8 L59 6 L63 13 L71 14 L73 22 L80 26 L78 34 L84 40 L79 47 L82 55 L75 60 L75 68 L67 70 L64 78 L56 76 L51 83 L44 79 L37 83 L32 76 L24 78 L21 70 L13 68 L13 60 L6 55 L9 47 L4 40 L10 34 L8 26 L15 22 L17 14 L25 13 L29 6 L37 8 Z"
                fill="url(#waxGrad)"
                stroke="#46090F"
                stroke-width="1.5"
            />
            <circle cx="44" cy="44" r="27" fill="none" stroke="#D5AE58" stroke-width="1.5" opacity="0.85" />
            <circle cx="44" cy="44" r="23" fill="none" stroke="#3E080D" stroke-width="1" opacity="0.55" />
            <text
                x="44"
                y="52"
                text-anchor="middle"
                fill="#F4E2B5"
                font-size="24"
                font-weight="700"
                style="font-family: 'Playfair Display', 'Lora', Georgia, serif;"
            >
                "'27"
            </text>
        </svg>
    }
}

#[component]
pub fn RegistrationForm(
    events: RwSignal<Vec<EventRecord>>,
    preselected_event_id: RwSignal<Option<String>>,
    on_success: Callback<PassModalData>,
) -> impl IntoView {
    let scroll_ref = NodeRef::<leptos::html::Div>::new();
    let unrolled = RwSignal::new(prefers_reduced_motion());

    // Trigger parchment unroll when scrolled into view
    Effect::new(move |_| {
        if unrolled.get_untracked() {
            return;
        }
        let Some(el) = scroll_ref.get() else { return };
        let cb = Closure::<dyn FnMut(js_sys::Array, IntersectionObserver)>::new(
            move |entries: js_sys::Array, observer: IntersectionObserver| {
                for entry in entries.iter() {
                    if let Ok(ie) = entry.dyn_into::<IntersectionObserverEntry>() {
                        if ie.is_intersecting() {
                            unrolled.set(true);
                            observer.disconnect();
                            break;
                        }
                    }
                }
            },
        );
        let opts = IntersectionObserverInit::new();
        opts.set_threshold(&wasm_bindgen::JsValue::from_f64(0.12));
        if let Ok(observer) =
            IntersectionObserver::new_with_options(cb.as_ref().unchecked_ref(), &opts)
        {
            let target: &web_sys::Element = el.as_ref();
            observer.observe(target);
            cb.forget();
        } else {
            unrolled.set(true);
        }
    });

    let full_name = RwSignal::new(String::new());
    let gender = RwSignal::new(String::new());
    let email = RwSignal::new(String::new());
    let phone = RwSignal::new(String::new());
    let year_or_role = RwSignal::new(String::new());
    let department = RwSignal::new(String::new());
    let selected_events = RwSignal::new(Vec::<String>::new());
    let team_name = RwSignal::new(String::new());
    let teammates = RwSignal::new(vec![String::new()]);
    let accepted_rules = RwSignal::new(false);

    let loading = RwSignal::new(false);
    let error_message = RwSignal::new(String::new());
    let field_error_key = RwSignal::new(String::new());
    let field_error_msg = RwSignal::new(String::new());
    let success_message = RwSignal::new(String::new());

    // Preselect event when user clicks "Select in registration" inside EventDetailsModal
    Effect::new(move |_| {
        if let Some(ev_id) = preselected_event_id.get() {
            selected_events.update(|list| {
                if !list.iter().any(|x| x == &ev_id) {
                    list.push(ev_id);
                }
            });
        }
    });

    let clear_error = move |target: &str| {
        if !error_message.get_untracked().is_empty() {
            error_message.set(String::new());
        }
        let cur = field_error_key.get_untracked();
        if !cur.is_empty() && (cur == target || cur == "alert") {
            field_error_key.set(String::new());
            field_error_msg.set(String::new());
        }
    };

    let focus_error = move |key: &str, msg: &str| {
        error_message.set(msg.to_string());
        field_error_key.set(key.to_string());
        field_error_msg.set(msg.to_string());
        let (scroll_id, focus_id) = field_target_ids(key);
        let scroll_id_s = scroll_id.to_string();
        let focus_id_s = focus_id.to_string();
        request_animation_frame(move || {
            scroll_into_view_smooth(&scroll_id_s, true);
            if !focus_id_s.is_empty() {
                focus_element_by_id(&focus_id_s);
            } else {
                focus_element_by_id(&scroll_id_s);
            }
        });
    };

    let selected_team_events = Memo::new(move |_| {
        let sel = selected_events.get();
        events
            .get()
            .into_iter()
            .filter(|ev| sel.iter().any(|id| id == &ev.id) && is_team_event_type(&ev.team_type))
            .collect::<Vec<_>>()
    });

    let has_team_selected = Memo::new(move |_| !selected_team_events.get().is_empty());
    let requires_teammates = Memo::new(move |_| {
        selected_team_events
            .get()
            .iter()
            .any(|ev| is_strict_team_event(&ev.team_type))
    });
    let max_teammates_allowed = Memo::new(move |_| {
        let max_opt = selected_team_events
            .get()
            .iter()
            .filter_map(|ev| get_max_team_size(&ev.team_type))
            .max();
        max_opt.map(|m| m.saturating_sub(1).max(1)).unwrap_or(12)
    });

    let on_submit = move |ev: SubmitEvent| {
        ev.prevent_default();
        error_message.set(String::new());
        field_error_key.set(String::new());
        field_error_msg.set(String::new());
        success_message.set(String::new());

        let evs = events.get_untracked();
        let fn_val = full_name.get_untracked();
        let g_val = gender.get_untracked();
        let em_val = email.get_untracked();
        let ph_val = phone.get_untracked();
        let yr_val = year_or_role.get_untracked();
        let dp_val = department.get_untracked();
        let sel_val = selected_events.get_untracked();
        let tn_val = team_name.get_untracked();
        let tm_raw = teammates.get_untracked();
        let acc_val = accepted_rules.get_untracked();
        let has_team = has_team_selected.get_untracked();
        let req_tm = requires_teammates.get_untracked();

        let valid_teammates: Vec<String> = tm_raw
            .iter()
            .flat_map(|s| s.split(','))
            .map(|s| s.trim().to_string())
            .filter(|s| !s.is_empty())
            .collect();

        if evs.is_empty() {
            focus_error("alert", "Registration opens soon once events are published.");
            return;
        }
        if fn_val.trim().is_empty() {
            focus_error("fullName", "Name is required.");
            return;
        }
        if g_val.is_empty() {
            focus_error("gender", "Please select Gender (M / F).");
            return;
        }
        if em_val.trim().is_empty() || !em_val.contains('@') {
            focus_error("email", "Please enter a valid email address.");
            return;
        }
        if ph_val.trim().len() < 7 {
            focus_error("phone", "Please enter a valid phone number.");
            return;
        }
        if yr_val.is_empty() {
            focus_error("yearOrRole", "Please select your year of study (UG / PG).");
            return;
        }
        if dp_val.trim().is_empty() {
            focus_error("department", "Department is required.");
            return;
        }
        if sel_val.is_empty() {
            focus_error("selectedEvents", "Please select at least one event to register.");
            return;
        }
        if req_tm && valid_teammates.is_empty() {
            focus_error(
                "teammates",
                "Please enter at least one teammate name for the selected team event.",
            );
            return;
        }
        if !acc_val {
            focus_error(
                "acceptedRules",
                "Please confirm that your details are correct and accept the event rules.",
            );
            return;
        }

        let payload = json!({
            "fullName": fn_val.trim(),
            "gender": g_val,
            "email": em_val.trim(),
            "phone": ph_val.trim(),
            "studyLevel": infer_study_level(&yr_val, ""),
            "yearOrRole": yr_val,
            "department": dp_val.trim(),
            "events": sel_val,
            "teamName": if has_team { tn_val.trim() } else { "" },
            "teamMembers": if has_team { valid_teammates } else { Vec::new() },
            "acceptedRules": acc_val,
        });

        loading.set(true);
        spawn_local(async move {
            let result = fetch_text(
                "/api/register",
                "POST",
                None,
                Some(&payload.to_string()),
                false,
            )
            .await;

            loading.set(false);
            match result {
                Ok(resp) => {
                    if !resp.content_type.contains("application/json") {
                        let msg = "Registration backend is unavailable in this static preview. Run the Rust server to submit registrations.";
                        focus_error(infer_error_field(msg), msg);
                        return;
                    }
                    let parsed: Result<RegisterResponse, _> = serde_json::from_str(&resp.body);
                    match parsed {
                        Ok(data) if resp.ok && data.success => {
                            launch_confetti();
                            success_message.set(
                                "Registration confirmed! Generating your entry pass...".to_string(),
                            );
                            full_name.set(String::new());
                            gender.set(String::new());
                            email.set(String::new());
                            phone.set(String::new());
                            year_or_role.set(String::new());
                            department.set(String::new());
                            selected_events.set(Vec::new());
                            team_name.set(String::new());
                            teammates.set(vec![String::new()]);
                            accepted_rules.set(false);

                            if let Some(reg) = data.registration {
                                let pass = PassModalData {
                                    registration: reg,
                                    registered_events: data.registered_events,
                                };
                                set_timeout(
                                    move || {
                                        on_success.run(pass);
                                        success_message.set(String::new());
                                    },
                                    Duration::from_millis(500),
                                );
                            }
                        }
                        Ok(data) => {
                            let msg = if data.message.is_empty() {
                                "Registration failed".to_string()
                            } else {
                                data.message
                            };
                            focus_error(infer_error_field(&msg), &msg);
                        }
                        Err(_) => {
                            let msg = "Unexpected response from server. Please try again.";
                            focus_error("alert", msg);
                        }
                    }
                }
                Err(_) => {
                    let msg = "Something went wrong. Please try again.";
                    focus_error("alert", msg);
                }
            }
        });
    };

    let input_base = "ui-transition h-12 w-full rounded-[5px] border border-[#B5A074] bg-[#FBF6EA] px-3.5 text-[16px] text-[#241914] placeholder-[#8E7D61] outline-none focus:border-[#7A1620] focus:bg-white sm:text-[15px]";
    let input_cls = move |key: &'static str| {
        if field_error_key.get() == key {
            format!("{input_base} scroll-mt-24 !border-[#9E1420] !bg-[#FFF7F7] ring-2 ring-[#9E1420]/25")
        } else {
            format!("{input_base} scroll-mt-24")
        }
    };
    let render_err = move |key: &'static str| {
        view! {
            <Show when=move || field_error_key.get() == key && !field_error_msg.get().is_empty()>
                <p role="alert" class="mt-1.5 flex items-center gap-1.5 text-[13px] font-semibold text-[#9E1420]">
                    <IconAlertCircle class="h-3.5 w-3.5 shrink-0" />
                    <span>{move || field_error_msg.get()}</span>
                </p>
            </Show>
        }
    };

    view! {
        <section
            id="register"
            class="bg-crimson-damask flex-1 overflow-x-clip border-y-2 border-[#C9A24A]/50 py-12 sm:py-14 lg:py-24"
        >
            <div class="site-container">
                <div node_ref=scroll_ref class="relative mx-auto max-w-[820px]">
                    <ScrollCylinder is_top=true unrolled=unrolled />

                    <div class="relative">
                        <div class=move || {
                            let anim = if unrolled.get() { "mt-scroll-clip" } else { "" };
                            format!("{anim} relative z-10 border-x border-[#B59D6D] bg-[#EAE0C5] px-4 py-7 text-[#241914] shadow-[0_18px_40px_rgba(10,4,6,0.5)] will-change-[clip-path] sm:px-12 sm:py-11")
                        }>
                            <div class="pointer-events-none absolute inset-2 rounded-[4px] border border-[#C6B38B]/70 sm:inset-3" />

                            <div class="relative z-10">
                                <div class="text-center">
                                    <h2 class="font-blackletter text-[32px] leading-tight text-[#7A1620] sm:text-[46px]">
                                        "Register for events"
                                    </h2>
                                    <p class="font-royal-serif mt-1.5 text-[15.5px] font-medium text-[#5C4B3B] sm:text-[17px]">
                                        {move || {
                                            if events.get().is_empty() {
                                                "Registration opens soon."
                                            } else {
                                                "Complete one unified form for all selected competitions."
                                            }
                                        }}
                                    </p>
                                </div>

                                <form on:submit=on_submit novalidate=true class="mt-7 space-y-5">
                                    <div id="reg-alert" tabindex="-1" class="scroll-mt-24 outline-none">
                                        <Show when=move || !error_message.get().is_empty()>
                                            <div role="alert" class="mt-anim-fade-down flex items-center gap-2.5 rounded-[5px] border border-[#7A1620]/40 bg-[#7A1620]/10 p-3.5 text-[14px] font-medium text-[#7A1620]">
                                                <IconAlertCircle class="h-4 w-4 shrink-0" />
                                                <span>{move || error_message.get()}</span>
                                            </div>
                                        </Show>
                                        <Show when=move || !success_message.get().is_empty()>
                                            <div role="status" class="mt-anim-fade-down flex items-center gap-2.5 rounded-[5px] border border-[#2B593F]/40 bg-[#2B593F]/10 p-3.5 text-[14px] font-medium text-[#1F4730]">
                                                <IconCheck class="h-4 w-4 shrink-0" />
                                                <span>{move || success_message.get()}</span>
                                            </div>
                                        </Show>
                                    </div>

                                    // Row 1: Name & Gender
                                    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label for="reg-fullName" class="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                                                "Name "
                                                <span class="text-[#7A1620]">"*"</span>
                                            </label>
                                            <input
                                                id="reg-fullName"
                                                type="text"
                                                name="fullName"
                                                prop:value=move || full_name.get()
                                                on:input=move |ev| {
                                                    full_name.set(event_target_value(&ev));
                                                    clear_error("fullName");
                                                }
                                                placeholder="e.g. Karthik Raja"
                                                class=move || input_cls("fullName")
                                            />
                                            {render_err("fullName")}
                                        </div>

                                        <div>
                                            <span class="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                                                "Gender (M / F) "
                                                <span class="text-[#7A1620]">"*"</span>
                                            </span>
                                            <div
                                                id="reg-gender-group"
                                                tabindex="-1"
                                                role="radiogroup"
                                                aria-label="Gender"
                                                class="grid h-12 scroll-mt-24 grid-cols-2 gap-2.5 outline-none"
                                            >
                                                {[("M", "Male (M)"), ("F", "Female (F)")]
                                                    .into_iter()
                                                    .map(|(val, lbl)| {
                                                        view! {
                                                            <button
                                                                id=format!("reg-gender-{val}")
                                                                type="button"
                                                                role="radio"
                                                                aria-checked=move || if gender.get() == val { "true" } else { "false" }
                                                                on:click=move |_| {
                                                                    gender.set(val.to_string());
                                                                    clear_error("gender");
                                                                }
                                                                class=move || {
                                                                    let is_sel = gender.get() == val;
                                                                    let is_err = field_error_key.get() == "gender";
                                                                    if is_sel {
                                                                        "ui-transition flex items-center justify-center gap-2 rounded-[5px] border border-[#7A1620] bg-[#7A1620] px-3 text-[14px] font-semibold text-[#FAF1DC] shadow-xs cursor-pointer"
                                                                    } else if is_err {
                                                                        "ui-transition flex items-center justify-center gap-2 rounded-[5px] border border-[#9E1420] bg-[#FFF7F7] px-3 text-[14px] font-semibold text-[#3C2B1E] ring-2 ring-[#9E1420]/20 hover:border-[#7A1620] cursor-pointer"
                                                                    } else {
                                                                        "ui-transition flex items-center justify-center gap-2 rounded-[5px] border border-[#B5A074] bg-[#FBF6EA] px-3 text-[14px] font-semibold text-[#3C2B1E] hover:border-[#7A1620] cursor-pointer"
                                                                    }
                                                                }
                                                            >
                                                                <Show when=move || gender.get() == val>
                                                                    <IconCheck class="h-3.5 w-3.5" />
                                                                </Show>
                                                                <span>{lbl}</span>
                                                            </button>
                                                        }
                                                    })
                                                    .collect_view()}
                                            </div>
                                            {render_err("gender")}
                                        </div>
                                    </div>

                                    // Row 2: Email & Phone
                                    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label for="reg-email" class="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                                                "Email address "
                                                <span class="text-[#7A1620]">"*"</span>
                                            </label>
                                            <input
                                                id="reg-email"
                                                type="email"
                                                name="email"
                                                prop:value=move || email.get()
                                                on:input=move |ev| {
                                                    email.set(event_target_value(&ev));
                                                    clear_error("email");
                                                }
                                                placeholder="karthik@college.edu"
                                                class=move || input_cls("email")
                                            />
                                            {render_err("email")}
                                        </div>

                                        <div>
                                            <label for="reg-phone" class="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                                                "Phone / WhatsApp "
                                                <span class="text-[#7A1620]">"*"</span>
                                            </label>
                                            <input
                                                id="reg-phone"
                                                type="tel"
                                                name="phone"
                                                prop:value=move || phone.get()
                                                on:input=move |ev| {
                                                    phone.set(event_target_value(&ev));
                                                    clear_error("phone");
                                                }
                                                placeholder="+91 98765 43210"
                                                class=move || input_cls("phone")
                                            />
                                            {render_err("phone")}
                                        </div>
                                    </div>

                                    // Row 3: Year of study & Department
                                    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                        <div>
                                            <label for="reg-year" class="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                                                "Year of study (UG / PG) "
                                                <span class="text-[#7A1620]">"*"</span>
                                            </label>
                                            <select
                                                id="reg-year"
                                                name="yearOrRole"
                                                prop:value=move || year_or_role.get()
                                                on:change=move |ev| {
                                                    year_or_role.set(event_target_value(&ev));
                                                    clear_error("yearOrRole");
                                                }
                                                class=move || input_cls("yearOrRole")
                                            >
                                                <option value="">"Select year (UG / PG)"</option>
                                                <optgroup label="Undergraduate (UG)">
                                                    <option value="1st Year UG">"1st Year UG"</option>
                                                    <option value="2nd Year UG">"2nd Year UG"</option>
                                                    <option value="3rd Year UG">"3rd Year UG"</option>
                                                    <option value="4th Year UG">"4th Year UG"</option>
                                                </optgroup>
                                                <optgroup label="Postgraduate (PG)">
                                                    <option value="1st Year PG">"1st Year PG"</option>
                                                    <option value="2nd Year PG">"2nd Year PG"</option>
                                                </optgroup>
                                                <optgroup label="Research">
                                                    <option value="Research Scholar">"Research Scholar"</option>
                                                </optgroup>
                                            </select>
                                            {render_err("yearOrRole")}
                                        </div>

                                        <div>
                                            <label for="reg-department" class="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                                                "Department "
                                                <span class="text-[#7A1620]">"*"</span>
                                            </label>
                                            <input
                                                id="reg-department"
                                                type="text"
                                                name="department"
                                                prop:value=move || department.get()
                                                on:input=move |ev| {
                                                    department.set(event_target_value(&ev));
                                                    clear_error("department");
                                                }
                                                placeholder="e.g. B.Sc. Computer Science, M.Com"
                                                class=move || input_cls("department")
                                            />
                                            {render_err("department")}
                                        </div>
                                    </div>

                                    // Row 4: Select events
                                    <div>
                                        <div class="mb-2 flex items-center justify-between">
                                            <span class="block text-[14px] font-semibold text-[#3C2B1E]">
                                                "Select events "
                                                <span class="text-[#7A1620]">"*"</span>
                                            </span>
                                            <Show when=move || !events.get().is_empty()>
                                                <span class="text-[13px] font-semibold text-[#7A1620]">
                                                    {move || format!("{} selected", selected_events.get().len())}
                                                </span>
                                            </Show>
                                        </div>

                                        <Show
                                            when=move || !events.get().is_empty()
                                            fallback=|| view! {
                                                <div class="rounded-[5px] border border-dashed border-[#A69267] bg-[#E3D6B8]/70 px-4 py-5 text-center text-[15px] text-[#5C4B3B]">
                                                    "Events will appear here once they are published."
                                                </div>
                                            }
                                        >
                                            <div
                                                id="reg-events-group"
                                                tabindex="-1"
                                                class=move || {
                                                    if field_error_key.get() == "selectedEvents" {
                                                        "scroll-mt-24 outline-none rounded-[8px] border border-[#9E1420] bg-[#9E1420]/5 p-2.5 ring-2 ring-[#9E1420]/20"
                                                    } else {
                                                        "scroll-mt-24 outline-none"
                                                    }
                                                }
                                            >
                                                <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                                                    {move || {
                                                        let list = events.get();
                                                        let first_enabled = list
                                                            .iter()
                                                            .position(|e| e.registered_count < e.max_seats.max(1));
                                                        list.into_iter()
                                                            .enumerate()
                                                            .map(|(idx, ev)| {
                                                                let ev_id = ev.id.clone();
                                                                let ev_id_click = ev.id.clone();
                                                                let ev_id_check = ev.id.clone();
                                                                let max_seats = ev.max_seats.max(1);
                                                                let count = ev.registered_count;
                                                                let is_full = count >= max_seats;
                                                                let btn_id = if first_enabled == Some(idx) {
                                                                    "reg-events-first".to_string()
                                                                } else {
                                                                    String::new()
                                                                };
                                                                let team_lbl = format_team_type_label(&ev.team_type);
                                                                let seats_lbl = if is_full {
                                                                    "Full".to_string()
                                                                } else {
                                                                    format!("{} seats left", max_seats.saturating_sub(count))
                                                                };
                                                                view! {
                                                                    <button
                                                                        id=btn_id
                                                                        type="button"
                                                                        disabled=is_full
                                                                        on:click=move |_| {
                                                                            selected_events.update(|sel| {
                                                                                if let Some(pos) = sel.iter().position(|x| x == &ev_id_click) {
                                                                                    sel.remove(pos);
                                                                                } else {
                                                                                    sel.push(ev_id_click.clone());
                                                                                }
                                                                            });
                                                                            clear_error("selectedEvents");
                                                                        }
                                                                        class=move || {
                                                                            let is_sel = selected_events.get().iter().any(|x| x == &ev_id);
                                                                            if is_full {
                                                                                "ui-transition flex items-start gap-3 rounded-[6px] border p-3.5 text-left cursor-not-allowed border-[#C4B28B] bg-[#E2D5B8] opacity-60"
                                                                            } else if is_sel {
                                                                                "ui-transition flex items-start gap-3 rounded-[6px] border p-3.5 text-left cursor-pointer border-[#7A1620] bg-[#7A1620]/10"
                                                                            } else {
                                                                                "ui-transition flex items-start gap-3 rounded-[6px] border p-3.5 text-left cursor-pointer border-[#B9A378] bg-[#FBF6EA] hover:border-[#7A1620]"
                                                                            }
                                                                        }
                                                                    >
                                                                        <span class=move || {
                                                                            let is_sel = selected_events.get().iter().any(|x| x == &ev_id_check);
                                                                            if is_sel {
                                                                                "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-[4px] border border-[#7A1620] bg-[#7A1620] text-[#FAF1DC]"
                                                                            } else {
                                                                                "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-[4px] border border-[#9F8B62] bg-white"
                                                                            }
                                                                        }>
                                                                            <Show when={
                                                                                let id = ev.id.clone();
                                                                                move || selected_events.get().iter().any(|x| x == &id)
                                                                            }>
                                                                                <IconCheck class="h-3.5 w-3.5" />
                                                                            </Show>
                                                                        </span>
                                                                        <span class="min-w-0 flex-1">
                                                                            <span class="block truncate text-[15px] font-bold text-[#241914]">
                                                                                {ev.name.clone()}
                                                                            </span>
                                                                            <span class="mt-0.5 block text-[13px] text-[#5C4B3B]">
                                                                                {format!("{} · {team_lbl}", ev.category)}
                                                                            </span>
                                                                            <span class="mt-1 block text-[12px] font-semibold text-[#7A1620]">
                                                                                {seats_lbl}
                                                                            </span>
                                                                        </span>
                                                                    </button>
                                                                }
                                                            })
                                                            .collect_view()
                                                    }}
                                                </div>
                                            </div>
                                        </Show>
                                        {render_err("selectedEvents")}
                                    </div>

                                    // Team fields (shown when any team event is selected)
                                    <Show when=move || has_team_selected.get()>
                                        <div class="mt-anim-scale-in space-y-4 rounded-[6px] border border-[#B9A378] bg-[#F5ECDA] p-4 sm:p-5">
                                            <div class="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8C8A6] pb-2.5">
                                                <div class="flex items-center gap-2 text-[14px] font-bold text-[#7A1620]">
                                                    <IconUsers class="h-4 w-4" />
                                                    <span>"Team details & teammate names"</span>
                                                </div>
                                                <span class="text-[12px] font-medium text-[#5C4B3B]">
                                                    {move || {
                                                        selected_team_events
                                                            .get()
                                                            .into_iter()
                                                            .map(|ev| format!("{} ({})", ev.name, format_team_type_label(&ev.team_type)))
                                                            .collect::<Vec<_>>()
                                                            .join(" · ")
                                                    }}
                                                </span>
                                            </div>

                                            <div>
                                                <label for="reg-teamName" class="mb-1.5 block text-[14px] font-semibold text-[#3C2B1E]">
                                                    "Team name "
                                                    <span class="text-[12px] font-normal text-[#5C4B3B]">"(optional)"</span>
                                                </label>
                                                <input
                                                    id="reg-teamName"
                                                    type="text"
                                                    name="teamName"
                                                    prop:value=move || team_name.get()
                                                    on:input=move |ev| team_name.set(event_target_value(&ev))
                                                    placeholder="e.g. Kongunadu Falcons"
                                                    class=input_base
                                                />
                                            </div>

                                            <div>
                                                <div class="mb-1.5 flex items-center justify-between gap-2">
                                                    <label for="reg-teammate-0" class="block text-[14px] font-semibold text-[#3C2B1E]">
                                                        "Teammate name(s) "
                                                        <Show when=move || requires_teammates.get()>
                                                            <span class="text-[#7A1620]">"*"</span>
                                                        </Show>
                                                    </label>
                                                    <span class="text-[12px] text-[#5C4B3B]">
                                                        {move || {
                                                            let m = max_teammates_allowed.get();
                                                            format!("Up to {m} teammate{}", if m == 1 { "" } else { "s" })
                                                        }}
                                                    </span>
                                                </div>

                                                <div class="space-y-2.5">
                                                    {move || {
                                                        let len = teammates.get().len();
                                                        (0..len)
                                                            .map(|idx| {
                                                                view! {
                                                                    <div class="flex items-center gap-2">
                                                                        <input
                                                                            id=format!("reg-teammate-{idx}")
                                                                            type="text"
                                                                            prop:value=move || {
                                                                                teammates.get().get(idx).cloned().unwrap_or_default()
                                                                            }
                                                                            on:input=move |ev| {
                                                                                let v = event_target_value(&ev);
                                                                                teammates.update(|list| {
                                                                                    if let Some(slot) = list.get_mut(idx) {
                                                                                        *slot = v;
                                                                                    }
                                                                                });
                                                                                clear_error("teammates");
                                                                            }
                                                                            placeholder=format!("Teammate {} full name", idx + 1)
                                                                            class=move || {
                                                                                if idx == 0 {
                                                                                    input_cls("teammates")
                                                                                } else {
                                                                                    input_base.to_string()
                                                                                }
                                                                            }
                                                                        />
                                                                        {(len > 1).then(|| view! {
                                                                            <button
                                                                                type="button"
                                                                                on:click=move |_| {
                                                                                    teammates.update(|list| {
                                                                                        if list.len() <= 1 {
                                                                                            *list = vec![String::new()];
                                                                                        } else if idx < list.len() {
                                                                                            list.remove(idx);
                                                                                        }
                                                                                    });
                                                                                }
                                                                                aria-label=format!("Remove teammate {}", idx + 1)
                                                                                class="ui-transition inline-flex h-12 w-11 shrink-0 items-center justify-center rounded-[5px] border border-[#B5A074] bg-[#FBF6EA] text-[#7A1620] hover:border-[#7A1620] hover:bg-[#7A1620]/10 cursor-pointer"
                                                                            >
                                                                                <IconTrash2 class="h-4 w-4" />
                                                                            </button>
                                                                        })}
                                                                    </div>
                                                                }
                                                            })
                                                            .collect_view()
                                                    }}
                                                </div>
                                                {render_err("teammates")}

                                                <Show when=move || teammates.get().len() < max_teammates_allowed.get()>
                                                    <button
                                                        type="button"
                                                        on:click=move |_| teammates.update(|l| l.push(String::new()))
                                                        class="ui-transition mt-2.5 inline-flex items-center gap-1.5 rounded-[5px] border border-[#7A1620]/40 bg-[#FBF6EA] px-3.5 py-2 text-[13px] font-semibold text-[#7A1620] hover:border-[#7A1620] hover:bg-[#7A1620]/10 cursor-pointer"
                                                    >
                                                        <IconPlus class="h-3.5 w-3.5" />
                                                        <span>"Add teammate"</span>
                                                    </button>
                                                </Show>
                                            </div>
                                        </div>
                                    </Show>

                                    // Declaration checkbox
                                    <div id="reg-acceptedRules-box" class="scroll-mt-24">
                                        <label class=move || {
                                            if field_error_key.get() == "acceptedRules" {
                                                "flex cursor-pointer items-start gap-2.5 rounded-[5px] border border-[#9E1420] bg-[#FFF7F7] p-3 text-[13px] text-[#3C2B1E] ring-2 ring-[#9E1420]/25"
                                            } else {
                                                "flex cursor-pointer items-start gap-2.5 rounded-[5px] border border-[#C6B38B]/80 bg-[#F5ECDA]/70 p-3 text-[13px] text-[#3C2B1E]"
                                            }
                                        }>
                                            <input
                                                id="reg-acceptedRules"
                                                type="checkbox"
                                                name="acceptedRules"
                                                prop:checked=move || accepted_rules.get()
                                                on:change=move |ev| {
                                                    accepted_rules.set(event_target_checked(&ev));
                                                    clear_error("acceptedRules");
                                                }
                                                class="mt-0.5 h-4 w-4 shrink-0 accent-[#7A1620] cursor-pointer"
                                            />
                                            <span>
                                                "My details are correct and I accept the event rules. My details will be used only to organise this symposium."
                                            </span>
                                        </label>
                                        {render_err("acceptedRules")}
                                    </div>

                                    // Submit + Wax Seal
                                    <div class="flex items-center justify-between gap-3 pt-2 sm:gap-4">
                                        <button
                                            type="submit"
                                            disabled=move || loading.get() || events.get().is_empty()
                                            class=move || {
                                                if events.get().is_empty() {
                                                    "ui-transition inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-[5px] border border-[#B4A075] bg-[#D6C59E] px-4 text-[14.5px] font-semibold whitespace-nowrap text-[#4C3D2E] cursor-not-allowed sm:px-6 sm:text-[16px]"
                                                } else {
                                                    "ui-transition mt-btn-hover inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-[5px] border border-[#C9A24A] bg-[#7D1822] px-4 text-[14.5px] font-semibold whitespace-nowrap text-[#FAF1DC] hover:bg-[#961D29] cursor-pointer disabled:opacity-70 sm:px-6 sm:text-[16px]"
                                                }
                                            }
                                        >
                                            <Show
                                                when=move || loading.get()
                                                fallback=|| view! { <span>"Complete registration"</span> }
                                            >
                                                <IconLoader2 class="h-4 w-4 animate-spin" />
                                                <span>"Submitting registration..."</span>
                                            </Show>
                                        </button>

                                        <WaxSealStamp unrolled=unrolled />
                                    </div>
                                </form>
                            </div>
                        </div>

                        <div
                            aria-hidden="true"
                            class=move || {
                                let anim = if unrolled.get() { "mt-roller-bottom" } else { "" };
                                format!("{anim} pointer-events-none absolute inset-0 z-20 will-change-transform")
                            }
                        >
                            <div class="relative -top-px">
                                <ScrollCylinder is_top=false unrolled=unrolled />
                            </div>
                        </div>
                    </div>

                    <div class="h-5" aria-hidden="true" />
                </div>
            </div>
        </section>
    }
}
