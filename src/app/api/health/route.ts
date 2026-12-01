import { sql } from "drizzle-orm";
import { getDb } from "@/db";

export const dynamic = "force-dynamic";

/** Health check: database round-trip times and the regions involved. */
export async function GET() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || "";
  const host = url.match(/@([^/:?]+)/)?.[1] ?? "";
  const dbRegion = host.match(/\.([a-z]{2}-[a-z]+-\d)\./)?.[1] ?? (url ? "unknown" : "local");
  const db = await getDb();
  const times: number[] = [];
  for (let i = 0; i < 3; i++) {
    const s = Date.now();
    await db.execute(sql`select 1`);
    times.push(Date.now() - s);
  }
  return Response.json({ fnRegion: process.env.VERCEL_REGION ?? "local", dbRegion, queryMs: times });
}
