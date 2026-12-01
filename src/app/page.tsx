import Link from "next/link";
import { asc, eq } from "drizzle-orm";
import QRCode from "qrcode";
import * as t from "@/db/schema";
import { baseUrl } from "@/lib/baseurl";
import { db } from "@/lib/data";
import { PendingButton } from "@/components/PendingButton";
import { quickLogin } from "./login/actions";

export const dynamic = "force-dynamic";

async function tryLinks() {
  const d = await db();
  const venues = await d.select().from(t.venues).orderBy(asc(t.venues.createdAt));
  const out: { slug: string; name: string; city: string; currency: string; tableUrl: string; tableLabel: string }[] = [];
  for (const v of venues.filter((x) => ["saffron-ember", "chai-khana-social"].includes(x.slug))) {
    const tables = await d.select().from(t.tables).where(eq(t.tables.venueId, v.id)).orderBy(asc(t.tables.sort));
    const tb = tables.find((x) => x.label === (v.slug === "saffron-ember" ? "T12" : "7")) ?? tables[0];
    if (tb) out.push({ slug: v.slug, name: v.name, city: v.city, currency: v.currency, tableUrl: `/v/${v.slug}/t/${tb.qrToken}`, tableLabel: tb.label });
  }
  return out;
}

const FEATURES = [
  { icon: "clock", t: "Busy notices", d: "Running behind? Show the wait time. Guests accept it before they order, so nobody is surprised." },
  { icon: "star", t: "Daily specials", d: "Schedule specials by day and time. They pop up when the menu opens and switch off on their own." },
  { icon: "grid", t: "Close a whole area", d: "Rain on the patio? Close every patio table in one tap and show guests a message." },
  { icon: "print", t: "Right station, every time", d: "Food to the grill, drinks to the bar, desserts to pastry. Each station gets its own screen and ticket." },
  { icon: "bag", t: "Pickup orders", d: "The same menu works for pickup, with 15-minute slots so the kitchen never gets more than it can handle." },
  { icon: "cash", t: "Card or counter", d: "Take card payments online, or let guests pay at the counter. PKR, Urdu menus and cash work out of the box." },
];

const PATHS: Record<string, React.ReactNode> = {
  clock: (
    <>
      <circle cx="12" cy="13" r="8" />
      <path d="M12 9v4l3 2" />
    </>
  ),
  star: <path d="M12 3l2.6 5.6 6 .7-4.4 4.1 1.2 6L12 16.5 6.6 19.4l1.2-6L3.4 9.3l6-.7z" />,
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="7" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
    </>
  ),
  print: <path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M6 14h12v7H6z" />,
  bag: (
    <>
      <path d="M3 9h18l-1.5 10h-15z" />
      <path d="M8 9V6a4 4 0 0 1 8 0v3" />
    </>
  ),
  cash: (
    <>
      <rect x="2" y="6" width="20" height="12" rx="2" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
};

export default async function Landing() {
  const links = await tryLinks();
  const origin = await baseUrl();
  const london = links.find((l) => l.slug === "saffron-ember");
  const karachi = links.find((l) => l.slug === "chai-khana-social");
  const qr = london ? await QRCode.toString(`${origin}${london.tableUrl}`, { type: "svg", margin: 0, color: { dark: "#231A17", light: "#FFFFFF" } }) : "";

  return (
    <div className="bg-white text-espresso">
      <header className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-5 px-6 py-5 md:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="grid h-[38px] w-[38px] place-items-center rounded-[11px] bg-paprika font-serif text-[19px] text-white">T</span>
          <b className="text-[19px]">TableTap</b>
        </Link>
        <nav aria-label="Main" className="ms-auto flex flex-wrap items-center gap-5 text-[15px]">
          <a href="#try" className="hidden sm:inline">
            Try it
          </a>
          <a href="#how" className="hidden sm:inline">
            How it works
          </a>
          <a href="#features" className="hidden sm:inline">
            Features
          </a>
          <a href="#pricing" className="hidden sm:inline">
            Pricing
          </a>
          <Link href="/login" className="font-semibold">
            Log in
          </Link>
          <Link href="/signup" className="rounded-xl bg-espresso px-4 py-2.5 font-semibold text-white">
            Set up your venue
          </Link>
        </nav>
      </header>

      <section className="mx-auto flex max-w-[1200px] flex-wrap items-center gap-12 px-6 pt-8 pb-16 md:px-8 md:pt-10 md:pb-20">
        <div className="min-w-0 flex-[1_1_440px]">
          <div className="inline-flex rounded-full bg-stone px-3 py-1.5 text-[13px] font-semibold text-ink-2">QR table ordering · pickup · kitchen display</div>
          <h1 className="mt-5 font-serif text-[clamp(44px,6vw,72px)] leading-[1.02]">
            Guests scan.
            <br />
            The kitchen sees it <span className="text-paprika">in seconds.</span>
          </h1>
          <p className="mt-5 max-w-[520px] text-[18px] leading-relaxed text-ink-2">
            TableTap turns your menu into an ordering app that opens from a QR on the table. No app to install, no extra staff on the floor, and every order lands on the right station.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            <a href="#try" className="rounded-[14px] bg-paprika px-6 py-4 text-[16px] font-semibold text-white">
              Try it now
            </a>
            <Link href="/signup" className="rounded-[14px] bg-stone px-6 py-4 text-[16px] font-semibold">
              Set up your venue
            </Link>
          </div>
          <div className="mt-4 text-[13.5px] text-muted">Works on any phone browser · card or pay at the counter · English and Urdu menus</div>
        </div>
        <div className="relative h-[520px] min-w-0 flex-[1_1_440px]" aria-hidden="true">
          <div className="absolute top-10 right-0 h-[400px] w-[78%] rounded-[22px] bg-espresso p-4">
            <div className="text-[14px] font-bold text-white">Grill &amp; kitchen</div>
            <div className="mt-3 flex gap-2.5">
              {[
                ["T12", "#0EA5E9", ["1 × Saffron chicken", "1 × Halloumi"]],
                ["T9", "#F59E0B", ["1 × Ember burger"]],
                ["B1", "#22C55E", ["3 × Lamb kofta"]],
              ].map(([lbl, c, ls]) => (
                <div key={lbl as string} className="flex-1 rounded-xl bg-white p-2.5 text-[13px]" style={{ borderTop: `6px solid ${c}` }}>
                  <b className="font-mono">{lbl as string}</b>
                  {(ls as string[]).map((l) => (
                    <div key={l} className="mt-1.5 font-semibold">
                      {l}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          </div>
          <div className="absolute top-0 left-0 h-[520px] w-[250px] overflow-hidden rounded-[34px] border-8 border-espresso bg-white shadow-[0_24px_60px_rgba(35,26,23,.25)]">
            <div className="h-24 bg-[#7A3B26]" />
            <div className="px-3.5 py-3">
              <div className="font-serif text-[22px]">Saffron &amp; Ember</div>
              <div className="text-[11px] text-muted">Table T12 · Patio</div>
              {[
                ["Charred halloumi", "£8.50"],
                ["Lamb kofta skewers", "£9.00"],
                ["Saffron chicken", "£16.50"],
              ].map(([n, p]) => (
                <div key={n} className="flex justify-between border-b border-line-2 py-3 text-[13px]">
                  <span>{n}</span>
                  <b>{p}</b>
                </div>
              ))}
            </div>
            <div className="absolute inset-x-2.5 bottom-3 flex h-11 items-center justify-between rounded-xl bg-paprika px-3 text-[13px] font-semibold text-white">
              View cart<span>£30.30</span>
            </div>
          </div>
        </div>
      </section>

      <section id="try" className="bg-espresso py-16 text-white md:py-20">
        <div className="mx-auto max-w-[1200px] px-6 md:px-8">
          <h2 className="font-serif text-[38px] md:text-[44px]">Try it yourself</h2>
          <p className="mt-2 max-w-[640px] text-[16px] text-[#E7E2DE]">
            Scan the code with your phone and place an order, then watch it arrive on the kitchen screen. Card checkout works with 4242 4242 4242 4242 and no money is taken.
          </p>
          <div className="mt-8 flex flex-wrap gap-5">
            <div className="flex min-w-[280px] flex-[1_1_320px] items-center gap-5 rounded-[22px] bg-white p-5 text-espresso">
              <div className="h-[150px] w-[150px] flex-none" role="img" aria-label="QR code that opens table T12 at Saffron & Ember" dangerouslySetInnerHTML={{ __html: qr.replace("<svg ", '<svg width="150" height="150" ') }} />
              <div>
                <div className="text-[12px] font-bold tracking-wider text-paprika">1 · SCAN WITH YOUR PHONE</div>
                <div className="mt-1 font-serif text-[24px] leading-tight">Table T12 at Saffron &amp; Ember</div>
                {london && (
                  <a href={london.tableUrl} target="_blank" className="mt-2 inline-block text-[14px] font-semibold text-paprika">
                    Or open it in this browser ↗
                  </a>
                )}
              </div>
            </div>
            <div className="flex min-w-[280px] flex-[1_1_320px] flex-col justify-between rounded-[22px] bg-espresso-2 p-5">
              <div>
                <div className="text-[12px] font-bold tracking-wider text-[#FCA5A5]">2 · WATCH THE KITCHEN</div>
                <div className="mt-1 font-serif text-[24px]">Kitchen display and floor map</div>
                <p className="mt-1.5 text-[14px] text-[#C9C1BC]">Your order appears within a few seconds with a sound alert. Bump it through the stations.</p>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <a href="/api/station/quick?venue=saffron-ember" target="_blank" className="rounded-xl bg-paprika px-4 py-3 text-[14px] font-semibold">
                  Open kitchen screen
                </a>
                <a href="/api/station/quick?venue=saffron-ember&to=floor" target="_blank" className="rounded-xl bg-[#3A2E2B] px-4 py-3 text-[14px] font-semibold">
                  Floor map
                </a>
              </div>
            </div>
            <div className="flex min-w-[280px] flex-[1_1_320px] flex-col justify-between rounded-[22px] bg-espresso-2 p-5">
              <div>
                <div className="text-[12px] font-bold tracking-wider text-[#FCA5A5]">3 · RUN THE VENUE</div>
                <div className="mt-1 font-serif text-[24px]">Owner dashboard</div>
                <p className="mt-1.5 text-[14px] text-[#C9C1BC]">Edit the menu, mark items sold out, schedule specials, print QR table cards, refund an order.</p>
              </div>
              <form action={quickLogin} className="mt-4 flex flex-wrap gap-2">
                <PendingButton name="venue" value="saffron-ember" className="rounded-xl bg-white px-4 py-3 text-[14px] font-semibold text-espresso">
                  Continue as owner
                </PendingButton>
                {karachi && (
                  <PendingButton name="venue" value="chai-khana-social" className="rounded-xl bg-[#3A2E2B] px-4 py-3 text-[14px] font-semibold">
                  Karachi cafe (PKR · Urdu)
                </PendingButton>
                )}
              </form>
            </div>
          </div>
          {karachi && (
            <p className="mt-5 text-[14px] text-[#C9C1BC]">
              Also try the Karachi cafe menu in Urdu:{" "}
              <a href={karachi.tableUrl} target="_blank" className="font-semibold text-white underline underline-offset-4">
                {karachi.name}, table {karachi.tableLabel}
              </a>{" "}
              · or{" "}
              <a href={`/v/${london?.slug ?? "saffron-ember"}/pickup`} target="_blank" className="font-semibold text-white underline underline-offset-4">
                order for pickup
              </a>
              .
            </p>
          )}
        </div>
      </section>

      <section id="how" className="bg-stone py-16 md:py-20">
        <div className="mx-auto max-w-[1200px] px-6 md:px-8">
          <h2 className="font-serif text-[38px] md:text-[42px]">How it works</h2>
          <div className="mt-7 flex flex-wrap gap-4">
            {[
              ["01", "Add your menu", "Type it in or import a CSV. Add photos, options like sides and extras, allergens and prices."],
              ["02", "Print the table cards", "Every table gets its own QR code. Download print-ready cards and place them on the tables."],
              ["03", "Open the kitchen screen", "Any tablet becomes a kitchen display. Orders arrive with a sound, and staff tap to move them along."],
            ].map(([n, h, p]) => (
              <div key={n} className="min-w-[260px] flex-1 rounded-[18px] border border-line bg-white p-6">
                <div className="font-mono text-[28px] font-bold text-paprika">{n}</div>
                <h3 className="mt-3 text-[18px] font-semibold">{h}</h3>
                <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-2">{p}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-[1200px] px-6 py-16 md:px-8 md:py-20">
        <h2 className="font-serif text-[38px] md:text-[42px]">Built for a busy service</h2>
        <div className="mt-7 flex flex-wrap gap-4">
          {FEATURES.map((f) => (
            <div key={f.t} className="min-w-[260px] flex-[1_1_300px] rounded-[18px] border border-line bg-white p-6">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-paprika-soft">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#D7263D" strokeWidth="2" aria-hidden="true">
                  {PATHS[f.icon]}
                </svg>
              </div>
              <h3 className="mt-3.5 text-[18px] font-semibold">{f.t}</h3>
              <p className="mt-1.5 text-[14.5px] leading-relaxed text-ink-2">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="pricing" className="bg-espresso py-16 text-white md:py-20">
        <div className="mx-auto max-w-[1200px] px-6 md:px-8">
          <h2 className="font-serif text-[38px] md:text-[42px]">Plans for every size</h2>
          <p className="mt-2 text-[16px] text-[#E7E2DE]">Monthly plans, no setup fee, cancel any time. Pricing is set per region.</p>
          <div className="mt-7 flex flex-wrap gap-4 text-espresso">
            {[
              ["Starter", "For a single cafe", ["1 venue, 1 station", "QR table ordering", "Card and pay at counter"]],
              ["Growth", "For busy restaurants", ["Up to 3 venues, 10 stations", "Pickup with time slots", "Loyalty, specials, busy notices"]],
              ["Group", "For chains and agencies", ["Unlimited venues", "Multi-location menus", "Printer and POS connections"]],
            ].map(([n, sub, ls], i) => (
              <div key={n as string} className={`min-w-[260px] flex-1 rounded-[20px] bg-white p-6 ${i === 1 ? "shadow-[0_0_0_4px_rgba(215,38,61,.45)]" : ""}`}>
                <b className="text-[20px]">{n as string}</b>
                <div className="mt-1 text-[14px] text-muted">{sub as string}</div>
                <div className="mt-4 space-y-2 text-[14.5px] text-ink-2">
                  {(ls as string[]).map((l) => (
                    <div key={l}>{l}</div>
                  ))}
                </div>
                <Link href="/signup" className={`mt-5 flex h-11 items-center justify-center rounded-xl text-[14px] font-semibold ${i === 1 ? "bg-paprika text-white" : "bg-stone"}`}>
                  Get started
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-6 py-16 text-center md:px-8 md:py-20">
        <h2 className="font-serif text-[40px] md:text-[46px]">Ready for your first scan?</h2>
        <p className="mt-2.5 text-[17px] text-ink-2">Set up your menu, print your QR codes and take orders tonight.</p>
        <Link href="/signup" className="mt-6 inline-block rounded-[14px] bg-paprika px-7 py-4 text-[16px] font-semibold text-white">
          Set up your venue
        </Link>
      </section>
      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-wrap gap-4 px-6 py-6 text-[14px] text-muted md:px-8">
          <span>© 2026 TableTap</span>
          <Link href="/station" className="ms-auto">
            Staff station
          </Link>
          <Link href="/login">Owner log in</Link>
        </div>
      </footer>
    </div>
  );
}
