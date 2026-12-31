#!/usr/bin/env node
/* ==========================================================================
   Kablamity Card Studio — smoke test
   Runs under Node 20+ with Playwright (chromium).
   Starts a local static server, opens the app, asserts key invariants.
   Exit 0 on pass, 1 on failure.
   ========================================================================== */

'use strict';

const http = require('http');
const fs   = require('fs');
const path = require('path');
const { URL } = require('url');

/* Load chromium — try playwright first, then @playwright/test */
let chromium;
try {
  chromium = require('playwright').chromium;
} catch (_) {
  try {
    chromium = require('@playwright/test').chromium;
  } catch (_2) {
    console.error('FATAL: neither "playwright" nor "@playwright/test" is installed.');
    console.error('Run: npm install -D playwright');
    process.exit(1);
  }
}

const ROOT = path.resolve(__dirname, '..');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg':  'image/svg+xml',
  '.ttf':  'font/ttf',
  '.png':  'image/png',
  '.jpg':  'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico':  'image/x-icon',
  '.txt':  'text/plain; charset=utf-8'
};

function startServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      try {
        const u = new URL(req.url, 'http://localhost');
        let p = decodeURIComponent(u.pathname);
        if (p === '/' || p === '') p = '/index.html';
        const filePath = path.join(ROOT, p);
        if (!filePath.startsWith(ROOT + path.sep) && filePath !== ROOT) {
          res.writeHead(403); res.end('Forbidden'); return;
        }
        fs.readFile(filePath, (err, data) => {
          if (err) {
            if (p !== '/index.html') {
              const idx = path.join(ROOT, 'index.html');
              fs.readFile(idx, (err2, idxData) => {
                if (err2) { res.writeHead(404); res.end('Not Found'); return; }
                res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
                res.end(idxData);
              });
              return;
            }
            res.writeHead(404); res.end('Not Found'); return;
          }
          const ext = path.extname(filePath).toLowerCase();
          res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
          res.end(data);
        });
      } catch (_) {
        res.writeHead(500); res.end('Server error');
      }
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function main() {
  console.log('[smoke] starting local server…');
  const { server, port } = await startServer();
  const baseUrl = `http://127.0.0.1:${port}/`;
  console.log(`[smoke] server up at ${baseUrl}`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 412, height: 915 },
    deviceScaleFactor: 1
  });
  const page = await context.newPage();

  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', (err) => pageErrors.push(err.message || String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });

  const failures = [];
  const check = (name, cond, detail) => {
    if (cond) console.log(`  ok   ${name}`);
    else      { console.log(`  FAIL ${name}${detail ? ' — ' + detail : ''}`); failures.push(name); }
  };

  try {
    console.log('[smoke] navigating…');
    await page.goto(baseUrl, { waitUntil: 'load', timeout: 30000 });

    await page.waitForFunction(
      () => window.KBL && window.KBL.state && window.KBL.state.cards && window.KBL.state.cards.size >= 50,
      { timeout: 20000 }
    );
    console.log('[smoke] app ready');

    /* --- Structural DOM --- */
    check('page title contains "Kablamity"', (await page.title()).includes('Kablamity'));
    check('#topbar exists',          await page.locator('#topbar').count() > 0);
    check('#card-canvas exists',     await page.locator('#card-canvas').count() > 0);
    check('#action-strip exists',    await page.locator('#action-strip').count() > 0);
    check('#sheet exists',           await page.locator('#sheet').count() > 0);
    check('#card-strip exists (injected)',    await page.locator('#card-strip').count() > 0);
    check('#gallery-modal exists (injected)', await page.locator('#gallery-modal').count() > 0);
    check('#btn-flip exists (injected)',      await page.locator('#btn-flip').count() > 0);
    check('#btn-gallery exists (injected)',   await page.locator('#btn-gallery').count() > 0);

    /* --- State --- */
    const cardCount = await page.evaluate(() => KBL.state.cards.size);
    check('50 cards in state', cardCount >= 50, `got ${cardCount}`);
    check('currentCardId set', !!(await page.evaluate(() => KBL.state.currentCardId)));

    /* --- Card face rendered --- */
    await page.waitForSelector('#card-canvas .card-face', { timeout: 5000 });
    check('card face rendered in #card-canvas', true);
    check('card name visible',       await page.locator('#card-canvas .card-name').count() > 0);
    check('card stats visible',      await page.locator('#card-canvas .card-stats li').count() >= 1);

    /* --- Card strip populated --- */
    const chipCount = await page.locator('#card-strip .card-chip').count();
    check('50 card chips in strip', chipCount === 50, `got ${chipCount}`);

    /* --- Error banner is hidden --- */
    const errBannerHidden = await page.locator('#error-banner').evaluate(
      (el) => el.hidden || getComputedStyle(el).display === 'none'
    );
    check('error banner hidden', errBannerHidden);

    /* --- Sheet controls --- */
    const fileInput = await page.locator('#f-artFile').count();
    check('Art tab shows file input', fileInput > 0);

    /* --- Tab switching --- */
    await page.locator('.tab-chip[data-tab="info"]').click();
    await page.waitForTimeout(250);
    const infoActive = await page.locator('.tab-chip[data-tab="info"]')
      .evaluate((el) => el.classList.contains('is-active'));
    check('Info tab activates on click', infoActive);

    const sheetTitle = (await page.locator('#sheet-title').textContent() || '').trim();
    check('sheet title updates to "Info"', sheetTitle === 'Info', `got "${sheetTitle}"`);

    const nameInput = await page.locator('#f-nam').count();
    check('Info tab shows name input', nameInput > 0);

    /* --- Gallery open/close --- */
    await page.locator('#btn-gallery').click();
    await page.waitForTimeout(300);
    const modalVisible = await page.locator('#gallery-modal').evaluate((el) => !el.hidden);
    check('gallery modal opens', modalVisible);

    const tileCount = await page.locator('.gallery-tile').count();
    check('50 tiles in gallery', tileCount === 50, `got ${tileCount}`);

    await page.locator('.modal-close').click();
    await page.waitForTimeout(200);

    /* --- Undo/redo initial state --- */
    const undoDisabled = await page.locator('#btn-undo').evaluate((el) => el.disabled);
    check('undo button disabled initially', undoDisabled);

    /* --- No JS errors --- */
    check('no page errors', pageErrors.length === 0, pageErrors.join(' | '));

    const jsConsoleErrors = consoleErrors.filter((e) =>
      !e.includes('Failed to load resource') && !e.includes('favicon')
    );
    check('no console JS errors', jsConsoleErrors.length === 0, jsConsoleErrors.join(' | '));

    /* --- Service Worker registration --- */
    const sw = await page.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return { ok: false, reason: 'not supported' };
      try {
        const reg = await navigator.serviceWorker.getRegistration();
        if (!reg) return { ok: false, reason: 'no registration' };
        return { ok: true, scope: reg.scope, active: !!reg.active };
      } catch (e) {
        return { ok: false, reason: e.message };
      }
    });
    check('service worker registered', sw.ok, sw.reason || '');
    if (sw.ok) console.log(`       scope=${sw.scope} active=${sw.active}`);

  } catch (err) {
    console.error('[smoke] exception:', err && err.message ? err.message : err);
    failures.push('exception: ' + (err && err.message ? err.message : err));
  } finally {
    await context.close().catch(() => {});
    await browser.close().catch(() => {});
    server.close();
  }

  console.log('');
  if (failures.length > 0) {
    console.error(`[smoke] FAIL — ${failures.length} check(s) failed:`);
    failures.forEach((f) => console.error('  - ' + f));
    process.exit(1);
  }
  console.log('[smoke] PASS — all checks green');
  process.exit(0);
}

main().catch((err) => {
  console.error('[smoke] fatal:', err);
  process.exit(1);
});