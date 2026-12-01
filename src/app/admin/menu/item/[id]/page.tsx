import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { getMenu } from "@/lib/data";
import { ItemEditor } from "@/components/admin/ItemEditor";
import type { ItemInput } from "@/app/admin/actions";

export const metadata = { title: "Edit item" };

export default async function ItemPage(props: PageProps<"/admin/menu/item/[id]">) {
  const { venue } = await requireAdmin();
  const { id } = await props.params;
  const sp = await props.searchParams;
  const menu = await getMenu(venue.id);
  let initial: ItemInput;
  if (id === "new") {
    const cat = typeof sp.cat === "string" && menu.categories.some((c) => c.id === sp.cat) ? sp.cat : menu.categories[0]?.id;
    if (!cat) notFound();
    initial = { categoryId: cat, name: "", nameUr: null, description: "", descriptionUr: null, price: 0, photo: null, photoColor: "#B7834E", tags: [], allergens: [], stationId: menu.stations[0]?.id ?? null, isAvailable: true, groups: [] };
  } else {
    const it = menu.items.find((i) => i.id === id);
    if (!it) notFound();
    initial = {
      id: it.id,
      categoryId: it.categoryId,
      name: it.name,
      nameUr: it.nameUr,
      description: it.description,
      descriptionUr: it.descriptionUr,
      price: it.price,
      photo: it.photo,
      photoColor: it.photoColor,
      tags: it.tags,
      allergens: it.allergens,
      stationId: it.stationId,
      isAvailable: it.isAvailable,
      groups: menu.groups
        .filter((g) => g.itemId === it.id)
        .map((g) => ({
          id: g.id,
          name: g.name,
          nameUr: g.nameUr,
          required: g.required,
          min: g.minSelect,
          max: g.maxSelect,
          options: menu.modifiers.filter((m) => m.groupId === g.id).map((m) => ({ id: m.id, name: m.name, nameUr: m.nameUr, priceDelta: m.priceDelta, isDefault: m.isDefault, isAvailable: m.isAvailable })),
        })),
    };
  }
  return (
    <ItemEditor
      initial={initial}
      categories={menu.categories.map((c) => ({ id: c.id, name: c.name }))}
      stations={menu.stations.map((s) => ({ id: s.id, name: s.name }))}
      currency={venue.currency}
      venueSlug={venue.slug}
    />
  );
}
