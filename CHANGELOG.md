# Changelog

All notable changes to Kablamity Card Studio. Versions correspond to Service Worker cache versions.

## [v1.19] — 2026-01-01

**3D pop-out + print reference SVGs (final spec drop)**

- Epic and Legendary cards get drop-shadow lift on art, header, stats, footer
- Legendary cards get gold-accent glow in shadows
- Print reference SVGs (`assets/print/`): bleed-guide, crop-marks, safe-area
- Closes the last two gaps against the original v1.0 spec

## [v1.18] — 2026-01-01

**Side-by-side variant compare**

- "Compare Variants" button appears in Art tab when 2+ variants exist
- Full-screen modal with horizontal-scroll mini cards
- Each mini card renders with its own crop, type overlay, texture, frame, FX
- Tap a variant to activate it and close the modal

## [v1.17] — 2026-01-01

**Crop & focus UI**

- New "Crop & Focus" section in Art tab (X, Y, Zoom sliders + Reset)
- Per-variant focus storage — each variant has its own crop
- Live preview during drag; persisted on slider release
- PNG export matches CSS crop math (cover + focus offset)
- Undo/redo works on focus changes

## [v1.16] — 2026-01-01

**Surface textures + frame selection**

- FX tab gains two new sections: Frame Style and Surface Texture
- 6 new SVG textures: Carbon Fiber, Ember Specks, Geometric Shards, Holo Rainbow, Liquid Chrome, Neon Grid
- 7 frame style options: Auto, Borderless, or any of 5 explicit rarity frames
- Frame override persists per card regardless of card rarity
- PNG export applies both textures and frame overrides

## [v1.15] — 2026-01-01

**Decorative type overlays**

- 6 SVG patterns — one per card type: scanlines (Character), carbon-fiber (Vehicle), reticle (Weapon), chat bubbles (Contact), GPS grid (Location), CCTV viewfinder (Event)
- Overlays render at subtle opacity via `mix-blend-mode: screen`
- PNG export includes type overlays
- Cards of different types now feel visually distinct, not just color-shifted

## [v1.14] — 2026-01-01

**Polish bundle**

- **Move Up / Move Down** — reorder cards in set; both cards renumber
- **Set tab stats** — type breakdown, rarity distribution, balance overview
- **Print sheet custom margins** — 0mm / 3mm / 5mm / 10mm options
- **SVG rarity frames** — better fidelity in PNG export AND on-screen (5 SVGs in `assets/frames/`)
- **Card back visual picker** — 5 thumbnails replacing the dropdown
- Card strip labels refresh live after renumber

## [v1.13] — 2026-01-01

**Duplicate card**

- New "Duplicate Card" button in Info tab → Actions section
- Duplicates name, stats, tags, and **art variants** (each blob copied to new card)
- New card lands at end of set with name suffix `(Copy)`
- All existing cards renumber
- Duplicate inherits `frameStyle`, `texture`, and set decision
- Name truncates to 40 chars; art status resets to `draft`

## [v1.12] — 2026-01-01

**Variant thumbnails + per-card undo history**

- Each variant row in Art tab shows a 32×44 thumbnail (cached after first load)
- Thumbnail cache revokes on variant delete / card switch
- **Per-card undo history** — switching cards preserves each card's undo/redo stack independently (up to 20 entries each)
- Destructive bulk ops still wipe history (by design)
- `KBL.storage.switchCard()` — proper undo state handoff between cards

## [v1.11] — 2026-01-01

**New card creation + position-derived numbering**

- "+ New Card" button at top of gallery
- Creates blank card at end of set with `Character`/`Common` defaults
- **Position-based renumbering** — all cards' numbers update when a new card is added or removed
- Card numbering is now `KBL-{position}/{total}`, always sequential
- Import ZIP renumbers to match imported positions
- Empty set shows "Your set is empty" message instead of "no match"

## [v1.10] — 2026-01-01

**Card flip animation + set metadata editor + modal slide-in**

- Card flip uses CSS 3D rotation (0.55s) instead of instant toggle
- Face and back are stacked in CSS grid with `backface-visibility: hidden`
- New "Set" tab in Studio modal — edit set name and set identifier
- Modal opens with a slide-up + fade animation (0.28s)
- Print sheet footer now uses the edited `meta.setName`
- `--sheet-half` transitions smoother

## [v1.9] — 2026-01-01

**Bulk operations + card search**

- Search box at top of gallery — matches name, subtitle, number, tags, ability text
- Bulk action bar: Approve, Reset (to pending), Mark Keep, Delete
- Counts update live with current filters
- Delete with confirmation; removes art blobs from IDB
- Undo/redo history cleared after bulk ops (by design)
- `KBL.storage.saveAll()` public API for bulk persistence

## [v1.8] — 2026-01-01

**Print guides + variant management**

- **Print guides** (toggleable in Export tab, default ON): corner crop marks, 3mm bleed outline (pink dashed), 3mm safe zone (cyan dashed), card label below
- **Variant list UI** in Art tab — add, rename, delete, switch active
- Variant actions: rename (prompt), delete (confirm)
- `_artId` falls back to first variant on delete of active
- Cancel-variant-upload supported — file picker opens only after clicking "+ Add Variant"

## [v1.7] — 2026-01-01

**Print options + card back SVGs + live back update**

- Print sheet options: paper size (A4/Letter) + grid layout (2×2/3×3/4×4)
- 5 card back SVGs (`assets/backs/`): classic, holo, dark, neon, custom
- Card back live updates when `cardBackId` changes in Info tab
- Card back preview thumbnail in Info tab (140px wide)
- `KBL.studio.refreshBackIfShowing()` — respects current flip state

## [v1.6] — 2026-01-01

**ZIP import + image downscaling**

- **Import ZIP** — upload `.kblset.zip`, parse set.json + art blobs, replace state
- Confirmation dialog before destructive replace
- Card validation on import (skipped cards logged as warnings)
- **`image-import.js`** — `createImageBitmap` → downscale to max 1890×2640 → `toBlob`
- MIME validation, 20 MB max source, 8192 px max dimension
- JPEG quality 0.85 on re-encode; PNG/WebP → PNG
- Extracted `downscaleImage` from inline editor code

## [v1.5] — 2026-01-01

**Export pipeline**

- **PNG export** — canvas rendering at 2× (1260×1760) or 3× (1890×2640)
- Awaits `document.fonts.ready` before drawing
- **ZIP export** — store-only ZIP via `Uint8Array` / `DataView` (zero-dep, ~50 lines)
- `set.json` (all cards) + `manifest.json` + `art/{cardId}/{variantId}.{ext}`
- **Print sheet** — A4 or Letter, 2×2/3×3/4×4 grid, `window.print()`
- Static peak state for CSS effects that can't render to canvas

## [v1.4] — 2026-01-01

**Studio — gallery, balance report, card strip, card back flip**

- Gallery modal (`▦` in topbar) with tile grid
- Card strip (`#card-strip`) — horizontal chip nav, 48px tall
- Card strip status dots — grey (pending), cyan (draft), green (approved)
- Balance report tab — total/balanced/overpowered/underpowered counts + lists
- Card back flip button (`↻` in top-right of canvas)
- Card back view shows fallback or SVG if available
- Sheet repositions above the new card strip

## [v1.3] — 2026-01-01

**Card renderer + editor tabs**

- `buildCardFace()` — generates card DOM matching `styles.css` classes
- All 6 tabs populate: Art (upload/status), Info (name/sub/rarity/tags/back/decision), Stats (cost/heat/limit/triad/analyzer), Text (spk/txt/flv), FX (selector), Export (stubs)
- Tilt engine: pointer + gyroscope → CSS vars `--rx`, `--ry`, `--tilt-deg`, `--px`, `--py`
- Undo/redo wired: `commit` before field mutation, `storage.setCard` after
- Real-time card preview updates on every field change
- Analyzer chip: `balanced` (cyan) / `overpowered` (gold) / `underpowered` (red)

## [v1.2] — 2026-01-01

**App controller**

- `KBL.state` — full state tree with 50 cards, order, currentCardId, editor state
- `storage.init()` — hydrates or seeds on first run
- Tab chips wire to `state.editor.activeTab`
- Undo/redo buttons wire to `storage.undo/redo`
- Bottom sheet states: `collapsed` (80px) / `half` (50vh) / `full` (90vh)
- Sheet drag handle — touch drag + tap-to-toggle + snap-to-nearest
- Service Worker registration with `controllerchange` reload
- Error banner via `window.onerror` + `unhandledrejection` (in index.html)

## [v1.1] — 2026-01-01

**Set 1 roster + persistence engine**

- 50 cards in `set1-data.js` — Set 1: The Leonida Collection
  - 8 Characters, 10 Vehicles, 10 Weapons, 8 Contacts, 8 Locations, 6 Events
- Cards authored to balance formula `11 + 3×cost` (from v1.4 C5)
- `storage.js` — localStorage persist, IndexedDB art_variants store
- `validateCard()` — schema validation on load
- `repairCard()` — normalizes variants, fixes dangling `_artId`, fills defaults
- `commit / undo / redo` — 20-entry stacks, cleared on card switch
- `seed()` on first load, `hydrate()` after

## [v1.0] — 2026-01-01

**App shell**

- `index.html` — semantic structure, script chain, PWA meta, error banner
- `manifest.json` — PWA manifest (standalone, portrait)
- `sw.js` — Cache-First service worker, version `kbl-static-v1.4`
- `css/styles.css` — topbar, stage, card shell, action strip, bottom sheet
- `css/effects.css` — 3D tilt container + all 5 shader effects
- `css/editor.css` — form fields, buttons, analyzer chips
- `css/studio.css` — gallery, print styles

---

## Design decisions (v1.3 / v1.4)

See `docs/decisions.md` for the full decision register covering:

- Balance formula `11 + 3×cost` (replaced v1.2's `4 + 3×cost`)
- Video export removed (CSS can't render to canvas)
- PDF via `window.print()` (server-binary wkhtmltopdf rejected)
- Blob storage instead of Base64 (33% smaller, faster)
- `.kblset.zip` instead of `.kblset.json` (art can't live in plain JSON)
- Multi-variant support added beyond single `_artId`
- `heat` field added beyond cost
- 6 tabs: Art / Info / Stats / Text / FX / Export