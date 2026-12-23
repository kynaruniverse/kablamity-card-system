/* Persistent card artwork storage. Card metadata stays in localStorage; image data lives in IndexedDB. */
(function () {
  "use strict";

  var STORAGE_KEY = "kbl_v5";
  var DB_NAME = "kablamity-card-studio";
  var DB_VERSION = 1;
  var STORE_NAME = "artwork";
  var db = null;
  var queue = Promise.resolve();
  var knownImages = {};
  var api = {
    initialState: null,
    available: false,
    startupWarning: "",
    readFailed: false,
    stale: false,
    init: init,
    save: save
  };
  window.KBLStorage = api;

  window.addEventListener("storage", function (event) {
    if (event.key === STORAGE_KEY) api.stale = true;
  });

  function makeId() {
    return "art-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 11);
  }

  function parseSavedState() {
    var raw = null;
    try {
      raw = localStorage.getItem(STORAGE_KEY);
      var value = raw ? JSON.parse(raw) : null;
      if (!value || !Array.isArray(value.cards) || !value.cards.length) {
        if (raw) throw new Error("invalid-saved-state");
        return null;
      }
      return value;
    } catch (err) {
      if (raw) {
        api.readFailed = true;
        api.startupWarning = "Saved project metadata is damaged. Import a backup or reset everything before saving.";
        try { localStorage.setItem(STORAGE_KEY + "_recovery", raw); } catch (recoveryError) {}
      } else {
        api.startupWarning = "Saved project metadata could not be read.";
      }
      return null;
    }
  }

  function openDatabase() {
    return new Promise(function (resolve, reject) {
      if (!window.indexedDB) return reject(new Error("IndexedDB is not available in this browser."));
      var request;
      try { request = indexedDB.open(DB_NAME, DB_VERSION); } catch (err) { reject(err); return; }
      request.onupgradeneeded = function () {
        var database = request.result;
        if (!database.objectStoreNames.contains(STORE_NAME)) database.createObjectStore(STORE_NAME, { keyPath: "id" });
      };
      request.onsuccess = function () { db = request.result; resolve(db); };
      request.onerror = function () { reject(request.error || new Error("Could not open artwork storage.")); };
      request.onblocked = function () { reject(new Error("Artwork storage is blocked by another tab.")); };
    });
  }

  function transactionDone(tx) {
    return new Promise(function (resolve, reject) {
      tx.oncomplete = function () { resolve(); };
      tx.onerror = function () { reject(tx.error || new Error("Artwork storage transaction failed.")); };
      tx.onabort = function () { reject(tx.error || new Error("Artwork storage transaction was cancelled.")); };
    });
  }

  function assignIds(cards) {
    var used = {};
    cards.forEach(function (card) {
      if (!card || typeof card !== "object") return;
      var activeIndex = Array.isArray(card.artVariants)
        ? card.artVariants.findIndex(function (variant) { return variant && variant._artId === card.activeVariant; })
        : -1;
      var id = card._artId;
      if (!id || used[id]) card._artId = id = makeId();
      used[id] = true;
      if (!Array.isArray(card.artVariants)) card.artVariants = [];
      card.artVariants.forEach(function (variant) {
        if (!variant || typeof variant !== "object") return;
        var variantId = variant._artId;
        if (!variantId || used[variantId]) variant._artId = variantId = makeId();
        used[variantId] = true;
      });
      if (activeIndex >= 0) card.activeVariant = card.artVariants[activeIndex]._artId;
    });
  }

  function stripImages(state) {
    var copy = JSON.parse(JSON.stringify(state));
    assignIds(copy.cards);
    copy.cards.forEach(function (card) {
      delete card.img;
      delete card.cutout;
      (card.artVariants || []).forEach(function (variant) { delete variant.img; delete variant.cutout; });
    });
    return copy;
  }

  function writeImages(records, removals) {
    if ((!records.length && !removals.length)) return Promise.resolve();
    var tx = db.transaction(STORE_NAME, "readwrite");
    var store = tx.objectStore(STORE_NAME);
    records.forEach(function (record) { store.put(record); });
    removals.forEach(function (id) { store.delete(id); });
    return transactionDone(tx);
  }

  function hydrate(state) {
    if (!state) return Promise.resolve(null);
    assignIds(state.cards);
    if (!db) {
      return Promise.resolve(state);
    }
    return new Promise(function (resolve, reject) {
      var tx = db.transaction(STORE_NAME, "readonly");
      var request = tx.objectStore(STORE_NAME).getAll();
      request.onsuccess = function () {
        var stored = {};
        (request.result || []).forEach(function (record) { stored[record.id] = record.data; });
        var legacyRecords = [];
        state.cards.forEach(function (card) {
          var cutKey = card._artId + "-cut";
          if (card.cutout) {
            legacyRecords.push({ id: cutKey, data: card.cutout });
            knownImages[cutKey] = card.cutout;
          } else if (stored[cutKey]) {
            card.cutout = stored[cutKey];
            knownImages[cutKey] = stored[cutKey];
          }
          (card.artVariants || []).forEach(function (variant) {
            var variantCut = variant._artId + "-cut";
            if (variant.cutout) {
              legacyRecords.push({ id: variantCut, data: variant.cutout });
              knownImages[variantCut] = variant.cutout;
            } else if (stored[variantCut]) {
              variant.cutout = stored[variantCut];
              knownImages[variantCut] = stored[variantCut];
            }
          });
          if (card.img) {
            legacyRecords.push({ id: card._artId, data: card.img });
            knownImages[card._artId] = card.img;
          } else if (stored[card._artId]) {
            card.img = stored[card._artId];
            knownImages[card._artId] = stored[card._artId];
          }
          (card.artVariants || []).forEach(function (variant) {
            if (variant.img) {
              legacyRecords.push({ id: variant._artId, data: variant.img });
              knownImages[variant._artId] = variant.img;
            } else if (stored[variant._artId]) {
              variant.img = stored[variant._artId];
              knownImages[variant._artId] = stored[variant._artId];
            }
          });
        });
        var migration = legacyRecords.length ? writeImages(legacyRecords, []) : Promise.resolve();
        migration.then(function () {
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(stripImages(state)));
          } catch (err) {
            api.startupWarning = "Artwork was migrated, but project metadata could not be compacted in local storage.";
          }
          resolve(state);
        }, reject);
      };
      request.onerror = function () { reject(request.error || new Error("Could not load saved artwork.")); };
      tx.onerror = function () { reject(tx.error || new Error("Could not read saved artwork.")); };
    });
  }

  function init() {
    var state = parseSavedState();
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
    return openDatabase().then(function () {
      api.available = true;
      return hydrate(state);
    }).then(function (hydrated) {
      api.initialState = hydrated;
      return hydrated;
    }).catch(function (err) {
      api.available = false;
      api.startupWarning = api.startupWarning || "Large artwork storage is unavailable. New artwork may not be saved; export a project backup.";
      api.initialState = state;
      return state;
    });
  }

  function persistSnapshot(snapshot) {
    assignIds(snapshot.cards);
    var records = [];
    var live = {};
    snapshot.cards.forEach(function (card) {
      if (card.cutout) {
        var cutKey = card._artId + "-cut";
        live[cutKey] = true;
        if (knownImages[cutKey] !== card.cutout) records.push({ id: cutKey, data: card.cutout });
      }
      (card.artVariants || []).forEach(function (variant) {
        if (!variant.cutout) return;
        var variantCut = variant._artId + "-cut";
        live[variantCut] = true;
        if (knownImages[variantCut] !== variant.cutout) records.push({ id: variantCut, data: variant.cutout });
      });
      if (card.img) {
        live[card._artId] = true;
        if (knownImages[card._artId] !== card.img) records.push({ id: card._artId, data: card.img });
      }
      (card.artVariants || []).forEach(function (variant) {
        if (!variant.img) return;
        live[variant._artId] = true;
        if (knownImages[variant._artId] !== variant.img) records.push({ id: variant._artId, data: variant.img });
      });
    });
    var removals = Object.keys(knownImages).filter(function (id) { return !live[id]; });
    if (!api.available && records.length) {
      var unavailable = new Error("IndexedDB is unavailable; artwork changes were not saved. Export a project backup and use a browser with IndexedDB enabled.");
      unavailable.code = "ART_STORAGE_UNAVAILABLE";
      return Promise.reject(unavailable);
    }
    var compact = stripImages(snapshot);
    return writeImages(records, []).then(function () {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(compact));
      } catch (err) {
        var storageError = new Error("Project metadata could not be saved because browser storage is full. Your latest changes may not survive a reload.");
        storageError.code = err && (err.name === "QuotaExceededError" || err.code === 22) ? "QUOTA_EXCEEDED" : "LOCAL_STORAGE_FAILED";
        throw storageError;
      }
      return writeImages([], removals).then(function () {
        records.forEach(function (record) { knownImages[record.id] = record.data; });
        removals.forEach(function (id) { delete knownImages[id]; });
      });
    });
  }

  function save(state) {
    if (api.readFailed) return Promise.reject(new Error("Saved data is damaged. Import a backup or reset everything."));
    if (api.stale) return Promise.reject(new Error("Changed in another tab. Reload."));
    var snapshot;
    if (state && Array.isArray(state.cards)) assignIds(state.cards);
    try { snapshot = JSON.parse(JSON.stringify(state)); }
    catch (err) { return Promise.reject(new Error("Project could not be prepared for saving.")); }
    queue = queue.catch(function () {}).then(function () { return persistSnapshot(snapshot); });
    return queue;
  }

  /* Load app modules only after browser storage is ready and legacy artwork is hydrated. */
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var script = document.createElement("script");
      script.src = src;
      script.onload = resolve;
      script.onerror = function () { reject(new Error("Could not load " + src)); };
      document.body.appendChild(script);
    });
  }

  init().then(function () {
    return loadScript("js/image-import.js").then(function () { return loadScript("js/set1-data.js"); })
      .then(function () { return loadScript("js/app.js"); })
      .then(function () { return loadScript("js/editor.js"); })
      .then(function () { return loadScript("js/export-assets.js"); })
      .then(function () { return loadScript("js/studio.js"); })
      .then(function () { return loadScript("js/mobile-workspace.js"); })
      .then(function () { return loadScript("js/pages.js"); })
      .then(function () { return loadScript("js/quicksave.js"); })
      .then(function () { return loadScript("js/redesign.js"); });
  }).catch(function (err) {
    var error = document.createElement("p");
    error.setAttribute("role", "alert");
    error.textContent = "Kablamity Card Studio could not start: " + err.message;
    document.body.appendChild(error);
  });
})();
