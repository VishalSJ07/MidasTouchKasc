use crate::api::{fetch_text, get_admin_token};
use crate::icons::{
    IconAlertCircle, IconChevronDown, IconChevronUp, IconLoader2, IconSave, IconSparkles,
    IconTrash2, IconX,
};
use crate::models::{EventRecord, ExportSheetMeta, SaveEventResponse};
use crate::schema::derive_event_sheet_schema;
use leptos::prelude::*;
use leptos::task::spawn_local;
use serde_json::json;
use web_sys::SubmitEvent;

fn group_badge_style(group: &str) -> &'static str {
    match group {
        "team" => "border-[#6B442A]/30 bg-[#F4ECE3] text-[#4E2F1B]",
        "custom" => "border-[#D4A017]/55 bg-[#FEF5D6] text-[#6B4A06]",
        "organizer" => "border-[#D4BEA0] bg-[#FFFFFF] text-[#5C3D2E]",
        _ => "border-[#7A1620]/30 bg-[#FCEEEF] text-[#7A1620]",
    }
}

#[derive(Clone)]
pub struct SavedEventPayload {
    pub event: Option<EventRecord>,
    pub export_sheet: Option<ExportSheetMeta>,
    pub is_new: bool,
    pub message: String,
}

#[component]
pub fn EditEventModal(
    event: EventRecord,
    on_close: Callback<()>,
    on_save: Callback<SavedEventPayload>,
    on_delete_request: Callback<EventRecord>,
) -> impl IntoView {
    let is_editing = !event.id.is_empty();
    let event_id = event.id.clone();
    let event_number = event.event_number.max(1);
    let event_for_delete = event.clone();

    let name = RwSignal::new(event.name);
    let tagline = RwSignal::new(event.tagline);
    let category = RwSignal::new(event.category);
    let description = RwSignal::new(event.description);
    let date = RwSignal::new(event.date);
    let time = RwSignal::new(event.time);
    let venue = RwSignal::new(event.venue);
    let team_type = RwSignal::new(event.team_type);
    let max_seats = RwSignal::new(event.max_seats.max(1).to_string());
    let prize_pool = RwSignal::new(event.prize_pool);
    let rules_text = RwSignal::new(event.rules.join("\n"));
    let coord_name = RwSignal::new(event.coordinator_name);
    let coord_contact = RwSignal::new(event.coordinator_contact);

    let show_advanced = RwSignal::new(false);
    let saving = RwSignal::new(false);
    let error = RwSignal::new(String::new());

    let rules_preview = Memo::new(move |_| {
        rules_text
            .get()
            .lines()
            .map(|r| r.trim().to_string())
            .filter(|r| !r.is_empty())
            .collect::<Vec<_>>()
    });

    let live_schema = Memo::new(move |_| {
        let nm = name.get();
        let display_name = if nm.trim().is_empty() {
            format!("Event {event_number}")
        } else {
            nm
        };
        derive_event_sheet_schema(
            event_number,
            &display_name,
            &category.get(),
            &tagline.get(),
            &description.get(),
            &team_type.get(),
            &rules_preview.get(),
        )
    });

    let on_submit = move |ev: SubmitEvent| {
        ev.prevent_default();
        error.set(String::new());

        let nm = name.get_untracked().trim().to_string();
        if nm.is_empty() {
            error.set("Please enter an event name.".to_string());
            return;
        }

        let cat = category.get_untracked().trim().to_string();
        let dt = date.get_untracked().trim().to_string();
        let tm = time.get_untracked().trim().to_string();
        let vn = venue.get_untracked().trim().to_string();
        let tt = team_type.get_untracked().trim().to_string();
        let pr = prize_pool.get_untracked().trim().to_string();
        let parsed_seats = max_seats
            .get_untracked()
            .trim()
            .parse::<f64>()
            .unwrap_or(50.0)
            .round()
            .clamp(1.0, 5000.0) as u32;

        let payload = json!({
            "name": nm,
            "tagline": tagline.get_untracked().trim(),
            "category": if cat.is_empty() { "General" } else { &cat },
            "description": description.get_untracked().trim(),
            "date": if dt.is_empty() { "March 2027" } else { &dt },
            "time": if tm.is_empty() { "10:00 AM" } else { &tm },
            "venue": if vn.is_empty() { "KASC Campus, Coimbatore" } else { &vn },
            "teamType": if tt.is_empty() { "Individual" } else { &tt },
            "maxSeats": parsed_seats,
            "prizePool": if pr.is_empty() { "Trophies + Merit Certificates" } else { &pr },
            "rules": rules_preview.get_untracked(),
            "coordinatorName": coord_name.get_untracked().trim(),
            "coordinatorContact": coord_contact.get_untracked().trim(),
        });

        let endpoint = if is_editing {
            format!("/api/events/{event_id}")
        } else {
            "/api/events".to_string()
        };
        let method = if is_editing { "PUT" } else { "POST" };
        let token = get_admin_token();

        saving.set(true);
        spawn_local(async move {
            let res = fetch_text(
                &endpoint,
                method,
                (!token.is_empty()).then_some(token.as_str()),
                Some(&payload.to_string()),
                true,
            )
            .await;

            saving.set(false);
            match res {
                Ok(resp) => {
                    let parsed: Result<SaveEventResponse, _> = serde_json::from_str(&resp.body);
                    match parsed {
                        Ok(data) if resp.ok && data.success => {
                            on_save.run(SavedEventPayload {
                                event: data.event,
                                export_sheet: data.export_sheet,
                                is_new: !is_editing,
                                message: data.message,
                            });
                        }
                        Ok(data) => {
                            error.set(if data.message.is_empty() {
                                "Could not save event.".to_string()
                            } else {
                                data.message
                            });
                        }
                        Err(_) => {
                            error.set("Could not save event.".to_string());
                        }
                    }
                }
                Err(e) => error.set(e),
            }
        });
    };

    let input_cls = "ui-transition w-full rounded-[8px] border border-[#D9C7AC] bg-[#FFFFFF] px-3 py-2.5 text-[15px] text-[#2E1C11] placeholder-[#9B7E68] outline-none focus:border-[#7A1620] focus:ring-2 focus:ring-[#D4A017]/25 sm:py-2 sm:text-[14px]";
    let label_cls = "mb-1 block text-[13px] font-semibold text-[#4A2F1D]";

    view! {
        <div class="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
            <div
                on:click=move |_| on_close.run(())
                class="mt-anim-fade-in fixed inset-0 bg-[#2E1C11]/60"
            />

            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="event-modal-title"
                class="mt-anim-scale-in relative z-10 flex max-h-[94dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-[16px] border border-[#DFCCB2] bg-[#FFFFFF] text-[#2E1C11] shadow-[0_24px_60px_rgba(46,28,17,0.3)] sm:max-h-[90vh] sm:rounded-[14px]"
            >
                <div class="relative shrink-0 border-b border-[#EFE3CE] bg-[#FAF6EF] px-5 py-4 sm:px-6">
                    <button
                        type="button"
                        on:click=move |_| on_close.run(())
                        aria-label="Close"
                        class="ui-transition absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-[8px] border border-[#D9C7AC] bg-[#FFFFFF] text-[#5C3D2E] hover:border-[#7A1620] hover:text-[#7A1620] cursor-pointer"
                    >
                        <IconX class="h-4 w-4" />
                    </button>

                    <div class="pr-10">
                        <h2 id="event-modal-title" class="font-royal-serif text-[24px] font-bold leading-tight text-[#7A1620]">
                            {if is_editing { "Edit event" } else { "Add event" }}
                        </h2>
                        <p class="mt-0.5 text-[13px] text-[#6B4A35]">
                            "Updates the website and Excel/CSV files automatically."
                        </p>
                    </div>
                </div>

                <Show when=move || !error.get().is_empty()>
                    <div
                        role="alert"
                        class="mx-5 mt-3 flex shrink-0 items-center gap-2 rounded-[8px] border border-[#7A1620]/30 bg-[#FCEEEF] px-3 py-2 text-[13px] font-medium text-[#7A1620] sm:mx-6"
                    >
                        <IconAlertCircle class="h-4 w-4 shrink-0" />
                        <span>{move || error.get()}</span>
                    </div>
                </Show>

                <form on:submit=on_submit class="flex min-h-0 flex-1 flex-col">
                    <div class="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
                        <div class="space-y-3.5">
                            <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div>
                                    <label for="ev-name" class=label_cls>
                                        "Event name "
                                        <span class="text-[#9E1420]">"*"</span>
                                    </label>
                                    <input
                                        id="ev-name"
                                        type="text"
                                        prop:value=move || name.get()
                                        on:input=move |ev| {
                                            name.set(event_target_value(&ev));
                                            error.set(String::new());
                                        }
                                        placeholder="e.g. Curtain Call"
                                        required=true
                                        class=input_cls
                                    />
                                </div>
                                <div>
                                    <label for="ev-category" class=label_cls>
                                        "Category "
                                        <span class="text-[#9E1420]">"*"</span>
                                    </label>
                                    <input
                                        id="ev-category"
                                        type="text"
                                        prop:value=move || category.get()
                                        on:input=move |ev| category.set(event_target_value(&ev))
                                        placeholder="e.g. Drama, Quiz, Debate"
                                        required=true
                                        class=input_cls
                                    />
                                </div>
                            </div>

                            <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div>
                                    <label for="ev-date" class=label_cls>"Date"</label>
                                    <input id="ev-date" type="text" prop:value=move || date.get() on:input=move |ev| date.set(event_target_value(&ev)) placeholder="e.g. March 2027" class=input_cls />
                                </div>
                                <div>
                                    <label for="ev-time" class=label_cls>"Time"</label>
                                    <input id="ev-time" type="text" prop:value=move || time.get() on:input=move |ev| time.set(event_target_value(&ev)) placeholder="e.g. 10:00 AM" class=input_cls />
                                </div>
                            </div>

                            <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div>
                                    <label for="ev-venue" class=label_cls>"Venue"</label>
                                    <input id="ev-venue" type="text" prop:value=move || venue.get() on:input=move |ev| venue.set(event_target_value(&ev)) placeholder="e.g. Main Auditorium" class=input_cls />
                                </div>
                                <div>
                                    <label for="ev-maxSeats" class=label_cls>"Max seats"</label>
                                    <input id="ev-maxSeats" type="number" min="1" max="5000" prop:value=move || max_seats.get() on:input=move |ev| max_seats.set(event_target_value(&ev)) class=input_cls />
                                </div>
                            </div>

                            <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div>
                                    <label for="ev-teamType" class=label_cls>"Team size"</label>
                                    <input id="ev-teamType" type="text" prop:value=move || team_type.get() on:input=move |ev| team_type.set(event_target_value(&ev)) placeholder="Individual / Duo / Team of 4" class=input_cls />
                                </div>
                                <div>
                                    <label for="ev-prizePool" class=label_cls>"Prizes / awards"</label>
                                    <input id="ev-prizePool" type="text" prop:value=move || prize_pool.get() on:input=move |ev| prize_pool.set(event_target_value(&ev)) placeholder="Trophies + Certificates" class=input_cls />
                                </div>
                            </div>
                        </div>

                        <div class="space-y-3.5 border-t border-[#EFE3CE] pt-4">
                            <p class="text-[12px] font-bold uppercase tracking-wider text-[#7A5A46]">
                                "Optional details"
                            </p>

                            <div>
                                <label for="ev-tagline" class=label_cls>"Short tagline"</label>
                                <input id="ev-tagline" type="text" prop:value=move || tagline.get() on:input=move |ev| tagline.set(event_target_value(&ev)) placeholder="One-line summary shown on the event card" class=input_cls />
                            </div>

                            <div>
                                <label for="ev-description" class=label_cls>"Description"</label>
                                <textarea
                                    id="ev-description"
                                    rows="3"
                                    prop:value=move || description.get()
                                    on:input=move |ev| description.set(event_target_value(&ev))
                                    placeholder="Briefly explain what participants will do"
                                    class=input_cls
                                />
                            </div>

                            <div>
                                <label for="ev-rules" class=label_cls>
                                    "Rules "
                                    <span class="font-normal text-[#7A5A46]">"(one per line)"</span>
                                </label>
                                <textarea
                                    id="ev-rules"
                                    rows="3"
                                    prop:value=move || rules_text.get()
                                    on:input=move |ev| rules_text.set(event_target_value(&ev))
                                    placeholder="Bring your college ID card."
                                    class=input_cls
                                />
                            </div>

                            <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <div>
                                    <label for="ev-coordName" class=label_cls>"Coordinator name"</label>
                                    <input id="ev-coordName" type="text" prop:value=move || coord_name.get() on:input=move |ev| coord_name.set(event_target_value(&ev)) class=input_cls />
                                </div>
                                <div>
                                    <label for="ev-coordContact" class=label_cls>"Coordinator phone"</label>
                                    <input id="ev-coordContact" type="text" prop:value=move || coord_contact.get() on:input=move |ev| coord_contact.set(event_target_value(&ev)) placeholder="+91 98765 43210" class=input_cls />
                                </div>
                            </div>
                        </div>

                        <div class="rounded-[10px] border border-[#E8DAC5] bg-[#FAF6EF]">
                            <button
                                type="button"
                                on:click=move |_| show_advanced.update(|v| *v = !*v)
                                class="no-depth ui-transition flex w-full items-center justify-between gap-2 px-4 py-3 text-left text-[13px] font-semibold text-[#5C3D2E] hover:text-[#7A1620] cursor-pointer"
                            >
                                <span class="inline-flex items-center gap-2">
                                    <IconSparkles class="h-4 w-4 text-[#C9971C]" />
                                    <span>{move || format!("Excel/CSV columns ({} automatic)", live_schema.get().columns.len())}</span>
                                </span>
                                <Show
                                    when=move || show_advanced.get()
                                    fallback=|| view! { <IconChevronDown class="h-4 w-4 shrink-0" /> }
                                >
                                    <IconChevronUp class="h-4 w-4 shrink-0" />
                                </Show>
                            </button>

                            <Show when=move || show_advanced.get()>
                                <div class="space-y-3 border-t border-[#E8DAC5] px-4 py-3.5 text-[12px] text-[#5C3D2E]">
                                    <p>
                                        "Columns are picked automatically from your event details. To add custom ones, write "
                                        <code class="rounded border border-[#D4A017]/55 bg-[#FEF5D6] px-1.5 py-0.5 text-[11px] font-semibold text-[#6B4A06]">
                                            "Collect: Field 1, Field 2"
                                        </code>
                                        " in the description."
                                    </p>

                                    <div class="flex flex-wrap gap-1.5">
                                        {move || {
                                            live_schema
                                                .get()
                                                .columns
                                                .into_iter()
                                                .map(|col| {
                                                    let badge = group_badge_style(col.group);
                                                    view! {
                                                        <span
                                                            title=col.source
                                                            class=format!("rounded-[5px] border px-2 py-0.5 text-[11px] font-medium {badge}")
                                                        >
                                                            {col.label}
                                                        </span>
                                                    }
                                                })
                                                .collect_view()
                                        }}
                                    </div>

                                    <div class="flex flex-wrap gap-2 text-[11px] text-[#7A5A46]">
                                        <span class="font-mono">{move || live_schema.get().excel_filename}</span>
                                        <span>"·"</span>
                                        <span class="font-mono">{move || live_schema.get().csv_filename}</span>
                                    </div>
                                </div>
                            </Show>
                        </div>
                    </div>

                    <div class="flex shrink-0 flex-col-reverse items-stretch justify-between gap-2.5 border-t border-[#EFE3CE] bg-[#FAF6EF] px-5 pt-3 pb-[max(0.875rem,env(safe-area-inset-bottom))] sm:flex-row sm:items-center sm:px-6 sm:py-3.5">
                        <div>
                            {is_editing.then(|| view! {
                                <button
                                    type="button"
                                    on:click=move |_| on_delete_request.run(event_for_delete.clone())
                                    class="ui-transition inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-[8px] px-3 py-2 text-[13px] font-semibold text-[#7A1620] hover:bg-[#FCEEEF] sm:min-h-0 sm:w-auto cursor-pointer"
                                >
                                    <IconTrash2 class="h-4 w-4" />
                                    <span>"Delete event"</span>
                                </button>
                            })}
                        </div>

                        <div class="grid grid-cols-2 items-center gap-2.5 sm:flex">
                            <button
                                type="button"
                                on:click=move |_| on_close.run(())
                                class="ui-transition min-h-[42px] rounded-[8px] border border-[#D9C7AC] bg-[#FFFFFF] px-4 py-2 text-[14px] font-semibold text-[#5C3D2E] hover:border-[#5C3D2E] hover:text-[#2E1C11] sm:min-h-0 cursor-pointer"
                            >
                                "Cancel"
                            </button>
                            <button
                                type="submit"
                                disabled=move || saving.get()
                                class="ui-transition inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[8px] bg-[#7A1620] px-5 py-2 text-[14px] font-semibold text-[#FFFFFF] hover:bg-[#961D29] disabled:opacity-60 sm:min-h-0 cursor-pointer"
                            >
                                <Show
                                    when=move || saving.get()
                                    fallback=move || view! {
                                        <IconSave class="h-4 w-4" />
                                        <span>{if is_editing { "Save changes" } else { "Add event" }}</span>
                                    }
                                >
                                    <IconLoader2 class="h-4 w-4 animate-spin" />
                                    <span>"Saving..."</span>
                                </Show>
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    }
}
