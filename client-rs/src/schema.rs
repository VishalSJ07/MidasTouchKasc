use regex::Regex;
use std::collections::HashSet;
use std::sync::LazyLock;

#[derive(Debug, Clone, PartialEq)]
pub struct ColumnDef {
    pub label: String,
    pub group: &'static str,
    pub source: &'static str,
}

#[derive(Debug, Clone, PartialEq)]
pub struct EventSheetSchema {
    pub csv_filename: String,
    pub excel_filename: String,
    pub columns: Vec<ColumnDef>,
}

struct KeywordRule {
    label: &'static str,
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
        label: "Topic / Script / Piece Title",
        source: "Keyword match (topic, drama, poem, speech, essay, etc.)",
        pattern: &RE_TOPIC,
    },
    KeywordRule {
        label: "Character / Role",
        source: "Keyword match (character, cast, role, persona)",
        pattern: &RE_CHAR,
    },
    KeywordRule {
        label: "AV / Stage / Prop Needs",
        source: "Keyword match (audio, music, stage, props, slides, video, etc.)",
        pattern: &RE_AV,
    },
    KeywordRule {
        label: "Slot / Time Taken",
        source: "Keyword match (duration, minutes, time limit, slot)",
        pattern: &RE_TIME,
    },
    KeywordRule {
        label: "Submission / Media Link",
        source: "Keyword match (submission, link, drive, portfolio, photo, poster, etc.)",
        pattern: &RE_SUB,
    },
    KeywordRule {
        label: "Language",
        source: "Keyword match (language, Tamil, English, Hindi, etc.)",
        pattern: &RE_LANG,
    },
    KeywordRule {
        label: "Round / Prelims Status",
        source: "Keyword match (round, prelims, semi-final, finals)",
        pattern: &RE_ROUND,
    },
    KeywordRule {
        label: "Prelims Score",
        source: "Keyword match (quiz, trivia, buzz, coding, hack, debug)",
        pattern: &RE_QUIZ,
    },
    KeywordRule {
        label: "Performance / Costume Theme",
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

pub fn is_strict_team_event(team_type: &str) -> bool {
    let t = team_type.trim().to_lowercase();
    is_team_event_type(&t) && !t.contains("individual") && !t.contains("solo")
}

pub fn get_max_team_size(team_type: &str) -> Option<usize> {
    let t = team_type.trim().to_lowercase();
    if t.contains("duo") {
        return Some(2);
    }
    RE_DIGITS
        .find_iter(&t)
        .filter_map(|m| m.as_str().parse::<usize>().ok())
        .max()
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
    } else if text.contains("research") {
        "Research".to_string()
    } else {
        String::new()
    }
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

pub fn derive_event_sheet_schema(
    event_number: u32,
    name: &str,
    category: &str,
    tagline: &str,
    description: &str,
    team_type: &str,
    rules: &[String],
) -> EventSheetSchema {
    let num = if event_number == 0 { 1 } else { event_number };
    let slug = format!("event-{num:02}-{}", slugify_event_name(name));
    let rules_joined = rules.join(" ");
    let context_text = format!("{name} {category} {tagline} {description} {rules_joined}");
    let is_team =
        is_team_event_type(team_type) || RE_TEAM_DESC.is_match(&format!("{description} {rules_joined}"));

    let mut columns = vec![
        ColumnDef { label: "S.No".into(), group: "delegate", source: "delegate" },
        ColumnDef { label: "Pass ID".into(), group: "delegate", source: "delegate" },
        ColumnDef { label: "Delegate Name".into(), group: "delegate", source: "delegate" },
        ColumnDef { label: "Gender (M/F)".into(), group: "delegate", source: "delegate" },
        ColumnDef { label: "Email Address".into(), group: "delegate", source: "delegate" },
        ColumnDef { label: "Phone / WhatsApp".into(), group: "delegate", source: "delegate" },
        ColumnDef { label: "Program (UG/PG)".into(), group: "delegate", source: "delegate" },
        ColumnDef { label: "Year of Study".into(), group: "delegate", source: "delegate" },
        ColumnDef { label: "Department".into(), group: "delegate", source: "delegate" },
    ];

    let mut seen_labels: HashSet<String> = columns.iter().map(|c| c.label.to_lowercase()).collect();

    if is_team {
        for lbl in ["Team Name", "Teammate Names", "Team Size"] {
            seen_labels.insert(lbl.to_lowercase());
            columns.push(ColumnDef { label: lbl.into(), group: "team", source: "team" });
        }
    }

    for raw_label in extract_explicit_columns(description) {
        if seen_labels.insert(raw_label.to_lowercase()) {
            columns.push(ColumnDef {
                label: raw_label,
                group: "custom",
                source: "Explicitly requested in description",
            });
        }
    }

    for rule in KEYWORD_RULES {
        if rule.pattern.is_match(&context_text) && seen_labels.insert(rule.label.to_lowercase()) {
            columns.push(ColumnDef {
                label: rule.label.into(),
                group: "custom",
                source: rule.source,
            });
        }
    }

    for (lbl, grp) in [
        ("Reg. Date", "delegate"),
        ("Reg. Time", "delegate"),
        ("Reg. Status", "delegate"),
        ("Attendance (P/A)", "organizer"),
        ("Score / Marks", "organizer"),
        ("Rank / Award", "organizer"),
        ("Judge Remarks", "organizer"),
    ] {
        columns.push(ColumnDef { label: lbl.into(), group: grp, source: grp });
    }

    EventSheetSchema {
        csv_filename: format!("{slug}.csv"),
        excel_filename: format!("{slug}.xls"),
        columns,
    }
}
