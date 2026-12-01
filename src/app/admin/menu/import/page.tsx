import { requireAdmin } from "@/lib/admin";
import { getMenu } from "@/lib/data";
import { CsvImport } from "@/components/admin/CsvImport";

export const metadata = { title: "Import menu" };

export default async function ImportPage() {
  const { venue } = await requireAdmin();
  const menu = await getMenu(venue.id);
  return <CsvImport currency={venue.currency} existing={menu.items.map((i) => i.name)} categories={menu.categories.map((c) => c.name)} />;
}
