import "server-only";
import { redirect } from "next/navigation";
import { getAdminSession } from "./auth";
import { getVenue } from "./data";

export async function requireAdmin() {
  const s = await getAdminSession();
  if (!s) redirect("/login");
  const venue = await getVenue(s.venueId);
  if (!venue) redirect("/login");
  return { session: s, venue };
}
