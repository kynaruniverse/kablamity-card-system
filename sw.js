/* Kablamity Card Studio — Service Worker
 * Cache-First strategy, version kbl-static-v1.4
 *
 * Bump CACHE_VERSION whenever cached assets change.
 * Old caches are auto-deleted on activate.
 */

'use strict';

const CACHE_VERSION = 'v1.19';
const CACHE_NAME = 'kbl-static-' + CACHE_VERSION;

// Precache list. Missing files are skipped (tolerant install) so we can
// add this SW before all assets exist without breaking the install.
const ASSETS = [
  './index.html',
  './manifest.json',

  './css/styles.css',
  './css/effects.css',
  './css/editor.css',
  './css/studio.css',

  './js/storage.js',
  './js/image-import.js',
  './js/set1-data.js',
  './js/exporter.js',
  './js/app.js',
  './js/editor.js',
  './js/studio.js',

    './assets/fonts/Anton.ttf',
    './assets/fonts/SourceSans3.ttf',

    './assets/backs/back_vice_city_classic.svg',
    './assets/backs/back_leonida_holo.svg',
    './assets/backs/back_kablamity_dark.svg',
    './assets/backs/back_miami_neon.svg',
    './assets/backs/back_blank_custom.svg',

      './assets/frames/frame_common.svg',
      './assets/frames/frame_uncommon.svg',
      './assets/frames/frame_rare.svg',
      './assets/frames/frame_epic.svg',
      './assets/frames/frame_legendary.svg',

      './assets/textures/type_character.svg',
      './assets/textures/type_vehicle.svg',
      './assets/textures/type_weapon.svg',
      './assets/textures/type_contact.svg',
      './assets/textures/type_location.svg',
      './assets/textures/type_event.svg',
      
        './assets/textures/carbon_fiber.svg',
        './assets/textures/ember_specks.svg',
        './assets/textures/geometric_shards.svg',
        './assets/textures/holo_rainbow.svg',
        './assets/textures/liquid_chrome.svg',
        './assets/textures/neon_grid.svg',
      
        './assets/print/bleed-guide.svg',
        './assets/print/crop-marks.svg',
        './assets/print/safe-area.svg'
      ];

// --- Install: precache assets, activate immediately ---
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => Promise.all(
        ASSETS.map((url) =>
          cache.add(url).catch(() => {
            // File doesn't exist yet — skip silently.
            // It will be picked up on the next cache-version bump.
          })
        )
      ))
      .then(() => self.skipWaiting())
  );
});

// --- Activate: remove old caches, claim clients ---
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith('kbl-static-') && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

// --- Fetch: cache-first, network fallback, then cache ---
self.addEventListener('fetch', (event) => {
  const req = event.request;

  // Only handle GET
  if (req.method !== 'GET') return;

  // Only handle same-origin
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;

      return fetch(req).then((res) => {
        // Don't cache non-OK or cross-origin responses
        if (!res || res.status !== 200 || res.type !== 'basic') {
          return res;
        }
        const clone = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, clone));
        return res;
      }).catch(() => {
        // Offline + nothing in cache
        if (req.mode === 'navigate') {
          return caches.match('./index.html').then((r) =>
            r || new Response('Offline', { status: 503, statusText: 'Offline' })
          );
        }
        return new Response('', { status: 504, statusText: 'Offline' });
      });
    })
  );
});

// --- Optional: manual skip-waiting ---
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});