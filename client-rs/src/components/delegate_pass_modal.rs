use crate::api::{format_pass_datetime, window_print};
use crate::icons::{
    IconBuilding2, IconCalendar, IconCheckCircle2, IconClock, IconGraduationCap, IconMail,
    IconMapPin, IconPhone, IconPrinter, IconShieldCheck, IconTrophy, IconUser, IconUsers, IconX,
};
use crate::models::PassModalData;
use crate::schema::{format_team_type_label, infer_study_level, is_team_event_type};
use leptos::prelude::*;

#[component]
pub fn DelegatePassModal(data: PassModalData, on_close: Callback<()>) -> impl IntoView {
    let reg = data.registration;
    let reg_events = data.registered_events;

    let study_level = infer_study_level(&reg.year_or_role, &reg.study_level);
    let gender_label = match reg.gender.as_str() {
        "M" => "Male (M)".to_string(),
        "F" => "Female (F)".to_string(),
        other => other.to_string(),
    };
    let teammates: Vec<String> = reg
        .team_members
        .iter()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .collect();
    let has_team_info = !reg.team_name.trim().is_empty()
        || !teammates.is_empty()
        || reg_events.iter().any(|ev| is_team_event_type(&ev.team_type));
    let registered_date_label = format_pass_datetime(&reg.registered_at);
    let total_team_size = 1 + teammates.len();
    let status_text = if reg.status.trim().is_empty() {
        "Confirmed".to_string()
    } else {
        reg.status.clone()
    };
    let phone_text = if reg.phone.trim().is_empty() {
        "—".to_string()
    } else {
        reg.phone.clone()
    };
    let college_text = if reg.college.trim().is_empty() {
        "—".to_string()
    } else {
        reg.college.clone()
    };
    let dept_text = if reg.department.trim().is_empty() {
        "Not specified".to_string()
    } else {
        reg.department.clone()
    };
    let year_text = if reg.year_or_role.trim().is_empty() {
        "Delegate".to_string()
    } else {
        reg.year_or_role.clone()
    };
    let reg_events_len = reg_events.len();

    view! {
        <div class="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
            <div
                on:click=move |_| on_close.run(())
                class="mt-anim-fade-in fixed inset-0 bg-[#080C1B]/80 print:hidden"
            />

            <div class="mt-anim-scale-in relative z-10 flex max-h-[90vh] w-full max-w-lg flex-col rounded-[8px] border border-[#C9A24A] bg-[#EFE3CA] p-1.5 text-[#241914] shadow-2xl print:max-h-none print:max-w-none print:shadow-none">
                <div class="relative flex min-h-0 flex-1 flex-col rounded-[6px] border border-[#B9A378] bg-[#F4EBDA] p-4 sm:p-5">
                    <button
                        type="button"
                        on:click=move |_| on_close.run(())
                        aria-label="Close entry pass"
                        class="ui-transition absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-[5px] border border-[#B9A378] bg-[#EAE0C5] text-[#4C3D2E] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer print:hidden"
                    >
                        <IconX class="h-4 w-4" />
                    </button>

                    <div class="mb-3 flex shrink-0 items-center gap-3 pr-10 print:hidden">
                        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-[6px] border border-[#C9A24A] bg-[#7A1620] text-[#FAF1DC]">
                            <IconCheckCircle2 class="h-5 w-5" />
                        </div>
                        <div>
                            <div class="text-[11px] font-semibold text-[#7A1620]">
                                "Registration confirmed"
                            </div>
                            <h2 class="font-blackletter text-[25px] leading-tight text-[#241914]">
                                "Entry pass"
                            </h2>
                        </div>
                    </div>

                    <div
                        id="entry-pass-printable"
                        class="relative mb-3.5 min-h-0 flex-1 overflow-y-auto rounded-[6px] border border-[#B9A378] bg-[#FAF4E6] p-4 sm:p-5 print:overflow-visible"
                    >
                        <div class="mb-3 flex flex-wrap items-start justify-between gap-2.5 border-b border-[#D8C8A6] pb-3">
                            <div class="flex items-center gap-3">
                                <img
                                    src="assets/midas-touch-logo.webp"
                                    alt="Midas Touch crest"
                                    width="52"
                                    height="52"
                                    decoding="async"
                                    class="h-12 w-12 shrink-0 rounded-full object-contain drop-shadow-xs sm:h-[52px] sm:w-[52px]"
                                />
                                <div>
                                    <div class="font-royal-serif text-[20px] font-bold leading-tight text-[#7A1620]">
                                        "Midas Touch '27"
                                    </div>
                                    <div class="text-[12px] font-semibold text-[#241914]">
                                        "Kongunadu Arts and Science College (Autonomous)"
                                    </div>
                                    <div class="text-[11px] text-[#5C4B3B]">
                                        "PG Department of English · Coimbatore"
                                    </div>
                                </div>
                            </div>
                            <div class="text-left sm:text-right">
                                <span class="block text-[10px] font-semibold uppercase tracking-wide text-[#5C4B3B]">
                                    "Official Pass ID"
                                </span>
                                <span class="mt-0.5 inline-block rounded-[4px] border border-[#C9A24A] bg-[#7A1620] px-2.5 py-0.5 text-[12px] font-bold tracking-wide text-[#FAF1DC]">
                                    {reg.ticket_id.clone()}
                                </span>
                                <span class="mt-0.5 block text-[11px] font-semibold text-[#1F4730]">
                                    {format!("Status: {status_text}")}
                                </span>
                            </div>
                        </div>

                        <div class="mb-3 rounded-[5px] border border-[#E2D3B3] bg-[#F5ECDA]/70 p-3">
                            <div class="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                    <div class="text-[10px] font-semibold uppercase tracking-wide text-[#5C4B3B]">
                                        "Delegate Name"
                                    </div>
                                    <div class="text-[17px] font-bold leading-snug text-[#241914]">
                                        {reg.full_name.clone()}
                                    </div>
                                </div>
                                <div class="flex flex-wrap items-center gap-1.5">
                                    {(!gender_label.is_empty()).then(|| view! {
                                        <span class="rounded-[4px] border border-[#C8B58D] bg-[#FFFDF8] px-2 py-0.5 text-[11px] font-bold text-[#3C2B1E]">
                                            {gender_label}
                                        </span>
                                    })}
                                    {(!study_level.is_empty()).then(|| view! {
                                        <span class="rounded-[4px] border border-[#7A1620]/30 bg-[#7A1620]/10 px-2 py-0.5 text-[11px] font-bold text-[#7A1620]">
                                            {study_level}
                                        </span>
                                    })}
                                </div>
                            </div>

                            <div class="mt-2 grid grid-cols-1 gap-1 text-[12px] text-[#3C2B1E] sm:grid-cols-2">
                                <div class="flex items-center gap-1.5 break-all">
                                    <IconMail class="h-3.5 w-3.5 shrink-0 text-[#7A1620]" />
                                    <span>{reg.email.clone()}</span>
                                </div>
                                <div class="flex items-center gap-1.5">
                                    <IconPhone class="h-3.5 w-3.5 shrink-0 text-[#7A1620]" />
                                    <span>{phone_text}</span>
                                </div>
                            </div>
                        </div>

                        <div class="mb-3 grid grid-cols-1 gap-2.5 text-[12px] sm:grid-cols-2">
                            <div class="rounded-[5px] border border-[#E2D3B3] bg-[#FFFDF8] p-2.5">
                                <div class="mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#5C4B3B]">
                                    <IconBuilding2 class="h-3.5 w-3.5 text-[#7A1620]" />
                                    <span>"College / Institution"</span>
                                </div>
                                <div class="break-words font-semibold text-[#241914]">{college_text}</div>
                            </div>

                            <div class="rounded-[5px] border border-[#E2D3B3] bg-[#FFFDF8] p-2.5">
                                <div class="mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#5C4B3B]">
                                    <IconGraduationCap class="h-3.5 w-3.5 text-[#7A1620]" />
                                    <span>"Department"</span>
                                </div>
                                <div class="break-words font-semibold text-[#241914]">{dept_text}</div>
                            </div>

                            <div class="rounded-[5px] border border-[#E2D3B3] bg-[#FFFDF8] p-2.5">
                                <div class="mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#5C4B3B]">
                                    <IconUser class="h-3.5 w-3.5 text-[#7A1620]" />
                                    <span>"Year of Study (UG / PG)"</span>
                                </div>
                                <div class="font-semibold text-[#241914]">{year_text}</div>
                            </div>

                            <div class="rounded-[5px] border border-[#E2D3B3] bg-[#FFFDF8] p-2.5">
                                <div class="mb-0.5 flex items-center gap-1.5 text-[11px] font-semibold text-[#5C4B3B]">
                                    <IconClock class="h-3.5 w-3.5 text-[#7A1620]" />
                                    <span>"Registered On"</span>
                                </div>
                                <div class="font-semibold text-[#241914]">{registered_date_label}</div>
                            </div>
                        </div>

                        {has_team_info.then(|| {
                            let team_name = reg.team_name.clone();
                            let lead_name = reg.full_name.clone();
                            let mates = teammates.clone();
                            let mates_len = mates.len();
                            view! {
                                <div class="mb-3 rounded-[5px] border border-[#C9A24A]/65 bg-[#F5ECDA]/85 p-3">
                                    <div class="mb-2 flex flex-wrap items-center justify-between gap-2">
                                        <div class="flex items-center gap-1.5 text-[12px] font-bold text-[#7A1620]">
                                            <IconUsers class="h-4 w-4" />
                                            <span>"Team Details"</span>
                                        </div>
                                        <span class="rounded-[4px] border border-[#C8B58D] bg-[#FAF4E6] px-2 py-0.5 text-[11px] font-semibold text-[#3C2B1E]">
                                            {format!(
                                                "Total team size: {total_team_size} {}",
                                                if total_team_size == 1 { "member" } else { "members" }
                                            )}
                                        </span>
                                    </div>

                                    {(!team_name.trim().is_empty()).then(|| view! {
                                        <div class="mb-2 text-[13px]">
                                            <span class="font-medium text-[#5C4B3B]">"Team Name: "</span>
                                            <span class="font-bold text-[#7A1620]">{team_name}</span>
                                        </div>
                                    })}

                                    <div class="text-[12px] font-semibold text-[#5C4B3B]">
                                        "Team Lead: "
                                        <span class="text-[#241914]">{lead_name}</span>
                                    </div>

                                    <div class="mt-2">
                                        <div class="mb-1 text-[11px] font-semibold text-[#5C4B3B]">
                                            {format!("Teammate Name(s) ({mates_len}):")}
                                        </div>
                                        {if mates.is_empty() {
                                            view! {
                                                <div class="text-[12px] italic text-[#5C4B3B]">
                                                    "No teammates added"
                                                </div>
                                            }.into_any()
                                        } else {
                                            view! {
                                                <div class="flex flex-wrap gap-1.5">
                                                    {mates
                                                        .into_iter()
                                                        .enumerate()
                                                        .map(|(idx, member)| view! {
                                                            <span class="rounded-[4px] border border-[#C8B58D] bg-[#FFFDF8] px-2.5 py-1 text-[12px] font-semibold text-[#241914]">
                                                                {format!("{}. {member}", idx + 1)}
                                                            </span>
                                                        })
                                                        .collect_view()}
                                                </div>
                                            }.into_any()
                                        }}
                                    </div>
                                </div>
                            }
                        })}

                        <div class="border-t border-[#D8C8A6] pt-3.5">
                            <div class="mb-2.5 flex items-center justify-between text-[12px] font-semibold text-[#5C4B3B]">
                                <span class="flex items-center gap-1.5">
                                    <IconCalendar class="h-3.5 w-3.5 text-[#7A1620]" />
                                    <span>{format!("Registered Events ({reg_events_len})")}</span>
                                </span>
                                <span class="text-[11px] text-[#7A1620]">"Present this pass at venue"</span>
                            </div>

                            <div class="space-y-2.5">
                                {reg_events
                                    .into_iter()
                                    .map(|ev| {
                                        let prefix = if ev.event_number > 0 {
                                            format!("0{} · ", ev.event_number)
                                        } else {
                                            String::new()
                                        };
                                        let date_str = if ev.date.trim().is_empty() {
                                            "March 2027".to_string()
                                        } else {
                                            ev.date.clone()
                                        };
                                        let schedule = if ev.time.trim().is_empty() {
                                            date_str
                                        } else {
                                            format!("{date_str} · {}", ev.time)
                                        };
                                        let venue = if ev.venue.trim().is_empty() {
                                            "KASC Campus, Coimbatore".to_string()
                                        } else {
                                            ev.venue.clone()
                                        };
                                        let coord = if ev.coordinator_contact.trim().is_empty() {
                                            format!("Coordinator: {}", ev.coordinator_name)
                                        } else {
                                            format!("Coordinator: {} ({})", ev.coordinator_name, ev.coordinator_contact)
                                        };
                                        view! {
                                            <div class="rounded-[5px] border border-[#D4C39D] bg-[#EFE3CA]/75 p-3">
                                                <div class="flex flex-wrap items-center justify-between gap-2">
                                                    <div class="text-[14px] font-bold text-[#241914]">
                                                        {format!("{prefix}{}", ev.name)}
                                                    </div>
                                                    <div class="flex items-center gap-1.5">
                                                        {(!ev.category.trim().is_empty()).then(|| view! {
                                                            <span class="rounded-[4px] border border-[#7A1620]/25 bg-[#7A1620]/10 px-2 py-0.5 text-[11px] font-semibold text-[#7A1620]">
                                                                {ev.category.clone()}
                                                            </span>
                                                        })}
                                                        {(!ev.team_type.trim().is_empty()).then(|| view! {
                                                            <span class="rounded-[4px] border border-[#C8B58D] bg-[#FAF4E6] px-2 py-0.5 text-[11px] font-semibold text-[#4C3D2E]">
                                                                {format_team_type_label(&ev.team_type)}
                                                            </span>
                                                        })}
                                                    </div>
                                                </div>

                                                <div class="mt-2 grid grid-cols-1 gap-1.5 text-[12px] text-[#4C3D2E] sm:grid-cols-2">
                                                    <div class="flex items-center gap-1.5">
                                                        <IconClock class="h-3.5 w-3.5 shrink-0 text-[#7A1620]" />
                                                        <span>{schedule}</span>
                                                    </div>
                                                    <div class="flex items-center gap-1.5">
                                                        <IconMapPin class="h-3.5 w-3.5 shrink-0 text-[#7A1620]" />
                                                        <span>{venue}</span>
                                                    </div>
                                                    {(!ev.prize_pool.trim().is_empty()).then(|| view! {
                                                        <div class="flex items-center gap-1.5 sm:col-span-2">
                                                            <IconTrophy class="h-3.5 w-3.5 shrink-0 text-[#B48A3B]" />
                                                            <span>{ev.prize_pool.clone()}</span>
                                                        </div>
                                                    })}
                                                    {(!ev.coordinator_name.trim().is_empty()).then(|| view! {
                                                        <div class="flex items-center gap-1.5 sm:col-span-2">
                                                            <IconUser class="h-3.5 w-3.5 shrink-0 text-[#7A1620]" />
                                                            <span>{coord}</span>
                                                        </div>
                                                    })}
                                                </div>
                                            </div>
                                        }
                                    })
                                    .collect_view()}
                            </div>
                        </div>

                        <div class="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#D8C8A6] pt-3 text-[12px] font-semibold text-[#5C4B3B]">
                            <span class="flex items-center gap-1 text-[#7A1620]">
                                <IconShieldCheck class="h-4 w-4" />
                                "Verified digital entry pass"
                            </span>
                            <span>"Kongunadu Arts & Science College, Coimbatore"</span>
                        </div>
                    </div>

                    <div class="flex shrink-0 gap-3 print:hidden">
                        <button
                            type="button"
                            on:click=move |_| window_print()
                            class="ui-transition flex h-10 flex-1 items-center justify-center gap-2 rounded-[5px] border border-[#B9A378] bg-[#EAE0C5] text-[14px] font-semibold text-[#241914] hover:border-[#7A1620] cursor-pointer"
                        >
                            <IconPrinter class="h-4 w-4" />
                            <span>"Print pass"</span>
                        </button>
                        <button
                            type="button"
                            on:click=move |_| on_close.run(())
                            class="ui-transition h-10 flex-1 rounded-[5px] border border-[#C9A24A] bg-[#7D1822] text-[14px] font-semibold text-[#FAF1DC] hover:bg-[#961D29] cursor-pointer"
                        >
                            "Done"
                        </button>
                    </div>
                </div>
            </div>
        </div>
    }
}
