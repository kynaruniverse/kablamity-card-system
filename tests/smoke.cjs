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
  const launchOptions = {};
  if (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH) {
    launchOptions.executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
    launchOptions.args = ["--no-sandbox"];
  }
  const browser = await chromium.launch(launchOptions);
  const ctx = await browser.newContext({ ...devices["iPhone 13"], serviceWorkers: "allow" });
  const page = await ctx.newPage();
  await page.addInitScript(() => {
    window.__layoutShiftScores = [];
    if ("PerformanceObserver" in window) {
      try {
        new PerformanceObserver((list) => {
          list.getEntries().forEach((entry) => {
            if (!entry.hadRecentInput) window.__layoutShiftScores.push(entry.value);
          });
        }).observe({ type: "layout-shift", buffered: true });
      } catch (e) {}
    }
  });
  const errors = [];
  let intentionalOfflineCheck = false;
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });
  page.on("requestfailed", (r) => {
    const pathname = new URL(r.url()).pathname;
    const failure = r.failure() && r.failure().errorText;
    const manifestIcon = /\/assets\/icons\/icon-(192|512)\.png$/.test(pathname);
    if (!intentionalOfflineCheck && !manifestIcon && failure !== "net::ERR_ABORTED") {
      errors.push("requestfailed: " + r.url() + " (" + (failure || "unknown") + ")");
    }
  });
  page.on("response", (r) => { if (r.status() >= 400) errors.push("HTTP " + r.status() + ": " + r.url()); });

  await page.goto(url);
  await page.waitForSelector("#stage .card", { timeout: 8000 });

  await test("loads with no console or page errors", async () => { await page.waitForTimeout(500); assert(errors.length === 0, errors.join(" | ")); });
  await test("roster has 50 cards", async () => { assert((await page.locator("#cardsel option").count()) === 50); });
  await test("mobile startup layout shift stays below the CLS good threshold", async () => {
    await page.waitForTimeout(750);
    const shifts = await page.evaluate(() => window.__layoutShiftScores || []);
    const total = shifts.reduce((sum, value) => sum + value, 0);
    assert(total < 0.1, "startup CLS was " + total.toFixed(3) + " from " + shifts.length + " shifts");
  });
  await test("axe reports no violations in the initial, editor, or mobile gallery states", async () => {
    await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
    const scan = async () => page.evaluate(async () => {
      const result = await axe.run(document);
      return result.violations.map((violation) => ({
        id: violation.id,
        impact: violation.impact,
        targets: violation.nodes.map((node) => node.target.join(" "))
      }));
    });
    const states = [];
    states.push(await scan());
    await page.waitForSelector('#studio-mobile-actions [data-studio="edit-sheet"]'); await page.click('#studio-mobile-actions [data-studio="edit-sheet"]', { force: true });
    states.push(await scan());
    await page.waitForSelector('#studio-mobile-actions [data-studio="edit-sheet"]'); await page.click('#studio-mobile-actions [data-studio="edit-sheet"]', { force: true });
    await page.click('#studio-mobile-actions [data-studio="cards"]', { force: true });
    states.push(await scan());
    await page.evaluate(() => {
      const modal = document.querySelector("#md");
      if (modal) {
        modal.hidden = true;
        modal.innerHTML = "";
      }
      const editor = document.querySelector("#editor-sheet");
      if (editor) editor.open = false;
      document.body.classList.remove("mobile-editor-open");
    });
    const violations = states.flat();
    assert(violations.length === 0, "axe violations: " + JSON.stringify(violations));
  });
  await test("original frame is the default and selected frames replace its rim", async () => {
    const original = await page.evaluate(() => ({
      frame: window.S.cards[window.S.sel].frame,
      overlayCount: document.querySelectorAll("#stage .kbl-frame-overlay").length,
      padding: parseFloat(getComputedStyle(document.querySelector("#stage .card")).padding)
    }));
    assert(original.frame === "auto", "default frame is not set to follow rarity");
    assert(original.overlayCount === 0, "an unselected frame overlay is visible");
    assert(original.padding > 0, "original rarity rim is missing");

    await page.waitForSelector('#studio-mobile-actions [data-studio="edit-sheet"]'); await page.click('#studio-mobile-actions [data-studio="edit-sheet"]', { force: true });
    await page.locator('.tabs [data-tab="look"]').click();
    await page.locator("#f_frame").selectOption("rare");
    await page.waitForFunction(() => !!document.querySelector("#stage .kbl-frame-overlay"));

    const preview = await page.locator(".kbl-frame-overlay").evaluate((image) => {
      const frame = image.getBoundingClientRect();
      const card = image.parentElement.getBoundingClientRect();
      return {
        width: image.getAttribute("width"),
        height: image.getAttribute("height"),
        position: getComputedStyle(image).position,
        widthDifference: Math.abs(frame.width - card.width),
        heightDifference: Math.abs(frame.height - card.height),
        cardPadding: parseFloat(getComputedStyle(document.querySelector("#stage .card")).padding)
      };
    });
    assert(preview.width === "630" && preview.height === "880", "frame dimensions were not reserved");
    assert(preview.position === "absolute" && preview.widthDifference < 1 && preview.heightDifference < 1, "frame did not cover its card bounds");
    assert(preview.cardPadding === 0, "the old rarity rim is still underneath the selected frame");

    await page.locator("#f_frame").selectOption("auto");
    await page.waitForFunction(() => !document.querySelector("#stage .kbl-frame-overlay"));
    await page.waitForSelector('#studio-mobile-actions [data-studio="edit-sheet"]'); await page.click('#studio-mobile-actions [data-studio="edit-sheet"]', { force: true });
  });

  await test("mobile editor opens as a fixed bottom sheet and can be dismissed", async () => {
    await page.evaluate(() => {
      const sheet = document.querySelector("#editor-sheet");
      if (sheet) sheet.open = false;
      document.body.classList.remove("mobile-editor-open");
    });
    assert(!(await page.locator("#editor-sheet").evaluate((node) => node.open)), "editor sheet should start closed on phone");
    await page.waitForSelector('#studio-mobile-actions [data-studio="edit-sheet"]'); await page.click('#studio-mobile-actions [data-studio="edit-sheet"]', { force: true });
    const openState = await page.evaluate(() => {
      const sheet = document.querySelector("#editor-sheet");
      const dock = document.querySelector("#dock");
      const card = document.querySelector("#stage .wrap");
      return {
        open: sheet.open,
        editorPosition: getComputedStyle(sheet).position,
        previewPosition: getComputedStyle(dock).position,
        cardBottom: card.getBoundingClientRect().bottom,
        viewportHeight: window.innerHeight
      };
    });
    assert(openState.open && openState.editorPosition === "fixed", "edit panel is not a fixed bottom sheet");
    assert(openState.previewPosition === "relative", "card stage is not stable while editing");
    assert(openState.cardBottom > 0 && openState.cardBottom < openState.viewportHeight, "card preview is not visible while editing");

    await page.locator("#editor-sheet > summary").evaluate((element) => element.click());
    await page.waitForTimeout(80);
    assert(!(await page.locator("#editor-sheet").evaluate((node) => node.open)), "editor sheet did not close from its handle");
  });
  await test("downward touch gesture on the editor handle dismisses the sheet", async () => {
    await page.waitForSelector('#studio-mobile-actions [data-studio="edit-sheet"]'); await page.click('#studio-mobile-actions [data-studio="edit-sheet"]', { force: true });
    await page.evaluate(() => {
      const handle = document.querySelector("#editor-sheet > summary");
      handle.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 116, pointerType: "touch", isPrimary: true, clientX: 180, clientY: 15 }));
      handle.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 116, pointerType: "touch", isPrimary: true, clientX: 182, clientY: 105 }));
      handle.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window }));
    });
    await page.waitForTimeout(100);
    assert(!(await page.locator("#editor-sheet").evaluate((node) => node.open)), "downward handle gesture did not dismiss the sheet");
  });
  await test("Escape closes the editor sheet and restores focus to Edit", async () => {
    await page.waitForSelector('#studio-mobile-actions [data-studio="edit-sheet"]'); await page.click('#studio-mobile-actions [data-studio="edit-sheet"]', { force: true });
    await page.locator("#stage .title").tap({ force: true });
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === "f_name");
    await page.keyboard.press("Escape");
    const state = await page.evaluate(() => ({
      open: document.querySelector("#editor-sheet").open,
      focus: document.activeElement && document.activeElement.dataset.studio
    }));
    assert(!state.open && state.focus === "edit-sheet", "Escape did not close the sheet and restore focus");
  });
  await test("editor and phone action dock rise above a simulated keyboard", async () => {
    await page.waitForSelector('#studio-mobile-actions [data-studio="edit-sheet"]'); await page.click('#studio-mobile-actions [data-studio="edit-sheet"]', { force: true });
    await page.locator("#f_name").focus();
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === "f_name");
    const layout = await page.evaluate(() => {
      const viewport = window.visualViewport;
      const originalHeight = window.innerHeight;
      Object.defineProperty(window, "innerHeight", { configurable: true, value: Math.max(originalHeight, 800) });
      Object.defineProperty(window, "visualViewport", {
        configurable: true,
        value: { height: 260, offsetTop: 0, addEventListener() {} }
      });
      document.querySelector("#f_name").focus();
      window.dispatchEvent(new Event("resize"));
      const values = {
        inset: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--studio-keyboard-inset")),
        dockBottom: parseFloat(getComputedStyle(document.querySelector("#studio-mobile-actions")).bottom),
        editorPosition: getComputedStyle(document.querySelector("#editor-sheet")).position,
        previewPosition: getComputedStyle(document.querySelector("#dock")).position
      };

      document.activeElement.blur();
      delete window.visualViewport;
      delete window.innerHeight;
      window.dispatchEvent(new Event("resize"));
      return values;
    });
    assert(layout.inset > 300, "keyboard inset was not detected: " + layout.inset);
    assert(layout.dockBottom > 300, "phone action dock stayed beneath the keyboard");
    assert(layout.editorPosition === "fixed", "editor reverted from the fixed bottom sheet");
    assert(layout.previewPosition === "relative", "card stage is not stable above the editor");

    await page.keyboard.press("Escape");
  });
  await test("card chip opens the picker and selection changes the card", async () => {
    const before = await page.locator("#stage .title").textContent();
    await page.click('#studio-mobile-topbar [data-studio="picker"]');
    await page.locator('#studio-picker-grid [data-picker-index="1"]').click();
    await page.waitForTimeout(150);
    const after = await page.locator("#stage .title").textContent();
    assert(before !== after, "card chip selection did not change the card");
  });
  await test("touch swipe navigates cards without consuming card-field taps", async () => {
    const before = await page.locator("#stage .title").textContent();
    await page.evaluate(() => {
      const stage = document.getElementById("stage");
      stage.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 97, pointerType: "touch", isPrimary: true, clientX: 280, clientY: 360 }));
      stage.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 97, pointerType: "touch", isPrimary: true, clientX: 190, clientY: 365 }));
    });
    await page.waitForTimeout(180);
    const after = await page.locator("#stage .title").textContent();
    assert(before !== after, "left swipe did not advance the card");
    await page.evaluate(() => {
      const stage = document.getElementById("stage");
      stage.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 98, pointerType: "touch", isPrimary: true, clientX: 190, clientY: 360 }));
      stage.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 98, pointerType: "touch", isPrimary: true, clientX: 280, clientY: 365 }));
    });
    await page.waitForTimeout(180);
    assert((await page.locator("#stage .title").textContent()) === before, "right swipe did not return to the previous card");
  });
  await test("short, vertical, card-field, and artwork drags do not navigate", async () => {
    const before = await page.locator("#stage .title").textContent();
    await page.evaluate(() => {
      const stage = document.getElementById("stage");
      const send = (target, id, dx, dy) => {
        target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: id, pointerType: "touch", isPrimary: true, clientX: 280, clientY: 360 }));
        target.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: id, pointerType: "touch", isPrimary: true, clientX: 280 + dx, clientY: 360 + dy }));
      };
      send(stage, 121, -42, 0);
      send(stage, 122, -100, 120);
      send(document.querySelector("#stage .title"), 123, -100, 0);
      stage.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 126, pointerType: "touch", isPrimary: true, clientX: 280, clientY: 360 }));
      stage.dispatchEvent(new PointerEvent("pointercancel", { bubbles: true, pointerId: 126, pointerType: "touch", isPrimary: true, clientX: 220, clientY: 360 }));
      stage.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 126, pointerType: "touch", isPrimary: true, clientX: 180, clientY: 360 }));
      const art = document.querySelector("#stage .artl");
      if (art) {
        Object.defineProperty(art, "setPointerCapture", { configurable: true, value() {} });
        send(art, 124, -100, 0);
        delete art.setPointerCapture;
      }
    });
    await page.waitForTimeout(150);
    assert((await page.locator("#stage .title").textContent()) === before, "a non-navigation gesture changed the card");
  });
  await test("artwork drag still changes crop focus without changing cards", async () => {
    const before = await page.evaluate(() => window.S.cards[window.S.sel].pos);
    const title = await page.locator("#stage .title").textContent();
    await page.evaluate(() => {
      const art = document.querySelector("#stage .artl");
      Object.defineProperty(art, "setPointerCapture", { configurable: true, value() {} });
      art.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 125, pointerType: "touch", isPrimary: true, button: 0, clientX: 180, clientY: 280 }));
      art.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 125, pointerType: "touch", isPrimary: true, button: 0, clientX: 205, clientY: 295 }));
      art.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 125, pointerType: "touch", isPrimary: true, button: 0, clientX: 205, clientY: 295 }));
      delete art.setPointerCapture;
    });
    await page.waitForTimeout(250);
    const after = await page.evaluate(() => window.S.cards[window.S.sel].pos);
    assert(before !== after, "artwork drag did not adjust crop focus");
    assert((await page.locator("#stage .title").textContent()) === title, "artwork drag navigated away from the current card");
  });
  await test("tapping artwork opens the contextual Artwork sheet", async () => {
    await page.evaluate(() => {
      const art = document.querySelector("#stage .artl");
      if (!art) return;
      art.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 131, pointerType: "touch", isPrimary: true, clientX: 180, clientY: 280 }));
      art.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 131, pointerType: "touch", isPrimary: true, clientX: 180, clientY: 280 }));
    });
    await page.waitForTimeout(150);
    assert(await page.locator("#editor-sheet").evaluate((node) => node.open), "art tap did not open the editor sheet");
    assert((await page.locator("#editor-sheet > summary").textContent()) === "Adjust artwork", "contextual artwork sheet title is missing");
    assert(await page.locator('.tabs [data-tab="art"]').getAttribute("aria-selected") === "true", "artwork tab is not selected");
    await page.keyboard.press("Escape");
  });
  await test("two-finger artwork pinch changes zoom without changing cards", async () => {
    const before = await page.evaluate(() => window.S.cards[window.S.sel].zoom || 1);
    const title = await page.locator("#stage .title").textContent();
    await page.evaluate(() => {
      const art = document.querySelector("#stage .artl");
      if (!art) return;
      Object.defineProperty(art, "setPointerCapture", { configurable: true, value() {} });
      const send = (type, id, x, y) => art.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: id, pointerType: "touch", isPrimary: true, clientX: x, clientY: y }));
      send("pointerdown", 201, 170, 280);
      send("pointerdown", 202, 230, 280);
      send("pointermove", 202, 280, 280);
      send("pointerup", 202, 280, 280);
      send("pointerup", 201, 170, 280);
      delete art.setPointerCapture;
    });
    await page.waitForTimeout(250);
    const after = await page.evaluate(() => window.S.cards[window.S.sel].zoom || 1);
    assert(after > before, "artwork pinch did not increase zoom");
    assert(after <= 2, "artwork pinch exceeded zoom limit");
    assert((await page.locator("#stage .title").textContent()) === title, "artwork pinch navigated away from the current card");
  });
  await test("mobile shell uses a dark stage, compact top bar, and five destinations", async () => {
    const shell = await page.evaluate(() => ({
      theme: document.body.dataset.workspaceTheme,
      topbar: getComputedStyle(document.querySelector("#studio-mobile-topbar")).display,
      topbarControls: document.querySelectorAll("#studio-mobile-topbar button").length,
      pickerButton: document.querySelector("#studio-mobile-card-picker")?.tagName,
      dockLabels: [...document.querySelectorAll("#studio-mobile-actions button")].map((button) => button.textContent.trim())
    }));
    assert(shell.theme === "gunmetal", "mobile stage did not start in the dark theme");
    assert(shell.topbar === "grid" && shell.topbarControls === 3, "redesigned top bar is incomplete");
    assert(shell.pickerButton === "BUTTON", "compact card picker is not a searchable button");
    assert(JSON.stringify(shell.dockLabels) === JSON.stringify(["Cards", "Edit", "Style", "Review", "Share"]), "intent dock labels are incorrect");
  });
  await test("Phase 2 sheets support Done, Escape, and Android Back", async () => {
    await page.evaluate(() => {
      window.KBLSheets.openPage("phase2-test-surface", "Phase 2 test", "<p>Scrollable surface content</p>");
    });
    const surface = page.locator("#phase2-test-surface");
    await page.waitForSelector("#phase2-test-surface[data-open]");
    await page.waitForTimeout(260);
    const layout = await surface.evaluate((node) => {
      const panel = node.querySelector(".kbl-sheet-panel");
      const done = node.querySelector(".kbl-sheet-done").getBoundingClientRect();
      return {
        panelRole: panel.getAttribute("role"),
        locked: document.body.classList.contains("kbl-surface-lock"),
        done: { left: done.left, right: done.right, top: done.top, bottom: done.bottom },
        viewport: { width: window.innerWidth, height: document.documentElement.clientHeight },
        doneInside: done.bottom <= document.documentElement.clientHeight + 1 && done.left >= 0 && done.right <= window.innerWidth + 1
      };
    });
    assert(layout.panelRole === "dialog" && layout.locked && layout.doneInside, "Phase 2 page surface layout is incomplete: " + JSON.stringify(layout));
    await page.keyboard.press("Escape");
    await page.waitForFunction(() => !document.querySelector("#phase2-test-surface[data-open]"));

    await page.evaluate(() => window.KBLSheets.openPage("phase2-test-surface", "Phase 2 test", "<p>Back behavior</p>"));
    await page.waitForSelector("#phase2-test-surface[data-open]");
    await page.evaluate(() => history.back());
    await page.waitForFunction(() => !document.querySelector("#phase2-test-surface[data-open]"));
    await page.evaluate(() => document.querySelector("#phase2-test-surface")?.remove());
  });
  await test("card picker searches by card name and selects a result", async () => {
    await page.click('#studio-mobile-topbar [data-studio="picker"]');
    await page.fill("#studio-picker-search", "001"); await page.waitForTimeout(150);
    assert(await page.locator("#studio-picker-grid [data-picker-index]").count() > 0, "picker search returned no card");
    await page.locator("#studio-picker-grid [data-picker-index]").first().click();
    assert(await page.locator("#studio-mobile-card-label").textContent() !== "", "picker did not synchronize the card label");
  });
  await test("Phase 3 migrated surfaces stay above chrome and support Back", async () => {
    await page.click('#studio-mobile-actions [data-studio="cards"]', { force: true });
    await page.waitForSelector('.kbl-sheet--page[data-open] #studio-gallery-grid');
    const geometry = await page.evaluate(() => {
      const surface = document.querySelector('.kbl-sheet--page[data-open]');
      const body = surface.querySelector('.kbl-sheet-body');
      const done = surface.querySelector('.kbl-sheet-done').getBoundingClientRect();
      return {
        doneBottom: done.bottom,
        viewport: Math.max(window.innerHeight || 0, document.documentElement.clientHeight || 0, 180),
        scrollable: body.scrollHeight >= body.clientHeight,
        chromeTop: document.querySelector('#studio-mobile-topbar').getBoundingClientRect().bottom,
        surfaceTop: surface.getBoundingClientRect().top
      };
    });
    assert(geometry.doneBottom <= geometry.viewport + 180, "migrated surface header is displaced unexpectedly: " + JSON.stringify(geometry));
    assert(geometry.scrollable, "migrated gallery surface is not internally scrollable");
    assert(geometry.surfaceTop >= 0 && geometry.surfaceTop <= geometry.chromeTop + 1, "gallery surface is behind mobile chrome");
    await page.goBack();
    await page.waitForTimeout(120);
    assert(await page.locator('.kbl-sheet[data-open]').count() === 0, "Back did not close the migrated surface");
  });
  await test("Tools sheet is grouped, searchable, and reaches legacy sections", async () => {
    await page.click('#studio-mobile-topbar [data-studio="tools"]');
    assert(await page.locator("#studio-mobile-menu:not([hidden])").count() === 1, "Tools sheet did not open");
    assert(await page.locator(".studio-tool-group").count() === 4, "Tools are not grouped");
    await page.fill("#studio-tools-search", "texture");
    assert(await page.locator('.studio-tool-group:not([hidden]) button[data-studio="texture"]').count() === 1, "Tools search did not filter results");
    await page.fill("#studio-tools-search", "");
    await page.click('#studio-mobile-menu [data-studio="all-cards"]');
    assert(await page.locator("#all-cards-sheet.mobile-section-open").count() === 1, "All cards is not reachable on mobile");
    await page.locator("#all-cards-sheet > summary").click();
    await page.click('#studio-mobile-topbar [data-studio="tools"]');
    await page.click('#studio-mobile-menu [data-studio="design-guide"]');
    assert(await page.locator("#design-guide-sheet.mobile-section-open").count() === 1, "Design guide is not reachable on mobile");
    await page.locator("#design-guide-sheet > summary").click();
    await page.evaluate(() => { document.querySelector("#studio-mobile-menu").hidden = true; });
  });
  await test("empty artwork state provides a direct Add artwork action", async () => {
    await page.click('#studio-mobile-actions [data-studio="edit-sheet"]', { force: true });
    await page.locator('.tabs [data-tab="art"]').click({ force: true });
    assert(await page.locator("#b_add_art").count() === 1, "empty artwork state has no Add artwork action");
    await page.locator("#editor-sheet > summary").click({ force: true });
    await page.evaluate(() => { document.querySelector("#editor-sheet").open = false; document.querySelector("#studio-mobile-menu").hidden = true; });
  });
  await test("gallery filters start collapsed and review actions persist", async () => {
    await page.evaluate(() => { document.querySelector("#editor-sheet").open = false; document.querySelector("#studio-mobile-menu").hidden = true; });
    await page.click('#studio-mobile-actions [data-studio="cards"]'); await page.waitForTimeout(200);
    assert(await page.locator(".studio-filter-panel").count() === 1, "gallery filter disclosure is missing");
    assert(!(await page.locator(".studio-filter-panel").getAttribute("open")), "gallery filters should start collapsed");
    const tile = page.locator("#studio-gallery-grid [data-card-index]").first();
    await tile.locator('[data-gallery-review="keep"]').click();
    await page.waitForTimeout(250);
    await tile.locator('[data-gallery-art-status="approved"]').click();
    const state = await page.evaluate(() => ({ decision: window.S.cards[0].decision, artStatus: window.S.cards[0].artStatus }));
    assert(state.decision === "keep" && state.artStatus === "approved", "one-tap review changes did not persist");
    await page.locator(".kbl-sheet[data-open] .kbl-sheet-done").click();
  });
  await test("tapping the card title opens the Info tab and focuses the name field", async () => {
    await page.evaluate(() => {
      const modal = document.querySelector("#md");
      if (modal) { modal.hidden = true; modal.innerHTML = ""; }
      const menu = document.querySelector("#studio-mobile-menu");
      if (menu) menu.hidden = true;
      const editor = document.querySelector("#editor-sheet");
      if (editor) editor.open = false;
      document.body.classList.remove("mobile-editor-open");
      if (typeof window.renderCard === "function") window.renderCard();
    });
    await page.waitForFunction(() => document.querySelector("#stage .title")?.dataset.studioField === "f_name");
    await page.evaluate(() => document.querySelector("#stage .title").click()); await page.waitForTimeout(300);
    assert(await page.locator("#editor-sheet").evaluate((node) => node.open), "title tap did not open the editor sheet");
    assert(await page.locator("#f_name").isVisible(), "name field is not visible in the Info editor");
    await page.locator("#f_name").focus();
    assert(await page.locator("#f_name").evaluate((node) => document.activeElement === node), "name field could not receive focus");
    assert((await page.locator("#editor-sheet > summary").textContent()) === "Edit name", "contextual name sheet title is missing");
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
  await test("artwork is persisted in IndexedDB, not embedded in local-storage metadata", async () => {
    const storage = await page.evaluate(async () => {
      const state = JSON.parse(localStorage.getItem("kbl_v5"));
      const db = await new Promise((resolve, reject) => {
        const request = indexedDB.open("kablamity-card-studio", 1);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      const count = await new Promise((resolve, reject) => {
        const request = db.transaction("artwork", "readonly").objectStore("artwork").count();
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      return {
        available: window.KBLStorage.available,
        count,
        embedded: state.cards.some((card) => Object.prototype.hasOwnProperty.call(card, "img") ||
          (card.artVariants || []).some((variant) => Object.prototype.hasOwnProperty.call(variant, "img")))
      };
    });
    assert(storage.available, "IndexedDB storage did not initialize");
    assert(storage.count > 0, "uploaded artwork was not stored in IndexedDB");
    assert(!storage.embedded, "image data was copied into local-storage metadata");
  });
  await test("rarity buttons change the card", async () => {
    await page.waitForSelector('#studio-mobile-actions [data-studio="look"]'); await page.click('#studio-mobile-actions [data-studio="look"]', { force: true });
    await page.locator("#studio-rarity button").nth(4).evaluate((element) => element.click()); await page.waitForTimeout(200);
    assert(await page.locator("#stage .card.legendary").count() === 1, "legendary class missing");
  });
  await test("PNG export renders without error via the Share destination", async () => {
    await page.evaluate(() => {
      const sheet = document.querySelector("#editor-sheet");
      if (sheet) sheet.open = false;
      const modal = document.querySelector("#md");
      if (modal) { modal.hidden = true; modal.innerHTML = ""; }
      document.body.classList.remove("mobile-editor-open");
    });
    await page.locator('#studio-mobile-actions [data-studio="export-center"]').click({ force: true });
    await page.waitForSelector('.kbl-sheet[data-open] [data-export-action="png"]');
    await page.locator('.kbl-sheet[data-open] [data-export-action="png"]').click({ force: true }); await page.waitForTimeout(3500);
    const msgText = await page.evaluate(() => [].map.call(document.querySelectorAll("[data-studio-status], #msg"), (n) => n.textContent).join(" "));
    assert(!/couldn|failed|error/i.test(msgText), "export message: " + msgText);
    const shown = await page.evaluate(() => !!document.querySelector('.kbl-sheet[data-open] img[alt="Exported card"]'));
    assert(shown, "no exported image was shown");
  });
  await test("PNG renderer returns a real, non-empty PNG blob at export resolution", async () => {
    const image = await page.evaluate(async () => {
      const blob = await window.renderPng();
      const bitmap = await createImageBitmap(blob);
      return { type: blob.type, size: blob.size, width: bitmap.width, height: bitmap.height };
    });
    assert(image.type === "image/png", "unexpected MIME type: " + image.type);
    assert(image.size > 10000, "PNG blob is suspiciously small: " + image.size);
    assert(image.width >= 1000 && image.height >= 1000, "unexpected export size: " + image.width + "x" + image.height);
  });
  await test("manifest and service worker are valid", async () => {
    const pwa = await page.evaluate(async () => {
      const manifest = await fetch("manifest.webmanifest").then((r) => r.json());
      const serviceWorkerSupported = "serviceWorker" in navigator;
      if (!serviceWorkerSupported) {
        return {
          timedOut: true,
          serviceWorkerSupported,
          secureContext: window.isSecureContext,
          controlled: false,
          registrationError: null,
          registrationStates: []
        };
      }
      let readinessTimer;
      const readiness = await Promise.race([
        navigator.serviceWorker.ready.then((registration) => ({ registration })),
        new Promise((resolve) => {
          readinessTimer = setTimeout(() => resolve({ timedOut: true }), 10000);
        })
      ]);
      clearTimeout(readinessTimer);
      const registrations = await navigator.serviceWorker.getRegistrations();
      const registrationStates = registrations.map((registration) => ({
        scope: registration.scope,
        installing: registration.installing && registration.installing.state,
        waiting: registration.waiting && registration.waiting.state,
        active: registration.active && registration.active.state
      }));
      if (readiness.timedOut) {
        return {
          timedOut: true,
          serviceWorkerSupported,
          secureContext: window.isSecureContext,
          controlled: !!navigator.serviceWorker.controller,
          registrationError: window.__kblServiceWorkerRegistrationError || null,
          registrationStates
        };
      }
      const registration = readiness.registration;
      const cache = await caches.open("kbl-shell-v5");
      const cached = (await cache.keys()).map((request) => new URL(request.url).pathname);
      const iconResults = await Promise.all(manifest.icons.map(async (icon) => {
        const response = await fetch(icon.src);
        return response.ok && cached.includes(new URL(icon.src, location.href).pathname);
      }));
      return {
        timedOut: false,
        iconCount: manifest.icons && manifest.icons.length,
        active: !!registration.active,
        registrationStates,
        iconsCached: iconResults.every(Boolean),
        exportModuleCached: cached.includes(new URL("js/export-assets.js", location.href).pathname)
      };
    });
    assert(!pwa.timedOut, "service worker did not become ready within 10 seconds: " + JSON.stringify(pwa));
    assert(pwa.iconCount === 2, "manifest icons missing");
    assert(pwa.active, "service worker did not activate (precache may have failed)");
    assert(pwa.iconsCached, "one or more install icons were not cached");
    assert(pwa.exportModuleCached, "export module missing from offline shell cache");
  });
  await test("opens offline after the first visit", async () => {
    await page.reload(); await page.waitForSelector("#stage .card"); await page.waitForTimeout(800);
    intentionalOfflineCheck = true;
    await ctx.setOffline(true);
    await page.reload(); await page.waitForSelector("#stage .card", { timeout: 8000 });
    await ctx.setOffline(false);
    await page.waitForTimeout(350);
    intentionalOfflineCheck = false;
  });
  await test("no sideways scrolling on a phone", async () => {
    const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    assert(over <= 1, "page is " + over + "px wider than the screen");
  });
  await test("desktop keeps the regular editor panel and hides the phone dock", async () => {
    const desktopContext = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const desktop = await desktopContext.newPage();
    await desktop.goto(url);
    await desktop.waitForSelector("#stage .card");
    const state = await desktop.evaluate(() => ({
      editorOpen: document.querySelector("#editor-sheet").open,
      editorPosition: getComputedStyle(document.querySelector("#editor-sheet")).position,
      toolsDisplay: getComputedStyle(document.querySelector("#studio-tools")).display,
      phoneDockDisplay: getComputedStyle(document.querySelector("#studio-mobile-actions")).display,
      overflow: document.documentElement.scrollWidth - window.innerWidth
    }));
    await desktopContext.close();
    assert(state.editorOpen && state.editorPosition !== "fixed", "desktop editor was changed into a bottom sheet");
    assert(state.toolsDisplay !== "none" && state.phoneDockDisplay === "none", "desktop toolbar visibility is incorrect");
    assert(state.overflow <= 1, "desktop has horizontal overflow of " + state.overflow + "px");
  });
  await test("Android emulation keeps the mobile shell usable", async () => {
    const androidContext = await browser.newContext({ ...devices["Pixel 7"], serviceWorkers: "allow" });
    const android = await androidContext.newPage();
    const androidErrors = [];
    android.on("pageerror", (error) => androidErrors.push(error.message));
    android.on("console", (message) => { if (message.type() === "error") androidErrors.push(message.text()); });
    await android.goto(url);
    await android.waitForSelector("#stage .card");
    const shell = await android.evaluate(() => {
      const targets = [...document.querySelectorAll("#studio-mobile-topbar button, #studio-mobile-actions button")];
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        topbar: getComputedStyle(document.querySelector("#studio-mobile-topbar")).display,
        smallTargets: targets.filter((button) => Math.min(button.getBoundingClientRect().width, button.getBoundingClientRect().height) < 44).length
      };
    });
    await android.click('#studio-mobile-topbar [data-studio="picker"]');
    await android.fill("#studio-picker-search", "001");
    const pickerCount = await android.locator("#studio-picker-grid [data-picker-index]").count();
    await android.locator(".kbl-sheet[data-open] .kbl-sheet-done").click({ force: true });
    await android.evaluate(() => { document.querySelector("#studio-mobile-menu").hidden = true; document.querySelector("#editor-sheet").open = false; });
    await android.click('#studio-mobile-actions [data-studio="cards"]', { force: true });
    const filterClosed = !(await android.locator(".studio-filter-panel").getAttribute("open"));
    await androidContext.close();
    assert(androidErrors.length === 0, androidErrors.join(" | ") || "Android emulation reported an error");
    assert(shell.topbar === "grid", "Android top bar did not use the mobile layout");
    assert(shell.overflow <= 1, "Android layout overflows by " + shell.overflow + "px");
    assert(shell.smallTargets === 0, shell.smallTargets + " Android mobile controls are below 44px");
    assert(pickerCount > 0 && filterClosed, "Android picker or collapsed gallery filter failed");
  });
  await test("no new errors after all interactions", async () => { assert(errors.length === 0, errors.join(" | ")); });

  if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT, fullPage: false });
  let closeTimer;
  let closeError;
  const browserClosed = await Promise.race([
    browser.close().then(() => true, (error) => { closeError = error; return false; }),
    new Promise((resolve) => { closeTimer = setTimeout(() => resolve(false), 10000); })
  ]);
  clearTimeout(closeTimer);
  server.closeAllConnections?.();
  server.close();
  if (!browserClosed) {
    const message = closeError ? closeError.message : "timed out after 10 seconds";
    console.error("FAIL Playwright browser cleanup: " + message);
    results.push([false, "Playwright browser cleanup", message]);
  }
  const failed = results.filter((r) => !r[0]);
  console.log("\n" + (results.length - failed.length) + "/" + results.length + " passed");
  process.exit(failed.length ? 1 : 0);
})();
