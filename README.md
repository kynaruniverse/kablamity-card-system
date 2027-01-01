# Kablamity Card Studio

A mobile-first digital trading card creator studio — pure PWA, zero dependencies, zero server. Design, edit, balance, and export full trading card sets directly from your phone.

**Live app:** https://kynaruniverse.github.io/kablamity-card-system/

---

## What it does

A complete authoring workbench for fan-made trading cards. Everything runs client-side — no accounts, no cloud, no build tools. Your cards and artwork stay on your device.

**Workflow:** Design a card → upload art → balance stats → pick a frame → export as PNG / set archive / print sheet → import back on any device.

---

## Features

### Card editing
- **Six-tab editor:** Art · Info · Stats · Text · FX · Export
- **Live 3D card canvas** with tilt + gyroscope
- **50-card seed set** — Set 1: The Leonida Collection
- **Create, duplicate, delete, reorder** cards
- **Per-card undo/redo** — history preserved across card switches
- **Real-time balance analyzer** — flags overpowered/underpowered cards vs `11 + 3×cost` budget

### Art & visuals
- **Image upload** — JPEG/PNG/WebP, auto-downscaled to 1890×2640, stored as Blob in IndexedDB
- **Per-variant crop & focus** — X/Y position + zoom, live preview
- **Multiple art variants** per card, side-by-side compare modal
- **Card back flip** — 5 variants (Classic, Holo, Dark, Neon, Custom)
- **5 rarity frames** — bronze, silver, gold, magenta, platinum (SVG)
- **5 shader effects** — Neon Edge Sweep, Afterburn Aura, Cosmic Starlight, Refractive Prism, Holo Foil
- **6 type overlays** — decorative patterns per category
- **6 surface textures** — Carbon Fiber, Ember Specks, Geometric Shards, Holo Rainbow, Liquid Chrome, Neon Grid
- **Frame override** — force any rarity frame regardless of card rarity
- **3D pop-out lift** for Epic and Legendary cards

### Set management
- **Gallery view** — filter by status, decision, rarity; search by name/number/tags
- **Bulk operations** — approve, reset, keep, delete (respects current filters)
- **Balance overview** — type breakdown, rarity distribution, overpowered/underpowered counts
- **Set metadata** — name and identifier (used in print sheets + ZIP manifest)

### Export pipelines
- **PNG** — 2× (1260×1760) or 3× (1890×2640), matches screen render
- **Set archive** — `.kblset.zip` (JSON + art blobs), fully round-trippable
- **Print sheet** — A4 / US Letter, 2×2 / 3×3 / 4×4 grid, 0/3/5/10mm margins, optional crop/bleed/safe guides
- **Card back export** — included in flip view

### Offline & PWA
- **Service Worker** — Cache-First, auto-updates on version bump
- **Installable** — Add to Home Screen on Android
- **Air-gapped** — works fully offline after first load
- **Local storage** — `localStorage` for metadata, IndexedDB for art blobs

---

## Browser support

- **Chrome / Edge** (Android, desktop) — full support
- **Safari** (iOS 16.4+) — full support
- **Firefox** (recent) — full support

Requires: `DecompressionStream` (for ZIP import), `createImageBitmap`, service workers.

---

## Architecture

Pure static site. No build step, no npm dependencies, no bundler.

```
kablamity-card-system/
├── index.html          Entry point + script chain
├── manifest.json       PWA manifest
├── sw.js               Service Worker (cache-first)
├── css/
│   ├── styles.css      Layout, type skins, rarity frames, textures
│   ├── effects.css     CSS 3D tilt engine + shader effects
│   ├── editor.css      Bottom sheet, form controls, variant thumbnails
│   └── studio.css      Gallery modal, print styles, card flip
├── js/
│   ├── storage.js      localStorage + IndexedDB + undo/redo
│   ├── image-import.js Image validation, downscaling, Blob output
│   ├── set1-data.js    50-card Set 1 roster
│   ├── exporter.js     PNG canvas render, ZIP pack/unpack, print sheet
│   ├── app.js          Boot controller, state, tab wiring
│   ├── editor.js       Card face DOM, editor tabs, tilt engine
│   └── studio.js       Gallery, search, bulk ops, balance report
├── assets/
│   ├── fonts/          Anton.ttf, SourceSans3.ttf
│   ├── backs/          5 card back SVGs
│   ├── frames/         5 rarity frame SVGs
│   ├── print/          3 print reference SVGs
│   └── textures/       6 type overlays + 6 surface textures
├── tests/
│   └── smoke.cjs       Playwright smoke test
└── docs/
    └── decisions.md    Architecture decision register
```

**Script load order** (enforced via `<script defer>`):

```
storage → image-import → set1-data → exporter → app → editor → studio
```

**Namespace:** Single global `window.KBL` — no ES modules, no bundler.

**Storage:**
- `localStorage['kbl_v5']` — card metadata, set info, UI state (compact JSON)
- `IndexedDB['kablamity-card-studio']` → `art_variants` store (raw `Blob` objects, composite key `['cardId', 'variantId']`)

**Fallback:** If IndexedDB is unavailable (Safari private mode, etc.), art lives in memory for the session. A banner appears; core editing still works.

---

## Development workflow

The app is developed using **Spck Editor** (mobile) → **GitHub** → **GitHub Pages**.

**Per-file loop:**
1. Paste file content into the correct location in Spck
2. Tap **Preview** for a quick check (limitations: SW, IDB may be blocked)
3. Push via Spck → **Git** → commit → push
4. Wait ~30–60s for Pages to rebuild
5. Open the Pages URL for full verification

**No terminal, no npm, no local server needed.** Everything happens on the phone.

### Cache busting

The Service Worker caches all app assets. When modifying any existing file, the `CACHE_VERSION` constant in `sw.js` **must be bumped** or clients will serve the old cached version. Pattern:

```js
const CACHE_VERSION = 'v1.19';  // increment on every drop
```

When the new SW activates, `clients.claim()` + a `controllerchange` listener triggers a one-time page reload.

### Testing

CI runs on every push via GitHub Actions:

```
Node 20 → npm ci → npx playwright install chromium → npm test
```

`npm test` runs `tests/smoke.cjs` — a Playwright test that:
- Starts a local static server on a random port
- Opens the app in headless Chromium
- Asserts ~25 structural invariants (50 cards loaded, card face renders, tabs work, gallery opens, SW registered, no JS errors)

Runs in ~10 seconds. Green checkmark means no regressions.

### First-run state

On first load with no localStorage, Set 1 seeds automatically:
- 50 cards from `js/set1-data.js`
- All cards `artStatus: "pending"`, `setDecision: "keep"`
- Current card = KBL-001 (Lucia Caminos)
- Art tab active, sheet collapsed

---

## Known limitations

- **No video export** — CSS shaders can't render to canvas (MediaRecorder captures canvas only). Removed from scope by design.
- **No PDF export** — `window.print()` on a canvas → "Save as PDF" is the workflow. wkhtmltopdf requires a server.
- **No true 3D pop-out** — Epic/Legendary cards get drop-shadow lift instead of ML-based subject segmentation. Would require per-image masks.
- **Print sheet guides are canvas-drawn** — `assets/print/*.svg` are reference documentation, not runtime overlays.
- **Balance formula is advisory** — the `11 + 3×cost` budget with ±3 tolerance is a design guideline, not a rule. Legendaries are meant to flag as overpowered.
- **Card numbering is positional** — deleting a card renumbers everything after it. Set stays sequential; historical card IDs are not preserved in the number.

---

## Version history

See [CHANGELOG.md](CHANGELOG.md).

---

## License

Personal project. No license currently specified.