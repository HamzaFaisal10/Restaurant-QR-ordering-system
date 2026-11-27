import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { GuestApp } from "@/components/guest/GuestApp";
import { getVenueBySlug } from "@/lib/data";
import { buildGuestPayload } from "@/lib/guest";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: PageProps<"/v/[slug]/pickup">): Promise<Metadata> {
  const { slug } = await props.params;
  const venue = await getVenueBySlug(slug);
  return { title: venue ? `${venue.name} · Pickup` : "Pickup" };
}

export default async function PickupPage(props: PageProps<"/v/[slug]/pickup">) {
  const { slug } = await props.params;
  const venue = await getVenueBySlug(slug);
  if (!venue || !venue.pickupEnabled) notFound();
  const payload = await buildGuestPayload(venue, { mode: "pickup" });
  return <GuestApp payload={payload} />;
}
