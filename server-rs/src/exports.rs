use crate::schema::{
    derive_event_sheet_schema, format_team_type_label, is_team_event_type, slugify_event_name,
    CustomColumnMeta, EventSheetSchema,
};
use chrono::{DateTime, FixedOffset, Utc};
use serde::{Deserialize, Serialize};
use std::collections::{HashMap, HashSet};
use std::path::{Path, PathBuf};
use tokio::fs;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EventRecord {
    pub id: String,
    #[serde(rename = "eventNumber")]
    pub event_number: u32,
    pub name: String,
    #[serde(default)]
    pub category: String,
    #[serde(default)]
    pub tagline: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub date: String,
    #[serde(default)]
    pub time: String,
    #[serde(default)]
    pub venue: String,
    #[serde(rename = "teamType", default)]
    pub team_type: String,
    #[serde(rename = "maxSeats", default = "default_max_seats")]
    pub max_seats: u32,
    #[serde(rename = "prizePool", default)]
    pub prize_pool: String,
    #[serde(default)]
    pub rules: Vec<String>,
    #[serde(rename = "coordinatorName", default)]
    pub coordinator_name: String,
    #[serde(rename = "coordinatorContact", default)]
    pub coordinator_contact: String,
}

fn default_max_seats() -> u32 {
    50
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RegistrationRecord {
    pub id: String,
    #[serde(rename = "ticketId")]
    pub ticket_id: String,
    #[serde(rename = "fullName")]
    pub full_name: String,
    #[serde(default)]
    pub gender: String,
    pub email: String,
    #[serde(default)]
    pub phone: String,
    #[serde(default)]
    pub college: String,
    #[serde(rename = "studyLevel", default)]
    pub study_level: String,
    #[serde(rename = "yearOrRole", default)]
    pub year_or_role: String,
    #[serde(default)]
    pub department: String,
    #[serde(default)]
    pub events: Vec<String>,
    #[serde(rename = "teamName", default)]
    pub team_name: String,
    #[serde(rename = "teamMembers", default)]
    pub team_members: Vec<String>,
    #[serde(rename = "acceptedRules", default)]
    pub accepted_rules: bool,
    #[serde(rename = "registeredAt", default)]
    pub registered_at: String,
    #[serde(default = "default_status")]
    pub status: String,
}

fn default_status() -> String {
    "Confirmed".to_string()
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ManifestEntry {
    #[serde(rename = "eventId")]
    pub event_id: String,
    #[serde(rename = "eventNumber")]
    pub event_number: u32,
    #[serde(rename = "eventName")]
    pub event_name: String,
    #[serde(rename = "csvFilename")]
    pub csv_filename: String,
    #[serde(rename = "excelFilename")]
    pub excel_filename: String,
    #[serde(rename = "detectedTags")]
    pub detected_tags: Vec<String>,
    #[serde(rename = "customColumnCount")]
    pub custom_column_count: usize,
    #[serde(rename = "columnLabels")]
    pub column_labels: Vec<String>,
    #[serde(rename = "updatedAt")]
    pub updated_at: String,
}

#[derive(Debug, Clone, Serialize)]
pub struct ExportSheetMeta {
    pub slug: String,
    #[serde(rename = "csvFilename")]
    pub csv_filename: String,
    #[serde(rename = "excelFilename")]
    pub excel_filename: String,
    #[serde(rename = "detectedTags")]
    pub detected_tags: Vec<String>,
    #[serde(rename = "customColumns")]
    pub custom_columns: Vec<CustomColumnMeta>,
    #[serde(rename = "columnLabels")]
    pub column_labels: Vec<String>,
    #[serde(rename = "totalColumns")]
    pub total_columns: usize,
    #[serde(rename = "updatedAt")]
    pub updated_at: Option<String>,
    #[serde(rename = "csvUrl")]
    pub csv_url: String,
    #[serde(rename = "excelUrl")]
    pub excel_url: String,
}

pub struct SingleEventExportPayload {
    pub schema: EventSheetSchema,
    pub csv_content: String,
    pub excel_content: String,
    pub export_sheet: ExportSheetMeta,
}

pub fn infer_study_level(year_or_role: &str, explicit_level: &str) -> String {
    let explicit = explicit_level.trim().to_uppercase();
    if explicit == "UG" || explicit == "PG" {
        return explicit;
    }
    if explicit == "RESEARCH" {
        return "Research".to_string();
    }
    let text = year_or_role.to_lowercase();
    if text.contains("pg") || text.contains("postgraduate") {
        "PG".to_string()
    } else if text.contains("ug") || text.contains("undergraduate") {
        "UG".to_string()
    } else if text.contains("research") || text.contains("ph.d") || text.contains("phd") {
        "Research".to_string()
    } else {
        String::new()
    }
}

pub fn normalize_gender(value: &str) -> String {
    match value.trim().to_uppercase().as_str() {
        "M" | "MALE" => "M".to_string(),
        "F" | "FEMALE" => "F".to_string(),
        _ => String::new(),
    }
}

pub fn escape_csv_cell(value: &str, is_phone: bool) -> String {
    let mut s = value.replace("\r\n", " ").replace(['\r', '\n'], " ");
    if is_phone && (s.starts_with('+') || s.starts_with('-') || s.starts_with('=')) {
        s = format!(" {s}");
    } else if s.starts_with('=') || s.starts_with('@') {
        s = format!("'{s}");
    }
    format!("\"{}\"", s.replace('"', "\"\""))
}

pub fn csv_row(cells: &[(&str, bool)]) -> String {
    cells
        .iter()
        .map(|(v, is_phone)| escape_csv_cell(v, *is_phone))
        .collect::<Vec<_>>()
        .join(",")
}

pub fn csv_plain_row(cells: &[String]) -> String {
    cells
        .iter()
        .map(|v| escape_csv_cell(v, false))
        .collect::<Vec<_>>()
        .join(",")
}

pub fn escape_html(value: &str) -> String {
    value
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}

fn ist_offset() -> FixedOffset {
    FixedOffset::east_opt(5 * 3600 + 30 * 60).unwrap()
}

fn format_ist_date_time(iso: &str) -> (String, String) {
    if let Ok(dt) = DateTime::parse_from_rfc3339(iso) {
        let ist = dt.with_timezone(&ist_offset());
        return (
            ist.format("%d %b %Y").to_string(),
            ist.format("%I:%M %p").to_string().to_lowercase(),
        );
    }
    ("—".to_string(), "—".to_string())
}

fn now_ist_strings() -> (String, String, String, String) {
    let now_utc = Utc::now();
    let ist = now_utc.with_timezone(&ist_offset());
    (
        now_utc.to_rfc3339_opts(chrono::SecondsFormat::Millis, true),
        ist.format("%Y-%m-%d").to_string(),
        ist.format("%d %b %Y").to_string(),
        ist.format("%I:%M %p").to_string().to_lowercase(),
    )
}

pub fn build_event_export_sheet_meta(
    event: &EventRecord,
    manifest_entry: Option<&ManifestEntry>,
    include_college: bool,
) -> ExportSheetMeta {
    let schema = derive_event_sheet_schema(
        event.event_number,
        &event.name,
        &event.category,
        &event.tagline,
        &event.description,
        &event.team_type,
        &event.rules,
        include_college,
    );
    ExportSheetMeta {
        slug: schema.slug,
        csv_filename: manifest_entry
            .map(|m| m.csv_filename.clone())
            .unwrap_or(schema.csv_filename),
        excel_filename: manifest_entry
            .map(|m| m.excel_filename.clone())
            .unwrap_or(schema.excel_filename),
        detected_tags: schema.detected_tags,
        custom_columns: schema.custom_columns,
        column_labels: schema.columns.iter().map(|c| c.label.clone()).collect(),
        total_columns: schema.columns.len(),
        updated_at: manifest_entry.map(|m| m.updated_at.clone()),
        csv_url: format!("/api/events/{}/export/csv", event.id),
        excel_url: format!("/api/events/{}/export/excel", event.id),
    }
}

pub fn build_single_event_export_payload(
    event: &EventRecord,
    registrations: &[RegistrationRecord],
) -> (SingleEventExportPayload, ManifestEntry) {
    let event_regs: Vec<&RegistrationRecord> = registrations
        .iter()
        .filter(|r| r.events.iter().any(|id| id == &event.id))
        .collect();

    let include_college = event_regs.iter().any(|r| !r.college.trim().is_empty());
    let schema = derive_event_sheet_schema(
        event.event_number,
        &event.name,
        &event.category,
        &event.tagline,
        &event.description,
        &event.team_type,
        &event.rules,
        include_college,
    );

    let mut male_count = 0usize;
    let mut female_count = 0usize;
    let mut ug_count = 0usize;
    let mut pg_count = 0usize;
    let mut total_headcount = 0usize;

    let mut formatted_rows: Vec<HashMap<&str, String>> = Vec::with_capacity(event_regs.len());
    for (idx, r) in event_regs.iter().enumerate() {
        let gender = normalize_gender(&r.gender);
        if gender == "M" {
            male_count += 1;
        } else if gender == "F" {
            female_count += 1;
        }
        let study_level = infer_study_level(&r.year_or_role, &r.study_level);
        if study_level == "UG" {
            ug_count += 1;
        } else if study_level == "PG" {
            pg_count += 1;
        }

        let teammates_list: Vec<&str> = r
            .team_members
            .iter()
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .collect();
        let team_size = 1 + teammates_list.len();
        total_headcount += team_size;
        let (reg_date, reg_time) = format_ist_date_time(&r.registered_at);

        let mut map = HashMap::new();
        map.insert("sNo", (idx + 1).to_string());
        map.insert("ticketId", non_empty_or(&r.ticket_id, "—"));
        map.insert("fullName", non_empty_or(&r.full_name, "—"));
        map.insert("gender", non_empty_or(&gender, "—"));
        map.insert("email", non_empty_or(&r.email, "—"));
        map.insert("phone", non_empty_or(&r.phone, "—"));
        map.insert("college", non_empty_or(&r.college, "—"));
        map.insert("studyLevel", non_empty_or(&study_level, "—"));
        map.insert("yearOrRole", non_empty_or(&r.year_or_role, "—"));
        map.insert("department", non_empty_or(&r.department, "—"));
        map.insert("teamName", non_empty_or(&r.team_name, "—"));
        map.insert(
            "teammates",
            if teammates_list.is_empty() {
                "—".to_string()
            } else {
                teammates_list.join(" | ")
            },
        );
        map.insert("teamSize", team_size.to_string());
        map.insert("regDate", reg_date);
        map.insert("regTime", reg_time);
        map.insert("status", non_empty_or(&r.status, "Confirmed"));
        formatted_rows.push(map);
    }

    let max_seats = event.max_seats.max(1);
    let registered = formatted_rows.len();
    let seats_left = max_seats.saturating_sub(registered as u32);
    let fill_pct = ((registered as f64 / max_seats as f64) * 100.0)
        .round()
        .clamp(0.0, 100.0) as u32;
    let event_status = if registered as u32 >= max_seats {
        "Sold Out"
    } else if fill_pct >= 80 {
        "Filling Fast"
    } else {
        "Open"
    };

    let (generated_at, _, generated_date_str, generated_time_str) = now_ist_strings();
    let event_num_str = format!("{:02}", event.event_number.max(1));
    let team_format_label = format_team_type_label(&event.team_type);
    let rules_text = if event.rules.is_empty() {
        "Not specified".to_string()
    } else {
        event.rules.join(" | ")
    };
    let coord_parts: Vec<&str> = [event.coordinator_name.as_str(), event.coordinator_contact.as_str()]
        .into_iter()
        .filter(|s| !s.trim().is_empty())
        .collect();
    let coordinator_display = if coord_parts.is_empty() {
        "Not specified".to_string()
    } else {
        coord_parts.join(" — ")
    };
    let custom_labels: Vec<&str> = schema.custom_columns.iter().map(|c| c.label.as_str()).collect();
    let tailored_note = if schema.detected_tags.is_empty() {
        "Standard delegate & event-day check-in sheet".to_string()
    } else if custom_labels.is_empty() {
        schema.detected_tags.join(", ")
    } else {
        format!(
            "{} (Added: {})",
            schema.detected_tags.join(", "),
            custom_labels.join(", ")
        )
    };
    let category = non_empty_or(&event.category, "General");
    let tagline = non_empty_or(&event.tagline, "—");
    let desc = non_empty_or(&event.description, "No description provided yet.");
    let schedule = format!(
        "{} · {}",
        non_empty_or(&event.date, "March 2027"),
        non_empty_or(&event.time, "10:00 AM")
    );
    let venue = non_empty_or(&event.venue, "KASC Campus, Coimbatore");
    let awards = non_empty_or(&event.prize_pool, "Trophies + Certificates");
    let last_synced = format!("{generated_date_str} {generated_time_str}");

    // ---- CSV ----
    let mut csv_lines = Vec::new();
    csv_lines.push(csv_plain_row(&[format!(
        "═══ MIDAS TOUCH '27 — EVENT {event_num_str}: {} ═══",
        event.name
    )]));
    csv_lines.push(csv_plain_row(&[
        "Kongunadu Arts and Science College (Autonomous), Coimbatore – 641 029".to_string(),
    ]));
    csv_lines.push(String::new());
    csv_lines.push(csv_plain_row(&["── EVENT DETAILS & DESCRIPTION ──".to_string()]));
    csv_lines.push(csv_plain_row(&[
        "Event No.".to_string(),
        event_num_str.clone(),
        "Event Name".to_string(),
        event.name.clone(),
        "Category".to_string(),
        category.clone(),
    ]));
    csv_lines.push(csv_plain_row(&[
        "Tagline".to_string(),
        tagline.clone(),
        "Team Format".to_string(),
        team_format_label.clone(),
        "Status".to_string(),
        event_status.to_string(),
    ]));
    csv_lines.push(csv_plain_row(&["Description".to_string(), desc.clone()]));
    csv_lines.push(csv_plain_row(&[
        "Schedule".to_string(),
        schedule.clone(),
        "Venue".to_string(),
        venue.clone(),
        "Awards".to_string(),
        awards.clone(),
    ]));
    csv_lines.push(csv_plain_row(&["Rules & Guidelines".to_string(), rules_text.clone()]));
    csv_lines.push(csv_plain_row(&[
        "Coordinator".to_string(),
        coordinator_display.clone(),
        "Last Synced".to_string(),
        last_synced.clone(),
    ]));
    csv_lines.push(csv_plain_row(&[
        "Tailored Sheet Columns".to_string(),
        tailored_note.clone(),
    ]));
    csv_lines.push(String::new());
    csv_lines.push(csv_plain_row(&["── EVENT REGISTRATION SUMMARY ──".to_string()]));
    csv_lines.push(csv_plain_row(&[
        "Registered".to_string(),
        "Total Headcount".to_string(),
        "Max Seats".to_string(),
        "Seats Left".to_string(),
        "Fill %".to_string(),
        "Male (M)".to_string(),
        "Female (F)".to_string(),
        "UG".to_string(),
        "PG".to_string(),
    ]));
    csv_lines.push(csv_plain_row(&[
        registered.to_string(),
        total_headcount.to_string(),
        max_seats.to_string(),
        seats_left.to_string(),
        format!("{fill_pct}%"),
        male_count.to_string(),
        female_count.to_string(),
        ug_count.to_string(),
        pg_count.to_string(),
    ]));
    csv_lines.push(String::new());
    csv_lines.push(csv_plain_row(&[format!(
        "── {} — DELEGATE & EVENT-DAY ROSTER ──",
        event.name.to_uppercase()
    )]));
    csv_lines.push(csv_plain_row(
        &schema.columns.iter().map(|c| c.label.clone()).collect::<Vec<_>>(),
    ));

    if formatted_rows.is_empty() {
        let mut empty = vec![String::new(); schema.columns.len()];
        if !empty.is_empty() {
            empty[0] = "—".to_string();
        }
        if empty.len() > 2 {
            empty[2] = "No registrations yet — ready for event-day entries.".to_string();
        }
        csv_lines.push(csv_plain_row(&empty));
    } else {
        for r in &formatted_rows {
            let cells: Vec<(&str, bool)> = schema
                .columns
                .iter()
                .map(|c| {
                    if c.is_blank {
                        ("", false)
                    } else {
                        (r.get(c.key.as_str()).map(|s| s.as_str()).unwrap_or(""), c.is_phone)
                    }
                })
                .collect();
            csv_lines.push(csv_row(&cells));
        }
    }
    let csv_content = format!("\u{FEFF}{}", csv_lines.join("\r\n"));

    // ---- Styled Excel (.xls) ----
    let col_count = schema.columns.len();
    let header_row = schema
        .columns
        .iter()
        .map(|c| {
            let cls = match c.group.as_str() {
                "team" => "th-navy",
                "custom" => "th-emerald",
                "organizer" => "th-gold",
                _ => "th-crimson",
            };
            format!("<th class=\"{cls}\">{}</th>", escape_html(&c.label))
        })
        .collect::<String>();

    let body_rows = if formatted_rows.is_empty() {
        format!(
            "<tr class=\"row-even\"><td colspan=\"{col_count}\" class=\"legend-note\">No registrations yet — columns are tailored from the event description and ready for incoming delegates and event-day judging.</td></tr>"
        )
    } else {
        formatted_rows
            .iter()
            .enumerate()
            .map(|(i, r)| {
                let row_cls = if i % 2 == 0 { "row-even" } else { "row-odd" };
                let tds = schema
                    .columns
                    .iter()
                    .map(|c| {
                        if c.is_blank {
                            return "<td></td>".to_string();
                        }
                        let raw = r.get(c.key.as_str()).map(|s| s.as_str()).unwrap_or("");
                        let mut classes = Vec::new();
                        if c.is_center {
                            classes.push("num");
                        }
                        if c.is_text {
                            classes.push("text-cell");
                        }
                        let cls_attr = if classes.is_empty() {
                            String::new()
                        } else {
                            format!(" class=\"{}\"", classes.join(" "))
                        };
                        let escaped = escape_html(raw);
                        if c.key == "fullName" || c.key == "ticketId" {
                            format!("<td{cls_attr}><b>{escaped}</b></td>")
                        } else {
                            format!("<td{cls_attr}>{escaped}</td>")
                        }
                    })
                    .collect::<String>();
                format!("<tr class=\"{row_cls}\">{tds}</tr>")
            })
            .collect::<String>()
    };

    let excel_html = format!(
        r#"<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
<head>
  <meta charset="UTF-8" />
  <style>
    body {{ font-family: Calibri, 'Segoe UI', Arial, sans-serif; color: #241914; }}
    table {{ border-collapse: collapse; margin-bottom: 16px; }}
    th, td {{ border: 1px solid #C8B58D; padding: 7px 10px; font-size: 11pt; vertical-align: middle; }}
    .banner {{ background: #7A1620; color: #FAF1DC; font-size: 15pt; font-weight: 700; text-align: left; padding: 12px 14px; border: 1px solid #C9A24A; }}
    .subbanner {{ background: #EFE3CA; color: #3C2B1E; font-size: 10.5pt; font-weight: 600; }}
    .section-title {{ background: #5A3925; color: #F5EEDB; font-size: 11pt; font-weight: 700; padding: 7px 10px; }}
    .meta-key {{ background: #F5ECDA; color: #3C2B1E; font-weight: 700; width: 150px; }}
    .meta-val {{ background: #FFFFFF; color: #241914; }}
    .th-crimson {{ background: #7A1620; color: #FAF1DC; font-weight: 700; white-space: nowrap; }}
    .th-navy {{ background: #5A3925; color: #F5EEDB; font-weight: 700; white-space: nowrap; }}
    .th-emerald {{ background: #D4A017; color: #2E1C11; font-weight: 700; white-space: nowrap; }}
    .th-gold {{ background: #F4D160; color: #2E1C11; font-weight: 700; white-space: nowrap; }}
    .row-even {{ background: #FFFFFF; }}
    .row-odd {{ background: #FAF6EF; }}
    .num {{ text-align: center; }}
    .text-cell {{ mso-number-format: "\@"; }}
    .legend-note {{ font-size: 9.5pt; color: #5C3D2E; background: #FAF6EF; }}
  </style>
</head>
<body>
  <table>
    <tr><td colspan="{col_count}" class="banner">MIDAS TOUCH '27 — EVENT {event_num_str}: {ev_name}</td></tr>
    <tr><td colspan="{col_count}" class="subbanner">Kongunadu Arts and Science College (Autonomous), Coimbatore – 641 029 &nbsp;|&nbsp; Category: {cat} &nbsp;|&nbsp; Last Synced: {synced}</td></tr>
  </table>
  <table>
    <tr><td colspan="6" class="section-title">EVENT PROFILE &amp; DESCRIPTION</td></tr>
    <tr>
      <td class="meta-key">Event Name</td><td class="meta-val"><b>{ev_name}</b></td>
      <td class="meta-key">Category</td><td class="meta-val">{cat}</td>
      <td class="meta-key">Team Format</td><td class="meta-val">{team_fmt}</td>
    </tr>
    <tr>
      <td class="meta-key">Tagline</td><td class="meta-val" colspan="3">{tag_esc}</td>
      <td class="meta-key">Status</td><td class="meta-val"><b>{event_status}</b></td>
    </tr>
    <tr>
      <td class="meta-key">Description</td><td class="meta-val" colspan="5">{desc_esc}</td>
    </tr>
    <tr>
      <td class="meta-key">Schedule</td><td class="meta-val">{sched_esc}</td>
      <td class="meta-key">Venue</td><td class="meta-val">{venue_esc}</td>
      <td class="meta-key">Awards</td><td class="meta-val">{awards_esc}</td>
    </tr>
    <tr>
      <td class="meta-key">Rules &amp; Guidelines</td><td class="meta-val" colspan="5">{rules_esc}</td>
    </tr>
    <tr>
      <td class="meta-key">Coordinator</td><td class="meta-val" colspan="2">{coord_esc}</td>
      <td class="meta-key">Tailored Sheet Fields</td><td class="meta-val" colspan="2">{note_esc}</td>
    </tr>
  </table>
  <table>
    <tr><td colspan="9" class="section-title">REGISTRATION &amp; CAPACITY SUMMARY</td></tr>
    <tr>
      <th class="th-gold">Registered</th><th class="th-gold">Total Headcount</th><th class="th-gold">Max Seats</th>
      <th class="th-gold">Seats Left</th><th class="th-gold">Fill %</th><th class="th-gold">Male (M)</th>
      <th class="th-gold">Female (F)</th><th class="th-gold">UG</th><th class="th-gold">PG</th>
    </tr>
    <tr class="row-odd">
      <td class="num"><b>{registered}</b></td><td class="num"><b>{total_headcount}</b></td><td class="num">{max_seats}</td>
      <td class="num">{seats_left}</td><td class="num">{fill_pct}%</td><td class="num">{male_count}</td>
      <td class="num">{female_count}</td><td class="num">{ug_count}</td><td class="num">{pg_count}</td>
    </tr>
  </table>
  <table>
    <tr><td colspan="{col_count}" class="section-title">EVENT-SPECIFIC ROSTER ({registered} REGISTERED)</td></tr>
    <tr>{header_row}</tr>
    {body_rows}
  </table>
</body>
</html>"#,
        ev_name = escape_html(&event.name),
        cat = escape_html(&category),
        synced = escape_html(&last_synced),
        team_fmt = escape_html(&team_format_label),
        tag_esc = escape_html(&tagline),
        desc_esc = escape_html(&desc),
        sched_esc = escape_html(&schedule),
        venue_esc = escape_html(&venue),
        awards_esc = escape_html(&awards),
        rules_esc = escape_html(&rules_text),
        coord_esc = escape_html(&coordinator_display),
        note_esc = escape_html(&tailored_note),
    );

    let manifest_entry = ManifestEntry {
        event_id: event.id.clone(),
        event_number: event.event_number,
        event_name: event.name.clone(),
        csv_filename: schema.csv_filename.clone(),
        excel_filename: schema.excel_filename.clone(),
        detected_tags: schema.detected_tags.clone(),
        custom_column_count: schema.custom_columns.len(),
        column_labels: schema.columns.iter().map(|c| c.label.clone()).collect(),
        updated_at: generated_at,
    };

    let export_sheet = build_event_export_sheet_meta(event, Some(&manifest_entry), include_college);

    (
        SingleEventExportPayload {
            schema,
            csv_content,
            excel_content: format!("\u{FEFF}{excel_html}"),
            export_sheet,
        },
        manifest_entry,
    )
}

pub fn build_master_exports(
    events: &[EventRecord],
    registrations: &[RegistrationRecord],
    event_id: Option<&str>,
    search: Option<&str>,
) -> (String, String, String, String) {
    let event_map: HashMap<&str, &EventRecord> =
        events.iter().map(|e| (e.id.as_str(), e)).collect();

    let mut filtered: Vec<&RegistrationRecord> = registrations.iter().collect();
    let mut scope_label = "All Events".to_string();
    let mut filename_slug = String::new();

    if let Some(eid) = event_id {
        if !eid.is_empty() && eid != "all" {
            filtered.retain(|r| r.events.iter().any(|x| x == eid));
            if let Some(ev) = event_map.get(eid) {
                scope_label = format!("Event {:02}: {}", ev.event_number.max(1), ev.name);
                filename_slug = format!("-{}", slugify_event_name(&ev.name));
            }
        }
    }

    if let Some(s) = search {
        let q = s.trim().to_lowercase();
        if !q.is_empty() {
            filtered.retain(|r| {
                r.full_name.to_lowercase().contains(&q)
                    || r.email.to_lowercase().contains(&q)
                    || r.phone.to_lowercase().contains(&q)
                    || r.college.to_lowercase().contains(&q)
                    || r.department.to_lowercase().contains(&q)
                    || r.year_or_role.to_lowercase().contains(&q)
                    || r.gender.to_lowercase().contains(&q)
                    || r.ticket_id.to_lowercase().contains(&q)
                    || r.team_name.to_lowercase().contains(&q)
                    || r.team_members.iter().any(|m| m.to_lowercase().contains(&q))
            });
            scope_label = format!("{scope_label} (Search: \"{}\")", s.trim());
        }
    }

    let unique_colleges: HashSet<String> = filtered
        .iter()
        .map(|r| r.college.trim().to_lowercase())
        .filter(|s| !s.is_empty())
        .collect();

    let mut ug_count = 0usize;
    let mut pg_count = 0usize;
    let mut male_count = 0usize;
    let mut female_count = 0usize;
    let mut total_headcount = 0usize;
    let mut event_counts: HashMap<&str, usize> = HashMap::new();

    let mut rows = Vec::with_capacity(filtered.len());
    for (idx, r) in filtered.iter().enumerate() {
        let lvl = infer_study_level(&r.year_or_role, &r.study_level);
        if lvl == "UG" {
            ug_count += 1;
        } else if lvl == "PG" {
            pg_count += 1;
        }
        let gender = normalize_gender(&r.gender);
        if gender == "M" {
            male_count += 1;
        } else if gender == "F" {
            female_count += 1;
        }
        let teammates: Vec<&str> = r
            .team_members
            .iter()
            .map(|s| s.trim())
            .filter(|s| !s.is_empty())
            .collect();
        let team_size = 1 + teammates.len();
        total_headcount += team_size;

        let reg_events: Vec<&&EventRecord> =
            r.events.iter().filter_map(|id| event_map.get(id.as_str())).collect();
        let has_team = !r.team_name.trim().is_empty()
            || !teammates.is_empty()
            || reg_events.iter().any(|ev| is_team_event_type(&ev.team_type));

        for ev_id in &r.events {
            *event_counts.entry(ev_id.as_str()).or_insert(0) += 1;
        }

        let (reg_date, reg_time) = format_ist_date_time(&r.registered_at);
        let event_names = r
            .events
            .iter()
            .map(|id| event_map.get(id.as_str()).map(|e| e.name.as_str()).unwrap_or(id.as_str()))
            .collect::<Vec<_>>()
            .join(" | ");

        rows.push((
            idx + 1,
            non_empty_or(&r.ticket_id, "—"),
            non_empty_or(&r.full_name, "—"),
            non_empty_or(&gender, "—"),
            non_empty_or(&r.email, "—"),
            non_empty_or(&r.phone, "—"),
            non_empty_or(&r.college, "—"),
            non_empty_or(&lvl, "—"),
            non_empty_or(&r.year_or_role, "—"),
            non_empty_or(&r.department, "—"),
            r.events.len(),
            non_empty_or(&event_names, "—"),
            if has_team { "Team" } else { "Individual" },
            non_empty_or(&r.team_name, "—"),
            if teammates.is_empty() {
                "—".to_string()
            } else {
                teammates.join(" | ")
            },
            team_size,
            reg_date,
            reg_time,
            non_empty_or(&r.status, "Confirmed"),
        ));
    }

    let (_, iso_date, gen_date, gen_time) = now_ist_strings();
    let mut csv_lines = Vec::new();
    csv_lines.push(csv_plain_row(&[
        "═══ MIDAS TOUCH '27 — OFFICIAL DELEGATE REGISTRATION REPORT ═══".to_string(),
    ]));
    csv_lines.push(csv_plain_row(&[
        "Kongunadu Arts and Science College (Autonomous), Coimbatore – 641 029, Tamil Nadu, India"
            .to_string(),
    ]));
    csv_lines.push(csv_plain_row(&[
        "Generated Date".to_string(),
        gen_date.clone(),
        "Generated Time".to_string(),
        gen_time.clone(),
        "Filter Scope".to_string(),
        scope_label.clone(),
        "Records Exported".to_string(),
        filtered.len().to_string(),
    ]));
    csv_lines.push(String::new());
    csv_lines.push(csv_plain_row(&["── EXECUTIVE SUMMARY ──".to_string()]));
    csv_lines.push(csv_plain_row(&[
        "Total Registrations".to_string(),
        "Total Participants".to_string(),
        "Unique Colleges".to_string(),
        "Male (M)".to_string(),
        "Female (F)".to_string(),
        "UG Delegates".to_string(),
        "PG Delegates".to_string(),
    ]));
    csv_lines.push(csv_plain_row(&[
        filtered.len().to_string(),
        total_headcount.to_string(),
        unique_colleges.len().to_string(),
        male_count.to_string(),
        female_count.to_string(),
        ug_count.to_string(),
        pg_count.to_string(),
    ]));
    csv_lines.push(String::new());

    if !events.is_empty() {
        csv_lines.push(csv_plain_row(&[
            "── EVENT-WISE CAPACITY & REGISTRATION SUMMARY ──".to_string(),
        ]));
        csv_lines.push(csv_plain_row(&[
            "Event No.".to_string(),
            "Event Name".to_string(),
            "Category".to_string(),
            "Team Format".to_string(),
            "Schedule".to_string(),
            "Venue".to_string(),
            "Registered".to_string(),
            "Max Seats".to_string(),
            "Seats Left".to_string(),
            "Fill %".to_string(),
            "Status".to_string(),
        ]));
        for ev in events {
            let count = *event_counts.get(ev.id.as_str()).unwrap_or(&0);
            let max = ev.max_seats.max(1);
            let left = max.saturating_sub(count as u32);
            let pct = ((count as f64 / max as f64) * 100.0).round().clamp(0.0, 100.0) as u32;
            let status = if count as u32 >= max {
                "Sold Out"
            } else if pct >= 80 {
                "Filling Fast"
            } else {
                "Open"
            };
            csv_lines.push(csv_plain_row(&[
                format!("{:02}", ev.event_number.max(1)),
                ev.name.clone(),
                ev.category.clone(),
                format_team_type_label(&ev.team_type),
                format!("{} · {}", non_empty_or(&ev.date, "March 2027"), non_empty_or(&ev.time, "10:00 AM")),
                non_empty_or(&ev.venue, "KASC Campus, Coimbatore"),
                count.to_string(),
                max.to_string(),
                left.to_string(),
                format!("{pct}%"),
                status.to_string(),
            ]));
        }
        csv_lines.push(String::new());
    }

    csv_lines.push(csv_plain_row(&["── REGISTERED DELEGATES ROSTER ──".to_string()]));
    csv_lines.push(csv_plain_row(&[
        "S.No".to_string(),
        "Pass ID".to_string(),
        "Delegate Name".to_string(),
        "Gender (M/F)".to_string(),
        "Email Address".to_string(),
        "Phone / WhatsApp".to_string(),
        "College / Institution".to_string(),
        "Program (UG / PG)".to_string(),
        "Year of Study".to_string(),
        "Department".to_string(),
        "Events Count".to_string(),
        "Registered Events".to_string(),
        "Participation Type".to_string(),
        "Team Name".to_string(),
        "Teammate Names".to_string(),
        "Total Team Size".to_string(),
        "Registration Date".to_string(),
        "Registration Time".to_string(),
        "Registration Status".to_string(),
    ]));

    if rows.is_empty() {
        csv_lines.push(csv_plain_row(&[
            "—".to_string(),
            "No registrations found for the selected filter.".to_string(),
        ]));
    } else {
        for r in &rows {
            csv_lines.push(csv_row(&[
                (&r.0.to_string(), false),
                (&r.1, false),
                (&r.2, false),
                (&r.3, false),
                (&r.4, false),
                (&r.5, true),
                (&r.6, false),
                (&r.7, false),
                (&r.8, false),
                (&r.9, false),
                (&r.10.to_string(), false),
                (&r.11, false),
                (r.12, false),
                (&r.13, false),
                (&r.14, false),
                (&r.15.to_string(), false),
                (&r.16, false),
                (&r.17, false),
                (&r.18, false),
            ]));
        }
    }

    let csv_out = format!("\u{FEFF}{}", csv_lines.join("\r\n"));

    let excel_rows = if rows.is_empty() {
        r#"<tr><td colspan="19" class="num">No registrations found for the selected filter.</td></tr>"#.to_string()
    } else {
        rows.iter()
            .enumerate()
            .map(|(i, r)| {
                let cls = if i % 2 == 0 { "row-even" } else { "row-odd" };
                format!(
                    "<tr class=\"{cls}\"><td class=\"num\">{}</td><td class=\"text-cell\"><b>{}</b></td><td><b>{}</b></td><td class=\"num\">{}</td><td>{}</td><td class=\"text-cell\">{}</td><td>{}</td><td class=\"num\">{}</td><td>{}</td><td>{}</td><td class=\"num\">{}</td><td>{}</td><td class=\"num\">{}</td><td>{}</td><td>{}</td><td class=\"num\">{}</td><td>{}</td><td>{}</td><td class=\"num\">{}</td></tr>",
                    r.0,
                    escape_html(&r.1),
                    escape_html(&r.2),
                    escape_html(&r.3),
                    escape_html(&r.4),
                    escape_html(&r.5),
                    escape_html(&r.6),
                    escape_html(&r.7),
                    escape_html(&r.8),
                    escape_html(&r.9),
                    r.10,
                    escape_html(&r.11),
                    escape_html(r.12),
                    escape_html(&r.13),
                    escape_html(&r.14),
                    r.15,
                    escape_html(&r.16),
                    escape_html(&r.17),
                    escape_html(&r.18),
                )
            })
            .collect::<String>()
    };

    let excel_html = format!(
        r#"<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">
<head><meta charset="UTF-8" />
<style>
  body {{ font-family: Calibri, 'Segoe UI', Arial, sans-serif; color: #241914; }}
  table {{ border-collapse: collapse; margin-bottom: 18px; }}
  th, td {{ border: 1px solid #C8B58D; padding: 7px 10px; font-size: 11pt; vertical-align: middle; }}
  .banner {{ background: #7A1620; color: #FAF1DC; font-size: 16pt; font-weight: 700; padding: 12px 14px; border: 1px solid #C9A24A; }}
  .subbanner {{ background: #EFE3CA; color: #3C2B1E; font-size: 10.5pt; font-weight: 600; }}
  .section-title {{ background: #5A3925; color: #F5EEDB; font-size: 11.5pt; font-weight: 700; padding: 8px 10px; }}
  .th-gold {{ background: #F4D160; color: #2E1C11; font-weight: 700; }}
  .th-crimson {{ background: #7A1620; color: #FAF1DC; font-weight: 700; white-space: nowrap; }}
  .row-even {{ background: #FFFFFF; }}
  .row-odd {{ background: #FAF6EF; }}
  .num {{ text-align: center; }}
  .text-cell {{ mso-number-format: "\@"; }}
</style></head>
<body>
  <table>
    <tr><td colspan="19" class="banner">MIDAS TOUCH '27 — OFFICIAL DELEGATE REGISTRATION REPORT</td></tr>
    <tr><td colspan="19" class="subbanner">Kongunadu Arts and Science College (Autonomous), Coimbatore – 641 029 &nbsp;|&nbsp; Generated: {gd} {gt} &nbsp;|&nbsp; Scope: {scope}</td></tr>
  </table>
  <table>
    <tr><td colspan="7" class="section-title">EXECUTIVE SUMMARY</td></tr>
    <tr>
      <th class="th-gold">Total Registrations</th><th class="th-gold">Total Participants</th><th class="th-gold">Unique Colleges</th>
      <th class="th-gold">Male (M)</th><th class="th-gold">Female (F)</th><th class="th-gold">UG Delegates</th><th class="th-gold">PG Delegates</th>
    </tr>
    <tr class="row-odd">
      <td class="num"><b>{tr_cnt}</b></td><td class="num"><b>{th_cnt}</b></td><td class="num"><b>{uc_cnt}</b></td>
      <td class="num">{male_count}</td><td class="num">{female_count}</td><td class="num">{ug_count}</td><td class="num">{pg_count}</td>
    </tr>
  </table>
  <table>
    <tr><td colspan="19" class="section-title">REGISTERED DELEGATES ROSTER ({tr_cnt})</td></tr>
    <tr>
      <th class="th-crimson">S.No</th><th class="th-crimson">Pass ID</th><th class="th-crimson">Delegate Name</th>
      <th class="th-crimson">Gender (M/F)</th><th class="th-crimson">Email Address</th><th class="th-crimson">Phone / WhatsApp</th>
      <th class="th-crimson">College / Institution</th><th class="th-crimson">Program (UG/PG)</th><th class="th-crimson">Year of Study</th>
      <th class="th-crimson">Department</th><th class="th-crimson">Events Count</th><th class="th-crimson">Registered Events</th>
      <th class="th-crimson">Participation Type</th><th class="th-crimson">Team Name</th><th class="th-crimson">Teammate Names</th>
      <th class="th-crimson">Team Size</th><th class="th-crimson">Reg. Date</th><th class="th-crimson">Reg. Time</th><th class="th-crimson">Reg. Status</th>
    </tr>
    {excel_rows}
  </table>
</body></html>"#,
        gd = escape_html(&gen_date),
        gt = escape_html(&gen_time),
        scope = escape_html(&scope_label),
        tr_cnt = filtered.len(),
        th_cnt = total_headcount,
        uc_cnt = unique_colleges.len(),
    );

    let csv_name = format!("Midas-Touch-27-Registrations{filename_slug}-{iso_date}.csv");
    let xls_name = format!("Midas-Touch-27-Report{filename_slug}-{iso_date}.xls");
    (csv_out, format!("\u{FEFF}{excel_html}"), csv_name, xls_name)
}

pub async fn safe_unlink_export(exports_dir: &Path, filename: &str) {
    let Some(name) = Path::new(filename).file_name().and_then(|s| s.to_str()) else {
        return;
    };
    if name.is_empty() || name == "." || name == ".." || name == "manifest.json" {
        return;
    }
    let _ = fs::remove_file(exports_dir.join(name)).await;
}

pub async fn read_manifest(manifest_path: &Path) -> HashMap<String, ManifestEntry> {
    match fs::read_to_string(manifest_path).await {
        Ok(raw) => serde_json::from_str(&raw).unwrap_or_default(),
        Err(_) => HashMap::new(),
    }
}

pub async fn write_manifest(exports_dir: &Path, manifest_path: &Path, map: &HashMap<String, ManifestEntry>) {
    let _ = fs::create_dir_all(exports_dir).await;
    if let Ok(json) = serde_json::to_string_pretty(map) {
        let _ = fs::write(manifest_path, json).await;
    }
}

pub fn export_file_path(exports_dir: &Path, filename: &str) -> PathBuf {
    let base = Path::new(filename)
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("export.csv");
    exports_dir.join(base)
}

fn non_empty_or(s: &str, fallback: &str) -> String {
    let trimmed = s.trim();
    if trimmed.is_empty() {
        fallback.to_string()
    } else {
        trimmed.to_string()
    }
}
