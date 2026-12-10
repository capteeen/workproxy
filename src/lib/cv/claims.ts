import type { Claim, ClaimDecision } from "./types";

const CLAIM_RE =
  /\b(?:hundreds|thousands|millions|billions|dozens)\b|\b\d{1,3}(?:\.\d+)?%|\b\d{1,3}(?:,\d{3})+\+?|\b\d+\s*\+/gi;

export function findClaims(text: string): Claim[] {
  const claims: Claim[] = [];
  const chunks = text.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  for (const sentence of chunks) {
    if (sentence.length > 400) continue;
    CLAIM_RE.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = CLAIM_RE.exec(sentence))) {
      claims.push({
        id: `claim-${claims.length + 1}`,
        phrase: match[0],
        sentence,
        decision: "keep",
      });
    }
  }
  return claims;
}

export function aboutForm(phrase: string): string {
  const lower = phrase.trim().toLowerCase();
  const words: Record<string, string> = {
    dozens: "about 12",
    hundred: "about 100",
    hundreds: "about 100",
    thousand: "about 1,000",
    thousands: "about 1,000",
    million: "about 1,000,000",
    millions: "about 1,000,000",
    billion: "about 1,000,000,000",
    billions: "about 1,000,000,000",
  };
  if (words[lower]) return words[lower];
  if (/%$/.test(phrase.trim())) return `about ${phrase.trim()}`;
  if (/\+$/.test(phrase.trim())) return `about ${phrase.trim().replace(/\+$/, "").trim()}`;
  return `about ${phrase.trim()}`;
}

export function tidy(text: string): string {
  return text
    .replace(/\s{2,}/g, " ")
    .replace(/\s+([,.;])/g, "$1")
    .replace(/\(\s*\)/g, "")
    .replace(/\s+,/g, ",")
    .replace(/\s+([–—-])\s*$/g, "")
    .trim();
}

export function applyClaimDecision(sentence: string, phrase: string, decision: ClaimDecision): string {
  if (decision === "keep" || !sentence.includes(phrase)) return sentence;
  const replacement = decision === "about" ? aboutForm(phrase) : "";
  return tidy(sentence.replace(phrase, replacement));
}

export function applyClaimsToText(text: string, claims: Claim[]): string {
  let out = text;
  for (const claim of claims) {
    if (claim.decision === "keep") continue;
    if (out.includes(claim.sentence)) {
      const next = applyClaimDecision(claim.sentence, claim.phrase, claim.decision);
      out = out.replace(claim.sentence, next);
    } else if (out.includes(claim.phrase)) {
      const replacement = claim.decision === "about" ? aboutForm(claim.phrase) : "";
      out = out.replace(claim.phrase, replacement);
    }
  }
  return out;
}
