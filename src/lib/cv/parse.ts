import { findClaims } from "./claims";
import { inferField } from "./fields";
import {
  COMMON_TOOLS,
  canonicalCountry,
  canonicalMonth,
  canonicalRegion,
  isCountryName,
  isUkNation,
} from "./options";
import type { Contact, Education, Job, ParsedCv } from "./types";

const MONTH =
  "(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)";
const YEAR = "(?:19|20)\\d{2}";
const START = `(?:(?:${MONTH})\\.?\\s+)?${YEAR}|\\d{1,2}[\\/-]${YEAR}`;
const END = `(?:Present|Current|Now|Ongoing|(?:${MONTH})\\.?\\s+${YEAR}|${YEAR}|\\d{1,2}[\\/-]${YEAR})`;
const DATE_RANGE = new RegExp(`\\b(?:${START})\\s*(?:–|—|-|to)\\s*(?:${END})\\b`, "i");

type SectionId = "header" | "summary" | "experience" | "education" | "certifications" | "skills" | "awards" | "practice";

const HEADINGS: { id: Exclude<SectionId, "header">; re: RegExp }[] = [
  { id: "summary", re: /^(?:professional\s+)?(?:summary|profile|objective|about(?:\s+me)?)$/i },
  { id: "experience", re: /^(?:(?:professional|work)\s+)?(?:experience|employment|work\s+history|career\s+history)(?:\s+history)?$/i },
  { id: "education", re: /^(?:education|academic(?:\s+background)?|qualifications)(?:\s+(?:&|and)\s+certifications?)?$/i },
  { id: "certifications", re: /^(?:certifications?|certificates|licen[cs]es|professional\s+development)$/i },
  { id: "skills", re: /^(?:(?:technical\s+)?skills|core\s+competencies|competencies|areas\s+of\s+expertise)$/i },
  { id: "awards", re: /^awards?(?:\s+(?:&|and)\s+(?:recognition|honou?rs))?$/i },
  { id: "practice", re: /^(?:ai\s+)?(?:training\s+)?practice(?:\s+(?:&|and)\s+projects?)?$/i },
];

function headingId(line: string): Exclude<SectionId, "header"> | null {
  const cleaned = line.trim().replace(/[:\s]+$/g, "");
  if (!cleaned || cleaned.length > 70) return null;
  return HEADINGS.find((heading) => heading.re.test(cleaned))?.id ?? null;
}

function isBullet(line: string): boolean {
  return /^\s*(?:[-*•●▪]|\d+[.)])\s+\S/.test(line);
}

function bulletText(line: string): string {
  return line.replace(/^\s*(?:[-*•●▪]|\d+[.)])\s+/, "").trim();
}

function looksLikeLocation(value: string): boolean {
  const text = value.trim();
  if (!text || text.length > 70) return false;
  if (/^(remote|hybrid|on-?site)$/i.test(text)) return true;
  return text.includes(",");
}

function looksLikeStreet(line: string): boolean {
  return /^\d+\s+.+\b(street|st|avenue|ave|road|rd|drive|dr|lane|ln|blvd|boulevard|way|close|crescent|court|ct)\b/i.test(line.trim());
}

function parseRange(raw: string): Pick<Job, "startMonth" | "startYear" | "endMonth" | "endYear" | "current"> {
  const parts = raw.split(/\s*(?:–|—|-|to)\s*/i);
  const start = parsePart(parts[0] ?? "");
  const endRaw = parts[1] ?? "";
  const current = /present|current|now|ongoing/i.test(endRaw);
  const end = current ? { month: "", year: "" } : parsePart(endRaw);
  return {
    startMonth: start.month,
    startYear: start.year,
    endMonth: end.month,
    endYear: end.year,
    current,
  };
}

function parsePart(raw: string): { month: string; year: string } {
  const slash = raw.match(/\b(\d{1,2})[/-]((?:19|20)\d{2})\b/);
  if (slash) {
    const monthNumber = Number(slash[1]);
    const month = monthNumber >= 1 && monthNumber <= 12
      ? ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][monthNumber - 1]
      : "";
    return { month, year: slash[2] };
  }
  const year = raw.match(/\b(?:19|20)\d{2}\b/)?.[0] ?? "";
  const monthMatch = raw.match(new RegExp(MONTH, "i"));
  return { month: monthMatch ? canonicalMonth(monthMatch[0]) : "", year };
}

function emptyJob(partial: Partial<Job> & Pick<Job, "id">): Job {
  return {
    employer: "",
    title: "",
    location: "",
    startMonth: "",
    startYear: "",
    endMonth: "",
    endYear: "",
    current: false,
    bullets: [],
    include: true,
    ...partial,
  };
}

function parseJobs(lines: string[]): Job[] {
  const jobs: Job[] = [];
  let lookback: string[] = [];
  let current: Job | null = null;

  const pushCurrent = () => {
    if (!current) return;
    if (current.title || current.employer) jobs.push(current);
    current = null;
  };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    const dated = line.match(DATE_RANGE);
    if (dated && !isBullet(line)) {
      pushCurrent();
      const before = line.slice(0, dated.index ?? 0).replace(/[\s|,:;-]+$/g, "").trim();
      const after = line.slice((dated.index ?? 0) + dated[0].length).replace(/^[\s|,:;-]+/g, "").trim();
      let title = "";
      let employer = "";
      let location = "";
      const beforeParts = before.split("|").map((part) => part.trim()).filter(Boolean);
      if (beforeParts.length >= 2) {
        title = beforeParts[0];
        employer = beforeParts[1];
      } else if (beforeParts.length === 1) {
        employer = beforeParts[0];
      }
      if (after && looksLikeLocation(after)) location = after;
      else if (after && !employer) employer = after;

      const rows = lookback.map((item) => item.trim()).filter((item) => item && !isBullet(item));
      if (!title && rows.length) {
        const last = rows[rows.length - 1];
        const pieces = last.split("|").map((part) => part.trim()).filter(Boolean);
        if (pieces.length >= 2) {
          title = pieces[0];
          if (!employer) employer = pieces[1];
        } else {
          title = last;
          if (!employer && rows.length >= 2) employer = rows[rows.length - 2].split("|")[0].trim();
        }
      }
      lookback = [];
      current = emptyJob({
        id: `job-${jobs.length + 1}`,
        title,
        employer,
        location,
        ...parseRange(dated[0]),
      });
      continue;
    }

    if (isBullet(line)) {
      if (current) current.bullets.push(bulletText(line));
      continue;
    }

    if (current && current.bullets.length === 0 && !current.location && looksLikeLocation(line) && line.length < 60) {
      current.location = line;
      continue;
    }

    if (current && (/[.!?]$/.test(line) || line.length > 90)) {
      current.bullets.push(bulletText(line));
      continue;
    }

    lookback.push(line);
    if (lookback.length > 4) lookback.shift();
  }
  pushCurrent();
  return jobs.filter((job) => job.title || job.employer);
}

function parseEducation(lines: string[], kind: Education["kind"], start: number): Education[] {
  const items: Education[] = [];
  for (const raw of lines) {
    const line = raw.replace(/^[\s•*-]+/, "").trim();
    if (!line || headingId(line)) continue;
    const years = line.match(/\b(?:19|20)\d{2}\b/g);
    const year = years ? years[years.length - 1] : "";
    const pieces = line.split("|").map((part) => part.trim()).filter(Boolean);
    const cleaned = pieces.map((part) => part.replace(/,?\s*(?:19|20)\d{2}\s*$/g, "").trim()).filter(Boolean);
    const credential = cleaned[0] ?? "";
    const institution = cleaned[1] ?? "";
    if (!credential) continue;
    const inProgress = /in\s+progress|ongoing|expected/i.test(line);
    let resolved: Education["kind"] = kind;
    if (/award|honou?r|recognition|dean'?s list/i.test(line)) resolved = "award";
    else if (/certificate|certification|licen[cs]e/i.test(line) && !/diploma/i.test(line)) resolved = "certification";
    items.push({
      id: `edu-${start + items.length + 1}`,
      credential,
      institution,
      year,
      inProgress,
      kind: resolved,
      include: true,
    });
  }
  return items;
}

function parseLocation(line: string): Pick<Contact, "city" | "region" | "country"> | null {
  if (line.length > 80 || /@|https?:|linkedin/i.test(line) || looksLikeStreet(line)) return null;
  const parts = line.split(",").map((part) => part.trim()).filter(Boolean);
  if (parts.length < 2 || parts.length > 4) return null;
  if (parts.some((part) => part.length > 40 || /\d{3,}/.test(part))) return null;
  const last = parts[parts.length - 1];
  if (parts.length >= 3 && (isCountryName(last) || last.length > 2)) {
    const country = isCountryName(last) ? canonicalCountry(last) : isUkNation(last) ? "United Kingdom" : canonicalCountry(last);
    const regionSource = parts[parts.length - 2];
    return {
      city: parts.slice(0, parts.length - 2).join(", "),
      region: isUkNation(regionSource) ? regionSource : canonicalRegion(regionSource),
      country: isUkNation(last) ? "United Kingdom" : country,
    };
  }
  if (isCountryName(last)) {
    return { city: parts.slice(0, -1).join(", "), region: "", country: canonicalCountry(last) };
  }
  if (isUkNation(last)) {
    return { city: parts.slice(0, -1).join(", "), region: last, country: "United Kingdom" };
  }
  return { city: parts[0], region: canonicalRegion(last), country: "" };
}

function emptyContact(): Contact {
  return { name: "", phone: "", email: "", linkedin: "", city: "", region: "", country: "" };
}

function parseContact(lines: string[]): Contact {
  const contact = emptyContact();
  const header: string[] = [];
  for (const line of lines) {
    if (headingId(line)) break;
    header.push(line.trim());
  }
  const pool = header.filter(Boolean);
  for (const line of pool) {
    if (!contact.email) contact.email = line.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? "";
    if (!contact.phone) {
      const phone = line.match(/(?:\+\d{1,3}[\s.-]*)?(?:\(\d{3}\)|\d{3})[\s.-]*\d{3}[\s.-]*\d{4}/);
      contact.phone = phone?.[0]?.trim() ?? "";
    }
    if (!contact.linkedin) {
      contact.linkedin = line.match(/(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_-]+/i)?.[0] ?? "";
    }
    if (!contact.city) {
      const location = parseLocation(line);
      if (location) {
        contact.city = location.city;
        contact.region = location.region;
        contact.country = location.country;
      }
    }
  }
  for (const line of pool) {
    if (!line || line === contact.email || line.includes("@")) continue;
    if (contact.phone && line.includes(contact.phone)) continue;
    if (/linkedin/i.test(line) || looksLikeStreet(line) || parseLocation(line) || headingId(line)) continue;
    if (/\d{3}/.test(line)) continue;
    const words = line.split(/\s+/);
    if (words.length >= 2 && words.length <= 6 && line.length < 60) {
      contact.name = line;
      break;
    }
  }
  return contact;
}

function skillTokens(lines: string[]): string[] {
  const tokens = lines
    .flatMap((line) => line.split(/[,;|•●]/))
    .map((token) => token.replace(/^[\s*-]+/, "").trim())
    .filter((token) => token.length > 1 && token.length < 40 && !headingId(token));
  return Array.from(new Set(tokens));
}

function toolsIn(text: string, skills: string[]): string[] {
  const hay = text.toLowerCase();
  const found = COMMON_TOOLS.filter((tool) => hay.includes(tool.toLowerCase()));
  for (const skill of skills) {
    const match = COMMON_TOOLS.find((tool) => tool.toLowerCase() === skill.toLowerCase());
    if (match && !found.includes(match)) found.push(match);
  }
  return found;
}

export function normalizeExtracted(text: string): string {
  let next = text.replace(/\r/g, "").replace(/\u00a0/g, " ").replace(/[ \t]+\n/g, "\n");
  for (const heading of ["PROFESSIONAL SUMMARY", "PROFESSIONAL EXPERIENCE", "WORK EXPERIENCE", "EMPLOYMENT HISTORY", "EXPERIENCE", "EDUCATION", "SKILLS", "CERTIFICATIONS", "AWARDS"]) {
    next = next.replace(new RegExp(`\\s+(${heading})\\b`, "gi"), "\n$1");
  }
  return next.replace(/\n{3,}/g, "\n\n").trim();
}

export function parseCv(raw: string): ParsedCv {
  const rawText = normalizeExtracted(raw);
  const lines = rawText.split("\n");
  const blocks: { id: SectionId; lines: string[] }[] = [{ id: "header", lines: [] }];
  for (const line of lines) {
    const id = headingId(line);
    if (id) blocks.push({ id, lines: [] });
    else blocks[blocks.length - 1].lines.push(line);
  }
  const linesFor = (id: SectionId) => blocks.filter((block) => block.id === id).flatMap((block) => block.lines);
  const experienceLines = linesFor("experience");
  const jobs = parseJobs(experienceLines.length ? experienceLines : lines.slice(6));
  const education = [
    ...parseEducation(linesFor("education"), "degree", 0),
    ...parseEducation(linesFor("certifications"), "certification", 100),
    ...parseEducation(linesFor("awards"), "award", 200),
  ];
  const skills = skillTokens(linesFor("skills")).filter((skill) => !COMMON_TOOLS.some((tool) => tool.toLowerCase() === skill.toLowerCase()));
  const practiceNotes = linesFor("practice").map((line) => bulletText(line.trim())).filter((line) => line && !headingId(line)).slice(0, 6);
  return {
    rawText,
    contact: parseContact(lines),
    jobs,
    education,
    skills,
    tools: toolsIn(rawText, skillTokens(linesFor("skills"))),
    practiceNotes,
    claims: findClaims(rawText),
    field: inferField(rawText),
  };
}
