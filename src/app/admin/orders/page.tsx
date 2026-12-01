import Link from "next/link";
import { and, desc, eq, gte, ilike, inArray, ne, or, sql } from "drizzle-orm";
import * as t from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/data";
import { fmtTime, formatMoney, startOfLocalDay } from "@/lib/util";
import { mmss } from "@/lib/util";
import { AutoRefresh } from "@/components/admin/AutoRefresh";
import { OrderActions } from "@/components/admin/OrderDetail";
import { Pill } from "@/components/admin/kit";

export const metadata = { title: "Live orders" };

const OPEN = ["placed", "accepted", "preparing", "ready"];

export default async function OrdersPage(props: PageProps<"/admin/orders">) {
  const { venue } = await requireAdmin();
  const sp = await props.searchParams;
  const f = typeof sp.f === "string" ? sp.f : "open";
  const q = typeof sp.q === "string" ? sp.q.trim() : "";
  const sel = typeof sp.id === "string" ? sp.id : null;
  const d = await db();
  const today = startOfLocalDay(new Date(), venue.timezone);
  const base = [eq(t.orders.venueId, venue.id)];
  const filters: Record<string, ReturnType<typeof and>> = {
    open: and(...base, inArray(t.orders.status, OPEN)),
    table: and(...base, inArray(t.orders.status, OPEN), eq(t.orders.type, "table")),
    pickup: and(...base, inArray(t.orders.status, OPEN), eq(t.orders.type, "pickup")),
    unpaid: and(...base, eq(t.orders.paymentStatus, "unpaid"), ne(t.orders.status, "cancelled"), gte(t.orders.createdAt, new Date(Date.now() - 12 * 3600000))),
    done: and(...base, inArray(t.orders.status, ["served", "collected"]), gte(t.orders.createdAt, today)),
    refunded: and(...base, inArray(t.orders.paymentStatus, ["refunded", "partially_refunded"])),
    cancelled: and(...base, eq(t.orders.status, "cancelled")),
  };
  const search = q ? or(ilike(t.orders.code, `%${q}%`), ilike(t.orders.customerName, `%${q}%`), ilike(t.orders.phone, `%${q}%`)) : undefined;
  const rows = await d
    .select()
    .from(t.orders)
    .where(and(filters[f] ?? filters.open, search))
    .orderBy(desc(t.orders.createdAt))
    .limit(60);
  const itemCounts = rows.length
    ? await d
        .select({ id: t.orderItems.orderId, n: sql<number>`sum(${t.orderItems.qty})::int` })
        .from(t.orderItems)
        .where(inArray(t.orderItems.orderId, rows.map((r) => r.id)))
        .groupBy(t.orderItems.orderId)
    : [];
  const nItems = new Map(itemCounts.map((x) => [x.id, Number(x.n)]));
  const counts = await d
    .select({
      open: sql<number>`count(*) filter (where ${t.orders.status} in ('placed','accepted','preparing','ready'))::int`,
      table: sql<number>`count(*) filter (where ${t.orders.status} in ('placed','accepted','preparing','ready') and ${t.orders.type}='table')::int`,
      pickup: sql<number>`count(*) filter (where ${t.orders.status} in ('placed','accepted','preparing','ready') and ${t.orders.type}='pickup')::int`,
      unpaid: sql<number>`count(*) filter (where ${t.orders.paymentStatus}='unpaid' and ${t.orders.status} <> 'cancelled' and ${t.orders.createdAt} > now() - interval '12 hours')::int`,
    })
    .from(t.orders)
    .where(eq(t.orders.venueId, venue.id));
  const c = counts[0];
  const tables = await d.select({ id: t.tables.id, label: t.tables.label, area: t.areas.name }).from(t.tables).innerJoin(t.areas, eq(t.areas.id, t.tables.areaId)).where(eq(t.tables.venueId, venue.id));
  const tableMap = new Map(tables.map((x) => [x.id, x]));
  const selected = sel ? (await d.select().from(t.orders).where(and(eq(t.orders.id, sel), eq(t.orders.venueId, venue.id))))[0] : rows[0];
  const lines = selected ? await d.select().from(t.orderItems).where(eq(t.orderItems.orderId, selected.id)) : [];
  const stations = await d.select().from(t.stations).where(eq(t.stations.venueId, venue.id));
  const stName = new Map(stations.map((s) => [s.id, s.name]));
  const money = (v: number) => formatMoney(v, venue.currency);
  const now = Date.now();

  const statusPill = (o: t.Order) => {
    const age = now - o.createdAt.getTime();
    if (o.status === "cancelled") return <Pill tone="stone">Cancelled</Pill>;
    if (OPEN.includes(o.status) && o.status !== "ready" && age > 15 * 60000) return <Pill tone="red">Late · {Math.floor(age / 60000)} min</Pill>;
    if (o.status === "placed" || o.status === "accepted") return <Pill tone="sky">New</Pill>;
    if (o.status === "preparing") return <Pill tone="amber">Preparing</Pill>;
    if (o.status === "ready") return <Pill tone="green">Ready</Pill>;
    return <Pill tone="stone">{o.status === "collected" ? "Collected" : "Served"}</Pill>;
  };
  const payPill = (o: t.Order) =>
    o.paymentStatus === "paid" ? (
      <Pill tone="green">Paid · {o.paymentMethod === "card" ? "card" : o.paymentMethod}</Pill>
    ) : o.paymentStatus === "unpaid" ? (
      <Pill tone="stone">{o.paymentMethod === "cash" ? "Cash" : o.paymentMethod === "wallet" ? "Wallet" : "At counter"}</Pill>
    ) : (
      <Pill tone="sky">{o.paymentStatus === "refunded" ? "Refunded" : "Part refunded"}</Pill>
    );
  const tabs = [
    ["open", `All open · ${c.open}`],
    ["table", `Table · ${c.table}`],
    ["pickup", `Pickup · ${c.pickup}`],
    ["unpaid", `Unpaid · ${c.unpaid}`],
    ["done", "Completed today"],
    ["refunded", "Refunded"],
    ["cancelled", "Cancelled"],
  ];
  const where = (o: t.Order) => (o.type === "pickup" ? `Pickup ${o.pickupAt ? fmtTime(o.pickupAt, venue.timezone) : ""}` : `${tableMap.get(o.tableId ?? "")?.label ?? ""} · ${tableMap.get(o.tableId ?? "")?.area ?? ""}`);

  return (
    <div className="mx-auto max-w-[1240px]">
      <AutoRefresh ms={4000} />
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-serif text-[30px] md:text-[34px]">Live orders</h1>
        <span className="flex items-center gap-1.5 text-[13px] font-semibold text-[#15803D]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-ok" />
          Updating live
        </span>
        <form className="ms-auto flex h-11 min-w-[260px] items-center gap-2 rounded-xl border border-field bg-white px-3">
          <input type="hidden" name="f" value={f} />
          <input name="q" defaultValue={q} aria-label="Search orders" placeholder="Order #, name or phone" className="flex-1 bg-transparent text-[14px] outline-none" />
        </form>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {tabs.map(([k, label]) => (
          <Link key={k} href={`/admin/orders?f=${k}`} className={`rounded-full border px-3.5 py-2 text-[13px] font-medium ${f === k ? "border-espresso bg-espresso text-white" : "border-field bg-white"}`}>
            {label}
          </Link>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-start gap-3.5">
        <div className="min-w-0 flex-[2_1_560px] overflow-x-auto rounded-2xl border border-line bg-white">
          <table className="w-full border-collapse text-[14px]">
            <thead>
              <tr className="text-left text-[12px] font-semibold text-muted">
                {["Order", "Where", "Items", "Status", "Payment", "Age", "Total"].map((h) => (
                  <th key={h} className={`border-b border-line px-3.5 py-3 whitespace-nowrap ${h === "Total" ? "text-right" : ""}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-muted">
                    No orders here right now.
                  </td>
                </tr>
              )}
              {rows.map((o) => (
                <tr key={o.id} className={`${selected?.id === o.id ? "bg-[#FDF4F5]" : "hover:bg-[#FAFAF9]"}`}>
                  <td className="border-b border-line-2 px-3.5 py-3 whitespace-nowrap">
                    <Link href={`/admin/orders?f=${f}&id=${o.id}${q ? `&q=${q}` : ""}`} className="font-mono font-bold">
                      #{o.code}
                    </Link>
                  </td>
                  <td className="border-b border-line-2 px-3.5 py-3 whitespace-nowrap">{where(o)}</td>
                  <td className="border-b border-line-2 px-3.5 py-3">{nItems.get(o.id) ?? 0}</td>
                  <td className="border-b border-line-2 px-3.5 py-3">{statusPill(o)}</td>
                  <td className="border-b border-line-2 px-3.5 py-3">{payPill(o)}</td>
                  <td className="border-b border-line-2 px-3.5 py-3 font-mono font-bold whitespace-nowrap">{OPEN.includes(o.status) ? mmss(now - o.createdAt.getTime()) : fmtTime(o.createdAt, venue.timezone)}</td>
                  <td className="border-b border-line-2 px-3.5 py-3 text-right font-mono font-bold whitespace-nowrap">{money(o.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {selected && (
          <div className="min-w-0 flex-[1_1_320px] rounded-2xl border border-line bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[20px] font-bold">#{selected.code}</span>
              {statusPill(selected)}
            </div>
            <div className="mt-1 text-[13px] text-muted">
              {where(selected)} · placed {fmtTime(selected.createdAt, venue.timezone)}
              {selected.cardLast4 ? ` · ${selected.cardBrand} ••${selected.cardLast4}` : ""}
              {selected.customerName ? ` · ${selected.customerName}` : ""}
              {selected.phone ? ` · ${selected.phone}` : ""}
            </div>
            <div className="mt-3.5 border-t border-line-2 pt-2">
              {lines.map((l) => (
                <div key={l.id} className="flex justify-between gap-3 py-1.5 text-[14px]">
                  <span>
                    {l.qty} × {l.name}
                    <span className="block text-[12.5px] text-muted">
                      {[...l.modifiers.map((m) => m.name), l.notes && `“${l.notes}”`, stName.get(l.stationId ?? "")].filter(Boolean).join(" · ")} · {l.stationStatus}
                    </span>
                  </span>
                  <span className="font-mono">{money(l.unitPrice * l.qty)}</span>
                </div>
              ))}
            </div>
            <div className="mt-2 border-t border-dashed border-field pt-2 text-[14px]">
              {selected.service > 0 && (
                <div className="flex justify-between py-0.5 text-ink-2">
                  <span>Service</span>
                  <span>{money(selected.service)}</span>
                </div>
              )}
              {!venue.pricesIncludeTax && (
                <div className="flex justify-between py-0.5 text-ink-2">
                  <span>{venue.taxName}</span>
                  <span>{money(selected.tax)}</span>
                </div>
              )}
              {selected.tip > 0 && (
                <div className="flex justify-between py-0.5 text-ink-2">
                  <span>Tip</span>
                  <span>{money(selected.tip)}</span>
                </div>
              )}
              {selected.refundedAmount > 0 && (
                <div className="flex justify-between py-0.5 text-[#075985]">
                  <span>Refunded</span>
                  <span>−{money(selected.refundedAmount)}</span>
                </div>
              )}
              <div className="flex justify-between py-0.5 text-[16px] font-bold">
                <span>Total</span>
                <span className="font-mono">{money(selected.total)}</span>
              </div>
            </div>
            {selected.note && <p className="mt-2 rounded-lg bg-[#FEF3C7] px-3 py-2 text-[13px]">Note: {selected.note}</p>}
            <OrderActions
              key={`${selected.id}-${selected.refundedAmount}-${selected.paymentStatus}-${selected.status}`}
              id={selected.id}
              total={selected.total}
              refunded={selected.refundedAmount}
              paymentStatus={selected.paymentStatus}
              paymentMethod={selected.paymentMethod}
              cardLabel={selected.cardLast4 ? `${selected.cardBrand} ••${selected.cardLast4}` : null}
              currency={venue.currency}
              status={selected.status}
            />
          </div>
        )}
      </div>
    </div>
  );
}
