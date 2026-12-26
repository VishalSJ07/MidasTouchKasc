use crate::icons::{IconCalendar, IconMapPin};
use leptos::prelude::*;

#[component]
fn ConclaveCrestShowcase() -> impl IntoView {
    let flip_count = RwSignal::new(0u32);
    let is_flipping = RwSignal::new(false);

    let trigger_flip = move || {
        let is_mobile = web_sys::window()
            .and_then(|w| w.match_media("(max-width: 767px)").ok().flatten())
            .map(|mq| mq.matches())
            .unwrap_or(false);
        if !is_mobile || is_flipping.get_untracked() {
            return;
        }
        flip_count.update(|c| *c = c.wrapping_add(1));
        is_flipping.set(true);
    };

    view! {
        <div class="mt-anim-crest-in relative flex aspect-square w-full max-w-[235px] items-center justify-center select-none sm:max-w-[330px] lg:max-w-[430px]">
            <svg
                viewBox="0 0 460 460"
                aria-hidden="true"
                class="mt-anim-starlight pointer-events-none absolute -inset-6 h-[calc(100%+48px)] w-[calc(100%+48px)]"
            >
                <g fill="#F5E6B8">
                    <circle cx="48" cy="64" r="1.7" />
                    <circle cx="96" cy="28" r="1.2" />
                    <circle cx="394" cy="46" r="1.8" />
                    <circle cx="430" cy="112" r="1.3" />
                    <circle cx="422" cy="348" r="1.6" />
                    <circle cx="366" cy="424" r="1.2" />
                    <circle cx="52" cy="378" r="1.5" />
                    <circle cx="26" cy="214" r="1.1" />
                </g>
            </svg>

            <div
                aria-hidden="true"
                class="mt-anim-halo pointer-events-none absolute inset-[-10%] rounded-full"
                style="background: radial-gradient(circle, rgba(244,210,118,0.42) 0%, rgba(201,162,74,0.22) 38%, rgba(14,22,48,0) 70%);"
            />

            <svg
                viewBox="0 0 460 460"
                aria-hidden="true"
                class="mt-anim-spin-slow pointer-events-none absolute inset-0 h-full w-full opacity-55"
            >
                <circle
                    cx="230"
                    cy="230"
                    r="222"
                    fill="none"
                    stroke="#C9A24A"
                    stroke-width="1"
                    stroke-dasharray="3 8"
                />
                <circle
                    cx="230"
                    cy="230"
                    r="212"
                    fill="none"
                    stroke="#E4C26B"
                    stroke-width="0.9"
                    opacity="0.65"
                />
                <g fill="#E4C26B">
                    <polygon points="230,3 234,8 230,13 226,8" />
                    <polygon points="230,447 234,452 230,457 226,452" />
                    <polygon points="3,230 8,226 13,230 8,234" />
                    <polygon points="447,230 452,226 457,230 452,234" />
                </g>
            </svg>

            <button
                type="button"
                on:click=move |_| trigger_flip()
                aria-label="Flip Midas Touch medallion crest"
                class="no-depth mt-coin-scene relative z-10 h-[86%] w-[86%] rounded-full border-0 bg-transparent p-0 outline-none focus-visible:ring-2 focus-visible:ring-[#E8C56E] cursor-pointer md:cursor-default md:pointer-events-none"
                style="-webkit-tap-highlight-color: transparent; touch-action: manipulation;"
            >
                {move || {
                    let _ = flip_count.get();
                    let cls = if is_flipping.get() { "mt-coin-body is-flipping" } else { "mt-coin-body" };
                    view! {
                        <div
                            class=cls
                            on:animationend=move |_| is_flipping.set(false)
                        >
                            <span aria-hidden="true" class="mt-coin-edge mt-coin-edge-1" />
                            <span aria-hidden="true" class="mt-coin-edge mt-coin-edge-2" />
                            <span aria-hidden="true" class="mt-coin-edge mt-coin-edge-3" />

                            <img
                                src="assets/midas-touch-logo.webp"
                                alt="Midas Touch official crest — PG Department of English, Kongunadu Arts and Science College, Coimbatore"
                                width="640"
                                height="640"
                                decoding="async"
                                fetchpriority="high"
                                draggable="false"
                                class="mt-coin-face mt-coin-front h-full w-full rounded-full object-contain drop-shadow-[0_18px_36px_rgba(4,7,18,0.72)]"
                            />

                            <img
                                src="assets/midas-touch-logo.webp"
                                alt=""
                                aria-hidden="true"
                                width="640"
                                height="640"
                                decoding="async"
                                draggable="false"
                                class="mt-coin-face mt-coin-back h-full w-full rounded-full object-contain drop-shadow-[0_18px_36px_rgba(4,7,18,0.72)]"
                            />
                        </div>
                    }
                }}
            </button>
        </div>
    }
}

#[component]
pub fn Hero(on_register_click: Callback<()>) -> impl IntoView {
    view! {
        <section
            id="home"
            class="bg-royal-night relative overflow-hidden border-b-2 border-[#C9A24A]/65 py-8 sm:py-12 lg:py-14"
        >
            <div class="site-container grid grid-cols-1 items-center gap-6 sm:gap-8 lg:grid-cols-12 lg:gap-10">
                <div class="order-2 text-center lg:order-1 lg:col-span-6 lg:text-left">
                    <div
                        class="mt-anim-fade-up mx-auto mb-4 inline-block border-b border-[#C9A24A]/60 pb-2 lg:mx-0 lg:mb-5 lg:border-b-0 lg:border-l-2 lg:border-[#C9A24A]/70 lg:pb-0 lg:pl-3.5"
                        style="animation-delay: 40ms;"
                    >
                        <p class="font-engraved text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#E4C26B] sm:text-[12px]">
                            "PG Department of English"
                        </p>
                        <p class="font-royal-serif text-[15px] font-semibold text-[#F5EEDB]/90 sm:text-[16px]">
                            "Official Conclave Crest"
                        </p>
                    </div>

                    <h1 class="font-blackletter text-[46px] leading-[1.02] tracking-normal text-[#F4E3B4] sm:text-[66px] lg:text-[78px]">
                        <span class="mt-anim-fade-up inline lg:block" style="animation-delay: 80ms;">
                            "Midas "
                        </span>
                        <span
                            class="mt-anim-fade-up inline text-[#E4C26B] lg:block"
                            style="animation-delay: 160ms;"
                        >
                            "Touch"
                        </span>
                    </h1>

                    <p
                        class="mt-anim-fade-up font-royal-serif mx-auto mt-3.5 max-w-[500px] text-[17.5px] leading-[1.45] text-[#F5EEDB] sm:mt-5 sm:text-[21px] lg:mx-0"
                        style="animation-delay: 320ms;"
                    >
                        "A national level inter-collegiate conclave. Compete for the Rolling Championship Trophy."
                    </p>

                    <div
                        class="mt-anim-fade-up mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[14px] font-medium text-[#CBD2E4] sm:text-[15px] lg:justify-start lg:gap-x-6"
                        style="animation-delay: 400ms;"
                    >
                        <span class="inline-flex items-center gap-1.5 sm:gap-2">
                            <IconCalendar class="h-4 w-4 text-[#E4C26B]" />
                            <span>"March 2027"</span>
                        </span>
                        <span class="inline-flex items-center gap-1.5 sm:gap-2">
                            <IconMapPin class="h-4 w-4 text-[#E4C26B]" />
                            <span>"KASC Campus, Coimbatore"</span>
                        </span>
                    </div>

                    <div
                        class="mt-anim-fade-up mx-auto mt-6 grid max-w-sm grid-cols-2 items-center gap-3 sm:flex sm:max-w-none sm:flex-wrap sm:justify-center sm:gap-3.5 lg:mx-0 lg:mt-7 lg:justify-start"
                        style="animation-delay: 480ms;"
                    >
                        <button
                            type="button"
                            on:click=move |_| on_register_click.run(())
                            class="ui-transition mt-btn-hover inline-flex h-12 items-center justify-center rounded-[5px] border border-[#C9A24A] bg-[#7D1822] px-4 text-[14.5px] font-semibold text-[#FAF1DC] shadow-sm hover:bg-[#961D29] sm:h-11 sm:px-6 sm:text-[15px] cursor-pointer"
                        >
                            "Register now"
                        </button>

                        <a
                            href="#events"
                            class="btn-depth ui-transition mt-btn-hover inline-flex h-12 items-center justify-center rounded-[5px] border border-[#C9A24A] bg-[#F4EBDA] px-4 text-[14.5px] font-semibold text-[#4E1017] hover:bg-[#FFF9ED] sm:h-11 sm:px-6 sm:text-[15px]"
                        >
                            "View events"
                        </a>
                    </div>
                </div>

                <div class="order-1 flex justify-center lg:order-2 lg:col-span-6 lg:justify-end">
                    <ConclaveCrestShowcase />
                </div>
            </div>
        </section>
    }
}
