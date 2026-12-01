import { and, eq, gte, sql } from "drizzle-orm";
import * as t from "@/db/schema";
import { requireAdmin } from "@/lib/admin";
import { db } from "@/lib/data";
import { fmtDate } from "@/lib/util";

export const metadata = { title: "Billing & plan" };

const PLANS = [
  { k: "starter", name: "Starter", lines: ["1 venue · 1 station", "QR table ordering", "Card and pay at counter"] },
  { k: "growth", name: "Growth", lines: ["Up to 3 venues · 10 stations", "Pickup ordering with time slots", "Loyalty, specials, busy notices"] },
  { k: "group", name: "Group", lines: ["Unlimited venues", "Multi-location menus", "Printer and POS connections"] },
];

export default async function BillingPage() {
  const { venue } = await requireAdmin();
  const d = await db();
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const [{ n }] = await d.select({ n: sql<number>`count(*)::int` }).from(t.orders).where(and(eq(t.orders.venueId, venue.id), gte(t.orders.createdAt, monthStart)));
  const stations = await d.select().from(t.stations).where(eq(t.stations.venueId, venue.id));
  const renew = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 1);
  return (
    <div className="mx-auto max-w-[1240px]">
      <h1 className="font-serif text-[30px] md:text-[34px]">Billing &amp; plan</h1>
      <div className="mt-5 flex flex-wrap gap-3.5">
        <div className="min-w-[280px] flex-1 rounded-2xl bg-espresso p-5 text-white">
          <div className="text-[13px] font-semibold tracking-wider text-[#C9C1BC]">CURRENT PLAN</div>
          <div className="mt-1.5 font-serif text-[32px]">Growth</div>
          <div className="mt-1 text-[14px] text-[#E7E2DE]">Monthly · renews {fmtDate(renew, venue.timezone, { day: "numeric", month: "short", year: "numeric" })}</div>
          <div className="mt-5 text-[13px] text-[#C9C1BC]">Orders this month</div>
          <div className="flex items-baseline gap-2">
            <span className="font-mono text-[28px] font-bold">{Number(n).toLocaleString()}</span>
            <span className="text-[13px] text-[#C9C1BC]">unlimited on Growth</span>
          </div>
          <div className="mt-3 text-[13px] text-[#C9C1BC]">Venues: 1 of 3 · Stations: {stations.length} of 10</div>
        </div>
        <div className="min-w-[280px] flex-1 rounded-2xl border border-line bg-white p-5">
          <div className="text-[16px] font-semibold">How billing works</div>
          <p className="mt-2 text-[14px] leading-relaxed text-ink-2">
            Plans are billed monthly and you can change or cancel any time. Card payments from guests go straight to your own payment provider account; TableTap never holds your money.
          </p>
          <p className="mt-2 text-[13px] text-muted">Pricing is set per region. Contact us for a quote for your venue.</p>
        </div>
      </div>
      <div className="mt-3.5 flex flex-wrap gap-3.5">
        {PLANS.map((p) => (
          <div key={p.k} className={`min-w-[240px] flex-1 rounded-2xl border-[1.5px] bg-white p-5 ${p.k === "growth" ? "border-paprika shadow-[0_0_0_3px_#FDE7E9]" : "border-line"}`}>
            <div className="flex items-center gap-2">
              <span className="text-[18px] font-bold">{p.name}</span>
              {p.k === "growth" && <span className="rounded-full bg-paprika px-2 py-0.5 text-[11px] font-bold text-white">CURRENT</span>}
            </div>
            <div className="mt-3 space-y-1.5 text-[13.5px] text-ink-2">
              {p.lines.map((l) => (
                <div key={l}>{l}</div>
              ))}
            </div>
            <a
              href="/#pricing"
              className={`mt-4 flex h-11 items-center justify-center rounded-xl text-[14px] font-semibold ${p.k === "growth" ? "bg-stone text-muted" : p.k === "group" ? "bg-espresso text-white" : "border border-field"}`}
            >
              {p.k === "growth" ? "Your plan" : p.k === "group" ? "Talk to us" : "Switch to Starter"}
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
