import { getDb } from "../src/db/index";
import { sql } from "drizzle-orm";
(async () => {
  const db = await getDb();
  const r: any = await db.execute(sql`select v.slug, t.label, t.qr_token from tables t join venues v on v.id=t.venue_id where t.label in ('T12','7')`);
  console.log(JSON.stringify(r.rows ?? r));
  process.exit(0);
})();
