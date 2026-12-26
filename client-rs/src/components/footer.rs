use leptos::prelude::*;

#[component]
pub fn Footer(#[prop(default = "#E8DAC0")] top_color: &'static str) -> impl IntoView {
    view! {
        <footer class="relative bg-[#101422] text-[#CBD2E4]">
            <div
                aria-hidden="true"
                class="h-5 w-full"
                style=format!("background-color: {top_color}; background-image: repeating-linear-gradient(90deg, #101422 0 42px, transparent 42px 84px);")
            />

            <div class="site-container py-10 pb-28 sm:py-12 sm:pb-28 md:pb-32">
                <div class="grid grid-cols-1 gap-8 md:grid-cols-12 md:gap-10">
                    <div class="flex items-start gap-3.5 md:col-span-5">
                        <div class="flex shrink-0 items-center gap-2">
                            <div class="rounded-full border border-[#C9A24A]/70 bg-[#FAF7F0] p-1">
                                <img
                                    src="assets/kasc-crest.webp"
                                    alt="Kongunadu Arts and Science College crest"
                                    width="52"
                                    height="52"
                                    loading="lazy"
                                    decoding="async"
                                    class="h-12 w-12 object-contain mix-blend-multiply"
                                />
                            </div>
                            <img
                                src="assets/midas-touch-logo.webp"
                                alt="Midas Touch logo"
                                width="56"
                                height="56"
                                loading="lazy"
                                decoding="async"
                                class="h-13 w-13 shrink-0 rounded-full object-contain"
                            />
                        </div>
                        <div>
                            <p class="font-royal-serif text-[19px] font-bold leading-snug text-[#F5EEDB]">
                                "Kongunadu Arts and Science College"
                            </p>
                            <p class="mt-1 text-[14px] text-[#A9B0C3]">
                                "(Autonomous), Coimbatore"
                            </p>
                            <p class="mt-2 text-[14px] text-[#E4C26B]">
                                "Midas Touch '27"
                            </p>
                        </div>
                    </div>

                    <nav aria-label="Footer navigation" class="md:col-span-3">
                        <p class="font-royal-serif text-[17px] font-bold text-[#F5EEDB]">
                            "Quick links"
                        </p>
                        <ul class="mt-3 grid grid-cols-2 gap-x-6 gap-y-2 text-[14px]">
                            <li><a href="#home" class="ui-transition hover:text-[#E4C26B]">"Home"</a></li>
                            <li><a href="#register" class="ui-transition hover:text-[#E4C26B]">"Register"</a></li>
                            <li><a href="#events" class="ui-transition hover:text-[#E4C26B]">"Events"</a></li>
                            <li><a href="#contact" class="ui-transition hover:text-[#E4C26B]">"Contact"</a></li>
                            <li><a href="#about" class="ui-transition hover:text-[#E4C26B]">"About"</a></li>
                            <li><a href="#gallery" class="ui-transition hover:text-[#E4C26B]">"Gallery"</a></li>
                        </ul>
                    </nav>

                    <div class="md:col-span-4">
                        <p class="font-royal-serif text-[17px] font-bold text-[#F5EEDB]">
                            "Address"
                        </p>
                        <address class="mt-3 space-y-1.5 text-[14px] not-italic text-[#CBD2E4]">
                            <p>"G.N. Mills Post, Coimbatore – 641 029"</p>
                            <p>"Tamil Nadu, India"</p>
                            <p>
                                <a
                                    href="mailto:info@kongunaducollege.ac.in"
                                    class="ui-transition text-[#E4C26B] hover:underline"
                                >
                                    "info@kongunaducollege.ac.in"
                                </a>
                            </p>
                        </address>
                    </div>
                </div>

                <div class="mt-8 border-t border-[#232B45] pt-5 text-center text-[12.5px] text-[#8E96AD] sm:mt-10 sm:pt-6 sm:text-[13px]">
                    "© 2027 Kongunadu Arts and Science College (Autonomous). All rights reserved."
                </div>
            </div>
        </footer>
    }
}
