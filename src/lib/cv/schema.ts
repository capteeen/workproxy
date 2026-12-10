import { z } from "zod";
import { COURSES } from "./courses";
import { COMMON_TOOLS, PLATFORM_ROLES, chosenPlatformName } from "./options";
import type { CvRequest } from "./types";

const text = (max: number) => z.string().max(max);

const jobSchema = z.object({
  id: text(80),
  employer: text(180),
  title: text(180),
  location: text(140),
  startMonth: text(20),
  startYear: text(12),
  endMonth: text(20),
  endYear: text(12),
  current: z.boolean(),
  bullets: z.array(text(700)).max(24),
  include: z.boolean(),
});

const requestSchema = z.object({
  rawText: text(200_000),
  contact: z.object({
    name: text(120),
    phone: text(40),
    email: text(120),
    linkedin: text(180),
    city: text(80),
    region: text(80),
    country: text(80),
  }),
  jobs: z.array(jobSchema).max(30),
  education: z.array(z.object({
    id: text(80),
    credential: text(180),
    institution: text(180),
    year: text(12),
    inProgress: z.boolean(),
    kind: z.enum(["degree", "certification", "award"]),
    include: z.boolean(),
  })).max(40),
  skills: z.array(text(80)).max(40),
  practiceNotes: z.array(text(400)).max(8),
  practiceInclude: z.boolean(),
  claims: z.array(z.object({
    id: text(40),
    phrase: text(40),
    sentence: text(500),
    decision: z.enum(["keep", "about", "remove"]),
  })).max(40),
  mode: z.enum(["job", "platform"]),
  jobDescription: text(20_000),
  platform: text(80),
  otherPlatform: text(80),
  platformWork: z.object({
    selected: z.boolean(),
    role: text(80),
    startMonth: text(20),
    startYear: text(12),
    endMonth: text(20),
    endYear: text(12),
    current: z.boolean(),
  }),
  coursesEarned: z.array(z.object({
    id: text(100),
    status: z.enum(["completed", "in_progress"]),
    month: text(20),
    year: text(12),
  })).max(20),
  coursesPlan: z.array(text(100)).max(20),
  english: z.enum(["Native", "Fluent", ""]),
  tools: z.array(text(60)).max(40),
  remote: z.object({
    computer: z.boolean(),
    webcam: z.boolean(),
    headset: z.boolean(),
    internet: z.boolean(),
  }),
  gaps: z.array(z.object({
    id: text(160),
    label: text(240),
    reason: z.enum(["", "caregiving", "studying", "freelance", "other"]),
    startMonth: text(20),
    startYear: text(12),
    endMonth: text(20),
    endYear: text(12),
  })).max(12),
  field: z.enum(["finance", "healthcare", "education", "legal", "engineering", "writing", "business", "safety", "general"]),
  includeTargetPreview: z.boolean(),
  rlhf: z.boolean(),
});

export function parseRequest(body: unknown): CvRequest {
  const parsed = requestSchema.parse(body);
  const knownTools = new Set(COMMON_TOOLS.map((tool) => tool.toLowerCase()));
  const raw = parsed.rawText.toLowerCase();
  const tools = parsed.tools.filter((tool) => knownTools.has(tool.toLowerCase()) || raw.includes(tool.toLowerCase()));
  const earnedIds = new Set<string>();
  const coursesEarned = parsed.coursesEarned.filter((course) => {
    if (!COURSES.some((item) => item.id === course.id) || earnedIds.has(course.id)) return false;
    earnedIds.add(course.id);
    return true;
  });
  const coursesPlan = parsed.coursesPlan.filter((id, index, all) => (
    COURSES.some((course) => course.id === id) && !earnedIds.has(id) && all.indexOf(id) === index
  ));
  const platformWork = parsed.platformWork.selected && parsed.mode === "platform"
    ? {
      ...parsed.platformWork,
      role: PLATFORM_ROLES.includes(parsed.platformWork.role) ? parsed.platformWork.role : "",
    }
    : { ...parsed.platformWork, selected: false };
  return {
    ...parsed,
    tools,
    coursesEarned,
    coursesPlan,
    platformWork,
    includeTargetPreview: parsed.mode === "platform" && parsed.includeTargetPreview,
    rlhf: parsed.mode === "platform" && parsed.rlhf,
    jobDescription: parsed.mode === "job" ? parsed.jobDescription : "",
  };
}

export function requestProblems(input: CvRequest): string[] {
  const problems: string[] = [];
  if (!input.contact.name.trim()) problems.push("Add your name.");
  if (input.mode === "job" && !input.jobDescription.trim()) problems.push("Paste the job description or job title.");
  if (input.mode === "platform" && !chosenPlatformName(input.platform, input.otherPlatform)) {
    problems.push("Choose the platform.");
  }
  if (input.mode === "platform" && input.english !== "Native" && input.english !== "Fluent") {
    problems.push("Choose Native or Fluent English.");
  }
  if (input.platformWork.selected) {
    if (!input.platformWork.role) problems.push("Choose the role you held on that platform.");
    if (!input.platformWork.startYear || input.platformWork.startYear === "Unknown") {
      problems.push("Choose the start year for that platform.");
    }
    if (!input.platformWork.current && (!input.platformWork.endYear || input.platformWork.endYear === "Unknown")) {
      problems.push("Choose the end year for that platform, or mark it as current.");
    }
  }
  return problems;
}
