/* ==========================================================================
   Kablamity Card Studio — studio.js
   Card strip · Gallery modal · Balance report · Card back flip
   ========================================================================== */

(function (KBL) {
  'use strict';

  const ALL_RARS = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
  const ALL_STATUSES = ['pending', 'draft', 'approved'];
  const ALL_DECISIONS = ['keep', 'maybe', 'cut'];

  let currentStudioView = 'gallery';
  let isBackShowing = false;
  let stripBuilt = false;

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function numShort(num) {
    return (num || '').substring(4, 7);
  }

  /* ------------------------- UI injection ------------------------- */

  function injectCardStrip() {
    if (document.getElementById('card-strip')) return;
    const app = document.getElementById('app');
    const strip = document.getElementById('action-strip');
    if (!app || !strip) return;

    const nav = document.createElement('nav');
    nav.id = 'card-strip';
    nav.setAttribute('aria-label', 'Card switcher');
    app.insertBefore(nav, strip);
  }

  function injectFlipButton() {
    if (document.getElementById('btn-flip')) return;
    const stage = document.getElementById('stage');
    if (!stage) return;

    const btn = document.createElement('button');
    btn.id = 'btn-flip';
    btn.className = 'flip-btn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Flip card');
    btn.innerHTML = '↻';
    btn.addEventListener('click', toggleCardBack);
    stage.appendChild(btn);
  }

  function injectGalleryButton() {
    if (document.getElementById('btn-gallery')) return;
    const actions = document.querySelector('.topbar-actions');
    if (!actions) return;

    const btn = document.createElement('button');
    btn.id = 'btn-gallery';
    btn.className = 'topbar-btn';
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Open studio');
    btn.innerHTML = '▦';
    btn.addEventListener('click', openGallery);

    const settings = document.getElementById('btn-settings');
    if (settings && settings.parentNode === actions) {
      actions.insertBefore(btn, settings);
    } else {
      actions.appendChild(btn);
    }
  }

  function injectModals() {
    if (document.getElementById('gallery-modal')) return;

    const modal = document.createElement('div');
    modal.id = 'gallery-modal';
    modal.className = 'modal';
    modal.hidden = true;
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'studio-modal-title');
    modal.innerHTML =
      '<div class="modal-header">' +
        '<h2 class="modal-title" id="studio-modal-title">Studio</h2>' +
        '<button class="modal-close" type="button" aria-label="Close">×</button>' +
      '</div>' +
      '<div class="studio-tabs" role="tablist">' +
        '<button class="studio-tab is-active" data-view="gallery" role="tab" aria-selected="true">Gallery</button>' +
        '<button class="studio-tab" data-view="balance" role="tab" aria-selected="false">Balance</button>' +
        '<button class="studio-tab" data-view="set" role="tab" aria-selected="false">Set</button>' +
      '</div>' +
      '<div class="modal-body">' +
        '<div id="studio-view-gallery">' +
          '<div class="gallery-new-card-row">' +
            '<button class="btn btn-primary btn-full" id="btn-new-card" type="button">+ New Card</button>' +
          '</div>' +
          '<div class="gallery-search">' +
            '<input type="search" id="gallery-search" placeholder="Search name, number, tags…" aria-label="Search cards" autocomplete="off">' +
          '</div>' +
          '<div class="gallery-filters" id="gallery-filters"></div>' +
          '<div class="gallery-bulk" id="gallery-bulk">' +
            '<button class="bulk-btn" type="button" data-bulk="approve">✓ Approve <span class="bulk-count">0</span></button>' +
            '<button class="bulk-btn" type="button" data-bulk="reset">↺ Reset <span class="bulk-count">0</span></button>' +
            '<button class="bulk-btn" type="button" data-bulk="keep">★ Keep <span class="bulk-count">0</span></button>' +
            '<button class="bulk-btn bulk-danger" type="button" data-bulk="delete">🗑 Delete <span class="bulk-count">0</span></button>' +
          '</div>' +
          '<div class="gallery-grid" id="gallery-grid"></div>' +
        '</div>' +
        '<div id="studio-view-balance" hidden>' +
          '<div id="balance-body"></div>' +
        '</div>' +
        '<div id="studio-view-set" hidden>' +
          '<div id="set-body"></div>' +
        '</div>' +
      '</div>';

    document.body.appendChild(modal);

    modal.querySelector('.modal-close').addEventListener('click', closeGallery);
    modal.querySelectorAll('.studio-tab').forEach(function (tab) {
      tab.addEventListener('click', function () {
        setStudioView(tab.dataset.view);
      });
    });
    modal.addEventListener('click', function (e) {
      if (e.target === modal) closeGallery();
    });

    const newCardBtn = modal.querySelector('#btn-new-card');
    if (newCardBtn) {
      newCardBtn.addEventListener('click', createNewCard);
    }
  }

  function injectUI() {
    injectCardStrip();
    injectFlipButton();
    injectGalleryButton();
    injectModals();
  
    // Back container must always be present for flip animation
    const back = document.getElementById('card-back-view');
    if (back && back.hidden) back.hidden = false;
  }

  /* ------------------------- Card strip ------------------------- */

  function updateCardStrip() {
    const strip = document.getElementById('card-strip');
    if (!strip) return;

    const cards = KBL.storage.listCards();
    const currentId = KBL.state.currentCardId;

    if (!stripBuilt || strip.children.length !== cards.length) {
      strip.innerHTML = '';
      cards.forEach(function (card) {
        const chip = document.createElement('button');
        chip.className = 'card-chip';
        chip.type = 'button';
        chip.dataset.cardId = card.id;
        chip.dataset.status = card.artStatus || 'pending';
        chip.title = card.nam;
        chip.setAttribute('aria-label', numShort(card.num) + ' — ' + card.nam);
        chip.textContent = numShort(card.num);
        chip.addEventListener('click', function () { selectCard(card.id); });
        strip.appendChild(chip);
      });
      stripBuilt = true;
    }

    let currentChip = null;
    strip.querySelectorAll('.card-chip').forEach(function (chip) {
      // Refresh label from latest card data (handles renumber after move/delete)
      const card = KBL.state.cards.get(chip.dataset.cardId);
      if (card) {
        const num = numShort(card.num);
        if (chip.textContent !== num) chip.textContent = num;
        if (chip.title !== card.nam) chip.title = card.nam;
        chip.setAttribute('aria-label', num + ' — ' + card.nam);
        const st = card.artStatus || 'pending';
        if (chip.dataset.status !== st) chip.dataset.status = st;
      }
    
      const isCurrent = chip.dataset.cardId === currentId;
      chip.classList.toggle('is-current', isCurrent);
      if (isCurrent) {
        chip.setAttribute('aria-current', 'true');
        currentChip = chip;
      } else {
        chip.removeAttribute('aria-current');
      }
    });

    if (currentChip && currentChip.scrollIntoView) {
      currentChip.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }

  /* ------------------------- Card selection ------------------------- */

  function selectCard(cardId) {
    if (!cardId) return;
    if (KBL.state.currentCardId === cardId) return;
    KBL.storage.switchCard(cardId);
    KBL.app.refresh();
  }

  /* ------------------------- Card back flip ------------------------- */

  function toggleCardBack() {
    const stage = document.getElementById('stage');
    if (!stage) return;
  
    if (isBackShowing) {
      stage.dataset.flipped = 'false';
      isBackShowing = false;
    } else {
      renderCardBack();
      stage.dataset.flipped = 'true';
      isBackShowing = true;
    }
  
    const btn = document.getElementById('btn-flip');
    if (btn) btn.setAttribute('aria-pressed', isBackShowing ? 'true' : 'false');
  }

  function renderCardBack() {
    const container = document.getElementById('card-back-view');
    if (!container) return;
  
    const card = KBL.storage.getCard(KBL.state.currentCardId);
    const backId = card && card.cardBackId ? card.cardBackId : 'back_vice_city_classic';
  
    container.innerHTML =
      '<div class="card-shell">' +
        '<article class="card-back">' +
          '<div class="card-back-fallback" aria-hidden="true">' +
            '<div class="card-back-logo">KBL</div>' +
            '<p class="card-back-note">' + esc(backId.replace(/_/g, ' ')) + '</p>' +
          '</div>' +
          '<img class="card-back-img" alt="Card back" src="assets/backs/' + esc(backId) + '.svg">' +
        '</article>' +
      '</div>';
  
    const img = container.querySelector('.card-back-img');
    if (img) {
      img.addEventListener('error', function () { img.style.display = 'none'; });
    }
  }

  function refreshBack() {
    renderCardBack();
  }

  function refreshBackIfShowing() {
    const back = document.getElementById('card-back-view');
    if (!back || back.hidden) return;
    renderCardBack();
  }
  
  /* ------------------------- Gallery modal ------------------------- */

  function createNewCard() {
    try {
      const card = KBL.storage.createAndAddCard();
      KBL.state.currentCardId = card.id;
      KBL.storage.clearHistory();
      closeGallery();
      KBL.app.setTab('info');
      KBL.app.toast('New card created — name it in the Info tab');
    } catch (e) {
      console.error('[KBL.studio] createNewCard failed:', e);
      KBL.app.toast(e.message || 'Could not create card');
    }
  }

  function openGallery() {
    const modal = document.getElementById('gallery-modal');
    if (!modal) return;
    modal.hidden = false;
    setStudioView(currentStudioView);
  }

  function closeGallery() {
    const modal = document.getElementById('gallery-modal');
    if (!modal) return;
    modal.hidden = true;
  }

  function setStudioView(view) {
    if (view !== 'gallery' && view !== 'balance' && view !== 'set') return;
    currentStudioView = view;
  
    const modal = document.getElementById('gallery-modal');
    if (!modal) return;
  
    modal.querySelectorAll('.studio-tab').forEach(function (tab) {
      const isActive = tab.dataset.view === view;
      tab.classList.toggle('is-active', isActive);
      tab.setAttribute('aria-selected', isActive ? 'true' : 'false');
    });
  
    const gv = document.getElementById('studio-view-gallery');
    const bv = document.getElementById('studio-view-balance');
    const sv = document.getElementById('studio-view-set');
    if (gv) gv.hidden = view !== 'gallery';
    if (bv) bv.hidden = view !== 'balance';
    if (sv) sv.hidden = view !== 'set';
  
    if (view === 'gallery') {
      renderGalleryFilters();
      renderGalleryBody();
    } else if (view === 'balance') {
      renderBalanceBody();
    } else if (view === 'set') {
      renderSetBody();
    }
  }

  function renderGalleryFilters() {
    const container = document.getElementById('gallery-filters');
    if (!container) return;
  
    const f = KBL.state.filters;
  
    function opts(values, labels, current) {
      return values.map(function (v, i) {
        const label = labels ? labels[i] : v;
        const sel = (current === v) ? ' selected' : '';
        return '<option value="' + v + '"' + sel + '>' + label + '</option>';
      }).join('');
    }
  
    container.innerHTML =
      '<select class="filter-select" data-filter="artStatus" aria-label="Filter by art status">' +
        '<option value="">All Status</option>' +
        opts(ALL_STATUSES, ['Pending', 'Draft', 'Approved'], f.artStatus) +
      '</select>' +
      '<select class="filter-select" data-filter="setDecision" aria-label="Filter by set decision">' +
        '<option value="">All Decisions</option>' +
        opts(ALL_DECISIONS, ['Keep', 'Maybe', 'Cut'], f.setDecision) +
      '</select>' +
      '<select class="filter-select" data-filter="rarity" aria-label="Filter by rarity">' +
        '<option value="">All Rarities</option>' +
        opts(ALL_RARS, null, f.rarity) +
      '</select>';
  
    container.querySelectorAll('.filter-select').forEach(function (sel) {
      sel.addEventListener('change', function () {
        const key = sel.dataset.filter;
        KBL.state.filters[key] = sel.value || null;
        renderGalleryBody();
      });
    });
  
    // Search input
    const searchInput = document.getElementById('gallery-search');
    if (searchInput) {
      if (!searchInput.dataset.wired) {
        searchInput.dataset.wired = 'true';
        searchInput.addEventListener('input', function () {
          KBL.state.filters.search = searchInput.value;
          renderGalleryBody();
        });
      }
      const currentVal = KBL.state.filters.search || '';
      if (searchInput.value !== currentVal) searchInput.value = currentVal;
    }
  
    // Bulk action buttons
    const bulkBar = document.getElementById('gallery-bulk');
    if (bulkBar && !bulkBar.dataset.wired) {
      bulkBar.dataset.wired = 'true';
      bulkBar.querySelectorAll('.bulk-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const action = btn.dataset.bulk;
          if (action === 'approve') bulkApprove();
          else if (action === 'reset') bulkReset();
          else if (action === 'keep') bulkKeep();
          else if (action === 'delete') bulkDelete();
        });
      });
    }
  }

  function getFilteredCards() {
    const f = KBL.state.filters;
    const search = (f.search || '').toLowerCase().trim();
    return KBL.storage.listCards().filter(function (card) {
      if (f.artStatus && card.artStatus !== f.artStatus) return false;
      if (f.setDecision && card.setDecision !== f.setDecision) return false;
      if (f.rarity && card.rar !== f.rarity) return false;
      if (search) {
        const haystack = [
          card.nam || '',
          card.sub || '',
          card.num || '',
          (card.tags || []).join(' '),
          card.txt || ''
        ].join(' ').toLowerCase();
        if (haystack.indexOf(search) === -1) return false;
      }
      return true;
    });
  }

  function renderGalleryBody() {
    const grid = document.getElementById('gallery-grid');
    if (!grid) return;
  
    const cards = getFilteredCards();
  
    // Update bulk action counts
    const bulkBar = document.getElementById('gallery-bulk');
    if (bulkBar) {
      bulkBar.querySelectorAll('.bulk-btn').forEach(function (btn) {
        const countEl = btn.querySelector('.bulk-count');
        if (countEl) countEl.textContent = cards.length;
        btn.disabled = cards.length === 0;
      });
    }
  
    if (cards.length === 0) {
      if (KBL.state.cards.size === 0) {
        grid.innerHTML = '<p class="sheet-empty">Your set is empty. Tap "+ New Card" above to start.</p>';
      } else {
        grid.innerHTML = '<p class="sheet-empty">No cards match the current filters.</p>';
      }
      return;
    }
  
    const currentId = KBL.state.currentCardId;
    grid.innerHTML = '';
  
    cards.forEach(function (card) {
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'gallery-tile' + (card.id === currentId ? ' is-current' : '');
      tile.dataset.cardId = card.id;
      tile.dataset.type = card.typ;
      tile.dataset.rarity = card.rar;
  
      tile.innerHTML =
        '<span class="gallery-tile-num">' + numShort(card.num) + '</span>' +
        '<span class="gallery-tile-name">' + esc(card.nam) + '</span>' +
        '<span class="gallery-tile-meta">' + esc(card.typ) + ' · ' + esc(card.rar) + '</span>' +
        '<span class="gallery-tile-status" data-status="' + esc(card.artStatus) + '" ' +
        'aria-label="Art ' + esc(card.artStatus) + '"></span>';
  
      tile.addEventListener('click', function () {
        closeGallery();
        selectCard(card.id);
      });
  
      grid.appendChild(tile);
    });
  }

  /* ------------------------- Balance report ------------------------- */

  function computeBalance() {
    const report = { total: 0, balanced: [], overpowered: [], underpowered: [] };
    KBL.storage.listCards().forEach(function (card) {
      if (!Array.isArray(card.st) || card.st.length !== 3) return;
      report.total++;
      const budget = 11 + 3 * card.cst;
      const total = card.st[0] + card.st[1] + card.st[2];
      const diff = total - budget;
      const entry = { card: card, diff: diff, total: total, budget: budget };
      if (diff > 3) report.overpowered.push(entry);
      else if (diff < -3) report.underpowered.push(entry);
      else report.balanced.push(entry);
    });
    return report;
  }

/* ------------------------- Bulk operations ------------------------- */

  function bulkApprove() {
    const cards = getFilteredCards();
    if (cards.length === 0) { KBL.app.toast('No cards to approve'); return; }
  
    let changed = 0;
    cards.forEach(function (c) {
      if (c.artStatus !== 'approved') { c.artStatus = 'approved'; changed++; }
    });
  
    if (changed === 0) { KBL.app.toast('All cards already approved'); return; }
  
    KBL.storage.saveAll();
    KBL.storage.clearHistory();
    KBL.app.refresh();
    KBL.app.toast('Approved ' + changed + ' card' + (changed === 1 ? '' : 's'));
  }

  function bulkReset() {
    const cards = getFilteredCards();
    if (cards.length === 0) { KBL.app.toast('No cards to reset'); return; }
  
    let changed = 0;
    cards.forEach(function (c) {
      if (c.artStatus !== 'pending') { c.artStatus = 'pending'; changed++; }
    });
  
    if (changed === 0) { KBL.app.toast('All cards already pending'); return; }
  
    KBL.storage.saveAll();
    KBL.storage.clearHistory();
    KBL.app.refresh();
    KBL.app.toast('Reset ' + changed + ' card' + (changed === 1 ? '' : 's') + ' to pending');
  }

  function bulkKeep() {
    const cards = getFilteredCards();
    if (cards.length === 0) { KBL.app.toast('No cards'); return; }
  
    let changed = 0;
    cards.forEach(function (c) {
      if (c.setDecision !== 'keep') { c.setDecision = 'keep'; changed++; }
    });
  
    if (changed === 0) { KBL.app.toast('All cards already set to keep'); return; }
  
    KBL.storage.saveAll();
    KBL.storage.clearHistory();
    KBL.app.refresh();
    KBL.app.toast('Marked ' + changed + ' card' + (changed === 1 ? '' : 's') + ' as Keep');
  }

  async function bulkDelete() {
    const cards = getFilteredCards();
    if (cards.length === 0) { KBL.app.toast('No cards to delete'); return; }
  
    const msg = 'Delete ' + cards.length + ' card' + (cards.length === 1 ? '' : 's') + '?\n\n' +
      'This cannot be undone. Export a ZIP backup first if unsure.';
    if (!window.confirm(msg)) return;
  
    const deletes = [];
    cards.forEach(function (c) {
      if (c.variants && c.variants.length > 0) {
        c.variants.forEach(function (v) {
          deletes.push(KBL.storage.deleteArt(c.id, v.id));
        });
      }
      KBL.storage.deleteCard(c.id);
    });
    await Promise.all(deletes);
  
    // Renumber remaining cards — positions and total have changed
    KBL.storage.renumberAll();
    KBL.storage.saveAll();
  
    if (!KBL.state.cards.has(KBL.state.currentCardId)) {
      KBL.state.currentCardId = KBL.state.order[0] || null;
    }
  
    KBL.storage.clearHistory();
    KBL.app.refresh();
    KBL.app.toast('Deleted ' + cards.length + ' card' + (cards.length === 1 ? '' : 's'));
  }

  function renderBalanceBody() {
    const body = document.getElementById('balance-body');
    if (!body) return;

    const report = computeBalance();

    function list(entries) {
      if (entries.length === 0) return '<p class="sheet-empty">None.</p>';
      return '<ul class="balance-list">' + entries.map(function (e) {
        const sign = e.diff >= 0 ? '+' : '';
        return '<li>' +
          '<button type="button" class="balance-item" data-card-id="' + esc(e.card.id) + '">' +
            '<span class="balance-item-num">' + numShort(e.card.num) + '</span>' +
            '<span class="balance-item-name">' + esc(e.card.nam) + '</span>' +
            '<span class="balance-item-diff">' + sign + e.diff + '</span>' +
          '</button>' +
        '</li>';
      }).join('') + '</ul>';
    }

    body.innerHTML =
      '<div class="balance-summary">' +
        '<div class="balance-stat"><span class="balance-stat-num">' + report.total + '</span><span class="balance-stat-label">Total</span></div>' +
        '<div class="balance-stat balance-stat-balanced"><span class="balance-stat-num">' + report.balanced.length + '</span><span class="balance-stat-label">Balanced</span></div>' +
        '<div class="balance-stat balance-stat-over"><span class="balance-stat-num">' + report.overpowered.length + '</span><span class="balance-stat-label">Overpowered</span></div>' +
        '<div class="balance-stat balance-stat-under"><span class="balance-stat-num">' + report.underpowered.length + '</span><span class="balance-stat-label">Underpowered</span></div>' +
      '</div>' +
      '<h3 class="tab-section-title">Overpowered (above budget by 4+)</h3>' +
      list(report.overpowered) +
      '<h3 class="tab-section-title">Underpowered (below budget by 4+)</h3>' +
      list(report.underpowered);

    body.querySelectorAll('.balance-item').forEach(function (btn) {
      btn.addEventListener('click', function () {
        closeGallery();
        selectCard(btn.dataset.cardId);
      });
    });
  }

  function renderSetBody() {
    const body = document.getElementById('set-body');
    if (!body) return;
  
    const meta = KBL.state.meta || {};
    const cardCount = KBL.state.cards.size;
    const setName = meta.setName || 'Untitled Set';
    const setNumber = meta.setNumber || '';
  
    // Card type breakdown
    const byType = {};
    const byRarity = {};
    KBL.state.cards.forEach(function (c) {
      byType[c.typ] = (byType[c.typ] || 0) + 1;
      byRarity[c.rar] = (byRarity[c.rar] || 0) + 1;
    });
  
    const typeOrder = ['Character', 'Vehicle', 'Weapon', 'Contact', 'Location', 'Event'];
    const rarityOrder = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
  
    let typeRowsHtml = '';
    typeOrder.forEach(function (t) {
      const n = byType[t] || 0;
      typeRowsHtml +=
        '<div class="stat-row">' +
        '<span class="stat-row-label">' + t + '</span>' +
        '<span class="stat-row-value">' + n + '</span>' +
        '</div>';
    });
  
    let rarityRowsHtml = '';
    rarityOrder.forEach(function (r) {
      const n = byRarity[r] || 0;
      rarityRowsHtml +=
        '<div class="stat-row stat-row-rarity" data-rarity="' + esc(r) + '">' +
        '<span class="stat-row-label">' + r + '</span>' +
        '<span class="stat-row-value">' + n + '</span>' +
        '</div>';
    });
  
    // Balance summary from computeBalance()
    const balance = computeBalance();
  
    body.innerHTML =
      '<div class="tab-section">' +
        '<h3 class="tab-section-title">Set Information</h3>' +
        '<div class="field">' +
          '<label for="f-setName">Set Name</label>' +
          '<input id="f-setName" type="text" maxlength="60" value="' + esc(setName) + '">' +
          '<p class="field-hint">Appears in the print sheet header and ZIP manifest.</p>' +
        '</div>' +
        '<div class="field">' +
          '<label for="f-setNumber">Set Identifier</label>' +
          '<input id="f-setNumber" type="text" maxlength="20" value="' + esc(setNumber) + '">' +
          '<p class="field-hint">Free-form (e.g. "KBL-001/050" or "Set 1").</p>' +
        '</div>' +
        '<div class="field">' +
          '<label>Cards in Set</label>' +
          '<div class="info-value">' + cardCount + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="tab-section">' +
        '<h3 class="tab-section-title">Card Types</h3>' +
        '<div class="stats-grid">' + typeRowsHtml + '</div>' +
      '</div>' +
      '<div class="tab-section">' +
        '<h3 class="tab-section-title">Rarity Distribution</h3>' +
        '<div class="stats-grid">' + rarityRowsHtml + '</div>' +
      '</div>' +
      '<div class="tab-section">' +
        '<h3 class="tab-section-title">Balance Overview</h3>' +
        '<div class="balance-summary">' +
          '<div class="balance-stat"><span class="balance-stat-num">' + balance.total + '</span><span class="balance-stat-label">Active Cards</span></div>' +
          '<div class="balance-stat balance-stat-balanced"><span class="balance-stat-num">' + balance.balanced.length + '</span><span class="balance-stat-label">Balanced</span></div>' +
          '<div class="balance-stat balance-stat-over"><span class="balance-stat-num">' + balance.overpowered.length + '</span><span class="balance-stat-label">Overpowered</span></div>' +
          '<div class="balance-stat balance-stat-under"><span class="balance-stat-num">' + balance.underpowered.length + '</span><span class="balance-stat-label">Underpowered</span></div>' +
        '</div>' +
        '<p class="field-hint">Rule-based cards (Location/Event) excluded from balance check.</p>' +
      '</div>';
  
    const setNameInput = document.getElementById('f-setName');
    if (setNameInput) {
      setNameInput.addEventListener('change', function () {
        const val = setNameInput.value.trim() || 'Untitled Set';
        KBL.state.meta.setName = val;
        KBL.storage.saveAll();
        KBL.app.toast('Set name saved');
      });
    }
  
    const setNumberInput = document.getElementById('f-setNumber');
    if (setNumberInput) {
      setNumberInput.addEventListener('change', function () {
        const val = setNumberInput.value.trim();
        KBL.state.meta.setNumber = val;
        KBL.storage.saveAll();
        KBL.app.toast('Set identifier saved');
      });
    }
  }

  /* ------------------------- Public API ------------------------- */

  KBL.studio = {
    renderGallery: function () {
      updateCardStrip();
      const modal = document.getElementById('gallery-modal');
      if (!modal || modal.hidden) return;
      if (currentStudioView === 'balance') renderBalanceBody();
      else if (currentStudioView === 'set') renderSetBody();
      else renderGalleryBody();
    },
    selectCard: selectCard,
    toggleCardBack: toggleCardBack,
    openGallery: openGallery,
    closeGallery: closeGallery,
    refreshBack: refreshBack
  };

  /* ------------------------- Boot ------------------------- */

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectUI);
  } else {
    injectUI();
  }

  console.log('[KBL.studio] loaded');

})(window.KBL = window.KBL || {});