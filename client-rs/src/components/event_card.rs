use crate::icons::{IconArrowRight, IconCalendar, IconMapPin, IconUsers};
use crate::models::EventRecord;
use leptos::prelude::*;

#[component]
pub fn EventCard(
    event: EventRecord,
    #[prop(optional)] index: usize,
    on_show_details: Callback<EventRecord>,
) -> impl IntoView {
    let max_seats = event.max_seats.max(1);
    let count = event.registered_count;
    let available = max_seats.saturating_sub(count);
    let is_full = count >= max_seats;
    let category = if event.category.trim().is_empty() {
        "General".to_string()
    } else {
        event.category.clone()
    };
    let summary = if !event.tagline.trim().is_empty() {
        event.tagline.clone()
    } else if !event.description.trim().is_empty() {
        event.description.clone()
    } else {
        "Inter-collegiate competitive event.".to_string()
    };
    let team_type = if event.team_type.trim().is_empty() {
        "Individual".to_string()
    } else {
        event.team_type.clone()
    };
    let schedule = {
        let date = if event.date.trim().is_empty() {
            "March 2027"
        } else {
            event.date.as_str()
        };
        if event.time.trim().is_empty() {
            date.to_string()
        } else {
            format!("{date} · {}", event.time)
        }
    };
    let venue = if event.venue.trim().is_empty() {
        "KASC Campus".to_string()
    } else {
        event.venue.clone()
    };
    let delay = (index * 60).min(300);
    let ev_for_click = event.clone();

    view! {
        <article
            class="mt-anim-fade-up mt-card-hover flex h-full flex-col justify-between rounded-[8px] border border-[#B9A378] bg-[#F4EBDA] p-1.5 shadow-xs hover:shadow-md"
            style=format!("animation-delay: {delay}ms;")
        >
            <div class="flex h-full flex-col justify-between rounded-[6px] border border-[#D4C39D] p-5">
                <div>
                    <div class="mb-3 flex items-center justify-between gap-2">
                        <span class="rounded-[4px] border border-[#7A1620]/25 bg-[#7A1620]/10 px-2.5 py-0.5 text-[12px] font-semibold text-[#7A1620]">
                            {category}
                        </span>
                        <span class=if is_full {
                            "text-[12px] font-semibold text-[#7A1620]"
                        } else {
                            "text-[12px] font-semibold text-[#4C4033]"
                        }>
                            {if is_full {
                                "Full".to_string()
                            } else {
                                format!("{available} seats left")
                            }}
                        </span>
                    </div>

                    <h3 class="font-royal-serif text-[22px] font-bold leading-snug text-[#241914]">
                        {event.name.clone()}
                    </h3>

                    <p class="mt-2 line-clamp-2 text-[15px] leading-relaxed text-[#5C4B3B]">
                        {summary}
                    </p>

                    <div class="mt-4 space-y-1.5 border-t border-[#D8C8A6] pt-3 text-[14px] text-[#4C4033]">
                        <div class="flex items-center gap-2">
                            <IconUsers class="h-4 w-4 shrink-0 text-[#7A1620]" />
                            <span>{team_type}</span>
                        </div>
                        <div class="flex items-center gap-2">
                            <IconCalendar class="h-4 w-4 shrink-0 text-[#7A1620]" />
                            <span>{schedule}</span>
                        </div>
                        <div class="flex items-center gap-2">
                            <IconMapPin class="h-4 w-4 shrink-0 text-[#7A1620]" />
                            <span class="truncate">{venue}</span>
                        </div>
                    </div>
                </div>

                <div class="mt-5 pt-2">
                    <button
                        type="button"
                        on:click=move |_| on_show_details.run(ev_for_click.clone())
                        class="ui-transition mt-btn-hover inline-flex h-10 w-full items-center justify-center gap-2 rounded-[5px] border border-[#C9A24A] bg-[#7D1822] px-4 text-[14px] font-semibold text-[#FAF1DC] hover:bg-[#961D29] cursor-pointer"
                    >
                        <span>"View rules"</span>
                        <IconArrowRight class="h-4 w-4" />
                    </button>
                </div>
            </div>
        </article>
    }
}
