import { neon } from '@neondatabase/serverless';

export default async function health(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ ok: false });
  }

  try {
    const connection = process.env.DATABASE_URL;
    if (!connection || new URL(connection).username !== 'baxter_health_reader') {
      return res.status(503).json({ ok: false });
    }
    const sql = neon(connection, {
      fetchOptions: { signal: AbortSignal.timeout(8000) },
    });
    const [rows] = await sql.transaction([sql`SELECT id FROM public.services LIMIT 1`], { readOnly: true });
    if (rows.length === 1) {
      res.setHeader('Vercel-CDN-Cache-Control', 'public, s-maxage=60');
      return res.status(200).json({ ok: true });
    }
  } catch {
    // Não inclua a URL nem mensagens do driver na resposta pública.
  }
  return res.status(503).json({ ok: false });
}
