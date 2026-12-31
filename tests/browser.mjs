import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFileSync, mkdirSync, readdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { once } from "node:events";
import assert from "node:assert/strict";
import { examples } from "../site/examples.mjs";
import { solve } from "../site/engine.mjs";

const root = process.env.STATIC_ROOT || "site",
  dest = process.env.CAPTURE || "dist/browser";
mkdirSync(dest, { recursive: true });
const files = readdirSync(root).filter((f) => f !== ".nojekyll");
const server = createServer((req, res) => {
  const file = req.url.slice("/datumwake/".length) || "index.html";
  if (!req.url.startsWith("/datumwake/") || !files.includes(file)) return res.writeHead(404).end();
  res.setHeader(
    "Content-Type",
    file.endsWith(".mjs")
      ? "application/javascript"
      : file.endsWith(".css")
        ? "text/css"
        : file.endsWith(".html")
          ? "text/html"
          : "text/plain",
  );
  res.end(readFileSync(root + "/" + file));
});
if (!process.argv[2]) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
}
const url = process.argv[2] || "http://127.0.0.1:" + server.address().port + "/datumwake/";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" });
const errors = [];
let scans = 0,
  replays = 0;
try {
  for (const width of [1280, 390, 320]) {
    const page = await browser.newPage({
      viewport: { width, height: width === 320 ? 720 : 900 },
      isMobile: width !== 1280,
      hasTouch: width !== 1280,
    });
    page.setDefaultTimeout(12000);
    const seen = new Set();
    page.on("console", (m) => {
      if (["warning", "error"].includes(m.type())) errors.push(m.text());
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("requestfailed", (r) => errors.push(r.url()));
    page.on("response", (r) => {
      if (!r.url().startsWith(url) || !r.ok()) return errors.push(r.status() + " " + r.url());
      const name = r.url().slice(url.length) || "index.html";
      if (seen.has(name)) return;
      seen.add(name);
    });
    const locator = (s) => page.locator(s);
    const ready = () => page.waitForSelector("#status[data-state=ready]", { state: "attached" });
    async function scan(label) {
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        label + " overflow " + width,
      );
      const issues = await page.evaluate(async () =>
        (await window.axe.run()).violations.map((v) => [v.id, v.nodes.slice(0, 3).map((n) => n.target)]),
      );
      if (issues.length) errors.push({ label, width, issues });
      scans++;
    }
    async function capture(name) {
      await page.screenshot({ path: dest + "/" + width + "-" + name + ".png", fullPage: true });
    }
    async function save(name, x) {
      const waiting = page.waitForEvent("download");
      await locator("#download").click();
      const file = dest + "/" + width + "-" + name + ".json";
      await (await waiting).saveAs(file);
      assert.deepEqual(JSON.parse(readFileSync(file)), solve(x));
      execFileSync(process.execPath, ["cli.mjs", "--verify", file]);
      replays++;
    }
    await page.goto(url);
    await ready();
    await page.reload();
    await ready();
    await page.addScriptTag({ path: "node_modules/axe-core/axe.min.js" });
    assert.equal(await locator("html").getAttribute("lang"), "en");

    const check = async (id, x) => assert.equal(await locator("#" + id).innerText(), String(x));
    await check("base", 1.4973);
    await check("checkDate", "2014-06 · 413");
    await scan("default");
    await capture("default");
    await save("bay", examples.bay);
    await locator("#month").press("Home");
    await check("date", "1980-01");
    await locator("#month").press("End");
    await check("date", "2025-12");
    await locator("#acceleration").press("Space");
    await check("minimum", -0.055481);
    await check("maximum", 0.3768);
    await check("checkDate", "2002-10 · 273");
    await locator("#steps button").first().click();
    await check("date", "1988-05");
    await check("offset", "Offset -20 mm");
    await locator("#low").press("Enter");
    await check("offset", "Offset +20 mm");
    await scan("low");
    await capture("acceleration");
    await locator("#profile button").first().click();
    await check("selected", 0);
    await check("offset", "Offset 0 mm");
    await locator("#addAnchor").click();
    await ready();
    await check("selected", 4);
    await check("minimum", 0.068995);
    const tied = { ...examples.bay, anchors: [273, 551] };
    await save("check", tied);
    await scan("check");
    await locator("#anchors").fill("551, 273");
    await locator("#apply").press("Enter");
    await ready();
    assert.match(await locator("#formError").innerText(), /Anchor/);
    await locator("#anchors").fill("273, 551");
    await locator("#budget").fill("0");
    await locator("#apply").press("Enter");
    await ready();
    assert(await locator("#addAnchor").isDisabled());
    await save("edit", { ...tied, budget: 0 });
    await scan("edit");
    await locator("#language").press("Enter");
    assert.equal(await locator("html").getAttribute("lang"), "zh-Hans");
    await locator("#preset").selectOption("century");
    await ready();
    await check("selected", 6);
    await save("century", examples.century);
    await scan("century");
    await locator("#preset").selectOption("synthetic");
    await ready();
    await save("synthetic", examples.synthetic);
    await locator("#month").press("Home");
    for (let i = 0; i < 8; i++) await locator("#month").press("ArrowRight");
    assert.match(await locator("#sample").innerText(), /缺测/);
    await scan("missing");
    await capture("zh");
    await locator("#editor summary").press("Enter");
    await locator("#json").fill("{");
    await locator("#load").click();
    assert(await locator("#error").innerText());
    await scan("syntax");
    await locator("#reset").click();
    assert.deepEqual(JSON.parse(await locator("#json").inputValue()), examples.synthetic);
    const custom = { ...examples.synthetic, start: "2011-06", mm: Array(72).fill(0), anchors: [] };
    await locator("#json").fill(JSON.stringify(custom));
    await locator("#load").press("Enter");
    await ready();
    await check("base", 0);
    await save("custom", custom);
    await scan("custom");
    await locator("#language").click();
    await locator("#guide summary").click();
    await scan("guide");
    const extreme = { ...custom, mm: Array(72).fill(-100000), anchors: [35, 71], gap: 36 };
    await locator("#json").fill(JSON.stringify(extreme));
    await locator("#load").click();
    await ready();
    assert(
      await page.evaluate(() =>
        [...document.querySelectorAll("#chart text")].every((el) => el.getBBox().x >= 0),
      ),
    );
    await scan("large labels");
    assert.deepEqual([...seen].sort(), files.filter((f) => f !== "LICENSE").sort());
    // Use the page's own networking stack for same-origin asset checks.
    // A separate Node request client may not have the browser's routing.
    const licence = await locator("footer a").getAttribute("href");
    assert.equal(new URL(licence, url).href, url + "LICENSE");
    for (const file of ["", ...files]) {
      const bytes = await page.evaluate(async (href) => {
        const response = await fetch(href, { cache: "no-store" });
        if (!response.ok) throw Error("Unexpected response " + response.status);
        return Array.from(new Uint8Array(await response.arrayBuffer()));
      }, url + file);
      assert.deepEqual(Buffer.from(bytes), readFileSync(root + "/" + (file || "index.html")), file);
    }
    assert.deepEqual([...seen].sort(), files.sort());
    await page.close();
    console.log({ width, scans, replays, errors });
  }
  assert.deepEqual(errors, []);
  console.log(JSON.stringify({ version: browser.version(), scans, replays, files, errors }));
} finally {
  await browser.close();
  server.close();
}
