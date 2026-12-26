use regex::Regex;
use serde::{Deserialize, Serialize};
use std::collections::HashSet;
use std::sync::LazyLock;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ColumnDef {
    pub key: String,
    pub label: String,
    pub group: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source: Option<String>,
    #[serde(default)]
    pub is_center: bool,
    #[serde(default)]
    pub is_text: bool,
    #[serde(default)]
    pub is_phone: bool,
    #[serde(default)]
    pub is_blank: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CustomColumnMeta {
    pub key: String,
    pub label: String,
    pub source: String,
}

#[derive(Debug, Clone)]
pub struct EventSheetSchema {
    #[cfg_attr(not(test), allow(dead_code))]
    pub is_team: bool,
    pub slug: String,
    pub csv_filename: String,
    pub excel_filename: String,
    pub detected_tags: Vec<String>,
    pub columns: Vec<ColumnDef>,
    pub custom_columns: Vec<CustomColumnMeta>,
}

struct KeywordRule {
    key: &'static str,
    label: &'static str,
    tag: &'static str,
    source: &'static str,
    pattern: &'static LazyLock<Regex>,
}

static RE_NON_ALNUM: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"[^a-z0-9]+").unwrap());
static RE_DIGITS: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\d+").unwrap());
static RE_TEAM_DESC: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(team|duo|pair|trio|quartet|group|crew|squad|teammates?)\b").unwrap()
});
static RE_EXPLICIT_COLS: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)(?:fields|columns|details|track|collect|required info)\s*:\s*([^\n.;]+)")
        .unwrap()
});
static RE_EXPLICIT_SPLIT: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"[,/|]+").unwrap());
static RE_WS: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"\s+").unwrap());

static RE_TOPIC: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(theme|topic|title|script|play|drama|theatre|theater|monologue|act|scene|skit|story|poem|poetry|essay|debate|speech|oration|writing|verse|prose|elocution|mime)\b").unwrap()
});
static RE_CHAR: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(character|cast|role|persona|protagonist)\b").unwrap()
});
static RE_AV: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(audio|music|song|track|bgm|sound|mic|microphone|props?|stage|costume|attire|lighting|video|reel|film|short film|ppt|slides?|presentation|projector|screen|instrument)\b").unwrap()
});
static RE_TIME: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(duration|minutes?|mins?|seconds?|secs?|time limit|slot|timer)\b").unwrap()
});
static RE_SUB: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(submission|submit|link|drive|url|portfolio|github|repo|file|pdf|upload|design|poster|photo|photography|camera|artwork|canvas|sketch|painting|reel|short film)\b").unwrap()
});
static RE_LANG: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(language|tamil|english|hindi|french|malayalam|bilingual|medium)\b").unwrap()
});
static RE_ROUND: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(round|prelims?|preliminary|semi[- ]?final|finals?|level\s*\d)\b").unwrap()
});
static RE_QUIZ: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(quiz|trivia|buzz|rapid|question|code|coding|hack|debug|algorithm|prompt)\b").unwrap()
});
static RE_PERF: LazyLock<Regex> = LazyLock::new(|| {
    Regex::new(r"(?i)\b(dress|outfit|theme wear|ramp|fashion|runway|choreo|choreography|dance)\b").unwrap()
});

static KEYWORD_RULES: &[KeywordRule] = &[
    KeywordRule {
        key: "custom_topic",
        label: "Topic / Script / Piece Title",
        tag: "Topic / Script",
        source: "Keyword match (topic, drama, poem, speech, essay, etc.)",
        pattern: &RE_TOPIC,
    },
    KeywordRule {
        key: "custom_character",
        label: "Character / Role",
        tag: "Cast / Role",
        source: "Keyword match (character, cast, role, persona)",
        pattern: &RE_CHAR,
    },
    KeywordRule {
        key: "custom_av_props",
        label: "AV / Stage / Prop Needs",
        tag: "Stage / AV",
        source: "Keyword match (audio, music, stage, props, slides, video, etc.)",
        pattern: &RE_AV,
    },
    KeywordRule {
        key: "custom_time_slot",
        label: "Slot / Time Taken",
        tag: "Time Slot",
        source: "Keyword match (duration, minutes, time limit, slot)",
        pattern: &RE_TIME,
    },
    KeywordRule {
        key: "custom_submission",
        label: "Submission / Media Link",
        tag: "Submission Link",
        source: "Keyword match (submission, link, drive, portfolio, photo, poster, etc.)",
        pattern: &RE_SUB,
    },
    KeywordRule {
        key: "custom_language",
        label: "Language",
        tag: "Language",
        source: "Keyword match (language, Tamil, English, Hindi, etc.)",
        pattern: &RE_LANG,
    },
    KeywordRule {
        key: "custom_round_status",
        label: "Round / Prelims Status",
        tag: "Multi-Round",
        source: "Keyword match (round, prelims, semi-final, finals)",
        pattern: &RE_ROUND,
    },
    KeywordRule {
        key: "custom_prelims_score",
        label: "Prelims Score",
        tag: "Quiz / Challenge",
        source: "Keyword match (quiz, trivia, buzz, coding, hack, debug)",
        pattern: &RE_QUIZ,
    },
    KeywordRule {
        key: "custom_performance_theme",
        label: "Performance / Costume Theme",
        tag: "Performance Theme",
        source: "Keyword match (fashion, ramp, runway, dance, choreography)",
        pattern: &RE_PERF,
    },
];

pub fn is_team_event_type(team_type: &str) -> bool {
    let t = team_type.trim().to_lowercase();
    if t.is_empty() || t == "individual" || t == "individual only" || t == "solo" || t == "1" {
        return false;
    }
    if t.contains("team") || t.contains("duo") || t.contains("group") || t.contains("pair") {
        return true;
    }
    RE_DIGITS
        .find_iter(&t)
        .filter_map(|m| m.as_str().parse::<u32>().ok())
        .any(|n| n > 1)
}

pub fn format_team_type_label(team_type: &str) -> String {
    let raw = team_type.trim();
    if raw.is_empty() {
        return "Individual".to_string();
    }
    if raw.chars().all(|c| c.is_ascii_digit()) {
        if let Ok(n) = raw.parse::<u32>() {
            return if n > 1 {
                format!("Team of {n}")
            } else {
                "Individual".to_string()
            };
        }
    }
    raw.to_string()
}

pub fn slugify_event_name(name: &str) -> String {
    let lower = name.to_lowercase();
    let replaced = RE_NON_ALNUM.replace_all(&lower, "-");
    let trimmed = replaced.trim_matches('-');
    let sliced: String = trimmed.chars().take(48).collect();
    let clean = sliced.trim_end_matches('-');
    if clean.is_empty() {
        "event".to_string()
    } else {
        clean.to_string()
    }
}

fn extract_explicit_columns(description: &str) -> Vec<String> {
    let mut results = Vec::new();
    for cap in RE_EXPLICIT_COLS.captures_iter(description) {
        if let Some(m) = cap.get(1) {
            for part in RE_EXPLICIT_SPLIT.split(m.as_str()) {
                let collapsed = RE_WS.replace_all(part, " ").trim().to_string();
                if collapsed.len() >= 2 && collapsed.len() <= 40 {
                    results.push(collapsed);
                    if results.len() >= 8 {
                        return results;
                    }
                }
            }
        }
    }
    results
}

fn col(key: &str, label: &str, group: &str) -> ColumnDef {
    ColumnDef {
        key: key.to_string(),
        label: label.to_string(),
        group: group.to_string(),
        source: None,
        is_center: false,
        is_text: false,
        is_phone: false,
        is_blank: false,
    }
}

pub fn derive_event_sheet_schema(
    event_number: u32,
    name: &str,
    category: &str,
    tagline: &str,
    description: &str,
    team_type: &str,
    rules: &[String],
    include_college: bool,
) -> EventSheetSchema {
    let num = if event_number == 0 { 1 } else { event_number };
    let slug = format!("event-{num:02}-{}", slugify_event_name(name));
    let rules_joined = rules.join(" ");
    let context_text = format!("{name} {category} {tagline} {description} {rules_joined}");

    let is_team =
        is_team_event_type(team_type) || RE_TEAM_DESC.is_match(&format!("{description} {rules_joined}"));

    let mut columns = vec![
        ColumnDef { is_center: true, ..col("sNo", "S.No", "delegate") },
        ColumnDef { is_text: true, ..col("ticketId", "Pass ID", "delegate") },
        col("fullName", "Delegate Name", "delegate"),
        ColumnDef { is_center: true, ..col("gender", "Gender (M/F)", "delegate") },
        col("email", "Email Address", "delegate"),
        ColumnDef { is_phone: true, is_text: true, ..col("phone", "Phone / WhatsApp", "delegate") },
    ];

    if include_college {
        columns.push(col("college", "College / Institution", "delegate"));
    }

    columns.push(ColumnDef { is_center: true, ..col("studyLevel", "Program (UG/PG)", "delegate") });
    columns.push(col("yearOrRole", "Year of Study", "delegate"));
    columns.push(col("department", "Department", "delegate"));

    let mut detected_tags = Vec::new();
    let mut custom_columns = Vec::new();
    let mut seen_labels: HashSet<String> = columns.iter().map(|c| c.label.to_lowercase()).collect();

    if is_team {
        detected_tags.push("Team Event".to_string());
        for c in [
            col("teamName", "Team Name", "team"),
            col("teammates", "Teammate Names", "team"),
            ColumnDef { is_center: true, ..col("teamSize", "Team Size", "team") },
        ] {
            seen_labels.insert(c.label.to_lowercase());
            columns.push(c);
        }
    }

    let explicit_cols = extract_explicit_columns(description);
    if !explicit_cols.is_empty() {
        detected_tags.push("Custom Description Fields".to_string());
        for (idx, raw_label) in explicit_cols.into_iter().enumerate() {
            let norm = raw_label.to_lowercase();
            if !seen_labels.insert(norm) {
                continue;
            }
            let key = format!("explicit_{idx}");
            let source = "Explicitly requested in description".to_string();
            columns.push(ColumnDef {
                key: key.clone(),
                label: raw_label.clone(),
                group: "custom".to_string(),
                source: Some(source.clone()),
                is_center: false,
                is_text: false,
                is_phone: false,
                is_blank: true,
            });
            custom_columns.push(CustomColumnMeta {
                key,
                label: raw_label,
                source,
            });
        }
    }

    for rule in KEYWORD_RULES {
        if !rule.pattern.is_match(&context_text) {
            continue;
        }
        if !seen_labels.insert(rule.label.to_lowercase()) {
            continue;
        }
        detected_tags.push(rule.tag.to_string());
        columns.push(ColumnDef {
            key: rule.key.to_string(),
            label: rule.label.to_string(),
            group: "custom".to_string(),
            source: Some(rule.source.to_string()),
            is_center: false,
            is_text: false,
            is_phone: false,
            is_blank: true,
        });
        custom_columns.push(CustomColumnMeta {
            key: rule.key.to_string(),
            label: rule.label.to_string(),
            source: rule.source.to_string(),
        });
    }

    for c in [
        col("regDate", "Reg. Date", "delegate"),
        col("regTime", "Reg. Time", "delegate"),
        ColumnDef { is_center: true, ..col("status", "Reg. Status", "delegate") },
        ColumnDef { is_center: true, is_blank: true, ..col("attendance", "Attendance (P/A)", "organizer") },
        ColumnDef { is_center: true, is_blank: true, ..col("score", "Score / Marks", "organizer") },
        ColumnDef { is_center: true, is_blank: true, ..col("rank", "Rank / Award", "organizer") },
        ColumnDef { is_blank: true, ..col("remarks", "Judge Remarks", "organizer") },
    ] {
        columns.push(c);
    }

    EventSheetSchema {
        is_team,
        csv_filename: format!("{slug}.csv"),
        excel_filename: format!("{slug}.xls"),
        slug,
        detected_tags,
        columns,
        custom_columns,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn matches_node_schema_for_short_film() {
        let s = derive_event_sheet_schema(
            2,
            "Short Film Showcase",
            "Film",
            "",
            "Max 5 mins, Tamil or English. Submit Drive link. Collect: Director Name, Film Genre",
            "Team of 4",
            &["Bring laptop".to_string()],
            false,
        );
        assert!(s.is_team);
        assert_eq!(s.csv_filename, "event-02-short-film-showcase.csv");
        assert_eq!(s.excel_filename, "event-02-short-film-showcase.xls");
        assert_eq!(s.columns.len(), 25);
        assert_eq!(
            s.custom_columns.iter().map(|c| c.label.as_str()).collect::<Vec<_>>(),
            vec![
                "Director Name",
                "Film Genre",
                "AV / Stage / Prop Needs",
                "Slot / Time Taken",
                "Submission / Media Link",
                "Language"
            ]
        );
    }
}
