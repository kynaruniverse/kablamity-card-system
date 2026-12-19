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
  const tab = async (name) => { await page.click('#tabbar [data-tab-go="' + name + '"]'); await page.waitForTimeout(350); };
  const reset = async () => {
    await page.evaluate(() => {
      window.KBLSheets.closeAll();
      const m = document.getElementById("md");
      if (m && !m.hidden) { m.hidden = true; m.innerHTML = ""; }
    });
    await page.waitForTimeout(250);
  };
  const closePage = () => page.click("#md .ksheet__head .ksheet__done");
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
    await tab("edit");
    states.push(await scan());
    await tab("edit");
    await tab("cards"); await page.waitForTimeout(300);
    states.push(await scan());
    await closePage();
    const violations = states.flat();
    assert(violations.length === 0, "axe violations: " + JSON.stringify(violations));
  });
  await test("axe reports no violations in the Style, Review, Share and Menu surfaces", async () => {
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
    for (const name of ["style", "review"]) {
      await tab(name);
      states.push(await scan());
      await tab(name);
    }
    await tab("share");
    states.push(await scan());
    await page.click("#sheet-share .ksheet__done"); await page.waitForTimeout(300);
    await page.click('#topbar [data-studio="tools"]'); await page.waitForTimeout(350);
    states.push(await scan());
    await page.click("#pg-menu .ksheet__done"); await page.waitForTimeout(300);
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

    await tab("style");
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
    await tab("style");
  });

  await test("mobile editor opens as a live bottom sheet above the tab bar and can be dismissed", async () => {
    assert(!(await page.evaluate(() => document.getElementById("sheet-edit").hasAttribute("data-open"))), "edit sheet should start closed on phone");
    await tab("edit");
    const openState = await page.evaluate(() => {
      const panel = document.querySelector("#sheet-edit .ksheet__panel");
      const tabbar = document.querySelector("#tabbar");
      const card = document.querySelector("#stage .wrap");
      const p = panel.getBoundingClientRect();
      return {
        open: document.getElementById("sheet-edit").hasAttribute("data-open"),
        position: getComputedStyle(panel).position,
        sheetBottom: p.bottom,
        tabbarTop: tabbar.getBoundingClientRect().top,
        cardBottom: card.getBoundingClientRect().bottom,
        sheetTop: p.top
      };
    });
    assert(openState.open && openState.position === "absolute", "edit panel did not open as a bottom sheet");
    assert(openState.sheetBottom <= openState.tabbarTop + 1, "edit sheet covers the tab bar");
    assert(openState.cardBottom > 0 && openState.cardBottom <= openState.sheetTop + 4, "card preview is hidden behind the edit sheet");
    await page.click("#sheet-edit .ksheet__done"); await page.waitForTimeout(300);
    assert(!(await page.evaluate(() => document.getElementById("sheet-edit").hasAttribute("data-open"))), "edit sheet did not close from Done");
  });
  await test("downward touch gesture on the sheet header dismisses the sheet", async () => {
    await tab("edit");
    await page.evaluate(() => {
      const handle = document.querySelector("#sheet-edit .ksheet__head");
      handle.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 116, pointerType: "touch", isPrimary: true, clientX: 180, clientY: 15 }));
      handle.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 116, pointerType: "touch", isPrimary: true, clientX: 182, clientY: 105 }));
    });
    await page.waitForTimeout(300);
    assert(!(await page.evaluate(() => document.getElementById("sheet-edit").hasAttribute("data-open"))), "downward header gesture did not dismiss the sheet");
  });
  await test("Escape closes the sheet and restores focus to the Edit tab", async () => {
    await tab("edit");
    await page.locator("#stage .title").tap({ force: true });
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === "f_name");
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
    const state = await page.evaluate(() => ({
      open: document.getElementById("sheet-edit").hasAttribute("data-open"),
      focus: document.activeElement && document.activeElement.dataset.tabGo
    }));
    assert(!state.open && state.focus === "edit", "Escape did not close the sheet and restore focus: " + JSON.stringify(state));
  });
  await test("Android Back closes the open sheet instead of leaving the app", async () => {
    const start = page.url();
    await tab("review");
    assert(await page.evaluate(() => document.getElementById("sheet-review").hasAttribute("data-open")), "review sheet did not open");
    await page.goBack(); await page.waitForTimeout(350);
    assert(!(await page.evaluate(() => document.getElementById("sheet-review").hasAttribute("data-open"))), "Back did not close the sheet");
    assert(page.url() === start, "Back navigated away from the app");
  });
  await test("editor sheet and tab bar stay usable when the keyboard shrinks the viewport", async () => {
    await tab("edit");
    await page.locator("#f_name").focus();
    await page.waitForFunction(() => document.activeElement && document.activeElement.id === "f_name");
    const original = page.viewportSize();
    await page.setViewportSize({ width: original.width, height: 460 });
    await page.waitForTimeout(450);
    const layout = await page.evaluate(() => {
      const panel = document.querySelector("#sheet-edit .ksheet__panel").getBoundingClientRect();
      const input = document.querySelector("#f_name").getBoundingClientRect();
      return {
        kbOpen: document.body.classList.contains("kb-open"),
        tabbar: getComputedStyle(document.querySelector("#tabbar")).visibility,
        panelBottom: panel.bottom, panelTop: panel.top, viewport: window.innerHeight,
        inputInside: input.top >= panel.top && input.bottom <= panel.bottom
      };
    });
    await page.setViewportSize(original);
    await page.keyboard.press("Escape");
    await page.waitForTimeout(250);
    assert(layout.kbOpen, "keyboard state was not detected");
    assert(layout.tabbar === "hidden", "tab bar stayed above the keyboard");
    assert(layout.panelBottom <= layout.viewport + 1 && layout.panelTop >= 0, "sheet left the visible viewport");
    assert(layout.inputInside, "focused field is outside the sheet");
  });
  await test("next / previous card buttons work", async () => {
    const before = await page.locator("#stage .title").textContent();
    await page.click('#pager [data-studio="next"]'); await page.waitForTimeout(150);
    const after = await page.locator("#stage .title").textContent();
    assert(before !== after, "title did not change");
    await page.click('#pager [data-studio="prev"]');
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
    assert(await page.evaluate(() => document.getElementById("sheet-style").hasAttribute("data-open")), "art tap did not open the Style sheet");
    assert((await page.locator("#sheet-style-t").textContent()) === "Adjust artwork", "contextual artwork sheet title is missing");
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
  await test("mobile shell uses a dark stage, compact top bar, and five-tab bar", async () => {
    const shell = await page.evaluate(() => ({
      theme: document.body.dataset.workspaceTheme,
      topbar: getComputedStyle(document.querySelector("#topbar")).display,
      topbarControls: document.querySelectorAll("#topbar button").length,
      pickerButton: document.querySelector("#studio-mobile-card-picker")?.tagName,
      dockLabels: [...document.querySelectorAll("#tabbar button")].map((button) => button.textContent.trim())
    }));
    assert(shell.theme === "gunmetal", "mobile stage did not start in the dark theme");
    assert(shell.topbar === "flex" && shell.topbarControls === 3, "compact top bar is incomplete");
    assert(shell.pickerButton === "BUTTON", "compact card picker is not a searchable button");
    assert(JSON.stringify(shell.dockLabels) === JSON.stringify(["Cards", "Edit", "Style", "Review", "Share"]), "tab bar labels are incorrect");
  });
  await test("card picker searches by card name and selects a result", async () => {
    await reset();
    await page.click('#topbar [data-studio="picker"]');
    await page.fill("#studio-picker-search", "001"); await page.waitForTimeout(150);
    assert(await page.locator("#studio-picker-grid [data-picker-index]").count() > 0, "picker search returned no card");
    await page.locator("#studio-picker-grid [data-picker-index]").first().click();
    assert(await page.locator("#studio-mobile-card-label").textContent() !== "", "picker did not synchronize the card label");
  });
  await test("Menu page is grouped and reaches All cards and the Design guide", async () => {
    await reset();
    await page.click('#topbar [data-studio="tools"]'); await page.waitForTimeout(350);
    assert(await page.evaluate(() => document.getElementById("pg-menu").hasAttribute("data-open")), "Menu page did not open");
    assert(await page.locator("#pg-menu .grp").count() === 4, "Menu is not grouped");

    await page.click('#pg-menu [data-studio="all-cards"]'); await page.waitForTimeout(350);
    assert(await page.evaluate(() => document.getElementById("pg-info").hasAttribute("data-open")), "All cards page did not open");
    assert(await page.locator("#pg-info #tbl").count() === 1, "All cards content is missing");
    await page.click("#pg-info .ksheet__done"); await page.waitForTimeout(300);
    assert(await page.locator("#all-cards-sheet #tbl").count() === 1, "All cards table was not handed back");

    await page.click('#pg-menu [data-studio="design-guide"]'); await page.waitForTimeout(350);
    assert(await page.locator("#pg-info #sheet").count() === 1, "Design guide content is missing");
    await page.click("#pg-info .ksheet__done"); await page.waitForTimeout(300);
    await page.click("#pg-menu .ksheet__done"); await page.waitForTimeout(300);
  });
  await test("empty artwork state provides a direct Add artwork action", async () => {
    await reset();
    await tab("style");
    await page.locator('.tabs [data-tab="art"]').click();
    assert(await page.locator("#b_add_art").count() === 1, "empty artwork state has no Add artwork action");
    await tab("style");
  });
  await test("gallery filters start collapsed and review actions persist", async () => {
    await reset();
    await tab("cards"); await page.waitForTimeout(200);
    assert(await page.locator(".studio-filter-panel").count() === 1, "gallery filter disclosure is missing");
    assert(!(await page.locator(".studio-filter-panel").getAttribute("open")), "gallery filters should start collapsed");
    const tile = page.locator("#studio-gallery-grid [data-card-index]").first();
    const tileIndex = Number(await tile.getAttribute("data-card-index"));

    await tile.locator('[data-gallery-review="keep"]').click();
    await page.waitForTimeout(250);

    const refreshedTile = page.locator('#studio-gallery-grid [data-card-index="' + tileIndex + '"]');
    await refreshedTile.locator('[data-gallery-art-status="approved"]').click();

    const state = await page.evaluate((index) => ({
      decision: window.S.cards[index].decision,
      artStatus: window.S.cards[index].artStatus
    }), tileIndex);

    assert(state.decision === "keep" && state.artStatus === "approved", "one-tap review changes did not persist");
    await closePage();
  });

  await test("gallery page sits above both bars with a reachable Done button", async () => {
    await tab("cards"); await page.waitForTimeout(300);
    const layout = await page.evaluate(() => {
      const box = document.querySelector("#md .studio-modal");
      const done = document.querySelector("#md .ksheet__head .ksheet__done").getBoundingClientRect();
      const r = box.getBoundingClientRect();
      const hit = document.elementFromPoint(r.left + r.width / 2, Math.min(r.bottom, innerHeight) - 12);
      const topHit = document.elementFromPoint(done.left + done.width / 2, done.top + done.height / 2);
      box.scrollTop = 500;
      return {
        covered: !hit || !box.contains(hit),
        doneReachable: done.top >= 0 && done.height >= 44 && topHit && topHit.closest(".ksheet__done"),
        scrolls: box.scrollHeight > box.clientHeight && box.scrollTop > 0,
        z: ["#md", "#topbar", "#tabbar"].map((sel) => Number(getComputedStyle(document.querySelector(sel)).zIndex) || 0)
      };
    });
    await closePage();
    assert(!layout.covered, "a bar covers the bottom of the gallery page");
    assert(layout.doneReachable, "Done is not reachable on the gallery page");
    assert(layout.scrolls, "gallery page does not scroll");
    assert(layout.z[0] > layout.z[1] && layout.z[0] > layout.z[2], "popup layer is not above the bars: " + layout.z);
  });
  
  await test("gallery swipes mark the selected card Keep or Cut", async () => {
    await reset();
    await tab("cards");
    await page.waitForTimeout(200);

    const targetTile = page.locator("#studio-gallery-grid [data-card-index]").nth(1);
    const targetIndex = Number(await targetTile.getAttribute("data-card-index"));

    const swipeTile = async (dx) => {
      const tile = page.locator('#studio-gallery-grid [data-card-index="' + targetIndex + '"]');

      await tile.evaluate((item, deltaX) => {
        const dispatchTouch = (type, points, changedPoints) => {
          const event = new Event(type, { bubbles: true, cancelable: true });

          Object.defineProperty(event, "touches", {
            configurable: true,
            value: points
          });

          Object.defineProperty(event, "changedTouches", {
            configurable: true,
            value: changedPoints || points
          });

          item.dispatchEvent(event);
        };

        const start = { clientX: 120, clientY: 180 };
        const end = { clientX: 120 + deltaX, clientY: 180 };

        dispatchTouch("touchstart", [start], []);
        dispatchTouch("touchend", [], [end]);
      }, dx);

      await page.waitForTimeout(250);
    };

    await swipeTile(80);

    let state = await page.evaluate((index) => ({
      decision: window.S.cards[index].decision
    }), targetIndex);

    assert(state.decision === "keep", "right gallery swipe did not mark the card Keep");

    await swipeTile(-80);

    state = await page.evaluate((index) => ({
      decision: window.S.cards[index].decision
    }), targetIndex);

    assert(state.decision === "cut", "left gallery swipe did not mark the card Cut");

    await closePage();
  });

  await test("tapping the card title opens the Info tab and focuses the name field", async () => {
    await reset();
    await page.locator("#stage .title").evaluate((element) => element.dispatchEvent(new MouseEvent("click", { bubbles: true }))); await page.waitForTimeout(300);
    const focused = await page.evaluate(() => document.activeElement && document.activeElement.id);
    assert(focused === "f_name", "focused element was " + focused);
    assert((await page.locator("#sheet-edit-t").textContent()) === "Edit name", "contextual name sheet title is missing");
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
    await reset();
    await tab("style");
    await page.locator('.tabs [data-tab="look"]').click();
    await page.locator("#studio-rarity button").nth(4).evaluate((element) => element.click()); await page.waitForTimeout(200);
    assert(await page.locator("#stage .card.legendary").count() === 1, "legendary class missing");
  });
  await test("PNG export renders without error via the Share sheet", async () => {
    await reset();
    await tab("share");
    await page.click('#sheet-share [data-studio="export"]');
    await page.waitForFunction(() => { const m = document.getElementById("md"); return !m.hidden && !!m.querySelector("img"); }, null, { timeout: 15000 }).catch(() => {});
    const msgText = await page.evaluate(() => [].map.call(document.querySelectorAll("[data-studio-status], #msg"), (n) => n.textContent).join(" "));
    assert(!/couldn|failed|error/i.test(msgText), "export message: " + msgText);
    const shown = await page.evaluate(() => { const m = document.getElementById("md"); return !m.hidden && !!m.querySelector("img"); });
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
      const cache = await caches.open("kbl-shell-v3");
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
    await desktop.waitForSelector("#studio-tools");
    const state = await desktop.evaluate(() => ({
      editorOpen: document.querySelector("#editor-sheet").open,
      editorPosition: getComputedStyle(document.querySelector("#editor-sheet")).position,
      toolsDisplay: getComputedStyle(document.querySelector("#studio-tools")).display,
      phoneDockDisplay: getComputedStyle(document.querySelector("#tabbar")).display,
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
      const targets = [...document.querySelectorAll("#topbar button, #tabbar button")];
      return {
        overflow: document.documentElement.scrollWidth - window.innerWidth,
        topbar: getComputedStyle(document.querySelector("#topbar")).display,
        smallTargets: targets.filter((button) => Math.min(button.getBoundingClientRect().width, button.getBoundingClientRect().height) < 44).length
      };
    });
    await android.click('#topbar [data-studio="picker"]');
    await android.fill("#studio-picker-search", "001");
    const pickerCount = await android.locator("#studio-picker-grid [data-picker-index]").count();
    await android.click("#md .ksheet__head .ksheet__done");
    await android.waitForTimeout(300);
    await android.click('#tabbar [data-tab-go="cards"]');
    await android.waitForSelector("#studio-gallery-grid [data-card-index]");
    const galleryVisible = await android.locator("#studio-gallery-grid").isVisible();
    const filterClosed = !(await android.locator(".studio-filter-panel").getAttribute("open"));
    await androidContext.close();
    assert(androidErrors.length === 0, androidErrors.join(" | ") || "Android emulation reported an error");
    assert(shell.topbar === "flex", "Android top bar did not use the mobile layout");
    assert(shell.overflow <= 1, "Android layout overflows by " + shell.overflow + "px");
    assert(shell.smallTargets === 0, shell.smallTargets + " Android mobile controls are below 44px");
    assert(pickerCount > 0 && galleryVisible && filterClosed, "Android picker, gallery, or collapsed filter failed");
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
