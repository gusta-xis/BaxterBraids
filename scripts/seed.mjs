import { services } from "../src/data.ts";
import { writeFileSync } from "node:fs";
const sql = (x) =>
  x === null ? "NULL" : "'" + String(x).replaceAll("'", "''") + "'";
const rows = services.map((s, i) => [
  s.id,
  s.name,
  s.category,
  s.price,
  s.duration,
  { "2–3h": 180, "4–6h": 360 }[s.duration] ?? null,
  s.maintenance,
  s.image,
  s.description,
  s.care,
  true,
  i < 4,
  s.id,
]);
writeFileSync(
  "database/seed.sql",
  `BEGIN;
INSERT INTO settings(id) VALUES(true) ON CONFLICT DO NOTHING;
INSERT INTO categories(name) VALUES ${[...new Set(services.map((s) => s.category))].map((c) => "(" + sql(c) + ")").join(",")} ON CONFLICT DO NOTHING;
INSERT INTO services(id,name,category,price,duration,minutes,maintenance,image,description,care,active,featured,reference) VALUES
${rows.map((r) => "(" + r.map(sql).join(",") + ")").join(",\n")}
ON CONFLICT(id) DO NOTHING;
COMMIT;
`,
);
