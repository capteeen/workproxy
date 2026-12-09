import "server-only";

export class SupplierCallError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "SupplierCallError";
    this.status = status;
  }
}

export function assertHttpsBase(raw: string | undefined, fallback: string): string {
  const url = new URL(raw?.trim() || fallback);
  if (url.protocol !== "https:") throw new SupplierCallError("The supplier base URL must use https.", 500);
  const path = url.pathname.replace(/\/$/, "");
  return `${url.origin}${path === "/" ? "" : path}`;
}

export async function supplierFetch(url: string, init: {
  method?: string;
  headers: Record<string, string>;
  body?: unknown;
}): Promise<{ status: number; body: unknown }> {
  let response: Response;
  try {
    response = await fetch(url, {
      method: init.method ?? "GET",
      headers: init.headers,
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    throw new SupplierCallError("The number supplier did not respond.", 0);
  }
  const text = await response.text();
  if (!text) return { status: response.status, body: null };
  try {
    return { status: response.status, body: JSON.parse(text) as unknown };
  } catch {
    return { status: response.status, body: null };
  }
}
