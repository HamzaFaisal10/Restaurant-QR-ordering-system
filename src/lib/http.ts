import { NextResponse } from "next/server";
import { ZodError } from "zod";

export function ok(data: unknown, init?: ResponseInit) {
  return NextResponse.json(data, { ...init, headers: { "cache-control": "no-store", ...(init?.headers ?? {}) } });
}
export function fail(message: string, status = 400, extra: Record<string, unknown> = {}) {
  return NextResponse.json({ error: message, ...extra }, { status, headers: { "cache-control": "no-store" } });
}
export function handle(e: unknown) {
  if (e instanceof ZodError) return fail("Some details are missing or invalid.", 422);
  const err = e as Error & { field?: string };
  if (err?.name === "OrderError") return fail(err.message, 409, { field: err.field });
  console.error(e);
  return fail("Something went wrong. Please try again.", 500);
}
