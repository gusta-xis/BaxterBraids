import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { services } from "../src/data.ts";
test("PostgreSQL • migração, seed repetível, catálogo e integridade da agenda", async () => {
  const db = new PGlite();
  const file = (p) => readFileSync("database/" + p + ".sql", "utf8");
  assert.equal(file("schema"), file("migrations/001_initial"));
  await db.exec(file("schema") + file("seed") + file("seed"));
  const rows = (await db.query("select *,price::float as price from services"))
    .rows;
  assert.equal(rows.length, 18);
  for (const s of services)
    for (const [k, v] of Object.entries(s))
      assert.equal(rows.find((r) => r.id === s.id)[k], v);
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
