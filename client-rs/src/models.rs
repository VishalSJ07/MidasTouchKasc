use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct CustomColumnMeta {
    #[serde(default)]
    pub key: String,
    #[serde(default)]
    pub label: String,
    #[serde(default)]
    pub source: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct ExportSheetMeta {
    #[serde(default)]
    pub slug: String,
    #[serde(rename = "csvFilename", default)]
    pub csv_filename: String,
    #[serde(rename = "excelFilename", default)]
    pub excel_filename: String,
    #[serde(rename = "detectedTags", default)]
    pub detected_tags: Vec<String>,
    #[serde(rename = "customColumns", default)]
    pub custom_columns: Vec<CustomColumnMeta>,
    #[serde(rename = "columnLabels", default)]
    pub column_labels: Vec<String>,
    #[serde(rename = "totalColumns", default)]
    pub total_columns: usize,
    #[serde(rename = "updatedAt", default)]
    pub updated_at: Option<String>,
    #[serde(rename = "csvUrl", default)]
    pub csv_url: String,
    #[serde(rename = "excelUrl", default)]
    pub excel_url: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct ExportSheetIndexItem {
    #[serde(rename = "eventId", default)]
    pub event_id: String,
    #[serde(rename = "eventNumber", default)]
    pub event_number: u32,
    #[serde(rename = "eventName", default)]
    pub event_name: String,
    #[serde(default)]
    pub category: String,
    #[serde(default)]
    pub description: String,
    #[serde(rename = "teamType", default)]
    pub team_type: String,
    #[serde(rename = "registeredCount", default)]
    pub registered_count: u32,
    #[serde(rename = "maxSeats", default = "default_max_seats")]
    pub max_seats: u32,
    #[serde(rename = "csvFilename", default)]
    pub csv_filename: String,
    #[serde(rename = "excelFilename", default)]
    pub excel_filename: String,
    #[serde(rename = "detectedTags", default)]
    pub detected_tags: Vec<String>,
    #[serde(rename = "customColumns", default)]
    pub custom_columns: Vec<CustomColumnMeta>,
    #[serde(rename = "columnLabels", default)]
    pub column_labels: Vec<String>,
    #[serde(rename = "totalColumns", default)]
    pub total_columns: usize,
    #[serde(rename = "updatedAt", default)]
    pub updated_at: Option<String>,
    #[serde(rename = "csvUrl", default)]
    pub csv_url: String,
    #[serde(rename = "excelUrl", default)]
    pub excel_url: String,
    #[serde(rename = "csvSizeBytes", default)]
    pub csv_size_bytes: u64,
    #[serde(rename = "excelSizeBytes", default)]
    pub excel_size_bytes: u64,
}

fn default_max_seats() -> u32 {
    50
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct EventRecord {
    #[serde(default)]
    pub id: String,
    #[serde(rename = "eventNumber", default)]
    pub event_number: u32,
    #[serde(default)]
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
    #[serde(rename = "registeredCount", default)]
    pub registered_count: u32,
    #[serde(rename = "availableSeats", default)]
    pub available_seats: u32,
    #[serde(rename = "fillPercentage", default)]
    pub fill_percentage: u32,
    #[serde(rename = "isFull", default)]
    pub is_full: bool,
    #[serde(rename = "prizePool", default)]
    pub prize_pool: String,
    #[serde(default)]
    pub rules: Vec<String>,
    #[serde(rename = "coordinatorName", default)]
    pub coordinator_name: String,
    #[serde(rename = "coordinatorContact", default)]
    pub coordinator_contact: String,
    #[serde(rename = "exportSheet", default)]
    pub export_sheet: Option<ExportSheetMeta>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct RegisteredEventSummary {
    #[serde(default)]
    pub id: String,
    #[serde(rename = "eventNumber", default)]
    pub event_number: u32,
    #[serde(default)]
    pub name: String,
    #[serde(default)]
    pub category: String,
    #[serde(default)]
    pub date: String,
    #[serde(default)]
    pub time: String,
    #[serde(default)]
    pub venue: String,
    #[serde(rename = "teamType", default)]
    pub team_type: String,
    #[serde(rename = "prizePool", default)]
    pub prize_pool: String,
    #[serde(rename = "coordinatorName", default)]
    pub coordinator_name: String,
    #[serde(rename = "coordinatorContact", default)]
    pub coordinator_contact: String,
}

impl From<&EventRecord> for RegisteredEventSummary {
    fn from(e: &EventRecord) -> Self {
        Self {
            id: e.id.clone(),
            event_number: e.event_number,
            name: e.name.clone(),
            category: e.category.clone(),
            date: e.date.clone(),
            time: e.time.clone(),
            venue: e.venue.clone(),
            team_type: e.team_type.clone(),
            prize_pool: e.prize_pool.clone(),
            coordinator_name: e.coordinator_name.clone(),
            coordinator_contact: e.coordinator_contact.clone(),
        }
    }
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct RegistrationRecord {
    #[serde(default)]
    pub id: String,
    #[serde(rename = "ticketId", default)]
    pub ticket_id: String,
    #[serde(rename = "fullName", default)]
    pub full_name: String,
    #[serde(default)]
    pub gender: String,
    #[serde(default)]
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
    #[serde(rename = "eventDetails", default)]
    pub event_details: Vec<RegisteredEventSummary>,
    #[serde(rename = "teamName", default)]
    pub team_name: String,
    #[serde(rename = "teamMembers", default)]
    pub team_members: Vec<String>,
    #[serde(rename = "acceptedRules", default)]
    pub accepted_rules: bool,
    #[serde(rename = "registeredAt", default)]
    pub registered_at: String,
    #[serde(default)]
    pub status: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct PassModalData {
    pub registration: RegistrationRecord,
    #[serde(rename = "registeredEvents", default)]
    pub registered_events: Vec<RegisteredEventSummary>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct TopEventStats {
    #[serde(default)]
    pub name: String,
    #[serde(rename = "registeredCount", default)]
    pub registered_count: u32,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize, Default)]
pub struct DashboardStats {
    #[serde(rename = "totalRegistrations", default)]
    pub total_registrations: u32,
    #[serde(rename = "uniqueParticipants", default)]
    pub unique_participants: u32,
    #[serde(rename = "uniqueColleges", default)]
    pub unique_colleges: u32,
    #[serde(rename = "totalEvents", default)]
    pub total_events: u32,
    #[serde(rename = "totalCapacity", default)]
    pub total_capacity: u32,
    #[serde(rename = "totalSeatsFilled", default)]
    pub total_seats_filled: u32,
    #[serde(rename = "overallFillPercentage", default)]
    pub overall_fill_percentage: u32,
    #[serde(rename = "topEvent", default)]
    pub top_event: Option<TopEventStats>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct EventsResponse {
    pub success: bool,
    #[serde(default)]
    pub events: Vec<EventRecord>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct StatsResponse {
    pub success: bool,
    pub stats: Option<DashboardStats>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct RegistrationsResponse {
    pub success: bool,
    #[serde(default)]
    pub registrations: Vec<RegistrationRecord>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct ExportsIndexResponse {
    pub success: bool,
    #[serde(default)]
    pub sheets: Vec<ExportSheetIndexItem>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct RegisterResponse {
    pub success: bool,
    #[serde(default)]
    pub message: String,
    pub registration: Option<RegistrationRecord>,
    #[serde(rename = "registeredEvents", default)]
    pub registered_events: Vec<RegisteredEventSummary>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct SaveEventResponse {
    pub success: bool,
    #[serde(default)]
    pub message: String,
    pub event: Option<EventRecord>,
    #[serde(rename = "exportSheet", default)]
    pub export_sheet: Option<ExportSheetMeta>,
}

#[derive(Debug, Clone, Deserialize)]
pub struct BasicApiResponse {
    #[serde(default)]
    pub success: bool,
    #[serde(default)]
    pub message: String,
}

#[derive(Debug, Clone, Deserialize)]
pub struct SessionResponse {
    #[serde(default)]
    pub authenticated: bool,
}

#[derive(Debug, Clone, Deserialize)]
pub struct LoginResponse {
    #[serde(default)]
    pub success: bool,
    #[serde(default)]
    pub message: String,
    #[serde(default)]
    pub token: Option<String>,
}

pub fn fallback_events() -> Vec<EventRecord> {
    vec![EventRecord {
        id: "event-1796448362714".to_string(),
        event_number: 1,
        name: "CURTAIN CALL".to_string(),
        category: "DRAMA".to_string(),
        tagline: String::new(),
        description: String::new(),
        date: "March 2027".to_string(),
        time: "10:00 AM".to_string(),
        venue: "KASC Campus, Coimbatore".to_string(),
        team_type: "8".to_string(),
        max_seats: 50,
        registered_count: 0,
        available_seats: 50,
        fill_percentage: 0,
        is_full: false,
        prize_pool: "Trophies + Merit Certificates".to_string(),
        rules: Vec::new(),
        coordinator_name: String::new(),
        coordinator_contact: String::new(),
        export_sheet: None,
    }]
}
