use crate::icons::{
    IconCalendar, IconCamera, IconHome, IconPhone, IconTrophy, IconUserCheck,
};
use leptos::html;
use leptos::prelude::*;
use std::f64::consts::PI;

const BASE_SIZE: f64 = 46.0;
const MAX_SIZE: f64 = 70.0;
const INFLUENCE_RADIUS: f64 = 130.0;

fn compute_size(mouse_x: Option<f64>, center_x: Option<f64>) -> f64 {
    let (Some(mx), Some(cx)) = (mouse_x, center_x) else {
        return BASE_SIZE;
    };
    let dist = (mx - cx).abs();
    if dist >= INFLUENCE_RADIUS {
        return BASE_SIZE;
    }
    let t = ((dist / INFLUENCE_RADIUS) * (PI / 2.0)).cos();
    BASE_SIZE + (MAX_SIZE - BASE_SIZE) * t * t
}

fn render_dock_icon(id: &'static str, style: String) -> impl IntoView {
    match id {
        "home" => view! { <span style=style class="inline-flex items-center justify-center"><IconHome class="h-full w-full" /></span> }.into_any(),
        "events" => view! { <span style=style class="inline-flex items-center justify-center"><IconTrophy class="h-full w-full" /></span> }.into_any(),
        "about" => view! { <span style=style class="inline-flex items-center justify-center"><IconCalendar class="h-full w-full" /></span> }.into_any(),
        "gallery" => view! { <span style=style class="inline-flex items-center justify-center"><IconCamera class="h-full w-full" /></span> }.into_any(),
        "contact" => view! { <span style=style class="inline-flex items-center justify-center"><IconPhone class="h-full w-full" /></span> }.into_any(),
        _ => view! { <span style=style class="inline-flex items-center justify-center"><IconUserCheck class="h-full w-full" /></span> }.into_any(),
    }
}

#[component]
fn DockDivider() -> impl IntoView {
    view! {
        <div
            aria-hidden="true"
            class="mx-1 mb-2.5 flex flex-col items-center justify-center gap-1 self-center"
        >
            <span class="h-3 w-px bg-[#C9A24A]/50" />
            <span class="h-1.5 w-1.5 rotate-45 bg-[#E8C56E]" />
            <span class="h-3 w-px bg-[#C9A24A]/50" />
        </div>
    }
}

#[derive(Clone, Copy)]
struct DockEntry {
    id: &'static str,
    href: &'static str,
    label: &'static str,
    bg: &'static str,
    color: &'static str,
}

const DOCK_ITEMS: &[DockEntry] = &[
    DockEntry {
        id: "home",
        href: "#home",
        label: "Home",
        bg: "linear-gradient(160deg, #8F1F29 0%, #581017 100%)",
        color: "#F5E3B3",
    },
    DockEntry {
        id: "events",
        href: "#events",
        label: "Events",
        bg: "linear-gradient(160deg, #C28A2A 0%, #7C510F 100%)",
        color: "#FFF4D4",
    },
    DockEntry {
        id: "about",
        href: "#about",
        label: "About",
        bg: "linear-gradient(160deg, #273D76 0%, #132042 100%)",
        color: "#F0CF77",
    },
    DockEntry {
        id: "gallery",
        href: "#gallery",
        label: "Gallery",
        bg: "linear-gradient(160deg, #752440 0%, #411122 100%)",
        color: "#F5E3B3",
    },
    DockEntry {
        id: "contact",
        href: "#contact",
        label: "Contact",
        bg: "linear-gradient(160deg, #84522E 0%, #4C2C15 100%)",
        color: "#F5E3B3",
    },
];

#[component]
pub fn DesktopDock(
    active_page: Signal<String>,
    on_register_click: Callback<()>,
) -> impl IntoView {
    let mouse_x = RwSignal::new(Option::<f64>::None);
    let hovered_id = RwSignal::new(Option::<&'static str>::None);

    let register_ref = NodeRef::<html::Button>::new();
    let item_refs: Vec<NodeRef<html::A>> = (0..DOCK_ITEMS.len()).map(|_| NodeRef::new()).collect();

    let render_link = move |entry: DockEntry, nref: NodeRef<html::A>| {
        let id = entry.id;
        let size_memo = Memo::new(move |_| {
            let mx = mouse_x.get();
            let cx = nref.get().map(|el| {
                let rect = el.get_bounding_client_rect();
                rect.left() + rect.width() / 2.0
            });
            compute_size(mx, cx)
        });
        view! {
            <a
                node_ref=nref
                href=entry.href
                aria-label=entry.label
                aria-current=move || (active_page.get() == id).then_some("page")
                on:mouseenter=move |_| hovered_id.set(Some(id))
                on:focus=move |_| hovered_id.set(Some(id))
                on:blur=move |_| hovered_id.set(None)
                class="group relative flex flex-col items-center justify-end rounded-[14px] outline-none focus-visible:ring-2 focus-visible:ring-[#E8C56E]"
            >
                <span
                    aria-hidden="true"
                    class=move || {
                        if hovered_id.get() == Some(id) {
                            "pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 -translate-y-0.5 whitespace-nowrap rounded-[7px] border border-[#C9A24A] bg-[#1E110B] px-3 py-1 font-royal-serif text-[13.5px] font-bold tracking-wide text-[#F5E3B3] opacity-100 shadow-[0_8px_18px_rgba(0,0,0,0.45)] transition-all duration-150"
                        } else {
                            "pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-[7px] border border-[#C9A24A] bg-[#1E110B] px-3 py-1 font-royal-serif text-[13.5px] font-bold tracking-wide text-[#F5E3B3] opacity-0 shadow-[0_8px_18px_rgba(0,0,0,0.45)] transition-all duration-150 group-focus-visible:opacity-100"
                        }
                    }
                >
                    {entry.label}
                    <span class="absolute -bottom-[5px] left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-r border-b border-[#C9A24A] bg-[#1E110B]" />
                </span>

                <span
                    style=move || {
                        let s = size_memo.get();
                        let active = active_page.get() == id;
                        let shadow = if active {
                            "0 0 0 2px #F4D160, 0 8px 20px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,244,210,0.48)"
                        } else {
                            "0 6px 14px rgba(0,0,0,0.42), inset 0 1px 0 rgba(255,240,200,0.32), inset 0 -2px 0 rgba(0,0,0,0.35)"
                        };
                        let timing = if mouse_x.get().is_none() {
                            "width 0.24s cubic-bezier(0.22, 1, 0.36, 1), height 0.24s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.18s ease, border-color 0.18s ease"
                        } else {
                            "width 0.08s ease-out, height 0.08s ease-out, box-shadow 0.18s ease, border-color 0.18s ease"
                        };
                        format!(
                            "width: {s:.1}px; height: {s:.1}px; background: {}; color: {}; box-shadow: {shadow}; transition: {timing};",
                            entry.bg, entry.color
                        )
                    }
                    class=move || {
                        if active_page.get() == id {
                            "relative flex items-center justify-center rounded-[14px] border border-[#FAF1DC]"
                        } else {
                            "relative flex items-center justify-center rounded-[14px] border border-[#C9A24A]/55"
                        }
                    }
                >
                    <span aria-hidden="true" class="pointer-events-none absolute inset-[3px] rounded-[10px] border border-[#F5E3B3]/20" />
                    {move || {
                        let ico = (size_memo.get() * 0.43).round();
                        render_dock_icon(id, format!("width: {ico}px; height: {ico}px;"))
                    }}
                </span>

                <span
                    aria-hidden="true"
                    class=move || {
                        if active_page.get() == id {
                            "mt-1.5 h-1.5 w-1.5 rotate-45 scale-100 bg-[#F4D160] opacity-100 shadow-[0_0_6px_rgba(244,209,96,0.75)] transition-all duration-200"
                        } else {
                            "mt-1.5 h-1.5 w-1.5 rotate-45 scale-50 bg-transparent opacity-0 transition-all duration-200"
                        }
                    }
                />
            </a>
        }
    };

    let reg_size_memo = Memo::new(move |_| {
        let mx = mouse_x.get();
        let cx = register_ref.get().map(|el| {
            let rect = el.get_bounding_client_rect();
            rect.left() + rect.width() / 2.0
        });
        compute_size(mx, cx)
    });

    view! {
        <div class="pointer-events-none fixed inset-x-0 bottom-4 z-40 hidden justify-center md:flex print:hidden">
            <div class="pointer-events-auto relative flex items-center">
                <span
                    aria-hidden="true"
                    class="-mr-1.5 z-10 h-3 w-3 rotate-45 border border-[#7E5D28] bg-[#E8C56E] shadow-sm"
                />

                <nav
                    aria-label="Desktop dock navigation"
                    on:mousemove=move |e| mouse_x.set(Some(e.client_x() as f64))
                    on:mouseleave=move |_| {
                        mouse_x.set(None);
                        hovered_id.set(None);
                    }
                    style="background: linear-gradient(180deg, #64151D 0%, #440B11 60%, #2C060B 100%); box-shadow: 0 18px 42px rgba(6,3,5,0.58), 0 3px 0 #240508, inset 0 1px 0 rgba(244,210,118,0.45), inset 0 0 0 3px #3A080D, inset 0 0 0 4px rgba(201,162,74,0.34);"
                    class="relative flex items-end gap-2.5 rounded-[24px] border-[1.5px] border-[#C9A24A] px-4 pt-3 pb-1.5"
                >
                    <span aria-hidden="true" class="pointer-events-none absolute inset-x-6 bottom-[5px] h-px bg-[#C9A24A]/35" />

                    <a
                        href="#home"
                        aria-label="Midas Touch '27 Home"
                        on:mouseenter=move |_| hovered_id.set(Some("crest"))
                        on:mouseleave=move |_| hovered_id.set(None)
                        class="group relative mb-2.5 flex flex-col items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-[#E8C56E]"
                    >
                        <span
                            aria-hidden="true"
                            class=move || {
                                if hovered_id.get() == Some("crest") {
                                    "pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 -translate-y-0.5 whitespace-nowrap rounded-[7px] border border-[#C9A24A] bg-[#1E110B] px-3 py-1 font-royal-serif text-[13.5px] font-bold tracking-wide text-[#F5E3B3] opacity-100 shadow-[0_8px_18px_rgba(0,0,0,0.45)] transition-all duration-150"
                                } else {
                                    "pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-[7px] border border-[#C9A24A] bg-[#1E110B] px-3 py-1 font-royal-serif text-[13.5px] font-bold tracking-wide text-[#F5E3B3] opacity-0 shadow-[0_8px_18px_rgba(0,0,0,0.45)] transition-all duration-150"
                                }
                            }
                        >
                            "Midas Touch '27"
                            <span class="absolute -bottom-[5px] left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-r border-b border-[#C9A24A] bg-[#1E110B]" />
                        </span>
                        <span class="flex h-11 w-11 items-center justify-center rounded-full border border-[#E8C56E]/75 bg-[#2A060A] p-0.5 shadow-[0_4px_12px_rgba(0,0,0,0.45)] transition-transform duration-200 group-hover:scale-105">
                            <img
                                src="assets/midas-touch-logo.webp"
                                alt=""
                                width="40"
                                height="40"
                                decoding="async"
                                class="h-10 w-10 rounded-full object-contain"
                            />
                        </span>
                    </a>

                    <DockDivider />

                    {DOCK_ITEMS
                        .iter()
                        .copied()
                        .zip(item_refs.into_iter())
                        .map(|(entry, nref)| render_link(entry, nref))
                        .collect_view()}

                    <DockDivider />

                    <button
                        node_ref=register_ref
                        type="button"
                        aria-label="Register"
                        aria-current=move || (active_page.get() == "register").then_some("page")
                        on:click=move |_| on_register_click.run(())
                        on:mouseenter=move |_| hovered_id.set(Some("register"))
                        on:focus=move |_| hovered_id.set(Some("register"))
                        on:blur=move |_| hovered_id.set(None)
                        class="group relative flex flex-col items-center justify-end rounded-[14px] outline-none focus-visible:ring-2 focus-visible:ring-[#E8C56E] cursor-pointer"
                    >
                        <span
                            aria-hidden="true"
                            class=move || {
                                if hovered_id.get() == Some("register") {
                                    "pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 -translate-y-0.5 whitespace-nowrap rounded-[7px] border border-[#C9A24A] bg-[#1E110B] px-3 py-1 font-royal-serif text-[13.5px] font-bold tracking-wide text-[#F5E3B3] opacity-100 shadow-[0_8px_18px_rgba(0,0,0,0.45)] transition-all duration-150"
                                } else {
                                    "pointer-events-none absolute -top-11 left-1/2 -translate-x-1/2 translate-y-1 whitespace-nowrap rounded-[7px] border border-[#C9A24A] bg-[#1E110B] px-3 py-1 font-royal-serif text-[13.5px] font-bold tracking-wide text-[#F5E3B3] opacity-0 shadow-[0_8px_18px_rgba(0,0,0,0.45)] transition-all duration-150 group-focus-visible:opacity-100"
                                }
                            }
                        >
                            "Register"
                            <span class="absolute -bottom-[5px] left-1/2 h-2 w-2 -translate-x-1/2 rotate-45 border-r border-b border-[#C9A24A] bg-[#1E110B]" />
                        </span>

                        <span
                            style=move || {
                                let s = reg_size_memo.get();
                                let active = active_page.get() == "register";
                                let shadow = if active {
                                    "0 0 0 2px #F4D160, 0 8px 20px rgba(0,0,0,0.48), inset 0 1px 0 rgba(255,244,210,0.48)"
                                } else {
                                    "0 6px 16px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,250,230,0.7), inset 0 -2px 0 rgba(102,68,12,0.45)"
                                };
                                let timing = if mouse_x.get().is_none() {
                                    "width 0.24s cubic-bezier(0.22, 1, 0.36, 1), height 0.24s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.18s ease, border-color 0.18s ease"
                                } else {
                                    "width 0.08s ease-out, height 0.08s ease-out, box-shadow 0.18s ease, border-color 0.18s ease"
                                };
                                format!(
                                    "width: {s:.1}px; height: {s:.1}px; background: linear-gradient(160deg, #F6DA86 0%, #D4A43C 55%, #A97A1D 100%); color: #211307; box-shadow: {shadow}; transition: {timing};"
                                )
                            }
                            class=move || {
                                if active_page.get() == "register" {
                                    "relative flex items-center justify-center rounded-[14px] border border-[#FAF1DC]"
                                } else {
                                    "relative flex items-center justify-center rounded-[14px] border border-[#FBE7AA]"
                                }
                            }
                        >
                            <span aria-hidden="true" class="pointer-events-none absolute inset-[3px] rounded-[10px] border border-[#F5E3B3]/20" />
                            {move || {
                                let ico = (reg_size_memo.get() * 0.43).round();
                                render_dock_icon("register", format!("width: {ico}px; height: {ico}px;"))
                            }}
                        </span>

                        <span
                            aria-hidden="true"
                            class=move || {
                                if active_page.get() == "register" {
                                    "mt-1.5 h-1.5 w-1.5 rotate-45 scale-100 bg-[#F4D160] opacity-100 shadow-[0_0_6px_rgba(244,209,96,0.75)] transition-all duration-200"
                                } else {
                                    "mt-1.5 h-1.5 w-1.5 rotate-45 scale-50 bg-transparent opacity-0 transition-all duration-200"
                                }
                            }
                        />
                    </button>
                </nav>

                <span
                    aria-hidden="true"
                    class="-ml-1.5 z-10 h-3 w-3 rotate-45 border border-[#7E5D28] bg-[#E8C56E] shadow-sm"
                />
            </div>
        </div>
    }
}
