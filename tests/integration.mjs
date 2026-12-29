import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const origin =
  process.env.NODE_ENV === "test"
    ? "http://127.0.0.1:5186"
    : "http://127.0.0.1:5174";
function client() {
  let cookie = "";
  return async (path, body, status = 200) => {
    const photo = Buffer.isBuffer(body);
    const r = await fetch(origin + "/api/panel/" + path, {
      headers: {
        origin,
        cookie,
        "Content-Type": photo ? "image/png" : "application/json",
      },
      method: body ? "POST" : "GET",
      body: photo ? body : JSON.stringify(body),
    });
    assert.equal(r.status, status, path + " " + r.status);
    if (r.headers.has("set-cookie"))
      cookie = r.headers.get("set-cookie").split(";")[0];
    return r.json();
  };
}
const admin = client(),
  a = client(),
  b = client();
await a("state", undefined, 401);
await a("save", {}, 401);
await admin("login", {
  email: "luana@example.test",
  password: process.env.DEMO_PASSWORD,
});
await admin("photo", Buffer.from("invalid"), 400);
const image = (await admin("photo", readFileSync("public/assets/home-03.png")))
  .url;
let x = (
  await admin("save", {
    name: "Teste temporário",
    image,
    active: true,
    minutes: 60,
    price: 100,
    category: "Nagô",
  })
).catalog[0];
assert((await a("catalog")).some((s) => s.id === x.id));
const copy = (await admin("copy", x)).catalog[0];
assert(!copy.active && copy.id !== x.id);
await admin("archive", copy);
await admin("toggle", x);
assert(!(await a("catalog")).some((s) => s.id === x.id));
await admin("archive", x);
const text = "Teste de conversa";
await a("chat", { name: "Teste", text });
assert.deepEqual(await b("chat"), []);
const state = await admin("state");
const chat = state.chats.find((c) => c.name === "Teste");
await admin("send", { id: chat.id, text: "Resposta" });
assert.equal((await a("chat")).at(-1).text, "Resposta");
await admin("hide", chat);
const day = new Date(Date.now() + 20 * 86400000);
while (day.getUTCDay() !== 2) day.setUTCDate(day.getUTCDate() + 1);
const request = {
  name: "Teste",
  phone: "000000000",
  day: day.toISOString().slice(0, 10),
  time: "10:00",
  notes: "",
  service: "estilo-1",
};
await a("book", { ...request, service: "estilo-3" }, 400);
await a("book", { ...request, time: "07:00" }, 400);
await a("book", request);
await b("book", { ...request, time: "11:00" }, 400);
const booking = (await admin("state")).bookings.at(-1);
assert.equal(booking.status, "Pendente");
await admin("booking", { ...booking, status: "Confirmado" });
await admin("booking", { ...booking, status: "Cancelado" });
await admin("profile", state.profile);
await admin("logout", {});
await admin("state", undefined, 401);
console.log(
  "Sessão, acesso, fotos, catálogo, conversa privada, agenda, horários e perfil OK",
);
