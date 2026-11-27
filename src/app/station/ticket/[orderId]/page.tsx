import { notFound } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import * as t from "@/db/schema";
import { getAdminSession, getStationSession } from "@/lib/auth";
import { db } from "@/lib/data";
import { fmtDate, fmtTime } from "@/lib/util";
import { AutoPrint, PrintClient } from "@/components/station/AutoPrint";

export const dynamic = "force-dynamic";
export const metadata = { title: "Ticket" };

export default async function TicketPage(props: PageProps<"/station/ticket/[orderId]">) {
  const { orderId } = await props.params;
  const sp = await props.searchParams;
  const stationId = typeof sp.station === "string" ? sp.station : null;
  const auto = sp.autoprint === "1";
  const s = (await getStationSession()) ?? (await getAdminSession());
  if (!s) notFound();
  const d = await db();
  const [o] = await d.select().from(t.orders).where(and(eq(t.orders.id, orderId), eq(t.orders.venueId, s.venueId)));
  if (!o) notFound();
  const [venue] = await d.select().from(t.venues).where(eq(t.venues.id, o.venueId));
  const lines = await d.select().from(t.orderItems).where(eq(t.orderItems.orderId, o.id));
  const stations = await d.select().from(t.stations).where(eq(t.stations.venueId, o.venueId));
  const station = stations.find((x) => x.id === stationId);
  const mine = station ? lines.filter((l) => l.stationId === station.id) : lines;
  const others = station ? lines.filter((l) => l.stationId !== station.id) : [];
  const stName = new Map(stations.map((x) => [x.id, x.name]));
  let table: { label: string; area: string } | null = null;
  if (o.tableId) {
    const [r] = await d.select({ label: t.tables.label, area: t.areas.name }).from(t.tables).innerJoin(t.areas, eq(t.areas.id, t.tables.areaId)).where(inArray(t.tables.id, [o.tableId]));
    table = r ?? null;
  }
  const pay = o.paymentStatus === "paid" ? `PAID ${o.paymentMethod === "card" ? "CARD" : ""}`.trim() : o.paymentMethod === "cash" ? "CASH TO SERVER" : o.paymentMethod === "wallet" ? "WALLET AT COUNTER" : "PAY AT COUNTER";
  return (
    <div className="min-h-dvh bg-[#E6E3DF] py-6 print:bg-white print:py-0">
      <style>{`@page { size: 80mm auto; margin: 3mm; } @media print { body { width: 74mm; } }`}</style>
      {auto && <AutoPrint />}
      <div className="no-print mx-auto mb-4 flex max-w-[302px] gap-2">
        <PrintClient />
      </div>
      <div className="mx-auto w-[302px] bg-white px-3.5 py-4 font-mono text-black shadow-md print:w-full print:shadow-none">
        <div className="text-center text-[13px] font-medium uppercase">{venue.name}</div>
        <div className="text-center text-[13px] font-medium uppercase">{station?.name ?? "All stations"}</div>
        <div className="my-2.5 border-t-2 border-dashed border-black" />
        <div className="flex items-baseline justify-between">
          <span className="text-[34px] font-bold">{o.type === "pickup" ? o.code : table ? table.label : o.code}</span>
          <span className="text-[13px] uppercase">{o.type === "pickup" ? "Pickup" : table?.area}</span>
        </div>
        <div className="mt-1 flex justify-between text-[13px]">
          <span>#{o.code}</span>
          <span>
            {fmtDate(o.createdAt, venue.timezone, { day: "2-digit", month: "2-digit" })} {fmtTime(o.createdAt, venue.timezone)}
          </span>
        </div>
        <div className="mt-0.5 text-[13px]">
          {o.type === "pickup" ? `PICKUP ${o.pickupAt ? fmtTime(o.pickupAt, venue.timezone) : ""} · ${o.customerName ?? ""}` : "DINE IN"} · {pay}
        </div>
        <div className="my-2.5 border-t-2 border-dashed border-black" />
        {mine.map((l) => (
          <div key={l.id} className="mt-1.5">
            <div className="text-[17px] font-bold uppercase">
              {l.qty} x {l.name}
            </div>
            {l.modifiers.map((m) => (
              <div key={m.name} className="ps-7 text-[13px]">
                &gt; {m.name}
              </div>
            ))}
            {l.notes && <div className="ps-7 text-[13px] font-bold">&gt; {l.notes}</div>}
          </div>
        ))}
        {o.note && (
          <>
            <div className="my-2.5 border-t-2 border-dashed border-black" />
            <div className="text-[13px] font-bold">ORDER NOTE</div>
            <div className="mt-0.5 text-[13px]">{o.note}</div>
          </>
        )}
        {others.length > 0 && (
          <>
            <div className="my-2.5 border-t-2 border-dashed border-black" />
            <div className="text-[13px]">Also on this order:</div>
            {others.map((l) => (
              <div key={l.id} className="text-[13px]">
                {(stName.get(l.stationId ?? "") ?? "Other").toUpperCase()}: {l.qty} x {l.name}
              </div>
            ))}
          </>
        )}
        <div className="my-2.5 border-t-2 border-dashed border-black" />
        <div className="text-center text-[12px]">
          items {mine.reduce((s, l) => s + l.qty, 0)} · printed {fmtTime(new Date(), venue.timezone)}
        </div>
      </div>
    </div>
  );
}
