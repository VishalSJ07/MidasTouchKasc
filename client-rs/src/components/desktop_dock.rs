use crate::icons::{
    IconCalendar, IconCamera, IconHome, IconPhone, IconTrophy, IconUserCheck,
};
use leptos::prelude::*;

const DOCK_ITEMS: &[(&str, &str, &str)] = &[
    ("home", "#home", "Home"),
    ("events", "#events", "Events"),
    ("about", "#about", "About"),
    ("gallery", "#gallery", "Gallery"),
    ("contact", "#contact", "Contact"),
];

const ACTIVE_STYLE: &str = "background: linear-gradient(165deg, #8F1F29 0%, #581017 100%); box-shadow: 0 4px 10px rgba(88,16,23,0.34), inset 0 1px 0 rgba(255,242,208,0.35);";
const REGISTER_IDLE_STYLE: &str = "background: linear-gradient(165deg, #F6E2A6 0%, #DFBE67 100%); box-shadow: inset 0 1px 0 rgba(255,250,234,0.75), 0 1px 2px rgba(74,48,18,0.18);";

fn render_dock_icon(id: &'static str, active: bool) -> impl IntoView {
    let cls = if active {
        "h-[17px] w-[17px] shrink-0 [stroke-width:2.15]"
    } else {
        "h-[17px] w-[17px] shrink-0 [stroke-width:1.8]"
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
pub fn DesktopDock(
    active_page: Signal<String>,
    on_register_click: Callback<()>,
) -> impl IntoView {
    view! {
        <div class="pointer-events-none fixed inset-x-0 bottom-5 z-40 hidden justify-center px-4 md:flex print:hidden">
            <nav
                aria-label="Desktop dock navigation"
                style="background: linear-gradient(180deg, #FFFDF7 0%, #F6EDE0 100%); box-shadow: 0 12px 32px rgba(8,4,6,0.34), 0 2px 0 #A27E35, inset 0 1px 0 #FFFFFF, inset 0 0 0 3px #FAF2E4, inset 0 0 0 4px rgba(201,162,74,0.28);"
                class="pointer-events-auto relative flex h-[60px] items-center gap-1.5 rounded-full border-[1.5px] border-[#C9A24A] px-4"
            >
                <span
                    aria-hidden="true"
                    class="pointer-events-none absolute left-2 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rotate-45 bg-[#C9A24A]"
                />
                <span
                    aria-hidden="true"
                    class="pointer-events-none absolute right-2 top-1/2 h-1.5 w-1.5 -translate-y-1/2 rotate-45 bg-[#C9A24A]"
                />

                {DOCK_ITEMS
                    .iter()
                    .copied()
                    .map(|(id, href, label)| {
                        view! {
                            <a
                                href=href
                                aria-current=move || (active_page.get() == id).then_some("page")
                                style=move || {
                                    if active_page.get() == id { ACTIVE_STYLE } else { "" }
                                }
                                class=move || {
                                    if active_page.get() == id {
                                        "ui-transition relative inline-flex h-[42px] items-center gap-2 rounded-full border border-[#C9A24A] px-4 text-[13.5px] font-semibold text-[#FAF1DC] outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24A]"
                                    } else {
                                        "ui-transition relative inline-flex h-[42px] items-center gap-2 rounded-full border border-transparent px-4 text-[13.5px] font-medium text-[#463022] outline-none hover:-translate-y-0.5 hover:bg-[#EFE4CF] hover:text-[#7A1620] focus-visible:ring-2 focus-visible:ring-[#C9A24A]"
                                    }
                                }
                            >
                                {move || render_dock_icon(id, active_page.get() == id)}
                                <span class="whitespace-nowrap">{label}</span>
                            </a>
                        }
                    })
                    .collect_view()}

                <span aria-hidden="true" class="mx-1 h-6 w-px bg-[#C9A24A]/45" />

                <button
                    type="button"
                    on:click=move |_| on_register_click.run(())
                    aria-current=move || (active_page.get() == "register").then_some("page")
                    style=move || {
                        if active_page.get() == "register" { ACTIVE_STYLE } else { REGISTER_IDLE_STYLE }
                    }
                    class=move || {
                        if active_page.get() == "register" {
                            "no-depth ui-transition relative inline-flex h-[42px] items-center gap-2 rounded-full border border-[#C9A24A] px-4.5 text-[13.5px] font-semibold text-[#FAF1DC] outline-none focus-visible:ring-2 focus-visible:ring-[#C9A24A] cursor-pointer"
                        } else {
                            "no-depth ui-transition relative inline-flex h-[42px] items-center gap-2 rounded-full border border-[#C9A24A] px-4.5 text-[13.5px] font-semibold text-[#3B210B] outline-none hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-[#C9A24A] cursor-pointer"
                        }
                    }
                >
                    {move || {
                        let cls = if active_page.get() == "register" {
                            "h-[17px] w-[17px] shrink-0 [stroke-width:2.15]"
                        } else {
                            "h-[17px] w-[17px] shrink-0 [stroke-width:2]"
                        };
                        view! { <IconUserCheck class=cls /> }
                    }}
                    <span class="whitespace-nowrap">"Register"</span>
                </button>
            </nav>
        </div>
    }
}
