import { notFound } from "next/navigation";
import { and, eq, gte, ne } from "drizzle-orm";
import * as t from "@/db/schema";
import { getAdminSession, getStationSession } from "@/lib/auth";
import { db } from "@/lib/data";
import { formatMoney, fmtTime } from "@/lib/util";
import { PrintClient } from "@/components/station/AutoPrint";

export const dynamic = "force-dynamic";
export const metadata = { title: "Bill" };

export default async function BillPage(props: PageProps<"/station/bill/[tableId]">) {
  const { tableId } = await props.params;
  const s = (await getStationSession()) ?? (await getAdminSession());
  if (!s) notFound();
  const d = await db();
  const [tb] = await d.select().from(t.tables).where(and(eq(t.tables.id, tableId), eq(t.tables.venueId, s.venueId)));
  if (!tb) notFound();
  const [venue] = await d.select().from(t.venues).where(eq(t.venues.id, s.venueId));
  const orders = await d
    .select()
    .from(t.orders)
    .where(and(eq(t.orders.tableId, tb.id), gte(t.orders.createdAt, new Date(Date.now() - 4 * 3600000)), ne(t.orders.status, "cancelled")));
  const open = orders.filter((o) => !o.isSeed || o.paymentStatus === "unpaid");
  const money = (v: number) => formatMoney(v, venue.currency);
  const lines = open.length ? await d.select().from(t.orderItems).where(eq(t.orderItems.venueId, venue.id)) : [];
  const ids = new Set(open.map((o) => o.id));
  const mine = lines.filter((l) => ids.has(l.orderId));
  const sum = (k: "subtotal" | "service" | "tax" | "tip" | "total") => open.reduce((s, o) => s + o[k], 0);
  const paid = open.filter((o) => o.paymentStatus === "paid").reduce((s, o) => s + o.total, 0);
  return (
    <div className="min-h-dvh bg-[#E6E3DF] py-6 print:bg-white print:py-0">
      <style>{`@page { size: 80mm auto; margin: 3mm; }`}</style>
      <div className="no-print mx-auto mb-4 flex max-w-[302px]">
        <PrintClient />
      </div>
      <div className="mx-auto w-[302px] bg-white px-3.5 py-4 font-mono text-[13px] text-black shadow-md print:w-full print:shadow-none">
        <div className="text-center font-bold uppercase">{venue.name}</div>
        <div className="text-center">{venue.address}</div>
        <div className="my-2 border-t-2 border-dashed border-black" />
        <div className="flex justify-between">
          <span>TABLE {tb.label}</span>
          <span>{fmtTime(new Date(), venue.timezone)}</span>
        </div>
        <div className="my-2 border-t-2 border-dashed border-black" />
        {mine.map((l) => (
          <div key={l.id} className="flex justify-between">
            <span>
              {l.qty} x {l.name}
            </span>
            <span>{money(l.unitPrice * l.qty)}</span>
          </div>
        ))}
        <div className="my-2 border-t border-dashed border-black" />
        <div className="flex justify-between"><span>Subtotal</span><span>{money(sum("subtotal"))}</span></div>
        {sum("service") > 0 && <div className="flex justify-between"><span>Service</span><span>{money(sum("service"))}</span></div>}
        {!venue.pricesIncludeTax && <div className="flex justify-between"><span>{venue.taxName}</span><span>{money(sum("tax"))}</span></div>}
        {sum("tip") > 0 && <div className="flex justify-between"><span>Tip</span><span>{money(sum("tip"))}</span></div>}
        <div className="mt-1 flex justify-between text-[16px] font-bold"><span>TOTAL</span><span>{money(sum("total"))}</span></div>
        {paid > 0 && <div className="flex justify-between"><span>Already paid</span><span>-{money(paid)}</span></div>}
        <div className="flex justify-between text-[15px] font-bold"><span>TO PAY</span><span>{money(sum("total") - paid)}</span></div>
        {venue.pricesIncludeTax && <div className="mt-1">Prices include {venue.taxName}</div>}
        <div className="my-2 border-t-2 border-dashed border-black" />
        <div className="text-center">Thank you!</div>
      </div>
    </div>
  );
}
