import { cookies } from "next/headers";
import { STATION_COOKIE } from "@/lib/auth";
import { ok } from "@/lib/http";

export async function POST() {
  (await cookies()).delete(STATION_COOKIE);
  return ok({ ok: true });
}
