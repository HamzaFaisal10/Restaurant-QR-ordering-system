import { asc, eq } from "drizzle-orm";
import QRCode from "qrcode";
import * as t from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { baseUrl } from "@/lib/baseurl";
import { db } from "@/lib/data";
import { Tables } from "@/components/admin/Tables";

export const metadata = { title: "Tables & QR codes" };

export default async function TablesPage() {
  const { venue } = await requireAdmin();
  const d = await db();
  const origin = await baseUrl();
  const areas = await d.select().from(t.areas).where(eq(t.areas.venueId, venue.id)).orderBy(asc(t.areas.sort));
  const tables = await d.select().from(t.tables).where(eq(t.tables.venueId, venue.id)).orderBy(asc(t.tables.sort));
  const data = await Promise.all(
    areas.map(async (a) => ({
      id: a.id,
      name: a.name,
      isOpen: a.isOpen,
      closedMessage: a.closedMessage,
      tables: await Promise.all(
        tables
          .filter((tb) => tb.areaId === a.id)
          .map(async (tb) => {
            const url = `${origin}/v/${venue.slug}/t/${tb.qrToken}`;
            const svg = await QRCode.toString(url, { type: "svg", margin: 0, color: { dark: "#231A17", light: "#FFFFFF" } });
            return { id: tb.id, label: tb.label, seats: tb.seats, url, svg: svg.replace("<svg ", '<svg width="84" height="84" ') };
          })
      ),
    }))
  );
  return (
    <div className="mx-auto max-w-[1240px]">
      <Tables areas={data} origin={origin} />
    </div>
  );
}
