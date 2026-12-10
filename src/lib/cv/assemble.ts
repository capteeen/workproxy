import { applyClaimsToText } from "./claims";
import { cleanProse, cleanUnit, buildAllowed, type AllowedFacts } from "./check";
import { COURSES } from "./courses";
import {
  AI_EVALUATION_SKILLS,
  BRIDGE,
  contactLine,
  endKey,
  formatRange,
  jobHeading,
  locationLine,
  monthYear,
  closingLine,
  sortKey,
} from "./format";
import { fieldById, headlineFor, targetRoleFor } from "./fields";
import { GAP_REASONS, GRAD_YEAR_CUTOFF, UNKNOWN, chosenPlatformName, employerMatchesPlatform } from "./options";
import type { CvRequest, Flag, Job, ModelCopy, RenderJob, RenderModel, RenderSection } from "./types";

const REVIEW_HINT = /review|accura|audit|verif|inspect|complian|quality|document|reconcil|discrepan|standard|checklist|kyc/i;

function corpusFor(input: CvRequest): string {
  const rewritten = applyClaimsToText(input.rawText, input.claims);
  const jobs = input.jobs.filter((job) => job.include).map((job) => [
    job.employer, job.title, job.location, job.startMonth, job.startYear, job.endMonth, job.endYear,
    ...job.bullets.map((bullet) => applyClaimsToText(bullet, input.claims)),
  ].join("\n")).join("\n");
  const education = input.education.filter((item) => item.include).map((item) => `${item.credential} ${item.institution} ${item.year}`).join("\n");
  const earned = input.coursesEarned.map((course) => {
    const known = COURSES.find((item) => item.id === course.id);
    return known ? `${known.name} ${known.provider} ${course.month} ${course.year}` : "";
  }).join("\n");
  const platform = input.platformWork.selected
    ? `${chosenPlatformName(input.platform, input.otherPlatform)} ${input.platformWork.role} ${input.platformWork.startMonth} ${input.platformWork.startYear} ${input.platformWork.endYear}`
    : "";
  const gaps = input.gaps.filter((gap) => gap.reason).map((gap) => `${gap.reason} ${gap.startMonth} ${gap.startYear} ${gap.endYear}`).join("\n");
  return [
    rewritten,
    input.contact.name,
    input.contact.phone,
    input.contact.email,
    input.contact.city,
    input.contact.region,
    input.contact.country,
    jobs,
    education,
    earned,
    platform,
    gaps,
    input.tools.join("\n"),
    input.skills.join("\n"),
    input.rlhf ? "RLHF" : "",
  ].join("\n");
}

export function allowsRlhf(input: CvRequest): boolean {
  return input.mode === "platform" && input.rlhf;
}

function bulletsFor(job: Job, copy: ModelCopy, allowed: AllowedFacts, flags: Flag[], limit: number): string[] {
  const fromModel = copy.jobs.find((item) => item.id === job.id)?.bullets ?? [];
  const cleaned = fromModel.map((bullet) => cleanUnit(bullet, allowed, flags)).filter((bullet): bullet is string => Boolean(bullet));
  const source = cleaned.length
    ? cleaned
    : job.bullets
      .map((bullet) => applyClaimsToText(bullet, allowed.claims))
      .map((bullet) => cleanUnit(bullet, allowed, flags))
      .filter((bullet): bullet is string => Boolean(bullet));
  const unique = Array.from(new Set(source.map((bullet) => bullet.trim()).filter(Boolean)));
  if (unique.length) return unique.slice(0, limit);
  return ["Performed the duties of this role."];
}

function lineCount(model: RenderModel): number {
  let lines = 8 + Math.ceil(model.summary.length / 90);
  for (const section of model.sections) {
    lines += 2;
    lines += (section.paragraphs ?? []).reduce((sum, paragraph) => sum + Math.ceil(paragraph.length / 90), 0);
    lines += (section.bullets ?? []).length * 2;
    lines += (section.lines ?? []).length;
    lines += (section.jobs ?? []).reduce((sum, job) => sum + 2 + job.bullets.length * 2, 0);
  }
  return lines;
}

function shrink(model: RenderModel) {
  const trim = (limit: number) => {
    for (const section of model.sections) {
      if (section.bullets && section.bullets.length > limit) section.bullets = section.bullets.slice(0, limit);
      for (const job of section.jobs ?? []) {
        if (job.bullets.length > limit) job.bullets = job.bullets.slice(0, limit);
      }
    }
  };
  for (const limit of [3, 2, 1]) {
    if (lineCount(model) <= 92) return;
    trim(limit);
  }
}

function educationLines(input: CvRequest): { study: string[]; awards: string[] } {
  const study: string[] = [];
  const awards: string[] = [];
  for (const item of input.education) {
    if (!item.include || !item.credential.trim()) continue;
    const yearNumber = Number(item.year);
    const keepYear = item.year && item.year !== UNKNOWN && yearNumber >= GRAD_YEAR_CUTOFF;
    let line = item.credential.trim();
    if (item.institution.trim()) line += ` | ${item.institution.trim()}`;
    if (item.inProgress) line += " — In progress";
    else if (keepYear) line += `, ${item.year}`;
    if (item.kind === "award") awards.push(line);
    else study.push(line);
  }
  for (const selected of input.coursesEarned) {
    const course = COURSES.find((item) => item.id === selected.id);
    if (!course) continue;
    const when = monthYear(selected.month, selected.year);
    if (selected.status === "in_progress") {
      study.push(`${course.name} — ${course.provider} — In progress${when ? ` (started ${when})` : ""}`);
    } else {
      study.push(`${course.name} — ${course.provider}${when ? `, ${when}` : ""}`);
    }
  }
  return { study, awards };
}

function isOlder(job: Job): boolean {
  const end = endKey(job);
  if (end == null || end === 999999) return false;
  const year = Math.floor(end / 12);
  return year < GRAD_YEAR_CUTOFF;
}

function platformJobs(input: CvRequest): Job[] {
  const name = chosenPlatformName(input.platform, input.otherPlatform);
  return input.jobs.filter((job) => job.include && name && employerMatchesPlatform(job.employer, name));
}

function timelineJobs(input: CvRequest, aiMode: boolean): Job[] {
  const platformIds = new Set(aiMode ? platformJobs(input).map((job) => job.id) : []);
  return input.jobs.filter((job) => job.include && !platformIds.has(job.id) && (job.title || job.employer));
}

function renderJob(job: Job, copy: ModelCopy, allowed: AllowedFacts, flags: Flag[], limit: number, dropYears: boolean): RenderJob {
  const when = dropYears ? "" : formatRange(job);
  return {
    heading: jobHeading(job.title, job.employer, when, dropYears ? "" : job.location),
    meta: "",
    bullets: dropYears ? [] : bulletsFor(job, copy, allowed, flags, limit),
  };
}

function summaryFor(input: CvRequest, copy: ModelCopy, allowed: AllowedFacts, flags: Flag[], ai: boolean): string {
  const cleaned = cleanProse(copy.summary, allowed, flags);
  const bridgeMissing = ai && !/evaluating AI responses/i.test(cleaned);
  if (cleaned) return bridgeMissing ? `${cleaned} ${BRIDGE}` : cleaned;
  const recent = input.jobs.find((job) => job.include && (job.title || job.employer));
  const bits: string[] = [];
  if (recent) bits.push([recent.title, recent.employer].filter(Boolean).join(" at ") + ".");
  const years = input.jobs.filter((job) => job.include && job.startYear).map((job) => Number(job.startYear)).filter(Boolean);
  if (years.length) bits.push(`Work history on this CV includes ${Math.min(...years)}.`);
  if (ai) bits.push(BRIDGE);
  return bits.join(" ");
}

function skillSection(input: CvRequest, copy: ModelCopy, allowed: AllowedFacts, flags: Flag[]): RenderSection {
  if (input.mode === "job") {
    const items = Array.from(new Set([...input.skills, ...input.tools])).filter(Boolean);
    return { title: "SKILLS", paragraphs: items.length ? [items.join(", ")] : [] };
  }
  const expertise = cleanUnit(copy.fieldExpertise, allowed, flags)
    ?? `${fieldById(input.field).headline}, applied to accuracy, reasoning, and checks against a standard.`;
  const tools = input.tools.filter(Boolean);
  const evaluation = allowsRlhf(input) ? `${AI_EVALUATION_SKILLS}, RLHF review.` : `${AI_EVALUATION_SKILLS}.`;
  const paragraphs = [`AI Evaluation: ${evaluation}`, `Field expertise: ${expertise}`];
  if (tools.length) paragraphs.push(`Tools: ${tools.join(", ")}.`);
  if (input.skills.length) paragraphs.push(`Also listed: ${input.skills.join(", ")}.`);
  return { title: "SKILLS", paragraphs };
}

export function assembleCv(input: CvRequest, copy: ModelCopy): { apply: RenderModel; target: RenderModel | null } {
  const corpus = corpusFor(input);
  const allowed = buildAllowed(input, corpus);
  if (allowsRlhf(input)) allowed.numbers = allowed.numbers;
  const flags: Flag[] = [];
  const ai = input.mode === "platform";
  const limit = input.jobs.filter((job) => job.include).length <= 2 ? 4 : 3;

  const headline = ai
    ? (() => {
      const proposed = cleanUnit(copy.headline, allowed, flags);
      const parts = (proposed ?? "").split("|").map((part) => part.trim()).filter(Boolean);
      if (proposed && parts.length === 3 && !/not held|plan to take/i.test(proposed)) return parts.join(" | ");
      return headlineFor(input.field, input.rawText);
    })()
    : "";

  const summary = summaryFor(input, copy, allowed, flags, ai);
  const highlights = ai
    ? (copy.highlights.map((item) => cleanUnit(item, allowed, flags)).filter((item): item is string => Boolean(item)).slice(0, 5))
    : [];
  const highlightFallback = highlights.length
    ? highlights
    : ai
      ? input.jobs.filter((job) => job.include).flatMap((job) => job.bullets)
        .map((bullet) => applyClaimsToText(bullet, input.claims))
        .filter((bullet) => REVIEW_HINT.test(bullet))
        .map((bullet) => cleanUnit(bullet, allowed, flags))
        .filter((bullet): bullet is string => Boolean(bullet))
        .slice(0, 4)
      : [];

  const recent: { key: number; job: RenderJob }[] = [];
  const earlier: RenderJob[] = [];
  for (const job of timelineJobs(input, ai)) {
    if (isOlder(job)) earlier.push(renderJob(job, copy, allowed, flags, limit, true));
    else recent.push({ key: endKey(job) ?? sortKey(job), job: renderJob(job, copy, allowed, flags, limit, false) });
  }
  for (const gap of input.gaps.filter((item) => item.reason)) {
    const label = GAP_REASONS.find((reason) => reason.id === gap.reason)?.label ?? "Other";
    const when = formatRange({
      startMonth: gap.startMonth,
      startYear: gap.startYear,
      endMonth: gap.endMonth,
      endYear: gap.endYear,
      current: false,
    });
    const key = (Number(gap.endYear) || Number(gap.startYear) || 0) * 12;
    recent.push({ key, job: { heading: jobHeading(label, "", when, ""), meta: "", bullets: [] } });
  }
  const orderedRecent = recent.sort((a, b) => b.key - a.key).map((item) => item.job);

  const sections: RenderSection[] = [];
  if (summary) sections.push({ title: "PROFESSIONAL SUMMARY", paragraphs: [summary] });
  if (highlightFallback.length) sections.push({ title: "EVALUATION & QA HIGHLIGHTS", bullets: highlightFallback });
  sections.push(skillSection(input, copy, allowed, flags));

  if (ai) {
    const matchedPlatformJobs = platformJobs(input);
    const aiJobs = matchedPlatformJobs.map((job) => renderJob(job, copy, allowed, flags, limit, false));
    if (input.platformWork.selected && matchedPlatformJobs.length === 0) {
      const name = chosenPlatformName(input.platform, input.otherPlatform);
      if (name && input.platformWork.role && input.platformWork.startYear) {
        aiJobs.unshift({
          heading: jobHeading(
            input.platformWork.role,
            name,
            formatRange({
              startMonth: input.platformWork.startMonth,
              startYear: input.platformWork.startYear,
              endMonth: input.platformWork.endMonth,
              endYear: input.platformWork.endYear,
              current: input.platformWork.current,
            }),
            "Remote",
          ),
          meta: "",
          bullets: ["Did this role on the platform during the dates above."],
        });
      }
    }
    const practice = input.practiceInclude
      ? (copy.practiceBullets.length ? copy.practiceBullets : input.practiceNotes)
        .map((bullet) => cleanUnit(bullet, allowed, flags))
        .filter((bullet): bullet is string => Boolean(bullet))
      : [];
    if (aiJobs.length || practice.length) {
      sections.push({
        title: "AI / DATA EXPERIENCE",
        paragraphs: practice.length ? ["AI Training Practice & Project Work — practice only, not a job."] : undefined,
        jobs: aiJobs,
        bullets: practice,
      });
    }
  }

  if (orderedRecent.length) sections.push({ title: "PROFESSIONAL EXPERIENCE", jobs: orderedRecent });
  if (earlier.length) sections.push({ title: "EARLIER EXPERIENCE", jobs: earlier });

  const education = educationLines(input);
  if (education.study.length) sections.push({ title: "EDUCATION & CERTIFICATIONS", lines: education.study });
  if (education.awards.length) sections.push({ title: "AWARDS", lines: education.awards });

  const apply: RenderModel = {
    kind: "apply",
    name: input.contact.name.trim(),
    contact: contactLine(input.contact),
    headline,
    summary,
    sections,
    closing: ai && (input.english === "Native" || input.english === "Fluent")
      ? closingLine(input.english, input.contact.country, input.remote)
      : "",
    flags,
  };
  shrink(apply);
  stripBlocked(apply, input, flags);

  const target = input.mode === "platform" && input.includeTargetPreview
    ? targetModel(input, copy, allowed, flags, apply)
    : null;
  return { apply, target };
}

function stripBlocked(model: RenderModel, input: CvRequest, flags: Flag[]) {
  const blocked = new Set(
    input.coursesPlan
      .map((id) => COURSES.find((course) => course.id === id)?.name.toLowerCase())
      .filter((name): name is string => Boolean(name)),
  );
  const drop = (text: string) => {
    const lower = text.toLowerCase();
    if ([...blocked].some((name) => name.length > 8 && lower.includes(name))) return true;
    if (/not held yet|not earned yet|plan to take|\[start date\]/i.test(text)) return true;
    return false;
  };
  for (const section of model.sections) {
    const before = JSON.stringify(section);
    if (section.paragraphs) section.paragraphs = section.paragraphs.filter((line) => !drop(line));
    if (section.bullets) section.bullets = section.bullets.filter((line) => !drop(line));
    if (section.lines) section.lines = section.lines.filter((line) => !drop(line));
    if (section.jobs) {
      section.jobs = section.jobs.map((job) => ({ ...job, bullets: job.bullets.filter((line) => !drop(line)) }));
    }
    if (before !== JSON.stringify(section)) {
      flags.push({ kind: "other", detail: "Removed target-preview wording from the CV used to apply." });
    }
  }
}

function targetModel(input: CvRequest, copy: ModelCopy, allowed: AllowedFacts, flags: Flag[], apply: RenderModel): RenderModel {
  const roleBullets = copy.suggestedRoleBullets
    .map((bullet) => cleanUnit(bullet, allowed, flags))
    .filter((bullet): bullet is string => Boolean(bullet))
    .slice(0, 4);
  const bullets = roleBullets.length >= 2 ? roleBullets : canonicalRoleBullets(fieldById(input.field).headline);
  const place = locationLine(input.contact) || "Remote";
  const roleTitle = targetRoleFor(input.field, input.rawText);

  const sections: RenderSection[] = [];
  const summary = apply.sections.find((section) => section.title.includes("SUMMARY"));
  if (summary) sections.push(summary);
  sections.push({
    title: "SUGGESTED TARGET ROLE (NOT HELD YET)",
    jobs: [{
      heading: roleTitle,
      meta: `Independent · Remote (${place}) | [Start date] – [End date]`,
      bullets,
    }],
  });
  const experience = apply.sections.find((section) => section.title === "PROFESSIONAL EXPERIENCE");
  if (experience) sections.push({ ...experience, title: "PROFESSIONAL EXPERIENCE (REAL)" });
  const ai = apply.sections.find((section) => section.title.startsWith("AI / DATA"));
  if (ai) sections.push({ ...ai, title: "AI / DATA EXPERIENCE (REAL)" });
  const plan = input.coursesPlan
    .map((id) => COURSES.find((course) => course.id === id))
    .filter((course): course is (typeof COURSES)[number] => Boolean(course));
  if (plan.length) {
    sections.push({
      title: "COURSES TO COMPLETE (NOT EARNED YET)",
      note: "Shown as goals. Add each one to the real CV only after it is finished, with its real completion date.",
      lines: plan.map((course) => `${course.name} — ${course.provider}`),
    });
  }
  const education = apply.sections.find((section) => section.title.startsWith("EDUCATION"));
  if (education) sections.push({ ...education, title: "EDUCATION (REAL)" });
  const awards = apply.sections.find((section) => section.title === "AWARDS");
  if (awards) sections.push({ ...awards, title: "AWARDS (REAL)" });

  return {
    kind: "target",
    name: apply.name,
    contact: apply.contact,
    headline: apply.headline,
    summary: apply.summary,
    sections,
    closing: apply.closing,
    flags: [],
  };
}

function canonicalRoleBullets(field: string): string[] {
  const topic = field.toLowerCase();
  return [
    `Score AI responses on ${topic} topics against a rubric for accuracy, helpfulness, clarity, and guideline adherence.`,
    "Check instruction-following, required format, and constraints, and flag hallucinations, compliance errors, and unsafe advice.",
    "Fact-check claims, calculations, and citations against authoritative sources for this field.",
    "Compare paired model outputs side by side and write a rationale for each ranking that names the specific errors.",
  ];
}
