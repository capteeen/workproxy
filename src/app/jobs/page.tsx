import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Clock,
  Globe,
  Laptop,
  LayoutGrid,
  Search,
} from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { JOBS, type Job } from "./data";
import FilterDrawer from "./FilterDrawer";
import JobsSearchForm from "./JobsSearchForm";
import {
  SORTS,
  filterJobs,
  jobsHref,
  resolveJobsQuery,
  sortJobs,
  uniqueInOrder,
} from "./query";

export const metadata: Metadata = {
  title: "Jobs",
  description:
    "Discover remote jobs, AI training tasks, and freelance opportunities hand-picked by the Work Proxy team.",
  alternates: { canonical: "/jobs" },
};

type Search = Record<string, string | string[] | undefined>;

function roleLabel(count: number): string {
  return count === 1 ? "1 role" : `${count} roles`;
}

function locationMeta(location: string): { place: string; remote: boolean } {
  const wrapped = location.match(/^remote\s*\((.+)\)$/i);
  if (wrapped) return { place: wrapped[1].trim(), remote: true };
  if (/remote/i.test(location)) {
    const place = location.replace(/remote/gi, "").replace(/[()]/g, " ").replace(/\s+/g, " ").trim();
    return { place: place || location, remote: true };
  }
  return { place: location, remote: false };
}

function companyInitial(company: string): string {
  const letter = company.trim().charAt(0);
  return letter ? letter.toUpperCase() : "?";
}

function markBackground(company: string): string {
  const palette = [
    "linear-gradient(135deg, #2563EB 0%, #7C3AED 100%)",
    "linear-gradient(135deg, #1D4ED8 0%, #0891B2 100%)",
  ];
  const index = [...company].reduce((total, char) => total + char.charCodeAt(0), 0) % palette.length;
  return palette[index];
}

export default async function JobsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const raw = await searchParams;
  const query = resolveJobsQuery(JOBS, raw);
  const companies = uniqueInOrder(JOBS, "company");
  const locations = uniqueInOrder(JOBS, "location");
  const types = uniqueInOrder(JOBS, "type");
  const matches = sortJobs(filterJobs(JOBS, query), query.sort, JOBS);
  const filtersActive = Boolean(query.company || query.location || query.type);
  const showing =
    matches.length === JOBS.length
      ? `Showing all ${roleLabel(JOBS.length)}`
      : `Showing ${matches.length} of ${roleLabel(JOBS.length)}`;

  return (
    <>
      <Navbar />
      <div className="jb-page">
        <section className="jb-hero" aria-labelledby="jobs-title">
          <div className="container">
            <div className="jb-hero-grid">
              <div>
                <p className="jb-eyebrow">Jobs / Remote work</p>
                <h1 id="jobs-title">
                  Find your next
                  <br />
                  <span>remote opportunity.</span>
                </h1>
                <p className="jb-lead">
                  Discover top remote jobs, AI training tasks, and freelance opportunities
                  hand-picked by the Work Proxy team for global professionals.
                </p>
              </div>
              <aside className="jb-note">
                <span className="jb-note-icon" aria-hidden>
                  <Briefcase size={18} />
                </span>
                <strong>Hand-picked remote roles.</strong>
                <p>
                  Open a listing to read the requirements and the application path for that role.
                </p>
                <Link href="/workers/apply">
                  New here? Apply to work <ArrowRight size={16} />
                </Link>
              </aside>
            </div>

            <JobsSearchForm>
              {query.view === "featured" ? <input type="hidden" name="view" value="featured" /> : null}
              <div className="jb-search">
                <Search size={18} aria-hidden />
                <label className="jb-sr" htmlFor="job-search">
                  Search roles
                </label>
                <input
                  id="job-search"
                  type="search"
                  name="q"
                  key={query.q}
                  defaultValue={query.q}
                  placeholder="Search roles or keywords"
                />
                <button className="jb-search-btn" type="submit">
                  Search roles <ArrowRight size={16} />
                </button>
              </div>
            </JobsSearchForm>

            <nav className="jb-tabs" aria-label="Role selection">
              <Link
                href={jobsHref(query, { view: "all" })}
                aria-current={query.view === "all" ? "page" : undefined}
              >
                All roles
              </Link>
              <Link
                href={jobsHref(query, { view: "featured" })}
                aria-current={query.view === "featured" ? "page" : undefined}
              >
                Featured
              </Link>
            </nav>
          </div>
        </section>

        <div className="container">
          <nav className="jb-chips" aria-label="Work type">
            <Link
              href={jobsHref(query, { type: "" })}
              aria-current={query.type === "" ? "page" : undefined}
            >
              <LayoutGrid size={16} aria-hidden />
              All work types
            </Link>
            {types.map((type) => (
              <Link
                key={type}
                href={jobsHref(query, { type })}
                aria-current={query.type === type ? "page" : undefined}
              >
                {type === "Full-time" ? <Briefcase size={16} aria-hidden /> : <Clock size={16} aria-hidden />}
                {type}
              </Link>
            ))}
          </nav>

          <div className="jb-layout">
            <aside className="jb-sidebar" aria-label="Filter roles">
              <FilterDrawer active={filtersActive}>
                <label className="jb-field">
                  Company
                  <select name="company" form="jobs-search" defaultValue={query.company} key={`company-${query.company}`}>
                    <option value="">All companies</option>
                    {companies.map((company) => (
                      <option key={company} value={company}>
                        {company}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="jb-field">
                  Location
                  <select name="location" form="jobs-search" defaultValue={query.location} key={`location-${query.location}`}>
                    <option value="">All locations</option>
                    {locations.map((location) => (
                      <option key={location} value={location}>
                        {location}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="jb-field">
                  Work type
                  <select name="type" form="jobs-search" defaultValue={query.type} key={`type-${query.type}`}>
                    <option value="">All work types</option>
                    {types.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </label>
                <button className="jb-apply" type="submit" form="jobs-search">
                  Apply filters
                </button>
                <p className="jb-filter-note">
                  Filters match the company, location, and work type stored on each role.
                </p>
              </FilterDrawer>
              <Link className="jb-reset" href="/jobs">
                Reset filters
              </Link>
            </aside>

            <div className="jb-results">
              <section className="jb-callout">
                <div>
                  <strong>Want to work with Work Proxy?</strong>
                  <p>Apply as a worker and the team will review your skills against the roles listed here.</p>
                </div>
                <Link href="/workers/apply" className="btn btn-primary">
                  Apply to work <ArrowRight size={16} />
                </Link>
              </section>

              <div className="jb-toolbar">
                <div>
                  <p className="jb-kicker">Open roles</p>
                  <h2>{roleLabel(matches.length)}</h2>
                  <p>{showing}</p>
                </div>
                <div className="jb-sort">
                  <label htmlFor="job-sort">Sort by</label>
                  <select id="job-sort" name="sort" form="jobs-search" defaultValue={query.sort} key={`sort-${query.sort}`}>
                    {SORTS.map((sort) => (
                      <option key={sort.value} value={sort.value}>
                        {sort.label}
                      </option>
                    ))}
                  </select>
                  <button className="btn btn-outline btn-sm" type="submit" form="jobs-search">
                    Update
                  </button>
                </div>
              </div>

              {matches.length === 0 ? (
                <div className="jb-empty">
                  <h3>No roles match</h3>
                  <p>Try a different search, or clear the filters to see every open role.</p>
                  <Link href="/jobs" className="btn btn-outline">
                    Reset filters
                  </Link>
                </div>
              ) : (
                <div className="jb-list">
                  {matches.map((job) => (
                    <JobRow key={job.id} job={job} />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      <Footer />
      <style>{styles}</style>
    </>
  );
}

function JobRow({ job }: { job: Job }) {
  const meta = locationMeta(job.location);
  return (
    <Link href={`/jobs/${job.id}`} className="jb-row">
      <div className="jb-row-top">
        <div className="jb-company">
          <span className="jb-mark" style={{ background: markBackground(job.company) }} aria-hidden>
            {companyInitial(job.company)}
          </span>
          <span>{job.company}</span>
        </div>
        <div className="jb-row-aside">
          {job.featured ? <span className="jb-badge">Featured</span> : null}
          <strong className="jb-pay">{job.compensation}</strong>
        </div>
      </div>
      <h3>{job.title}</h3>
      <div className="jb-meta">
        <span>
          <Globe size={14} aria-hidden />
          {meta.place}
        </span>
        {meta.remote ? (
          <span>
            <Laptop size={14} aria-hidden />
            Remote
          </span>
        ) : null}
        <span>
          <Briefcase size={14} aria-hidden />
          {job.type}
        </span>
      </div>
      <div className="jb-row-footer">
        <span className="jb-view">
          View role <ArrowRight size={16} />
        </span>
      </div>
    </Link>
  );
}

const styles = `
  .jb-page {
    background: #eef2ff;
    min-height: 100vh;
  }
  .jb-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
  }
  .jb-hero {
    background:
      radial-gradient(ellipse 70% 80% at 100% -10%, rgba(37, 99, 235, 0.35), transparent 55%),
      radial-gradient(ellipse 50% 70% at 0% 110%, rgba(124, 58, 237, 0.28), transparent 50%),
      linear-gradient(180deg, #070b14 0%, #10182d 100%);
    color: #fff;
    padding: 46px 0 0;
  }
  .jb-hero-grid {
    display: grid;
    grid-template-columns: minmax(0, 1.45fr) minmax(240px, 0.7fr);
    gap: 36px;
    align-items: center;
  }
  .jb-eyebrow {
    margin-bottom: 14px;
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: rgba(255, 255, 255, 0.62);
  }
  .jb-hero h1 {
    color: #fff;
    font-size: clamp(36px, 5vw, 54px);
    line-height: 1.02;
    letter-spacing: -0.035em;
    font-weight: 800;
  }
  .jb-hero h1 span {
    background: linear-gradient(90deg, #93c5fd 0%, #c4b5fd 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
  }
  .jb-lead {
    max-width: 560px;
    margin-top: 16px;
    color: rgba(226, 232, 240, 0.82);
    font-size: 16px;
    line-height: 1.6;
  }
  .jb-note {
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(255, 255, 255, 0.12);
    border-radius: 16px;
    padding: 18px 18px 16px;
  }
  .jb-note-icon {
    width: 36px;
    height: 36px;
    border-radius: 10px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    background: rgba(147, 197, 253, 0.16);
    color: #bfdbfe;
  }
  .jb-note strong {
    display: block;
    margin: 10px 0 6px;
    color: #fff;
    font-size: 16px;
  }
  .jb-note p {
    color: rgba(226, 232, 240, 0.78);
    font-size: 13px;
    line-height: 1.55;
    margin-bottom: 12px;
  }
  .jb-note a {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    color: #93c5fd;
    font-weight: 700;
    font-size: 14px;
  }
  .jb-note a:hover { color: #dbeafe; }
  .jb-search {
    margin-top: 28px;
    display: flex;
    align-items: center;
    gap: 10px;
    background: #fff;
    border-radius: 14px;
    padding: 6px 6px 6px 14px;
    color: #64748b;
    box-shadow: 0 16px 40px rgba(0, 0, 0, 0.18);
  }
  .jb-search:focus-within {
    box-shadow: 0 0 0 3px rgba(147, 197, 253, 0.45), 0 16px 40px rgba(0, 0, 0, 0.18);
  }
  .jb-search input {
    flex: 1;
    min-width: 0;
    height: 46px;
    border: 0;
    outline: none;
    background: transparent;
    color: #0b1120;
    font-size: 16px;
    font-family: inherit;
  }
  .jb-search input::placeholder { color: #94a3b8; }
  .jb-search-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    height: 46px;
    padding: 0 18px;
    border: 0;
    border-radius: 10px;
    background: var(--grad-primary);
    color: #fff;
    font-weight: 700;
    font-size: 14px;
    font-family: inherit;
    box-shadow: var(--shadow-button);
    cursor: pointer;
    white-space: nowrap;
  }
  .jb-search-btn:hover { filter: brightness(1.06); }
  .jb-tabs {
    display: flex;
    gap: 22px;
    margin-top: 22px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  .jb-tabs::-webkit-scrollbar { display: none; }
  .jb-tabs a {
    flex-shrink: 0;
    padding: 12px 0 14px;
    border-bottom: 2px solid transparent;
    color: rgba(255, 255, 255, 0.62);
    font-size: 14.5px;
    font-weight: 600;
  }
  .jb-tabs a[aria-current="page"] {
    color: #fff;
    border-bottom-color: #60a5fa;
  }
  .jb-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    padding: 18px 0 6px;
  }
  .jb-chips a {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: 8px;
    padding: 11px 14px;
    background: #fff;
    border: 1px solid rgba(15, 23, 42, 0.08);
    border-radius: 12px;
    color: #334155;
    font-size: 13.5px;
    font-weight: 600;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
  }
  .jb-chips a[aria-current="page"] {
    background: #eff6ff;
    border-color: #2563eb;
    color: #1d4ed8;
  }
  .jb-layout {
    display: grid;
    grid-template-columns: 280px minmax(0, 1fr);
    gap: 28px;
    align-items: start;
    padding: 18px 0 72px;
  }
  .jb-sidebar { position: sticky; top: 84px; }
  .jb-drawer-toggle { display: none; }
  .jb-filter-panel {
    background: #fff;
    border: 1px solid rgba(15, 23, 42, 0.08);
    border-radius: 16px;
    padding: 18px;
    box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04);
  }
  .jb-filter-heading strong,
  .jb-drawer-toggle strong {
    display: block;
    font-size: 15px;
    color: #0b1120;
  }
  .jb-filter-heading small,
  .jb-drawer-toggle small {
    display: block;
    margin-top: 3px;
    color: #64748b;
    font-size: 12.5px;
  }
  .jb-filter-heading { margin-bottom: 16px; }
  .jb-field {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 12px;
    font-size: 13px;
    font-weight: 700;
    color: #0b1120;
  }
  .jb-field select,
  .jb-sort select {
    height: 42px;
    border-radius: 10px;
    border: 1px solid #d5deea;
    background: #fff;
    padding: 0 12px;
    font: inherit;
    font-size: 14px;
    font-weight: 500;
    color: #334155;
  }
  .jb-apply {
    width: 100%;
    height: 44px;
    margin-top: 4px;
    border: 0;
    border-radius: 10px;
    background: #0b1120;
    color: #fff;
    font: inherit;
    font-size: 14px;
    font-weight: 700;
    cursor: pointer;
  }
  .jb-apply:hover { background: #1e293b; }
  .jb-filter-note {
    margin-top: 12px;
    color: #64748b;
    font-size: 12px;
    line-height: 1.5;
  }
  .jb-reset {
    display: inline-flex;
    margin-top: 12px;
    color: #1d4ed8;
    font-size: 13.5px;
    font-weight: 700;
  }
  .jb-reset:hover { text-decoration: underline; }
  .jb-callout {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    flex-wrap: wrap;
    margin-bottom: 18px;
    padding: 16px 18px;
    background: #f7faff;
    border: 1px solid #d5e0f0;
    border-radius: 14px;
  }
  .jb-callout strong {
    display: block;
    font-size: 16px;
    color: #0b1120;
  }
  .jb-callout p {
    margin-top: 4px;
    max-width: 640px;
    color: #64748b;
    font-size: 13.5px;
    line-height: 1.5;
  }
  .jb-toolbar {
    display: flex;
    align-items: flex-end;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 14px;
  }
  .jb-kicker {
    font-size: 11px;
    font-weight: 700;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: #64748b;
  }
  .jb-toolbar h2 {
    margin: 2px 0 2px;
    font-size: 30px;
    letter-spacing: -0.03em;
  }
  .jb-toolbar > div > p:last-child {
    color: #64748b;
    font-size: 13.5px;
  }
  .jb-sort {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;
  }
  .jb-sort label {
    color: #64748b;
    font-size: 13px;
    font-weight: 700;
  }
  .jb-list { display: flex; flex-direction: column; gap: 12px; }
  .jb-row {
    display: block;
    background: #fff;
    border: 1px solid rgba(15, 23, 42, 0.08);
    border-radius: 16px;
    padding: 18px 20px 16px;
    color: inherit;
    text-decoration: none;
    box-shadow: 0 6px 18px rgba(15, 23, 42, 0.03);
    transition: border-color 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease;
  }
  .jb-row:hover {
    border-color: rgba(37, 99, 235, 0.35);
    box-shadow: 0 12px 28px rgba(37, 99, 235, 0.08);
    transform: translateY(-1px);
  }
  .jb-row:focus-visible {
    outline: 2px solid #2563eb;
    outline-offset: 3px;
  }
  .jb-row-top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }
  .jb-company {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
    font-size: 14px;
    font-weight: 700;
    color: #334155;
  }
  .jb-mark {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    background: var(--grad-primary);
    color: #fff;
    font-family: var(--font-display);
    font-weight: 800;
  }
  .jb-row-aside {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 6px;
    margin-left: auto;
  }
  .jb-badge {
    display: inline-flex;
    align-items: center;
    padding: 3px 8px;
    border-radius: 999px;
    background: #eff6ff;
    color: #1d4ed8;
    font-size: 11px;
    font-weight: 800;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .jb-pay {
    font-family: var(--font-display);
    font-size: 16px;
    font-weight: 800;
    color: #0b1120;
    white-space: nowrap;
  }
  .jb-row h3 {
    margin: 12px 0 8px;
    font-size: 20px;
    letter-spacing: -0.02em;
    line-height: 1.25;
  }
  .jb-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 14px;
    color: #64748b;
    font-size: 13px;
    font-weight: 600;
  }
  .jb-meta span {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .jb-row-footer {
    display: flex;
    align-items: center;
    margin-top: 14px;
    padding-top: 12px;
    border-top: 1px solid rgba(15, 23, 42, 0.06);
  }
  .jb-view {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 8px 14px;
    border: 1.5px solid #2563eb;
    border-radius: 999px;
    color: #1d4ed8;
    font-size: 13.5px;
    font-weight: 700;
  }
  .jb-row:hover .jb-view { background: #eff6ff; }
  .jb-empty {
    padding: 48px 24px;
    text-align: center;
    background: #fff;
    border: 1px dashed rgba(37, 99, 235, 0.35);
    border-radius: 16px;
  }
  .jb-empty h3 { margin-bottom: 6px; font-size: 20px; }
  .jb-empty p { margin-bottom: 16px; color: #64748b; }
  @media (max-width: 959px) {
    .jb-layout { grid-template-columns: 1fr; gap: 16px; }
    .jb-sidebar { position: static; }
    .jb-drawer-toggle {
      display: flex;
      align-items: center;
      justify-content: space-between;
      width: 100%;
      padding: 14px 16px;
      text-align: left;
      background: #fff;
      border: 1px solid rgba(15, 23, 42, 0.08);
      border-radius: 16px;
      cursor: pointer;
      font: inherit;
    }
    .jb-drawer-meta {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      color: #64748b;
    }
    .jb-drawer-meta em {
      font-style: normal;
      font-size: 11px;
      font-weight: 800;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: #1d4ed8;
      background: #eff6ff;
      border-radius: 999px;
      padding: 3px 8px;
    }
    .jb-drawer-toggle svg { transition: transform 0.18s ease; }
    .jb-drawer.is-open .jb-drawer-toggle {
      border-bottom: 0;
      border-radius: 16px 16px 0 0;
    }
    .jb-drawer.is-open .jb-drawer-toggle svg { transform: rotate(180deg); }
    .jb-drawer:not(.is-open) .jb-filter-panel { display: none; }
    .jb-drawer.is-open .jb-filter-panel {
      border-top-left-radius: 0;
      border-top-right-radius: 0;
    }
    .jb-filter-heading { display: none; }
  }
  @media (max-width: 800px) {
    .jb-hero { padding-top: 32px; }
    .jb-hero-grid { grid-template-columns: 1fr; }
    .jb-note { display: none; }
    .jb-search {
      flex-wrap: wrap;
      padding: 10px;
    }
    .jb-search input { height: 40px; flex-basis: calc(100% - 28px); }
    .jb-search-btn { width: 100%; }
    .jb-toolbar { flex-direction: column; align-items: stretch; }
    .jb-sort { flex-wrap: wrap; }
    .jb-sort select { flex: 1; min-width: 160px; }
    .jb-callout .btn { width: 100%; justify-content: center; }
    .jb-view { width: 100%; justify-content: center; }
  }
`;
