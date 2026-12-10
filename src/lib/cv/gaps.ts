import { monthIndex } from "./options";
import type { Gap, Job } from "./types";

function stamp(year: string, month: string): number | null {
  const y = Number(year);
  if (!y) return null;
  return y * 12 + (monthIndex(month) || 1);
}

function fromStamp(value: number): { month: string; year: string } {
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const year = Math.floor((value - 1) / 12);
  const month = ((value - 1) % 12 + 12) % 12;
  return { month: months[month] ?? "", year: String(year) };
}

export function detectGaps(jobs: Job[]): Gap[] {
  const dated = jobs.filter((job) => job.include && stamp(job.startYear, job.startMonth) != null);
  const sorted = [...dated].sort((a, b) => (stamp(a.startYear, a.startMonth) ?? 0) - (stamp(b.startYear, b.startMonth) ?? 0));
  const gaps: Gap[] = [];
  for (let i = 0; i < sorted.length - 1; i++) {
    const prev = sorted[i];
    const next = sorted[i + 1];
    if (prev.current) continue;
    const end = stamp(prev.endYear, prev.endMonth);
    const start = stamp(next.startYear, next.startMonth);
    if (end == null || start == null || start - end <= 1) continue;
    const gapStart = fromStamp(end + 1);
    const gapEnd = fromStamp(start - 1);
    const left = prev.title || prev.employer || "the earlier role";
    const right = next.title || next.employer || "the next role";
    gaps.push({
      id: `${prev.id}__${next.id}`,
      label: `Between ${left} and ${right}`,
      reason: "",
      startMonth: gapStart.month,
      startYear: gapStart.year,
      endMonth: gapEnd.month,
      endYear: gapEnd.year,
    });
  }
  return gaps;
}

export function mergeGaps(previous: Gap[], next: Gap[]): Gap[] {
  const reasons = new Map(previous.map((gap) => [gap.id, gap]));
  return next.map((gap) => {
    const prior = reasons.get(gap.id);
    if (!prior) return gap;
    return { ...gap, reason: prior.reason, startMonth: prior.startMonth, startYear: prior.startYear, endMonth: prior.endMonth, endYear: prior.endYear };
  });
}
