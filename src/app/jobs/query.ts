import type { Job } from "./data";

export const SORTS = [
  { value: "featured", label: "Featured first" },
  { value: "title-asc", label: "Title A–Z" },
  { value: "title-desc", label: "Title Z–A" },
  { value: "company", label: "Company A–Z" },
] as const;

export type SortKey = (typeof SORTS)[number]["value"];

export type JobsQuery = {
  q: string;
  view: "all" | "featured";
  type: string;
  company: string;
  location: string;
  sort: SortKey;
};

type SearchParam = string | string[] | undefined;

function first(value: SearchParam): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

function isSortKey(value: string): value is SortKey {
  return SORTS.some((sort) => sort.value === value);
}

export function uniqueInOrder(jobs: Job[], key: "company" | "location" | "type"): string[] {
  const seen = new Set<string>();
  const values: string[] = [];
  for (const job of jobs) {
    const value = job[key];
    if (!seen.has(value)) {
      seen.add(value);
      values.push(value);
    }
  }
  return values;
}

export function resolveJobsQuery(jobs: Job[], raw: Record<string, SearchParam>): JobsQuery {
  const companies = new Set(jobs.map((job) => job.company));
  const locations = new Set(jobs.map((job) => job.location));
  const types = new Set(jobs.map((job) => job.type));
  const company = first(raw.company).trim();
  const location = first(raw.location).trim();
  const type = first(raw.type).trim();
  const sort = first(raw.sort).trim();

  return {
    q: first(raw.q).trim(),
    view: first(raw.view) === "featured" ? "featured" : "all",
    company: companies.has(company) ? company : "",
    location: locations.has(location) ? location : "",
    type: types.has(type) ? type : "",
    sort: isSortKey(sort) ? sort : "featured",
  };
}

export function filterJobs(jobs: Job[], query: JobsQuery): Job[] {
  const needle = query.q.toLowerCase();
  return jobs.filter((job) => {
    if (query.view === "featured" && !job.featured) return false;
    if (query.company && job.company !== query.company) return false;
    if (query.location && job.location !== query.location) return false;
    if (query.type && job.type !== query.type) return false;
    if (!needle) return true;
    const haystack = [
      job.title,
      job.company,
      job.location,
      job.type,
      job.compensation,
      job.description,
    ]
      .join(" ")
      .toLowerCase();
    return haystack.includes(needle);
  });
}

export function sortJobs(jobs: Job[], sort: SortKey, source: Job[]): Job[] {
  const order = new Map(source.map((job, index) => [job.id, index]));
  return [...jobs].sort((a, b) => {
    if (sort === "title-asc") return a.title.localeCompare(b.title);
    if (sort === "title-desc") return b.title.localeCompare(a.title);
    if (sort === "company") {
      return a.company.localeCompare(b.company) || a.title.localeCompare(b.title);
    }
    const featured = Number(b.featured) - Number(a.featured);
    if (featured !== 0) return featured;
    return (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0);
  });
}

export function jobsHref(query: JobsQuery, patch: Partial<JobsQuery> = {}): string {
  const next: JobsQuery = { ...query, ...patch };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.view === "featured") params.set("view", "featured");
  if (next.type) params.set("type", next.type);
  if (next.company) params.set("company", next.company);
  if (next.location) params.set("location", next.location);
  if (next.sort !== "featured") params.set("sort", next.sort);
  const qs = params.toString();
  return qs ? `/jobs?${qs}` : "/jobs";
}
