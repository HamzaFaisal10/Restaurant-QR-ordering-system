import { redirect } from "next/navigation";
import { FloorMap } from "@/components/station/FloorMap";
import { getStationSession } from "@/lib/auth";
import { getFloor } from "@/lib/floor";

export const dynamic = "force-dynamic";
export const metadata = { title: "Floor" };

export default async function FloorPage() {
  const s = await getStationSession();
  if (!s) redirect("/station");
  const floor = await getFloor(s.venueId);
  return <FloorMap initial={floor} staffName={s.staffName} />;
}
