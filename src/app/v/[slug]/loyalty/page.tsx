import { notFound } from "next/navigation";
import { LoyaltyCard } from "@/components/guest/Loyalty";
import { getVenueBySlug } from "@/lib/data";

export const dynamic = "force-dynamic";
export const metadata = { title: "Stamp card" };

export default async function LoyaltyPage(props: PageProps<"/v/[slug]/loyalty">) {
  const { slug } = await props.params;
  const v = await getVenueBySlug(slug);
  if (!v) notFound();
  return <LoyaltyCard venue={{ slug: v.slug, name: v.name, currency: v.currency, timezone: v.timezone, region: v.region }} />;
}
