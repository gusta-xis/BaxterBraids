import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const base = "http://127.0.0.1:5186/admin";
const folder = ".wrangler/depois";
mkdirSync(folder, { recursive: true });
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
const sizes = [
  [1440, 900],
  [390, 844],
  [1366, 768],
  [1024, 768],
  [768, 1024],
  [1920, 1080],
];
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(10000);
  await page.route("https://**/*", (r) => r.abort());
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const click = (label) =>
    page.getByRole("button", { name: label, exact: true }).first().click();
  async function shoot(name, all = true) {
    if (!(await page.evaluate(() => !!window.axe)))
      await page.addScriptTag({
        path: createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
      });
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(
        [...document.images].map((i) => i.decode().catch(() => {})),
      );
    });
    for (const [width, height] of all ? sizes : sizes.slice(0, 2)) {
      await page.setViewportSize({ width, height });
      const scroll = await page.evaluate(() =>
        [
          document.documentElement,
          ...document.querySelectorAll(
            "dialog,.stats>.surface,.heading,.tools,.popup,.pairs,.editor,.formFoot,.appointment,.days,.conversation",
          ),
        ]
          .filter((el) => el.scrollWidth > el.clientWidth + 1)
          .map((el) => el.className || el.tagName),
      );
      if (scroll.length) errors.push([width, name, scroll]);
      if (width === 390 || width === 1440) {
        const violations = await page.evaluate(async () =>
          (
            await window.axe.run({
              runOnly: {
                type: "tag",
                values: ["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"],
              },
            })
          ).violations.map((v) => [
            v.id,
            v.nodes[0].target,
            v.nodes[0].failureSummary,
          ]),
        );
        if (violations.length) {
          console.log(name, width, JSON.stringify(violations));
          errors.push(name + " " + width);
        }
      }
      if (!process.env.SCAN_ONLY)
        await page.screenshot({
          path: folder + "/" + name + "-" + width + ".jpg",
          quality: 87,
          fullPage: all,
          animations: "disabled",
        });
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    console.log(name, errors.length);
  }
  await page.goto(base);
  await page.locator(".login").waitFor();
  await shoot("login");
  await page.getByLabel("E-mail").fill("luana@example.test");
  await page
    .getByLabel("Senha", { exact: true })
    .fill(process.env.DEMO_PASSWORD);
  await click("Entrar");
  await page.locator(".register").waitFor();
  await shoot("dashboard");
  for (const label of ["Notificações", "Perfil"]) {
    await click(label);
    await shoot(label === "Perfil" ? "perfil" : "avisos", false);
    await page.keyboard.press("Escape");
  }
  for (const name of [
    "trancas",
    "agendamentos",
    "mensagens",
    "configuracoes",
  ]) {
    await page.goto(base + "/" + name);
    await page.locator("h1").waitFor();
    await shoot(name);
    if (name === "trancas" || name === "agendamentos") {
      for (const action of name === "trancas"
        ? ["Cadastrar Trança", "Editar"]
        : ["Novo agendamento", "Detalhes"]) {
        await click(action);
        await page.locator("dialog").waitFor();
        await shoot(action.split(" ")[0], false);
        await page.keyboard.press("Escape");
      }
      if (name === "trancas") {
        await click("Arquivar");
        await page.locator("dialog").waitFor();
        await shoot("confirmar", false);
        await page.keyboard.press("Escape");
      }
    }
    if (name === "mensagens") {
      await page.locator(".contact").last().click();
      await page.locator(".conversation").waitFor();
      await shoot("chat", false);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await click("Menu");
  await page.locator("aside.shown").waitFor();
  await page.screenshot({ path: folder + "/menu-390.jpg" });
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
