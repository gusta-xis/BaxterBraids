import { randomUUID } from "node:crypto";
import { fromNodeHeaders } from "better-auth/node";
import sharp from "sharp";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^\d{2}:\d{2}$/;
const MAX_JSON_BYTES = 64 * 1024;
const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

const rateBuckets = new Map();

function checkRateLimit(key, limit, windowMs = 60_000) {
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    if (rateBuckets.size > 5000) rateBuckets.clear();
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count += 1;
  return true;
}

function clientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  return req.socket?.remoteAddress || "unknown";
}

function setSecurityHeaders(res, cacheControl = "no-store") {
  res.setHeader("Cache-Control", cacheControl);
  res.setHeader("X-Content-Type-Options", "nosniff");
}

function fail(res, error, status = 400) {
  setSecurityHeaders(res);
  return res.status(status).json({ error });
}

function appendCookie(res, cookie) {
  const existing = res.getHeader("Set-Cookie");
  if (!existing) {
    res.setHeader("Set-Cookie", [cookie]);
  } else if (Array.isArray(existing)) {
    res.setHeader("Set-Cookie", [...existing, cookie]);
  } else {
    res.setHeader("Set-Cookie", [String(existing), cookie]);
  }
}

function forwardAuthCookies(authResponse, res) {
  const cookies = authResponse.headers.getSetCookie?.() || [];
  for (const cookie of cookies) appendCookie(res, cookie);
}

async function readRawBody(req, maxBytes) {
  if (Buffer.isBuffer(req.body)) {
    if (req.body.length > maxBytes) throw new Error("PAYLOAD_TOO_LARGE");
    return req.body;
  }
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    total += buf.length;
    if (total > maxBytes) throw new Error("PAYLOAD_TOO_LARGE");
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}

async function readJsonBody(req) {
  if (req.body !== undefined && req.body !== null && !Buffer.isBuffer(req.body)) {
    if (typeof req.body === "object") return req.body;
    if (typeof req.body === "string") return JSON.parse(req.body);
  }
  const raw = await readRawBody(req, MAX_JSON_BYTES);
  if (!raw.length) return {};
  return JSON.parse(raw.toString("utf8"));
}

async function getServices() {
  return import("../server/db.mjs");
}

function verifyOrigin(req) {
  const secFetchSite = req.headers["sec-fetch-site"];
  if (secFetchSite === "cross-site") return false;
  const appOrigin = process.env.APP_ORIGIN?.trim().replace(/\/$/, "");
  if (!appOrigin) return false;
  return req.headers.origin === appOrigin;
}

function mapCatalogRow(row) {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    price: Number(row.price),
    duration: row.duration,
    minutes: row.minutes === null ? null : Number(row.minutes),
    maintenance: row.maintenance,
    image: row.image,
    description: row.description,
    care: row.care,
    subtitle: row.subtitle || "",
    active: Boolean(row.active),
    featured: Boolean(row.featured),
  };
}

async function buildState(db, adminId) {
  const [
    userRes,
    profileRes,
    settingsRes,
    hoursRes,
    blockedRes,
    servicesRes,
    bookingsRes,
    chatsRes,
    messagesRes,
    notifRes,
    auditRes,
    ratingRes,
  ] = await Promise.all([
    db.query('SELECT name, email FROM "user" WHERE id = $1', [adminId]),
    db.query("SELECT phone, preferences FROM profiles WHERE id = $1", [adminId]),
    db.query(
      "SELECT business, whatsapp, instagram, address FROM settings WHERE id = true",
    ),
    db.query("SELECT day, opens, closes FROM hours ORDER BY day, opens"),
    db.query("SELECT to_char(day, 'YYYY-MM-DD') AS day FROM blocked ORDER BY day"),
    db.query(
      'SELECT id, name, category, price::float AS price, duration, minutes, maintenance, image, description, care, subtitle, active, featured, views FROM services WHERE archived = false ORDER BY featured DESC, "createdAt" DESC',
    ),
    db.query(
      `SELECT b.id, c.name, COALESCE(c.phone, '') AS phone, b.service,
              to_char(b.starts AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD') AS day,
              to_char(b.starts AT TIME ZONE 'America/Sao_Paulo', 'HH24:MI') AS time,
              COALESCE(b.notes, '') AS notes, COALESCE(b.internal, '') AS internal,
              b.status, b.snapshot
       FROM bookings b
       JOIN clients c ON c.id = b.client
       ORDER BY b.starts ASC`,
    ),
    db.query(
      `SELECT cv.id, c.name, cv.archived
       FROM conversations cv
       JOIN clients c ON c.id = cv.client`,
    ),
    db.query(
      `SELECT conversation, author, body, seen,
              (EXTRACT(EPOCH FROM "createdAt") * 1000)::bigint AS at
       FROM messages
       ORDER BY "createdAt" ASC`,
    ),
    db.query(
      `SELECT n.kind,
              COALESCE(bc.name, mc.name, '') AS client_name
       FROM notifications n
       LEFT JOIN bookings b ON b.id = n.booking
       LEFT JOIN clients bc ON bc.id = b.client
       LEFT JOIN messages m ON m.id = n.message
       LEFT JOIN conversations cv ON cv.id = m.conversation
       LEFT JOIN clients mc ON mc.id = cv.client
       WHERE n.recipient = $1 AND n.seen = false
       ORDER BY n."createdAt" DESC
       LIMIT 30`,
      [adminId],
    ),
    db.query(
      `SELECT action, target,
              to_char("createdAt" AT TIME ZONE 'America/Sao_Paulo', 'DD/MM/YYYY, HH24:MI:SS') AS at
       FROM audit
       ORDER BY id DESC
       LIMIT 30`,
    ),
    db.query("SELECT AVG(rating)::float AS avg FROM reviews"),
  ]);

  const user = userRes.rows[0] || { name: "", email: "" };
  const prof = profileRes.rows[0] || { phone: "", preferences: {} };
  const prefs =
    prof.preferences && typeof prof.preferences === "object"
      ? prof.preferences
      : {};
  const settings = settingsRes.rows[0] || {
    business: "Baxter Braids",
    whatsapp: "",
    instagram: "baxter_braids",
    address: "",
  };

  const daysFromHours = [...new Set(hoursRes.rows.map((h) => Number(h.day)))];
  const firstHour = hoursRes.rows[0];
  const lastHour = hoursRes.rows[hoursRes.rows.length - 1];

  const profile = {
    name: user.name || "",
    email: user.email || "",
    phone: prof.phone || "",
    photo: typeof prefs.photo === "string" ? prefs.photo : "",
    business: settings.business || "Baxter Braids",
    instagram: settings.instagram || "",
    whatsapp: settings.whatsapp || "",
    address: settings.address || "",
    open:
      typeof prefs.open === "string"
        ? prefs.open
        : firstHour
          ? String(firstHour.opens).slice(0, 5)
          : "09:00",
    close:
      typeof prefs.close === "string"
        ? prefs.close
        : lastHour
          ? String(lastHour.closes).slice(0, 5)
          : "19:00",
    pause: typeof prefs.pause === "string" ? prefs.pause : "",
    resume: typeof prefs.resume === "string" ? prefs.resume : "",
    days: Array.isArray(prefs.days)
      ? prefs.days.map(Number)
      : daysFromHours.length
        ? daysFromHours
        : [1, 2, 3, 4, 5, 6],
    alerts: Array.isArray(prefs.alerts)
      ? prefs.alerts
      : ["Reservas", "Mensagens", "Alterações", "Cancelamentos"],
    blocked: blockedRes.rows.map((r) => r.day).join(","),
  };

  const catalog = servicesRes.rows.map(mapCatalogRow);
  const views = servicesRes.rows.reduce(
    (sum, row) => sum + Number(row.views || 0),
    0,
  );

  const bookings = bookingsRes.rows.map((b) => ({
    id: b.id,
    name: b.name,
    phone: b.phone,
    service: b.service,
    day: b.day,
    time: b.time,
    notes: b.notes,
    internal: b.internal,
    status: b.status,
    model: mapCatalogRow(b.snapshot),
  }));

  const msgByConv = new Map();
  for (const m of messagesRes.rows) {
    if (!msgByConv.has(m.conversation)) msgByConv.set(m.conversation, []);
    msgByConv.get(m.conversation).push({
      text: m.body,
      at: Number(m.at),
      mine: m.author !== null,
      seen: Boolean(m.seen),
    });
  }

  const chats = chatsRes.rows
    .map((c) => ({
      id: c.id,
      name: c.name,
      archived: Boolean(c.archived),
      messages: msgByConv.get(c.id) || [],
    }))
    .filter((c) => c.messages.length > 0);

  const notifications = notifRes.rows.map((n) =>
    n.client_name ? `${n.kind} • ${n.client_name}` : n.kind,
  );

  const audit = auditRes.rows.map(
    (a) => `${a.at} • ${a.action}${a.target ? " (" + a.target + ")" : ""}`,
  );

  const avg = ratingRes.rows[0]?.avg;

  return {
    profile,
    catalog,
    bookings,
    chats,
    notifications,
    audit,
    views,
    rating: avg === null || avg === undefined ? null : Number(avg.toFixed(1)),
  };
}

async function requireAdmin(req, db, auth) {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });
  if (!session?.user?.id) {
    return { status: 401, error: "Entre para continuar." };
  }
  const res = await db.query("SELECT role FROM profiles WHERE id = $1", [
    session.user.id,
  ]);
  if (res.rows[0]?.role !== "admin") {
    return { status: 403, error: "Acesso não autorizado." };
  }
  return { user: session.user };
}

function translateDbError(err) {
  const msg = String(err?.message || "");
  if (err?.code === "23P01") return "Esse horário conflita com outro agendamento.";
  if (msg.includes("past") || msg.includes("unavailable"))
    return "Fora do horário disponível.";
  if (err?.code === "P0002")
    return "Serviço indisponível ou sem duração revisada.";
  if (msg.includes("immutable"))
    return "Não é possível alterar o serviço ou cliente deste agendamento.";
  return null;
}

export default async function handler(req, res) {
  setSecurityHeaders(res);

  const url = new URL(req.url, "http://localhost");
  const subPath = url.searchParams.get("route") || req.query?.route;
  if (typeof subPath !== "string" || !subPath) return fail(res, "Rota não encontrada.", 404);
  const length = Number(req.headers["content-length"] || 0);
  if (length > (subPath === "photo" ? MAX_PHOTO_BYTES : MAX_JSON_BYTES))
    return fail(res, "Arquivo ou solicitação muito grande.", 413);
  if (req.method === "POST" && subPath !== "photo" &&
      !/^application\/json(?:;|$)/i.test(req.headers["content-type"] || ""))
    return fail(res, "Envie JSON.", 415);

  if (req.method !== "GET" && !verifyOrigin(req)) {
    return fail(res, "Origem não autorizada.", 403);
  }

  let db, auth;
  try {
    ({ db, auth } = await getServices());
  } catch {
    return fail(res, "Serviço indisponível.", 503);
  }

  try {
    // POST /api/panel/login
    if (req.method === "POST" && subPath === "login") {
      const ip = clientIp(req);
      if (!checkRateLimit(`login:${ip}`, 8, 60_000)) {
        return fail(res, "Muitas tentativas. Aguarde um minuto.", 429);
      }
      const b = await readJsonBody(req);
      if (typeof b?.email !== "string" || typeof b?.password !== "string") {
        return fail(res, "E-mail ou senha incorretos.");
      }
      const authRes = await auth.api.signInEmail({
        body: { email: b.email.trim(), password: b.password },
        headers: fromNodeHeaders(req.headers),
        asResponse: true,
      });
      if (!authRes.ok) {
        return fail(res, "E-mail ou senha incorretos.", 400);
      }
      const authBody = await authRes.json().catch(() => null);
      const userId = authBody?.user?.id;
      if (!userId) {
        return fail(res, "E-mail ou senha incorretos.", 400);
      }
      const prof = await db.query("SELECT role FROM profiles WHERE id = $1", [
        userId,
      ]);
      if (prof.rows[0]?.role !== "admin") {
        if (authBody.token) await db.query('DELETE FROM session WHERE token = $1', [authBody.token]);
        return fail(res, "Acesso não autorizado.", 403);
      }
      forwardAuthCookies(authRes, res);
      return res.status(200).json(await buildState(db, userId));
    }

    // POST /api/panel/recover
    if (req.method === "POST" && subPath === "recover") {
      const ip = clientIp(req);
      if (!process.env.SMTP_URL || !process.env.MAIL_FROM) return fail(res, "Recuperação por e-mail ainda não configurada. Procure o responsável pelo site.", 503);
      if (!checkRateLimit(`recover:${ip}`, 4, 60_000)) {
        return fail(res, "Muitas tentativas. Aguarde um minuto.", 429);
      }
      const b = await readJsonBody(req);
      if (typeof b?.email === "string" && b.email.trim()) {
        await auth.api
          .requestPasswordReset({
            body: {
              email: b.email.trim(),
              redirectTo: process.env.APP_ORIGIN + "/admin/login",
            },
          })
          .catch(() => {});
      }
      return res.status(200).json({});
    }

    // POST /api/panel/reset
    if (req.method === "POST" && subPath === "reset") {
      const ip = clientIp(req);
      if (!checkRateLimit(`reset:${ip}`, 6, 60_000)) {
        return fail(res, "Muitas tentativas. Aguarde um minuto.", 429);
      }
      const b = await readJsonBody(req);
      if (
        typeof b?.token !== "string" ||
        !b.token ||
        typeof b?.password !== "string" ||
        b.password.length < 12
      ) {
        return fail(res, "Token inválido ou senha menor que 12 caracteres.");
      }
      const resetRes = await auth.api.resetPassword({
        body: { newPassword: b.password, token: b.token },
        asResponse: true,
      });
      if (!resetRes.ok) {
        return fail(res, "Link inválido ou expirado.");
      }
      return res.status(200).json({});
    }

    // --- Admin-only routes below ---
    const guard = await requireAdmin(req, db, auth);
    if (guard.error) {
      return fail(res, guard.error, guard.status);
    }
    const adminId = guard.user.id;

    // Fotos de catálogo e perfil exigem sessão. GET /api/panel/photo/:id
    if (req.method === "GET" && subPath.startsWith("photo/")) {
      const photoId = subPath.slice("photo/".length);
      if (!UUID_RE.test(photoId)) return res.status(404).end();
      const { rows } = await db.query("SELECT bytes FROM photos WHERE id = $1", [
        photoId,
      ]);
      if (!rows.length) return res.status(404).end();
      setSecurityHeaders(res);
      res.setHeader("Content-Type", "image/jpeg");
      return res.status(200).send(rows[0].bytes);
    }

    // GET /api/panel/state
    if (req.method === "GET" && subPath === "state") {
      return res.status(200).json(await buildState(db, adminId));
    }

    // POST /api/panel/photo
    if (req.method === "POST" && subPath === "photo") {
      const contentType = req.headers["content-type"] || "";
      if (!["image/jpeg", "image/png"].some((t) => contentType.includes(t))) {
        return fail(res, "Selecione JPG ou PNG de até 4 MB.");
      }
      let raw;
      try {
        raw = await readRawBody(req, MAX_PHOTO_BYTES);
      } catch {
        return fail(res, "Selecione JPG ou PNG de até 4 MB.", 413);
      }
      try {
        const img = sharp(raw, { limitInputPixels: 25_000_000 });
        const meta = await img.metadata();
        if (!["png", "jpeg"].includes(meta.format || "")) throw new Error();
        const buffer = await img
          .rotate()
          .resize(1600, 1600, { fit: "inside", withoutEnlargement: true })
          .jpeg()
          .toBuffer();
        const inserted = await db.query(
          "INSERT INTO photos(bytes) VALUES ($1) RETURNING id",
          [buffer],
        );
        return res
          .status(200)
          .json({ url: "/api/panel?route=photo/" + inserted.rows[0].id });
      } catch {
        return fail(res, "Foto inválida.");
      }
    }

    // POST /api/panel/:action
    if (req.method !== "POST") {
      return res.status(404).json({ error: "Rota não encontrada." });
    }

    const b = await readJsonBody(req);
    let auditLabel = "";
    let auditTarget = "";

    switch (subPath) {
      case "logout": {
        const outRes = await auth.api.signOut({
          headers: fromNodeHeaders(req.headers),
          asResponse: true,
        });
        forwardAuthCookies(outRes, res);
        return res.status(200).json({});
      }

      case "password": {
        if (
          typeof b?.current !== "string" ||
          typeof b?.next !== "string" ||
          b.next.length < 12
        ) {
          return fail(
            res,
            "Confira a senha atual e use 12 caracteres ou mais.",
          );
        }
        const pwRes = await auth.api.changePassword({
          body: {
            currentPassword: b.current,
            newPassword: b.next,
            revokeOtherSessions: true,
          },
          headers: fromNodeHeaders(req.headers),
          asResponse: true,
        });
        if (!pwRes.ok) {
          return fail(
            res,
            "Confira a senha atual e use 12 caracteres ou mais.",
          );
        }
        const outRes = await auth.api.signOut({
          headers: fromNodeHeaders(req.headers),
          asResponse: true,
        });
        forwardAuthCookies(outRes, res);
        return res.status(200).json({});
      }

      case "profile": {
        if (
          !TIME_RE.test(String(b?.open || "")) ||
          !TIME_RE.test(String(b?.close || "")) ||
          b.open >= b.close ||
          Boolean(b.pause) !== Boolean(b.resume) ||
          (b.pause &&
            (!TIME_RE.test(String(b.pause)) ||
              !TIME_RE.test(String(b.resume)) ||
              b.pause >= b.resume ||
              b.pause <= b.open ||
              b.resume >= b.close))
        ) {
          return fail(res, "Revise os horários.");
        }
        const days = Array.isArray(b.days)
          ? [...new Set(b.days.map(Number))].filter(
              (d) => Number.isInteger(d) && d >= 0 && d <= 6,
            )
          : [];
        const alerts = Array.isArray(b.alerts)
          ? b.alerts.filter((a) => typeof a === "string")
          : [];
        const blockedList = String(b.blocked || "")
          .split(",")
          .map((d) => d.trim())
          .filter((d) => DAY_RE.test(d));

        const client = await db.connect();
        try {
          await client.query("BEGIN");
          if (typeof b.name === "string" && b.name.trim()) {
            await client.query('UPDATE "user" SET name = $1 WHERE id = $2', [
              b.name.trim(),
              adminId,
            ]);
          }
          await client.query(
            "UPDATE profiles SET phone = $1, preferences = $2::jsonb WHERE id = $3",
            [
              String(b.phone || ""),
              JSON.stringify({
                photo: typeof b.photo === "string" && /^\/api\/panel\?route=photo\/[a-f0-9-]{36}$/i.test(b.photo) ? b.photo : "",
                open: b.open,
                close: b.close,
                pause: b.pause || "",
                resume: b.resume || "",
                days,
                alerts,
              }),
              adminId,
            ],
          );
          await client.query(
            "UPDATE settings SET business = $1, whatsapp = $2, instagram = $3, address = $4 WHERE id = true",
            [
              String(b.business || "Baxter Braids").trim(),
              String(b.whatsapp || ""),
              String(b.instagram || ""),
              String(b.address || ""),
            ],
          );
          await client.query("DELETE FROM hours");
          for (const day of days) {
            if (b.pause && b.resume) {
              await client.query(
                "INSERT INTO hours(day, opens, closes) VALUES ($1, $2, $3), ($1, $4, $5)",
                [day, b.open, b.pause, b.resume, b.close],
              );
            } else {
              await client.query(
                "INSERT INTO hours(day, opens, closes) VALUES ($1, $2, $3)",
                [day, b.open, b.close],
              );
            }
          }
          await client.query("DELETE FROM blocked");
          for (const day of blockedList) {
            await client.query(
              "INSERT INTO blocked(day) VALUES ($1) ON CONFLICT DO NOTHING",
              [day],
            );
          }
          await client.query("COMMIT");
        } catch (err) {
          await client.query("ROLLBACK").catch(() => {});
          throw err;
        } finally {
          client.release();
        }
        auditLabel = "Atualização de perfil";
        break;
      }

      case "save": {
        const price = Number(b?.price);
        const minutes = Number(b?.minutes);
        if (
          typeof b?.image !== "string" ||
          !b.image.trim() ||
          typeof b?.name !== "string" ||
          !b.name.trim() ||
          !Number.isFinite(price) ||
          price < 0 ||
          !Number.isInteger(minutes) ||
          minutes <= 0 ||
          minutes >= 1440
        ) {
          return fail(res, "Confira foto, título, preço e duração.");
        }
        if (!/^\/(?:assets\/[\w.-]+|api\/panel\?route=photo\/[0-9a-f-]{36})$/i.test(b.image))
          return fail(res, "Escolha uma foto do catálogo ou envie uma imagem.");
        const category = typeof b.category === "string" ? b.category.trim() : "";
        if (!category) return fail(res, "Selecione uma categoria.");
        await db.query(
          "INSERT INTO categories(name) VALUES ($1) ON CONFLICT DO NOTHING",
          [category],
        );

        if (typeof b.id === "string" && b.id.trim()) {
          await db.query(
            `UPDATE services
             SET name = $1, category = $2, price = $3, duration = $4, minutes = $5,
                 maintenance = $6, image = $7, description = $8, care = $9,
                 subtitle = $10, active = $11, featured = $12
             WHERE id = $13 AND archived = false`,
            [
              b.name.trim(),
              category,
              price,
              String(b.duration || "Sob consulta"),
              minutes,
              String(b.maintenance || ""),
              b.image.trim(),
              String(b.description || ""),
              String(b.care || ""),
              String(b.subtitle || ""),
              Boolean(b.active),
              Boolean(b.featured),
              b.id,
            ],
          );
          auditTarget = b.name.trim();
        } else {
          const newId = randomUUID();
          await db.query(
            `INSERT INTO services(id, name, category, price, duration, minutes, maintenance, image, description, care, subtitle, active, featured)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
            [
              newId,
              b.name.trim(),
              category,
              price,
              String(b.duration || "Sob consulta"),
              minutes,
              String(b.maintenance || ""),
              b.image.trim(),
              String(b.description || ""),
              String(b.care || ""),
              String(b.subtitle || ""),
              Boolean(b.active),
              Boolean(b.featured),
            ],
          );
          auditTarget = b.name.trim();
        }
        auditLabel = "Modelo salvo";
        break;
      }

      case "copy": {
        if (typeof b?.id !== "string") return fail(res, "Modelo não encontrado.", 404);
        const orig = await db.query(
          "SELECT * FROM services WHERE id = $1 AND archived = false",
          [b.id],
        );
        if (!orig.rows.length) return fail(res, "Modelo não encontrado.", 404);
        const s = orig.rows[0];
        await db.query(
          `INSERT INTO services(id, name, category, price, duration, minutes, maintenance, image, description, care, subtitle, active, featured)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, false, false)`,
          [
            randomUUID(),
            s.name + " (cópia)",
            s.category,
            s.price,
            s.duration,
            s.minutes,
            s.maintenance,
            s.image,
            s.description,
            s.care,
            s.subtitle || "",
          ],
        );
        auditLabel = "Modelo duplicado";
        auditTarget = s.name;
        break;
      }

      case "toggle": {
        if (typeof b?.id !== "string") return fail(res, "Modelo não encontrado.", 404);
        await db.query(
          "UPDATE services SET active = NOT active WHERE id = $1 AND archived = false",
          [b.id],
        );
        auditLabel = "Status do modelo alterado";
        break;
      }

      case "archive": {
        if (typeof b?.id !== "string") return fail(res, "Modelo não encontrado.", 404);
        await db.query(
          "UPDATE services SET active = false, featured = false, archived = true WHERE id = $1",
          [b.id],
        );
        auditLabel = "Modelo arquivado";
        break;
      }

      case "booking": {
        if (
          !DAY_RE.test(String(b?.day || "")) ||
          !TIME_RE.test(String(b?.time || "")) ||
          typeof b?.name !== "string" ||
          !b.name.trim()
        ) {
          return fail(res, "Confira o serviço e os dados da cliente.");
        }
        const status = [
          "Pendente",
          "Confirmado",
          "Cancelado",
          "Concluído",
        ].includes(b?.status)
          ? b.status
          : "Pendente";
        const starts = `${b.day}T${b.time}:00-03:00`;
        const client = await db.connect();
        try {
          await client.query("BEGIN");
          if (typeof b.id === "string" && UUID_RE.test(b.id)) {
            const existing = await client.query(
              "SELECT client, status FROM bookings WHERE id = $1",
              [b.id],
            );
            if (!existing.rows.length) {
              await client.query("ROLLBACK");
              return fail(res, "Agendamento não encontrado.", 404);
            }
            await client.query(
              "UPDATE clients SET name = $1, phone = $2 WHERE id = $3",
              [b.name.trim(), String(b.phone || ""), existing.rows[0].client],
            );
            await client.query(
              `UPDATE bookings SET starts = $1::timestamptz, status = $2, notes = $3, internal = $4
               WHERE id = $5`,
              [
                starts,
                status,
                String(b.notes || ""),
                String(b.internal || ""),
                b.id,
              ],
            );
          } else {
            if (typeof b.service !== "string" || !b.service.trim()) {
              await client.query("ROLLBACK");
              return fail(res, "Confira o serviço e os dados da cliente.");
            }
            const cli = await client.query(
              "INSERT INTO clients(name, phone) VALUES ($1, $2) RETURNING id",
              [b.name.trim(), String(b.phone || "")],
            );
            await client.query(
              `INSERT INTO bookings(client, service, snapshot, starts, ends, status, notes, internal)
               VALUES ($1, $2, '{}'::jsonb, $3::timestamptz, $3::timestamptz + interval '1 minute', $4, $5, $6)`,
              [
                cli.rows[0].id,
                b.service.trim(),
                starts,
                status,
                String(b.notes || ""),
                String(b.internal || ""),
              ],
            );
          }
          await client.query("COMMIT");
        } catch (err) {
          await client.query("ROLLBACK").catch(() => {});
          const friendly = translateDbError(err);
          if (friendly) return fail(res, friendly, 400);
          throw err;
        } finally {
          client.release();
        }
        auditLabel = "Agendamento atualizado";
        auditTarget = b.name.trim();
        break;
      }

      case "read": {
        if (!UUID_RE.test(String(b?.id || "")))
          return fail(res, "Conversa não encontrada.", 404);
        await db.query(
          "UPDATE messages SET seen = true WHERE conversation = $1 AND author IS NULL AND seen = false",
          [b.id],
        );
        auditLabel = "Conversa aberta";
        break;
      }

      case "hide": {
        if (!UUID_RE.test(String(b?.id || "")))
          return fail(res, "Conversa não encontrada.", 404);
        await db.query(
          "UPDATE conversations SET archived = NOT archived WHERE id = $1",
          [b.id],
        );
        auditLabel = "Arquivo de conversas atualizado";
        break;
      }

      case "send": {
        const text = typeof b?.text === "string" ? b.text.trim() : "";
        if (!text || text.length > 2000)
          return fail(res, "Escreva uma mensagem.");
        if (!UUID_RE.test(String(b?.id || "")))
          return fail(res, "Conversa não encontrada.", 404);
        await db.query(
          "INSERT INTO messages(conversation, author, body) VALUES ($1, $2, $3)",
          [b.id, adminId, text],
        );
        auditLabel = "Mensagem enviada";
        break;
      }

      case "clear": {
        await db.query(
          "UPDATE notifications SET seen = true WHERE recipient = $1 AND seen = false",
          [adminId],
        );
        break;
      }

      default:
        return res.status(404).json({ error: "Ação não encontrada." });
    }

    if (auditLabel) {
      await db.query(
        "INSERT INTO audit(actor, action, target) VALUES ($1, $2, $3)",
        [adminId, auditLabel, auditTarget || null],
      );
    }

    return res.status(200).json(await buildState(db, adminId));
  } catch (error) {
    if (error instanceof SyntaxError || error.message === "PAYLOAD_TOO_LARGE") return fail(res, "Dados inválidos.");
    console.error("Falha no painel", error.code || error.name);
    return fail(res, "Erro interno do servidor.", 500);
  }
}
