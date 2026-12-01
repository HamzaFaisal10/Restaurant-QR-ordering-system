import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { getMenu } from "@/lib/data";
import { MenuEditor } from "@/components/admin/MenuEditor";

export const metadata = { title: "Menu" };

export default async function MenuPage(props: PageProps<"/admin/menu">) {
  const { venue } = await requireAdmin();
  const sp = await props.searchParams;
  const menu = await getMenu(venue.id);
  const activeCat = typeof sp.cat === "string" && menu.categories.some((c) => c.id === sp.cat) ? sp.cat : menu.categories[0]?.id ?? "";
  const stName = new Map(menu.stations.map((s) => [s.id, s.name]));
  return (
    <div className="mx-auto max-w-[1240px]">
      <div className="flex flex-wrap items-center gap-3">
        <div>
          <h1 className="font-serif text-[30px] md:text-[34px]">Menu</h1>
          <div className="text-[14px] text-muted">
            {menu.categories.length} categories · {menu.items.length} items · changes go live instantly
          </div>
        </div>
        <div className="ms-auto flex flex-wrap gap-2">
          <Link href="/admin/menu/import" className="inline-flex h-11 items-center rounded-xl border border-field bg-white px-4 text-[14px] font-semibold">
            Import CSV
          </Link>
          <Link href={`/v/${venue.slug}/pickup`} target="_blank" className="inline-flex h-11 items-center rounded-xl border border-field bg-white px-4 text-[14px] font-semibold">
            Preview as guest
          </Link>
          <Link href={`/admin/menu/item/new?cat=${activeCat}`} className="inline-flex h-11 items-center rounded-xl bg-paprika px-4 text-[14px] font-semibold text-white">
            + Add item
          </Link>
        </div>
      </div>
      <MenuEditor
        key={menu.categories.map((c) => c.id).join(",")}
        currency={venue.currency}
        activeCat={activeCat}
        cats={menu.categories.map((c) => ({ id: c.id, name: c.name, nameUr: c.nameUr, isAvailable: c.isAvailable, schedule: c.schedule, count: menu.items.filter((i) => i.categoryId === c.id).length }))}
        items={menu.items.map((i) => ({
          id: i.id,
          categoryId: i.categoryId,
          name: i.name,
          price: i.price,
          photo: i.photo,
          photoColor: i.photoColor,
          tags: i.tags,
          isAvailable: i.isAvailable,
          groups: menu.groups.filter((g) => g.itemId === i.id).length,
          station: i.stationId ? stName.get(i.stationId) ?? null : null,
        }))}
      />
    </div>
  );
}
