# kablamity card system

A fan-made GTA 6 trading card design system with full-bleed art, chamfered frames, hex stat badges, glass ability panels, six card type skins, five rarity finishes, an experimental visual-effect lab, tilt-driven lighting, tap-to-inspect, and PNG/JSON export.

This is a static HTML/CSS/JavaScript project with no build step and no package manager.

## Project structure

```text
kablamity-card-system/
├── index.html             page markup
├── css/
│   └── styles.css         all visual styles, fonts and card skins
├── js/
│   └── app.js             card data, renderer, editor and export logic
├── assets/
│   ├── Anton.ttf          display font
│   ├── SourceSans3.ttf    body font
│   ├── holo-texture.jpg   legendary holo texture
│   ├── img1.jpg           card art asset 1
│   └── img2.jpg           card art asset 2

├── .nojekyll              GitHub Pages configuration
└── README.md
```

The large Base64 strings have been removed from the code. Fonts and images are now normal files in `assets/`, the stylesheet is in `css/styles.css`, and the behavior is in `js/app.js`.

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

The set, characters, and names are fan-made and not affiliated with Rockstar Games.
