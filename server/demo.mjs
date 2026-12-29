import express from "express";
import { createServer } from "vite";
import { rateLimit } from "express-rate-limit";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import sharp from "sharp";
import { randomBytes, randomUUID as id } from "node:crypto";
import { services } from "../src/data.ts";
if (process.env.NODE_ENV === "production" || process.env.DATABASE_URL)
  throw Error("Demonstração somente local");
const port = process.env.NODE_ENV === "test" ? 5186 : 5174;
const origin = "http://127.0.0.1:" + port;
const app = express(),
  sessions = new Map(),
  images = new Map();
const initial = randomBytes(9).toString("base64url");
let hash = await hashPassword(initial);
const profile = {
  name: "Luana Kelly",
  email: "luana@example.test",
  phone: "",
  photo: "",
  business: "Baxter Braids",
  instagram: "baxter_braids",
  whatsapp: "",
  address: "",
  days: [1, 2, 3, 4, 5, 6],
  open: "09:00",
  close: "19:00",
  pause: "",
  resume: "",
  blocked: "",
  alerts: ["Reservas", "Mensagens", "Alterações", "Cancelamentos"],
};
const date = (n) =>
  new Date(Date.now() - 10800000 + n * 86400000).toISOString().slice(0, 10);
// Tempos fictícios da demonstração. A durabilidade do penteado não define a agenda.
const demoMinutes = new Map([
  [180, [1, 4, 7, 10, 13, 16]],
  [360, [2, 5, 8, 11, 14, 17]],
].flatMap(([minutes, ids]) => ids.map(n => ["estilo-" + n, minutes])));
const catalog = services.map((service, index) => ({
  ...service,
  active: service.id !== "estilo-9",
  featured: index < 4,
  minutes: demoMinutes.get(service.id) ?? null,
}));
const names = ["Ana Souza", "Bruna Alves", "Camila Oliveira", "Larissa Lima"];
const workdays = Array.from({ length: 7 }, (_, i) => date(i + 1)).filter(
  (day) => profile.days.includes(new Date(day).getUTCDay()),
);
const bookable = catalog.filter(s => s.active && s.minutes);
const bookings = names.map((name, i) => ({
  name,
  id: id(),
  service: bookable[i].id,
  model: { ...bookable[i] },
  day: workdays[i],
  time: ["10:00", "12:00", "10:00", "13:00"][i],
  status: ["Confirmado", "Pendente", "Confirmado", "Cancelado"][i],
  phone: "",
  notes: "",
  internal: "",
}));
const chats = names.slice(0, 3).map((name, i) => ({
  name,
  id: id(),
  archived: false,
  messages: [
    {
      text: [
        "Olá! Tem horário para sábado?",
        "Qual o tempo de manutenção?",
        "Obrigada pelo atendimento!",
      ][i],
      at: Date.now() - i * 3600000,
      mine: false,
      seen: i === 2,
    },
  ],
}));
const state = {
  profile,
  catalog,
  bookings,
  chats,
  notifications: ["Nova solicitação de Bruna Alves"],
  audit: [],
  rating: null,
  views: 0,
};
const fail = (res, error, status = 400) => res.status(status).json({ error });
const notify = (type, text) => {
  if (profile.alerts.includes(type)) state.notifications.unshift(text);
};
app.use(
  "/api/panel",
  (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      req.headers.host !== "127.0.0.1:" + port ||
      (req.method !== "GET" && req.headers.origin !== origin)
    )
      return res.sendStatus(403);
    next();
  },
  express.json({ limit: "64kb" }),
);
app.post(
  "/api/panel/login",
  rateLimit({ windowMs: 60000, limit: 8 }),
  async (req, res) => {
    if (
      req.body.email !== profile.email ||
      !(await verifyPassword({ hash, password: req.body.password }))
    )
      return fail(res, "E-mail ou senha incorretos.");
    const key = id();
    sessions.set(key, Date.now() + 28800000);
    res
      .cookie("bbdemo", key, {
        httpOnly: true,
        sameSite: "strict",
        maxAge: 28800000,
        path: "/api/panel",
      })
      .json(state);
  },
);
const owners = new Map();
app.post("/api/panel/view", (req, res) => {
  if (catalog.some((s) => s.active && s.id === req.body.id)) state.views++;
  res.json({ ok: true });
});
app.all(
  "/api/panel/chat",
  rateLimit({ windowMs: 60000, limit: 30 }),
  (req, res) => {
    let key = req.headers.cookie?.match(/(?:^|; )bbclient=([^;]+)/)?.[1];
    let c = owners.get(key);
    if (req.method === "POST") {
      const { name, text } = req.body;
      if (typeof text !== "string" || !text.trim() || text.length > 2000)
        return fail(res, "Mensagem inválida.");
      if (!c) {
        if (typeof name !== "string" || !name.trim() || name.length > 80)
          return fail(res, "Informe o nome.");
        c = { name, id: id(), archived: false, messages: [] };
        chats.push(c);
        key = id();
        owners.set(key, c);
        res.cookie("bbclient", key, {
          httpOnly: true,
          sameSite: "strict",
          path: "/api/panel/chat",
        });
      }
      c.archived = false;
      c.messages.push({ text, at: Date.now(), seen: false, mine: false });
      notify("Mensagens", "Mensagem de " + c.name);
    }
    c?.messages.forEach((m) => {
      if (m.mine) m.seen = true;
    });
    res.json(c?.messages || []);
  },
);
app.get("/api/panel/catalog", (_, res) =>
  res.json(catalog.filter((s) => s.active)),
);
app.get("/api/panel/photo/:id", (req, res) =>
  images.has(req.params.id)
    ? res.type("jpeg").send(images.get(req.params.id))
    : res.sendStatus(404),
);
function reserve(b, admin) {
  const old = admin && bookings.find((x) => x.id === b.id);
  const model =
    old?.model || catalog.find((s) => s.id === b.service && s.active);
  const min = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  if (
    !admin &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(b.day) ||
      !/^\d{2}:\d{2}$/.test(b.time) ||
      typeof b.name !== "string" ||
      typeof b.phone !== "string" ||
      !b.phone.trim() ||
      typeof b.notes !== "string")
  )
    return "Dados inválidos.";
  if (!model || !b.name?.trim() || !b.day || !b.time)
    return "Confira o serviço e os dados da cliente.";
  const start = min(b.time),
    end = start + model.minutes;
  if (
    !old ||
    old.day !== b.day ||
    old.time !== b.time ||
    (old.status === "Cancelado" && b.status !== "Cancelado")
  ) {
    if (!model.minutes || !catalog.some((s) => s.active && s.id === model.id))
      return "Serviço indisponível ou sem duração revisada.";
    if (
      !(new Date(b.day + "T" + b.time + ":00-03:00").getTime() > Date.now()) ||
      !profile.days.includes(new Date(b.day).getUTCDay()) ||
      profile.blocked.includes(b.day) ||
      start < min(profile.open) ||
      end > min(profile.close) ||
      (profile.pause && start < min(profile.resume) && end > min(profile.pause))
    )
      return "Fora do horário disponível.";
    if (
      bookings.some(
        (x) =>
          x !== old &&
          x.day === b.day &&
          x.status !== "Cancelado" &&
          start < min(x.time) + x.model.minutes &&
          end > min(x.time),
      )
    )
      return "Esse horário conflita com outro agendamento.";
  }
  const row = {
    name: b.name,
    phone: b.phone,
    notes: b.notes,
    internal: admin ? b.internal : "",
    day: b.day,
    time: b.time,
    model: { ...model },
    service: model.id,
    status: admin ? b.status : "Pendente",
    id: old?.id || id(),
  };
  if (old) Object.assign(old, row);
  else bookings.push(row);
  notify(
    !old
      ? "Reservas"
      : row.status === "Cancelado"
        ? "Cancelamentos"
        : "Alterações",
    row.status + " • " + row.name,
  );
}
app.post(
  "/api/panel/book",
  rateLimit({ limit: 6, windowMs: 60000 }),
  (req, res) => {
    const error = reserve(req.body, false);
    error ? fail(res, error) : res.json({ ok: true });
  },
);
app.use("/api/panel", (req, res, next) => {
  const key = req.headers.cookie?.match(/(?:^|; )bbdemo=([^;]+)/)?.[1];
  if (!(sessions.get(key) > Date.now()))
    return fail(res, "Entre para continuar.", 401);
  res.locals.key = key;
  next();
});
app.get("/api/panel/state", (_, res) => res.json(state));
app.post(
  "/api/panel/photo",
  express.raw({ type: ["image/jpeg", "image/png"], limit: "5mb" }),
  async (req, res) => {
    try {
      const img = sharp(req.body, { limitInputPixels: 25000000 });
      if (!["png", "jpeg"].includes((await img.metadata()).format))
        throw Error();
      const key = id();
      images.set(
        key,
        await img
          .rotate()
          .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
          .jpeg()
          .toBuffer(),
      );
      res.json({ url: "/api/panel/photo/" + key });
    } catch {
      fail(res, "Foto inválida.");
    }
  },
);
app.post("/api/panel/:action", async (req, res) => {
  const b = req.body,
    action = req.params.action,
    s = catalog.find((x) => x.id === b.id),
    chat = chats.find((x) => x.id === b.id);
  switch (action) {
    case "logout":
      sessions.delete(res.locals.key);
      return res.json({});
    case "password":
      if (
        b.next.length < 12 ||
        !(await verifyPassword({ hash, password: b.current }))
      )
        return fail(res, "Confira a senha atual e use 12 caracteres ou mais.");
      hash = await hashPassword(b.next);
      sessions.clear();
      return res.json({});
    case "profile":
      if (
        b.open >= b.close ||
        !!b.pause !== !!b.resume ||
        (b.pause && b.pause >= b.resume)
      )
        return fail(res, "Revise os horários.");
      Object.assign(profile, b);
      break;
    case "save":
      if (
        !b.image ||
        !b.name.trim() ||
        b.price < 0 ||
        !(b.minutes > 0 && b.minutes < 1440)
      )
        return fail(res, "Confira foto, título, preço e duração.");
      if (s) Object.assign(s, b);
      else catalog.unshift({ ...b, id: id() });
      break;
    case "copy":
      catalog.unshift({
        ...s,
        id: id(),
        name: s.name + " (cópia)",
        active: false,
        featured: false,
      });
      break;
    case "toggle":
      s.active = !s.active;
      break;
    case "archive":
      catalog.splice(catalog.indexOf(s), 1);
      break;
    case "booking": {
      const error = reserve(b, true);
      if (error) return fail(res, error);
      break;
    }
    case "read":
      chat.messages.forEach((m) => {
        if (!m.mine) m.seen = true;
      });
      break;
    case "hide":
      chat.archived = !chat.archived;
      break;
    case "send":
      if (!b.text.trim()) return fail(res, "Escreva uma mensagem.");
      chat.messages.push({
        text: b.text,
        at: Date.now(),
        mine: true,
        seen: false,
      });
      break;
    case "clear":
      state.notifications = [];
      break;
    default:
      return res.sendStatus(404);
  }
  const labels = {
    profile: "Atualização de perfil",
    save: "Modelo salvo",
    copy: "Modelo duplicado",
    toggle: "Status do modelo alterado",
    archive: "Modelo arquivado",
    booking: "Agendamento atualizado",
    read: "Conversa aberta",
    hide: "Arquivo de conversas atualizado",
    send: "Mensagem enviada",
  };
  state.audit.unshift(
    new Date().toLocaleString("pt-BR") + " • " + labels[action],
  );
  res.json(state);
});
app.use("/api", (_, res) => res.sendStatus(404));
const vite = await createServer({
  logLevel: "error",
  server: {
    middlewareMode: true,
    hmr: false,
    ws: { host: "127.0.0.1", port: port === 5186 ? 24686 : 24678 },
  },
  ...(port === 5186 ? { cacheDir: "node_modules/.vite-tests" } : {}),
  mode: "demo",
});
app.use(vite.middlewares);
app.listen(port, "127.0.0.1", () =>
  console.log(origin + "/admin/login", profile.email, initial),
);
