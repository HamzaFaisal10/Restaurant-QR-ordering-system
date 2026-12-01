import { and, asc, eq } from "drizzle-orm";
import { PDFDocument, StandardFonts, rgb, type PDFPage } from "pdf-lib";
import QRCode from "qrcode";
import * as t from "@/db/schema";
import { getAdminSession } from "@/lib/auth";
import { baseUrl } from "@/lib/baseurl";
import { db } from "@/lib/data";

const hex = (h: string) => {
  const n = parseInt(h.replace("#", ""), 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

/** Print-ready A6 table cards (one per page), each with the table's QR code. */
export async function GET(req: Request) {
  const s = await getAdminSession();
  if (!s) return new Response("Please log in", { status: 401 });
  const u = new URL(req.url);
  const areaId = u.searchParams.get("area");
  const tableId = u.searchParams.get("table");
  const d = await db();
  const [venue] = await d.select().from(t.venues).where(eq(t.venues.id, s.venueId));
  const rows = await d
    .select({ table: t.tables, area: t.areas })
    .from(t.tables)
    .innerJoin(t.areas, eq(t.areas.id, t.tables.areaId))
    .where(and(eq(t.tables.venueId, venue.id), areaId ? eq(t.tables.areaId, areaId) : undefined, tableId ? eq(t.tables.id, tableId) : undefined))
    .orderBy(asc(t.areas.sort), asc(t.tables.sort));
  const origin = await baseUrl();
  const pdf = await PDFDocument.create();
  pdf.setTitle(`${venue.name} table cards`);
  const serif = await pdf.embedFont(StandardFonts.TimesRomanBold);
  const sans = await pdf.embedFont(StandardFonts.Helvetica);
  const sansBold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const mono = await pdf.embedFont(StandardFonts.CourierBold);
  const W = 297.64; // A6 in points
  const H = 419.53;
  const ink = hex("#231A17");
  const red = hex("#D7263D");
  const center = (text: string, size: number, font: typeof sans, y: number, color = ink) => {
    const w = font.widthOfTextAtSize(text, size);
    page.drawText(text, { x: (W - w) / 2, y, size, font, color });
  };
  let page: PDFPage;
  for (const { table, area } of rows) {
    page = pdf.addPage([W, H]);
    const url = `${origin}/v/${venue.slug}/t/${table.qrToken}`;
    const png = await QRCode.toBuffer(url, { margin: 1, width: 600, color: { dark: "#231A17", light: "#FFFFFF" }, errorCorrectionLevel: "M" });
    const img = await pdf.embedPng(png);
    // logo tile
    page.drawRectangle({ x: W / 2 - 20, y: H - 64, width: 40, height: 40, color: ink });
    center(venue.logoText, 15, serif, H - 49, rgb(1, 1, 1));
    center(venue.name, 17, serif, H - 88);
    center("Scan to order", 30, serif, H - 128, red);
    center("Order and pay from your phone. No app needed.", 9.5, sans, H - 146);
    const q = 150;
    page.drawRectangle({ x: (W - q - 20) / 2, y: 100, width: q + 20, height: q + 20, borderColor: ink, borderWidth: 2.5, color: rgb(1, 1, 1) });
    page.drawImage(img, { x: (W - q) / 2, y: 110, width: q, height: q });
    const label = table.label;
    const lw = mono.widthOfTextAtSize(label, 34);
    const tw = sansBold.widthOfTextAtSize("TABLE", 9);
    const aw = sansBold.widthOfTextAtSize(area.name.toUpperCase(), 9);
    const total = tw + 10 + lw + 10 + aw;
    let x = (W - total) / 2;
    page.drawText("TABLE", { x, y: 58, size: 9, font: sansBold, color: hex("#4A403C") });
    x += tw + 10;
    page.drawText(label, { x, y: 50, size: 34, font: mono, color: ink });
    x += lw + 10;
    page.drawText(area.name.toUpperCase(), { x, y: 58, size: 9, font: sansBold, color: hex("#4A403C") });
    center(`${venue.wifi ? `Wi-Fi: ${venue.wifi} · ` : ""}${origin.replace(/^https?:\/\//, "")}/v/${venue.slug}`, 7.5, sans, 24, hex("#6B625E"));
  }
  const bytes = await pdf.save();
  return new Response(Buffer.from(bytes), {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `inline; filename="${venue.slug}-table-cards.pdf"`,
      "cache-control": "no-store",
    },
  });
}
