// Apenas os dados que aparecem no site. A sessão e o estado do painel ficam em /api/panel.
export default async function handler(req, res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Método indisponível." });
  }

  try {
    const { db } = await import("../server/db.mjs");
    const photo = new URL(req.url, "http://localhost").searchParams.get("photo");
    if (photo !== null) {
      if (!/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(photo))
        return res.status(404).end();
      const { rows } = await db.query(
        `SELECT p.bytes FROM photos p WHERE p.id = $1
         AND EXISTS (SELECT 1 FROM services s WHERE s.active AND NOT s.archived
           AND s.image = '/api/panel?route=photo/' || p.id::text)`,
        [photo],
      );
      if (!rows.length) return res.status(404).end();
      res.setHeader("Content-Type", "image/jpeg");
      return res.status(200).send(rows[0].bytes);
    }

    const { rows } = await db.query(
      `SELECT id, name, category, price::float AS price, duration, maintenance,
              description, care, subtitle, featured,
              replace(image, '/api/panel?route=photo/', '/api/catalog?photo=') AS image
       FROM services WHERE active AND NOT archived
       ORDER BY "createdAt" DESC, id`,
    );
    return res.status(200).json(rows);
  } catch {
    return res.status(503).json({ error: "Não foi possível consultar o catálogo." });
  }
}
