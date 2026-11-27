import Link from "next/link";
import { notFound } from "next/navigation";
import { getHours, getVenueBySlug, openState } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function VenueHome(props: PageProps<"/v/[slug]">) {
  const { slug } = await props.params;
  const v = await getVenueBySlug(slug);
  if (!v) notFound();
  const { hours, special } = await getHours(v.id);
  const os = openState(v, hours, special);
  return (
    <div className="mx-auto min-h-dvh max-w-[480px] bg-white">
      <div className="h-44" style={{ backgroundColor: v.coverColor }} />
      <div className="-mt-10 px-5">
        <div className="grid h-20 w-20 place-items-center rounded-2xl border-4 border-white bg-espresso font-serif text-[26px] text-white">{v.logoText}</div>
        <h1 className="mt-3 font-serif text-[34px] leading-tight">{v.name}</h1>
        <p className="mt-1 text-[14px] text-muted">
          {v.tagline} · {v.city} · {os.label}
        </p>
        <div className="mt-6 rounded-2xl bg-stone p-5">
          <div className="font-semibold">Sitting at a table?</div>
          <p className="mt-1 text-[14px] text-ink-2">Scan the QR code on your table to order and pay from your phone.</p>
        </div>
        {v.pickupEnabled && (
          <Link href={`/v/${v.slug}/pickup`} className="mt-3 flex h-14 items-center justify-center rounded-2xl bg-paprika font-semibold text-white">
            Order for pickup
          </Link>
        )}
        <Link href={`/v/${v.slug}/loyalty`} className="mt-3 flex h-12 items-center justify-center rounded-2xl border border-field font-semibold">
          My stamp card
        </Link>
        <p className="mt-8 text-center text-[12.5px] text-muted">{v.address}</p>
      </div>
    </div>
  );
}
