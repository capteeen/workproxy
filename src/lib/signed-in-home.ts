export const SIGNED_IN_HOME = "/proxies";

const OLD_DASHBOARD_PATHS = new Set(["/", "/dashboard", "/dashboard/overview"]);

/** Where a signed-in person should land, keeping an explicit safe in-app path. */
export function signedInDestination(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\") || next.includes("://")) {
    return SIGNED_IN_HOME;
  }
  const path = next.split("?")[0] || "/";
  if (OLD_DASHBOARD_PATHS.has(path)) return SIGNED_IN_HOME;
  return next;
}
