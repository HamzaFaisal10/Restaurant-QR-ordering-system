import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { GuestApp } from "@/components/guest/GuestApp";
import { getVenueBySlug } from "@/lib/data";
import { buildGuestPayload, resolveTable } from "@/lib/guest";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: PageProps<"/v/[slug]/t/[token]">): Promise<Metadata> {
  const { slug } = await props.params;
  const venue = await getVenueBySlug(slug);
  return { title: venue ? `${venue.name} · Order` : "Menu" };
}

export default async function TablePage(props: PageProps<"/v/[slug]/t/[token]">) {
  const { slug, token } = await props.params;
  const venue = await getVenueBySlug(slug);
  if (!venue) notFound();
  const row = await resolveTable(venue.id, token);
  if (!row) notFound();
  const payload = await buildGuestPayload(venue, {
    mode: "table",
    tableToken: token,
    tableLabel: row.table.label,
    areaName: row.area.name,
    areaOpen: row.area.isOpen,
    areaMessage: row.area.closedMessage,
  });
  return <GuestApp payload={payload} />;
}
