export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

export const UNKNOWN = "Unknown";

/** Years a person can pick. The current year is fixed to the product date. */
export const CURRENT_YEAR = 2026;
/** Graduation years older than about 15 years (before 2011) are omitted. */
export const GRAD_YEAR_CUTOFF = 2011;

export const YEARS = Array.from({ length: CURRENT_YEAR - 1970 + 1 }, (_, i) => String(CURRENT_YEAR - i));

export const COUNTRIES = ["Canada", "United States", "United Kingdom"] as const;

export const US_REGIONS: { value: string; label: string }[] = [
  ["AL", "Alabama"], ["AK", "Alaska"], ["AZ", "Arizona"], ["AR", "Arkansas"], ["CA", "California"],
  ["CO", "Colorado"], ["CT", "Connecticut"], ["DE", "Delaware"], ["DC", "District of Columbia"],
  ["FL", "Florida"], ["GA", "Georgia"], ["HI", "Hawaii"], ["ID", "Idaho"], ["IL", "Illinois"],
  ["IN", "Indiana"], ["IA", "Iowa"], ["KS", "Kansas"], ["KY", "Kentucky"], ["LA", "Louisiana"],
  ["ME", "Maine"], ["MD", "Maryland"], ["MA", "Massachusetts"], ["MI", "Michigan"], ["MN", "Minnesota"],
  ["MS", "Mississippi"], ["MO", "Missouri"], ["MT", "Montana"], ["NE", "Nebraska"], ["NV", "Nevada"],
  ["NH", "New Hampshire"], ["NJ", "New Jersey"], ["NM", "New Mexico"], ["NY", "New York"],
  ["NC", "North Carolina"], ["ND", "North Dakota"], ["OH", "Ohio"], ["OK", "Oklahoma"], ["OR", "Oregon"],
  ["PA", "Pennsylvania"], ["RI", "Rhode Island"], ["SC", "South Carolina"], ["SD", "South Dakota"],
  ["TN", "Tennessee"], ["TX", "Texas"], ["UT", "Utah"], ["VT", "Vermont"], ["VA", "Virginia"],
  ["WA", "Washington"], ["WV", "West Virginia"], ["WI", "Wisconsin"], ["WY", "Wyoming"],
].map(([value, label]) => ({ value, label }));

export const CA_REGIONS: { value: string; label: string }[] = [
  ["AB", "Alberta"], ["BC", "British Columbia"], ["MB", "Manitoba"], ["NB", "New Brunswick"],
  ["NL", "Newfoundland and Labrador"], ["NS", "Nova Scotia"], ["NT", "Northwest Territories"],
  ["NU", "Nunavut"], ["ON", "Ontario"], ["PE", "Prince Edward Island"], ["QC", "Quebec"],
  ["SK", "Saskatchewan"], ["YT", "Yukon"],
].map(([value, label]) => ({ value, label }));

export const UK_REGIONS: { value: string; label: string }[] = [
  "England", "Scotland", "Wales", "Northern Ireland",
].map((value) => ({ value, label: value }));

export function regionsFor(country: string): { value: string; label: string }[] {
  if (country === "United States") return US_REGIONS;
  if (country === "Canada") return CA_REGIONS;
  if (country === "United Kingdom") return UK_REGIONS;
  return [];
}

const REGION_LOOKUP = new Map<string, string>();
for (const list of [US_REGIONS, CA_REGIONS, UK_REGIONS]) {
  for (const region of list) {
    REGION_LOOKUP.set(region.value.toLowerCase(), region.value);
    REGION_LOOKUP.set(region.label.toLowerCase(), region.value);
  }
}

export function canonicalRegion(value: string): string {
  const found = REGION_LOOKUP.get(value.trim().toLowerCase());
  return found ?? value.trim();
}

export function canonicalCountry(value: string): string {
  const c = value.trim().toLowerCase().replace(/\./g, "");
  if (!c) return "";
  if (c === "canada") return "Canada";
  if (["united states", "united states of america", "usa", "us", "u s", "u s a"].includes(c)) return "United States";
  if (["united kingdom", "uk", "u k", "great britain", "britain"].includes(c)) return "United Kingdom";
  return value.trim();
}

export function isCountryName(value: string): boolean {
  const c = value.trim().toLowerCase().replace(/\./g, "");
  return ["canada", "united states", "united states of america", "usa", "us", "united kingdom", "uk", "great britain", "britain"].includes(c);
}

export function isUkNation(value: string): boolean {
  return ["england", "scotland", "wales", "northern ireland"].includes(value.trim().toLowerCase());
}

export const APPLY_PLATFORMS = [
  "Outlier",
  "DataAnnotation",
  "Alignerr / Labelbox",
  "Mercor",
  "Handshake",
  "micro1",
  "Other",
] as const;

export const OTHER_PLATFORMS = [
  "AfterQuery", "Begun", "RemoExperts", "SME Careers", "Sovrano AI", "Terac AI", "Vetto AI",
  "Appen", "Atlas Capture", "Blend", "Claru AI", "Clickworker", "CNTXT AI", "Concentrix",
  "CrowdGen", "GoTranscript", "Hashlist", "HumanSignal", "iMerit", "Lionbridge", "Luel AI",
  "Meridial AI", "Mindrift", "OneForma", "Rise Data Labs", "RWS TrainAI", "Sigma AI",
  "Silencio AI", "Snorkel AI", "Surge AI", "TELUS Digital AI", "TesterWork", "Toloka AI",
  "Turing", "Uber AI", "Verita AI", "Welocalize", "Workada", "Scale AI", "Remotasks",
];

export const PLATFORM_ROLES = [
  "AI training contributor",
  "AI response evaluator",
  "Data annotator",
  "Rater",
  "Domain expert",
];

const ALIAS: Record<string, string[]> = {
  Outlier: ["Outlier"],
  DataAnnotation: ["DataAnnotation", "Data Annotation"],
  "Alignerr / Labelbox": ["Alignerr", "Labelbox"],
  Mercor: ["Mercor"],
  Handshake: ["Handshake"],
  micro1: ["micro1", "Micro1"],
  "Scale AI": ["Scale AI"],
  "TELUS Digital AI": ["TELUS Digital AI", "TELUS International"],
  "RWS TrainAI": ["RWS TrainAI", "TrainAI"],
  "Uber AI": ["Uber AI"],
  "Surge AI": ["Surge AI"],
};

const AMBIGUOUS = new Set(["handshake", "blend", "surge", "turing", "scale", "uber"]);

export function platformAliases(name: string): string[] {
  if (ALIAS[name]) return ALIAS[name];
  return name ? [name] : [];
}

export function chosenPlatformName(platform: string, otherPlatform: string): string {
  if (platform === "Other") return otherPlatform.trim();
  return platform.trim();
}

export function employerMatchesPlatform(employer: string, platform: string): boolean {
  const hay = employer.toLowerCase();
  return platformAliases(platform).some((alias) => hay.includes(alias.toLowerCase()));
}

function escapeReg(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function textMentionsPlatform(text: string, platform: string, blockLoose: boolean): boolean {
  return platformAliases(platform).some((alias) => {
    const found = new RegExp(`\\b${escapeReg(alias)}\\b`, "i").test(text);
    if (!found) return false;
    const key = alias.toLowerCase().replace(/\s+ai$/, "");
    if (!AMBIGUOUS.has(key) && alias.toLowerCase() !== "scale" && alias.toLowerCase() !== "uber") return true;
    if (blockLoose) return true;
    if (/\bai\b/i.test(alias)) return true;
    return new RegExp(`\\b${escapeReg(alias)}\\b`).test(text);
  });
}

export const KNOWN_PLATFORMS = Array.from(new Set([
  ...APPLY_PLATFORMS.filter((name) => name !== "Other"),
  ...OTHER_PLATFORMS,
]));

export const COMMON_TOOLS = [
  "Microsoft Word", "Microsoft Excel", "Microsoft PowerPoint", "Microsoft Outlook",
  "Microsoft Teams", "Microsoft Office", "SharePoint", "Google Docs", "Google Sheets",
  "Google Slides", "Gmail", "Google Drive", "Slack", "Zoom", "Canva", "Salesforce",
  "QuickBooks", "SAP", "Adobe Acrobat", "Adobe Photoshop", "Notion", "Trello", "Jira",
  "Asana", "Figma", "Git", "GitHub", "Visual Studio Code", "Python", "SQL", "Tableau",
  "Power BI", "HubSpot", "Zendesk", "ServiceNow", "AutoCAD", "Xero", "Sage", "Windows",
  "macOS", "Chrome",
];

export const GAP_REASONS: { id: "caregiving" | "studying" | "freelance" | "other"; label: string }[] = [
  { id: "caregiving", label: "Caregiving" },
  { id: "studying", label: "Studying" },
  { id: "freelance", label: "Freelance" },
  { id: "other", label: "Other" },
];

export function monthIndex(month: string): number {
  const index = MONTHS.indexOf(month as (typeof MONTHS)[number]);
  return index >= 0 ? index + 1 : 0;
}

export function canonicalMonth(value: string): string {
  const cleaned = value.toLowerCase().replace(/\./g, "").slice(0, 3);
  const found = MONTHS.find((month) => month.toLowerCase().startsWith(cleaned));
  return found ?? "";
}
