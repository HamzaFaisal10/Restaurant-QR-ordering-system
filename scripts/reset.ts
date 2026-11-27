import { resetDatabase } from "../src/db/seed";
const t0 = Date.now();
resetDatabase().then((s) => {
  console.log("reset done", s, `${Date.now() - t0}ms`);
  process.exit(0);
}).catch((e) => { console.error(e); process.exit(1); });
