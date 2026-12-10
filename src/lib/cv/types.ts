export const MAX_CV_BYTES = 4.5 * 1024 * 1024;

export type ClaimDecision = "keep" | "about" | "remove";

export type Claim = {
  id: string;
  phrase: string;
  sentence: string;
  decision: ClaimDecision;
};

export type Contact = {
  name: string;
  phone: string;
  email: string;
  linkedin: string;
  city: string;
  region: string;
  country: string;
};

export type Job = {
  id: string;
  employer: string;
  title: string;
  location: string;
  startMonth: string;
  startYear: string;
  endMonth: string;
  endYear: string;
  current: boolean;
  bullets: string[];
  include: boolean;
};

export type Education = {
  id: string;
  credential: string;
  institution: string;
  year: string;
  inProgress: boolean;
  kind: "degree" | "certification" | "award";
  include: boolean;
};

export type FieldId =
  | "finance"
  | "healthcare"
  | "education"
  | "legal"
  | "engineering"
  | "writing"
  | "business"
  | "safety"
  | "general";

export type EnglishLevel = "Native" | "Fluent";

export type GapReason = "" | "caregiving" | "studying" | "freelance" | "other";

export type Gap = {
  id: string;
  label: string;
  reason: GapReason;
  startMonth: string;
  startYear: string;
  endMonth: string;
  endYear: string;
};

export type RemoteSetup = {
  computer: boolean;
  webcam: boolean;
  headset: boolean;
  internet: boolean;
};

export type EarnedCourse = {
  id: string;
  status: "completed" | "in_progress";
  month: string;
  year: string;
};

export type PlatformWork = {
  selected: boolean;
  role: string;
  startMonth: string;
  startYear: string;
  endMonth: string;
  endYear: string;
  current: boolean;
};

export type ParsedCv = {
  rawText: string;
  contact: Contact;
  jobs: Job[];
  education: Education[];
  skills: string[];
  tools: string[];
  practiceNotes: string[];
  claims: Claim[];
  field: FieldId;
};

export type CvRequest = {
  rawText: string;
  contact: Contact;
  jobs: Job[];
  education: Education[];
  skills: string[];
  practiceNotes: string[];
  practiceInclude: boolean;
  claims: Claim[];
  mode: "job" | "platform";
  jobDescription: string;
  platform: string;
  otherPlatform: string;
  platformWork: PlatformWork;
  coursesEarned: EarnedCourse[];
  coursesPlan: string[];
  english: EnglishLevel | "";
  tools: string[];
  remote: RemoteSetup;
  gaps: Gap[];
  field: FieldId;
  includeTargetPreview: boolean;
  rlhf: boolean;
};

export type Flag = {
  kind:
    | "employer"
    | "title"
    | "date"
    | "degree"
    | "certificate"
    | "platform"
    | "number"
    | "rlhf"
    | "other";
  detail: string;
};

export type RenderJob = {
  heading: string;
  meta: string;
  bullets: string[];
};

export type RenderSection = {
  title: string;
  note?: string;
  paragraphs?: string[];
  bullets?: string[];
  jobs?: RenderJob[];
  lines?: string[];
};

export type RenderModel = {
  kind: "apply" | "target";
  name: string;
  contact: string;
  headline: string;
  summary: string;
  sections: RenderSection[];
  closing: string;
  flags: Flag[];
};

export type ModelCopy = {
  headline: string;
  summary: string;
  highlights: string[];
  fieldExpertise: string;
  jobs: { id: string; bullets: string[] }[];
  practiceBullets: string[];
  suggestedRoleTitle: string;
  suggestedRoleBullets: string[];
};
