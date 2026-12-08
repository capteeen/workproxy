"use client";

import { useRouter } from "next/navigation";
import type { FormEvent, ReactNode } from "react";

export default function JobsSearchForm({ children }: { children: ReactNode }) {
  const router = useRouter();

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const [key, value] of data.entries()) {
      if (typeof value !== "string") continue;
      const trimmed = value.trim();
      if (!trimmed) continue;
      if (key === "sort" && trimmed === "featured") continue;
      if (key === "view" && trimmed === "all") continue;
      params.set(key, trimmed);
    }
    const qs = params.toString();
    router.push(qs ? `/jobs?${qs}` : "/jobs");
  }

  return (
    <form id="jobs-search" action="/jobs" method="get" role="search" onSubmit={onSubmit}>
      {children}
    </form>
  );
}
