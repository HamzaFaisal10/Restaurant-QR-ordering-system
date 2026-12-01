import { requireAdmin } from "@/lib/admin";
import { getHours, getMenu } from "@/lib/data";
import { zonedParts } from "@/lib/util";
import { Hours } from "@/components/admin/Hours";

export const metadata = { title: "Hours & ordering" };

export default async function HoursPage() {
  const { venue } = await requireAdmin();
  const { hours, special } = await getHours(venue.id);
  const menu = await getMenu(venue.id);
  return (
    <div className="mx-auto max-w-[1240px]">
      <Hours
        status={venue.orderingStatus}
        message={venue.statusMessage}
        ack={venue.statusRequiresAck}
        busy={{ on: venue.busyOn, eta: venue.busyEtaMin, stationId: venue.busyStationId, since: venue.busySince?.toISOString() ?? null }}
        stations={menu.stations.map((s) => ({ id: s.id, name: s.name }))}
        hours={hours.map((h) => ({ day: h.day, open: h.open, close: h.close, closed: h.closed }))}
        special={special.sort((a, b) => a.date.localeCompare(b.date)).map((s) => ({ id: s.id, date: s.date, label: s.label }))}
        timezone={venue.timezone}
        today={zonedParts(new Date(), venue.timezone).weekday}
      />
    </div>
  );
}
