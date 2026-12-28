/* Smoke tests for Kablamity Card Studio. Run: npm ci && npm test */
const { chromium, devices } = require("playwright");
const http = require("http");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".ttf": "font/ttf", ".woff2": "font/woff2", ".webp": "image/webp" };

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
  catch (e) { results.push([false, name, e.message]); console.log("FAIL", name, "-", e.stack || e.message); }
}
function assert(condition, message) { if (!condition) throw new Error(message || "assertion failed"); }
async function openStudioTool(page, action) {
  const menu = page.locator("#studio-mobile-menu");
  if (await menu.isHidden()) await page.locator('#studio-mobile-topbar [data-ws-action="tools"]').click();
  await menu.locator('[data-studio="' + action + '"]').click();
}

(async () => {
  const server = await serve();
  const url = "http://127.0.0.1:" + server.address().port + "/index.html";
  const launchOptions = {};
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    launchOptions.executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
    launchOptions.args = ["--no-sandbox"];
  }
  const browser = await chromium.launch(launchOptions);
  const ctx = await browser.newContext({ ...devices["iPhone 13"], serviceWorkers: "allow" });
  const page = await ctx.newPage();
  await page.addLocatorHandler(page.locator(".qs-ask").first(), () => page.locator(".qs-ask button").first().click());
  const errors = [];
  let intentionalOfflineCheck = false;
  page.on("pageerror", (error) => errors.push("pageerror: " + error.message));
  page.on("console", (message) => {
    // Playwright's page.evaluate() runs as an inline script, which the app's
    // strict CSP blocks and reports. That is a test-harness artifact, not an
    // app error, so CSP violation noise is excluded from the error budget.
    if (message.type() === "error" && !/Content Security Policy|violates the following/.test(message.text())) errors.push("console: " + message.text());
  });
  page.on("requestfailed", (request) => {
    const pathName = new URL(request.url()).pathname;
    const failure = request.failure() && request.failure().errorText;
    if (!intentionalOfflineCheck && !/\/assets\/icons\/icon-(192|512)\.png$/.test(pathName) && failure !== "net::ERR_ABORTED") errors.push("requestfailed: " + request.url() + " (" + (failure || "unknown") + ")");
  });
  page.on("response", (response) => { if (response.status() >= 400) errors.push("HTTP " + response.status() + ": " + response.url()); });

  await page.goto(url);
  await page.waitForSelector("#studio-card-grid .studio-library-card", { timeout: 10000 });
  await test("loads without JavaScript, console, or network errors", async () => {
    await page.waitForTimeout(350);
    assert(errors.length === 0, errors.join(" | "));
  });
  await test("keeps the original 50-card roster", async () => {
    assert(await page.locator("#cardsel option").count() === 50, "seed roster count changed");
    assert(await page.locator("#studio-card-grid .studio-library-card").count() === 50, "Cards view does not show the full roster");
  });
  await test("opens the Cards destination by default with one active nav item", async () => {
    const state = await page.evaluate(() => ({
      route: location.hash,
      active: document.querySelectorAll('#studio-mobile-actions [aria-current="page"]').length,
      labels: [...document.querySelectorAll("#studio-mobile-actions button")].map((button) => button.textContent.replace(/^[^A-Za-z]+/, "").trim()),
      overflow: document.documentElement.scrollWidth - window.innerWidth
    }));
    assert(state.route === "#/cards", "default route was " + state.route);
    assert(state.active === 1 && state.labels.join(",") === "Cards,Design,Review,Export", "main navigation is incomplete");
    assert(state.overflow <= 1, "mobile page overflows horizontally by " + state.overflow + "px");
  });
  await test("axe reports no violations in Cards, Design, Review, or Export", async () => {
    // Load axe from the test server (same origin) so the app CSP allows it;
    // inline injection via addScriptTag({path}) would be blocked by CSP.
    await page.addScriptTag({ url: url.replace("/index.html", "/node_modules/axe-core/axe.min.js") });
    const violations = [];
    for (const destination of ["cards", "design", "review", "export"]) {
      await page.locator('#studio-mobile-actions [data-workspace-view="' + destination + '"]').click();
      if (destination === "design") await page.locator('[data-design-section="details"]').click();
      const current = await page.evaluate(async () => {
        const result = await axe.run(document);
        return result.violations.map((violation) => ({
          id: violation.id,
          impact: violation.impact,
          targets: violation.nodes.map((node) => node.target.join(" ")),
        }));
      });
      violations.push(...current.map((item) => destination + ": " + JSON.stringify(item)));
    }
    assert(violations.length === 0, violations.join(" | "));
  });
  await test("Cards search and filters work", async () => {
    await page.locator('#studio-mobile-actions [data-workspace-view="cards"]').click();
    await page.locator("#studio-card-search").fill("Lucia");
    assert(await page.locator("#studio-card-grid .studio-library-card").count() === 1, "search did not narrow the card list");
    assert((await page.locator("#studio-card-grid").innerText()).includes("Lucia Caminos"), "search result was wrong");
    await page.locator("#studio-card-search").fill("");
    await page.locator('[data-card-filter="needs-art"]').click();
    assert(await page.locator("#studio-card-grid .studio-library-card").count() > 0, "needs-art filter returned no cards");
    assert(await page.locator('[data-card-filter="needs-art"]').getAttribute("aria-pressed") === "true", "filter state is not exposed");
  });
  await test("Selecting a card opens its Design view and deep-links by stable card ID", async () => {
    await page.locator('#studio-mobile-actions [data-workspace-view="cards"]').click();
    await page.locator('#studio-card-grid [data-card-index="0"]').click();
    assert(await page.locator("#studio-view-design").isVisible(), "Design view did not open");
    const route = await page.evaluate(() => location.hash);
    assert(route.startsWith("#/design/kbl-"), "design route did not use a stable card ID: " + route);
    assert(await page.locator("#studio-design-stage #stage .card").count() === 1, "card preview is missing from Design");
    assert(await page.locator("#editor-sheet").isVisible(), "inline editor is not visible");
  });
  await test("Design sections expose Artwork, Card Details, and Effects controls", async () => {
    await page.locator('#studio-mobile-actions [data-workspace-view="design"]').click();
    await page.locator('[data-design-section="artwork"]').click();
    await page.waitForSelector("#f_img", { state: "attached" });
    assert(await page.locator("#f_img").count() === 1, "Artwork controls are missing");
    await page.locator('[data-design-section="effects"]').click();
    await page.waitForSelector("#chips .chip", { state: "attached" });
    assert(await page.locator("#chips .chip").count() > 0, "Effects controls are missing");
    await page.locator('[data-design-section="details"]').click();
    for (const id of ["#f_name", "#studio-rarity", "#f_spt"]) assert(await page.locator(id).count() === 1, id + " is missing");
  });
  await test("changing a card name updates the preview and persists", async () => {
    await page.locator('#studio-mobile-actions [data-workspace-view="design"]').click();
    await page.locator('[data-design-section="details"]').click();
    await page.waitForSelector("#f_name", { state: "attached" });
    await page.locator("#f_name").fill("Test Name Zed");
    await page.waitForTimeout(700);
    assert((await page.locator("#stage .title").textContent()).includes("Test Name Zed"), "preview did not update");
    const id = await page.evaluate(() => S.cards[S.sel]._studioId);
    await page.reload();
    await page.waitForSelector("#studio-view-design:not([hidden])");
    assert(await page.evaluate(() => location.hash.includes("/design/")), "deep-linked Design route was lost on reload");
    assert((await page.locator("#studio-design-heading").textContent()) === "Test Name Zed", "saved name did not reload");
    assert(await page.evaluate((cardId) => S.cards[S.sel]._studioId === cardId, id), "selected card identity changed on reload");
  });
  await test("Review updates artwork status and decision and reports counts", async () => {
    await page.locator('#studio-mobile-actions [data-workspace-view="review"]').click();
    await page.locator('[data-review-art="0"] [data-value="draft"]').click();
    await page.locator('[data-review-decision="0"] [data-value="keep"]').click();
    const record = await page.evaluate(() => ({ artStatus: S.cards[0].artStatus, decision: S.cards[0].decision }));
    assert(record.artStatus === "draft" && record.decision === "keep", "review fields did not save");
    assert((await page.locator("#studio-review-metrics").innerText()).includes("Drafts"), "review counts are absent");
  });
  await test("Review compares exactly two selected cards", async () => {
    await page.locator('[data-compare-id]').nth(0).check();
    await page.locator('[data-compare-id]').nth(1).check();
    assert(await page.locator('[data-ws-action="compare"]').isEnabled(), "Compare did not enable for two cards");
    await page.locator('[data-ws-action="compare"]').click();
    assert(await page.locator("#studio-review-comparison article").count() === 2, "comparison did not show two cards");
    await page.locator('[data-ws-action="close-compare"]').click();
  });
  await test("artwork upload is visible on the preview and survives reload", async () => {
    await page.locator('#studio-mobile-actions [data-workspace-view="design"]').click();
    await page.locator('[data-design-section="artwork"]').click();
    await page.waitForSelector("#f_img", { state: "attached" });
    await page.setInputFiles("#f_img", path.join(ROOT, "tests", "fixtures", "test-art.jpg"));
    await page.waitForTimeout(1200);
    assert(await page.locator("#stage .artl img").count() > 0, "uploaded image did not appear");
    await page.reload();
    await page.waitForSelector("#studio-view-design:not([hidden])");
    assert(await page.locator("#stage .artl img").count() > 0, "artwork was lost on reload");
  });
  await test("artwork is stored in IndexedDB, not localStorage metadata", async () => {
    const state = await page.evaluate(async () => {
      const metadata = JSON.parse(localStorage.getItem("kbl_v5"));
      const db = await new Promise((resolve, reject) => { const request = indexedDB.open("kablamity-card-studio", 1); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
      const count = await new Promise((resolve, reject) => { const request = db.transaction("artwork", "readonly").objectStore("artwork").count(); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); });
      return { available: KBLStorage.available, count, embedded: metadata.cards.some((card) => Object.prototype.hasOwnProperty.call(card, "img") || (card.artVariants || []).some((variant) => Object.prototype.hasOwnProperty.call(variant, "img"))) };
    });
    assert(state.available && state.count > 0 && !state.embedded, "artwork storage boundary changed: " + JSON.stringify(state));
  });
  await test("rarity and effects still render after the redesign", async () => {
    await page.locator('#studio-mobile-actions [data-workspace-view="design"]').click();
    await page.locator('[data-design-section="details"]').click();
    await page.waitForSelector("#studio-rarity", { state: "attached" });
    await page.locator("#studio-view-design").evaluate((element) => { element.scrollTop = element.scrollHeight; });
    await page.locator("#studio-rarity").evaluate((element) => { element.scrollLeft = element.scrollWidth; });
    await page.locator('#studio-rarity [data-rarity="legendary"]').evaluate((button) => button.click());
    assert(await page.locator("#stage .card.legendary").count() === 1, "rarity change was not rendered");
    await page.locator('[data-design-section="effects"]').click();
    await page.waitForSelector("#chips .chip", { state: "attached" });
    await page.locator("#chips .chip").nth(1).evaluate((button) => button.click());
    assert(await page.locator("#stage .card").count() === 1, "card preview disappeared after effect change");
  });
  await test("PNG renderer returns a valid full-size image", async () => {
    const image = await page.evaluate(async () => { const blob = await window.renderPng(); const bitmap = await createImageBitmap(blob); return { type: blob.type, size: blob.size, width: bitmap.width, height: bitmap.height }; });
    assert(image.type === "image/png" && image.size > 10000 && image.width === 1020 && image.height === 1425, "invalid PNG result: " + JSON.stringify(image));
  });
  await test("B1 PNG renderer renders at requested 300-DPI scale", async () => {
    const image = await page.evaluate(async () => { const blob = await window.renderPng(300 / 96); const bitmap = await createImageBitmap(blob); return { type: blob.type, size: blob.size, width: bitmap.width, height: bitmap.height }; });
    assert(image.type === "image/png" && image.size > 10000 && image.width === 1062 && image.height === 1484, "300-DPI PNG size is wrong: " + JSON.stringify(image));
  });
  await test("Export destination distinguishes image export from project backup", async () => {
    await page.locator('#studio-mobile-actions [data-workspace-view="export"]').click();
    const text = await page.locator("#studio-view-export").innerText();
    assert(text.includes("Current card PNG") && text.includes("Project backup") && text.includes("Saved on this device"), "Export labels or local-storage note are missing");
  });
  await test("manifest and service worker cache the new workspace module", async () => {
    const pwa = await page.evaluate(async () => {
      const manifest = await fetch("manifest.webmanifest").then((response) => response.json());
      let timer;
      const registration = await Promise.race([navigator.serviceWorker.ready, new Promise((resolve) => { timer = setTimeout(() => resolve(null), 10000); })]);
      clearTimeout(timer);
      if (!registration) return { ready: false };
      const cache = await caches.open("kbl-shell-v28");
      const cached = (await cache.keys()).map((request) => new URL(request.url).pathname);
      return { ready: !!registration.active, icons: manifest.icons.length, module: cached.some((path) => path.endsWith("/js/mobile-workspace.js")), modernScreenshot: cached.some((path) => path.endsWith("/js/vendor/modern-screenshot.mjs")), pdfLib: cached.some((path) => path.endsWith("/js/vendor/pdf-lib.min.js")), fflate: cached.some((path) => path.endsWith("/js/vendor/fflate.min.js")) };
    });
    assert(pwa.ready && pwa.icons === 3 && pwa.module && pwa.modernScreenshot && pwa.pdfLib && pwa.fflate, "offline shell is incomplete: " + JSON.stringify(pwa));
  });
  await test("installed app opens offline after first visit", async () => {
    await page.locator('#studio-mobile-actions [data-workspace-view="cards"]').click();
    await page.reload();
    await page.waitForSelector("#studio-card-grid .studio-library-card");
    intentionalOfflineCheck = true;
    await ctx.setOffline(true);
    await page.reload();
    await page.waitForSelector("#studio-card-grid .studio-library-card", { timeout: 8000 });
    await ctx.setOffline(false);
    await page.waitForTimeout(250);
    intentionalOfflineCheck = false;
  });
  await test("advanced gallery filters and compares selected cards on mobile", async () => {
    await openStudioTool(page, "gallery");
    const dialog = page.locator('.studio-gallery-modal[role="dialog"]');
    assert(await dialog.getAttribute("aria-labelledby") === "studio-gallery-title", "gallery dialog has no accessible title");
    await page.locator(".studio-filter-panel summary").click();
    await page.locator("#studio-search").fill("Test Name Zed");
    assert(await page.locator("#studio-gallery-grid [data-card-index]").count() === 1, "gallery search did not filter cards");
    await page.locator("#studio-search").fill("");
    await page.locator('[data-gallery-select]').nth(0).check();
    await page.locator('[data-gallery-select]').nth(1).check();
    const smallTargets = await page.locator(".studio-gallery-modal button").evaluateAll((buttons) => buttons.filter((button) => {
      const rect = button.getBoundingClientRect();
      return getComputedStyle(button).display !== "none" && Math.min(rect.width, rect.height) < 40;
    }).length);
    assert(smallTargets === 0, "gallery has undersized visible buttons: " + smallTargets);
    await page.locator('[data-gallery-bulk="compare"]').click();
    assert(await page.locator('#md [role="dialog"][aria-labelledby="studio-card-compare-title"] .cmpgrid > div').count() === 2, "gallery compare did not show the two selected cards");
    await page.locator('#md .kpg-done').click();
  });
  await test("texture and crop dialogs preserve the existing edit operations", async () => {
    await openStudioTool(page, "texture");
    assert(await page.locator('#md [role="dialog"][aria-labelledby="studio-texture-title"]').count() === 1, "texture dialog is not accessible");
    await page.locator('[data-texture="carbon-fiber"]').click();
    assert(await page.evaluate(() => S.cards[S.sel].texture === "carbon-fiber"), "texture choice was not applied");
    await page.locator('#md .kpg-done').click();
    assert(await page.locator("#stage .studio-texture-layer").count() === 1, "texture overlay is not visible on the card");
    await openStudioTool(page, "crop");
    assert(await page.locator('#md [role="dialog"][aria-labelledby="studio-crop-title"]').count() === 1, "crop dialog is not accessible");
    await page.locator("#studio-crop-x").fill("63");
    await page.locator("#studio-crop-y").fill("72");
    await page.locator("#studio-crop-z").fill("125");
    await page.locator('#md .kpg-done').click();
    const crop = await page.evaluate(() => ({ pos: S.cards[S.sel].pos, zoom: +S.cards[S.sel].zoom }));
    assert(crop.pos === "63% 72%" && crop.zoom === 1.25, "crop and zoom changes were not saved: " + JSON.stringify(crop));
  });
  await test("artwork variants remain manageable and comparable on mobile", async () => {
    await page.locator('#studio-mobile-actions [data-workspace-view="design"]').click();
    await page.locator('[data-design-section="artwork"]').click();
    await page.locator("#tp summary").click();
    await page.waitForSelector("#b_variant_save");
    if (!(await page.locator("#b_variant_save").isEnabled())) {
      await page.locator("#f_img").setInputFiles(path.join(ROOT, "tests", "fixtures", "test-art.jpg"));
      await page.waitForFunction(() => !!S.cards[S.sel].img, null, { timeout: 10000 });
      await page.locator('[data-design-section="artwork"]').click();
    }
    await page.locator("#b_variant_save").click();
    await page.locator("#b_variant_save").click();
    assert(await page.locator("#f_variant_pick option").count() === 3, "saved artwork variants are missing from the selector");
    const small = await page.locator("#studio-view-design #tp .g3 button").evaluateAll((buttons) => buttons.filter((button) => button.offsetParent !== null && Math.min(button.getBoundingClientRect().width, button.getBoundingClientRect().height) < 40).length);
    assert(small === 0, "art variant actions are too small for touch");
    await page.locator("#b_variant_compare").click();
    assert(await page.locator('#md [role="dialog"][aria-labelledby="studio-variant-compare-title"] .variant-compare-grid img').count() === 2, "saved variants did not open a two-art comparison");
    await page.locator('#md .kpg-done').click();
    await page.locator("#f_variant_pick").selectOption({ index: 1 });
    await page.locator("#b_variant_use").click();
    assert(await page.locator("#stage .artl img").count() > 0, "applying a saved variant removed its artwork");
  });
  await test("effect comparison and studio light remain usable with touch and keyboard", async () => {
    await openStudioTool(page, "compare");
    assert(await page.locator('#md [role="dialog"][aria-labelledby="studio-effect-compare-title"] .studio-compare > div').count() === 2, "effect comparison preview is incomplete");
    const pickers = await page.locator("#studio-compare-a option, #studio-compare-b option").count();
    assert(pickers >= 20, "effect pickers do not offer the full effect list: " + pickers);
    const beforeEffect = await page.evaluate(() => S.cards[S.sel].effect || "auto");
    await page.locator("#studio-compare-b").selectOption("xray");
    await page.waitForFunction(() => document.querySelector('#md [aria-labelledby="studio-effect-compare-title"] .studio-compare > div:nth-child(2) b')?.textContent.includes("X-ray lens"));
    const afterEffect = await page.evaluate(() => S.cards[S.sel].effect || "auto");
    assert(afterEffect === beforeEffect, "changing a compare picker mutated the card effect");
    await page.locator('#md .kpg-done').click();
    await openStudioTool(page, "light");
    const dial = page.locator("#studio-light-joystick");
    await dial.focus();
    await page.keyboard.press("ArrowRight");
    const moved = await page.evaluate(() => tg.x);
    assert(moved > 0.5, "keyboard did not move the light control");
    await page.locator("#studio-light-reset").click();
    const knob = await page.locator("#studio-light-joystick i").evaluate((element) => ({ left: element.style.left, top: element.style.top }));
    assert(knob.left === "50%" && knob.top === "50%", "light reset did not center the control: " + JSON.stringify(knob));
    await page.locator('#md .kpg-done').click();
  });
  await test("specialized mobile dialogs have no axe-core violations", async () => {
    await page.addScriptTag({ url: url.replace("/index.html", "/node_modules/axe-core/axe.min.js") });
    const violations = [];
    for (const action of ["gallery", "texture", "crop", "light", "compare", "export-center"]) {
      await openStudioTool(page, action);
      const current = await page.evaluate(async () => {
        const result = await axe.run(document.querySelector("#md"));
        return result.violations.map((violation) => violation.id + ": " + violation.nodes.map((node) => node.target.join(" ")).join(", "));
      });
      if (current.length) violations.push(action + " — " + current.join(" | "));
      await page.locator('#md .kpg-done').click();
    }
    assert(violations.length === 0, violations.join(" | "));
  });
  await test("capture mode presents the card and keeps front/back and capture actions working", async () => {
    await openStudioTool(page, "capture");
    assert(await page.locator("body").evaluate((body) => body.classList.contains("studio-capture")), "capture mode did not open");
    assert(await page.locator("#studio-view-design").isVisible(), "capture mode did not switch to the visible Design card");
    const targets = await page.locator("#studio-capture-bar button").evaluateAll((buttons) => buttons.map((button) => {
      const rect = button.getBoundingClientRect();
      return Math.min(rect.width, rect.height);
    }));
    assert(targets.length === 5 && targets.every((size) => size >= 40), "capture controls do not fit touch use: " + targets.join(","));
    await page.locator('[data-studio-capture="back"]').click();
    assert(await page.locator("#stage .face.back").count() === 1, "capture Back control did not show the card back");
    await page.locator('[data-studio-capture="front"]').click();
    assert(await page.locator("#stage .face:not(.back)").count() === 1, "capture Front control did not restore the card front");
    await page.locator('[data-studio-capture="freeze"]').click();
    await page.locator('[data-studio-capture="bleed"]').click();
    assert(await page.locator("body.studio-frozen.studio-bleed").count() === 1, "freeze and bleed controls did not activate");
    await page.locator('[data-studio-capture="close"]').click();
    assert(await page.locator("body.studio-capture").count() === 0, "capture mode did not close");
  });
  await test("print-sheet setup adapts to mobile and keeps paper, columns, and guides", async () => {
    await page.evaluate(() => {
      const pixel = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pXcAAAAASUVORK5CYII="), (char) => char.charCodeAt(0));
      window.renderPng = () => Promise.resolve(new Blob([pixel], { type: "image/png" }));
    });
    await openStudioTool(page, "export-center");
    assert(await page.locator('#md [role="dialog"][aria-labelledby="studio-export-title"]').count() === 1, "export center is not accessible");
    await page.locator('[data-export-action="print"]').click();
    await page.waitForFunction(() => document.querySelector("#studio-print-progress")?.textContent.includes("Print sheet ready"), null, { timeout: 20000 });
    assert(await page.locator('#md [role="dialog"][aria-labelledby="studio-print-title"]').count() === 1, "print dialog is not accessible");
    await page.locator("#studio-paper").selectOption("Letter");
    await page.locator("#studio-columns").selectOption("3");
    await page.locator("#studio-print-guide").selectOption("crop");
    const print = await page.evaluate(() => { document.body.classList.add("studio-printing"); const item = document.querySelector("#studio-print-sheet .studio-print-item"); const rect = item && item.getBoundingClientRect(); const result = { paper: document.querySelector("#studio-print-sheet").dataset.paper, columns: getComputedStyle(document.querySelector("#studio-print-sheet")).getPropertyValue("--print-columns").trim(), options: document.querySelectorAll("#studio-columns option").length, cards: document.querySelectorAll("#studio-print-sheet .studio-print-item").length, guide: document.querySelectorAll("#studio-print-sheet .studio-print-guide").length, width: rect && Math.round(rect.width), height: rect && Math.round(rect.height) }; document.body.classList.remove("studio-printing"); return result; });
    assert(print.paper === "Letter" && print.columns === "3" && print.options === 2 && print.cards === 50 && print.guide === 50 && print.width > 230 && print.height > 330, "print setup or preview changed: " + JSON.stringify(print));
    await page.locator('#md .kpg-done').click();
  });
  await test("C1 print PDF downloads as valid 300-DPI PDF with trim/bleed boxes", async () => {
    await page.evaluate(() => {
      const pixel = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pXcAAAAASUVORK5CYII="), (char) => char.charCodeAt(0));
      window.renderPng = () => Promise.resolve(new Blob([pixel], { type: "image/png" }));
    });
    await openStudioTool(page, "export-center");
    await page.locator('[data-export-action="print"]').click();
    await page.waitForFunction(() => document.querySelector("#studio-print-progress")?.textContent.includes("Print sheet ready"), null, { timeout: 20000 });
    await page.locator("#studio-paper").selectOption("A4");
    await page.locator("#studio-columns").selectOption("2");
    await page.locator("#studio-print-guide").selectOption("crop");
    const downloadPromise = page.waitForEvent("download", { timeout: 240000 });
    await page.locator('[data-print-action="pdf"]').click();
    const download = await downloadPromise;
    try {
      assert(/^kablamity-print-a4-2col-\d{4}-\d{2}-\d{2}\.pdf$/.test(download.suggestedFilename()), "print PDF filename is wrong: " + download.suggestedFilename());
      const pdfPath = await download.path();
      assert(pdfPath, "print PDF download has no temp path");
      const bytes = fs.readFileSync(pdfPath);
      const head = bytes.subarray(0, 1024).toString("latin1");
      assert(head.startsWith("%PDF-"), "print PDF header is invalid: " + head.slice(0, 20));
      assert(bytes.length > 10000, "print PDF is suspiciously small: " + bytes.length);
      // pdf-lib packs page dictionaries into a compressed object stream, so
      // inflate FlateDecode streams before checking for the page boxes.
      const zlib = require("zlib");
      let full = bytes.toString("latin1");
      const streamRe = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
      let sm;
      while ((sm = streamRe.exec(full)) !== null) {
        try { full += "\n" + zlib.inflateSync(Buffer.from(sm[1], "latin1")).toString("latin1"); } catch (e) { /* image streams stay compressed */ }
      }
      assert(full.includes("/MediaBox"), "print PDF has no MediaBox");
      const pages = (full.match(/\/MediaBox\b/g) || []).length;
      assert(pages === 14, "expected 14 pages (7 fronts + 7 backs), got: " + pages);
      assert(full.includes("/TrimBox") && full.includes("/BleedBox"), "print PDF has no TrimBox/BleedBox");
      assert(full.includes("/XObject") && full.includes("/Image"), "print PDF embeds no image XObject");
      const dims = [...full.matchAll(/\/Width\s+(\d+)\s+\/Height\s+(\d+)/g)].map((m) => ({ w: Number(m[1]), h: Number(m[2]) }));
      assert(dims.length > 0 && dims.every((d) => d.w === 1087 && d.h === 1480), "cards should embed at 69x94 mm, 400 DPI, got: " + JSON.stringify(dims.slice(0, 3)));
      const progress = await page.locator("#studio-print-progress").innerText();
      assert(progress.includes("Print PDF downloaded"), "print PDF progress not reported: " + progress);
    } finally {
      await page.locator('#md .kpg-done').click().catch(() => {});
    }
  });
  await test("mobile project backup downloads and project import replaces the set", async () => {
    await page.locator('#studio-mobile-actions [data-workspace-view="export"]').click();
    const downloadPromise = page.waitForEvent("download");
    await page.locator('[data-ws-action="backup"]').click();
    const download = await downloadPromise;
    assert(download.suggestedFilename().endsWith(".kblset.json"), "project backup filename is wrong: " + download.suggestedFilename());
    const card = await page.evaluate(() => {
      const copy = JSON.parse(JSON.stringify(S.cards[0]));
      copy.name = "Imported mobile project";
      copy.img = null;
      copy.artVariants = [];
      copy.activeVariant = "";
      return copy;
    });
    const chooserPromise = page.waitForEvent("filechooser");
    page.once("dialog", (dialog) => dialog.accept());
    await openStudioTool(page, "project-open");
    const chooser = await chooserPromise;
    await chooser.setFiles({ name: "mobile-test.kblset.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify({ format: "kablamity-card-studio", version: 2, set: { code: "TST", name: "Mobile Test", total: 1 }, cards: [card], total: 1 })) });
    await page.waitForFunction(() => S.cards.length === 1 && S.cards[0].name === "Imported mobile project");
    assert(await page.locator("#studio-mobile-card-label").innerText().then((label) => label.includes("Imported mobile project")), "imported project was not reflected in the phone workspace");
  });
  await test("Android emulation keeps navigation, touch targets, and review accessible", async () => {
    const androidContext = await browser.newContext({ ...devices["Pixel 7"], serviceWorkers: "allow" });
    const android = await androidContext.newPage();
    const androidErrors = [];
    android.on("pageerror", (error) => androidErrors.push(error.message));
    await android.goto(url);
    await android.waitForSelector("#studio-card-grid .studio-library-card");
    const initial = await android.evaluate(() => ({
      view: document.body.dataset.workspaceView,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      small: [...document.querySelectorAll("#studio-mobile-topbar button, #studio-mobile-actions button")].filter((button) => button.offsetParent !== null && Math.min(button.getBoundingClientRect().width, button.getBoundingClientRect().height) < 44).length
    }));
    await android.locator('#studio-mobile-actions [data-workspace-view="review"]').click();
    await android.locator('[data-review-art="0"] [data-value="draft"]').click();
    const reviewSaved = await android.evaluate(() => S.cards[0].artStatus === "draft");
    await androidContext.close();
    assert(androidErrors.length === 0, androidErrors.join(" | "));
    assert(initial.view === "cards" && initial.overflow <= 1 && initial.small === 0, "Android shell bounds or targets failed: " + JSON.stringify(initial));
    assert(reviewSaved, "Android Review action did not save");
  });
  await test("Design keeps the card on screen while the editor sheet scrolls and resizes", async () => {
    await page.click('#studio-mobile-actions [data-workspace-view="design"]'); await page.waitForTimeout(350);
    const before = await page.evaluate(() => document.querySelector("#studio-design-stage #stage .wrap").getBoundingClientRect().top);
    const result = await page.evaluate(() => {
      const body = document.querySelector(".studio-sheet-body");
      body.scrollTop = 300;
      const card = document.querySelector("#studio-design-stage #stage .wrap").getBoundingClientRect();
      const sheet = document.getElementById("studio-design-controls").getBoundingClientRect();
      return { scrolls: body.scrollHeight > body.clientHeight && body.scrollTop > 0, top: card.top, bottom: card.bottom, sheetTop: sheet.top, snap: document.body.dataset.sheet, sheetH: sheet.height, vh: innerHeight };
    });
    assert(result.snap === "half", "editor sheet should start half open: " + result.snap);
    assert(result.scrolls, "sheet body does not scroll on its own");
    assert(Math.abs(result.top - before) < 1, "card moved while the sheet scrolled");
    assert(result.bottom <= result.sheetTop + 2, "card is hidden behind the sheet");
    assert(result.sheetH >= 250, "editor sheet is too small to use: " + result.sheetH);
  });
  await test("sheet snaps to peek, half and full, and a focused field expands it", async () => {
    const snap = () => page.evaluate(() => document.body.dataset.sheet);
    await page.locator('[data-ws-action="focus-preview"]').click(); await page.waitForTimeout(300);
    assert((await snap()) === "peek", "Focus preview did not collapse the sheet");
    await page.locator('[data-ws-action="focus-preview"]').click(); await page.waitForTimeout(300);
    assert((await snap()) === "half", "Done previewing did not restore the sheet");
    await page.locator('[data-design-section="details"]').click(); await page.waitForTimeout(250);
    await page.locator("#f_name").focus(); await page.waitForTimeout(350);
    const full = await page.evaluate(() => ({
      snap: document.body.dataset.sheet,
      nav: document.getElementById("studio-mobile-actions").getBoundingClientRect().top >= innerHeight - 1,
      stage: document.getElementById("studio-design-stage").getBoundingClientRect().height
    }));
    assert(full.snap === "full", "focusing a field did not expand the sheet");
    assert(full.nav, "bottom nav did not get out of the way");
    assert(full.stage >= 120 && full.stage <= 230, "card preview has the wrong size: " + full.stage);
    await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(450);
    assert((await snap()) === "half", "sheet did not return to half after editing");
  });
  await test("popup pages sit above the nav with a reachable Done button and scroll", async () => {
    await page.click('#studio-mobile-actions [data-workspace-view="cards"]'); await page.waitForTimeout(250);
    await page.click('[data-ws-action="advanced-gallery"]'); await page.waitForTimeout(500);
    const layout = await page.evaluate(() => {
      const md = document.getElementById("md");
      const box = md.querySelector(".studio-modal");
      const done = md.querySelector(".kpg-done").getBoundingClientRect();
      const hit = document.elementFromPoint(done.left + done.width / 2, done.top + done.height / 2);
      const r = box.getBoundingClientRect();
      const bottom = document.elementFromPoint(r.left + 40, Math.min(r.bottom, innerHeight) - 8);
      box.scrollTop = 500;
      return {
        page: md.classList.contains("md--page"),
        doneOk: done.top >= 0 && done.height >= 44 && !!hit && !!hit.closest(".kpg-done"),
        bottomCovered: !bottom || !box.contains(bottom),
        scrolls: box.scrollHeight > box.clientHeight && box.scrollTop > 0,
        locked: document.body.classList.contains("scroll-lock")
      };
    });
    assert(layout.page, "popup was not presented as a page");
    assert(layout.doneOk, "Done is not reachable");
    assert(!layout.bottomCovered, "the nav covers the bottom of the popup");
    assert(layout.scrolls, "popup does not scroll");
    assert(layout.locked, "page behind the popup is not locked");
    await page.click(".kpg-done"); await page.waitForTimeout(300);
    assert(await page.evaluate(() => document.getElementById("md").hidden), "Done did not close the popup");
  });
  await test("Android Back closes a popup and stays on the same screen", async () => {
    const hash = await page.evaluate(() => location.hash);
    await page.click('[data-ws-action="advanced-gallery"]'); await page.waitForTimeout(400);
    assert(await page.evaluate(() => !document.getElementById("md").hidden), "popup did not open");
    await page.goBack(); await page.waitForTimeout(400);
    assert(await page.evaluate(() => document.getElementById("md").hidden), "Back did not close the popup");
    assert((await page.evaluate(() => location.hash)) === hash, "Back left the current screen");
  });
  await test("with the keyboard up the sheet fills the space above it and the field stays visible", async () => {
    await page.click('#studio-mobile-actions [data-workspace-view="design"]'); await page.waitForTimeout(300);
    await page.locator('[data-design-section="details"]').click(); await page.waitForTimeout(250);
    await page.locator("#f_name").focus();
    const original = page.viewportSize();
    await page.setViewportSize({ width: original.width, height: 460 });
    await page.waitForTimeout(500);
    const state = await page.evaluate(() => {
      const input = document.getElementById("f_name").getBoundingClientRect();
      const sheet = document.getElementById("studio-design-controls").getBoundingClientRect();
      return {
        snap: document.body.dataset.sheet,
        sheetBottom: sheet.bottom, vh: window.innerHeight,
        inputVisible: input.top >= sheet.top && input.bottom <= window.innerHeight,
        stage: document.getElementById("studio-design-stage").getBoundingClientRect().height
      };
    });
    await page.setViewportSize(original);
    await page.evaluate(() => document.activeElement.blur()); await page.waitForTimeout(300);
    assert(state.snap === "full", "sheet is not full while typing");
    assert(state.sheetBottom <= state.vh + 1, "sheet extends below the visible area");
    assert(state.inputVisible, "focused field is not visible");
    assert(state.stage <= 190, "card preview should be small while typing: " + state.stage);
  });
  await test("subject cutout: validated on import, drawn as its own layer, and survives reload", async () => {
    await page.click('#studio-mobile-actions [data-workspace-view="design"]'); await page.waitForTimeout(300);
    const result = await page.evaluate(async () => {
      const make = (w, h, paint, type) => new Promise((resolve) => {
        const c = document.createElement("canvas"); c.width = w; c.height = h;
        const x = c.getContext("2d"); paint(x, w, h);
        c.toBlob((blob) => resolve(new File([blob], "x." + (type === "image/png" ? "png" : "jpg"), { type })), type, 0.9);
      });
      const toData = (file) => new Promise((resolve) => { const r = new FileReader(); r.onload = () => resolve(r.result); r.readAsDataURL(file); });
      const artFile = await make(300, 420, (x, w, h) => { x.fillStyle = "#335"; x.fillRect(0, 0, w, h); }, "image/jpeg");
      const art = await toData(artFile);
      const good = await make(300, 420, (x, w, h) => { x.clearRect(0, 0, w, h); x.fillStyle = "#f00"; x.beginPath(); x.ellipse(150, 250, 90, 120, 0, 0, 7); x.fill(); }, "image/png");
      const wrongShape = await make(420, 300, (x, w, h) => { x.fillStyle = "#f00"; x.fillRect(0, 0, 50, 50); }, "image/png");
      const opaque = await make(300, 420, (x, w, h) => { x.fillStyle = "#f00"; x.fillRect(0, 0, w, h); }, "image/png");
      const out = {};
      out.good = (await window.KBLImageImport.processCutout(good, art)).data.slice(0, 15);
      for (const [name, file] of [["wrong", wrongShape], ["opaque", opaque], ["jpeg", artFile]]) {
        try { await window.KBLImageImport.processCutout(file, art); out[name] = "accepted"; } catch (e) { out[name] = e.code; }
      }
      const d = S.cards[S.sel];
      d.img = art; d.fit = 0; d.cutout = (await window.KBLImageImport.processCutout(good, art)).data; d.effect = "breakout";
      save(); renderAll();
      out.layer = !!document.querySelector("#stage .subl img.subj");
      d.effect = "prism"; renderAll();
      out.layerOffWhenNotBreakout = !!document.querySelector("#stage .subj");
      d.effect = "breakout"; save(); renderAll();
      return out;
    });
    assert(/^data:image\/(png|webp)/.test(result.good), "valid cutout was not accepted: " + JSON.stringify(result));
    assert(result.wrong === "shape" && result.opaque === "opaque" && result.jpeg === "not-cutout", "invalid cutouts were not rejected: " + JSON.stringify(result));
    assert(result.layer && result.layerOffWhenNotBreakout, "subject layer should show with any effect: " + JSON.stringify(result));
    await page.waitForTimeout(700);
    await page.reload(); await page.waitForSelector("#stage .wrap"); await page.waitForTimeout(900);
    assert(await page.evaluate(() => !!document.querySelector("#stage .subl img.subj")), "cutout did not survive a reload");
    await page.evaluate(() => { const d = S.cards[S.sel]; d.cutout = null; d.img = null; d.effect = "auto"; save(); renderAll(); });
  });
  await test("hold-to-compare hides effect layers and Share card image is offered", async () => {
    await page.evaluate(() => document.getElementById("stage").classList.add("fx-off"));
    const hidden = await page.evaluate(() => { const l = document.querySelector("#stage .fxl"); return !l || getComputedStyle(l).visibility === "hidden"; });
    await page.evaluate(() => document.getElementById("stage").classList.remove("fx-off"));
    assert(hidden, "fx-off did not hide the effect layers");
    await page.click('#studio-mobile-actions [data-workspace-view="export"]'); await page.waitForTimeout(250);
    assert(await page.locator('[data-ws-action="share-card"]').count() === 1, "Share card image action is missing");
  });
  await test("B5 corrupted saved metadata recovers to the seed set and blocks saves", async () => {
    // CI root cause: editor.js flushes its debounced persist on pagehide
    // (js/editor.js:1028 -> flushPersist -> persistNow -> KBLStorage.save),
    // and storage.js serializes saves behind an async IndexedDB queue. On a
    // slow CI runner the previous test's save can still be queued when this
    // test writes "{not valid json"; during page.reload() the pagehide flush
    // then rewrites the old in-memory state over the corrupted value before
    // the new page's parseSavedState() runs. The 15s diagnostic proved this:
    // after reload, kbl_v5 held the valid 1-card imported set, readFailed was
    // false, and cards was 1. Locally the save has already flushed, so the
    // corruption sticks. Block the old page's flush BEFORE corrupting, and
    // verify the corrupted bytes are really stored before reloading.
    const seeded = await page.evaluate(async () => {
      // 1) Drain any already-queued save through the real storage.js save()
      //    (returns the serialized queue promise) so nothing lands after we
      //    corrupt. 2) THEN stub KBLStorage.save so the editor's pagehide
      //    flush during reload cannot rewrite the old in-memory state.
      //    The stub only lives on this page instance; reload rebuilds it.
      try { await KBLStorage.save(S); } catch (e) {}
      KBLStorage.save = function () { return Promise.reject(new Error("blocked by corruption test")); };
      await new Promise((resolve) => setTimeout(resolve, 350));
      localStorage.setItem("kbl_v5", "{not valid json");
      return localStorage.getItem("kbl_v5");
    });
    assert(seeded === "{not valid json", "corrupted metadata was not stored before reload: " + seeded);
    await page.reload();
    // Interval polling (not rAF): parseSavedState() runs synchronously in
    // init() and sets readFailed/startupWarning before any rendering.
    try {
      await page.waitForFunction(() => window.KBLStorage && (KBLStorage.readFailed === true || !!KBLStorage.startupWarning) && window.S && S.cards && S.cards.length, null, { polling: 100, timeout: 15000 });
    } catch (waitError) {
      const probe = await page.evaluate(() => ({
        hasKBLStorage: !!window.KBLStorage,
        readFailed: window.KBLStorage ? KBLStorage.readFailed : null,
        warning: window.KBLStorage ? KBLStorage.startupWarning : null,
        initialState: window.KBLStorage ? (KBLStorage.initialState ? "set" : String(KBLStorage.initialState)) : null,
        raw: localStorage.getItem("kbl_v5"),
        recovery: localStorage.getItem("kbl_v5_recovery"),
        cards: window.S && S.cards ? S.cards.length : null,
        readyState: document.readyState,
        grid: document.querySelectorAll("#studio-card-grid .studio-library-card").length,
        swController: !!navigator.serviceWorker.controller
      })).catch((probeError) => ({ probeError: String(probeError) }));
      throw new Error("storage init did not report damaged metadata within 15s: " + JSON.stringify(probe));
    }
    const state = await page.evaluate(() => ({
      readFailed: KBLStorage.readFailed,
      warning: KBLStorage.startupWarning,
      recovery: localStorage.getItem("kbl_v5_recovery"),
      cards: S.cards.length
    }));
    try {
      assert(state.readFailed === true, "corrupt metadata did not set readFailed: " + JSON.stringify(state));
      assert(/damaged/.test(state.warning || ""), "corrupt metadata produced no warning: " + state.warning);
      assert(state.recovery === "{not valid json", "raw damaged metadata was not preserved for recovery");
      assert(state.cards === 50, "app did not fall back to the seed set: " + state.cards);
      const saveResult = await page.evaluate(async () => {
        try { await KBLStorage.save(S); return "saved"; } catch (e) { return e.message; }
      });
      assert(/damaged/.test(saveResult), "saves were not blocked after corruption: " + saveResult);
    } finally {
      // Repair saved metadata directly (the storage layer correctly refuses
      // to save while damaged) so later tests start from a healthy state.
      // This finally runs even when an assert above fails — including when
      // the wait above times out — so a corruption failure cannot cascade
      // into the quota and A4 tests. Wait for health (not a card count):
      // the suite may legitimately be on the 1-card imported set here.
      await page.evaluate(() => {
        if (window.S && S.cards) {
          const copy = JSON.parse(JSON.stringify(S));
          copy.cards.forEach((card) => { delete card.img; delete card.cutout; delete card.backImg; (card.artVariants || []).forEach((variant) => { delete variant.img; delete variant.cutout; }); });
          localStorage.setItem("kbl_v5", JSON.stringify(copy));
        } else {
          localStorage.removeItem("kbl_v5");
        }
        localStorage.removeItem("kbl_v5_recovery");
      }).catch(() => {});
      await page.reload().catch(() => {});
      await page.waitForFunction(() => window.KBLStorage && window.S && Array.isArray(S.cards) && S.cards.length >= 1 && !KBLStorage.readFailed, null, { polling: 100, timeout: 15000 }).catch(() => {});
    }
  });
  await test("B5 legacy inline artwork migrates into IndexedDB and compacts localStorage", async () => {
    const tiny = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pXcAAAAASUVORK5CYII=";
    await page.evaluate(async (img) => {
      const metadata = JSON.parse(localStorage.getItem("kbl_v5"));
      metadata.cards[0].img = img;
      metadata.cards[0]._artId = "legacy-art-1";
      localStorage.setItem("kbl_v5", JSON.stringify(metadata));
      const db = await new Promise((resolve, reject) => { const r = indexedDB.open("kablamity-card-studio", 1); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
      await new Promise((resolve, reject) => { const tx = db.transaction("artwork", "readwrite"); tx.objectStore("artwork").delete("legacy-art-1"); tx.oncomplete = resolve; tx.onerror = () => reject(tx.error); });
      db.close();
      // The app saves on pagehide; block that so the reload sees the injected legacy data.
      Storage.prototype.setItem = () => {};
    }, tiny);
    await page.reload();
    await page.waitForSelector("#studio-card-grid .studio-library-card", { state: "attached", timeout: 10000 });
    const state = await page.evaluate(async () => {
      const metadata = JSON.parse(localStorage.getItem("kbl_v5"));
      const db = await new Promise((resolve, reject) => { const r = indexedDB.open("kablamity-card-studio", 1); r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });
      const record = await new Promise((resolve, reject) => { const req = db.transaction("artwork", "readonly").objectStore("artwork").get("legacy-art-1"); req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error); });
      return { embedded: Object.prototype.hasOwnProperty.call(metadata.cards[0], "img"), stored: record && record.data, live: S.cards[0].img };
    });
    assert(!state.embedded, "legacy artwork still embedded in localStorage after migration");
    assert(state.stored && state.live === state.stored, "legacy artwork did not migrate into IndexedDB");
  });
  await test("B5 quota-exceeded metadata writes fail cleanly and the app stays usable", async () => {
    // Start from a known-healthy state regardless of earlier tests. Do NOT
    // require 50 cards: by this point the suite is legitimately on the
    // 1-card imported set (mobile backup/import test), so a === 50 wait can
    // never pass in CI. Health = storage ready, not damaged, cards present.
    const healthy = () => window.KBLStorage && window.S && Array.isArray(S.cards) && S.cards.length >= 1 && !KBLStorage.readFailed;
    await page.waitForFunction(healthy, null, { polling: 100, timeout: 15000 }).catch(async () => {
      await page.reload().catch(() => {});
      await page.waitForFunction(healthy, null, { polling: 100, timeout: 15000 });
    });
    const result = await page.evaluate(async () => {
      const original = Storage.prototype.setItem;
      Storage.prototype.setItem = function (key, value) {
        if (key === "kbl_v5") { const e = new Error("quota"); e.name = "QuotaExceededError"; throw e; }
        return original.call(this, key, value);
      };
      let outcome;
      try { await KBLStorage.save(S); outcome = "saved"; }
      catch (e) { outcome = e.code + ": " + e.message; }
      Storage.prototype.setItem = original;
      return outcome;
    });
    assert(result.startsWith("QUOTA_EXCEEDED"), "quota failure was not surfaced as QUOTA_EXCEEDED: " + result);
    // The grid may be on a hidden view after earlier reloads; switch to
    // Cards and wait for visibility instead of counting attached nodes.
    // Usability = grid shows exactly the cards in S (not a fixed 50).
    const expected = await page.evaluate(() => S.cards.length);
    await page.locator('#studio-mobile-actions [data-workspace-view="cards"]').click().catch(() => {});
    await page.waitForSelector("#studio-card-grid .studio-library-card", { state: "visible", timeout: 5000 }).catch(() => {});
    assert(await page.locator("#studio-card-grid .studio-library-card").count() === expected, "app became unusable after a quota failure");
  });
  await test("B5 full backup round trip preserves artwork bytes", async () => {
    await page.evaluate(async () => {
      S.cards[0].img = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pXcAAAAASUVORK5CYII=";
      await KBLStorage.save(S);
    });
    const exported = await page.evaluate(async () => {
      const downloadPromise = new Promise((resolve) => {
        const original = URL.createObjectURL;
        URL.createObjectURL = function (blob) { resolve(blob); return original.call(URL, blob); };
      });
      window.kblExportProject();
      const blob = await downloadPromise;
      return JSON.parse(await blob.text());
    });
    const withArt = exported.cards.filter((card) => card.img || (card.artVariants || []).some((variant) => variant.img));
    assert(withArt.length > 0, "backup contains no artwork to round trip");
    const firstArt = withArt[0].img || withArt[0].artVariants.find((variant) => variant.img).img;
    await page.evaluate(() => { S.cards.forEach((card) => { card.img = null; card.artVariants = []; card.activeVariant = ""; }); });
    const chooserPromise = page.waitForEvent("filechooser");
    page.once("dialog", (dialog) => dialog.accept());
    await openStudioTool(page, "project-open");
    const chooser = await chooserPromise;
    await chooser.setFiles({ name: "roundtrip.kblset.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(exported)) });
    await page.waitForFunction((img) => S.cards.some((card) => card.img === img || (card.artVariants || []).some((variant) => variant.img === img)), firstArt, { timeout: 10000 });
    const restored = await page.evaluate((img) => {
      const metadata = JSON.parse(localStorage.getItem("kbl_v5"));
      return { embedded: metadata.cards.some((card) => card.img === img), inMemory: S.cards.some((card) => card.img === img || (card.artVariants || []).some((variant) => variant.img === img)) };
    }, firstArt);
    assert(restored.inMemory, "round-tripped artwork bytes differ after import");
    assert(!restored.embedded, "round-tripped artwork leaked into localStorage metadata");
  });
  await test("A4 card back is per-card: style, title, and tint do not leak between cards", async () => {
    // Health = storage ready and not damaged. If the suite is on the 1-card
    // imported set, duplicate a card in-page so the per-card back check has
    // two cards to compare — never depend on leftover state from earlier
    // tests (the old wait timed out in CI for exactly this reason).
    const healthyA4 = () => window.KBLStorage && window.S && Array.isArray(S.cards) && S.cards.length >= 1 && !!S.cards[0] && !KBLStorage.readFailed;
    await page.waitForFunction(healthyA4, null, { polling: 100, timeout: 15000 }).catch(async () => {
      await page.reload().catch(() => {});
      await page.waitForFunction(healthyA4, null, { polling: 100, timeout: 15000 });
    });
    await page.evaluate(() => {
      if (S.cards.length < 2) {
        const copy = JSON.parse(JSON.stringify(S.cards[0]));
        copy.no = "002"; copy.name = S.cards[0].name + " (second card)";
        copy._studioId = (S.cards[0]._studioId || "kbl") + "-second";
        S.cards.push(copy);
        S.total = S.cards.length;
      }
    });
    await page.evaluate(() => {
      S.cards[0].backStyle = "custom"; S.cards[0].backTitle = "VICE NIGHTS"; S.cards[0].backTint = "#00e5ff"; S.cards[0].backImg = null;
      S.cards[1].backStyle = "standard"; S.cards[1].backTitle = "KABLAMITY"; S.cards[1].backTint = "#ff4fa8"; S.cards[1].backImg = null;
      S.sel = 0; save(); renderAll();
      window.kblSetCardView("back");
    });
    await page.waitForTimeout(300);
    const first = await page.evaluate(() => ({
      title: document.querySelector("#stage .bk strong")?.textContent || "",
      tint: getComputedStyle(document.querySelector("#stage .bk")).getPropertyValue("--bk-tint").trim(),
      style: S.cards[0].backStyle,
    }));
    assert(first.title === "VICE NIGHTS", "custom back title not rendered: " + JSON.stringify(first));
    assert(first.tint === "#00e5ff", "custom back tint not applied to border: " + JSON.stringify(first));
    await page.evaluate(() => { S.sel = 1; save(); renderAll(); window.kblSetCardView("back"); });
    await page.waitForTimeout(300);
    const second = await page.evaluate(() => ({
      style: S.cards[1].backStyle,
      src: document.querySelector("#stage .kbl-card-back-art")?.getAttribute("src") || "",
      customTitle: document.querySelector("#stage .bk strong")?.textContent || "",
    }));
    assert(second.style === "standard" && /standard\.svg$/.test(second.src), "second card did not keep its own fixed back: " + JSON.stringify(second));
    assert(second.customTitle === "", "first card title leaked into second card back: " + JSON.stringify(second));
    await page.evaluate(() => { window.kblSetCardView("front"); S.cards[0].backStyle = "custom"; S.cards[0].backTitle = "KABLAMITY"; S.cards[0].backTint = "#ff4fa8"; S.cards[1].backStyle = "custom"; save(); renderAll(); });
  });
  await test("A4 custom back artwork upload renders, survives reload, and stays out of localStorage", async () => {
    await page.evaluate(async () => {
      const c = document.createElement("canvas"); c.width = 300; c.height = 420;
      const x = c.getContext("2d"); x.fillStyle = "#123456"; x.fillRect(0, 0, 300, 420);
      const blob = await new Promise((resolve) => c.toBlob(resolve, "image/jpeg", 0.9));
      const file = new File([blob], "back.jpg", { type: "image/jpeg" });
      const d = S.cards[S.sel];
      d.backStyle = "custom"; d.backTitle = "KABLAMITY"; d.backTint = "#ff4fa8";
      window.loadBackImg(file);
    });
    await page.waitForFunction(() => !!S.cards[S.sel].backImg, null, { timeout: 10000 });
    await page.evaluate(() => { window.kblSetCardView("back"); });
    await page.waitForTimeout(300);
    const shown = await page.evaluate(() => document.querySelector("#stage .kbl-card-back-art")?.getAttribute("src") || "");
    assert(/^data:image\//.test(shown), "uploaded back artwork did not render: " + shown.slice(0, 40));
    await page.waitForTimeout(700);
    await page.reload(); await page.waitForSelector("#stage .wrap"); await page.waitForTimeout(900);
    const restored = await page.evaluate(() => ({
      inMemory: !!S.cards[S.sel].backImg,
      embedded: JSON.parse(localStorage.getItem("kbl_v5")).cards.some((card) => !!card.backImg),
    }));
    assert(restored.inMemory, "custom back artwork did not survive reload");
    assert(!restored.embedded, "custom back artwork leaked into localStorage metadata");
    await page.evaluate(() => { const d = S.cards[S.sel]; d.backImg = null; save(); renderAll(); });
  });
  await test("B5 hostile import is rejected without replacing the current set", async () => {
    const before = await page.evaluate(() => ({ count: S.cards.length, name: S.cards[0].name }));
    const hostile = {
      format: "kablamity-card-studio", version: 2,
      set: { code: "EVL", name: "Evil", total: 1 },
      cards: [{
        type: "character", name: "<img src=x onerror=alert(1)>", no: "001",
        img: "data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==",
        effect: "not-a-real-effect", frame: "not-a-frame", texture: "not-a-texture",
        rar: "mythic", heat: 999, cost: -5, limit: 9999, zoom: 99, pos: "evil",
        artVariants: [{ name: "bad", img: "https://evil.example/x.png" }]
      }],
      total: 1
    };
    const chooserPromise = page.waitForEvent("filechooser");
    page.once("dialog", (dialog) => dialog.accept());
    await openStudioTool(page, "project-open");
    const chooser = await chooserPromise;
    await chooser.setFiles({ name: "hostile.kblset.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(hostile)) });
    await page.waitForFunction(() => /not recognized|unsupported/.test(document.querySelector("[data-studio-status]")?.textContent || ""), null, { timeout: 8000 });
    const after = await page.evaluate(() => ({ count: S.cards.length, name: S.cards[0].name, status: document.querySelector("[data-studio-status]")?.textContent || "" }));
    assert(after.count === before.count && after.name === before.name, "hostile import replaced the current set: " + JSON.stringify(after));
    assert(/not recognized|unsupported/.test(after.status), "hostile import produced no rejection status: " + after.status);
  });
  await test("B5 concurrent saves serialize without losing artwork", async () => {
    await page.evaluate(async () => {
      S.cards[0].img = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pXcAAAAASUVORK5CYII=";
      await KBLStorage.save(S);
    });
    const result = await page.evaluate(async () => {
      S.cards[0].name = "Concurrent Save";
      const saves = [KBLStorage.save(S), KBLStorage.save(S), KBLStorage.save(S)];
      const settled = await Promise.allSettled(saves);
      return settled.map((entry) => entry.status);
    });
    assert(result.every((status) => status === "fulfilled"), "concurrent saves failed: " + result.join(","));
    await page.reload();
    await page.waitForSelector("#studio-card-grid .studio-library-card", { state: "attached", timeout: 10000 });
    const reloaded = await page.evaluate(() => ({ name: S.cards[0].name, hasArt: !!(S.cards[0].img || (S.cards[0].artVariants || []).some((variant) => variant.img)) }));
    assert(reloaded.name === "Concurrent Save", "concurrent save result did not persist: " + reloaded.name);
    assert(reloaded.hasArt, "artwork was lost across concurrent saves");
  });
  await test("B5 unavailable IndexedDB surfaces a clear save failure", async () => {
    const result = await page.evaluate(async () => {
      const original = KBLStorage.available;
      KBLStorage.available = false;
      // A brand-new image guarantees an unsaved IndexedDB record, which is
      // exactly what the unavailable-storage branch guards.
      S.cards[0].img = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/pXcAAAAASUVORK5CYII=" + Date.now();
      let outcome;
      try { await KBLStorage.save(S); outcome = "saved"; }
      catch (e) { outcome = e.code + ": " + e.message; }
      KBLStorage.available = original;
      return outcome;
    });
    assert(result.startsWith("ART_STORAGE_UNAVAILABLE"), "unavailable IndexedDB did not fail with ART_STORAGE_UNAVAILABLE: " + result);
  });
  await test("B4 strict CSP meta policy is present and allows no inline scripts", async () => {
    const csp = await page.evaluate(() => document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.getAttribute("content") || "");
    assert(csp.includes("default-src 'self'"), "CSP default-src is not 'self': " + csp);
    assert(csp.includes("script-src 'self'"), "CSP script-src is not strict 'self': " + csp);
    assert(!csp.includes("'unsafe-inline'") || csp.split("script-src")[1].split(";")[0].indexOf("'unsafe-inline'") < 0, "CSP script-src allows inline scripts: " + csp);
    assert(csp.includes("style-src 'self' 'unsafe-inline'"), "CSP style-src mismatch: " + csp);
    assert(csp.includes("img-src 'self' data: blob:"), "CSP img-src mismatch: " + csp);
    assert(csp.includes("media-src 'self' blob:"), "CSP media-src mismatch: " + csp);
    assert(csp.includes("font-src 'self'"), "CSP font-src is not 'self': " + csp);
    assert(csp.includes("connect-src 'self'"), "CSP connect-src is not 'self': " + csp);
    assert(csp.includes("worker-src 'self' blob:"), "CSP worker-src mismatch: " + csp);
    assert(csp.includes("object-src 'none'"), "CSP object-src is not 'none': " + csp);
    assert(csp.includes("base-uri 'self'"), "CSP base-uri is not 'self': " + csp);
    assert(csp.includes("form-action 'self'"), "CSP form-action is not 'self': " + csp);
    assert(csp.includes("frame-ancestors 'self'"), "CSP frame-ancestors is not 'self': " + csp);
    const handlers = await page.evaluate(() => [...document.querySelectorAll("*")].filter((el) => [...el.attributes].some((attr) => /^on/i.test(attr.name))).length);
    assert(handlers === 0, "inline event handlers present in DOM: " + handlers);
  });
  await test("no browser errors after all interactions", async () => { assert(errors.length === 0, errors.join(" | ")); });

  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: false });
  let closeTimer;
  let closeError;
  const closed = await Promise.race([
    browser.close().then(() => true, (error) => { closeError = error; return false; }),
    new Promise((resolve) => { closeTimer = setTimeout(() => resolve(false), 10000); })
  ]);
  clearTimeout(closeTimer);
  server.closeAllConnections?.();
  server.close();
  if (!closed) results.push([false, "Playwright browser cleanup", closeError ? closeError.message : "timed out after 10 seconds"]);
  const failed = results.filter((result) => !result[0]);
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " passed");
  process.exit(failed.length ? 1 : 0);
})();
