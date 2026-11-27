import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { neon } from "@neondatabase/serverless";
import * as schema from "./schema";

/**
 * Production: Postgres over HTTP (Vercel Postgres / Neon). Needs DATABASE_URL.
 * Local development without a database URL: an embedded PGlite database in ./.pglite
 */
type DB = ReturnType<typeof drizzleNeon<typeof schema>>;

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;

let dbPromise: Promise<DB> | null = null;

async function create(): Promise<DB> {
  if (url) {
    return drizzleNeon(neon(url), { schema });
  }
  const { PGlite } = await import("@electric-sql/pglite");
  const { drizzle } = await import("drizzle-orm/pglite");
  const g = globalThis as unknown as { __pglite?: InstanceType<typeof PGlite> };
  if (!g.__pglite) g.__pglite = new PGlite(process.env.PGLITE_DIR || "./.pglite");
  return drizzle(g.__pglite, { schema }) as unknown as DB;
}

export function getDb(): Promise<DB> {
  if (!dbPromise) dbPromise = create();
  return dbPromise;
}

/** Run raw SQL (multiple statements) — used by the reset/seed routine. */
export async function execRaw(sqlText: string) {
  if (url) {
    const client = neon(url);
    const statements = sqlText
      .split("--> statement-breakpoint")
      .map((s) => s.trim())
      .filter(Boolean);
    for (const s of statements) await client.query(s);
    return;
  }
  await getDb();
  const g = globalThis as unknown as { __pglite?: { exec: (q: string) => Promise<unknown> } };
  await g.__pglite!.exec(sqlText.replaceAll("--> statement-breakpoint", ""));
}

export { schema };
