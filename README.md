# kablamity card system

A fan-made GTA 6 trading card design system with full-bleed art, chamfered frames, hex stat badges, glass ability panels, six card type skins, five rarity finishes, an experimental visual-effect lab, tilt-driven lighting, tap-to-inspect, and PNG/JSON export.

This is a static HTML/CSS/JavaScript project with no build step and no package manager.

## Project structure

```text
kablamity-card-system/
├── index.html             page markup
├── css/
│   ├── styles.css         shared layout, fonts, card skins and rarity frames
│   ├── effects.css        visual-effect layers and animation
│   ├── editor.css         editor and Card Lab layout
│   └── studio.css         Card Creator Studio workspace tools
├── js/
│   ├── app.js             card data, renderer and base export logic
│   ├── editor.js          editor tabs, history, preferences and Card Lab tools
│   └── studio.js          gallery, readiness, themes, capture and Studio actions
├── assets/
│   ├── Anton.ttf          display font
│   ├── SourceSans3.ttf    body font
│   ├── holo-texture.jpg   legendary holo texture
│   ├── img1.jpg           card art asset 1
│   ├── img2.jpg           card art asset 2
│   └── textures/          reusable SVG foil and surface overlays

├── .nojekyll              GitHub Pages configuration
├── tests/                 Playwright browser regression tests
├── playwright.config.js   local static-server test configuration
├── package.json           QA-only test scripts and dependency manifest
├── package-lock.json      reproducible QA dependency lockfile
├── .github/workflows/     GitHub Actions quality checks
└── README.md
```

The large Base64 strings have been removed from the code. Fonts and images are normal files in `assets/`. Uploaded artwork remains card-specific and is added through the Artwork upload control. The `assets/textures/` library is separate: it contains reusable local SVG overlays that can be applied to cards without replacing or embedding the uploaded artwork.

## Preview locally

Use a local server so the external stylesheet and PNG exporter work correctly:

```bash
cd kablamity-card-system
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

Opening `index.html` directly may display the page, but browsers can block the stylesheet fetch used by **Export PNG** on `file://` URLs. GitHub Pages and other web hosts work normally.

## Host on GitHub Pages

1. Create a new GitHub repository.
2. Upload the contents of this folder so `index.html` is at the repository root.
3. Open **Settings → Pages**.
4. Under **Build and deployment**, choose **Deploy from a branch**.
5. Choose the `main` branch and `/ (root)`, then click **Save**.
6. GitHub will publish the site at `https://<your-username>.github.io/<repository-name>/`.

The project has no build command and does not require npm, Node.js, or any framework.

## Using the page

- Use **‹ / ›** or the dropdown to switch cards; **+ New** adds a card.
- The **Edit card** panel contains a Quick Action Hub for uploading/removing art, exporting PNGs, changing visual effects, and adjusting art focus. It also preserves card details, stats, rarity, tags, card count, and art settings. Changes are saved in browser local storage.
- The **Visual effect** dropdown in the editor lets you compare the rarity default with Prism foil, Geometric holo, Fractured glass, Ember drift, Cyber scanlines, Liquid chrome, and X-ray lens treatments. The selected effect is saved per card.

- Click or tap the card to open the inspection view.
- **Export PNG** renders the current card; **Download card data (JSON)** exports the set.
- The Visual effect menu includes Rarity default, Prism foil, Geometric holo, Fractured glass, Ember drift, Cyber scanlines, Liquid chrome, X-ray lens, 2.5D Parallax, and BUSTED Strobe.
- On phones, enable tilt to control the holo lighting with the gyroscope. On desktop, move the pointer over the card.

## Card Lab upgrade

The Card Lab toolbar adds Undo/Redo history, saved effect presets, Low/Balanced/High quality modes, reduced-motion and high-contrast controls, and a readiness checklist. The editor is organized into Quick Actions, Identity, Stats, Ability, Artwork, and Advanced tabs. Artwork controls include effect preview cards, per-card effect intensity, front/back preview, fullscreen preview, and a before/after comparison.

The Advanced tab includes a reversible batch test for applying an effect to every card of a selected rarity. It previews the change before confirmation and preserves all other card data. Existing fields—including **Cards in set**—remain available, and the original rarity frame system, card navigation, local storage, art upload, JSON export, inspection modal, and PNG export are retained.

The set, characters, and names are fan-made and not affiliated with Rockstar Games.

## Card Creator Studio upgrade

The Studio layer adds a visual deck gallery with search, filters, sorting, selection, bulk actions, drag-to-reorder, set-readiness metrics, workspace themes, save-state feedback, a mobile action bar, capture mode, direct artwork drag/zoom, crop and focal-point controls, clickable card-field focus, a studio-light joystick, side-by-side effect comparison, multi-image gallery drop, keyboard shortcuts, print-bleed preview, an Export Center, portable project files, print-sheet preview, and batch set ZIP export.

On mobile, the workspace intentionally prioritizes the card preview: the card is larger and centered, desktop-density toolbars are hidden, and secondary Studio actions are grouped behind the **More** drawer.

The Organize gallery supports card sorting, multi-selection, bulk duplicate/delete/texture actions, and native drag-to-reorder. The Export Center provides current-card PNG, complete-set ZIP, portable project JSON, and print-sheet outputs. Crop & focus stores artwork position and zoom per card without changing the uploaded source image.

Additional visual presets include Neon haze, Signal glitch, Warning flash, and Dust particles. Production support assets are kept separately in `assets/frames/`, `assets/print/`, and `assets/backs/`.

The gameplay-board images and gameplay-video concepts discussed separately are design mockups only. Game development has not started, and there is no game repository.

## Automated QA

The repository includes a QA-only Playwright suite in `tests/gallery.spec.js`. It covers gallery search, filtering, sorting, selection, bulk texture application, bulk duplicate/delete safety, individual card actions, drag-to-reorder edge cases, local-storage persistence, corrupt artwork-upload failures, large card sets, large Base64-backed project files, and portable project-file downloads. It does not add a game runtime or a production build step.

After installing Node.js and the test dependency, run the suite locally with:

```bash
npm install
npx playwright install chromium
npm test
```

GitHub Actions runs the same checks on pushes and pull requests through `.github/workflows/qa.yml`. The workflow installs Playwright and Chromium in the runner; browser binaries and `node_modules` are intentionally not included in the repository ZIP.

## Texture library

Open **Texture library** in the Studio toolbar to test Holo rainbow, Geometric shards, Cyber scanlines, Liquid chrome, Carbon fiber, Neon grid, Ember specks, or no texture on the current card. The selected texture is saved with that card and is included in PNG/ZIP renders as a local asset layer. The SVG textures are original production utilities for this card-design tool, not gameplay assets.
