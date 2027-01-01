/* ==========================================================================
   Kablamity Card Studio — editor.js
   Card renderer · editor tabs · tilt engine · undo/redo binding
   ========================================================================== */

(function (KBL) {
  'use strict';

  const STAT_LABELS = {
    Character: ['HP', 'STA', 'FOC'],
    Vehicle:   ['SPD', 'ARM', 'TRK'],
    Weapon:    ['DMG', 'ACC', 'AMM'],
    Contact:   ['HIRE', 'TRUST', 'NERVE']
  };

  const RAR_SYMBOL = {
    Common: '●', Uncommon: '●', Rare: '★', Epic: '★★', Legendary: '✦'
  };

  const ALL_TYPES    = ['Character', 'Vehicle', 'Weapon', 'Location', 'Event', 'Contact'];
  const ALL_RARS     = ['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
  const ALL_SPK      = ['WHEN PLAYED', 'ONGOING', 'HIGH-RISK GAMBLE', 'NONE'];
  const ALL_FX       = ['none', 'neon_edge_sweep', 'afterburn_aura', 'cosmic_starlight', 'refractive_prism', 'holographic_foil'];
  const ALL_BACKS    = ['back_vice_city_classic', 'back_leonida_holo', 'back_kablamity_dark', 'back_miami_neon', 'back_blank_custom'];
  const ALL_STATUS   = ['pending', 'draft', 'approved'];
  const ALL_DECISIONS = ['keep', 'maybe', 'cut'];

  const ALL_FRAME_STYLES = ['auto', 'borderless', 'common', 'uncommon', 'rare', 'epic', 'legendary'];
  const FRAME_STYLE_LABELS = {
    auto: 'Auto (rarity default)',
    borderless: 'Borderless',
    common: 'Common (Bronze)',
    uncommon: 'Uncommon (Silver)',
    rare: 'Rare (Gold)',
    epic: 'Epic (Magenta)',
    legendary: 'Legendary (Platinum)'
  };

  const ALL_TEXTURES = ['none', 'carbon_fiber', 'ember_specks', 'geometric_shards', 'holo_rainbow', 'liquid_chrome', 'neon_grid'];
  const TEXTURE_LABELS = {
    none: 'None',
    carbon_fiber: 'Carbon Fiber',
    ember_specks: 'Ember Specks',
    geometric_shards: 'Geometric Shards',
    holo_rainbow: 'Holo Rainbow',
    liquid_chrome: 'Liquid Chrome',
    neon_grid: 'Neon Grid'
  };

  let currentArtUrl = null;

  let variantThumbCache = new Map();
  let lastThumbCardId = null;

  function clearVariantThumbCache() {
    variantThumbCache.forEach(function (url) {
      URL.revokeObjectURL(url);
    });
    variantThumbCache.clear();
  }

  async function loadVariantThumb(cardId, variantId) {
    if (lastThumbCardId !== cardId) {
      clearVariantThumbCache();
      lastThumbCardId = cardId;
    }
    const key = cardId + '|' + variantId;
    if (variantThumbCache.has(key)) return variantThumbCache.get(key);
    try {
      const blob = await KBL.storage.loadArt(cardId, variantId);
      if (!blob) return null;
      const url = URL.createObjectURL(blob);
      variantThumbCache.set(key, url);
      return url;
    } catch (e) {
      return null;
    }
  }

  /* ---------------------- Helpers ---------------------- */

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function analyzer(card) {
    if (!Array.isArray(card.st) || card.st.length !== 3) return null;
    const budget = 11 + 3 * card.cst;
    const total = card.st.reduce(function (a, b) { return a + b; }, 0);
    const diff = total - budget;
    let verdict = 'balanced';
    if (diff > 3) verdict = 'overpowered';
    else if (diff < -3) verdict = 'underpowered';
    return { verdict: verdict, diff: diff, total: total, budget: budget };
  }

  /* ---------------------- Card face DOM ---------------------- */

  function buildCardFace(card) {
    const isLocation = card.typ === 'Location';
    const isActive = !!STAT_LABELS[card.typ];

    let artStyleAttr = '';
    if (card.variants && card._artId) {
      const activeV = card.variants.find(function (v) { return v.id === card._artId; });
      if (activeV && activeV.focus) {
        artStyleAttr = ' style="' +
          '--art-focus-x:' + (activeV.focus.x * 100).toFixed(2) + '%;' +
          '--art-focus-y:' + (activeV.focus.y * 100).toFixed(2) + '%;' +
          '--art-focus-zoom:' + activeV.focus.zoom.toFixed(3) + ';' +
          '"';
      }
    }
    const artHtml = '<img class="card-art" alt=""' + artStyleAttr + '>';

    let costHtml = '';
    if (!isLocation) {
      costHtml = '<span class="card-cost">' + card.cst + '</span>';
    }

    let headerRight = '';
    if (isLocation) {
      headerRight = '<span class="card-heatlimit">Heat Limit: ' + card.heatLimit + '★</span>';
    } else if (card.heat > 0) {
      headerRight = '<span class="card-heat">' + '★'.repeat(card.heat) + '</span>';
    }

    const subHtml = card.sub ? '<p class="card-sub">' + esc(card.sub) + '</p>' : '';

    const headerHtml =
      '<header class="card-header">' +
      costHtml +
      '<div class="card-title">' +
      '<h1 class="card-name">' + esc(card.nam) + '</h1>' +
      subHtml +
      '</div>' +
      headerRight +
      '</header>';

    let statsHtml = '';
    if (isActive) {
      const labels = STAT_LABELS[card.typ];
      const maxVal = Math.max.apply(null, card.st);
      statsHtml = '<ul class="card-stats">';
      for (let i = 0; i < 3; i++) {
        const isPrimary = card.st[i] === maxVal && maxVal > 0;
        statsHtml +=
          '<li data-stat="' + labels[i] + '"' + (isPrimary ? ' class="is-primary"' : '') + '>' +
          '<span class="lbl">' + labels[i] + '</span>' +
          '<span class="val">' + card.st[i] + '</span>' +
          '</li>';
      }
      statsHtml += '</ul>';
    }

    let timingHtml = '';
    if (card.spk && card.spk !== 'NONE') {
      timingHtml = '<p class="card-timing">[' + esc(card.spk) + ']</p>';
    }
    const rulesHtml =
      '<section class="card-rules">' +
      timingHtml +
      '<p class="card-text">' + esc(card.txt) + '</p>' +
      '</section>';

    const flavorHtml = card.flv
      ? '<p class="card-flavor">"' + esc(card.flv) + '"</p>'
      : '';

    const tagsHtml = card.tags && card.tags.length > 0
      ? '<span class="card-tags">' + esc(card.tags.join(' · ')) + '</span>'
      : '';
    const footerHtml =
      '<footer class="card-footer">' +
      '<span class="card-num">' + esc(card.num) + '</span>' +
      '<span class="card-rarity-symbol">' + (RAR_SYMBOL[card.rar] || '') + '</span>' +
      tagsHtml +
      '</footer>';

    const frameStyle = card.frameStyle || 'auto';
    const frameAttr = frameStyle !== 'auto'
      ? ' data-frame="' + esc(frameStyle) + '"'
      : '';
    const texture = card.texture || 'none';

    return (
      '<div class="card-shell">' +
      '<article class="card-face" data-rarity="' + esc(card.rar) +
      '" data-type="' + esc(card.typ) +
      '" data-fx="' + esc(card.fx || 'none') +
      '" data-texture="' + esc(texture) + '"' + frameAttr + '>' +
      artHtml +
      '<div class="card-fx" aria-hidden="true"></div>' +
      '<div class="card-frame" aria-hidden="true"></div>' +
      headerHtml +
      statsHtml +
      rulesHtml +
      flavorHtml +
      footerHtml +
      '</article>' +
      '</div>'
    );
  }

  /* ---------------------- Art loading ---------------------- */

  async function attachArt(card) {
    if (currentArtUrl) {
      URL.revokeObjectURL(currentArtUrl);
      currentArtUrl = null;
    }
    if (!card._artId) return;
    try {
      const blob = await KBL.storage.loadArt(card.id, card._artId);
      if (!blob) return;
      currentArtUrl = URL.createObjectURL(blob);
      const img = document.querySelector('#card-canvas .card-art');
      if (img) img.src = currentArtUrl;
    } catch (e) {
      console.warn('[KBL.editor] attachArt failed:', e);
    }
  }

  /* ---------------------- Render card ---------------------- */

  function render() {
    const canvas = document.getElementById('card-canvas');
    if (!canvas) return;
  
    const card = KBL.state.currentCardId
      ? KBL.storage.getCard(KBL.state.currentCardId)
      : null;
  
    if (!card) {
      canvas.innerHTML = '';
      return;
    }
  
    canvas.innerHTML = buildCardFace(card);
    attachArt(card);
    renderTab();
  
    // Refresh the card back content (visibility is CSS-controlled by data-flipped)
    if (KBL.studio && typeof KBL.studio.refreshBack === 'function') {
      KBL.studio.refreshBack();
    }
  }

  /* ---------------------- Tab rendering ---------------------- */

  function renderTab() {
    const body = document.getElementById('sheet-body');
    if (!body) return;

    const card = KBL.state.currentCardId
      ? KBL.storage.getCard(KBL.state.currentCardId)
      : null;
    if (!card) {
      body.innerHTML = '<p class="sheet-empty">No card selected.</p>';
      return;
    }

    const activeEl = document.activeElement;
    const focusId = activeEl && activeEl.dataset ? activeEl.dataset.focusId : null;

    const tab = KBL.state.editor.activeTab;
    let html = '';
    switch (tab) {
      case 'art':    html = tabArt(card); break;
      case 'info':   html = tabInfo(card); break;
      case 'stats':  html = tabStats(card); break;
      case 'text':   html = tabText(card); break;
      case 'fx':     html = tabFx(card); break;
      case 'export': html = tabExport(card); break;
    }

    body.innerHTML = html;
    wireTab(tab, card);

    if (focusId) {
      const el = body.querySelector('[data-focus-id="' + focusId + '"]');
      if (el) {
        el.focus();
        if (el.setSelectionRange && el.value) {
          try {
            const len = el.value.length;
            el.setSelectionRange(len, len);
          } catch (e) {}
        }
      }
    }
  }

  /* ---------------------- Tab: Art ---------------------- */

  function tabArt(card) {
    const statusOptions = ALL_STATUS.map(function (s) {
      return '<option value="' + s + '"' + (card.artStatus === s ? ' selected' : '') + '>' +
        s.charAt(0).toUpperCase() + s.slice(1) + '</option>';
    }).join('');
  
    const hasVariants = card.variants && card.variants.length > 0;
  
    let variantsHtml = '';
    if (hasVariants) {
      let rowsHtml = '';
      card.variants.forEach(function (v) {
        const isActive = card._artId === v.id;
        rowsHtml +=
          '<div class="variant-row' + (isActive ? ' is-active' : '') + '" data-variant-id="' + esc(v.id) + '">' +
          '<div class="variant-thumb" data-variant-id="' + esc(v.id) + '"></div>' +
          '<span class="variant-radio" aria-hidden="true">' + (isActive ? '●' : '○') + '</span>' +
          '<span class="variant-name">' + esc(v.name) + '</span>' +
          '<button class="variant-action" type="button" data-action="rename" data-variant-id="' + esc(v.id) + '" aria-label="Rename variant">✎</button>' +
          '<button class="variant-action" type="button" data-action="delete" data-variant-id="' + esc(v.id) + '" aria-label="Delete variant">×</button>' +
          '</div>';
      });
  
      variantsHtml =
        '<div class="tab-section">' +
        '<h3 class="tab-section-title">Variants (' + card.variants.length + ')</h3>' +
        '<div class="variant-list">' + rowsHtml + '</div>' +
        '<div class="field">' +
          '<button class="btn btn-secondary btn-full" id="btn-new-variant" type="button">+ Add Variant</button>' +
        '</div>' +
        (card.variants.length >= 2
          ? '<div class="field"><button class="btn btn-secondary btn-full" id="btn-compare-variants" type="button">Compare Variants</button></div>'
          : '') +
        '<p class="field-hint">Tap a row to make it active. Active variant is used for exports.</p>' +
        '</div>';
    }
  
    const uploadLabel = hasVariants ? 'Replace Active Art' : 'Upload Artwork';

    // Crop & Focus section — only when an active variant exists
    let cropHtml = '';
    const activeVariant = card._artId && card.variants
      ? card.variants.find(function (v) { return v.id === card._artId; })
      : null;

    if (activeVariant && activeVariant.focus) {
      const f = activeVariant.focus;
      cropHtml =
        '<div class="tab-section">' +
        '<h3 class="tab-section-title">Crop &amp; Focus</h3>' +
        '<div class="field">' +
        '<label for="f-focus-x" class="focus-label">X Position <span class="focus-value" id="f-focus-x-val">' + Math.round(f.x * 100) + '%</span></label>' +
        '<input id="f-focus-x" type="range" min="0" max="100" step="1" value="' + Math.round(f.x * 100) + '" data-focus-id="focus-x">' +
        '</div>' +
        '<div class="field">' +
        '<label for="f-focus-y" class="focus-label">Y Position <span class="focus-value" id="f-focus-y-val">' + Math.round(f.y * 100) + '%</span></label>' +
        '<input id="f-focus-y" type="range" min="0" max="100" step="1" value="' + Math.round(f.y * 100) + '" data-focus-id="focus-y">' +
        '</div>' +
        '<div class="field">' +
        '<label for="f-focus-zoom" class="focus-label">Zoom <span class="focus-value" id="f-focus-zoom-val">' + f.zoom.toFixed(1) + '×</span></label>' +
        '<input id="f-focus-zoom" type="range" min="100" max="300" step="10" value="' + Math.round(f.zoom * 100) + '" data-focus-id="focus-zoom">' +
        '</div>' +
        '<div class="field">' +
        '<button class="btn btn-secondary btn-full" id="btn-focus-reset" type="button">Reset to Center</button>' +
        '</div>' +
        '</div>';
    }

    return (
      variantsHtml +
      cropHtml +
      '<div class="tab-section">' +
      '<h3 class="tab-section-title">Artwork</h3>' +
      '<div class="field">' +
      '<label for="f-artFile">' + uploadLabel + '</label>' +
      '<input id="f-artFile" type="file" accept="image/jpeg,image/png,image/webp">' +
      '<p class="field-hint">JPEG, PNG, or WebP. Stored in IndexedDB.</p>' +
      '</div>' +
      '<div class="field">' +
      '<label for="f-artStatus">Art Status</label>' +
      '<select id="f-artStatus" data-focus-id="artStatus">' + statusOptions + '</select>' +
      '</div>' +
      '</div>'
    );
  }
  
  /* ---------------------- Tab: Info ---------------------- */

  const BACK_LABELS = {
    back_vice_city_classic: 'Classic',
    back_leonida_holo: 'Holo',
    back_kablamity_dark: 'Dark',
    back_miami_neon: 'Neon',
    back_blank_custom: 'Custom'
  };

  const BACK_FULL_NAMES = {
    back_vice_city_classic: 'Vice City Classic',
    back_leonida_holo: 'Leonida Holo',
    back_kablamity_dark: 'Kablamity Dark',
    back_miami_neon: 'Miami Neon',
    back_blank_custom: 'Blank Custom'
  };

  function tabInfo(card) {
    const typeOptions = ALL_TYPES.map(function (t) {
      return '<option value="' + t + '"' + (card.typ === t ? ' selected' : '') + '>' + t + '</option>';
    }).join('');
    const rarOptions = ALL_RARS.map(function (r) {
      return '<option value="' + r + '"' + (card.rar === r ? ' selected' : '') + '>' + r + '</option>';
    }).join('');
    const decOptions = ALL_DECISIONS.map(function (d) {
      return '<option value="' + d + '"' + (card.setDecision === d ? ' selected' : '') + '>' +
        d.charAt(0).toUpperCase() + d.slice(1) + '</option>';
    }).join('');
  
    // Card back visual picker
    let pickerHtml = '<div class="back-picker" id="back-picker" role="radiogroup" aria-label="Card back selection">';
    ALL_BACKS.forEach(function (b) {
      const isSelected = card.cardBackId === b;
      const shortLabel = BACK_LABELS[b] || b;
      const fullName = BACK_FULL_NAMES[b] || b;
      pickerHtml +=
        '<button type="button" class="back-option' + (isSelected ? ' is-selected' : '') + '"' +
        ' data-back="' + esc(b) + '"' +
        ' role="radio" aria-checked="' + (isSelected ? 'true' : 'false') + '"' +
        ' title="' + esc(fullName) + '">' +
        '<img src="assets/backs/' + esc(b) + '.svg" alt="' + esc(fullName) + '">' +
        '<span>' + esc(shortLabel) + '</span>' +
        '</button>';
    });
    pickerHtml += '</div>';
  
    // Move up/down availability
    const idx = KBL.state.order.indexOf(card.id);
    const canUp = idx > 0;
    const canDown = idx < KBL.state.order.length - 1;
  
    return (
      '<div class="tab-section">' +
      '<h3 class="tab-section-title">Identity</h3>' +
      '<div class="field">' +
      '<label for="f-nam">Name</label>' +
      '<input id="f-nam" type="text" maxlength="40" value="' + esc(card.nam) + '" data-focus-id="nam">' +
      '</div>' +
      '<div class="field">' +
      '<label for="f-sub">Subtitle</label>' +
      '<input id="f-sub" type="text" maxlength="40" value="' + esc(card.sub || '') + '" data-focus-id="sub">' +
      '</div>' +
      '<div class="field">' +
      '<label for="f-typ">Category</label>' +
      '<select id="f-typ" data-focus-id="typ">' + typeOptions + '</select>' +
      '</div>' +
      '<div class="field">' +
      '<label for="f-rar">Rarity</label>' +
      '<select id="f-rar" data-focus-id="rar">' + rarOptions + '</select>' +
      '</div>' +
      '<div class="field">' +
      '<label>Card Number</label>' +
      '<div class="info-value">' + esc(card.num) + '</div>' +
      '</div>' +
      '<div class="field">' +
      '<label for="f-tags">Tags (comma separated)</label>' +
      '<input id="f-tags" type="text" value="' + esc((card.tags || []).join(', ')) + '" data-focus-id="tags">' +
      '</div>' +
      '<div class="field">' +
      '<label>Card Back</label>' +
      pickerHtml +
      '</div>' +
      '<div class="field">' +
      '<label for="f-setDecision">Set Decision</label>' +
      '<select id="f-setDecision" data-focus-id="setDecision">' + decOptions + '</select>' +
      '</div>' +
      '</div>' +
      '<div class="tab-section">' +
      '<h3 class="tab-section-title">Actions</h3>' +
      '<div class="field">' +
      '<div class="action-grid">' +
      '<button class="btn btn-secondary" id="btn-move-up" type="button"' + (canUp ? '' : ' disabled') + '>↑ Move Up</button>' +
      '<button class="btn btn-secondary" id="btn-move-down" type="button"' + (canDown ? '' : ' disabled') + '>↓ Move Down</button>' +
      '</div>' +
      '</div>' +
      '<div class="field">' +
      '<button class="btn btn-secondary btn-full" id="btn-duplicate-card" type="button">Duplicate Card</button>' +
      '<p class="field-hint">Creates a copy at the end of the set. Art variants are duplicated too.</p>' +
      '</div>' +
      '</div>'
    );
  }

  /* ---------------------- Tab: Stats ---------------------- */

  function tabStats(card) {
    const isLocation = card.typ === 'Location';
    const isActive = !!STAT_LABELS[card.typ];

    let html = '<div class="tab-section"><h3 class="tab-section-title">Economy</h3>';

    if (!isLocation) {
      html += '<div class="field">' +
        '<label for="f-cst">Cost (0–10)</label>' +
        '<input id="f-cst" type="number" min="0" max="10" value="' + card.cst + '" data-focus-id="cst">' +
        '</div>';
    }

    if (isActive) {
      html += '<div class="field">' +
        '<label for="f-heat">Police Heat (0–5 stars)</label>' +
        '<input id="f-heat" type="number" min="0" max="5" value="' + card.heat + '" data-focus-id="heat">' +
        '</div>';
    }

    if (isLocation) {
      html += '<div class="field">' +
        '<label for="f-heatLimit">Heat Limit (5–7 stars)</label>' +
        '<input id="f-heatLimit" type="number" min="5" max="7" value="' + card.heatLimit + '" data-focus-id="heatLimit">' +
        '</div>';
    }

    html += '<div class="field">' +
      '<label for="f-deckLimit">Deck Limit (1–6 copies)</label>' +
      '<input id="f-deckLimit" type="number" min="1" max="6" value="' + card.deckLimit + '" data-focus-id="deckLimit">' +
      '</div>';

    html += '</div>';

    if (isActive) {
      const labels = STAT_LABELS[card.typ];
      const stats = analyzer(card);

      html += '<div class="tab-section"><h3 class="tab-section-title">Stat Triad</h3>';
      html += '<div class="stat-triad">';
      for (let i = 0; i < 3; i++) {
        html += '<div class="field">' +
          '<label for="f-st-' + i + '">' + labels[i] + '</label>' +
          '<input id="f-st-' + i + '" type="number" min="0" max="99" value="' + card.st[i] + '" data-focus-id="st-' + i + '">' +
          '</div>';
      }
      html += '</div>';

      if (stats) {
        const cls = stats.verdict;
        const sign = stats.diff >= 0 ? '+' : '';
        html += '<div class="analyzer-row">' +
          '<span class="analyzer-chip" data-verdict="' + cls + '">' +
          cls.charAt(0).toUpperCase() + cls.slice(1) + ' (' + sign + stats.diff + ')' +
          '</span>' +
          '<span class="field-hint">Total ' + stats.total + ' / budget ' + stats.budget + '</span>' +
          '</div>';
      }
      html += '</div>';
    }

    return html;
  }

  /* ---------------------- Tab: Text ---------------------- */

  function tabText(card) {
    const spkOptions = ALL_SPK.map(function (s) {
      return '<option value="' + s + '"' + (card.spk === s ? ' selected' : '') + '>' + s + '</option>';
    }).join('');

    return (
      '<div class="tab-section">' +
      '<h3 class="tab-section-title">Rules Text</h3>' +
      '<div class="field">' +
      '<label for="f-spk">Timing</label>' +
      '<select id="f-spk" data-focus-id="spk">' + spkOptions + '</select>' +
      '</div>' +
      '<div class="field">' +
      '<label for="f-txt">Ability Text (max 250)</label>' +
      '<textarea id="f-txt" maxlength="250" data-focus-id="txt">' + esc(card.txt) + '</textarea>' +
      '</div>' +
      '<div class="field">' +
      '<label for="f-flv">Flavor Text (max 200)</label>' +
      '<textarea id="f-flv" maxlength="200" data-focus-id="flv">' + esc(card.flv || '') + '</textarea>' +
      '</div>' +
      '</div>'
    );
  }

  /* ---------------------- Tab: FX ---------------------- */

  function tabFx(card) {
    const fxOptions = ALL_FX.map(function (f) {
      return '<option value="' + f + '"' + (card.fx === f ? ' selected' : '') + '>' + f + '</option>';
    }).join('');
  
    const frameStyle = card.frameStyle || 'auto';
    const frameOptions = ALL_FRAME_STYLES.map(function (f) {
      return '<option value="' + f + '"' + (frameStyle === f ? ' selected' : '') + '>' +
        (FRAME_STYLE_LABELS[f] || f) + '</option>';
    }).join('');
  
    const texture = card.texture || 'none';
    const textureOptions = ALL_TEXTURES.map(function (t) {
      return '<option value="' + t + '"' + (texture === t ? ' selected' : '') + '>' +
        (TEXTURE_LABELS[t] || t) + '</option>';
    }).join('');
  
    return (
      '<div class="tab-section">' +
      '<h3 class="tab-section-title">Visual Effects</h3>' +
      '<div class="field">' +
      '<label for="f-fx">Shader Effect</label>' +
      '<select id="f-fx" data-focus-id="fx">' + fxOptions + '</select>' +
      '<p class="field-hint">Tilt device (or drag on desktop) to see motion.</p>' +
      '</div>' +
      '</div>' +
      '<div class="tab-section">' +
      '<h3 class="tab-section-title">Frame Style</h3>' +
      '<div class="field">' +
      '<label for="f-frameStyle">Frame</label>' +
      '<select id="f-frameStyle" data-focus-id="frameStyle">' + frameOptions + '</select>' +
      '<p class="field-hint">Auto uses the rarity default. Override to force a specific finish.</p>' +
      '</div>' +
      '</div>' +
      '<div class="tab-section">' +
      '<h3 class="tab-section-title">Surface Texture</h3>' +
      '<div class="field">' +
      '<label for="f-texture">Texture Pattern</label>' +
      '<select id="f-texture" data-focus-id="texture">' + textureOptions + '</select>' +
      '<p class="field-hint">Applied to card art with a subtle screen blend.</p>' +
      '</div>' +
      '</div>'
    );
  }

  /* ---------------------- Tab: Export ---------------------- */

  function getPrintOptions() {
    if (!KBL.state.ui.print) {
      KBL.state.ui.print = { paper: 'a4', cols: 3, rows: 3, guides: true };
    }
    if (typeof KBL.state.ui.print.guides === 'undefined') {
      KBL.state.ui.print.guides = true;
    }
    return KBL.state.ui.print;
  }

  function tabExport(card) {
    const p = getPrintOptions();
    const grid = p.cols + 'x' + p.rows;
  
    return (
      '<div class="tab-section">' +
      '<h3 class="tab-section-title">Card PNG</h3>' +
      '<div class="field">' +
      '<button class="btn btn-primary btn-full" id="btn-export-png2" type="button">PNG 2× (1260 × 1760)</button>' +
      '</div>' +
      '<div class="field">' +
      '<button class="btn btn-secondary btn-full" id="btn-export-png3" type="button">PNG 3× (1890 × 2640)</button>' +
      '</div>' +
      '</div>' +
      '<div class="tab-section">' +
      '<h3 class="tab-section-title">Set Export / Import</h3>' +
      '<div class="field">' +
      '<button class="btn btn-secondary btn-full" id="btn-export-zip" type="button">Export Set (.kblset.zip)</button>' +
      '</div>' +
      '<div class="field">' +
      '<button class="btn btn-secondary btn-full" id="btn-import-zip" type="button">Import Set (.kblset.zip)</button>' +
      '<input id="f-importZip" type="file" accept=".zip,application/zip" style="display:none">' +
      '<p class="field-hint">Import replaces the entire card set. Export first if unsure.</p>' +
      '</div>' +
      '</div>' +
      '<div class="tab-section">' +
      '<h3 class="tab-section-title">Print Sheet</h3>' +
      '<div class="field">' +
      '<label for="f-printPaper">Paper Size</label>' +
      '<select id="f-printPaper" data-focus-id="printPaper">' +
      '<option value="a4"' + (p.paper === 'a4' ? ' selected' : '') + '>A4 (210 × 297 mm)</option>' +
      '<option value="letter"' + (p.paper === 'letter' ? ' selected' : '') + '>US Letter (8.5 × 11 in)</option>' +
      '</select>' +
      '</div>' +
      '<div class="field">' +
      '<label for="f-printGrid">Grid Layout</label>' +
      '<select id="f-printGrid" data-focus-id="printGrid">' +
      '<option value="2x2"' + (grid === '2x2' ? ' selected' : '') + '>2 × 2 — 4 cards / page</option>' +
      '<option value="3x3"' + (grid === '3x3' ? ' selected' : '') + '>3 × 3 — 9 cards / page</option>' +
      '<option value="4x4"' + (grid === '4x4' ? ' selected' : '') + '>4 × 4 — 16 cards / page</option>' +
      '</select>' +
      '</div>' +
      '<div class="field">' +
      '<label class="field-checkbox">' +
      '<input id="f-printGuides" type="checkbox"' + (p.guides ? ' checked' : '') + '>' +
      '<span>Show print guides (crop marks, bleed, safe zone)</span>' +
      '</label>' +
      '</div>' +
      '<div class="field">' +
      '<button class="btn btn-secondary btn-full" id="btn-print-sheet" type="button">Generate Print Sheet</button>' +
      '</div>' +
      '<p class="field-hint">Opens browser print dialog. Choose "Save as PDF" to preserve.</p>' +
      '</div>'
    );
  }  
  
  /* ---------------------- Field wiring ---------------------- */

  function setCardField(field, value) {
    KBL.storage.commit('edit ' + field);
    const card = KBL.storage.getCard(KBL.state.currentCardId);
    card[field] = value;
    KBL.storage.setCard(card.id, card);
    render();
  }

  function wireTab(tab, card) {
    if (tab === 'art') {
      const body = document.getElementById('sheet-body');
    
      // Variant row handlers
      if (body) {
        body.querySelectorAll('.variant-row').forEach(function (row) {
          row.addEventListener('click', function (e) {
            if (e.target.closest('.variant-action')) return;
            handleVariantUse(row.dataset.variantId);
          });
        });
        body.querySelectorAll('.variant-action').forEach(function (btn) {
          btn.addEventListener('click', function (e) {
            e.stopPropagation();
            const action = btn.dataset.action;
            if (action === 'rename') handleVariantRename(btn.dataset.variantId);
            else if (action === 'delete') handleVariantDelete(btn.dataset.variantId);
          });
        });

        // Load variant thumbnails async (cached after first load)
        const cardForThumbs = KBL.storage.getCard(KBL.state.currentCardId);
        if (cardForThumbs) {
          body.querySelectorAll('.variant-thumb').forEach(function (thumb) {
            const variantId = thumb.dataset.variantId;
            loadVariantThumb(cardForThumbs.id, variantId).then(function (url) {
              if (url) thumb.style.backgroundImage = 'url(' + url + ')';
              else thumb.classList.add('no-art');
            });
          });
        }
      }

      // Crop & Focus sliders
      const fxSlider = document.getElementById('f-focus-x');
      const fySlider = document.getElementById('f-focus-y');
      const fzSlider = document.getElementById('f-focus-zoom');
      const focusReset = document.getElementById('btn-focus-reset');

      if (fxSlider || fySlider || fzSlider) {
        const sliders = [fxSlider, fySlider, fzSlider].filter(Boolean);
      
        sliders.forEach(function (slider) {
          slider.addEventListener('input', function () {
            const xLabel = document.getElementById('f-focus-x-val');
            const yLabel = document.getElementById('f-focus-y-val');
            const zLabel = document.getElementById('f-focus-zoom-val');
      
            const xv = fxSlider ? parseInt(fxSlider.value, 10) / 100 : 0.5;
            const yv = fySlider ? parseInt(fySlider.value, 10) / 100 : 0.3;
            const zv = fzSlider ? parseInt(fzSlider.value, 10) / 100 : 1;
      
            const img = document.querySelector('#card-canvas .card-art');
            if (img) {
              img.style.setProperty('--art-focus-x', (xv * 100) + '%');
              img.style.setProperty('--art-focus-y', (yv * 100) + '%');
              img.style.setProperty('--art-focus-zoom', zv.toFixed(3));
            }
      
            if (xLabel && fxSlider) xLabel.textContent = fxSlider.value + '%';
            if (yLabel && fySlider) yLabel.textContent = fySlider.value + '%';
            if (zLabel && fzSlider) zLabel.textContent = (parseInt(fzSlider.value, 10) / 100).toFixed(1) + '×';
          });
      
          slider.addEventListener('change', function () {
            KBL.storage.commit('adjust focus');
            const c = KBL.storage.getCard(KBL.state.currentCardId);
            if (!c || !c._artId) return;
            const v = c.variants.find(function (x) { return x.id === c._artId; });
            if (!v) return;
            if (!v.focus) v.focus = { x: 0.5, y: 0.3, zoom: 1 };
      
            if (fxSlider) v.focus.x = parseInt(fxSlider.value, 10) / 100;
            if (fySlider) v.focus.y = parseInt(fySlider.value, 10) / 100;
            if (fzSlider) v.focus.zoom = parseInt(fzSlider.value, 10) / 100;
      
            KBL.storage.setCard(c.id, c);
            render();
          });
        });
      
        if (focusReset) {
          focusReset.addEventListener('click', function () {
            KBL.storage.commit('reset focus');
            const c = KBL.storage.getCard(KBL.state.currentCardId);
            if (!c || !c._artId) return;
            const v = c.variants.find(function (x) { return x.id === c._artId; });
            if (!v) return;
            v.focus = { x: 0.5, y: 0.3, zoom: 1 };
            KBL.storage.setCard(c.id, c);
            render();
          });
        }
      }
    
      // Add variant button
      const newVariantBtn = document.getElementById('btn-new-variant');
      if (newVariantBtn) {
        newVariantBtn.addEventListener('click', function () {
          const card = KBL.storage.getCard(KBL.state.currentCardId);
          if (!card) return;
          const nextNum = (card.variants ? card.variants.length : 0) + 1;
      
          KBL.storage.commit('add variant');
          const c = KBL.storage.getCard(KBL.state.currentCardId);
          if (!c.variants) c.variants = [];
          const variantId = 'v' + Date.now();
          c.variants.push({
            id: variantId,
            name: 'Variant ' + nextNum,
            isPrimary: c.variants.length === 0
          });
          c._artId = variantId;
          KBL.storage.setCard(c.id, c);
          render();
      
          // Trigger file picker to upload art for the new variant
          const fileInput = document.getElementById('f-artFile');
          if (fileInput) fileInput.click();
        });
      }

      // Compare variants button
      const compareBtn = document.getElementById('btn-compare-variants');
      if (compareBtn) {
        compareBtn.addEventListener('click', openCompareModal);
      }
    
      // File upload
      const fileInput = document.getElementById('f-artFile');
      if (fileInput) {
        fileInput.addEventListener('change', async function (e) {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
    
          if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
            KBL.app.toast('Unsupported image type');
            return;
          }
    
          try {
            KBL.app.toast('Processing image…', 1500);
            const blob = await KBL.imageImport.importImage(file);
    
            KBL.storage.commit('upload art');
            const c = KBL.storage.getCard(KBL.state.currentCardId);
            if (!c) throw new Error('No current card');
    
            if (!c.variants || c.variants.length === 0) {
              const variantId = 'v' + Date.now();
              c.variants = [{ id: variantId, name: 'Default Release', isPrimary: true }];
              c._artId = variantId;
            }
            const variantId = c._artId || c.variants[0].id;
            await KBL.storage.saveArt(c.id, variantId, blob);
            c._artId = variantId;
            if (c.artStatus === 'pending') c.artStatus = 'draft';
            KBL.storage.setCard(c.id, c);
            KBL.app.toast('Art uploaded');
            render();
          } catch (err) {
            console.error('[KBL.editor] upload failed:', err);
            KBL.app.toast('Upload failed: ' + err.message, 4000);
          }
        });
      }
    
      const statusSel = document.getElementById('f-artStatus');
      if (statusSel) {
        statusSel.addEventListener('change', function () {
          setCardField('artStatus', statusSel.value);
        });
      }
    }
    if (tab === 'info') {
      wireText('f-nam', 'nam');
      wireText('f-sub', 'sub');
      wireText('f-tags', 'tags', function (v) {
        return v.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
      });
      wireSelect('f-rar', 'rar');
      wireSelect('f-setDecision', 'setDecision');
    
      // Card back visual picker
      const picker = document.getElementById('back-picker');
      if (picker) {
        picker.querySelectorAll('.back-option').forEach(function (opt) {
          opt.addEventListener('click', function () {
            setCardField('cardBackId', opt.dataset.back);
          });
        });
      }
    
      // Duplicate + move
      const dupBtn = document.getElementById('btn-duplicate-card');
      if (dupBtn) dupBtn.addEventListener('click', duplicateCurrentCard);
    
      const upBtn = document.getElementById('btn-move-up');
      if (upBtn) upBtn.addEventListener('click', function () { moveCurrentCard(-1); });
    
      const downBtn = document.getElementById('btn-move-down');
      if (downBtn) downBtn.addEventListener('click', function () { moveCurrentCard(1); });
    
      const typeSel = document.getElementById('f-typ');
      if (typeSel) {
        typeSel.addEventListener('change', function () {
          const newTyp = typeSel.value;
          KBL.storage.commit('change type');
          const c = KBL.storage.getCard(KBL.state.currentCardId);
          const wasRule = c.typ === 'Location' || c.typ === 'Event';
          const nowRule = newTyp === 'Location' || newTyp === 'Event';
          c.typ = newTyp;
          if (nowRule && !wasRule) {
            c.st = [];
          } else if (!nowRule && wasRule) {
            c.st = [0, 0, 0];
          }
          if (newTyp === 'Location') {
            if (!c.heatLimit) c.heatLimit = 5;
            c.cst = 0;
          } else if ('heatLimit' in c) {
            delete c.heatLimit;
          }
          if (newTyp === 'Event' && c.heat !== 0) {
            c.heat = 0;
          }
          KBL.storage.setCard(c.id, c);
          render();
        });
      }
    }

    if (tab === 'stats') {
      wireNum('f-cst', 'cst', 0, 10);
      wireNum('f-heat', 'heat', 0, 5);
      wireNum('f-heatLimit', 'heatLimit', 5, 7);
      wireNum('f-deckLimit', 'deckLimit', 1, 6);

      for (let i = 0; i < 3; i++) {
        wireStatField(i);
      }
    }

    if (tab === 'text') {
      wireSelect('f-spk', 'spk');
      wireText('f-txt', 'txt');
      wireText('f-flv', 'flv');
    }

    if (tab === 'fx') {
      wireSelect('f-fx', 'fx');
      wireSelect('f-frameStyle', 'frameStyle');
      wireSelect('f-texture', 'texture');
    }

    if (tab === 'export') {
      const wireExport = function (id, fn) {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', fn);
      };
      wireExport('btn-export-png2', function () {
        const c = KBL.storage.getCard(KBL.state.currentCardId);
        if (c) KBL.exporter.exportPNG(c, 2);
      });
      wireExport('btn-export-png3', function () {
        const c = KBL.storage.getCard(KBL.state.currentCardId);
        if (c) KBL.exporter.exportPNG(c, 3);
      });
      wireExport('btn-export-zip', function () {
        KBL.exporter.exportZIP();
      });
      wireExport('btn-print-sheet', function () {
        const opts = getPrintOptions();
        KBL.exporter.printSheet({
          paper: opts.paper,
          cols: opts.cols,
          rows: opts.rows,
          guides: opts.guides
        });
      });

      const importBtn = document.getElementById('btn-import-zip');
      const importInput = document.getElementById('f-importZip');
      if (importBtn && importInput) {
        importBtn.addEventListener('click', function () {
          importInput.click();
        });
        importInput.addEventListener('change', async function (e) {
          const file = e.target.files && e.target.files[0];
          if (!file) return;
          try {
            await KBL.exporter.importZIP(file);
          } finally {
            importInput.value = '';
          }
        });
      }

      const paperSel = document.getElementById('f-printPaper');
      if (paperSel) {
        paperSel.addEventListener('change', function () {
          getPrintOptions().paper = paperSel.value;
        });
      }
      const gridSel = document.getElementById('f-printGrid');
      if (gridSel) {
        gridSel.addEventListener('change', function () {
          const parts = gridSel.value.split('x');
          const opts = getPrintOptions();
          opts.cols = parseInt(parts[0], 10) || 3;
          opts.rows = parseInt(parts[1], 10) || 3;
        });
      }
      const guidesCb = document.getElementById('f-printGuides');
      if (guidesCb) {
        guidesCb.addEventListener('change', function () {
          getPrintOptions().guides = guidesCb.checked;
        });
      }
    }
  }

  function wireText(id, field, transform) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', function () {
      const value = transform ? transform(el.value) : el.value;
      setCardField(field, value);
    });
  }

  function wireSelect(id, field) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', function () {
      setCardField(field, el.value);
    });
  }

  function wireNum(id, field, min, max) {
    const el = document.getElementById(id);
    if (!el) return;
    el.addEventListener('change', function () {
      let v = parseInt(el.value, 10);
      if (isNaN(v)) v = min;
      if (v < min) v = min;
      if (v > max) v = max;
      setCardField(field, v);
    });
  }

  function wireStatField(index) {
    const el = document.getElementById('f-st-' + index);
    if (!el) return;
    el.addEventListener('change', function () {
      let v = parseInt(el.value, 10);
      if (isNaN(v)) v = 0;
      if (v < 0) v = 0;
      if (v > 99) v = 99;
      KBL.storage.commit('stat ' + index);
      const card = KBL.storage.getCard(KBL.state.currentCardId);
      if (!Array.isArray(card.st)) card.st = [0, 0, 0];
      card.st[index] = v;
      KBL.storage.setCard(card.id, card);
      render();
    });
  }

  function handleVariantUse(variantId) {
    const card = KBL.storage.getCard(KBL.state.currentCardId);
    if (!card || !card.variants) return;
    if (card._artId === variantId) return;
  
    KBL.storage.commit('switch variant');
    const c = KBL.storage.getCard(KBL.state.currentCardId);
    c._artId = variantId;
    KBL.storage.setCard(c.id, c);
    render();
  }

  function handleVariantRename(variantId) {
    const card = KBL.storage.getCard(KBL.state.currentCardId);
    if (!card || !card.variants) return;
    const v = card.variants.find(function (x) { return x.id === variantId; });
    if (!v) return;
  
    const newName = window.prompt('Rename variant', v.name);
    if (!newName) return;
    const trimmed = newName.trim();
    if (!trimmed || trimmed === v.name) return;
  
    KBL.storage.commit('rename variant');
    const c = KBL.storage.getCard(KBL.state.currentCardId);
    const v2 = c.variants.find(function (x) { return x.id === variantId; });
    if (v2) v2.name = trimmed.substring(0, 30);
    KBL.storage.setCard(c.id, c);
    render();
  }

  function handleVariantDelete(variantId) {
    const card = KBL.storage.getCard(KBL.state.currentCardId);
    if (!card || !card.variants) return;
    const v = card.variants.find(function (x) { return x.id === variantId; });
    if (!v) return;
  
    if (!window.confirm('Delete variant "' + v.name + '"? This removes its artwork.')) return;
  
    KBL.storage.commit('delete variant');
    const c = KBL.storage.getCard(KBL.state.currentCardId);
    c.variants = c.variants.filter(function (x) { return x.id !== variantId; });
  
    if (c._artId === variantId) {
      c._artId = c.variants.length > 0 ? c.variants[0].id : null;
    }
    if (c.variants.length > 0 && !c.variants.some(function (x) { return x.isPrimary; })) {
      c.variants[0].isPrimary = true;
    }
    KBL.storage.setCard(c.id, c);
    KBL.storage.deleteArt(c.id, variantId);
  
    // Revoke cached thumb URL
    const key = c.id + '|' + variantId;
    if (variantThumbCache.has(key)) {
      URL.revokeObjectURL(variantThumbCache.get(key));
      variantThumbCache.delete(key);
    }
  
    KBL.app.toast('Variant deleted');
    render();
  }

  async function duplicateCurrentCard() {
    const sourceCard = KBL.storage.getCard(KBL.state.currentCardId);
    if (!sourceCard) return;
  
    if (KBL.state.cards.size >= 999) {
      KBL.app.toast('Maximum set size is 999 cards');
      return;
    }
  
    try {
      KBL.app.toast('Duplicating card…', 1500);
  
      // New id (nextCardId increments the highest cNNN by 1)
      const newId = KBL.storage.nextCardId();
  
      // Deep clone — carries all fields including variants[] and _artId
      const clone = JSON.parse(JSON.stringify(sourceCard));
      clone.id = newId;
      clone.num = 'KBL-000/000'; // renumberAll will overwrite
      clone.nam = (sourceCard.nam + ' (Copy)').substring(0, 40);
      clone.artStatus = 'draft'; // user duplicated → needs review
  
      // Add to state, renumber
      KBL.state.cards.set(newId, clone);
      KBL.state.order.push(newId);
      KBL.storage.renumberAll();
  
      // Copy each variant's art blob to the new card's IDB entries
      if (Array.isArray(sourceCard.variants) && sourceCard.variants.length > 0) {
        for (const v of sourceCard.variants) {
          try {
            const blob = await KBL.storage.loadArt(sourceCard.id, v.id);
            if (blob) {
              await KBL.storage.saveArt(newId, v.id, blob);
            }
          } catch (e) {
            console.warn('[KBL.editor] art copy failed for variant', v.id, e);
          }
        }
      }
  
      // Persist and switch
      KBL.storage.saveAll();
      KBL.storage.clearHistory();
      KBL.storage.switchCard(newId);
      KBL.app.setTab('info');
      KBL.app.refresh();
  
      const newCard = KBL.storage.getCard(newId);
      KBL.app.toast('Duplicated as ' + newCard.num, 3000);
  
    } catch (err) {
      console.error('[KBL.editor] duplicate failed:', err);
      KBL.app.toast('Duplicate failed: ' + err.message, 4000);
    }
}

  function moveCurrentCard(direction) {
    const card = KBL.storage.getCard(KBL.state.currentCardId);
    if (!card) return;
    const moved = KBL.storage.moveCard(card.id, direction);
    if (!moved) return;
    KBL.storage.clearHistory();
    KBL.app.refresh();
    const newCard = KBL.storage.getCard(card.id);
    KBL.app.toast('Moved to ' + newCard.num);
  }

  async function openCompareModal() {
    const card = KBL.storage.getCard(KBL.state.currentCardId);
    if (!card) return;
    if (!card.variants || card.variants.length < 2) {
      KBL.app.toast('Add 2+ variants to compare');
      return;
    }
    if (!KBL.exporter || typeof KBL.exporter.renderCardToCanvas !== 'function') {
      KBL.app.toast('Compare unavailable');
      return;
    }
  
    // Remove any existing compare modal
    const existing = document.getElementById('compare-modal');
    if (existing) existing.remove();
  
    const modal = document.createElement('div');
    modal.id = 'compare-modal';
    modal.className = 'modal compare-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'compare-title');
  
    modal.innerHTML =
      '<div class="modal-header">' +
        '<h2 class="modal-title" id="compare-title">Compare Variants</h2>' +
        '<button class="modal-close" type="button" aria-label="Close">×</button>' +
      '</div>' +
      '<div class="compare-body">' +
        '<div class="compare-scroll" id="compare-scroll"></div>' +
      '</div>';
  
    document.body.appendChild(modal);
  
    const removeModal = function () {
      modal.remove();
      document.removeEventListener('keydown', onKeyDown);
    };
  
    const onKeyDown = function (e) {
      if (e.key === 'Escape') removeModal();
    };
    document.addEventListener('keydown', onKeyDown);
  
    modal.querySelector('.modal-close').addEventListener('click', removeModal);
    modal.addEventListener('click', function (e) {
      if (e.target === modal) removeModal();
    });
  
    const scroll = modal.querySelector('#compare-scroll');
  
    // Build slots for each variant
    const slots = [];
    card.variants.forEach(function (variant) {
      const slot = document.createElement('div');
      slot.className = 'compare-slot';
      if (variant.id === card._artId) slot.classList.add('is-active');
  
      slot.innerHTML =
        '<div class="compare-card-wrap" data-variant-id="' + esc(variant.id) + '">' +
          '<div class="compare-card-loading">Loading…</div>' +
        '</div>' +
        '<div class="compare-label">' +
          '<span class="compare-name">' + esc(variant.name) + '</span>' +
          (variant.id === card._artId ? '<span class="compare-badge">Active</span>' : '') +
        '</div>';
  
      scroll.appendChild(slot);
      slots.push({ slot: slot, variant: variant });
    });
  
    // Scroll to active variant after layout
    requestAnimationFrame(function () {
      const activeSlot = slots.find(function (s) { return s.variant.id === card._artId; });
      if (activeSlot && activeSlot.slot.scrollIntoView) {
        activeSlot.slot.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
      }
    });
  
    // Render each variant card in parallel
    await Promise.all(slots.map(async function (entry) {
      const variant = entry.variant;
      const slot = entry.slot;
  
      const clone = JSON.parse(JSON.stringify(card));
      clone._artId = variant.id;
  
      try {
        const canvas = await KBL.exporter.renderCardToCanvas(clone, 1);
        const wrap = slot.querySelector('.compare-card-wrap');
        wrap.innerHTML = '';
        wrap.appendChild(canvas);
  
        wrap.addEventListener('click', function () {
          try {
            const currentCard = KBL.storage.getCard(KBL.state.currentCardId);
            if (currentCard && currentCard._artId !== variant.id) {
              handleVariantUse(variant.id);
            }
          } finally {
            removeModal();
          }
        });
      } catch (err) {
        console.error('[KBL.editor] compare render failed:', err);
        const wrap = slot.querySelector('.compare-card-wrap');
        wrap.innerHTML = '<div class="compare-card-loading">Render failed</div>';
      }
    }));
  }

  /* ---------------------- Tilt engine ---------------------- */

  let tiltInitialized = false;

  function initTilt() {
    if (tiltInitialized) return;
    const canvas = document.getElementById('card-canvas');
    if (!canvas) return;
    tiltInitialized = true;

    function applyTilt(rx, ry, tiltDeg, px, py) {
      const face = canvas.querySelector('.card-face');
      if (!face) return;
      face.style.setProperty('--rx', rx.toFixed(2) + 'deg');
      face.style.setProperty('--ry', ry.toFixed(2) + 'deg');
      face.style.setProperty('--tilt-deg', tiltDeg.toFixed(1) + 'deg');
      if (px != null) face.style.setProperty('--px', px.toFixed(3));
      if (py != null) face.style.setProperty('--py', py.toFixed(3));
    }

    canvas.addEventListener('pointermove', function (e) {
      const shell = canvas.querySelector('.card-shell');
      if (!shell) return;
      const rect = shell.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right ||
          e.clientY < rect.top || e.clientY > rect.bottom) return;

      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const maxAngle = 15;
      const rx = (0.5 - py) * maxAngle * 2;
      const ry = (px - 0.5) * maxAngle * 2;
      const tiltDeg = px * 360;
      applyTilt(rx, ry, tiltDeg, px, py);
    });

    canvas.addEventListener('pointerleave', function () {
      applyTilt(0, 0, 0, 0.5, 0.5);
    });

    if (window.DeviceOrientationEvent) {
      const setupGyro = function () {
        window.addEventListener('deviceorientation', function (e) {
          if (e.beta == null || e.gamma == null) return;
          const rx = Math.max(-15, Math.min(15, e.beta * 0.3));
          const ry = Math.max(-15, Math.min(15, e.gamma * 0.3));
          applyTilt(rx, ry, ry * 24, 0.5 + ry / 30, 0.5 - rx / 30);
        });
      };
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        const requestOnce = function () {
          DeviceOrientationEvent.requestPermission().then(function (state) {
            if (state === 'granted') setupGyro();
          }).catch(function () {});
          canvas.removeEventListener('click', requestOnce);
        };
        canvas.addEventListener('click', requestOnce, { once: true });
      } else {
        setupGyro();
      }
    }
  }

  /* ---------------------- Public API ---------------------- */

  KBL.editor = {
    render: render,
    renderTab: renderTab,
    initTilt: initTilt
  };

  if (document.readyState === 'complete') {
    initTilt();
  } else {
    document.addEventListener('DOMContentLoaded', initTilt);
  }

})(window.KBL = window.KBL || {});