import { getStationSession } from "@/lib/auth";
import { fail, ok } from "@/lib/http";
import { getStationBoard } from "@/lib/station";

export async function GET(req: Request) {
  const s = await getStationSession();
  if (!s) return fail("Signed out", 401);
  const override = new URL(req.url).searchParams.get("station");
  const stationId = override && override !== "floor" ? override : s.stationId;
  if (stationId === "floor") return fail("Pick a station", 400);
  const board = await getStationBoard(s.venueId, stationId);
  if (!board) return fail("Station not found", 404);
  return ok(board);
}
