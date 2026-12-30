import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { hashPassword } from "better-auth/crypto";
import handler from "../api/panel.js";
import publicCatalog from "../api/catalog.js";

test("API administrativa exige sessão, origem e papel e invalida o logout", async (t) => {
  // Nenhuma conexão externa. Até as consultas do Better Auth usam o PostgreSQL em memória.
  const origin = "https://baxter.example.test";
  process.env.PANEL_DATABASE_URL = "postgresql://localhost:1/test";
  process.env.APP_ORIGIN = origin;
  process.env.BETTER_AUTH_SECRET = randomBytes(48).toString("hex");
  const { db } = await import("../server/db.mjs");
  const local = new PGlite();
  t.after(async () => {
    await db.end();
    await local.close();
  });
  const query = async (q, params) => {
    const result = await local.query(q.text ?? q, q.values ?? params ?? []);
    return { ...result, rowCount: result.affectedRows || result.rows.length };
  };
  db.query = query;
  db.connect = async () => ({ query, release() {} });
  for (const f of ["schema", "seed"])
    await local.exec(readFileSync("database/" + f + ".sql", "utf8"));
  const password = randomBytes(24).toString("hex");
  const digest = await hashPassword(password);
  const email = "admin@example.test";
  for (const role of ["admin", "none"]) {
    await query('INSERT INTO "user"(id,name,email) VALUES($1,$1,$2)', [role, role + "@example.test"]);
    await query('INSERT INTO account(id,"userId","accountId","providerId",password) VALUES($1,$1,$1,\'credential\',$2)', [role, digest]);
    await query('INSERT INTO profiles(id,role) VALUES($1,$1)', [role]);
  }
  async function publicRequest(url = "/api/catalog", method = "GET") {
    const res = {
      setHeader() {},
      status(code) { this.code = code; return this; },
      json(data) { this.data = data; },
      send(data) { this.data = data; },
      end() {},
    };
    await publicCatalog({ url, method }, res);
    return res;
  }
  const initial = await publicRequest();
  assert.equal(initial.code, 200);
  assert.equal(initial.data.length, 18);
  assert.deepEqual(Object.keys(initial.data[0]).sort(), [
    "care", "category", "description", "duration", "featured", "id", "image",
    "maintenance", "name", "price", "subtitle",
  ]);
  assert.equal((await publicRequest("/api/catalog", "POST")).code, 405);
  let cookie = "";
  async function call(action, body, source = origin) {
    const headers = { origin: source, cookie, "content-type": "application/json" };
    const req = { url: "/api/panel?route=" + action, headers, body, method: body ? "POST" : "GET" };
    const out = new Map();
    const res = {
      getHeader: key => out.get(key),
      setHeader: (key, value) => out.set(key, value),
      status(code) { this.code = code; return this; },
      json(data) { this.data = data; },
    };
    await handler(req, res);
    assert.equal(out.get("Cache-Control"), "no-store");
    return { code: res.code, data: res.data, cookies: out.get("Set-Cookie") ?? [] };
  }
  assert.equal((await call("state")).code, 401);
  assert.equal((await call("profile", {})).code, 401);
  assert.equal((await call("login", { email, password }, "https://outro.example.test")).code, 403);
  assert.equal((await call("login", { email: "none@example.test", password })).code, 403);
  const token = randomBytes(32).toString("hex");
  await query(`INSERT INTO verification(id, identifier, value, "expiresAt")
    VALUES ('first', $1, 'admin', now() + interval '1 hour')`, ["reset-password:" + token]);
  const next = randomBytes(24).toString("hex");
  assert.equal((await call("reset", { token, password: next })).code, 200);
  assert.equal((await call("reset", { token, password })).code, 400);
  const login = await call("login", { email, password: next });
  assert.equal(login.code, 200);
  assert.equal(login.data.catalog.length, 18);
  assert.ok(login.cookies.some(value => /HttpOnly/i.test(value) && /Secure/i.test(value)));
  cookie = login.cookies.map(value => value.split(";")[0]).join("; ");
  assert.equal((await call("state")).code, 200);
  assert.equal((await call("toggle", { id: "estilo-1" })).code, 200);
  assert.ok(!(await publicRequest()).data.some(row => row.id === "estilo-1"));
  const photoId = (await query("INSERT INTO photos(bytes) VALUES (decode('ffd8ffd9','hex')) RETURNING id")).rows[0].id;
  const publicPhoto = "/api/catalog?photo=" + photoId;
  assert.equal((await publicRequest(publicPhoto)).code, 404);
  const original = login.data.catalog.find(row => row.id === "estilo-2");
  const edit = await call("save", {
    ...original, name: "Modelo atualizado", price: 410,
    image: "/api/panel?route=photo/" + photoId,
  });
  assert.equal(edit.code, 200);
  const changed = (await publicRequest()).data.find(row => row.id === original.id);
  assert.equal(changed.name, "Modelo atualizado");
  assert.equal(changed.price, 410);
  assert.equal(changed.image, publicPhoto);
  assert.equal((await publicRequest(publicPhoto)).code, 200);
  await call("toggle", { id: original.id });
  assert.equal((await publicRequest(publicPhoto)).code, 404);
  const copy = await call("copy", { id: "estilo-1" });
  assert.equal(copy.code, 200);
  assert.equal(copy.data.catalog.length, 19);
  const saved = await call("save", { ...login.data.catalog[0], id: undefined, minutes: 75 });
  assert.equal(saved.code, 200);
  assert.equal(saved.data.catalog.length, 20);
  const created = saved.data.catalog.find(row => !copy.data.catalog.some(other => other.id === row.id));
  assert.ok(created);
  assert.equal((await call("archive", { id: created.id })).code, 200);
  assert.ok(!(await publicRequest()).data.some(row => row.id === created.id));
  await query("UPDATE profiles SET role='none' WHERE id='admin'");
  assert.equal((await call("state")).code, 403);
  await query("UPDATE profiles SET role='admin' WHERE id='admin'");
  assert.equal((await call("logout", {})).code, 200);
  assert.equal((await call("state")).code, 401);
});
