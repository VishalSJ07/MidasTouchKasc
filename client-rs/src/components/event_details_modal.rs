use crate::icons::{
    IconArrowRight, IconCalendar, IconClock, IconMapPin, IconPhone, IconShieldCheck, IconTrophy,
    IconUser, IconUsers, IconX,
};
use crate::models::EventRecord;
use leptos::prelude::*;

#[component]
pub fn EventDetailsModal(
    event: EventRecord,
    on_close: Callback<()>,
    on_register: Callback<String>,
) -> impl IntoView {
    let max_seats = event.max_seats.max(1);
    let count = event.registered_count;
    let is_full = count >= max_seats;
    let ev_id = event.id.clone();
    let prize = if event.prize_pool.trim().is_empty() {
        "Trophies & merit certificates".to_string()
    } else {
        event.prize_pool.clone()
    };
    let coord_name = if event.coordinator_name.trim().is_empty() {
        "Faculty Coordinator".to_string()
    } else {
        event.coordinator_name.clone()
    };
    let rules = event.rules.clone();

    view! {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
            <div
                on:click=move |_| on_close.run(())
                class="mt-anim-fade-in fixed inset-0 bg-[#080C1B]/80"
            />

            <div class="mt-anim-scale-in relative z-10 flex max-h-[92dvh] w-full max-w-xl flex-col rounded-[10px] border border-[#C9A24A] bg-[#EFE3CA] p-1 sm:rounded-[8px] sm:p-1.5 text-[#241914] shadow-2xl">
                <div class="relative min-h-0 flex-1 overflow-y-auto rounded-[8px] border border-[#B9A378] bg-[#F4EBDA] p-4 sm:rounded-[6px] sm:p-7">
                    <button
                        type="button"
                        on:click=move |_| on_close.run(())
                        aria-label="Close event rules"
                        class="ui-transition absolute right-3.5 top-3.5 flex h-9 w-9 items-center justify-center rounded-[5px] border border-[#B9A378] bg-[#EAE0C5] text-[#4C3D2E] hover:border-[#7A1620] hover:text-[#7A1620] sm:right-5 sm:top-5 sm:h-8 sm:w-8 cursor-pointer"
                    >
                        <IconX class="h-4 w-4" />
                    </button>

                    <div class="mb-4 pr-10 sm:mb-5">
                        <div class="mb-2 flex flex-wrap items-center gap-2">
                            <span class="rounded-[4px] border border-[#7A1620]/30 bg-[#7A1620]/10 px-2.5 py-0.5 text-[12px] font-semibold text-[#7A1620]">
                                {format!("Event 0{}", event.event_number)}
                            </span>
                            <span class="text-[13px] font-semibold text-[#5C4B3B]">
                                {event.category.clone()}
                            </span>
                        </div>
                        <h2 class="font-blackletter text-[26px] leading-tight text-[#7A1620] sm:text-[32px]">
                            {event.name.clone()}
                        </h2>
                        {(!event.tagline.trim().is_empty()).then(|| view! {
                            <p class="mt-1.5 text-[15px] text-[#5C4B3B]">{event.tagline.clone()}</p>
                        })}
                    </div>

                    {(!event.description.trim().is_empty()).then(|| view! {
                        <div class="mb-5 rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-4 text-[15px] leading-relaxed text-[#3C2B1E]">
                            {event.description.clone()}
                        </div>
                    })}

                    <div class="mb-6 grid grid-cols-2 gap-2.5 text-[13px] sm:grid-cols-4">
                        <div class="rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-3">
                            <div class="mb-1 flex items-center gap-1 text-[12px] text-[#5C4B3B]">
                                <IconCalendar class="h-3.5 w-3.5 text-[#7A1620]" />
                                <span>"Date"</span>
                            </div>
                            <div class="truncate font-semibold text-[#241914]">{event.date.clone()}</div>
                        </div>
                        <div class="rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-3">
                            <div class="mb-1 flex items-center gap-1 text-[12px] text-[#5C4B3B]">
                                <IconClock class="h-3.5 w-3.5 text-[#7A1620]" />
                                <span>"Time"</span>
                            </div>
                            <div class="truncate font-semibold text-[#241914]">{event.time.clone()}</div>
                        </div>
                        <div class="rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-3">
                            <div class="mb-1 flex items-center gap-1 text-[12px] text-[#5C4B3B]">
                                <IconMapPin class="h-3.5 w-3.5 text-[#7A1620]" />
                                <span>"Venue"</span>
                            </div>
                            <div class="truncate font-semibold text-[#241914]">{event.venue.clone()}</div>
                        </div>
                        <div class="rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-3">
                            <div class="mb-1 flex items-center gap-1 text-[12px] text-[#5C4B3B]">
                                <IconUsers class="h-3.5 w-3.5 text-[#7A1620]" />
                                <span>"Team size"</span>
                            </div>
                            <div class="truncate font-semibold text-[#241914]">{event.team_type.clone()}</div>
                        </div>
                    </div>

                    <div class="mb-6">
                        <h4 class="font-royal-serif mb-2.5 text-[18px] font-bold text-[#241914]">
                            "Rules and regulations"
                        </h4>
                        <ul class="space-y-2 text-[14px] text-[#3C2B1E]">
                            {if rules.is_empty() {
                                view! {
                                    <li class="italic text-[#5C4B3B]">"Standard conclave rules apply."</li>
                                }.into_any()
                            } else {
                                rules
                                    .into_iter()
                                    .map(|rule| view! {
                                        <li class="flex items-start gap-2.5">
                                            <span class="mt-2 h-1.5 w-1.5 shrink-0 rotate-45 bg-[#7A1620]" />
                                            <span>{rule}</span>
                                        </li>
                                    })
                                    .collect_view()
                                    .into_any()
                            }}
                        </ul>
                    </div>

                    <div class="mb-6 grid grid-cols-1 gap-3 border-t border-[#D4C39D] pt-5 sm:grid-cols-2">
                        <div class="rounded-[6px] border border-[#C9A24A]/60 bg-[#FAF4E6] p-3.5">
                            <div class="mb-1 flex items-center gap-1.5 text-[12px] font-semibold text-[#7A1620]">
                                <IconTrophy class="h-3.5 w-3.5 text-[#C9A24A]" />
                                <span>"Awards"</span>
                            </div>
                            <div class="text-[14px] font-semibold text-[#241914]">{prize}</div>
                        </div>

                        <div class="rounded-[6px] border border-[#D4C39D] bg-[#FAF4E6] p-3.5">
                            <div class="mb-1 flex items-center gap-1.5 text-[12px] font-semibold text-[#7A1620]">
                                <IconUser class="h-3.5 w-3.5 text-[#7A1620]" />
                                <span>"Event coordinator"</span>
                            </div>
                            <div class="text-[14px] font-semibold text-[#241914]">{coord_name}</div>
                            {(!event.coordinator_contact.trim().is_empty()).then(|| view! {
                                <div class="mt-0.5 flex items-center gap-1 text-[13px] text-[#5C4B3B]">
                                    <IconPhone class="h-3 w-3 text-[#7A1620]" />
                                    <span>{event.coordinator_contact.clone()}</span>
                                </div>
                            })}
                        </div>
                    </div>

                    <div class="flex flex-col items-center justify-between gap-3 sm:flex-row">
                        <div class="flex items-center gap-1.5 text-[13px] font-medium text-[#5C4B3B]">
                            <IconShieldCheck class="h-4 w-4 text-[#7A1620]" />
                            <span>
                                {if is_full {
                                    "Seats full".to_string()
                                } else {
                                    format!("{} of {} seats available", max_seats.saturating_sub(count), max_seats)
                                }}
                            </span>
                        </div>
                        <button
                            type="button"
                            disabled=is_full
                            on:click=move |_| {
                                on_register.run(ev_id.clone());
                                on_close.run(());
                            }
                            class="ui-transition inline-flex h-11 w-full items-center justify-center gap-2 rounded-[5px] border border-[#C9A24A] bg-[#7D1822] px-6 text-[14px] font-semibold text-[#FAF1DC] hover:bg-[#961D29] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto cursor-pointer"
                        >
                            <span>
                                {if is_full {
                                    "Competition full"
                                } else {
                                    "Select in registration"
                                }}
                            </span>
                            {(!is_full).then(|| view! { <IconArrowRight class="h-4 w-4" /> })}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    }
}
