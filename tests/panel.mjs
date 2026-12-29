import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
  headless: true,
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 1340 } });
  p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => console.log("ERROR", e.message));
  await p.route("https://**/*", (r) => r.abort());
  const base = "http://127.0.0.1:5174";
  await p.goto(base + "/admin");
  await p.locator(".login").waitFor();
  await p.screenshot({ path: "node_modules/login.png" });
  await p.getByLabel("E-mail").fill("luana@example.test");
  await p.getByLabel("Senha", { exact: true }).fill(process.env.DEMO_PASSWORD);
  await p.getByText("Entrar", { exact: true }).click();
  await p
    .getByText("Olá,", { exact: false })
    .first()
    .waitFor()
    .catch(async () => {
      throw Error(await p.locator("body").innerText());
    });
  for (const width of [1440, 390, 768]) {
    await p.setViewportSize({ width, height: width === 1440 ? 1340 : 850 });
    for (const [i, path] of [
      "",
      "/trancas",
      "/agendamentos",
      "/mensagens",
      "/configuracoes",
    ].entries()) {
      await p.goto(base + "/admin" + path);
      await p.locator("h1").waitFor();
      await p.evaluate(() => document.fonts.ready);
      await p
        .locator("img")
        .evaluateAll((list) =>
          Promise.all(list.map((img) => img.decode().catch(() => {}))),
        );
      const overflow = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      console.log(width, path, overflow);
      if (width !== 768)
        await p.screenshot({
          path: "node_modules/panel-" + width + "-" + i + ".png",
          fullPage: true,
        });
      assert.equal(overflow, 0);
    }
  }
  await p.goto(base + "/admin/mensagens");
  await p.locator(".contact").first().click();
  const message = "Teste local " + Date.now();
  await p.getByLabel("Mensagem", { exact: true }).fill(message);
  await p.getByLabel("Enviar").click();
  await p.locator(".mine").filter({ hasText: message }).waitFor();
  await p.goto(base + "/admin/trancas");
  await p.getByLabel("Editar", { exact: true }).first().click();
  await p.locator("dialog input[name=name]").waitFor();
  await p.locator("dialog input[name=subtitle]").fill("Teste de edição");
  await p.getByRole("button", { name: "Salvar alterações" }).click();
  await p.getByText("Teste de edição", { exact: true }).first().waitFor();
  await p.getByRole("button", { name: "Cadastrar Trança" }).click();
  await p
    .locator("dialog input[type=file]")
    .setInputFiles("public/assets/home-03.png");
  await p.locator("dialog .drop img").waitFor();
  await p.locator("dialog input[name=name]").fill("Modelo de demonstração");
  await p.locator("dialog input[name=price]").fill("120,50");
  await p.locator("dialog input[name=minutes]").fill("75");
  await p.locator("dialog button.primary").click();
  await p.getByText("Modelo de demonstração", { exact: true }).waitFor();
  await p.goto(base + "/catalogo");
  await p.getByText("Modelo de demonstração", { exact: true }).waitFor();
  await p.goto(base + "/admin/agendamentos");
  await p.getByLabel("Novo agendamento").click();
  await p.locator("dialog input[name=name]").waitFor();
  await p.goto(base + "/admin/configuracoes");
  await p.getByText("Encerrar sessão").click();
  await p.getByText("Entrar", { exact: true }).waitFor();
  for (const path of [
    "/",
    "/catalogo",
    "/estilo/estilo-3",
    "/agendar/estilo-3",
    "/confirmacao/estilo-3",
  ]) {
    await p.goto(base + path);
    await p.locator("h1").waitFor();
    console.log(path, await p.locator("h1").innerText());
  }
  await p.goto(base + "/agendar/estilo-1");
  const date = new Date(Date.now() + 30 * 86400000);
  while (date.getUTCDay() !== 4) date.setUTCDate(date.getUTCDate() + 1);
  await p.locator("input[name=day]").fill(date.toISOString().slice(0, 10));
  await p.locator("input[name=time]").fill("10:30");
  await p.locator("input[name=name]").fill("Teste no navegador");
  await p.locator("input[name=phone]").fill("000000000");
  await p.getByText("Revisar solicitação").click();
  await p.getByRole("button", { name: "Solicitar horário" }).click();
  assert.match(
    await p.getByText("Continuar pelo WhatsApp").getAttribute("href"),
    /^https:\/\/wa\.me\//,
  );
  console.log("Pedido pendente e link WhatsApp OK");
} finally {
  await browser.close();
}
