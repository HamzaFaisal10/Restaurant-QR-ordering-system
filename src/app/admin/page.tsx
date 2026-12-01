import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { getDashboard } from "@/lib/dashboard";
import { fmtDate, formatMoney, zonedParts } from "@/lib/util";
import { mmss } from "@/components/ui";

export const metadata = { title: "Dashboard" };

function pctChange(a: number, b: number) {
  if (!b) return null;
  return ((a - b) / b) * 100;
}

export default async function Dashboard(props: PageProps<"/admin">) {
  const { session, venue } = await requireAdmin();
  const sp = await props.searchParams;
  const range = (["today", "7d", "30d"].includes(String(sp.range)) ? sp.range : "today") as "today" | "7d" | "30d";
  const d = await getDashboard(venue, range);
  const money = (v: number) => formatMoney(v, venue.currency);
  const moneyShort = (v: number) => (v >= 100000 * 100 ? `${formatMoney(Math.round(v / 1000), venue.currency).replace(/\.00$/, "")}k` : formatMoney(v, venue.currency).replace(/\.\d\d$/, ""));
  const hour = zonedParts(new Date(), venue.timezone).hh;
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  const max = Math.max(...d.series.map((s) => s.sales), 1);
  const total30 = d.series.reduce((s, x) => s + x.sales, 0);
  const aov = d.cur.n ? Math.round(d.cur.sales / d.cur.n) : 0;
  const ch = (a: number, b: number, unit = "") => {
    const p = pctChange(a, b);
    if (p == null) return <span className="text-muted">No comparison yet</span>;
    const up = p >= 0;
    return (
      <span className={up ? "text-[#15803D]" : "text-paprika-dark"}>
        {up ? "+" : ""}
        {p.toFixed(1)}%{unit} vs {range === "today" ? "last " + fmtDate(new Date(), venue.timezone, { weekday: "long" }) : "previous week"}
      </span>
    );
  };
  const rangeLabel = { today: "today", "7d": "last 7 days", "30d": "last 30 days" }[range];
  const maxHour = Math.max(...d.hourly, 1);

  return (
    <div className="mx-auto max-w-[1180px]">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-serif text-[30px] md:text-[34px]">
            {greet}, {session.name.split(" ")[0]}
          </h1>
          <div className="mt-0.5 text-[14px] text-muted">
            {fmtDate(new Date(), venue.timezone, { weekday: "long", day: "numeric", month: "long" })} · ordering is {venue.orderingStatus}
            {venue.busyOn ? ` · busy notice on (${venue.busyEtaMin} min)` : ""}
          </div>
        </div>
        <div className="ms-auto flex flex-wrap gap-2">
          <div className="flex rounded-xl border border-field bg-white p-1">
            {(["today", "7d", "30d"] as const).map((r) => (
              <Link key={r} href={`/admin?range=${r}`} className={`rounded-lg px-3 py-1.5 text-[13.5px] font-semibold ${range === r ? "bg-espresso text-white" : "text-ink-2"}`}>
                {r === "today" ? "Today" : r === "7d" ? "7 days" : "30 days"}
              </Link>
            ))}
          </div>
          <Link href="/admin/hours" className="flex h-11 items-center rounded-xl bg-espresso px-4 text-[14px] font-semibold text-white">
            {venue.orderingStatus === "open" ? "Pause ordering" : "Ordering settings"}
          </Link>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <Kpi label={`Orders ${rangeLabel}`} value={String(d.cur.n)} sub={ch(d.cur.n, d.prev.n)} />
        <Kpi label={`Sales ${rangeLabel}`} value={moneyShort(d.cur.sales)} sub={ch(d.cur.sales, d.prev.sales)} />
        <Kpi label="Avg prep time" value={d.cur.prep ? mmss(d.cur.prep * 1000) : "–"} sub={<span className="text-muted">order placed → ready</span>} />
        <Kpi
          label="Avg order value"
          value={money(aov)}
          sub={
            <span className="text-muted">
              {d.cur.n ? Math.round((d.cur.card / d.cur.n) * 100) : 0}% card · {d.cur.n ? 100 - Math.round((d.cur.card / d.cur.n) * 100) : 0}% counter/cash
            </span>
          }
        />
      </div>

      <div className="mt-3.5 flex flex-wrap gap-3.5">
        <section className="min-w-0 flex-[2_1_520px] rounded-2xl border border-line bg-white p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="text-[16px] font-semibold">Sales, last 30 days</h2>
            <span className="text-[13px] text-muted">Total {money(total30)}</span>
          </div>
          <div className="mt-5 flex h-[200px] items-end gap-[5px] border-b border-field" role="img" aria-label="Daily sales bar chart for the last 30 days">
            {d.series.map((s, i) => (
              <div key={s.date} className="group relative h-full flex-1">
                <div
                  className="absolute inset-x-0 bottom-0 rounded-t-[4px]"
                  style={{ height: `${Math.max(1.5, (s.sales / max) * 100)}%`, background: i === d.series.length - 1 ? "#D7263D" : "#231A17", opacity: i === d.series.length - 1 ? 1 : 0.85 }}
                />
                <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 rounded-lg bg-espresso px-2 py-1 text-[11.5px] whitespace-nowrap text-white group-hover:block">
                  {fmtDate(`${s.date}T12:00:00Z`, "UTC", { day: "numeric", month: "short" })} · {money(s.sales)} · {s.n} orders
                </div>
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex justify-between text-[12px] text-muted">
            <span>{fmtDate(`${d.series[0].date}T12:00:00Z`, "UTC", { day: "numeric", month: "short" })}</span>
            <span>Hover a bar for the day</span>
            <span>Today</span>
          </div>
        </section>
        <section className="min-w-0 flex-[1_1_300px] rounded-2xl border border-line bg-white p-5">
          <h2 className="text-[16px] font-semibold">Top items {rangeLabel}</h2>
          {d.top.length === 0 && <p className="mt-3 text-[14px] text-muted">No orders yet.</p>}
          {d.top.map((x, i) => (
            <div key={x.name} className="flex items-center gap-3 border-b border-line-2 py-2.5 text-[14px] last:border-0">
              <span className="w-4 font-mono text-muted">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate">{x.name}</span>
              <span className="text-[12.5px] text-muted">{money(x.rev)}</span>
              <b className="w-7 text-end">{x.qty}</b>
            </div>
          ))}
        </section>
      </div>

      <div className="mt-3.5 flex flex-wrap gap-3.5">
        <section className="min-w-0 flex-[1_1_300px] rounded-2xl border border-line bg-white p-5">
          <div className="flex justify-between">
            <h2 className="text-[16px] font-semibold">Right now</h2>
            <Link href="/admin/orders" className="text-[14px] font-semibold text-paprika">
              Live orders
            </Link>
          </div>
          <div className="mt-3.5 grid grid-cols-4 gap-2.5 text-center">
            <Now n={d.live.new} label="New" bg="#E0F2FE" fg="#075985" />
            <Now n={d.live.preparing} label="Preparing" bg="#FEF3C7" fg="#92400E" />
            <Now n={d.live.ready} label="Ready" bg="#DCFCE7" fg="#166534" />
            <Now n={d.live.late} label="Late" bg="#FEE2E2" fg="#991B1B" />
          </div>
        </section>
        <section className="min-w-0 flex-[1_1_300px] rounded-2xl border border-line bg-white p-5">
          <h2 className="text-[16px] font-semibold">Table vs pickup</h2>
          <div className="mt-4 flex h-3.5 overflow-hidden rounded-full">
            <span style={{ width: `${d.cur.n ? ((d.cur.n - d.cur.pickup) / d.cur.n) * 100 : 50}%` }} className="bg-espresso" />
            <span className="flex-1 bg-paprika" />
          </div>
          <div className="mt-2.5 flex justify-between text-[13px]">
            <span>Table · {d.cur.n - d.cur.pickup}</span>
            <span>Pickup · {d.cur.pickup}</span>
          </div>
          <div className="mt-2.5 text-[13px] text-muted">Loyalty: {d.stamps} stamps given {rangeLabel}</div>
        </section>
        <section className="min-w-0 flex-[1_1_300px] rounded-2xl border border-line bg-white p-5">
          <h2 className="text-[16px] font-semibold">Busiest hours</h2>
          <div className="mt-3 flex h-[70px] items-end gap-[3px]" role="img" aria-label="Orders by hour of day">
            {d.hourly.map((n, h) => (
              <div key={h} title={`${h}:00 · ${n} orders`} className="flex-1 rounded-t-[2px] bg-[#C9C1BC]" style={{ height: `${Math.max(3, (n / maxHour) * 100)}%`, background: n === maxHour ? "#D7263D" : undefined }} />
            ))}
          </div>
          <div className="mt-1 flex justify-between text-[11.5px] text-muted">
            <span>00</span>
            <span>06</span>
            <span>12</span>
            <span>18</span>
            <span>23</span>
          </div>
        </section>
      </div>
    </div>
  );
}

function Kpi({ label, value, sub }: { label: string; value: string; sub: React.ReactNode }) {
  return (
    <div className="min-w-0 rounded-2xl border border-line bg-white px-5 py-4">
      <div className="text-[13px] font-medium text-muted">{label}</div>
      <div className="mt-1.5 truncate font-mono text-[26px] font-bold md:text-[30px]">{value}</div>
      <div className="mt-1 text-[12.5px]">{sub}</div>
    </div>
  );
}
function Now({ n, label, bg, fg }: { n: number; label: string; bg: string; fg: string }) {
  return (
    <div className="rounded-xl p-3" style={{ background: bg, color: fg }}>
      <div className="font-mono text-[24px] font-bold">{n}</div>
      <div className="text-[12px]">{label}</div>
    </div>
  );
}
