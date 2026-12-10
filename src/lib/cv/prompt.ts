import { applyClaimsToText } from "./claims";
import { SPELLING_GUIDE, spellingFor } from "./format";
import { fieldById } from "./fields";
import { chosenPlatformName } from "./options";
import type { CvRequest } from "./types";

export function buildPrompt(input: CvRequest): string {
  const ai = input.mode === "platform";
  const facts = {
    person: input.contact,
    spelling: SPELLING_GUIDE[spellingFor(input.contact.country)],
    field: fieldById(input.field).label,
    mode: input.mode,
    applyingTo: ai ? chosenPlatformName(input.platform, input.otherPlatform) : "",
    jobDescription: input.mode === "job" ? input.jobDescription.slice(0, 8000) : "",
    rlhf: ai && input.rlhf,
    jobs: input.jobs.filter((job) => job.include).map((job) => ({
      id: job.id,
      employer: job.employer,
      title: job.title,
      location: job.location,
      start: [job.startMonth, job.startYear].filter(Boolean).join(" "),
      end: job.current ? "Present" : [job.endMonth, job.endYear].filter(Boolean).join(" "),
      bullets: job.bullets.map((bullet) => applyClaimsToText(bullet, input.claims)),
    })),
    education: input.education.filter((item) => item.include),
    skills: input.skills,
    tools: input.tools,
    practiceNotes: input.practiceInclude ? input.practiceNotes : [],
    claims: input.claims.map((claim) => ({ phrase: claim.phrase, decision: claim.decision })),
  };

  return [
    ai
      ? "Rewrite this person's real CV for AI evaluation work. Use the V7 shape: a 3-part headline, a 3-4 sentence summary, evaluation highlights, and job bullets."
      : "Tailor this person's real CV to the job description. Do not add an AI evaluator headline, an AI skills block, AI highlights, or an AI closing line.",
    "Never invent an employer, job title, date, degree, certificate, award, platform, project, or number.",
    "Use only the facts in the JSON. If a large claim is marked remove, do not write it. If it is marked about, write the about figure instead of the original wording.",
    "Do not mention an AI platform unless it is one of the employers in jobs.",
    ai && !input.rlhf ? "Do not mention RLHF." : "",
    "Do not mention courses the person only plans to take.",
    "Keep in-progress study marked in progress. Do not add a graduation year.",
    "Summary bridge, when this is AI evaluation work, must not claim they already did AI work unless a job employer is an AI platform. A safe bridge is: Brings the same rubric-based, detail-focused method to evaluating AI responses.",
    "Rewrite each job as reviewing, verifying, auditing, or inspecting work against a standard. Keep the same employer, title, and dates.",
    "Headline, when requested, is exactly three parts separated by ' | '.",
    "suggestedRoleTitle and suggestedRoleBullets describe a future goal for a separate preview. They must not pretend the role was held and must not invent employers, dates, or numbers.",
    facts.spelling,
    "",
    JSON.stringify(facts),
  ].filter(Boolean).join("\n");
}

export const SYSTEM_PROMPT = [
  "You are a CV editor for Work Proxy.",
  "Return only the structured fields you are given.",
  "You rewrite wording. You do not add facts.",
  "If a fact is missing, leave the field empty or return an empty list.",
  "US, Canadian, or UK spelling follows the instruction in the prompt.",
].join(" ");
