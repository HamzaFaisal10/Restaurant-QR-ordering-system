import { requireAdmin } from "@/lib/admin";
import { getMenu, specialActive } from "@/lib/data";
import { zonedParts } from "@/lib/util";
import { Specials } from "@/components/admin/Specials";

export const metadata = { title: "Specials" };

export default async function SpecialsPage() {
  const { venue } = await requireAdmin();
  const menu = await getMenu(venue.id);
  const byId = new Map(menu.items.map((i) => [i.id, i]));
  return (
    <div className="mx-auto max-w-[1240px]">
      <Specials
        currency={venue.currency}
        todayIdx={zonedParts(new Date(), venue.timezone).weekday}
        items={menu.items.map((i) => ({ id: i.id, name: i.name, price: i.price }))}
        specials={menu.specials.map((s) => {
          const it = byId.get(s.itemId);
          return {
            id: s.id,
            itemId: s.itemId,
            title: s.title,
            description: s.description,
            specialPrice: s.specialPrice,
            days: s.days,
            startTime: s.startTime,
            endTime: s.endTime,
            popup: s.popup,
            dailyLimit: s.dailyLimit,
            isActive: s.isActive,
            live: specialActive(s, venue),
            itemName: it?.name ?? "",
            itemPrice: it?.price ?? 0,
            color: it?.photoColor ?? "#9C5B34",
            photo: it?.photo ?? null,
          };
        })}
      />
    </div>
  );
}
