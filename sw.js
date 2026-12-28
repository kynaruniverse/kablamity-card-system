/* Kablamity Card Studio service worker: works offline, always fetches fresh files when online. */
var CACHE = "kbl-shell-v28";
var SHELL = [
  "./",
  "assets/backs/dark-test.svg",
  "assets/backs/gator-vault.webp", "assets/backs/chrome-blast.webp", "assets/backs/storm-eye.webp",
  "assets/backs/holographic.svg",
  "assets/backs/prototype.svg",
  "assets/backs/standard.svg",
  "assets/fonts/Anton-Regular.woff2",
  "assets/fonts/SourceSans3-VF.woff2",
  "assets/favicon.svg",
  "assets/fx/grain.webp",
  "assets/fx/shards.webp",
  "assets/frames/common-bronze.svg",
  "assets/frames/epic-magenta.svg",
  "assets/frames/legendary-holo.svg",
  "assets/frames/rare-gold.svg",
  "assets/frames/uncommon-silver.svg",
  "assets/icons/icon-192.png",
  "assets/icons/apple-touch-icon.png",
  "assets/icons/icon-512.png",
  "assets/icons/icon-maskable-512.png",
  "assets/holo-texture.webp",
  "assets/print/bleed-guide.svg",
  "assets/print/crop-marks.svg",
  "assets/print/safe-area.svg",
  "assets/textures/carbon-fiber.svg",
  "assets/textures/ember-specks.svg",
  "assets/textures/geometric-shards.svg",
  "assets/textures/holo-rainbow.svg",
  "assets/textures/liquid-chrome.svg",
  "assets/textures/neon-grid.svg",
  "css/editor.css",
  "css/effects.css",
  "css/phone.css", "./assets/kbl-placeholder.svg", "./assets/kbl-weave.svg", "./assets/kbl-emblem.svg",
  "js/redesign.js",
  "css/studio.css",
  "css/styles.css",
  "index.html",
  "js/boot.js",
  "js/app.js",
  "js/editor.js",
  "js/image-import.js",
  "js/mobile-workspace.js",
  "js/pages.js",
  "js/quicksave.js",
  "js/set1-data.js",
  "js/storage.js",
  "js/studio.js",
  "js/print-export.js",
  "js/preinit.js",
  "js/register-sw.js",
  "js/vendor/fflate.min.js",
  "js/vendor/modern-screenshot.mjs",
  "js/vendor/pdf-lib.min.js"
];

self.addEventListener("install", function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) { return cache.addAll(SHELL); }).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

/* Network first, cache fallback: edits to the app show up straight away, and it still opens offline. */
self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith(
    fetch(req).then(function (res) {
      if (res && res.ok && res.type === "basic") {
        var copy = res.clone();
        caches.open(CACHE).then(function (cache) { cache.put(req, copy); });
      }
      return res;
    }).catch(function () {
      return caches.match(req).then(function (hit) {
        return hit || (req.mode === "navigate" ? caches.match("index.html") : Response.error());
      });
    })
  );
});
