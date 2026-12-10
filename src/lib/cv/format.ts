import { monthIndex, UNKNOWN } from "./options";
import type { Contact, EnglishLevel, Job, RemoteSetup } from "./types";

export type Spelling = "US" | "CA" | "UK";

export function spellingFor(country: string): Spelling {
  if (country === "United States") return "US";
  if (country === "Canada") return "CA";
  return "UK";
}

export const SPELLING_GUIDE: Record<Spelling, string> = {
  US: "Use US spelling (organize, color, labeled, honor, center, toward).",
  CA: "Use Canadian spelling (organize, colour, centre, honour, cheque for a bank cheque).",
  UK: "Use UK spelling (organise, colour, labelled, honour, centre, towards).",
};

export function basedPhrase(country: string): string {
  if (country === "United States") return "U.S.-based";
  if (country === "Canada") return "Canada-based";
  if (country === "United Kingdom") return "UK-based";
  if (!country) return "remote";
  return `${country}-based`;
}

export function locationLine(contact: Contact): string {
  return [contact.city, contact.region, contact.country].map((part) => part.trim()).filter(Boolean).join(", ");
}

export function contactLine(contact: Contact): string {
  const linkedin = contact.linkedin
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "");
  return [locationLine(contact), contact.phone.trim(), contact.email.trim(), linkedin]
    .filter(Boolean)
    .join(" | ");
}

export function monthYear(month: string, year: string): string {
  const m = month && month !== UNKNOWN ? month : "";
  const y = year && year !== UNKNOWN ? year : "";
  return [m, y].filter(Boolean).join(" ");
}

export function formatRange(job: Pick<Job, "startMonth" | "startYear" | "endMonth" | "endYear" | "current">): string {
  const start = monthYear(job.startMonth, job.startYear);
  if (job.current) return start ? `${start} – Present` : "Present";
  const end = monthYear(job.endMonth, job.endYear);
  if (start && end) return `${start} – ${end}`;
  return start || end;
}

export function jobHeading(title: string, employer: string, when: string, location: string): string {
  return [title.trim(), employer.trim(), when.trim(), location.trim()].filter(Boolean).join(" | ");
}

export function closingLine(english: EnglishLevel, country: string, remote: RemoteSetup): string {
  const parts = [`${english} English speaker, ${basedPhrase(country)}`];
  const gear: string[] = [];
  if (remote.computer) gear.push("Own computer");
  if (remote.webcam) gear.push("webcam");
  if (remote.headset) gear.push("headset");
  if (gear.length === 3) parts.push("Own computer, webcam & headset");
  else if (gear.length === 1 && remote.computer) parts.push("Own computer");
  else if (gear.length) parts.push(gear.join(", ").replace(/^webcam/, "Webcam").replace(/^headset/, "Headset"));
  if (remote.internet) parts.push("High-speed internet");
  parts.push("Available for remote, flexible hours");
  return parts.join(" | ");
}

export function yearNumber(year: string): number | null {
  if (!/^\d{4}$/.test(year)) return null;
  return Number(year);
}

export function sortKey(job: Job): number {
  const year = Number(job.startYear) || 0;
  return year * 12 + monthIndex(job.startMonth);
}

export function endKey(job: Job): number | null {
  if (job.current) return 999999;
  const year = Number(job.endYear);
  if (!year) return null;
  return year * 12 + (monthIndex(job.endMonth) || 12);
}

export const BRIDGE =
  "Brings the same rubric-based, detail-focused method to evaluating AI responses.";

export const AI_EVALUATION_SKILLS =
  "Rubric-based scoring, side-by-side response comparison, instruction-following and constraint checks, fact-checking against authoritative sources, written rationales, hallucination and safety flagging";

export const TARGET_BANNER =
  "TARGET CV: GOALS, NOT CURRENT EXPERIENCE. NOT FOR JOB APPLICATIONS.";

export const TARGET_FOOTER =
  "Suggested role and courses on this preview are goals, not held or earned. Not for job applications.";
