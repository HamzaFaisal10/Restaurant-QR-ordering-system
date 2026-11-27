import { resetDatabase } from "@/db/seed";
import { fail, ok } from "@/lib/http";

export const maxDuration = 300;

/** Nightly reset (Vercel Cron). Restores the sample venues so every visitor gets a clean experience. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = req.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) return fail("Unauthorized", 401);
  const summary = await resetDatabase();
  return ok({ ok: true, summary });
}
