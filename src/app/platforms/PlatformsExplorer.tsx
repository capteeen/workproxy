"use client";

import { FormEvent, useMemo, useState } from "react";
import Image from "next/image";
import { ExternalLink, LayoutGrid, Search, X } from "lucide-react";
import { PLATFORMS } from "./data";

function matches(query: string, name: string, description: string, tags: string[]): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const haystack = [name, description, ...tags].join("\n").toLowerCase();
  return haystack.includes(needle);
}

export default function PlatformsExplorer() {
  const [query, setQuery] = useState("");
  const results = useMemo(
    () => PLATFORMS.filter((platform) => matches(query, platform.name, platform.description, platform.tags)),
    [query],
  );
  const showing =
    results.length === PLATFORMS.length
      ? `Showing all ${PLATFORMS.length} platforms`
      : `Showing ${results.length} of ${PLATFORMS.length} platforms`;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    document.getElementById("platform-results")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <main className="pf-page">
      <section className="pf-hero" aria-labelledby="platforms-title">
        <div className="container">
          <p className="pf-eyebrow">
            <LayoutGrid size={14} aria-hidden />
            AI work platforms
          </p>
          <h1 id="platforms-title">
            Discover platforms
            <br />
            built around <span>AI work.</span>
          </h1>
          <p className="pf-lead">
            Compare companies hiring for AI training, model evaluation, annotation, and specialist
            remote work. Search by name or skill, then open the ones that fit.
          </p>

          <form className="pf-search" role="search" onSubmit={onSubmit}>
            <div className="pf-search-field">
              <Search size={18} aria-hidden />
              <label className="pf-sr" htmlFor="platform-search">
                Search platforms
              </label>
              <input
                id="platform-search"
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search platforms, skills or opportunity types"
                autoComplete="off"
              />
              {query ? (
                <button
                  type="button"
                  className="pf-clear"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                >
                  <X size={16} />
                </button>
              ) : null}
            </div>
            <button type="submit" className="pf-search-btn">
              Search
            </button>
          </form>
        </div>
      </section>

      <section className="pf-explore" aria-labelledby="explore-title">
        <div className="container">
          <div className="pf-head" id="platform-results">
            <p className="pf-kicker">Directory</p>
            <h2 id="explore-title">Explore AI Work Platforms</h2>
            <p>See what each platform focuses on, then visit the ones that match your skills.</p>
            <p className="pf-count" aria-live="polite">
              {showing}
            </p>
          </div>

          {results.length === 0 ? (
            <div className="pf-empty">
              <h3>No platforms match that search</h3>
              <p>Try a platform name, a skill, or a tag such as annotation or evaluation.</p>
              <button type="button" className="pf-search-btn" onClick={() => setQuery("")}>
                Clear search
              </button>
            </div>
          ) : (
            <div className="pf-grid">
              {results.map((platform, index) => (
                <article key={platform.name} className="pf-card">
                  <div className="pf-card-top">
                    <div className="pf-logo">
                      <Image
                        src={platform.logo}
                        alt={`${platform.name} logo`}
                        fill
                        sizes="160px"
                        style={{ objectFit: "contain" }}
                        loading={index < 6 ? "eager" : "lazy"}
                      />
                    </div>
                    {platform.featured ? <span className="pf-featured">Featured</span> : null}
                  </div>
                  <h3>{platform.name}</h3>
                  <p className="pf-desc">{platform.description}</p>
                  <div className="pf-foot">
                    <ul className="pf-tags">
                      {platform.tags.map((tag) => (
                        <li key={tag}>{tag}</li>
                      ))}
                    </ul>
                    <a
                      className="pf-explore-btn"
                      href={platform.link}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Explore Platform
                      <ExternalLink size={15} aria-hidden />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      <style>{`
        .pf-page {
          background: #eef2ff;
          min-height: 100vh;
        }
        .pf-sr {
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
        .pf-hero {
          background:
            radial-gradient(ellipse 70% 80% at 100% -10%, rgba(37, 99, 235, 0.35), transparent 55%),
            radial-gradient(ellipse 50% 70% at 0% 110%, rgba(124, 58, 237, 0.28), transparent 50%),
            linear-gradient(180deg, #070b14 0%, #10182d 100%);
          color: #fff;
          padding: 56px 0 52px;
        }
        .pf-eyebrow {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          margin-bottom: 16px;
          padding: 6px 12px 6px 10px;
          border-radius: 999px;
          background: rgba(255, 255, 255, 0.06);
          border: 1px solid rgba(255, 255, 255, 0.12);
          color: rgba(255, 255, 255, 0.78);
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
        }
        .pf-hero h1 {
          max-width: 740px;
          color: #fff;
          font-size: clamp(40px, 5.4vw, 60px);
          line-height: 1.02;
          letter-spacing: -0.035em;
          font-weight: 800;
        }
        .pf-hero h1 span {
          background: linear-gradient(90deg, #93c5fd 0%, #c4b5fd 100%);
          -webkit-background-clip: text;
          background-clip: text;
          color: transparent;
        }
        .pf-lead {
          max-width: 620px;
          margin-top: 16px;
          color: rgba(226, 232, 240, 0.82);
          font-size: 16.5px;
          line-height: 1.6;
        }
        .pf-search {
          position: relative;
          margin-top: 28px;
          display: flex;
          align-items: center;
          gap: 10px;
          max-width: 720px;
          background: #fff;
          border-radius: 14px;
          padding: 6px 6px 6px 14px;
          color: #64748b;
          box-shadow: 0 16px 40px rgba(0, 0, 0, 0.18);
        }
        .pf-search:focus-within {
          box-shadow: 0 0 0 3px rgba(147, 197, 253, 0.45), 0 16px 40px rgba(0, 0, 0, 0.18);
        }
        .pf-search-field {
          display: flex;
          align-items: center;
          gap: 10px;
          flex: 1;
          min-width: 0;
        }
        .pf-search input {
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
        .pf-search input::-webkit-search-cancel-button { display: none; }
        .pf-search input::placeholder { color: #94a3b8; }
        .pf-clear {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          width: 32px;
          height: 32px;
          border: 0;
          border-radius: 999px;
          background: #f1f5f9;
          color: #475569;
          cursor: pointer;
          flex-shrink: 0;
        }
        .pf-clear:hover { background: #e2e8f0; }
        .pf-search-btn {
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
        .pf-search-btn:hover { filter: brightness(1.06); }
        .pf-explore { padding: 40px 0 72px; }
        .pf-head { margin-bottom: 22px; max-width: 680px; }
        .pf-kicker {
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.14em;
          text-transform: uppercase;
          color: #64748b;
        }
        .pf-head h2 {
          margin: 4px 0 8px;
          font-size: clamp(28px, 3vw, 34px);
          letter-spacing: -0.03em;
        }
        .pf-head > p:not(.pf-kicker):not(.pf-count) {
          color: #475569;
          font-size: 15.5px;
          line-height: 1.55;
        }
        .pf-count {
          margin-top: 8px;
          color: #64748b;
          font-size: 13.5px;
          font-weight: 600;
        }
        .pf-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 18px;
        }
        .pf-card {
          display: flex;
          flex-direction: column;
          min-width: 0;
          background: #fff;
          border: 1px solid rgba(15, 23, 42, 0.08);
          border-radius: 16px;
          padding: 18px 18px 16px;
          box-shadow: 0 6px 18px rgba(15, 23, 42, 0.03);
          transition: border-color 0.18s ease, box-shadow 0.18s ease, transform 0.18s ease;
        }
        .pf-card:hover {
          border-color: rgba(37, 99, 235, 0.35);
          box-shadow: 0 12px 28px rgba(37, 99, 235, 0.08);
          transform: translateY(-2px);
        }
        .pf-card-top {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 14px;
        }
        .pf-logo {
          position: relative;
          width: 160px;
          height: 56px;
          flex-shrink: 0;
          border-radius: 12px;
          background: #f8fafc;
          border: 1px solid rgba(15, 23, 42, 0.06);
        }
        .pf-logo img {
          padding: 6px 8px;
          object-fit: contain;
        }
        .pf-featured {
          display: inline-flex;
          align-items: center;
          flex-shrink: 0;
          padding: 4px 10px;
          border-radius: 999px;
          background: #ecfdf5;
          color: #047857;
          border: 1px solid #a7f3d0;
          font-size: 12px;
          font-weight: 700;
        }
        .pf-card h3 {
          font-size: 20px;
          letter-spacing: -0.02em;
          line-height: 1.25;
        }
        .pf-desc {
          margin-top: 8px;
          color: #475569;
          font-size: 14px;
          line-height: 1.6;
        }
        .pf-foot { margin-top: auto; padding-top: 16px; }
        .pf-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 8px;
          list-style: none;
          margin: 0 0 16px;
          padding: 0;
        }
        .pf-tags li {
          padding: 5px 10px;
          border-radius: 999px;
          background: #f1f5f9;
          color: #475569;
          font-size: 12.5px;
          font-weight: 600;
          line-height: 1.3;
        }
        .pf-explore-btn {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          width: 100%;
          min-height: 44px;
          padding: 10px 14px;
          border: 1.5px solid #2563eb;
          border-radius: 12px;
          color: #1d4ed8;
          background: #fff;
          font-size: 14px;
          font-weight: 700;
        }
        .pf-explore-btn:hover { background: #eff6ff; }
        .pf-explore-btn:focus-visible,
        .pf-search-btn:focus-visible,
        .pf-clear:focus-visible {
          outline: 2px solid #2563eb;
          outline-offset: 2px;
        }
        .pf-search input:focus,
        .pf-search input:focus-visible {
          outline: none;
        }
        .pf-empty {
          padding: 48px 24px;
          text-align: center;
          background: #fff;
          border: 1px dashed rgba(37, 99, 235, 0.35);
          border-radius: 16px;
        }
        .pf-empty h3 { margin-bottom: 6px; font-size: 20px; }
        .pf-empty p { margin-bottom: 16px; color: #64748b; }
        @media (max-width: 980px) {
          .pf-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        }
        @media (max-width: 700px) {
          .pf-hero { padding: 36px 0 32px; }
          .pf-hero h1 { font-size: 36px; }
          .pf-search {
            flex-wrap: wrap;
            padding: 10px;
          }
          .pf-search-field { flex: 1 1 100%; }
          .pf-search input { height: 40px; }
          .pf-search-btn { width: 100%; }
          .pf-grid { grid-template-columns: 1fr; }
          .pf-explore { padding: 28px 0 56px; }
        }
      `}</style>
    </main>
  );
}
