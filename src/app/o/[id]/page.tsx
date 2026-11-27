import { notFound } from "next/navigation";
import { TrackingView } from "@/components/guest/Tracking";
import { getTracking } from "@/lib/tracking";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your order" };

export default async function OrderPage(props: PageProps<"/o/[id]">) {
  const { id } = await props.params;
  const sp = await props.searchParams;
  const k = typeof sp.k === "string" ? sp.k : "";
  const data = await getTracking(id, k);
  if (!data) notFound();
  return <TrackingView initial={data} k={k} />;
}
