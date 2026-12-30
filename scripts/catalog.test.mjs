// node --experimental-strip-types --test scripts/catalog.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { services, priceLabel } from '../src/data.ts';
import { isFutureSlot, localTime, requestMessage } from '../src/booking.ts';
import { getTryOnReference } from '../src/tryOnCatalog.ts';

test('cada modelo tem ID, foto e referência exclusivos', () => {
  assert.equal(services.length, 18);
  for (const key of ['id', 'name', 'image']) {
    assert.equal(new Set(services.map(item => item[key])).size, services.length, key);
  }
  for (const item of services) {
    assert.ok(statSync(new URL('../public' + item.image, import.meta.url)).size > 0);
    assert.equal(getTryOnReference(item).photo, '/assets/provador-referencias/' + item.id + '.jpg');
    assert.match(item.duration, /semana|mês|meses/);
    assert.equal(priceLabel(item).startsWith('a partir de '), Boolean(item.startingAt));
  }
});

test('links antigos mantêm modelo, foto e valor mesmo após reordenação', () => {
  for (const [id, name, photo, price] of [
    ['estilo-3', 'Boxeadora com Jumbo', 'catalog-01.png', 130],
    ['estilo-5', 'Nagô até a metade da cabeça', 'nago-metade.webp', 75],
    ['estilo-6', 'Nagô Topo', 'catalog-14.jpg', 45],
    ['estilo-7', 'Box Braids', 'catalog-06.jpg', 395],
  ]) {
    const item = services.find(service => service.id === id);
    assert.equal(item.name, name);
    assert.equal(item.image, '/assets/' + photo);
    assert.equal(item.price, price);
  }
});

test('horários seguem o relógio de Brasília e rejeitam datas inválidas ou passadas', () => {
  assert.equal(localTime(new Date('2027-01-01T02:59:00Z')), '2026-12-31 23:59');
  const now = '2026-12-28 11:00';
  assert.ok(!isFutureSlot('2026-12-28', '11:00', now));
  assert.ok(!isFutureSlot('2027-02-30', '14:00', now));
  assert.ok(!isFutureSlot('2027-01-01', '13:35', now));
  assert.ok(isFutureSlot('2026-12-28', '14:00', now));
});

test('mensagem leva modelo, data completa, horário e observações', () => {
  const details = { day: '2027-01-03', time: '16:30', notes: ' Cor & volume ' };
  assert.match(requestMessage('Nagô Topo', details), /Nagô Topo para 03\/01\/2027 às 16:30.*\nObservações: Cor & volume$/);
  assert.doesNotMatch(requestMessage('Nagô Topo', { ...details, notes: ' ' }), /Observações/);
});

test("a apresentação do catálogo segue o site sem sobrescrever edições nem reativar modelos", async () => {
  const { runnerImport } = await import("vite");
  const { presentCatalog, hasTryOnReference } = (await runnerImport("./src/catalog.ts")).module;
  const rows = services.map(({id, name, image, price}) => ({id, name, image, price})).reverse();
  const ordered = presentCatalog(rows);
  assert.deepEqual(ordered.map(s => s.id), services.map(s => s.id));
  for (const [index, row] of ordered.entries()) {
    assert.equal(row.startingAt, services[index].startingAt);
    assert.equal(row.curls, services[index].curls);
    assert.deepEqual(row.cardFrame, services[index].cardFrame);
    assert.deepEqual(row.detailFrame, services[index].detailFrame);
    assert.ok(hasTryOnReference(row));
  }
  const [changed] = presentCatalog([{...rows[0], name: "Atualizado", price: 150, image: "/api/catalog?photo=outra"}]);
  assert.equal(changed.name, "Atualizado");
  assert.equal(changed.price, 150);
  assert.equal(changed.cardFrame, undefined);
  assert.equal(hasTryOnReference(changed), false);
  assert.deepEqual(presentCatalog([]), []);
});
