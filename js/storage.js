/* ==========================================================================
   Kablamity Card Studio — storage.js
   Persistence engine: localStorage (metadata) + IndexedDB (art Blobs)
   Exposes KBL.storage API per v1.4 C2.
   ========================================================================== */

(function (KBL) {
  'use strict';

  const LS_KEY = 'kbl_v5';
  const DB_NAME = 'kablamity-card-studio';
  const DB_VERSION = 2;
  const STORE = 'art_variants';
  const UNDO_LIMIT = 20;

  let db = null;                 // IDBDatabase | null
  const memArt = new Map();      // fallback: key "cardId|variantId" → Blob
  let lastCommitCardId = null;   // which card the undo stack belongs to

  /* ---------------------- Validation ---------------------- */

  const VALID = {
    typ: ['Character', 'Vehicle', 'Weapon', 'Location', 'Event', 'Contact'],
    rar: ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'],
    spk: ['WHEN PLAYED', 'ONGOING', 'HIGH-RISK GAMBLE', 'NONE'],
    fx: ['none', 'neon_edge_sweep', 'afterburn_aura', 'cosmic_starlight', 'refractive_prism', 'holographic_foil'],
    cardBackId: ['back_vice_city_classic', 'back_leonida_holo', 'back_kablamity_dark', 'back_miami_neon', 'back_blank_custom'],
    artStatus: ['pending', 'draft', 'approved'],
    setDecision: ['keep', 'maybe', 'cut']
  };

  const REQUIRED = ['schemaVersion', 'id', 'num', 'nam', 'sub', 'typ', 'rar',
    'cst', 'heat', 'deckLimit', 'spk', 'txt', 'st', 'tags', 'variants', 'cardBackId'];

  function validateCard(card) {
    const errors = [];

    for (const k of REQUIRED) {
      if (!(k in card)) errors.push('missing ' + k);
    }
    if (card.typ && !VALID.typ.includes(card.typ)) errors.push('bad typ: ' + card.typ);
    if (card.rar && !VALID.rar.includes(card.rar)) errors.push('bad rar: ' + card.rar);
    if (card.spk && !VALID.spk.includes(card.spk)) errors.push('bad spk: ' + card.spk);
    if (card.fx && !VALID.fx.includes(card.fx)) errors.push('bad fx: ' + card.fx);
    if (card.cardBackId && !VALID.cardBackId.includes(card.cardBackId)) {
      errors.push('bad cardBackId: ' + card.cardBackId);
    }

    if (Array.isArray(card.st)) {
      if (card.typ === 'Location' || card.typ === 'Event') {
        if (card.st.length !== 0) errors.push('st should be empty for ' + card.typ);
      } else {
        if (card.st.length !== 3) errors.push('st must have 3 items for ' + card.typ);
      }
    } else {
      errors.push('st is not an array');
    }

    if (card.typ === 'Location' && typeof card.heatLimit !== 'number') {
      errors.push('Location missing heatLimit');
    }
    if (card.typ === 'Event' && 'heatLimit' in card) {
      errors.push('Event must not have heatLimit');
    }

    return errors;
  }

  function repairCard(card) {
    // Variants: ensure exactly one primary + normalize focus
    if (Array.isArray(card.variants) && card.variants.length > 0) {
      const primaries = card.variants.filter(function (v) { return v.isPrimary; });
      if (primaries.length === 0) card.variants[0].isPrimary = true;
      else if (primaries.length > 1) {
        primaries.slice(1).forEach(function (v) { v.isPrimary = false; });
      }
    
      card.variants.forEach(function (v) {
        if (!v.focus || typeof v.focus !== 'object') {
          v.focus = { x: 0.5, y: 0.3, zoom: 1 };
        } else {
          if (typeof v.focus.x !== 'number' || isNaN(v.focus.x)) v.focus.x = 0.5;
          if (typeof v.focus.y !== 'number' || isNaN(v.focus.y)) v.focus.y = 0.3;
          if (typeof v.focus.zoom !== 'number' || isNaN(v.focus.zoom)) v.focus.zoom = 1;
          v.focus.x = Math.max(0, Math.min(1, v.focus.x));
          v.focus.y = Math.max(0, Math.min(1, v.focus.y));
          v.focus.zoom = Math.max(1, Math.min(3, v.focus.zoom));
        }
      });
    }

    // _artId must match a variant, else null
    if (card._artId) {
      const hasVariant = Array.isArray(card.variants) &&
        card.variants.some(function (v) { return v.id === card._artId; });
      if (!hasVariant) card._artId = null;
    }

    // fx default by rarity
    if (!card.fx) {
      const def = { Common: 'none', Uncommon: 'refractive_prism', Rare: 'neon_edge_sweep',
                    Epic: 'afterburn_aura', Legendary: 'cosmic_starlight' }[card.rar];
      card.fx = def || 'none';
    }

    // frameStyle & texture defaults
    const FRAME_STYLES = ['auto', 'borderless', 'common', 'uncommon', 'rare', 'epic', 'legendary'];
    const TEXTURES = ['none', 'carbon_fiber', 'ember_specks', 'geometric_shards', 'holo_rainbow', 'liquid_chrome', 'neon_grid'];
    if (!card.frameStyle || FRAME_STYLES.indexOf(card.frameStyle) === -1) {
      card.frameStyle = 'auto';
    }
    if (!card.texture || TEXTURES.indexOf(card.texture) === -1) {
      card.texture = 'none';
    }

    return card;
  }

  /* ---------------------- IndexedDB ---------------------- */

  function openDB() {
    return new Promise(function (resolve, reject) {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = function (e) {
          const d = e.target.result;
          if (!d.objectStoreNames.contains(STORE)) {
            d.createObjectStore(STORE, { keyPath: ['cardId', 'variantId'] });
          }
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { reject(req.error || new Error('IDB open failed')); };
        req.onblocked = function () { reject(new Error('IDB blocked')); };
      } catch (e) { reject(e); }
    });
  }

  function idbGet(cardId, variantId) {
    if (!db) return Promise.resolve(memArt.get(cardId + '|' + variantId) || null);
    return new Promise(function (resolve, reject) {
      try {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).get([cardId, variantId]);
        req.onsuccess = function () { resolve(req.result ? req.result.blob : null); };
        req.onerror = function () { reject(req.error); };
      } catch (e) { reject(e); }
    });
  }

  function idbPut(cardId, variantId, blob) {
    if (!db) {
      memArt.set(cardId + '|' + variantId, blob);
      return Promise.resolve();
    }
    return new Promise(function (resolve, reject) {
      try {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put({
          cardId: cardId,
          variantId: variantId,
          blob: blob,
          savedAt: Date.now()
        });
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error); };
      } catch (e) { reject(e); }
    });
  }

  function idbDelete(cardId, variantId) {
    if (!db) {
      memArt.delete(cardId + '|' + variantId);
      return Promise.resolve();
    }
    return new Promise(function (resolve, reject) {
      try {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).delete([cardId, variantId]);
        tx.oncomplete = function () { resolve(); };
        tx.onerror = function () { reject(tx.error); };
      } catch (e) { reject(e); }
    });
  }

  /* ---------------------- Persist ---------------------- */

  function persist() {
    try {
      const data = {
        schemaVersion: '5.0',
        cards: Array.from(KBL.state.cards.values()),
        order: KBL.state.order,
        meta: KBL.state.meta
      };
      localStorage.setItem(LS_KEY, JSON.stringify(data));
    } catch (e) {
      console.error('[KBL.storage] persist failed:', e);
      if (KBL.app && KBL.app.toast) KBL.app.toast('Storage full — cannot save');
    }
  }

  /* ---------------------- Init ---------------------- */

  async function init() {
    // 1. Try to open IDB
    try {
      db = await openDB();
      KBL.state.ui.idbAvailable = true;
    } catch (e) {
      console.warn('[KBL.storage] IDB unavailable:', e);
      db = null;
      KBL.state.ui.idbAvailable = false;
    }

    // 2. Load metadata
    const raw = localStorage.getItem(LS_KEY);
    let parsed = null;
    if (raw) {
      try { parsed = JSON.parse(raw); }
      catch (e) { console.error('[KBL.storage] localStorage parse failed:', e); }
    }

    if (!parsed || !Array.isArray(parsed.cards) || parsed.cards.length === 0) {
      seed();
    } else {
      hydrate(parsed);
    }

    // 3. Set default current card
    if (KBL.state.order.length > 0 && !KBL.state.currentCardId) {
      KBL.state.currentCardId = KBL.state.order[0];
    }

    console.log('[KBL.storage] init complete:',
      KBL.state.cards.size, 'cards;',
      'IDB:', KBL.state.ui.idbAvailable ? 'yes' : 'no (memory fallback)');
  }

  function seed() {
    const arr = KBL.SET1 || [];
    if (arr.length !== 50) {
      console.warn('[KBL.storage] KBL.SET1 missing or wrong length:', arr.length);
    }
    KBL.state.cards.clear();
    KBL.state.order = [];
    for (const c of arr) {
      const clone = JSON.parse(JSON.stringify(c));
      KBL.state.cards.set(clone.id, clone);
      KBL.state.order.push(clone.id);
    }
    KBL.state.meta = {
      schemaVersion: '5.0',
      setNumber: 'KBL-001/050',
      setName: 'The Leonida Collection',
      lastBackup: null
    };
    persist();
    console.log('[KBL.storage] seeded', arr.length, 'cards');
  }

  function hydrate(parsed) {
    KBL.state.cards.clear();
    KBL.state.order = [];
    let skipped = 0;
    for (const rawCard of parsed.cards) {
      const card = repairCard(rawCard);
      const errors = validateCard(card);
      if (errors.length > 0) {
        console.warn('[KBL.storage] card invalid:', card && card.id, errors);
        skipped++;
        continue;
      }
      KBL.state.cards.set(card.id, card);
    }

    // Order: preserve stored order, then append any missing cards
    if (parsed.order && Array.isArray(parsed.order)) {
      const seen = new Set();
      for (const id of parsed.order) {
        if (KBL.state.cards.has(id) && !seen.has(id)) {
          KBL.state.order.push(id);
          seen.add(id);
        }
      }
      for (const id of KBL.state.cards.keys()) {
        if (!seen.has(id)) KBL.state.order.push(id);
      }
    } else {
      KBL.state.order = Array.from(KBL.state.cards.keys());
    }

    if (parsed.meta) {
      KBL.state.meta = Object.assign({}, KBL.state.meta, parsed.meta);
    }

    console.log('[KBL.storage] hydrated:',
      KBL.state.cards.size, 'cards,', skipped, 'skipped');
  }

  /* ---------------------- Public API ---------------------- */

  function getCard(id) { return KBL.state.cards.get(id); }

  function listCards() {
    return KBL.state.order
      .map(function (id) { return KBL.state.cards.get(id); })
      .filter(Boolean);
  }

  function setCard(id, card) {
    KBL.state.cards.set(id, card);
    persist();
  }

  function deleteCard(id) {
    KBL.state.cards.delete(id);
    KBL.state.order = KBL.state.order.filter(function (x) { return x !== id; });
    if (KBL.state.editor.undoHistory) KBL.state.editor.undoHistory.delete(id);
    if (KBL.state.editor.redoHistory) KBL.state.editor.redoHistory.delete(id);
    persist();
  }

  function switchCard(id) {
    if (!id || id === KBL.state.currentCardId) return;
    if (!KBL.state.cards.has(id)) return;
  
    const prevId = KBL.state.currentCardId;
    if (prevId) {
      if (!KBL.state.editor.undoHistory) KBL.state.editor.undoHistory = new Map();
      if (!KBL.state.editor.redoHistory) KBL.state.editor.redoHistory = new Map();
      KBL.state.editor.undoHistory.set(prevId, KBL.state.editor.undoStack.slice());
      KBL.state.editor.redoHistory.set(prevId, KBL.state.editor.redoStack.slice());
    }
  
    KBL.state.currentCardId = id;
    const undo = KBL.state.editor.undoHistory && KBL.state.editor.undoHistory.get(id);
    const redo = KBL.state.editor.redoHistory && KBL.state.editor.redoHistory.get(id);
    KBL.state.editor.undoStack = undo ? undo.slice() : [];
    KBL.state.editor.redoStack = redo ? redo.slice() : [];
    lastCommitCardId = null;
  }

  function commit(label) {
    const id = KBL.state.currentCardId;
    if (!id) return;

    if (lastCommitCardId && lastCommitCardId !== id) {
      KBL.state.editor.undoStack = [];
      KBL.state.editor.redoStack = [];
    }
    lastCommitCardId = id;

    const card = KBL.state.cards.get(id);
    if (!card) return;

    const snapshot = JSON.parse(JSON.stringify(card));
    KBL.state.editor.undoStack.push({ label: label || '', card: snapshot });

    if (KBL.state.editor.undoStack.length > UNDO_LIMIT) {
      KBL.state.editor.undoStack.shift();
    }
    KBL.state.editor.redoStack = [];
  }

  function undo() {
    const id = KBL.state.currentCardId;
    if (!id) return false;
    const stack = KBL.state.editor.undoStack;
    if (!stack || stack.length === 0) return false;

    const current = JSON.parse(JSON.stringify(KBL.state.cards.get(id)));
    const entry = stack.pop();
    KBL.state.editor.redoStack.push({ label: entry.label, card: current });
    KBL.state.cards.set(id, entry.card);
    persist();
    return true;
  }

  function redo() {
    const id = KBL.state.currentCardId;
    if (!id) return false;
    const stack = KBL.state.editor.redoStack;
    if (!stack || stack.length === 0) return false;

    const current = JSON.parse(JSON.stringify(KBL.state.cards.get(id)));
    const entry = stack.pop();
    KBL.state.editor.undoStack.push({ label: entry.label, card: current });
    KBL.state.cards.set(id, entry.card);
    persist();
    return true;
  }

  function clearHistory() {
    KBL.state.editor.undoStack = [];
    KBL.state.editor.redoStack = [];
    if (KBL.state.editor.undoHistory) KBL.state.editor.undoHistory.clear();
    if (KBL.state.editor.redoHistory) KBL.state.editor.redoHistory.clear();
    lastCommitCardId = null;
  }

  function saveAll() {
    persist();
  }

  function nextCardId() {
    let max = 0;
    for (const id of KBL.state.cards.keys()) {
      const m = /^c(\d+)$/.exec(id);
      if (m) max = Math.max(max, parseInt(m[1], 10));
    }
    return 'c' + String(max + 1).padStart(3, '0');
  }

  function renumberAll() {
    const total = KBL.state.order.length;
    const totalStr = String(total).padStart(3, '0');
    KBL.state.order.forEach(function (id, idx) {
      const card = KBL.state.cards.get(id);
      if (card) {
        card.num = 'KBL-' + String(idx + 1).padStart(3, '0') + '/' + totalStr;
      }
    });
  }

  function createAndAddCard() {
    if (KBL.state.cards.size >= 999) {
      throw new Error('Maximum set size is 999 cards');
    }
    const id = nextCardId();
    const card = {
      schemaVersion: '5.0',
      id: id,
      num: 'KBL-000/000',
      nam: 'New Card',
      sub: '',
      typ: 'Character',
      rar: 'Common',
      cst: 1,
      heat: 1,
      deckLimit: 4,
      spk: 'NONE',
      txt: 'No special rule.',
      flv: '',
      st: [5, 4, 5],
      tags: [],
      fx: 'none',
      frameStyle: 'auto',
      texture: 'none',
      _artId: null,
      variantName: 'Default Release',
      variants: [],
      cardBackId: 'back_vice_city_classic',
      artStatus: 'pending',
      setDecision: 'keep'
    };
    KBL.state.cards.set(id, card);
    KBL.state.order.push(id);
    renumberAll();
    persist();
    return card;
  }

  function moveCard(id, direction) {
    if (direction !== -1 && direction !== 1) return false;
    const idx = KBL.state.order.indexOf(id);
    if (idx === -1) return false;
    const newIdx = idx + direction;
    if (newIdx < 0 || newIdx >= KBL.state.order.length) return false;
  
    const tmp = KBL.state.order[idx];
    KBL.state.order[idx] = KBL.state.order[newIdx];
    KBL.state.order[newIdx] = tmp;
  
    renumberAll();
    persist();
    return true;
  }

  async function loadArt(cardId, variantId) {
    try { return await idbGet(cardId, variantId); }
    catch (e) { console.warn('[KBL.storage] loadArt failed:', e); return null; }
  }

  async function saveArt(cardId, variantId, blob) {
    try { await idbPut(cardId, variantId, blob); }
    catch (e) { console.warn('[KBL.storage] saveArt failed:', e); throw e; }
  }

  async function deleteArt(cardId, variantId) {
    try { await idbDelete(cardId, variantId); }
    catch (e) { console.warn('[KBL.storage] deleteArt failed:', e); }
  }

  KBL.storage = {
    init: init,
    getCard: getCard,
    setCard: setCard,
    deleteCard: deleteCard,
    listCards: listCards,
    saveAll: saveAll,
    renumberAll: renumberAll,
    nextCardId: nextCardId,
    createAndAddCard: createAndAddCard,
    moveCard: moveCard,
    commit: commit,
    undo: undo,
    redo: redo,
    clearHistory: clearHistory,
    switchCard: switchCard,
    loadArt: loadArt,
    saveArt: saveArt,
    deleteArt: deleteArt,
    _validateCard: validateCard,
    _repairCard: repairCard
  };

})(window.KBL = window.KBL || {});