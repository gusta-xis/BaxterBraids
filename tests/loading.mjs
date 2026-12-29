import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
const base = "http://127.0.0.1:5186";
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
  });
  page.setDefaultTimeout(9000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.text() === "loading-text") errors.push(msg.text());
  });
  await page.addInitScript(() => {
    new MutationObserver((records) => {
      for (const record of records)
        for (const node of record.addedNodes) {
          if (node.nodeType === 1 && node.matches("script,style")) continue;
          if (
            /\b(?:recarregando|carregando)(?: catálogo| painel)?…/i.test(
              node.textContent || "",
            )
          )
            console.log("loading-text");
        }
    }).observe(document, { subtree: true, childList: true });
  });
  await page.route("https://**/*", (r) => r.abort());
  let catalogs = 0,
    checks = 0,
    views = 0;
  let delay = 1100,
    fail = false,
    sessionDelay = 0,
    sessionError = 0;
  const pause = (n) => new Promise((resolve) => setTimeout(resolve, n));
  await page.route("**/api/panel/**", async (route) => {
    const path = route.request().url().split("/").pop();
    if (path === "view") views++;
    if (path === "catalog") {
      catalogs++;
      await pause(delay);
      if (fail)
        return route.fulfill({
          status: 503,
          json: { error: "Falha simulada" },
        });
    }
    if (path === "state") {
      checks++;
      await pause(sessionDelay);
      if (sessionError)
        return route.fulfill({
          status: sessionError,
          json: { error: "Falha simulada" },
        });
    }
    await route.continue();
  });
  const goto = (path) =>
    page.goto(base + path, { waitUntil: "domcontentloaded" });
  const retry = page.getByText("Tentar novamente", { exact: true });
  await goto("/");
  await page.locator(".hero h1").waitFor();
  await page.locator(".wait-cards").first().waitFor({ state: "attached" });
  assert.equal(await page.locator(".wait-cards").isVisible(), false);
  await page.locator(".wait-cards").waitFor();
  await page.locator(".featured-grid a").first().waitFor();
  assert.equal(catalogs, 1);
  await page.locator(".hero .button").first().click();
  await page.locator(".catalog-grid a").first().click();
  await page.locator(".detail h1").waitFor();
  await page.locator(".detail-copy a.full").last().click();
  await page.locator(".liveForm").waitFor();
  assert.equal(catalogs, 1);
  assert.equal(views, 1);
  console.log(
    "Início, catálogo, detalhe e agenda • uma consulta e uma visualização",
  );
  await goto("/catalogo");
  await page.locator(".catalog-grid a").first().waitFor();
  assert.equal(await page.locator(".wait-cards").count(), 0);
  await page.locator(".bb-cached").waitFor();
  await page.locator(".bb-cached").waitFor({ state: "detached" });
  assert.equal(catalogs, 2);
  delay = 0;
  fail = true;
  await goto("/agendar/estilo-1");
  await retry.waitFor();
  assert(await page.locator(".liveForm button").isDisabled());
  fail = false;
  await retry.click();
  await retry.waitFor({ state: "detached" });
  assert(await page.locator(".liveForm button").isEnabled());
  console.log("Cache, bloqueio de reserva em falha e revalidação OK");
  await page.evaluate(() => sessionStorage.clear());
  await goto("/confirmacao/estilo-1");
  await page.locator("h1").waitFor();
  sessionDelay = 1000;
  await goto("/admin/trancas");
  await page.locator(".wait-panel").waitFor();
  assert.equal(await page.locator("aside").count(), 0);
  await page.locator(".login form").waitFor();
  assert.equal(checks, 1);
  sessionDelay = 0;
  await page.getByLabel("E-mail").fill("luana@example.test");
  await page
    .getByLabel("Senha", { exact: true })
    .fill(process.env.DEMO_PASSWORD);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.locator(".register").waitFor();
  for (const path of [
    "trancas",
    "agendamentos",
    "mensagens",
    "configuracoes",
  ]) {
    await page.locator('nav a[href="/admin/' + path + '"]').click();
    await page.locator('nav a.active[href="/admin/' + path + '"]').waitFor();
  }
  assert.equal(checks, 1);
  assert.deepEqual(await page.evaluate(() => Object.keys(sessionStorage)), [
    "bb.catalog.v1",
  ]);
  assert.equal(
    await page.evaluate(() =>
      /luana@example|notifications|internal|messages|bookings/i.test(
        JSON.stringify(sessionStorage),
      ),
    ),
    false,
  );
  sessionError = 503;
  await goto("/admin/mensagens");
  await retry.waitFor();
  assert.equal(await page.locator(".login form,aside").count(), 0);
  sessionError = 0;
  await retry.click();
  await page.locator(".chats").waitFor();
  sessionError = 503;
  await pause(2100);
  const focus = () =>
    page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await focus();
  await retry.waitFor();
  assert(await page.locator(".chats").isVisible());
  assert.equal(await page.locator(".online").count(), 0);
  sessionError = 401;
  await retry.click();
  await page.locator(".login form").waitFor();
  assert.equal(await page.locator("aside").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Sessão lenta, troca de rotas, falha inicial, perda de conexão e expiração OK",
  );
} finally {
  await browser.close();
}
