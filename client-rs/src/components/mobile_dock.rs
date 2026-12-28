use crate::icons::{
    IconCalendar, IconCamera, IconHome, IconPhone, IconTrophy, IconUserCheck,
};
use leptos::html;
use leptos::prelude::*;
use std::time::Duration;
use web_sys::{MouseEvent, PointerEvent};

const DOCK_ITEMS: &[(&str, &str, &str)] = &[
    ("home", "/", "Home"),
    ("events", "/events", "Events"),
    ("about", "/about", "About"),
    ("gallery", "/gallery", "Gallery"),
    ("contact", "/contact", "Contact"),
    ("register", "/register", "Register"),
];

const LAST_INDEX: f64 = 5.0;

fn render_mobile_icon(id: &'static str, highlighted: bool) -> impl IntoView {
    let cls = if highlighted {
        "h-[17px] w-[17px] shrink-0 [stroke-width:2.15]"
    } else if id == "register" {
        "h-[17px] w-[17px] shrink-0 [stroke-width:1.95]"
    } else {
        "h-[17px] w-[17px] shrink-0 [stroke-width:1.75]"
    };
    match id {
        "home" => view! { <IconHome class=cls /> }.into_any(),
        "events" => view! { <IconTrophy class=cls /> }.into_any(),
        "about" => view! { <IconCalendar class=cls /> }.into_any(),
        "gallery" => view! { <IconCamera class=cls /> }.into_any(),
        "contact" => view! { <IconPhone class=cls /> }.into_any(),
        _ => view! { <IconUserCheck class=cls /> }.into_any(),
    }
}

fn slot_from_rect(client_x: i32, rect_left: f64, rect_width: f64) -> f64 {
    if rect_width <= 0.0 {
        return 0.0;
    }
    let slot_width = rect_width / (DOCK_ITEMS.len() as f64);
    let raw = (client_x as f64 - rect_left) / slot_width - 0.5;
    raw.clamp(0.0, LAST_INDEX)
}

fn apply_capsule_drag(capsule_ref: NodeRef<html::Span>, slot: f64) {
    let Some(el) = capsule_ref.get_untracked() else {
        return;
    };
    let style = web_sys::HtmlElement::style(&el);
    let _ = style.set_property("opacity", "1");
    let _ = style.set_property(
        "transform",
        &format!("translate3d({}%, 0, 0) scale(1.05)", slot * 100.0),
    );
}

fn snap_capsule_to_slot(capsule_ref: NodeRef<html::Span>, slot: f64, visible: bool) {
    let Some(el) = capsule_ref.get_untracked() else {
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
        &format!("translate3d({}%, 0, 0) scale(1)", slot * 100.0),
    );
}

#[component]
pub fn MobileDock(
    active_page: Signal<String>,
    on_register_click: Callback<()>,
    #[prop(optional)] on_preview_change: Option<Callback<(Option<&'static str>, bool)>>,
    #[prop(optional)] on_switch_start: Option<Callback<f64>>,
    #[prop(optional)] on_switch_move: Option<Callback<f64>>,
    #[prop(optional)] on_switch_end: Option<Callback<(usize, bool)>>,
    #[prop(optional)] on_tab_tap: Option<Callback<&'static str>>,
) -> impl IntoView {
    let track_ref: NodeRef<html::Div> = NodeRef::new();
    let capsule_ref: NodeRef<html::Span> = NodeRef::new();
    let drag_highlight = RwSignal::new(Option::<usize>::None);
    let pending_idx = RwSignal::new(Option::<usize>::None);
    let pending_gen = RwSignal::new(0u32);
    let drag_active = StoredValue::new(false);
    let drag_pointer_id = StoredValue::new(0i32);
    let drag_start_x = StoredValue::new(0i32);
    let drag_rect_left = StoredValue::new(0.0f64);
    let drag_rect_width = StoredValue::new(0.0f64);
    let drag_moved = StoredValue::new(false);
    let drag_last_slot = StoredValue::new(0.0f64);
    let drag_last_idx = StoredValue::new(-1i32);
    let raf_pending = StoredValue::new(false);
    let suppress_click = StoredValue::new(false);

    let active_index = move || {
        let current = active_page.get();
        DOCK_ITEMS.iter().position(|(id, _, _)| *id == current)
    };

    let highlighted_index = move || {
        drag_highlight
            .get()
            .or_else(|| pending_idx.get())
            .or_else(active_index)
    };

    let schedule_pending = move |idx: usize| {
        let my_gen = pending_gen.get_untracked().wrapping_add(1);
        pending_gen.set(my_gen);
        pending_idx.set(Some(idx));
        set_timeout(
            move || {
                if pending_gen.get_untracked() == my_gen {
                    pending_idx.set(None);
                }
            },
            Duration::from_millis(360),
        );
    };

    Effect::new(move |_| {
        let cur_idx = active_index();
        if let Some(p) = pending_idx.get() {
            if cur_idx == Some(p) {
                pending_gen.update(|g| *g = g.wrapping_add(1));
                pending_idx.set(None);
            } else {
                return;
            }
        }
        if drag_active.get_value() && drag_moved.get_value() {
            return;
        }
        snap_capsule_to_slot(capsule_ref, cur_idx.unwrap_or(0) as f64, cur_idx.is_some());
    });

    let navigate_to_index = move |idx: usize| {
        let Some((id, href, _)) = DOCK_ITEMS.get(idx).copied() else {
            return;
        };
        if active_page.get_untracked() == id {
            return;
        }
        if let Some(cb) = on_tab_tap {
            cb.run(id);
            return;
        }
        if id == "register" {
            on_register_click.run(());
            return;
        }
        if let Some(win) = web_sys::window() {
            if win.location().pathname().unwrap_or_default() != href {
                if let Ok(hist) = win.history() {
                    let _ = hist.push_state_with_url(
                        &wasm_bindgen::JsValue::NULL,
                        "",
                        Some(href),
                    );
                    if let Ok(ev) = web_sys::Event::new("popstate") {
                        let _ = win.dispatch_event(&ev);
                    }
                }
            }
        }
    };

    let on_pointer_down = move |ev: PointerEvent| {
        if ev.pointer_type() == "mouse" && ev.button() != 0 {
            return;
        }
        let Some(track) = track_ref.get_untracked() else {
            return;
        };
        let rect = track.get_bounding_client_rect();
        suppress_click.set_value(false);
        let init = slot_from_rect(ev.client_x(), rect.left(), rect.width());
        drag_active.set_value(true);
        drag_pointer_id.set_value(ev.pointer_id());
        drag_start_x.set_value(ev.client_x());
        drag_rect_left.set_value(rect.left());
        drag_rect_width.set_value(rect.width());
        drag_moved.set_value(false);
        drag_last_slot.set_value(init);
        drag_last_idx.set_value(init.round() as i32);
    };

    let on_pointer_move = move |ev: PointerEvent| {
        if !drag_active.get_value() || drag_pointer_id.get_value() != ev.pointer_id() {
            return;
        }
        let next = slot_from_rect(
            ev.client_x(),
            drag_rect_left.get_value(),
            drag_rect_width.get_value(),
        );
        let next_idx = next.round().clamp(0.0, LAST_INDEX) as usize;
        if !drag_moved.get_value() {
            if (ev.client_x() - drag_start_x.get_value()).abs() < 3 {
                return;
            }
            drag_moved.set_value(true);
            drag_last_slot.set_value(next);
            drag_last_idx.set_value(next_idx as i32);
            suppress_click.set_value(true);
            if let Some(el) = track_ref.get_untracked() {
                let _ = el.set_pointer_capture(ev.pointer_id());
            }
            if let Some(cap) = capsule_ref.get_untracked() {
                let _ = web_sys::HtmlElement::style(&cap).set_property("transition", "none");
            }
            apply_capsule_drag(capsule_ref, next);
            drag_highlight.set(Some(next_idx));
            if let Some(cb) = on_switch_start {
                let cur = active_page.get_untracked();
                let start_slot = DOCK_ITEMS
                    .iter()
                    .position(|(id, _, _)| *id == cur)
                    .map(|i| i as f64)
                    .unwrap_or(next);
                cb.run(start_slot);
            } else if let Some(cb) = on_preview_change {
                if let Some((id, _, _)) = DOCK_ITEMS.get(next_idx).copied() {
                    cb.run((Some(id), false));
                }
            }
            return;
        }
        drag_last_slot.set_value(next);

        if !raf_pending.get_value() {
            raf_pending.set_value(true);
            request_animation_frame(move || {
                raf_pending.set_value(false);
                if drag_active.get_value() && drag_moved.get_value() {
                    let s = drag_last_slot.get_value();
                    apply_capsule_drag(capsule_ref, s);
                    if let Some(cb) = on_switch_move {
                        cb.run(s);
                    }
                }
            });
        }

        if drag_last_idx.get_value() != next_idx as i32 {
            drag_last_idx.set_value(next_idx as i32);
            drag_highlight.set(Some(next_idx));
            if on_switch_move.is_none() {
                if let Some(cb) = on_preview_change {
                    if let Some((id, _, _)) = DOCK_ITEMS.get(next_idx).copied() {
                        cb.run((Some(id), false));
                    }
                }
            }
        }
    };

    let finish_drag = move |ev: PointerEvent, commit: bool| {
        if !drag_active.get_value() || drag_pointer_id.get_value() != ev.pointer_id() {
            return;
        }
        let was_moved = drag_moved.get_value();
        let target_idx = drag_last_slot.get_value().round().clamp(0.0, LAST_INDEX) as usize;
        if was_moved {
            if let Some(el) = track_ref.get_untracked() {
                let _ = el.release_pointer_capture(ev.pointer_id());
            }
            set_timeout(
                move || suppress_click.set_value(false),
                Duration::from_millis(180),
            );
        }
        drag_active.set_value(false);
        drag_moved.set_value(false);
        drag_last_idx.set_value(-1);
        if was_moved {
            let target_id = DOCK_ITEMS.get(target_idx).map(|(id, _, _)| *id);
            let will_navigate = commit
                && target_id.is_some_and(|id| active_page.get_untracked() != id);
            let cur_pos = {
                let cur = active_page.get_untracked();
                DOCK_ITEMS.iter().position(|(id, _, _)| *id == cur)
            };
            let rest_idx = if will_navigate {
                target_idx
            } else {
                cur_pos.unwrap_or(0)
            };
            snap_capsule_to_slot(capsule_ref, rest_idx as f64, will_navigate || cur_pos.is_some());
            if will_navigate {
                schedule_pending(target_idx);
            }
            drag_highlight.set(None);
            if let Some(cb) = on_switch_end {
                cb.run((rest_idx, commit));
            } else {
                if let Some(cb) = on_preview_change {
                    cb.run((None, !will_navigate));
                }
                if will_navigate {
                    navigate_to_index(target_idx);
                }
            }
        } else {
            drag_highlight.set(None);
        }
    };

    view! {
        <div class="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-2.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:hidden print:hidden">
            <nav
                aria-label="Mobile dock navigation"
                style="background: linear-gradient(180deg, #FFFDF7 0%, #F6EDE0 100%); box-shadow: 0 12px 30px rgba(8,4,6,0.38), 0 2px 0 #A27E35, inset 0 1px 0 #FFFFFF, inset 0 0 0 3px #FAF2E4, inset 0 0 0 4px rgba(201,162,74,0.3); -webkit-touch-callout: none; backface-visibility: hidden;"
                class="pointer-events-auto relative flex h-[64px] w-full max-w-[400px] select-none items-center rounded-full border-[1.5px] border-[#C9A24A] px-4"
            >
                <span
                    aria-hidden="true"
                    class="pointer-events-none absolute left-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rotate-45 bg-[#C9A24A]"
                />
                <span
                    aria-hidden="true"
                    class="pointer-events-none absolute right-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rotate-45 bg-[#C9A24A]"
                />

                <div
                    node_ref=track_ref
                    on:pointerdown=on_pointer_down
                    on:pointermove=on_pointer_move
                    on:pointerup=move |ev| finish_drag(ev, true)
                    on:pointercancel=move |ev| finish_drag(ev, false)
                    style="touch-action: none; overscroll-behavior: contain;"
                    class="mt-slide-track relative grid h-[46px] w-full grid-cols-6 items-stretch"
                >
                    // Idle gold backing strictly aligned to slot 6 (Register)
                    <span
                        aria-hidden="true"
                        style="width: calc(100% / 6); background: linear-gradient(165deg, #F6E2A6 0%, #DFBE67 100%); box-shadow: inset 0 1px 0 rgba(255,250,234,0.75), 0 1px 2px rgba(74,48,18,0.18);"
                        class="pointer-events-none absolute inset-y-0 right-0 z-0 rounded-full border border-[#C9A24A]"
                    />

                    // Sliding crimson enamel indicator (direct rAF GPU transform while dragging)
                    <span
                        node_ref=capsule_ref
                        aria-hidden="true"
                        style="width: calc(100% / 6); opacity: 0; backface-visibility: hidden; background: linear-gradient(165deg, #8F1F29 0%, #581017 100%); box-shadow: 0 4px 10px rgba(88,16,23,0.34), inset 0 1px 0 rgba(255,242,208,0.35);"
                        class="pointer-events-none absolute inset-y-0 left-0 z-10 rounded-full border border-[#C9A24A] will-change-transform"
                    />

                    {DOCK_ITEMS
                        .iter()
                        .copied()
                        .enumerate()
                        .map(|(index, (id, href, label))| {
                            let is_register = id == "register";
                            let on_link_click = move |ev: MouseEvent| {
                                if suppress_click.get_value() {
                                    ev.prevent_default();
                                    ev.stop_propagation();
                                    suppress_click.set_value(false);
                                    return;
                                }
                                if let Some(cb) = on_tab_tap {
                                    if active_page.get_untracked() != id {
                                        ev.prevent_default();
                                        snap_capsule_to_slot(capsule_ref, index as f64, true);
                                        schedule_pending(index);
                                        cb.run(id);
                                    }
                                }
                            };
                            let on_reg_click = move |ev: MouseEvent| {
                                if suppress_click.get_value() {
                                    ev.prevent_default();
                                    ev.stop_propagation();
                                    suppress_click.set_value(false);
                                    return;
                                }
                                if let Some(cb) = on_tab_tap {
                                    if active_page.get_untracked() != "register" {
                                        snap_capsule_to_slot(capsule_ref, index as f64, true);
                                        schedule_pending(index);
                                        cb.run("register");
                                        return;
                                    }
                                }
                                on_register_click.run(());
                            };
                            let item_class = move || {
                                let hi = highlighted_index() == Some(index);
                                let base = "no-depth relative z-20 flex h-full w-full flex-col items-center justify-center gap-0.5 rounded-full outline-none transition-colors duration-75 focus-visible:ring-2 focus-visible:ring-[#C9A24A]";
                                if hi {
                                    format!("{base} text-[#FAF1DC]")
                                } else if is_register {
                                    format!("{base} text-[#3B210B] cursor-pointer")
                                } else {
                                    format!("{base} text-[#463022] hover:text-[#7A1620]")
                                }
                            };
                            let label_class = move || {
                                if highlighted_index() == Some(index) {
                                    "font-engraved whitespace-nowrap text-[8px] leading-none font-bold text-[#F5E3B3]"
                                } else if is_register {
                                    "font-engraved whitespace-nowrap text-[8px] leading-none font-bold text-[#3B210B]"
                                } else {
                                    "font-engraved whitespace-nowrap text-[8px] leading-none font-semibold text-[#5C4434]"
                                }
                            };

                            if is_register {
                                view! {
                                    <button
                                        type="button"
                                        on:click=on_reg_click
                                        aria-label=label
                                        aria-current=move || (active_page.get() == id).then_some("page")
                                        class=item_class
                                    >
                                        {move || render_mobile_icon(id, highlighted_index() == Some(index))}
                                        <span class=label_class>{label}</span>
                                    </button>
                                }.into_any()
                            } else {
                                view! {
                                    <a
                                        href=href
                                        draggable="false"
                                        on:click=on_link_click
                                        aria-label=label
                                        aria-current=move || (active_page.get() == id).then_some("page")
                                        class=item_class
                                    >
                                        {move || render_mobile_icon(id, highlighted_index() == Some(index))}
                                        <span class=label_class>{label}</span>
                                    </a>
                                }.into_any()
                            }
                        })
                        .collect_view()}
                </div>
            </nav>
        </div>
    }
}
