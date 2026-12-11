import { randomUUID } from "node:crypto";
import zlib from "node:zlib";
import { findZipTextEntries } from "@/lib/docx-preview";
import type {
  ExperienceEntryType,
  ExperienceRecord,
  SkillRecord,
} from "@/types/portfolio";

export interface ParsedLinkedInExperience {
  organization: string;
  role_title: string;
  entry_type: ExperienceEntryType;
  location_mode: string | null;
  period_label: string;
  description: string | null;
  project_reference: string | null;
}

export interface ParsedLinkedInSkill {
  name: string;
  category: string;
}

export interface LinkedInParseResult {
  experiences: ParsedLinkedInExperience[];
  skills: ParsedLinkedInSkill[];
  sourcesDetected: string[];
  warnings: string[];
}

export interface LinkedInMergeSummary {
  experiences: ExperienceRecord[];
  skills: SkillRecord[];
  addedExperiences: number;
  updatedExperiences: number;
  addedSkills: number;
  skippedDuplicateSkills: number;
}

const MAX_PDF_STREAM_BYTES = 4 * 1024 * 1024;

const SKILL_CATEGORY_RULES: Array<{ category: string; pattern: RegExp }> = [
  {
    category: "Programming",
    pattern:
      /^(python|javascript|typescript|java|c|c\+\+|c#|go|rust|php|ruby|kotlin|swift|sql|bash|shell scripting)$/i,
  },
  {
    category: "Frontend",
    pattern:
      /(html|css|react|next\.?js|angular|vue|svelte|tailwind|bootstrap|redux|sass|ui\/ux|responsive web)/i,
  },
  {
    category: "Backend",
    pattern:
      /(node\.?js|express|django|flask|fastapi|spring|nest\.?js|rest api|graphql|microservices|prisma|api development)/i,
  },
  {
    category: "Databases",
    pattern:
      /(mysql|postgresql|postgres|mongodb|oracle|sqlite|redis|firebase|supabase|firestore|nosql|rdbms)/i,
  },
  {
    category: "Cloud and Platforms",
    pattern:
      /(vercel|aws|azure|google cloud|gcp|oci|oracle cloud|github pages|netlify|heroku|docker|kubernetes|ci\/cd)/i,
  },
  {
    category: "Cybersecurity",
    pattern:
      /(cyber|security|rbac|authentication|oauth|jwt|encryption|owasp|audit log|penetration|entropy)/i,
  },
  {
    category: "Development",
    pattern:
      /(git|github|vs code|postman|linux|agile|scrum|vitest|jest|testing|debugging|plc)/i,
  },
];

export function categorizeLinkedInSkill(skillName: string): string {
  const clean = skillName.trim();
  for (const rule of SKILL_CATEGORY_RULES) {
    if (rule.pattern.test(clean)) return rule.category;
  }
  return "LinkedIn Skills";
}

function normalizeCsvKey(raw: string): string {
  return raw.replace(/^\uFEFF/, "").trim().toLowerCase();
}

/**
 * RFC-4180 compliant CSV parser handling quoted fields, embedded newlines, and commas.
 */
export function parseCsvRecords(csvText: string): Array<Record<string, string>> {
  const cleaned = csvText.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(cell);
      cell = "";
    } else if (ch === "\r" && next === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
      i++;
    } else if (ch === "\n" || ch === "\r") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  const nonEmptyRows = rows.filter((r) => r.some((val) => val.trim().length > 0));
  if (nonEmptyRows.length < 2) return [];

  const headers = nonEmptyRows[0].map(normalizeCsvKey);
  return nonEmptyRows.slice(1).map((vals) => {
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      if (header) {
        record[header] = (vals[idx] ?? "").trim();
      }
    });
    return record;
  });
}

function inferExperienceEntryType(title: string, description: string | null): ExperienceEntryType {
  const combined = `${title} ${description ?? ""}`;
  if (/\bintern(ship)?\b/i.test(combined)) return "internship";
  if (/\b(trainee|training|bootcamp|apprentice)\b/i.test(combined)) return "training";
  return "additional_training";
}

function buildPeriodLabel(startedOn: string, finishedOn: string): string {
  const start = startedOn.trim();
  const end = finishedOn.trim();
  if (start && end) return `${start} – ${end}`;
  if (start) return `${start} – Present`;
  if (end) return end;
  return "Dates not specified";
}

export function parseLinkedInPositionsCsv(
  csvText: string
): ParsedLinkedInExperience[] {
  const records = parseCsvRecords(csvText);
  const parsed: ParsedLinkedInExperience[] = [];

  for (const row of records) {
    const organization =
      row["company name"] || row["company"] || row["organization"] || "";
    const roleTitle = row["title"] || row["role"] || row["position"] || "";
    if (!organization || !roleTitle) continue;

    const description = row["description"] || null;
    const location = row["location"] || null;
    const startedOn = row["started on"] || row["start date"] || "";
    const finishedOn = row["finished on"] || row["end date"] || "";

    parsed.push({
      organization: organization.slice(0, 160),
      role_title: roleTitle.slice(0, 180),
      entry_type: inferExperienceEntryType(roleTitle, description),
      location_mode: location ? location.slice(0, 100) : null,
      period_label: buildPeriodLabel(startedOn, finishedOn).slice(0, 120),
      description: description ? description.slice(0, 1000) : null,
      project_reference: null,
    });
  }

  return parsed;
}

export function parseLinkedInSkillsCsv(csvText: string): ParsedLinkedInSkill[] {
  const records = parseCsvRecords(csvText);
  const parsed: ParsedLinkedInSkill[] = [];
  const seen = new Set<string>();

  for (const row of records) {
    const rawName =
      row["name"] ||
      row["skill"] ||
      row["skills"] ||
      Object.values(row)[0] ||
      "";
    const name = rawName.trim().slice(0, 80);
    if (!name) continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);

    parsed.push({
      name,
      category: categorizeLinkedInSkill(name),
    });
  }

  return parsed;
}

const WIN_ANSI_MAP: Record<number, string> = {
  0x91: "‘",
  0x92: "’",
  0x93: "“",
  0x94: "”",
  0x95: "•",
  0x96: "–",
  0x97: "—",
};

function decodeWinAnsiCode(code: number): string {
  return WIN_ANSI_MAP[code] ?? String.fromCharCode(code);
}

function decodePdfLiteralString(raw: string): string {
  let out = "";
  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    if (ch !== "\\") {
      out += decodeWinAnsiCode(raw.charCodeAt(i));
      continue;
    }
    const next = raw[i + 1];
    if (!next) break;
    i++;
    if (next === "n") out += "\n";
    else if (next === "r") out += "\r";
    else if (next === "t") out += "\t";
    else if (next === "b" || next === "f") continue;
    else if (next === "(" || next === ")" || next === "\\") out += next;
    else if (/[0-7]/.test(next)) {
      const octMatch = /^[0-7]{1,3}/.exec(raw.slice(i));
      if (octMatch) {
        out += decodeWinAnsiCode(Number.parseInt(octMatch[0], 8));
        i += octMatch[0].length - 1;
      }
    } else {
      out += next;
    }
  }
  return out;
}

function decodeHexToUnicode(hex: string, cmap: Map<number, string>): string {
  const cleanHex = hex.replace(/\s+/g, "");
  if (cleanHex.startsWith("FEFF") || cleanHex.startsWith("feff")) {
    let out = "";
    for (let i = 4; i + 4 <= cleanHex.length; i += 4) {
      out += String.fromCodePoint(Number.parseInt(cleanHex.slice(i, i + 4), 16));
    }
    return out;
  }

  if (cmap.size > 0) {
    const step = cleanHex.length >= 4 && cleanHex.length % 4 === 0 ? 4 : 2;
    let out = "";
    for (let i = 0; i + step <= cleanHex.length; i += step) {
      const code = Number.parseInt(cleanHex.slice(i, i + step), 16);
      out += cmap.get(code) ?? (code >= 32 && code <= 126 ? String.fromCharCode(code) : "");
    }
    if (out.trim().length > 0) return out;
  }

  let ascii = "";
  for (let i = 0; i + 2 <= cleanHex.length; i += 2) {
    const code = Number.parseInt(cleanHex.slice(i, i + 2), 16);
    if (code >= 32 && code <= 126) ascii += String.fromCharCode(code);
  }
  return ascii;
}

function parseToUnicodeCmaps(streams: string[]): Map<number, string> {
  const cmap = new Map<number, string>();
  for (const s of streams) {
    if (!s.includes("begincmap") && !s.includes("beginbfchar")) continue;
    for (const block of s.matchAll(/beginbfchar([\s\S]*?)endbfchar/g)) {
      for (const pair of block[1].matchAll(/<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>/g)) {
        const key = Number.parseInt(pair[1], 16);
        const valHex = pair[2];
        let decoded = "";
        for (let i = 0; i + 4 <= valHex.length; i += 4) {
          decoded += String.fromCodePoint(
            Number.parseInt(valHex.slice(i, i + 4), 16)
          );
        }
        if (decoded) cmap.set(key, decoded);
      }
    }
  }
  return cmap;
}

function extractTextOperatorsFromStream(
  content: string,
  cmap: Map<number, string>
): string {
  const lines: string[] = [];
  let current = "";
  let i = 0;

  while (i < content.length) {
    const ch = content[i];
    if (ch === "(") {
      let depth = 1;
      let literal = "";
      i++;
      while (i < content.length && depth > 0) {
        const c = content[i];
        if (c === "\\" && i + 1 < content.length) {
          literal += c + content[i + 1];
          i += 2;
          continue;
        }
        if (c === "(") depth++;
        else if (c === ")") depth--;
        if (depth > 0) literal += c;
        i++;
      }
      current += decodePdfLiteralString(literal);
      continue;
    }

    if (ch === "<" && content[i + 1] !== "<") {
      const end = content.indexOf(">", i + 1);
      if (end > i) {
        const hex = content.slice(i + 1, end);
        if (/^[0-9a-fA-F\s]+$/.test(hex)) {
          current += decodeHexToUnicode(hex, cmap);
        }
        i = end + 1;
        continue;
      }
    }

    if (
      (ch === "T" &&
        (content[i + 1] === "d" ||
          content[i + 1] === "D" ||
          content[i + 1] === "*" ||
          content[i + 1] === "m")) ||
      (ch === "E" && content[i + 1] === "T")
    ) {
      if (current.trim().length > 0) {
        lines.push(current.trim());
        current = "";
      }
      i += 2;
      continue;
    }

    i++;
  }

  if (current.trim().length > 0) {
    lines.push(current.trim());
  }

  return lines.join("\n");
}

/**
 * Pure-Node extractor for FlateDecode and uncompressed PDF text streams (including LinkedIn Save-to-PDF).
 */
export function extractTextFromPdfBuffer(pdfBuffer: Buffer): string {
  const latin1 = pdfBuffer.toString("latin1");
  const streams: string[] = [];
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;

  for (const match of latin1.matchAll(streamRegex)) {
    const startOffset = (match.index ?? 0) + match[0].indexOf(match[1]);
    const rawStream = pdfBuffer.subarray(startOffset, startOffset + match[1].length);

    let decoded: Buffer | null = null;
    try {
      decoded = zlib.inflateSync(rawStream, { maxOutputLength: MAX_PDF_STREAM_BYTES });
    } catch {
      try {
        decoded = zlib.inflateRawSync(rawStream, {
          maxOutputLength: MAX_PDF_STREAM_BYTES,
        });
      } catch {
        decoded = rawStream;
      }
    }

    if (decoded && decoded.length > 0) {
      streams.push(decoded.toString("latin1"));
    }
  }

  if (streams.length === 0) {
    return "";
  }

  const cmap = parseToUnicodeCmaps(streams);
  const blocks = streams
    .filter((s) => /\b(BT|Tj|TJ)\b/.test(s))
    .map((s) => extractTextOperatorsFromStream(s, cmap))
    .filter((t) => t.trim().length > 0);

  return blocks.join("\n");
}

const PDF_DATE_RANGE_REGEX =
  /^((?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{4}|\d{4})\s*[-–]\s*((?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s+\d{4}|Present|\d{4})(?:\s*\([^)]+\))?$/i;

const LINKEDIN_SECTION_HEADINGS = new Set([
  "contact",
  "top skills",
  "skills",
  "languages",
  "certifications",
  "honors-awards",
  "publications",
  "summary",
  "experience",
  "education",
]);

function isLinkedInPageArtifact(line: string): boolean {
  return (
    /^Page \d+ of \d+$/i.test(line) ||
    /^www\.linkedin\.com\/in\//i.test(line) ||
    line === "(LinkedIn)"
  );
}

/**
 * Parses text extracted from a LinkedIn Profile PDF ("Save to PDF") or pasted profile summary.
 */
export function parseLinkedInProfileText(rawText: string): {
  experiences: ParsedLinkedInExperience[];
  skills: ParsedLinkedInSkill[];
} {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !isLinkedInPageArtifact(l));

  const sections = new Map<string, string[]>();
  let currentSection = "header";
  sections.set(currentSection, []);

  for (const line of lines) {
    const key = line.toLowerCase();
    if (LINKEDIN_SECTION_HEADINGS.has(key)) {
      currentSection = key === "top skills" ? "skills" : key;
      if (!sections.has(currentSection)) {
        sections.set(currentSection, []);
      }
      continue;
    }
    sections.get(currentSection)?.push(line);
  }

  // Extract Skills
  const skillLines = sections.get("skills") ?? [];
  const skills: ParsedLinkedInSkill[] = [];
  const seenSkills = new Set<string>();
  for (const line of skillLines) {
    const parts = line
      .split(/[•|,·]/)
      .map((s) => s.replace(/^[-*]\s*/, "").trim())
      .filter((s) => s.length >= 2 && s.length <= 80);
    for (const name of parts) {
      const k = name.toLowerCase();
      if (seenSkills.has(k)) continue;
      seenSkills.add(k);
      skills.push({ name, category: categorizeLinkedInSkill(name) });
    }
  }

  // Extract Experience
  const expLines = sections.get("experience") ?? [];
  const experiences: ParsedLinkedInExperience[] = [];
  for (let i = 0; i < expLines.length; i++) {
    const line = expLines[i];
    if (!PDF_DATE_RANGE_REGEX.test(line)) continue;

    // In LinkedIn Profile PDF layout, Company & Title appear on lines right before date range
    const roleTitle = i >= 1 ? expLines[i - 1] : "";
    const organization = i >= 2 ? expLines[i - 2] : "";
    if (!organization || !roleTitle) continue;

    const descLines: string[] = [];
    let locationMode: string | null = null;
    let j = i + 1;
    while (j < expLines.length) {
      // Stop when hitting next entry's Company/Title preceding the next date range
      if (j + 2 < expLines.length && PDF_DATE_RANGE_REGEX.test(expLines[j + 2])) {
        break;
      }
      const nextLine = expLines[j];
      if (
        j === i + 1 &&
        !nextLine.startsWith("-") &&
        nextLine.length <= 70 &&
        /,|\b(India|Remote|Virtual|Hybrid|Bengaluru|Chennai|Tirupattur)\b/i.test(nextLine)
      ) {
        locationMode = nextLine;
      } else {
        descLines.push(nextLine);
      }
      j++;
    }

    const description = descLines.length > 0 ? descLines.join(" ").slice(0, 1000) : null;
    experiences.push({
      organization: organization.slice(0, 160),
      role_title: roleTitle.slice(0, 180),
      entry_type: inferExperienceEntryType(roleTitle, description),
      location_mode: locationMode ? locationMode.slice(0, 100) : null,
      period_label: line.replace(/\s*\([^)]+\)$/, "").trim().slice(0, 120),
      description,
      project_reference: null,
    });
  }

  return { experiences, skills };
}

/**
 * Accepts LinkedIn export ZIP, Positions.csv / Skills.csv, LinkedIn Save-to-PDF, or pasted text.
 */
export function parseLinkedInImportInputs(input: {
  files?: Array<{ name: string; bytes: Buffer }>;
  pastedText?: string;
}): LinkedInParseResult {
  const experiences: ParsedLinkedInExperience[] = [];
  const skills: ParsedLinkedInSkill[] = [];
  const sourcesDetected: string[] = [];
  const warnings: string[] = [];

  for (const file of input.files ?? []) {
    const lowerName = file.name.toLowerCase();

    if (lowerName.endsWith(".zip")) {
      const entries = findZipTextEntries(file.bytes, (entryName) =>
        /(?:^|\/)(positions|skills)\.csv$/i.test(entryName)
      );
      if (entries.length === 0) {
        warnings.push(
          `ZIP archive "${file.name}" did not contain Positions.csv or Skills.csv.`
        );
      }
      for (const entry of entries) {
        if (/positions\.csv$/i.test(entry.name)) {
          experiences.push(...parseLinkedInPositionsCsv(entry.text));
          sourcesDetected.push(`${file.name}:${entry.name}`);
        } else if (/skills\.csv$/i.test(entry.name)) {
          skills.push(...parseLinkedInSkillsCsv(entry.text));
          sourcesDetected.push(`${file.name}:${entry.name}`);
        }
      }
      continue;
    }

    if (lowerName.endsWith(".csv")) {
      const csvText = file.bytes.toString("utf8");
      const firstLine = csvText.split(/\r?\n/)[0]?.toLowerCase() ?? "";
      if (
        lowerName.includes("position") ||
        (firstLine.includes("company") && firstLine.includes("title"))
      ) {
        experiences.push(...parseLinkedInPositionsCsv(csvText));
        sourcesDetected.push(file.name);
      } else if (
        lowerName.includes("skill") ||
        firstLine.trim().replace(/^\uFEFF/, "").startsWith("name")
      ) {
        skills.push(...parseLinkedInSkillsCsv(csvText));
        sourcesDetected.push(file.name);
      } else {
        warnings.push(
          `CSV "${file.name}" header was not recognized as LinkedIn Positions.csv or Skills.csv.`
        );
      }
      continue;
    }

    if (lowerName.endsWith(".pdf")) {
      const text = extractTextFromPdfBuffer(file.bytes);
      const pdfParsed = parseLinkedInProfileText(text);
      if (pdfParsed.experiences.length === 0 && pdfParsed.skills.length === 0) {
        warnings.push(
          `Could not extract Experience or Skills from "${file.name}". Please upload LinkedIn Positions.csv / Skills.csv or export ZIP from LinkedIn Data Privacy Settings.`
        );
      } else {
        experiences.push(...pdfParsed.experiences);
        skills.push(...pdfParsed.skills);
        sourcesDetected.push(file.name);
      }
      continue;
    }

    warnings.push(`Unsupported file type "${file.name}". Use .zip, .csv, or .pdf.`);
  }

  if (input.pastedText && input.pastedText.trim().length > 0) {
    const raw = input.pastedText.trim();
    const firstLine = raw.split(/\r?\n/)[0]?.toLowerCase() ?? "";
    if (firstLine.includes("company") && firstLine.includes("title")) {
      experiences.push(...parseLinkedInPositionsCsv(raw));
      sourcesDetected.push("Pasted Positions CSV");
    } else if (/^name$/i.test(firstLine.trim())) {
      skills.push(...parseLinkedInSkillsCsv(raw));
      sourcesDetected.push("Pasted Skills CSV");
    } else {
      const textParsed = parseLinkedInProfileText(raw);
      experiences.push(...textParsed.experiences);
      skills.push(...textParsed.skills);
      if (textParsed.experiences.length > 0 || textParsed.skills.length > 0) {
        sourcesDetected.push("Pasted LinkedIn Profile Text");
      } else {
        warnings.push(
          "Pasted text did not match LinkedIn Experience/Skills headings or CSV columns."
        );
      }
    }
  }

  // Deduplicate experiences and skills cleanly across combined sources
  const uniqueExpMap = new Map<string, ParsedLinkedInExperience>();
  for (const exp of experiences) {
    const key = `${exp.organization.toLowerCase()}::${exp.role_title.toLowerCase()}`;
    if (!uniqueExpMap.has(key)) {
      uniqueExpMap.set(key, exp);
    }
  }

  const uniqueSkillMap = new Map<string, ParsedLinkedInSkill>();
  for (const skill of skills) {
    const key = skill.name.toLowerCase();
    if (!uniqueSkillMap.has(key)) {
      uniqueSkillMap.set(key, skill);
    }
  }

  return {
    experiences: Array.from(uniqueExpMap.values()),
    skills: Array.from(uniqueSkillMap.values()),
    sourcesDetected,
    warnings,
  };
}

/**
 * Merges imported LinkedIn experiences and skills into existing portfolio lists
 * without clobbering curated MEGA internship certificates or supporting documents.
 */
export function mergeLinkedInRecords(params: {
  existingExperiences: ExperienceRecord[];
  existingSkills: SkillRecord[];
  importedExperiences: ParsedLinkedInExperience[];
  importedSkills: ParsedLinkedInSkill[];
}): LinkedInMergeSummary {
  const nextExperiences = params.existingExperiences.map((e) => ({ ...e }));
  let addedExperiences = 0;
  let updatedExperiences = 0;

  for (const imp of params.importedExperiences) {
    const impOrg = imp.organization.trim().toLowerCase();
    const impRole = imp.role_title.trim().toLowerCase();

    const matchIdx = nextExperiences.findIndex((existing) => {
      const exOrg = existing.organization.trim().toLowerCase();
      const exRole = existing.role_title.trim().toLowerCase();
      return (
        exRole === impRole &&
        (exOrg === impOrg || exOrg.includes(impOrg) || impOrg.includes(exOrg))
      );
    });

    if (matchIdx >= 0) {
      const current = nextExperiences[matchIdx];
      let changed = false;
      if (imp.description && imp.description !== current.description) {
        current.description = imp.description;
        changed = true;
      }
      if (imp.location_mode && imp.location_mode !== current.location_mode) {
        current.location_mode = imp.location_mode;
        changed = true;
      }
      if (imp.period_label && imp.period_label !== "Dates not specified" && imp.period_label !== current.period_label) {
        current.period_label = imp.period_label;
        changed = true;
      }
      if (changed) updatedExperiences++;
    } else {
      nextExperiences.push({
        id: randomUUID(),
        organization: imp.organization,
        role_title: imp.role_title,
        entry_type: imp.entry_type,
        location_mode: imp.location_mode,
        period_label: imp.period_label,
        description: imp.description,
        project_reference: imp.project_reference,
        slot_label:
          imp.entry_type === "internship" ? "LinkedIn Internship" : "Experience",
        display_order: nextExperiences.length + 1,
        is_published: true,
      });
      addedExperiences++;
    }
  }

  const nextSkills = params.existingSkills.map((s) => ({ ...s }));
  const existingSkillNames = new Set(
    nextSkills.map((s) => s.name.trim().toLowerCase())
  );
  let addedSkills = 0;
  let skippedDuplicateSkills = 0;

  for (const skill of params.importedSkills) {
    const key = skill.name.trim().toLowerCase();
    if (existingSkillNames.has(key)) {
      skippedDuplicateSkills++;
      continue;
    }
    existingSkillNames.add(key);

    const sameCategoryCount = nextSkills.filter(
      (s) => s.category === skill.category
    ).length;

    nextSkills.push({
      id: randomUUID(),
      name: skill.name,
      category: skill.category,
      display_order: sameCategoryCount + 1,
      is_published: true,
    });
    addedSkills++;
  }

  return {
    experiences: nextExperiences,
    skills: nextSkills,
    addedExperiences,
    updatedExperiences,
    addedSkills,
    skippedDuplicateSkills,
  };
}
