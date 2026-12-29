import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { services } from "../src/data.ts";
test("PostgreSQL • migração, seed repetível, catálogo e integridade da agenda", async () => {
  const db = new PGlite();
  const file = (p) => readFileSync("database/" + p + ".sql", "utf8").replaceAll("\r\n", "\n");
  assert.equal(file("schema").replaceAll("\r\n", "\n"), file("migrations/001_initial").replaceAll("\r\n", "\n"));
  await db.exec(file("schema") + file("seed") + file("seed"));
  const rows = (await db.query("select *,price::float as price from services"))
    .rows;
  assert.equal(rows.length, 18);
  // O seed v1 é histórico. Os IDs e as referências devem continuar compatíveis
  // mesmo quando nomes, fotos, categorias e preços do site mudarem.
  assert.deepEqual(rows.map(r => r.id).sort(), services.map(s => s.id).sort());
  for (const row of rows) {
    assert.equal(row.reference, row.id);
    assert.ok(row.name && row.category && row.image && row.price > 0);
    assert.ok(row.minutes === null || row.minutes > 0);
  }
  assert.equal(rows.filter((r) => !r.minutes).length, 6);
  const client = (
    await db.query("insert into clients(name) values ('Teste') returning id")
  ).rows[0].id;
  const book = (hour, id = 1) =>
    db.query(
      "insert into bookings(client,service,starts) values ($1,$2,$3) returning *",
      [client, "estilo-" + id, "2099-05-11 " + hour + ":00-03"],
    );
  await assert.rejects(book(9), /unavailable/);
  await db.exec(
    "insert into hours(day,opens,closes) select generate_series(0,6),'09:00','18:00'",
  );
  await assert.rejects(book(9, 3));
  await assert.rejects(book(16), /unavailable/);
  assert.equal((await book(9)).rows[0].status, "Pendente");
  await assert.rejects(book(11), (e) => e.code === "23P01");
  await book(12);
  await db.exec("update bookings set status='Cancelado'");
  await book(9);
  await db.exec("update services set active=false");
  await assert.rejects(book(12));
  assert.equal((await db.query("select * from bookings")).rows.length, 3);
  await db.close();
});

test("Proposta do catálogo atual mantém os campos públicos sem inventar horários", async () => {
  const db = new PGlite();
  try {
    const seed = execFileSync(process.execPath, ["--experimental-strip-types", "scripts/seed.mjs"], { encoding: "utf8" });
    await db.exec(readFileSync("database/schema.sql", "utf8") + seed);
    const { rows } = await db.query("select *, price::float as price from services");
    assert.equal(rows.length, services.length);
    for (const service of services) {
      const row = rows.find(r => r.id === service.id);
      for (const field of ["name", "category", "price", "duration", "maintenance", "image", "description", "care"])
        assert.equal(row[field], service[field], service.id + " / " + field);
      assert.equal(row.minutes, null);
      assert.equal(row.reference, service.id);
    }
  } finally {
    await db.close();
  }
});
