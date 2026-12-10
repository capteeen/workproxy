import { NextResponse } from "next/server";

export class HttpError extends Error {
  status: number;
  extra?: Record<string, unknown>;

  constructor(status: number, message: string, extra?: Record<string, unknown>) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.extra = extra;
  }
}

export function publicError(error: unknown): string {
  const message = error instanceof Error ? error.message : "Something went wrong.";
  return message.replace(/sk_(?:sandbox|live)_[A-Za-z0-9_-]+/g, "[key]").replace(/[\r\n]+/g, " ").slice(0, 300);
}

export function jsonError(error: unknown) {
  if (error instanceof HttpError) {
    return NextResponse.json({ error: error.message, ...error.extra }, { status: error.status });
  }
  console.error(error);
  return NextResponse.json({ error: "Something went wrong." }, { status: 500 });
}
