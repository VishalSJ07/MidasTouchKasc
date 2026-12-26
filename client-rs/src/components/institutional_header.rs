use leptos::prelude::*;

#[component]
pub fn InstitutionalHeader() -> impl IntoView {
    view! {
        <header class="mt-anim-fade-down border-b border-[#D8C6A0] bg-[#F6EEDB] text-[#1E2554]">
            <div class="site-container flex items-center justify-between gap-2 py-2.5 sm:gap-6 sm:py-4 lg:gap-8 lg:py-5">
                <img
                    src="assets/kasc-crest.webp"
                    alt="Kongunadu Arts and Science College crest"
                    width="112"
                    height="112"
                    decoding="async"
                    fetchpriority="high"
                    class="h-11 w-11 shrink-0 object-contain mix-blend-multiply transition-transform duration-200 hover:scale-105 min-[420px]:h-14 min-[420px]:w-14 sm:h-24 sm:w-24 lg:h-28 lg:w-28"
                />

                <div class="min-w-0 flex-1 text-center leading-tight sm:leading-snug">
                    <p class="font-royal-serif text-[14.5px] font-bold tracking-tight text-[#1E2554] min-[420px]:text-[16.5px] sm:text-[26px] md:text-[29px] lg:text-[32px] xl:text-[36px]">
                        "Kongunadu Arts and Science College "
                        <span class="font-semibold text-[#2E3192]">"(Autonomous)"</span>
                    </p>
                    <p class="mt-0.5 text-[10.5px] font-semibold text-[#2E3192] min-[420px]:text-[11.5px] sm:mt-1 sm:text-[15px] lg:text-[17px]">
                        "NAAC A"
                        <sup>"+"</sup>
                        " Grade (4"
                        <sup>"th"</sup>
                        " Cycle) · College of Excellence (UGC)"
                    </p>
                    <p class="mt-0.5 text-[10px] text-[#4C4A5E] min-[420px]:text-[11px] sm:text-[14px] lg:text-[15px]">
                        "Coimbatore – 641 029, Tamil Nadu, India"
                    </p>
                </div>

                <img
                    src="assets/kasc-53-emblem.webp"
                    alt="53 years of educational excellence emblem"
                    width="112"
                    height="112"
                    decoding="async"
                    fetchpriority="high"
                    class="h-11 w-11 shrink-0 object-contain transition-transform duration-200 hover:scale-105 min-[420px]:h-14 min-[420px]:w-14 sm:h-24 sm:w-24 lg:h-28 lg:w-28"
                />
            </div>
        </header>
    }
}
