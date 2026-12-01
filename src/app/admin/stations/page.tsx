import { requireAdmin } from "@/lib/admin";
import { getMenu } from "@/lib/data";
import { Stations } from "@/components/admin/Stations";

export const metadata = { title: "Stations & routing" };

export default async function StationsPage() {
  const { venue } = await requireAdmin();
  const menu = await getMenu(venue.id);
  const catName = new Map(menu.categories.map((c) => [c.id, c.name]));
  return (
    <div className="mx-auto max-w-[1240px]">
      <Stations
        categories={menu.categories.map((c) => c.name)}
        stations={menu.stations.map((s) => ({
          id: s.id,
          name: s.name,
          kind: s.kind,
          printerName: s.printerName,
          autoPrint: s.autoPrint,
          online: !!s.lastSeenAt && Date.now() - s.lastSeenAt.getTime() < 60000,
          items: menu.items.filter((i) => i.stationId === s.id).length,
        }))}
        items={menu.items.map((i) => ({ id: i.id, name: i.name, category: catName.get(i.categoryId) ?? "", stationId: i.stationId }))}
      />
    </div>
  );
}
