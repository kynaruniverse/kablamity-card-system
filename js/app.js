/* ==========================================================================
   Kablamity Card Studio — app.js
   Application controller: state, storage hydration, UI wiring, SW registration
   ========================================================================== */

(function (KBL) {
  'use strict';

  const TAB_ORDER  = ['art', 'info', 'stats', 'text', 'fx', 'export'];
  const TAB_LABELS = {
    art: 'Art', info: 'Info', stats: 'Stats',
    text: 'Text', fx: 'FX', export: 'Export'
  };

  /* ------------------------- Toast ------------------------- */

  let toastTimer = null;

  function toast(msg, ms) {
    const el = document.getElementById('toast');
    if (!el) { console.log('[toast]', msg); return; }
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, ms || 2400);
  }

  /* ------------------------- Sync status ------------------------- */

  function setSyncStatus(text, kind) {
    const el = document.getElementById('sync-status');
    if (!el) return;
    el.textContent = text;
    el.dataset.kind = kind || 'ready';
  }

  /* ------------------------- Reduced motion ------------------------- */

  function initReducedMotion() {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    KBL.state.ui.reducedMotion = mq.matches;
    const handler = function (e) { KBL.state.ui.reducedMotion = e.matches; };
    if (mq.addEventListener) mq.addEventListener('change', handler);
    else if (mq.addListener) mq.addListener(handler);
  }

  /* ------------------------- Injected styles ------------------------- */
  /* Small overrides — will be migrated to styles.css in a later pass. */

  function injectAppStyles() {
    if (document.getElementById('kbl-app-styles')) return;
    const style = document.createElement('style');
    style.id = 'kbl-app-styles';
    style.textContent =
      '#sheet[data-state="collapsed"] .sheet-body { display: none; }\n' +
      '.topbar-sync[data-kind="warn"] { color: #FFD23F; border-color: rgba(255, 210, 63, 0.4); background: rgba(255, 210, 63, 0.1); }\n' +
      '.topbar-sync[data-kind="offline"] { color: #FF6B6B; border-color: rgba(255, 107, 107, 0.4); background: rgba(255, 107, 107, 0.1); }\n';
    document.head.appendChild(style);
  }

  /* ------------------------- Tabs ------------------------- */

  function setTab(tab) {
    if (TAB_ORDER.indexOf(tab) === -1) return;
    KBL.state.editor.activeTab = tab;
    updateTabUI();
    if (KBL.state.editor.sheetState === 'collapsed') {
      setSheetState('half');
    }
    refresh();
  }

  function updateTabUI() {
    const active = KBL.state.editor.activeTab;
    document.querySelectorAll('.tab-chip').forEach(function (chip) {
      const isActive = chip.dataset.tab === active;
      chip.classList.toggle('is-active', isActive);
      chip.setAttribute('aria-pressed', isActive ? 'true' : 'false');
    });
    const title = document.getElementById('sheet-title');
    if (title) title.textContent = TAB_LABELS[active] || active;
  }

  /* ------------------------- Sheet state ------------------------- */

  function setSheetState(state) {
    const sheet = document.getElementById('sheet');
    if (!sheet) return;
    if (state !== 'collapsed' && state !== 'half' && state !== 'full') return;
    sheet.dataset.state = state;
    sheet.setAttribute('aria-expanded', state === 'collapsed' ? 'false' : 'true');
    KBL.state.editor.sheetState = state;
  }

  function getSheetHeights() {
    const root = getComputedStyle(document.documentElement);
    const peek   = parseFloat(root.getPropertyValue('--sheet-peek')) || 80;
    const halfVh = parseFloat(root.getPropertyValue('--sheet-half')) || 50;
    const fullVh = parseFloat(root.getPropertyValue('--sheet-full')) || 90;
    const vhPx   = window.innerHeight / 100;
    return {
      collapsed: peek,
      half: halfVh * vhPx,
      full: fullVh * vhPx
    };
  }

  /* ------------------------- Undo / redo ------------------------- */

  function updateUndoRedoButtons() {
    const undoBtn = document.getElementById('btn-undo');
    const redoBtn = document.getElementById('btn-redo');
    const undoStack = KBL.state.editor.undoStack || [];
    const redoStack = KBL.state.editor.redoStack || [];
    if (undoBtn) undoBtn.disabled = undoStack.length === 0;
    if (redoBtn) redoBtn.disabled = redoStack.length === 0;
  }

  /* ------------------------- Refresh ------------------------- */

  function refresh() {
    if (KBL.editor && typeof KBL.editor.render === 'function') {
      try { KBL.editor.render(); }
      catch (e) { console.error('[KBL.app] editor.render failed:', e); }
    }
    if (KBL.studio && typeof KBL.studio.renderGallery === 'function') {
      try { KBL.studio.renderGallery(); }
      catch (e) { console.error('[KBL.app] studio.renderGallery failed:', e); }
    }
    updateUndoRedoButtons();
  }

  /* ------------------------- Service worker ------------------------- */

  async function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (location.protocol === 'file:') return;
    try {
      const reg = await navigator.serviceWorker.register('./sw.js', { scope: './' });
      console.log('[KBL.app] SW registered:', reg.scope);

      let hadController = !!navigator.serviceWorker.controller;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (hadController) {
          console.log('[KBL.app] SW updated — reloading');
          location.reload();
        }
        hadController = true;
      });
    } catch (e) {
      console.warn('[KBL.app] SW registration failed:', e);
    }
  }

  /* ------------------------- UI wiring ------------------------- */

  function wireTabs() {
    document.querySelectorAll('.tab-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        setTab(chip.dataset.tab);
      });
    });
  }

  function wireUndoRedo() {
    const undoBtn = document.getElementById('btn-undo');
    const redoBtn = document.getElementById('btn-redo');

    if (undoBtn) {
      undoBtn.addEventListener('click', function () {
        if (KBL.storage.undo()) {
          toast('Undone');
          refresh();
        }
      });
    }
    if (redoBtn) {
      redoBtn.addEventListener('click', function () {
        if (KBL.storage.redo()) {
          toast('Redone');
          refresh();
        }
      });
    }
  }

  function wireSheetClose() {
    const closeBtn = document.querySelector('.sheet-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', function () {
        setSheetState('collapsed');
      });
    }
  }

  function wireSettings() {
    const btn = document.getElementById('btn-settings');
    if (btn) {
      btn.addEventListener('click', function () {
        toast('Settings — coming soon');
      });
    }
  }

  function wireSheetDrag() {
    const sheet  = document.getElementById('sheet');
    const handle = sheet && sheet.querySelector('.sheet-handle');
    if (!sheet || !handle) return;

    handle.style.touchAction = 'none'; // prevent browser scroll hijack

    let startY      = 0;
    let startHeight = 0;
    let dragging    = false;

    function onStart(e) {
      dragging    = true;
      startY      = e.touches[0].clientY;
      startHeight = sheet.getBoundingClientRect().height;
      sheet.style.transition = 'none';
    }

    function onMove(e) {
      if (!dragging) return;
      e.preventDefault();
      const dy     = startY - e.touches[0].clientY; // positive = dragged up
      const target = startHeight + dy;
      const h      = getSheetHeights();
      const clamped = Math.max(h.collapsed, Math.min(window.innerHeight, target));
      sheet.style.height = clamped + 'px';
    }

    function onEnd(e) {
      if (!dragging) return;
      dragging = false;

      const endY      = e.changedTouches[0].clientY;
      const totalDelta = Math.abs(startY - endY);
      const currentH  = sheet.getBoundingClientRect().height;

      if (totalDelta < 10) {
        // Treat as tap — cycle collapsed ↔ half
        const cur  = sheet.dataset.state || 'collapsed';
        const next = cur === 'collapsed' ? 'half' : 'collapsed';
        setSheetState(next);
      } else {
        // Drag — snap to nearest state
        const h = getSheetHeights();
        const targets = [
          { state: 'collapsed', height: h.collapsed },
          { state: 'half',      height: h.half },
          { state: 'full',      height: h.full }
        ];
        let best     = targets[0];
        let bestDist = Math.abs(currentH - targets[0].height);
        targets.forEach(function (t) {
          const d = Math.abs(currentH - t.height);
          if (d < bestDist) { bestDist = d; best = t; }
        });
        setSheetState(best.state);
      }

      // Release inline overrides — CSS transition takes over for the snap
      sheet.style.transition = '';
      sheet.style.height     = '';
    }

    handle.addEventListener('touchstart',  onStart, { passive: true });
    handle.addEventListener('touchmove',   onMove,  { passive: false });
    handle.addEventListener('touchend',    onEnd,   { passive: true });
    handle.addEventListener('touchcancel', onEnd,   { passive: true });
  }

  /* ------------------------- Boot ------------------------- */

  async function boot() {
    console.log('[KBL.app] booting...');

    // 1. Global state (must exist before storage.init runs)
    KBL.state = {
      cards: new Map(),
      order: [],
      currentCardId: null,
      editor: {
        activeTab: 'art',
        sheetState: 'collapsed',
        dirty: false,
        undoStack: [],
        redoStack: [],
        undoHistory: new Map(),
        redoHistory: new Map()
      },
      filters: {
        artStatus: null,
        setDecision: null,
        rarity: null
      },
      ui: {
        theme: 'midnight-synthwave',
        reducedMotion: false,
        idbAvailable: true
      },
      meta: {
        schemaVersion: '5.0',
        setNumber: 'KBL-001/050',
        setName: 'The Leonida Collection',
        lastBackup: null
      }
    };

    // 2. Environment detection + injected overrides
    initReducedMotion();
    injectAppStyles();

    // 3. Wire UI (before init — so error toasts still work if init fails)
    wireTabs();
    wireUndoRedo();
    wireSheetClose();
    wireSettings();
    wireSheetDrag();

    // 4. Register SW (non-blocking)
    registerSW();

    // 5. Hydrate from storage (seeds Set 1 on first run)
    try {
      await KBL.storage.init();
    } catch (e) {
      console.error('[KBL.app] storage init failed:', e);
      toast('Failed to load cards — please reload', 6000);
    }

    // 6. Post-init UI sync
    updateTabUI();
    updateUndoRedoButtons();
    setSheetState(KBL.state.editor.sheetState);

    if (!KBL.state.ui.idbAvailable) {
      toast('Storage unavailable — changes are session-only', 8000);
      setSyncStatus('Memory', 'warn');
    } else {
      setSyncStatus('Ready', 'ready');
    }

    // 7. Initial render hook (Drop 6 wires editor.render here)
    refresh();

    console.log('[KBL.app] ready —', KBL.state.cards.size, 'cards in state');
  }

  /* ------------------------- Public API ------------------------- */

  KBL.app = {
    toast:         toast,
    setSyncStatus: setSyncStatus,
    setTab:        setTab,
    setSheetState: setSheetState,
    refresh:       refresh
  };

  /* ------------------------- Kickoff ------------------------- */

  if (document.readyState === 'complete') {
    boot();
  } else {
    document.addEventListener('DOMContentLoaded', boot);
  }

})(window.KBL = window.KBL || {});