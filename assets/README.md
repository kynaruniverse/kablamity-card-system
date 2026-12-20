# Assets

Everything the app loads at runtime lives here. Nothing in this folder is a test fixture or a build artefact.

| Folder or file | What it is | Source and licence |
|---|---|---|
| `fonts/Anton-Regular.woff2` | Card titles and headings | Anton, SIL Open Font License 1.1 (`fonts/OFL-Anton.txt`) |
| `fonts/SourceSans3-VF.woff2` | Body text (variable weight 200 to 900) | Source Sans 3, SIL Open Font License 1.1 (`fonts/OFL-SourceSans3.txt`) |
| `frames/` | Rarity frame overlays, 630 x 880 viewBox, chamfered to match the card shape | Original artwork for this project |
| `backs/` | Card back designs. Wordmarks are outlined paths (drawn from Anton), so they look the same on every device and in exports | Original artwork for this project |
| `textures/` | Tileable overlay textures for the texture library | Original artwork for this project |
| `print/` | Bleed, crop and safe-area guides drawn over printed cards | Original artwork for this project |
| `fx/shards.webp`, `fx/grain.webp` | Generated facet map for the Geometric holo effect and film grain for Neon haze (made with a script, no third-party artwork) | Original artwork for this project |
| `holo-texture.webp` | Rainbow facet texture used by the holographic effect | Original artwork for this project |
| `icons/` | PWA icons: `icon-192`/`icon-512` (any), `icon-maskable-512` (full bleed, glyph inside the 80% safe zone), `apple-touch-icon` (180). Editable sources are in `icons/src/` | Original artwork for this project |
| `favicon.svg` | Browser tab icon | Original artwork for this project |
| `screenshots/` | Phone screenshots used by the install prompt in `manifest.webmanifest` (not cached offline) | Captured from this app |

## Rules for changes

- Fonts: keep the licence file next to the font. If you add a font, add its licence here too.
- Frames and backs are loaded as images, so they cannot use page fonts. Convert any text to outlines.
- Frame artwork should keep its rims inside roughly 16 to 44 units from the edge so card text stays clear.
- After adding or removing a file that the app loads, update the precache list in `sw.js` and bump `CACHE`.
- Test images do not belong here. Use `tests/fixtures/`.
- To rebuild the PNG icons from `icons/src/*.svg`, render each SVG at 512 (or 192, 180) pixels. The maskable source already has the extra padding.
