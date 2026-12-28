use crate::icons::{IconMenu, IconX};
use leptos::prelude::*;

#[component]
pub fn Navbar(
    mobile_menu_open: Signal<bool>,
    on_toggle_mobile_menu: Callback<()>,
) -> impl IntoView {
    view! {
        <nav
            aria-label="Primary"
            class="mt-anim-fade-down sticky top-0 z-40 border-b border-[#C9A24A]/65 bg-[#581219] shadow-sm"
        >
            <div class="site-container flex h-[63px] items-center justify-between md:justify-center md:gap-4">
                <span aria-hidden="true" class="hidden items-center gap-2.5 md:flex">
                    <span class="h-px w-16 bg-[#C9A24A]/55 lg:w-28" />
                    <span class="h-1.5 w-1.5 rotate-45 bg-[#E8C56E]" />
                </span>

                <a
                    href="/"
                    class="ui-transition mt-btn-hover flex flex-1 items-center whitespace-nowrap font-royal-serif text-[18px] font-bold tracking-wide text-[#E8C56E] hover:text-[#F6DF9C] sm:text-[21px] md:flex-none md:gap-2.5"
                >
                    <span class="flex w-10 shrink-0 items-center justify-start md:w-auto">
                        <img
                            src="assets/midas-touch-logo.webp"
                            alt="Midas Touch logo"
                            width="40"
                            height="40"
                            decoding="async"
                            class="h-8.5 w-8.5 shrink-0 rounded-full object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] sm:h-10 sm:w-10"
                        />
                    </span>
                    <span class="flex-1 text-center md:flex-none md:text-left">"Midas Touch"</span>
                </a>

                <span aria-hidden="true" class="hidden items-center gap-2.5 md:flex">
                    <span class="h-1.5 w-1.5 rotate-45 bg-[#E8C56E]" />
                    <span class="h-px w-16 bg-[#C9A24A]/55 lg:w-28" />
                </span>

                <button
                    type="button"
                    on:click=move |_| on_toggle_mobile_menu.run(())
                    aria-expanded=move || if mobile_menu_open.get() { "true" } else { "false" }
                    aria-controls="mobile-side-navigation"
                    aria-label=move || {
                        if mobile_menu_open.get() {
                            "Close navigation menu"
                        } else {
                            "Open navigation menu"
                        }
                    }
                    class="ui-transition inline-flex h-10 w-10 items-center justify-center rounded-[5px] border border-[#C9A24A]/50 bg-[#460D13] text-[#F5EEDB] hover:border-[#E8C56E] md:hidden cursor-pointer"
                >
                    <Show
                        when=move || mobile_menu_open.get()
                        fallback=|| view! { <IconMenu class="h-5 w-5" /> }
                    >
                        <IconX class="h-5 w-5" />
                    </Show>
                </button>
            </div>
        </nav>
    }
}
