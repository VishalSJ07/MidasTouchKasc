use crate::icons::{
    IconBuilding2, IconCalendar, IconCamera, IconChevronLeft, IconChevronRight, IconSparkles,
    IconTrophy, IconUsers, IconX,
};
use leptos::prelude::*;
use wasm_bindgen::closure::Closure;
use wasm_bindgen::JsCast;
use web_sys::KeyboardEvent;

#[derive(Clone, Copy)]
struct GalleryItem {
    id: &'static str,
    number: &'static str,
    title: &'static str,
    caption: &'static str,
    category: &'static str,
    tags: &'static [&'static str],
    icon_kind: &'static str,
    image_url: &'static str,
}

const GALLERY_ITEMS: &[GalleryItem] = &[
    GalleryItem {
        id: "gallery-1",
        number: "01",
        title: "Grand Inauguration",
        caption: "Opening ceremony and lamp lighting welcoming inter-collegiate delegations to Midas Touch inside the Main Auditorium.",
        category: "Ceremony",
        tags: &["Ceremony", "Day 1", "Main Auditorium"],
        icon_kind: "sparkles",
        image_url: "",
    },
    GalleryItem {
        id: "gallery-2",
        number: "02",
        title: "Technical & Hackathon Arena",
        caption: "Teams collaborate under the clock across coding sprints, rapid prototyping challenges, and live project showcases.",
        category: "Technical",
        tags: &["Technical", "Day 2", "Innovation Labs"],
        icon_kind: "calendar",
        image_url: "",
    },
    GalleryItem {
        id: "gallery-3",
        number: "03",
        title: "Cultural & Stage Spotlight",
        caption: "Drama, literary performance, music, and stage craft lighting up the campus throughout the festival.",
        category: "Cultural",
        tags: &["Cultural", "Stage Events", "Drama"],
        icon_kind: "camera",
        image_url: "",
    },
    GalleryItem {
        id: "gallery-4",
        number: "04",
        title: "Business & Debate Forum",
        caption: "Boardroom strategy, quiz rounds, and parliamentary debate testing rhetoric, wit, and sharp thinking.",
        category: "Conclave",
        tags: &["Conclave", "Debate", "Quiz"],
        icon_kind: "users",
        image_url: "",
    },
    GalleryItem {
        id: "gallery-5",
        number: "05",
        title: "Campus & Central Quad",
        caption: "Delegations gathering across the heritage lawns and courtyards of Kongunadu Arts and Science College, Coimbatore.",
        category: "Campus",
        tags: &["Campus", "KASC", "Coimbatore"],
        icon_kind: "building",
        image_url: "",
    },
    GalleryItem {
        id: "gallery-6",
        number: "06",
        title: "Rolling Championship Trophy",
        caption: "Valedictory gala celebrating standout performers and presenting the prestigious Rolling Championship Trophy.",
        category: "Awards",
        tags: &["Awards", "Day 3", "Valediction"],
        icon_kind: "trophy",
        image_url: "",
    },
];

fn relative_offset(index: usize, current: usize, total: usize) -> isize {
    let mut diff = index as isize - current as isize;
    let half = (total as isize) / 2;
    if diff > half {
        diff -= total as isize;
    }
    if diff < -half {
        diff += total as isize;
    }
    diff
}

fn render_watermark(kind: &'static str) -> impl IntoView {
    match kind {
        "sparkles" => view! { <IconSparkles class="h-9 w-9" /> }.into_any(),
        "calendar" => view! { <IconCalendar class="h-9 w-9" /> }.into_any(),
        "users" => view! { <IconUsers class="h-9 w-9" /> }.into_any(),
        "building" => view! { <IconBuilding2 class="h-9 w-9" /> }.into_any(),
        "trophy" => view! { <IconTrophy class="h-9 w-9" /> }.into_any(),
        _ => view! { <IconCamera class="h-9 w-9" /> }.into_any(),
    }
}

#[component]
pub fn GallerySection() -> impl IntoView {
    let current_index = RwSignal::new(0usize);
    let lightbox_index = RwSignal::new(Option::<usize>::None);
    let total = GALLERY_ITEMS.len();
    let populated: Vec<GalleryItem> = GALLERY_ITEMS
        .iter()
        .copied()
        .filter(|i| !i.image_url.is_empty())
        .collect();
    let populated_count = populated.len();
    let populated_stored = StoredValue::new(populated);

    // Keyboard navigation for carousel and lightbox
    Effect::new(move |_| {
        let handler = Closure::<dyn FnMut(KeyboardEvent)>::new(move |e: KeyboardEvent| {
            if lightbox_index.get_untracked().is_some() {
                match e.key().as_str() {
                    "Escape" => lightbox_index.set(None),
                    "ArrowRight" if populated_count > 1 => {
                        lightbox_index.update(|idx| {
                            if let Some(i) = idx {
                                *i = (*i + 1) % populated_count;
                            }
                        });
                    }
                    "ArrowLeft" if populated_count > 1 => {
                        lightbox_index.update(|idx| {
                            if let Some(i) = idx {
                                *i = (*i + populated_count - 1) % populated_count;
                            }
                        });
                    }
                    _ => {}
                }
                return;
            }
            match e.key().as_str() {
                "ArrowRight" => current_index.update(|i| *i = (*i + 1) % total),
                "ArrowLeft" => current_index.update(|i| *i = (*i + total - 1) % total),
                _ => {}
            }
        });
        if let Some(win) = web_sys::window() {
            let _ = win.add_event_listener_with_callback("keydown", handler.as_ref().unchecked_ref());
            let js_cb = handler.into_js_value();
            on_cleanup(move || {
                if let Some(w) = web_sys::window() {
                    let _ = w.remove_event_listener_with_callback("keydown", js_cb.unchecked_ref());
                }
            });
        }
    });

    view! {
        <section
            id="gallery"
            class="bg-parchment-textured flex flex-1 flex-col justify-center overflow-x-clip border-t border-[#C9B387] py-12 text-[#241914] sm:py-16 lg:py-20"
        >
            <div class="site-container w-full">
                <div class="mx-auto max-w-xl text-center">
                    <h1 class="font-blackletter text-[40px] leading-tight text-[#7A1620] sm:text-[50px]">
                        "Gallery"
                    </h1>
                    <div class="mx-auto mt-3 flex items-center justify-center gap-3" aria-hidden="true">
                        <span class="h-px w-20 bg-[#B48A3B]/65 sm:w-28" />
                        <span class="h-2 w-2 rotate-45 bg-[#C9A24A]" />
                        <span class="h-px w-20 bg-[#B48A3B]/65 sm:w-28" />
                    </div>
                    <p class="font-royal-serif mt-3 text-[17.5px] font-medium text-[#5C4B3B]">
                        {if populated_count > 0 {
                            "Click or press arrow keys to browse captured moments from Midas Touch."
                        } else {
                            "Highlights from our stages, arenas, and awards gala — photos will be added soon."
                        }}
                    </p>
                </div>

                // Depth Card Carousel
                <div
                    class="relative mx-auto mt-10 flex min-h-[340px] w-full max-w-[1040px] items-center justify-center sm:mt-12 sm:min-h-[370px]"
                    role="region"
                    aria-roledescription="carousel"
                    aria-label="Midas Touch gallery highlights"
                >
                    {GALLERY_ITEMS
                        .iter()
                        .copied()
                        .enumerate()
                        .map(|(idx, item)| {
                            let has_photo = !item.image_url.is_empty();
                            let frame_label = format!("Frame {} / {:02}", item.number, total);
                            view! {
                                <article
                                    aria-hidden=move || (current_index.get() != idx).then_some("true")
                                    on:click=move |_| {
                                        let off = relative_offset(idx, current_index.get_untracked(), total);
                                        if off == -1 || off == 1 {
                                            current_index.set(idx);
                                        }
                                    }
                                    style=move || {
                                        let cur = current_index.get();
                                        let off = relative_offset(idx, cur, total);
                                        let (tx, scale, opacity, z, bg) = if off == 0 {
                                            ("0%", "1", "1", "30", "linear-gradient(135deg, #FFFBF3 0%, #FAF2E3 56%, #F4E8D4 100%)")
                                        } else if off == -1 {
                                            ("-60%", "0.84", "0.55", "10", "#EFE3CA")
                                        } else if off == 1 {
                                            ("60%", "0.84", "0.55", "10", "#EFE3CA")
                                        } else if off < 0 {
                                            ("-85%", "0.75", "0", "0", "#EFE3CA")
                                        } else {
                                            ("85%", "0.75", "0", "0", "#EFE3CA")
                                        };
                                        format!(
                                            "transform: translate3d({tx}, 0, 0) scale({scale}); opacity: {opacity}; z-index: {z}; background: {bg}; backface-visibility: hidden; will-change: transform, opacity; transition: transform 0.44s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.34s ease;"
                                        )
                                    }
                                    class=move || {
                                        let off = relative_offset(idx, current_index.get(), total);
                                        if off == 0 {
                                            "relative flex w-full max-w-[540px] flex-col justify-between overflow-hidden rounded-[22px] border border-[#E4D5BB] shadow-[0_24px_60px_rgba(44,28,16,0.16),0_4px_14px_rgba(44,28,16,0.08)] sm:absolute"
                                        } else if off == -1 || off == 1 {
                                            "absolute hidden w-full max-w-[540px] cursor-pointer flex-col justify-between overflow-hidden rounded-[22px] border border-[#E4D5BB] shadow-[0_14px_30px_rgba(44,28,16,0.1)] sm:flex"
                                        } else {
                                            "pointer-events-none absolute hidden w-full max-w-[540px] flex-col justify-between overflow-hidden rounded-[22px] border border-[#E4D5BB] sm:flex"
                                        }
                                    }
                                >
                                    {has_photo.then(|| view! {
                                        <button
                                            type="button"
                                            on:click=move |e| {
                                                e.stop_propagation();
                                                if current_index.get_untracked() == idx {
                                                    if let Some(pos) = populated_stored
                                                        .get_value()
                                                        .iter()
                                                        .position(|p| p.id == item.id)
                                                    {
                                                        lightbox_index.set(Some(pos));
                                                    }
                                                } else {
                                                    current_index.set(idx);
                                                }
                                            }
                                            class="no-depth relative aspect-[16/9] w-full overflow-hidden bg-[#E8DAC0] cursor-pointer"
                                            aria-label=format!("Open {} photo", item.title)
                                        >
                                            <img
                                                src=item.image_url
                                                alt=item.title
                                                loading="lazy"
                                                class="h-full w-full object-cover"
                                            />
                                        </button>
                                    })}

                                    <div class=if has_photo {
                                        "relative flex flex-col justify-between p-7 sm:p-9"
                                    } else {
                                        "relative flex min-h-[310px] flex-col justify-between p-7 sm:min-h-[330px] sm:p-9"
                                    }>
                                        <span
                                            aria-hidden="true"
                                            class="pointer-events-none absolute right-6 top-6 text-[#9C825C]/25 sm:right-8 sm:top-7"
                                        >
                                            {render_watermark(item.icon_kind)}
                                        </span>

                                        <div>
                                            <h2 class="font-royal-serif pr-12 text-[30px] font-bold leading-tight text-[#241914] sm:text-[36px]">
                                                {item.title}
                                            </h2>

                                            <p class="mt-3 text-[15px] leading-[1.65] text-[#554434] sm:text-[16px]">
                                                {item.caption}
                                            </p>

                                            <div class="mt-5 flex flex-wrap gap-2">
                                                {item
                                                    .tags
                                                    .iter()
                                                    .map(|tag| view! {
                                                        <span class="rounded-[6px] border border-[#E0D1B4] bg-[#EFE5D1]/85 px-2.5 py-1 text-[12px] font-semibold text-[#4B392A]">
                                                            {*tag}
                                                        </span>
                                                    })
                                                    .collect_view()}
                                            </div>
                                        </div>

                                        <div class="mt-7 flex flex-wrap items-center gap-2.5 border-t border-[#E6D7BE] pt-5">
                                            {if has_photo {
                                                view! {
                                                    <button
                                                        type="button"
                                                        on:click=move |_| {
                                                            if let Some(pos) = populated_stored
                                                                .get_value()
                                                                .iter()
                                                                .position(|p| p.id == item.id)
                                                            {
                                                                lightbox_index.set(Some(pos));
                                                            }
                                                        }
                                                        class="ui-transition inline-flex items-center gap-1.5 rounded-[8px] bg-[#E8DCC6] px-3.5 py-2 text-[13px] font-semibold text-[#241914] hover:bg-[#7A1620] hover:text-[#FAF1DC] cursor-pointer"
                                                    >
                                                        <IconCamera class="h-3.5 w-3.5" />
                                                        <span>"View photo"</span>
                                                    </button>
                                                }.into_any()
                                            } else {
                                                view! {
                                                    <span class="inline-flex items-center gap-1.5 rounded-[8px] bg-[#ECE2CE] px-3.5 py-2 text-[13px] font-semibold text-[#5C4B3B]">
                                                        <IconCamera class="h-3.5 w-3.5 text-[#7A1620]" />
                                                        <span>"Photo coming soon"</span>
                                                    </span>
                                                }.into_any()
                                            }}

                                            <span class="inline-flex items-center rounded-[8px] border border-[#E4D5BB] bg-[#F7EFE0]/80 px-3.5 py-2 text-[13px] font-medium text-[#6B5744]">
                                                {frame_label}
                                            </span>
                                        </div>
                                    </div>
                                </article>
                            }
                        })
                        .collect_view()}
                </div>

                // Centered Arrow + Pill Dots Controls
                <div class="mt-8 flex items-center justify-center gap-4">
                    <button
                        type="button"
                        on:click=move |_| current_index.update(|i| *i = (*i + total - 1) % total)
                        aria-label="Previous gallery card"
                        class="ui-transition flex h-10 w-10 items-center justify-center rounded-full border border-[#DFD0B5] bg-[#FFFDF8] text-[#241914] shadow-[0_6px_16px_rgba(44,28,16,0.1)] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
                    >
                        <IconChevronLeft class="h-4.5 w-4.5" />
                    </button>

                    <div class="flex items-center gap-2" role="tablist" aria-label="Gallery slides">
                        {GALLERY_ITEMS
                            .iter()
                            .copied()
                            .enumerate()
                            .map(|(idx, item)| {
                                view! {
                                    <button
                                        type="button"
                                        role="tab"
                                        aria-selected=move || if current_index.get() == idx { "true" } else { "false" }
                                        aria-label=format!("Show {}", item.title)
                                        on:click=move |_| current_index.set(idx)
                                        class=move || {
                                            if current_index.get() == idx {
                                                "h-2 w-7 rounded-full bg-[#7A1620] transition-[width,background-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] cursor-pointer"
                                            } else {
                                                "h-2 w-2 rounded-full bg-[#CBB99B] transition-[width,background-color] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#9E845C] cursor-pointer"
                                            }
                                        }
                                    />
                                }
                            })
                            .collect_view()}
                    </div>

                    <button
                        type="button"
                        on:click=move |_| current_index.update(|i| *i = (*i + 1) % total)
                        aria-label="Next gallery card"
                        class="ui-transition flex h-10 w-10 items-center justify-center rounded-full border border-[#DFD0B5] bg-[#FFFDF8] text-[#241914] shadow-[0_6px_16px_rgba(44,28,16,0.1)] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
                    >
                        <IconChevronRight class="h-4.5 w-4.5" />
                    </button>
                </div>
            </div>

            {move || {
                let idx = lightbox_index.get()?;
                let list = populated_stored.get_value();
                let item = *list.get(idx)?;
                Some(view! {
                    <div class="fixed inset-0 z-50 flex items-center justify-center p-4">
                        <div
                            on:click=move |_| lightbox_index.set(None)
                            class="mt-anim-fade-in fixed inset-0 bg-[#080C1B]/80"
                        />
                        <div class="mt-anim-scale-in relative z-10 w-full max-w-3xl rounded-[14px] border border-[#C9A24A] bg-[#EFE3CA] p-1.5 text-[#241914] shadow-2xl">
                            <div class="relative rounded-[10px] border border-[#B9A378] bg-[#FAF4E6] p-4 sm:p-5">
                                <button
                                    type="button"
                                    on:click=move |_| lightbox_index.set(None)
                                    aria-label="Close photo"
                                    class="ui-transition absolute right-4 top-4 z-10 flex h-8 w-8 items-center justify-center rounded-[5px] border border-[#B9A378] bg-[#EAE0C5] text-[#4C3D2E] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
                                >
                                    <IconX class="h-4 w-4" />
                                </button>
                                <div class="overflow-hidden rounded-[8px] border border-[#D4C39D] bg-[#101422]">
                                    <img
                                        src=item.image_url
                                        alt=item.title
                                        class="mx-auto max-h-[70vh] w-auto object-contain"
                                    />
                                </div>
                                <div class="mt-3.5 flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center sm:gap-4">
                                    <div>
                                        <div class="text-[12px] font-semibold text-[#7A1620]">{item.category}</div>
                                        <h3 class="font-royal-serif text-[22px] font-bold text-[#241914]">{item.title}</h3>
                                        <p class="text-[14px] text-[#5C4B3B]">{item.caption}</p>
                                    </div>
                                    {(populated_count > 1).then(|| view! {
                                        <div class="flex shrink-0 items-center gap-2">
                                            <button
                                                type="button"
                                                on:click=move |_| lightbox_index.update(|cur| {
                                                    if let Some(i) = cur {
                                                        *i = (*i + populated_count - 1) % populated_count;
                                                    }
                                                })
                                                aria-label="Previous photo"
                                                class="ui-transition flex h-9 w-9 items-center justify-center rounded-[5px] border border-[#B9A378] bg-[#EAE0C5] text-[#241914] hover:border-[#7A1620] cursor-pointer"
                                            >
                                                <IconChevronLeft class="h-4 w-4" />
                                            </button>
                                            <button
                                                type="button"
                                                on:click=move |_| lightbox_index.update(|cur| {
                                                    if let Some(i) = cur {
                                                        *i = (*i + 1) % populated_count;
                                                    }
                                                })
                                                aria-label="Next photo"
                                                class="ui-transition flex h-9 w-9 items-center justify-center rounded-[5px] border border-[#B9A378] bg-[#EAE0C5] text-[#241914] hover:border-[#7A1620] cursor-pointer"
                                            >
                                                <IconChevronRight class="h-4 w-4" />
                                            </button>
                                        </div>
                                    })}
                                </div>
                            </div>
                        </div>
                    </div>
                })
            }}
        </section>
    }
}
