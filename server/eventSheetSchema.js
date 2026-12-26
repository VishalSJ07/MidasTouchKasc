// Smart per-event spreadsheet column schema derived from the event's metadata,
// team format, rules, and admin-provided description.

export function isTeamEventType(teamType = '') {
  const t = String(teamType || '').trim().toLowerCase();
  if (!t || t === 'individual' || t === 'individual only' || t === 'solo' || t === '1') {
    return false;
  }
  if (t.includes('team') || t.includes('duo') || t.includes('group') || t.includes('pair')) {
    return true;
  }
  const nums = t.match(/\d+/g);
  return nums ? nums.some((n) => Number(n) > 1) : false;
}

export function formatTeamTypeLabel(teamType = '') {
  const raw = String(teamType || '').trim();
  if (!raw) return 'Individual';
  if (/^\d+$/.test(raw)) {
    const n = Number(raw);
    return n > 1 ? `Team of ${n}` : 'Individual';
  }
  return raw;
}

export function slugifyEventName(name = '') {
  const slug = String(name || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');
  return slug || 'event';
}

const KEYWORD_COLUMN_RULES = [
  {
    key: 'custom_topic',
    label: 'Topic / Script / Piece Title',
    tag: 'Topic / Script',
    source: 'Keyword match (topic, drama, poem, speech, essay, etc.)',
    pattern: /\b(theme|topic|title|script|play|drama|theatre|theater|monologue|act|scene|skit|story|poem|poetry|essay|debate|speech|oration|writing|verse|prose|elocution|mime)\b/i,
  },
  {
    key: 'custom_character',
    label: 'Character / Role',
    tag: 'Cast / Role',
    source: 'Keyword match (character, cast, role, persona)',
    pattern: /\b(character|cast|role|persona|protagonist)\b/i,
  },
  {
    key: 'custom_av_props',
    label: 'AV / Stage / Prop Needs',
    tag: 'Stage / AV',
    source: 'Keyword match (audio, music, stage, props, slides, video, etc.)',
    pattern: /\b(audio|music|song|track|bgm|sound|mic|microphone|props?|stage|costume|attire|lighting|video|reel|film|short film|ppt|slides?|presentation|projector|screen|instrument)\b/i,
  },
  {
    key: 'custom_time_slot',
    label: 'Slot / Time Taken',
    tag: 'Time Slot',
    source: 'Keyword match (duration, minutes, time limit, slot)',
    pattern: /\b(duration|minutes?|mins?|seconds?|secs?|time limit|slot|timer)\b/i,
  },
  {
    key: 'custom_submission',
    label: 'Submission / Media Link',
    tag: 'Submission Link',
    source: 'Keyword match (submission, link, drive, portfolio, photo, poster, etc.)',
    pattern: /\b(submission|submit|link|drive|url|portfolio|github|repo|file|pdf|upload|design|poster|photo|photography|camera|artwork|canvas|sketch|painting|reel|short film)\b/i,
  },
  {
    key: 'custom_language',
    label: 'Language',
    tag: 'Language',
    source: 'Keyword match (language, Tamil, English, Hindi, etc.)',
    pattern: /\b(language|tamil|english|hindi|french|malayalam|bilingual|medium)\b/i,
  },
  {
    key: 'custom_round_status',
    label: 'Round / Prelims Status',
    tag: 'Multi-Round',
    source: 'Keyword match (round, prelims, semi-final, finals)',
    pattern: /\b(round|prelims?|preliminary|semi[- ]?final|finals?|level\s*\d)\b/i,
  },
  {
    key: 'custom_prelims_score',
    label: 'Prelims Score',
    tag: 'Quiz / Challenge',
    source: 'Keyword match (quiz, trivia, buzz, coding, hack, debug)',
    pattern: /\b(quiz|trivia|buzz|rapid|question|code|coding|hack|debug|algorithm|prompt)\b/i,
  },
  {
    key: 'custom_performance_theme',
    label: 'Performance / Costume Theme',
    tag: 'Performance Theme',
    source: 'Keyword match (fashion, ramp, runway, dance, choreography)',
    pattern: /\b(dress|outfit|theme wear|ramp|fashion|runway|choreo|choreography|dance)\b/i,
  },
];

function extractExplicitColumns(description = '') {
  const results = [];
  const regex = /(?:fields|columns|details|track|collect|required info)\s*:\s*([^\n.;]+)/gi;
  let match;
  while ((match = regex.exec(String(description || ''))) !== null) {
    const parts = match[1]
      .split(/[,/|]+/)
      .map((part) => part.replace(/\s+/g, ' ').trim())
      .filter((part) => part.length >= 2 && part.length <= 40);
    for (const part of parts) {
      results.push(part);
      if (results.length >= 8) return results;
    }
  }
  return results;
}

export function deriveEventSheetSchema(event = {}, { includeCollege = false } = {}) {
  const eventNumber = Number(event.eventNumber) || 1;
  const paddedNum = String(eventNumber).padStart(2, '0');
  const slug = `event-${paddedNum}-${slugifyEventName(event.name)}`;

  const rulesList = Array.isArray(event.rules) ? event.rules : [];
  const contextText = [
    event.name || '',
    event.category || '',
    event.tagline || '',
    event.description || '',
    ...rulesList,
  ].join(' ');

  const isTeam =
    isTeamEventType(event.teamType) ||
    /\b(team|duo|pair|trio|quartet|group|crew|squad|teammates?)\b/i.test(
      `${event.description || ''} ${rulesList.join(' ')}`
    );

  const columns = [
    { key: 'sNo', label: 'S.No', group: 'delegate', isCenter: true },
    { key: 'ticketId', label: 'Pass ID', group: 'delegate', isText: true },
    { key: 'fullName', label: 'Delegate Name', group: 'delegate' },
    { key: 'gender', label: 'Gender (M/F)', group: 'delegate', isCenter: true },
    { key: 'email', label: 'Email Address', group: 'delegate' },
    { key: 'phone', label: 'Phone / WhatsApp', group: 'delegate', isPhone: true, isText: true },
  ];

  if (includeCollege) {
    columns.push({ key: 'college', label: 'College / Institution', group: 'delegate' });
  }

  columns.push(
    { key: 'studyLevel', label: 'Program (UG/PG)', group: 'delegate', isCenter: true },
    { key: 'yearOrRole', label: 'Year of Study', group: 'delegate' },
    { key: 'department', label: 'Department', group: 'delegate' }
  );

  const detectedTags = [];
  const customColumns = [];
  const seenLabels = new Set(columns.map((c) => c.label.toLowerCase()));

  if (isTeam) {
    detectedTags.push('Team Event');
    const teamCols = [
      { key: 'teamName', label: 'Team Name', group: 'team' },
      { key: 'teammates', label: 'Teammate Names', group: 'team' },
      { key: 'teamSize', label: 'Team Size', group: 'team', isCenter: true },
    ];
    for (const col of teamCols) {
      columns.push(col);
      seenLabels.add(col.label.toLowerCase());
    }
  }

  // Explicit columns declared in the description (e.g. "Collect: Song Name, Raga")
  const explicitCols = extractExplicitColumns(event.description || '');
  if (explicitCols.length > 0) {
    detectedTags.push('Custom Description Fields');
    explicitCols.forEach((rawLabel, idx) => {
      const normalized = rawLabel.toLowerCase();
      if (seenLabels.has(normalized)) return;
      seenLabels.add(normalized);
      const col = {
        key: `explicit_${idx}`,
        label: rawLabel,
        group: 'custom',
        source: 'Explicitly requested in description',
        isBlank: true,
      };
      columns.push(col);
      customColumns.push(col);
    });
  }

  // Keyword-based smart columns derived from event description, rules, tagline & category
  for (const rule of KEYWORD_COLUMN_RULES) {
    if (!rule.pattern.test(contextText)) continue;
    const normalized = rule.label.toLowerCase();
    if (seenLabels.has(normalized)) continue;
    seenLabels.add(normalized);
    detectedTags.push(rule.tag);
    const col = {
      key: rule.key,
      label: rule.label,
      group: 'custom',
      source: rule.source,
      isBlank: true,
    };
    columns.push(col);
    customColumns.push(col);
  }

  const metaTailCols = [
    { key: 'regDate', label: 'Reg. Date', group: 'delegate' },
    { key: 'regTime', label: 'Reg. Time', group: 'delegate' },
    { key: 'status', label: 'Reg. Status', group: 'delegate', isCenter: true },
    { key: 'attendance', label: 'Attendance (P/A)', group: 'organizer', isCenter: true, isBlank: true },
    { key: 'score', label: 'Score / Marks', group: 'organizer', isCenter: true, isBlank: true },
    { key: 'rank', label: 'Rank / Award', group: 'organizer', isCenter: true, isBlank: true },
    { key: 'remarks', label: 'Judge Remarks', group: 'organizer', isBlank: true },
  ];

  for (const col of metaTailCols) {
    columns.push(col);
  }

  return {
    isTeam,
    slug,
    csvFilename: `${slug}.csv`,
    excelFilename: `${slug}.xls`,
    detectedTags,
    columns,
    customColumns,
  };
}
