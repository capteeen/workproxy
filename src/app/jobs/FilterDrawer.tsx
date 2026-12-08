"use client";

import { ChevronDown } from "lucide-react";
import { useState, type ReactNode } from "react";

export default function FilterDrawer({
  active,
  children,
}: {
  active: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className={`jb-drawer ${open ? "is-open" : ""}`}>
      <button
        type="button"
        className="jb-drawer-toggle"
        aria-expanded={open}
        aria-controls="job-filters"
        onClick={() => setOpen((value) => !value)}
      >
        <span>
          <strong>Refine your search</strong>
          <small>Company, location and work type</small>
        </span>
        <span className="jb-drawer-meta">
          {active ? <em>On</em> : null}
          <ChevronDown size={18} aria-hidden />
        </span>
      </button>
      <div id="job-filters" className="jb-filter-panel">
        <div className="jb-filter-heading">
          <strong>Refine your search</strong>
          <small>Company, location and work type</small>
        </div>
        {children}
      </div>
    </div>
  );
}
