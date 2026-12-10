import { aboutForm } from "./claims";
import { COURSES } from "./courses";
import { KNOWN_PLATFORMS, chosenPlatformName, employerMatchesPlatform, textMentionsPlatform } from "./options";
import type { Claim, CvRequest, Flag } from "./types";

const DEGREE_PATTERNS: { re: RegExp; token: string }[] = [
  { re: /\bph\.?d\b|\bdoctorate\b/i, token: "phd" },
  { re: /\bmba\b/i, token: "mba" },
  { re: /\bb\.?sc\b|\bbachelor(?:'s)?\b/i, token: "bachelor" },
  { re: /\bm\.?sc\b|\bmaster(?:'s|s)\b/i, token: "master" },
  { re: /\bdiploma\b/i, token: "diploma" },
  { re: /\bassociate(?:'s)?\s+degree\b/i, token: "associate" },
  { re: /\bll\.?b\b/i, token: "llb" },
];

const NUMBER_RE = /\b\d{1,3}(?:,\d{3})+(?:\.\d+)?%?|\b\d+(?:\.\d+)?%?/g;
const QUANTITY_RE = /\b(?:hundreds|thousands|millions|billions|dozens)\b/gi;
const ORG_RE = /\b([A-Z][A-Za-z0-9&.'-]*(?:\s+[A-Z][A-Za-z0-9&.'-]*){0,3})\s+(?:Inc\.?|LLC|L\.L\.C\.|Ltd\.?|LLP|PLC|GmbH|Corp\.?)\b/g;
const AT_RE = /\b(?:at|with|joined)\s+([A-Z][A-Za-z0-9&.'-]+(?:\s+[A-Z][A-Za-z0-9&.'-]+){0,3})/g;
const BIO_RE = /\bdate of birth\b|\bd\.?o\.?b\.?\b|\bgender\s*:|\bborn on\b/i;

export type AllowedFacts = {
  corpus: string;
  numbers: Set<string>;
  claims: Claim[];
  platforms: Set<string>;
  applyingTo: string;
  degreeTokens: Set<string>;
  blockedCourseNames: string[];
  rlhf: boolean;
};

function numberTokens(text: string): string[] {
  const tokens: string[] = [];
  NUMBER_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = NUMBER_RE.exec(text))) tokens.push(match[0].replace(/,/g, ""));
  return tokens;
}

function degreeTokens(text: string): Set<string> {
  const tokens = new Set<string>();
  for (const pattern of DEGREE_PATTERNS) {
    if (pattern.re.test(text)) tokens.add(pattern.token);
  }
  return tokens;
}

export function buildAllowed(input: CvRequest, corpus: string): AllowedFacts {
  const platforms = new Set<string>();
  const applying = input.mode === "platform" ? chosenPlatformName(input.platform, input.otherPlatform) : "";
  for (const job of input.jobs) {
    if (!job.include) continue;
    for (const name of KNOWN_PLATFORMS) {
      if (employerMatchesPlatform(job.employer, name)) platforms.add(name);
    }
  }
  if (input.platformWork.selected && applying) platforms.add(applying);

  const earnedIds = new Set(input.coursesEarned.map((course) => course.id));
  const blockedCourseNames = COURSES
    .filter((course) => !earnedIds.has(course.id))
    .map((course) => course.name);

  const educationText = input.education.filter((item) => item.include).map((item) => `${item.credential} ${item.institution}`).join("\n");
  return {
    corpus,
    numbers: new Set(numberTokens(corpus)),
    claims: input.claims,
    platforms,
    applyingTo: applying,
    degreeTokens: degreeTokens(`${corpus}\n${educationText}`),
    blockedCourseNames,
    rlhf: input.rlhf,
  };
}

function clip(text: string): string {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 140 ? `${clean.slice(0, 137)}…` : clean;
}

export function violation(text: string, allowed: AllowedFacts): Flag | null {
  if (BIO_RE.test(text)) {
    return { kind: "other", detail: "Removed a line that looked like date of birth or gender." };
  }
  if (/\brlhf\b|reinforcement learning from human feedback/i.test(text) && !allowed.rlhf) {
    return { kind: "rlhf", detail: "Removed an RLHF claim. RLHF is included only when Yes is selected." };
  }

  for (const claim of allowed.claims) {
    if (!text.includes(claim.phrase)) continue;
    if (claim.decision === "remove") {
      return { kind: "number", detail: `Removed a large claim you asked to delete (“${claim.phrase}”).` };
    }
    if (claim.decision === "about" && !text.includes(aboutForm(claim.phrase))) {
      return { kind: "number", detail: `Removed “${claim.phrase}” because you asked for an about figure.` };
    }
  }

  NUMBER_RE.lastIndex = 0;
  let numberMatch: RegExpExecArray | null;
  while ((numberMatch = NUMBER_RE.exec(text))) {
    const token = numberMatch[0].replace(/,/g, "");
    if (!allowed.numbers.has(token)) {
      return { kind: "number", detail: `Removed a number that is not in the CV or your selections (“${numberMatch[0]}”).` };
    }
  }

  QUANTITY_RE.lastIndex = 0;
  let quantity: RegExpExecArray | null;
  while ((quantity = QUANTITY_RE.exec(text))) {
    if (!new RegExp(`\\b${quantity[0]}\\b`, "i").test(allowed.corpus)) {
      return { kind: "number", detail: `Removed a quantity that is not in the CV (“${quantity[0]}”).` };
    }
  }

  for (const name of KNOWN_PLATFORMS) {
    const loose = name === allowed.applyingTo && !allowed.platforms.has(name);
    if (textMentionsPlatform(text, name, loose) && !allowed.platforms.has(name)) {
      return { kind: "platform", detail: `Removed “${name}”. An AI platform is listed only when you select it as real past work.` };
    }
  }

  for (const pattern of DEGREE_PATTERNS) {
    if (pattern.re.test(text) && !allowed.degreeTokens.has(pattern.token)) {
      return { kind: "degree", detail: "Removed a degree that is not in the CV or your confirmed education." };
    }
  }

  const lower = text.toLowerCase();
  for (const name of allowed.blockedCourseNames) {
    if (name.length > 8 && lower.includes(name.toLowerCase())) {
      return { kind: "certificate", detail: `Removed “${name}”. Courses you plan to take stay off the CV you apply with.` };
    }
  }

  ORG_RE.lastIndex = 0;
  let org: RegExpExecArray | null;
  while ((org = ORG_RE.exec(text))) {
    if (!allowed.corpus.toLowerCase().includes(org[0].toLowerCase())) {
      return { kind: "employer", detail: `Removed an organization that is not in the CV (“${org[0]}”).` };
    }
  }

  AT_RE.lastIndex = 0;
  let at: RegExpExecArray | null;
  while ((at = AT_RE.exec(text))) {
    const name = at[1];
    if (name.length < 3) continue;
    if (/^(The|This|That|Remote|Present|English|January|February|March|April|May|June|July|August|September|October|November|December)$/.test(name)) continue;
    const inCorpus = allowed.corpus.toLowerCase().includes(name.toLowerCase());
    const acronym = /^[A-Z]{2,6}$/.test(name);
    const multi = name.split(/\s+/).length >= 2;
    if ((acronym || multi) && !inCorpus) {
      return { kind: "employer", detail: `Removed an employer that is not in the CV (“${name}”).` };
    }
  }

  return null;
}

export function cleanUnit(text: string, allowed: AllowedFacts, flags: Flag[]): string | null {
  const trimmed = text.trim();
  if (!trimmed) return null;
  const problem = violation(trimmed, allowed);
  if (!problem) return trimmed;
  flags.push({ ...problem, detail: `${problem.detail} Dropped: “${clip(trimmed)}”.` });
  return null;
}

export function cleanProse(text: string, allowed: AllowedFacts, flags: Flag[]): string {
  const parts = text.split(/(?<=[.!?])\s+/).map((part) => part.trim()).filter(Boolean);
  const kept = parts.filter((part) => cleanUnit(part, allowed, flags));
  return kept.join(" ");
}
