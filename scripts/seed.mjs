import { services } from "../src/data.ts";
// Gera uma proposta para revisão na saída padrão, sem sobrescrever o seed v1.
const sql = (x) =>
  x === null ? "NULL" : "'" + String(x).replaceAll("'", "''") + "'";
const rows = services.map((s, i) => [
  s.id,
  s.name,
  s.category,
  s.price,
  s.duration,
  null, // O tempo de atendimento precisa de validação comercial.
  s.maintenance,
  s.image,
  s.description,
  s.care,
  true,
  i < 4,
  s.id,
]);
process.stdout.write(
  `BEGIN;
INSERT INTO settings(id) VALUES(true) ON CONFLICT DO NOTHING;
INSERT INTO categories(name) VALUES ${[...new Set(services.map((s) => s.category))].map((c) => "(" + sql(c) + ")").join(",")} ON CONFLICT DO NOTHING;
INSERT INTO services(id,name,category,price,duration,minutes,maintenance,image,description,care,active,featured,reference) VALUES
${rows.map((r) => "(" + r.map(sql).join(",") + ")").join(",\n")}
ON CONFLICT(id) DO NOTHING;
COMMIT;
`,
);
