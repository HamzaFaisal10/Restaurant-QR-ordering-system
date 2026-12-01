"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/login/actions";
import { Icon } from "../ui";

const NAV = [
  { href: "/admin", label: "Dashboard", icon: "grid" },
  { href: "/admin/orders", label: "Live orders", icon: "receipt", badge: true },
  { href: "/admin/menu", label: "Menu", icon: "bowl" },
  { href: "/admin/specials", label: "Specials", icon: "star" },
  { href: "/admin/tables", label: "Tables & QR codes", icon: "copy" },
  { href: "/admin/stations", label: "Stations & routing", icon: "flame" },
  { href: "/admin/hours", label: "Hours & ordering", icon: "clock" },
  { href: "/admin/staff", label: "Staff & PINs", icon: "lock" },
  { href: "/admin/settings", label: "Venue settings", icon: "shield" },
  { href: "/admin/billing", label: "Billing & plan", icon: "card" },
];

export function Sidebar({ venue, user, openOrders }: { venue: { name: string; city: string; currency: string; logoText: string; coverColor: string; slug: string }; user: string; openOrders: number }) {
  const path = usePathname();
  const active = (href: string) => (href === "/admin" ? path === "/admin" : path.startsWith(href));
  return (
    <>
      {/* Desktop */}
      <nav aria-label="Admin" className="sticky top-0 hidden h-dvh w-[248px] flex-none flex-col gap-1 bg-espresso px-3.5 py-5 text-white lg:flex">
        <Link href="/" className="flex items-center gap-2.5 px-2 pb-4">
          <span className="grid h-9 w-9 place-items-center rounded-[10px] bg-paprika font-serif text-[18px]">T</span>
          <span className="text-[17px] font-bold">TableTap</span>
        </Link>
        <div className="mb-3.5 flex items-center gap-2.5 rounded-xl border border-espresso-3 bg-espresso-2 p-2.5">
          <span className="grid h-8 w-8 place-items-center rounded-lg text-[11px] font-bold" style={{ background: venue.coverColor }}>
            {venue.logoText}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[14px] font-semibold">{venue.name}</span>
            <span className="block text-[12px] text-[#C9C1BC]">
              {venue.city} · {venue.currency}
            </span>
          </span>
        </div>
        {NAV.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            className={`flex items-center gap-2.5 rounded-[10px] px-3 py-2.5 text-[14.5px] ${active(n.href) ? "bg-[#3A2B29] font-semibold text-white" : "font-medium text-[#D9D2CD] hover:bg-espresso-2"}`}
          >
            <Icon name={n.icon} className="h-[18px] w-[18px]" stroke={active(n.href) ? "#FCA5A5" : "#A39A95"} />
            {n.label}
            {n.badge && openOrders > 0 && <span className="ms-auto rounded-full bg-paprika px-2 text-[12px] font-bold">{openOrders}</span>}
          </Link>
        ))}
        <div className="mt-auto space-y-1 border-t border-espresso-3 pt-3">
          <a href={`/v/${venue.slug}`} target="_blank" className="flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13.5px] text-[#D9D2CD] hover:bg-espresso-2">
            <Icon name="eye" className="h-4 w-4" stroke="#A39A95" />
            Guest page
          </a>
          <a href="/station" target="_blank" className="flex items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13.5px] text-[#D9D2CD] hover:bg-espresso-2">
            <Icon name="flame" className="h-4 w-4" stroke="#A39A95" />
            Kitchen screen
          </a>
          <form action={logout} className="flex items-center gap-2.5 px-2 pt-2">
            <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-[#5A4A44] text-[13px] font-bold">
              {user
                .split(" ")
                .map((x) => x[0])
                .join("")
                .slice(0, 2)}
            </span>
            <span className="flex-1">
              <span className="block text-[14px] font-semibold">{user}</span>
              <span className="block text-[12px] text-[#C9C1BC]">Owner</span>
            </span>
            <button aria-label="Log out" title="Log out" className="grid h-9 w-9 place-items-center rounded-lg hover:bg-espresso-2">
              <Icon name="logout" className="h-4 w-4" stroke="#C9C1BC" />
            </button>
          </form>
        </div>
      </nav>
      {/* Mobile */}
      <nav aria-label="Admin" className="sticky top-0 z-30 w-full bg-espresso text-white lg:hidden">
        <div className="flex items-center gap-2.5 px-4 py-3">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-paprika font-serif">T</span>
          <span className="truncate font-semibold">{venue.name}</span>
          <form action={logout} className="ms-auto">
            <button className="text-[13px] text-[#C9C1BC]">Log out</button>
          </form>
        </div>
        <div className="no-scrollbar flex gap-1 overflow-x-auto px-3 pb-2.5">
          {NAV.map((n) => (
            <Link key={n.href} href={n.href} className={`shrink-0 rounded-full px-3 py-1.5 text-[13px] ${active(n.href) ? "bg-white font-semibold text-espresso" : "text-[#D9D2CD]"}`}>
              {n.label}
            </Link>
          ))}
        </div>
      </nav>
    </>
  );
}
