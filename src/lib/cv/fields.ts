import type { FieldId } from "./types";

export const FIELDS: {
  id: FieldId;
  label: string;
  category: string;
  headline: string;
  role: string;
  qa: string;
}[] = [
  {
    id: "finance",
    label: "Financial services & banking",
    category: "Business / finance / operations",
    headline: "Financial Services & Banking",
    role: "Banking & Financial Services AI Evaluator (Contract)",
    qa: "Accuracy & Record Review",
  },
  {
    id: "healthcare",
    label: "Healthcare & clinical documentation",
    category: "Healthcare / mental health / public health",
    headline: "Healthcare & Clinical Documentation",
    role: "Healthcare & Clinical Documentation AI Evaluator (Contract)",
    qa: "Guideline-Based Quality Review",
  },
  {
    id: "education",
    label: "Education & instructional content",
    category: "Education & K-12 / child development",
    headline: "Education & Instructional Content",
    role: "Education & Instructional Content AI Evaluator (Contract)",
    qa: "Rubric-Based Review",
  },
  {
    id: "legal",
    label: "Legal, compliance & governance",
    category: "Legal / compliance / governance",
    headline: "Legal, Compliance & Governance",
    role: "Legal & Compliance AI Evaluator (Contract)",
    qa: "Compliance & Accuracy Review",
  },
  {
    id: "engineering",
    label: "Engineering & technical work",
    category: "Engineering / technical / STEM",
    headline: "Engineering & Technical Work",
    role: "Technical & STEM AI Evaluator (Contract)",
    qa: "Technical Correctness Review",
  },
  {
    id: "writing",
    label: "Writing & research",
    category: "Writing / search quality / data",
    headline: "Writing & Research",
    role: "Writing & Research AI Evaluator (Contract)",
    qa: "Clarity & Accuracy Review",
  },
  {
    id: "business",
    label: "Business operations",
    category: "Business / finance / operations",
    headline: "Business Operations",
    role: "Business Operations AI Evaluator (Contract)",
    qa: "Process & Accuracy Review",
  },
  {
    id: "safety",
    label: "Safety, trust & ethics",
    category: "Safety / trust & ethics",
    headline: "Safety, Trust & Ethics",
    role: "AI Safety & Trust Evaluator (Contract)",
    qa: "Safety & Guideline Review",
  },
  {
    id: "general",
    label: "General professional work",
    category: "General / any field",
    headline: "Professional Experience",
    role: "Domain AI Response Evaluator (Contract)",
    qa: "Guideline-Based Quality Review",
  },
];

const KEYWORDS: { id: FieldId; keys: string[] }[] = [
  { id: "finance", keys: ["bank", "finance", "financial", "accounting", "accountant", "tax ", "audit", "kyc", "teller", "loan", "bookkeep"] },
  { id: "healthcare", keys: ["nurse", "nursing", "hospital", "clinic", "patient", "healthcare", "medical", "physician", "pharmacy", "mental health"] },
  { id: "education", keys: ["teacher", "teaching", "school", "tutor", "curriculum", "classroom", "professor", "lecturer", "instructor"] },
  { id: "legal", keys: ["lawyer", "attorney", "legal", "paralegal", "litigation", "compliance", "governance", "privacy"] },
  { id: "engineering", keys: ["engineer", "software", "developer", "programmer", "python", "javascript", "mechanical", "electrical"] },
  { id: "writing", keys: ["writer", "editor", "journalist", "copywriter", "proofread", "content writer"] },
  { id: "safety", keys: ["ai safety", "trust and safety", "ethics officer"] },
  { id: "business", keys: ["marketing", "sales", "operations", "customer service", "retail", "human resources", "project manager"] },
];

export function fieldById(id: FieldId) {
  return FIELDS.find((field) => field.id === id) ?? FIELDS[FIELDS.length - 1];
}

export function inferField(text: string): FieldId {
  const hay = text.toLowerCase();
  let best: FieldId = "general";
  let bestScore = 0;
  for (const rule of KEYWORDS) {
    const score = rule.keys.reduce((sum, key) => sum + (hay.includes(key) ? 1 : 0), 0);
    if (score > bestScore) {
      best = rule.id;
      bestScore = score;
    }
  }
  return best;
}

export function headlineFor(id: FieldId, rawText: string): string {
  const field = fieldById(id);
  const qa =
    id === "finance" && /kyc|aml|compliance/i.test(rawText)
      ? "Documentation Review & KYC Compliance"
      : field.qa;
  return `AI Response Evaluator | ${field.headline} | ${qa}`;
}

export function targetRoleFor(id: FieldId, rawText: string): string {
  if (id === "finance" && /kyc|aml|compliance/i.test(rawText)) {
    return "Banking & Financial Compliance AI Evaluator (Contract)";
  }
  return fieldById(id).role;
}
