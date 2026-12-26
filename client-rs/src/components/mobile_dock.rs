use crate::icons::{
    IconCalendar, IconCamera, IconHome, IconPhone, IconTrophy, IconUserCheck,
};
use leptos::prelude::*;

const MOBILE_ITEMS: &[(&str, &str, &str)] = &[
    ("home", "#home", "Home"),
    ("events", "#events", "Events"),
    ("about", "#about", "About"),
    ("gallery", "#gallery", "Gallery"),
    ("contact", "#contact", "Contact"),
];

fn render_mobile_icon(id: &'static str, active: bool) -> impl IntoView {
    let cls = if active {
        "h-[18px] w-[18px] shrink-0 [stroke-width:2.15]"
    } else {
        "h-[18px] w-[18px] shrink-0 [stroke-width:1.75]"
    };
    match id {
        "home" => view! { <IconHome class=cls /> }.into_any(),
        "events" => view! { <IconTrophy class=cls /> }.into_any(),
        "about" => view! { <IconCalendar class=cls /> }.into_any(),
        "gallery" => view! { <IconCamera class=cls /> }.into_any(),
        _ => view! { <IconPhone class=cls /> }.into_any(),
    }
}

#[component]
pub fn MobileDock(
    active_page: Signal<String>,
    on_register_click: Callback<()>,
) -> impl IntoView {
    view! {
        <div class="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-2.5 pb-[max(0.875rem,env(safe-area-inset-bottom))] md:hidden print:hidden">
            <nav
                aria-label="Mobile dock navigation"
                style="background: linear-gradient(180deg, #FFFDF7 0%, #F6EDE0 100%); box-shadow: 0 12px 30px rgba(8,4,6,0.38), 0 2px 0 #A27E35, inset 0 1px 0 #FFFFFF, inset 0 0 0 3px #FAF2E4, inset 0 0 0 4px rgba(201,162,74,0.3);"
                class="pointer-events-auto relative flex h-[64px] w-full max-w-[400px] items-center justify-between gap-0.5 rounded-full border-[1.5px] border-[#C9A24A] px-2.5"
            >
                <span
                    aria-hidden="true"
                    class="pointer-events-none absolute left-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rotate-45 bg-[#C9A24A]"
                />
                <span
                    aria-hidden="true"
                    class="pointer-events-none absolute right-1.5 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rotate-45 bg-[#C9A24A]"
                />

                {MOBILE_ITEMS
                    .iter()
                    .copied()
                    .map(|(id, href, label)| {
                        view! {
                            <a
                                href=href
                                aria-label=label
                                aria-current=move || (active_page.get() == id).then_some("page")
                                style=move || {
                                    if active_page.get() == id {
                                        "background: linear-gradient(165deg, #8F1F29 0%, #581017 100%); box-shadow: 0 4px 10px rgba(88,16,23,0.34), inset 0 1px 0 rgba(255,242,208,0.35);"
                                    } else {
                                        ""
                                    }
                                }
                                class=move || {
                                    if active_page.get() == id {
                                        "ui-transition relative flex h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full border border-[#C9A24A] text-[#FAF1DC] outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24A]"
                                    } else {
                                        "ui-transition relative flex h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full border border-transparent text-[#463022] outline-none active:scale-95 hover:bg-[#EFE4CF] hover:text-[#7A1620] focus-visible:ring-2 focus-visible:ring-[#C9A24A]"
                                    }
                                }
                            >
                                {move || render_mobile_icon(id, active_page.get() == id)}
                                <span class=move || {
                                    if active_page.get() == id {
                                        "font-engraved whitespace-nowrap text-[8.5px] leading-none font-bold text-[#F5E3B3]"
                                    } else {
                                        "font-engraved whitespace-nowrap text-[8.5px] leading-none font-semibold text-[#5C4434]"
                                    }
                                }>
                                    {label}
                                </span>
                            </a>
                        }
                    })
                    .collect_view()}

                <button
                    type="button"
                    on:click=move |_| on_register_click.run(())
                    aria-label="Register"
                    aria-current=move || (active_page.get() == "register").then_some("page")
                    style=move || {
                        if active_page.get() == "register" {
                            "background: linear-gradient(165deg, #8F1F29 0%, #581017 100%); box-shadow: 0 4px 10px rgba(88,16,23,0.34), inset 0 1px 0 rgba(255,242,208,0.35);"
                        } else {
                            "background: linear-gradient(165deg, #F6E2A6 0%, #DFBE67 100%); box-shadow: inset 0 1px 0 rgba(255,250,234,0.75), 0 1px 2px rgba(74,48,18,0.18);"
                        }
                    }
                    class=move || {
                        if active_page.get() == "register" {
                            "no-depth ui-transition relative flex h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full border border-[#C9A24A] text-[#FAF1DC] outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24A] cursor-pointer"
                        } else {
                            "no-depth ui-transition relative flex h-[48px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full border border-[#C9A24A] text-[#3B210B] outline-none active:scale-95 focus-visible:ring-2 focus-visible:ring-[#C9A24A] cursor-pointer"
                        }
                    }
                >
                    {move || {
                        let cls = if active_page.get() == "register" {
                            "h-[18px] w-[18px] shrink-0 [stroke-width:2.15]"
                        } else {
                            "h-[18px] w-[18px] shrink-0 [stroke-width:1.95]"
                        };
                        view! { <IconUserCheck class=cls /> }
                    }}
                    <span class=move || {
                        if active_page.get() == "register" {
                            "font-engraved whitespace-nowrap text-[8.5px] leading-none font-bold text-[#F5E3B3]"
                        } else {
                            "font-engraved whitespace-nowrap text-[8.5px] leading-none font-bold text-[#3B210B]"
                        }
                    }>
                        "Register"
                    </span>
                </button>
            </nav>
        </div>
    }
}
