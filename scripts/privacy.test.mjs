// node --test scripts/privacy.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { runnerImport } from 'vite';
import { neonConfig } from '@neondatabase/serverless';
import health from '../api/health.js';

const worker = (await runnerImport('./worker/index.ts')).module.default;
const { TRY_ON_CONSENT } = (await runnerImport('./src/tryOnCatalog.ts')).module;

test('provador rejeita autorização ausente ou antiga antes de processar a imagem', async () => {
  let attempts = 0;
  const env = { TRY_ON_RATE_LIMIT: { limit: async () => { attempts++; return { success: false }; } } };
  for (const version of [null, 'antiga', TRY_ON_CONSENT]) {
    const url = new URL('https://example.com/api/provador?style=estilo-7');
    if (version) url.searchParams.set('consent', version);
    const response = await worker.fetch(new Request(url, {
      method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: new Uint8Array([0]),
    }), env);
    assert.match(response.headers.get('Cache-Control'), /no-store/);
    assert.equal(response.status, version === TRY_ON_CONSENT ? 429 : 400);
    assert.equal((await response.json()).error, version === TRY_ON_CONSENT ? 'rate_limit' : 'consent_required');
  }
  assert.equal(attempts, 1);
});

test('health faz uma leitura restrita e não revela o conteúdo nem erros do banco', async () => {
  const originalUrl = process.env.DATABASE_URL;
  const originalFetch = neonConfig.fetchFunction;
  const requests = [];
  const probe = async method => {
    const res = {
      setHeader() {},
      status(code) { this.code = code; return this; },
      json(body) { this.body = body; },
    };
    await health({ method }, res);
    return [res.code, res.body];
  };
  try {
    const testUrl = new URL("postgresql://db.example.invalid/catalog");
    testUrl.password = crypto.randomUUID();
    neonConfig.fetchFunction = async (_url, options) => {
      requests.push(options);
      return Response.json({ results: [{ fields: [{ name: 'id', dataTypeID: 25 }], rows: [['private-id']] }] });
    };
    assert.deepEqual(await probe('POST'), [405, { ok: false }]);
    assert.equal(requests.length, 0);
    testUrl.username = 'unexpected_role';
    process.env.DATABASE_URL = testUrl.href;
    assert.deepEqual(await probe('GET'), [503, { ok: false }]);
    assert.equal(requests.length, 0);
    testUrl.username = 'baxter_health_reader';
    process.env.DATABASE_URL = testUrl.href;
    assert.deepEqual(await probe('GET'), [200, { ok: true }]);
    const [request] = requests;
    assert.equal(new Headers(request.headers).get('Neon-Batch-Read-Only'), 'true');
    assert.deepEqual(JSON.parse(request.body).queries, [{ query: 'SELECT id FROM public.services LIMIT 1', params: [] }]);
    neonConfig.fetchFunction = async () => { throw new Error('internal'); };
    assert.deepEqual(await probe('GET'), [503, { ok: false }]);
  } finally {
    neonConfig.fetchFunction = originalFetch;
    if (originalUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = originalUrl;
  }
});
