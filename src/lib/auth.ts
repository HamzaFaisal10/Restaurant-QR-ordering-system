import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { createHash } from "node:crypto";

export const ADMIN_COOKIE = "tt_admin";
export const STATION_COOKIE = "tt_station";

export type AdminSession = { k: "admin"; accountId: string; venueId: string; name: string };
export type StationSession = { k: "station"; venueId: string; stationId: string; staffId: string; staffName: string };

function secret() {
  const raw =
    process.env.AUTH_SECRET ||
    createHash("sha256")
      .update(`tabletap:${process.env.DATABASE_URL || process.env.POSTGRES_URL || "local-dev"}`)
      .digest("hex");
  return new TextEncoder().encode(raw);
}

export async function sign(payload: AdminSession | StationSession, days = 14) {
  return new SignJWT(payload as unknown as Record<string, unknown>)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${days}d`)
    .sign(secret());
}

async function verify<T>(token?: string): Promise<T | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload as T;
  } catch {
    return null;
  }
}

export async function getAdminSession() {
  const jar = await cookies();
  const s = await verify<AdminSession>(jar.get(ADMIN_COOKIE)?.value);
  return s?.k === "admin" ? s : null;
}

export async function getStationSession() {
  const jar = await cookies();
  const s = await verify<StationSession>(jar.get(STATION_COOKIE)?.value);
  return s?.k === "station" ? s : null;
}

export const cookieOpts = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 14,
};
