# kablamity card system

A card design system for a fan-made GTA 6 trading card set called **kablamity**: full-bleed art, chamfered frames, hex stat badges, a glass ability panel, six type skins and five rarity finishes, with tilt-driven holo effects and a tap-to-inspect view.

This is a fully static site. There is no build step, no package manager, and no external requests: fonts and card art are embedded, so it also works offline.

## Files

```
kablamity-card-system/
├── index.html   page markup and the embedded stylesheet
├── js/
│   └── app.js   card data, renderer, editor, export and tilt effects
├── .nojekyll    tells GitHub Pages to serve files as-is
└── README.md
```

The stylesheet stays inside `index.html` on purpose. The card PNG exporter serializes the page's `<style id="css">` contents into an SVG before rasterizing it, and browsers block reading an external stylesheet from a local `file://` page. Keeping it in the document is what lets "Export PNG" work identically whether the site is hosted or opened straight from disk.

## Changes from the original single file

The only code change is one fix: the "+ New" button passed its arguments one position off (the flavour slot was missing), so the new card was created without a rarity and the next render threw. The call now passes the empty flavour value, and new cards work and persist correctly.

## Preview locally

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.

## Host on GitHub Pages

1. Create a new repository on GitHub.
2. Upload everything in this folder so `index.html` sits at the repository root (drag and drop works, or use `git`).
3. In the repository, go to **Settings → Pages**.
4. Under **Build and deployment**, set **Source** to *Deploy from a branch*.
5. Choose the `main` branch and the `/ (root)` folder, then click **Save**.
6. Wait a minute for the first deploy; the site appears at `https://<your-username>.github.io/<repository-name>/`.

Every later push to `main` updates the site automatically.

## Using the page

- **‹ / › and the dropdown** switch between cards; **+ New** adds one.
- The **Edit card** panel changes the name, type, cost, stats, rarity, art status and tags. Edits are saved in the browser's local storage.
- Clicking or tapping the card opens an inspect view with the full text.
- **Export PNG** renders the current card at 340 px wide (3× pixel density); **Download card data (JSON)** exports the whole set.
- On phones, the **Enable tilt** button turns on gyroscope-driven holo movement (iOS asks for motion permission). On desktop, moving the pointer across the card drives the light.

## Notes

- Card data lives in `localStorage`, so edits are per-browser, not shared between visitors.
- A modern browser is required (container queries, `backdrop-filter`, CSS custom properties).
- The set, characters and names are fan-made and not affiliated with Rockstar Games.
