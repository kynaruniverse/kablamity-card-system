/* Smoke tests for Kablamity Card Studio. Run: npm install && npm test */
const { chromium, devices } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ttf": "font/ttf" };

function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const p = path.join(ROOT, decodeURIComponent(req.url.split("?")[0]).replace(/\/$/, "/index.html"));
      if (!p.startsWith(ROOT) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end("nope"); }
      res.writeHead(200, { "Content-Type": TYPES[path.extname(p)] || "application/octet-stream" });
      fs.createReadStream(p).pipe(res);
    }).listen(0, "127.0.0.1", () => resolve(server));
  });
}

const results = [];
async function test(name, fn) {
  try { await fn(); results.push([true, name]); console.log("PASS", name); }
  catch (e) { results.push([false, name, e.message]); console.log("FAIL", name, "-", e.message.split("\n")[0]); }
}
function assert(c, m) { if (!c) throw new Error(m || "assertion failed"); }

(async () => {
  const server = await serve();
  const url = "http://127.0.0.1:" + server.address().port + "/index.html";
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ ...devices["iPhone 13"], serviceWorkers: "allow" });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
  page.on("requestfailed", (r) => errors.push("requestfailed: " + r.url()));

  await page.goto(url);
  await page.waitForSelector("#stage .card", { timeout: 8000 });

  await test("loads with no console or page errors", async () => { await page.waitForTimeout(500); assert(errors.length === 0, errors.join(" | ")); });
  await test("roster has 50 cards", async () => { assert((await page.locator("#cardsel option").count()) === 50); });
  await test("next / previous card buttons work", async () => {
    const before = await page.locator("#stage .title").textContent();
    await page.click("#nx"); await page.waitForTimeout(150);
    const after = await page.locator("#stage .title").textContent();
    assert(before !== after, "title did not change");
    await page.click("#pv");
  });
  await test("tapping the card title opens the Info tab and focuses the name field", async () => {
    await page.tap("#stage .title"); await page.waitForTimeout(300);
    const focused = await page.evaluate(() => document.activeElement && document.activeElement.id);
    assert(focused === "f_name", "focused element was " + focused);
  });
  await test("editing the name updates the card", async () => {
    await page.fill("#f_name", "Test Name Zed"); await page.waitForTimeout(300);
    assert((await page.locator("#stage .title").textContent()).includes("Test Name Zed"));
  });
  await test("edits survive a reload", async () => {
    await page.waitForTimeout(600); await page.reload(); await page.waitForSelector("#stage .card");
    const names = await page.locator("#cardsel option").allInnerTexts();
    assert(names.some((n) => n.includes("Test Name Zed")), "edited name missing after reload");
  });
  await test("artwork upload shows on the card and survives reload (IndexedDB)", async () => {
    const jpg = path.join(ROOT, "assets", "img1.jpg");
    await page.setInputFiles("#f_img", jpg); await page.waitForTimeout(1200);
    assert((await page.locator("#stage .artl img").count()) > 0, "no art image on card");
    await page.reload(); await page.waitForSelector("#stage .card"); await page.waitForTimeout(500);
    assert((await page.locator("#stage .artl img").count()) > 0, "art lost after reload");
  });
  await test("rarity buttons change the card", async () => {
    await page.locator("#rar button").nth(4).click(); await page.waitForTimeout(200);
    assert(await page.locator("#stage .card.legendary").count() === 1, "legendary class missing");
  });
  await test("PNG export renders without error (via the phone Studio tools menu)", async () => {
    await page.locator('[data-studio="more"]').first().click(); await page.waitForTimeout(300);
    await page.locator('#studio-mobile-menu [data-studio="export"]').click(); await page.waitForTimeout(3500);
    const msgText = await page.evaluate(() => [].map.call(document.querySelectorAll("[data-studio-status], #msg"), (n) => n.textContent).join(" "));
    assert(!/couldn|failed|error/i.test(msgText), "export message: " + msgText);
    const shown = await page.evaluate(() => { const m = document.getElementById("md"); return !m.hidden && !!m.querySelector("img"); });
    assert(shown, "no exported image was shown");
  });
  await test("manifest and service worker are valid", async () => {
    const m = await page.evaluate(() => fetch("manifest.webmanifest").then((r) => r.json()));
    assert(m.icons && m.icons.length === 2, "manifest icons missing");
    const reg = await page.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return !!r; });
    assert(reg, "service worker not registered");
  });
  await test("opens offline after the first visit", async () => {
    await page.reload(); await page.waitForSelector("#stage .card"); await page.waitForTimeout(800);
    await ctx.setOffline(true);
    await page.reload(); await page.waitForSelector("#stage .card", { timeout: 8000 });
    await ctx.setOffline(false);
  });
  await test("no sideways scrolling on a phone", async () => {
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert(over <= 1, "page is " + over + "px wider than the screen");
  });
  await test("no new errors after all interactions", async () => { assert(errors.length === 0, errors.join(" | ")); });

  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: false });
  await browser.close(); server.close();
  const failed = results.filter((r) => !r[0]);
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " passed");
  process.exit(failed.length ? 1 : 0);
})();
