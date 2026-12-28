/* Mobile-first workspace shell — ES module (B3 Phase 4). The existing card model,
   renderer, storage, and exporters remain authoritative. */
import { S, TY, R, renderPng as appRenderPng, exportPng as appExportPng } from "./app.js";
import { cardLabel as appCardLabel } from "./app.js";

var mq = window.matchMedia("(max-width: 720px)");
var body = document.body;
var layout = document.querySelector(".layout");
var dock = document.getElementById("dock");
var panel = document.getElementById("panel");
var editor = document.getElementById("editor-sheet");
var topbar = document.getElementById("studio-mobile-topbar");
var nav = document.getElementById("studio-mobile-actions");
var view = "cards";
var section = "artwork";
var detailTab = "info";
var syncingLegacyTab = false;
var cardQuery = "";
var cardFilter = "all";
var cardView = "large";
try { if (localStorage.getItem("kbl_card_view") === "compact") cardView = "compact"; } catch (e) {}
var reviewFilter = "all";
var reviewRarity = "all";
var reviewType = "all";
var lastBulk = null;
var bulkUndoTimer = null;
var compareIds = {};
var focusPreview = false;
var viewScroll = {};
var dockAnchor = document.createComment("original card dock position");
var panelAnchor = document.createComment("original editor panel position");

if (layout && dock && panel && nav) {
layout.insertBefore(dockAnchor, dock);
layout.insertBefore(panelAnchor, panel);

var app = document.createElement("div");
app.id = "studio-workspace";
app.setAttribute("role", "region");
app.setAttribute("aria-label", "Kablamity Card Studio workspace");
app.innerHTML = [
  '<section class="studio-workspace-view" id="studio-view-cards" aria-labelledby="studio-cards-heading">',
  '  <div class="studio-view-heading"><div><p class="studio-eyebrow">The Leonida Collection</p><h1 id="studio-cards-heading">Your cards</h1><p class="studio-view-subtitle" id="studio-cards-count"></p></div><div class="studio-design-head-actions"><button type="button" class="studio-secondary" data-ws-action="toggle-view" aria-pressed="false">Compact</button><button type="button" class="studio-primary" data-ws-action="add-card">+ New card</button></div></div>',
  '  <label class="studio-search"><span aria-hidden="true">⌕</span><input id="studio-card-search" type="search" placeholder="Search name, # or tag" autocomplete="off" aria-label="Search cards"><button type="button" class="studio-search-clear" data-ws-action="clear-search" aria-label="Clear search"><span aria-hidden="true">×</span></button></label>',
  '  <div class="studio-filter-chips" role="group" aria-label="Filter cards"><button type="button" data-card-filter="all">All</button><button type="button" data-card-filter="needs-art">Pending art</button><button type="button" data-card-filter="draft">Draft</button><button type="button" data-card-filter="approved">Approved</button></div>',
  '  <div class="studio-card-grid" id="studio-card-grid" aria-live="polite"></div>',
  '  <button type="button" class="studio-secondary studio-advanced-link" data-ws-action="advanced-gallery">Advanced set tools</button>',
  '</section>',
  '<section class="studio-workspace-view" id="studio-view-design" aria-labelledby="studio-design-heading" hidden>',
  '  <div class="studio-design-head"><div><p class="studio-eyebrow">Selected card</p><h1 id="studio-design-heading">Design card</h1><p id="studio-design-meta"></p></div><div class="studio-design-head-actions"><button type="button" class="studio-icon-button" data-ws-action="undo" aria-label="Undo">↶</button><button type="button" class="studio-icon-button" data-ws-action="redo" aria-label="Redo">↷</button></div></div>',
  '  <div id="studio-design-stage"></div>',
  '  <div class="studio-focus-row"><button type="button" class="studio-secondary" data-ws-action="focus-preview" aria-pressed="false">Focus preview</button><button type="button" class="studio-secondary" data-ws-action="flip" aria-label="Flip card" aria-pressed="false">Flip</button><button type="button" class="studio-secondary" data-ws-action="crop">Adjust crop</button></div>',
  '  <div id="studio-design-controls"></div>',
  '</section>',
  '<section class="studio-workspace-view" id="studio-view-review" aria-labelledby="studio-review-heading" hidden>',
  '  <div class="studio-view-heading"><div><p class="studio-eyebrow">Set decisions</p><h1 id="studio-review-heading">Review</h1><p class="studio-view-subtitle">Artwork progress and keep/cut decisions</p></div></div>',
  '  <div class="studio-review-metrics" id="studio-review-metrics"></div>',
  '  <div class="studio-filter-chips" role="group" aria-label="Filter review cards"><button type="button" data-review-filter="all">All</button><button type="button" data-review-filter="pending">Pending art</button><button type="button" data-review-filter="draft">Draft</button><button type="button" data-review-filter="approved">Approved</button><button type="button" data-review-filter="maybe">Maybe</button></div>',
  '  <div class="studio-review-more-filters"><label><span class="studio-sr-only">Filter by rarity</span><select data-review-rarity-select><option value="all">Any rarity</option>' + Object.keys(R).map(function(k) { return '<option value="' + k + '">' + (R[k].n || k) + '</option>'; }).join('') + '</select></label><label><span class="studio-sr-only">Filter by type</span><select data-review-type-select><option value="all">Any type</option>' + Object.keys(TY).map(function(k) { return '<option value="' + k + '">' + (TY[k].l || k) + '</option>'; }).join('') + '</select></label></div>',
  '  <div class="studio-review-bulk" id="studio-review-bulk" hidden></div>',
  '  <div class="studio-review-compare-bar"><span id="studio-compare-count">Select two cards to compare</span><button type="button" class="studio-secondary" data-ws-action="compare" disabled>Compare selected</button></div>',
  '  <div class="studio-review-list" id="studio-review-list"></div>',
  '</section>',
  '<section class="studio-workspace-view" id="studio-view-export" aria-labelledby="studio-export-heading" hidden>',
  '  <div class="studio-view-heading"><div><p class="studio-eyebrow">Outputs and safety</p><h1 id="studio-export-heading">Export</h1><p class="studio-view-subtitle">Create card images or back up this project.</p></div></div>',
  '  <div class="studio-export-actions">',
  '    <button type="button" class="studio-export-action" data-ws-action="png"><span class="studio-export-icon">▧</span><strong>Current card PNG</strong><small>Export the design you are editing</small></button>',
  '    <h2 class="kbl-export-group">Backup &amp; archive</h2>',
  '    <button type="button" class="studio-export-action" data-ws-action="zip"><span class="studio-export-icon">▤</span><strong>Complete set ZIP</strong><small>Rendered cards and card data</small></button>',
  '    <button type="button" class="studio-export-action" data-ws-action="backup"><span class="studio-export-icon">⬇</span><strong>Project backup</strong><small>Portable .kblset.json file</small></button>',
  '    <button type="button" class="studio-export-action" data-ws-action="open-project"><span class="studio-export-icon">⬆</span><strong>Open project</strong><small>Import a project backup</small></button>',
  '    <h2 class="kbl-export-group">Print</h2>',
  '    <button type="button" class="studio-export-action" data-ws-action="print"><span class="studio-export-icon">▦</span><strong>Print sheet</strong><small>Preview A4 or US Letter</small></button>',
  '  </div>',
  '  <p class="studio-local-note"><strong>Saved on this device.</strong> Project data is stored in this browser. Download a project backup to move it or keep a separate copy.</p>',
  '  <details><summary class="kbl-summary">Storage details</summary>',
  '  <p class="studio-storage-health" id="studio-storage-health" role="status">Checking storage space…</p>',
  '  </details>',
  '  <p class="studio-backup-status" role="status"></p>',
  '  <p class="studio-export-status" data-studio-status data-state="saved" aria-live="polite">Saved locally</p>',
  '</section>',
  '<nav id="studio-mobile-actions" aria-label="Main navigation"><button type="button" data-workspace-view="cards" aria-current="page"><span aria-hidden="true">▦</span>Cards</button><button type="button" data-workspace-view="design"><span aria-hidden="true">✎</span>Design</button><button type="button" data-workspace-view="review"><span aria-hidden="true">✓</span>Review</button><button type="button" data-workspace-view="export"><span aria-hidden="true">⇧</span>Export</button></nav>'
].join("");
body.insertBefore(app, layout);
nav.remove();
var nav = app.querySelector("#studio-mobile-actions");
var stageSlot = app.querySelector("#studio-design-stage");
var controlsSlot = app.querySelector("#studio-design-controls");
var editorSections;
var sheetHead;
var sheetBody;
var sheetSnap = "half";
var sheetRestore = null;

function activeCard() {
  return S.cards ? S.cards[S.sel] : null;
}

function esc(value) {
  return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
  });
}

function label(card) {
  if (!card) return "No card selected";
  var number = appCardLabel(card.no, true);
  return number + " · " + (card.name || "Untitled card");
}

function navigate(next, push) {
  if (["cards", "design", "review", "export"].indexOf(next) < 0) next = "cards";
  var previousScreen = app.querySelector("#studio-view-" + view);
  if (previousScreen) viewScroll[view] = previousScreen.scrollTop;
  view = next;
  if (next !== "design") focusPreview = false;
  var id = activeCard() && activeCard()._studioId;
  var route = next === "design" && id ? "#/design/" + encodeURIComponent(id) : "#/" + next;
  if (push && location.hash !== route) history.pushState({ view: next }, "", route);
  render();
  if (next === "design") syncDesignSection(section, false);
  var activeScreen = app.querySelector("#studio-view-" + next);
  if (activeScreen) activeScreen.scrollTop = viewScroll[next] || 0;
  window.scrollTo(0, 0);
}

function renderCards() {
  var host = app.querySelector("#studio-card-grid");
  if (!S.cards || !host) return;
  host.dataset.view = cardView;
  var toggle = app.querySelector('[data-ws-action="toggle-view"]');
  if (toggle) toggle.setAttribute("aria-pressed", String(cardView === "compact"));
  var query = cardQuery.toLowerCase().trim();
  var filtered = S.cards.map(function (card, index) { return { card: card, index: index }; }).filter(function (item) {
    var card = item.card;
    var haystack = (String(card.name || "") + " " + String(card.no || "") + " " + String(card.tags || "") + " " + String(card.sub || "")).toLowerCase();
    var matches = !query || haystack.indexOf(query) >= 0;
    if (!matches) return false;
    if (cardFilter === "needs-art") return !card.img;
    if (cardFilter === "draft") return (card.artStatus || "pending") === "draft";
    if (cardFilter === "approved") return card.artStatus === "approved";
    return true;
  });
  app.querySelector("#studio-cards-count").textContent = filtered.length + " of " + S.cards.length + " cards";
  host.innerHTML = filtered.map(function (item) {
    var c = item.card;
    var art = c.img ? '<img class="studio-card-art" src="' + esc(c.img) + '" alt="" loading="lazy">' : '<span class="studio-card-placeholder" aria-hidden="true">＋<small>Artwork needed</small></span>';
    var artStatus = c.artStatus || "pending";
    var decision = c.decision || "maybe";
    return '<button type="button" class="studio-library-card" data-rar="' + esc(String((R[c.rar] && R[c.rar].n) || c.rar || "common").toLowerCase()) + '" data-card-index="' + item.index + '"><span class="studio-library-art">' + art + '<span class="studio-rarity-tag">' + esc((R[c.rar] && R[c.rar].n) || c.rar || "Common") + '</span></span><span class="studio-library-title"><strong>' + esc(c.name || "Untitled card") + '</strong><small>' + esc(c.no || "") + ' · ' + esc((TY[c.type] && TY[c.type].l) || c.type || "Card") + '</small><span class="studio-card-badges"><i data-state="' + esc(artStatus) + '">' + esc(artStatus) + '</i><i data-decision="' + esc(decision) + '">' + esc(decision) + '</i></span></span></button>';
  }).join("") || '<p class="studio-empty-state">No cards match. Try a different search or filter.</p>';
  app.querySelectorAll("[data-card-filter]").forEach(function (button) {
    button.setAttribute("aria-pressed", String(button.dataset.cardFilter === cardFilter));
  });
}

function reviewFiltersMatch(card) {
  if (reviewFilter !== "all") {
    if (["pending", "draft", "approved"].indexOf(reviewFilter) >= 0) {
      if ((card.artStatus || "pending") !== reviewFilter) return false;
    } else if ((card.decision || "maybe") !== reviewFilter) return false;
  }
  if (reviewRarity !== "all" && card.rar !== reviewRarity) return false;
  if (reviewType !== "all" && card.type !== reviewType) return false;
  return true;
}
function renderReview() {
  var cards = S.cards || [];
  var counts = { pending: 0, draft: 0, approved: 0, keep: 0, maybe: 0, cut: 0 };
  cards.forEach(function (c) {
    counts[c.artStatus || "pending"] = (counts[c.artStatus || "pending"] || 0) + 1;
    counts[c.decision || "maybe"] = (counts[c.decision || "maybe"] || 0) + 1;
  });
  app.querySelector("#studio-review-metrics").innerHTML = [
    ["pending", "Pending art"], ["draft", "Drafts"], ["approved", "Approved"], ["keep", "Keep"]
  ].map(function (entry) { return '<div class="studio-metric"><strong>' + (counts[entry[0]] || 0) + '</strong><span>' + entry[1] + '</span></div>'; }).join("");
  var visible = cards.map(function (card, index) { return { card: card, index: index }; }).filter(function (item) {
    return reviewFiltersMatch(item.card);
  });
  var bulk = app.querySelector("#studio-review-bulk");
  if (bulk) {
    bulk.hidden = visible.length === 0;
    var undoHtml = "";
    if (lastBulk && Date.now() < lastBulk.expires) {
      var label = lastBulk.field === "art" ? "art status" : "decision";
      undoHtml = '<div class="studio-review-bulk-undo"><span>Last: set ' + lastBulk.changes.length + ' to ' + esc(String(lastBulk.value)) + ' (' + label + ')</span><button type="button" data-ws-action="undo-bulk">Undo</button></div>';
    }
    bulk.innerHTML = undoHtml +
      '<div class="studio-review-bulk-heading">Bulk set ' + visible.length + ' visible card' + (visible.length === 1 ? '' : 's') + '</div>' +
      '<div class="studio-review-bulk-row"><span>Art</span><button type="button" data-review-bulk="art:pending" aria-label="Mark all visible as Pending">Pending</button><button type="button" data-review-bulk="art:draft" aria-label="Mark all visible as Draft">Draft</button><button type="button" data-review-bulk="art:approved" aria-label="Mark all visible as Approved">Approved</button></div>' +
      '<div class="studio-review-bulk-row"><span>Decision</span><button type="button" data-review-bulk="decision:keep" aria-label="Mark all visible as Keep">Keep</button><button type="button" data-review-bulk="decision:maybe" aria-label="Mark all visible as Maybe">Maybe</button><button type="button" data-review-bulk="decision:cut" aria-label="Mark all visible as Cut">Cut</button></div>';
  }
  app.querySelector("#studio-review-list").innerHTML = visible.map(function (item) {
      var c = item.card;
      var id = esc(c._studioId || item.index);
      var thumbnail = c.img ? '<img loading="lazy" src="' + esc(c.img) + '" alt="Artwork for ' + esc(c.name || "Untitled card") + '">' : '<span class="studio-review-thumb-placeholder">No art</span>';
      return '<article class="studio-review-card" data-review-card="' + item.index + '"><label class="studio-review-select"><input type="checkbox" data-compare-id="' + id + '"' + (compareIds[id] ? " checked" : "") + '><span class="studio-sr-only">Select ' + esc(c.name || "Untitled card") + ' for comparison</span></label><div class="studio-review-thumb">' + thumbnail + '</div><button type="button" class="studio-review-open" data-review-open="' + item.index + '"><strong>' + esc(c.no || "") + ' · ' + esc(c.name || "Untitled card") + '</strong><small>Artwork: ' + esc(c.artStatus || "pending") + ' · Decision: ' + esc(c.decision || "maybe") + '</small></button><div class="studio-review-controls">' + [["art", "Art", c.artStatus || "pending", ["pending", "draft", "approved"]], ["decision", "Decision", c.decision || "maybe", ["keep", "maybe", "cut"]]].map(function (g) { return '<div class="kbl-seg" role="group" aria-label="' + g[1] + '" data-review-' + g[0] + '="' + item.index + '">' + g[3].map(function (v) { return '<button type="button" data-value="' + v + '" aria-pressed="' + (g[2] === v) + '">' + v.charAt(0).toUpperCase() + v.slice(1) + '</button>'; }).join("") + '</div>'; }).join("") + '</div></article>';
    }).join("") || '<div class="studio-empty-state"><p>No cards match these filters.</p><button type="button" class="studio-secondary" data-ws-action="clear-review-filters">Clear filters</button></div>';
    app.querySelectorAll("[data-review-filter]").forEach(function (button) {
      button.setAttribute("aria-pressed", String(button.dataset.reviewFilter === reviewFilter));
    });
    var rarSel = app.querySelector("[data-review-rarity-select]");
    if (rarSel) rarSel.value = reviewRarity;
    var typeSel = app.querySelector("[data-review-type-select]");
    if (typeSel) typeSel.value = reviewType;
    var selected = Object.keys(compareIds).filter(function (key) { return compareIds[key]; });
    app.querySelector("#studio-compare-count").textContent = selected.length ? selected.length + " of 2 selected" : "Select two cards to compare";
    var compareButton = app.querySelector('[data-ws-action="compare"]');
    compareButton.disabled = selected.length !== 2;
  }

function renderDesign() {
  var c = activeCard();
  if (!c) return;
  app.querySelector("#studio-design-heading").textContent = c.name || "Untitled card";
  app.querySelector("#studio-design-meta").textContent = label(c) + " · " + ((c.artStatus || "pending") === "approved" ? "Approved" : (c.artStatus || "pending").replace(/^./, function (x) { return x.toUpperCase(); }));
  var focusButton = app.querySelector('[data-ws-action="focus-preview"]');
  focusButton.setAttribute("aria-pressed", String(focusPreview));
  focusButton.textContent = focusPreview ? "Done previewing" : "Focus preview";
  var flipBtn = app.querySelector('[data-ws-action="flip"]');
  if (flipBtn) {
    var view = window.kblGetCardView ? window.kblGetCardView() : "front";
    flipBtn.setAttribute("aria-pressed", String(view === "back"));
  }
}

function render() {
  body.dataset.workspaceView = view;
  app.querySelectorAll(".studio-workspace-view").forEach(function (screen) {
    screen.hidden = screen.id !== "studio-view-" + view;
  });
  nav.querySelectorAll("[data-workspace-view]").forEach(function (button) {
    if (button.dataset.workspaceView === view) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  if (view === "cards") renderCards();
  if (view === "review") renderReview();
  if (view === "design") renderDesign();
  if (view === "export") updateStorageHealth();
  var id = activeCard() && activeCard()._studioId;
  if (view === "design" && id && !body.classList.contains("studio-exporting")) {
    history.replaceState(history.state, "", "#/design/" + encodeURIComponent(id));
  }
  var topLabel = document.getElementById("studio-mobile-card-label");
  if (topLabel) topLabel.textContent = label(activeCard());
}

function currentLegacyTab() {
  return editor && editor.querySelector('.tabs [data-tab="' + detailTab + '"]');
}

function syncDesignSection(next, scrollToControl) {
  section = next || section;
  if (!editor) return;
  editor.dataset.section = section;
  var legacy = { artwork: "art", style: "look", effects: "look", details: "info", identity: "info", stats: "info", ability: "text", more: "more" }[section] || "art";
  var oldTabs = editor.querySelector(".tabs");
  if (oldTabs) {
    oldTabs.hidden = false;
    oldTabs.querySelectorAll("[data-tab]").forEach(function (button) { button.hidden = false; });
  }
  var tab = editor.querySelector('.tabs [data-tab="' + legacy + '"]');
  if (tab) {
    syncingLegacyTab = true;
    tab.click();
    syncingLegacyTab = false;
  }
  var sectionButtons = app.querySelectorAll("[data-design-section]");
  sectionButtons.forEach(function (button) {
    button.setAttribute("aria-pressed", String(button.dataset.designSection === section));
  });
  if (oldTabs) {
    oldTabs.hidden = true;
    oldTabs.style.display = "none";
    oldTabs.setAttribute("aria-label", "Details section");
    oldTabs.querySelectorAll("[data-tab]").forEach(function (button) {
      button.hidden = ["info", "stats", "text", "more"].indexOf(button.dataset.tab) < 0;
    });
  }
  var activeSectionButton = app.querySelector('[data-design-section="' + section + '"]');
  if (activeSectionButton && activeSectionButton.scrollIntoView) activeSectionButton.scrollIntoView({ inline: "center", block: "nearest" });
  if (scrollToControl && sheetBody) {
    var target = section === "effects" ? editor.querySelector("#chips") : section === "style" ? editor.querySelector("#studio-rarity") : null;
    window.setTimeout(function () {
      var top = target ? sheetBody.scrollTop + target.getBoundingClientRect().top - sheetBody.getBoundingClientRect().top - 8 : 0;
      sheetBody.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }, 30);
  }
}

/* ---------- Editor sheet: three snap heights, drag to resize ---------- */
function viewportHeight() {
  var vv = window.visualViewport;
  return Math.round(vv ? vv.height : window.innerHeight);
}

function sheetHeights() {
  var vh = viewportHeight();
  var navH = nav ? nav.offsetHeight || 56 : 56;
  var topH = topbar ? topbar.offsetHeight || 52 : 52;
  var peek = navH + 68;
  var half = navH + Math.round((vh - topH - navH) * 0.46);
  var full = Math.max(half + 60, vh - topH - 150);
  if (isTextEntry(document.activeElement))
    full = Math.max(200, vh - topH - Math.min(200, Math.round(vh * 0.4)));
  return { peek: peek, half: Math.max(half, peek + 80), full: full };
}

function applySheetHeight(px) {
  body.style.setProperty("--sheet-h", Math.round(px) + "px");
}

function setSheetSnap(next) {
  if (!sheetHead) return;
  sheetSnap = next;
  body.dataset.sheet = next;
  applySheetHeight(sheetHeights()[next]);
}

function isTextEntry(node) {
  if (!node || !node.matches) return false;
  if (node.matches("textarea")) return true;
  return node.matches("input") && !node.matches("[type=checkbox],[type=radio],[type=range],[type=color],[type=file],[type=button],[type=submit]");
}

function installSheet() {
  if (!sheetHead || sheetHead.dataset.ready === "true") return;
  sheetHead.dataset.ready = "true";
  setSheetSnap(sheetSnap);

  var drag = null;
  sheetHead.addEventListener("pointerdown", function (event) {
    if (event.button > 0) return;
    drag = { y: event.clientY, h: sheetHeights()[sheetSnap], t: Date.now(), moved: false, id: event.pointerId, lastY: event.clientY, lastT: Date.now(), v: 0 };
  });
  sheetHead.addEventListener("pointermove", function (event) {
    if (!drag || event.pointerId !== drag.id) return;
    var dy = drag.y - event.clientY;
    if (!drag.moved && Math.abs(dy) < 7) return;
    if (!drag.moved) {
      drag.moved = true;
      try { sheetHead.setPointerCapture(event.pointerId); } catch (err) {}
      body.classList.add("studio-sheet-dragging");
    }
    var heights = sheetHeights();
    applySheetHeight(Math.max(heights.peek, Math.min(heights.full, drag.h + dy)));
    var now = Date.now();
    drag.v = (drag.lastY - event.clientY) / Math.max(1, now - drag.lastT);
    drag.lastY = event.clientY;
    drag.lastT = now;
    event.preventDefault();
  });
  function endDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    var wasDrag = drag.moved;
    var velocity = drag.v;
    drag = null;
    body.classList.remove("studio-sheet-dragging");
    if (!wasDrag) return;
    var heights = sheetHeights();
    var current = parseFloat(body.style.getPropertyValue("--sheet-h")) || heights[sheetSnap];
    var order = ["peek", "half", "full"];
    var target;
    if (Math.abs(velocity) > 0.5) {
      var index = order.indexOf(sheetSnap) + (velocity > 0 ? 1 : -1);
      target = order[Math.max(0, Math.min(2, index))];
    } else {
      target = order.slice().sort(function (a, b) { return Math.abs(heights[a] - current) - Math.abs(heights[b] - current); })[0];
    }
    focusPreview = target === "peek";
    body.classList.toggle("studio-focus-preview", focusPreview);
    sheetRestore = null;
    setSheetSnap(target);
    renderDesign();
    var swallow = function (e) { e.stopPropagation(); e.preventDefault(); sheetHead.removeEventListener("click", swallow, true); };
    sheetHead.addEventListener("click", swallow, true);
    window.setTimeout(function () { sheetHead.removeEventListener("click", swallow, true); }, 80);
  }
  sheetHead.addEventListener("pointerup", endDrag);
  sheetHead.addEventListener("pointercancel", endDrag);

  controlsSlot.addEventListener("focusin", function (event) {
    if (!isTextEntry(event.target) || sheetSnap === "full") return;
    sheetRestore = sheetSnap;
    setSheetSnap("full");
  });
  controlsSlot.addEventListener("focusout", function () {
    window.setTimeout(function () {
      if (!sheetRestore || isTextEntry(document.activeElement)) return;
      var back = sheetRestore;
      sheetRestore = null;
      if (back === "peek") back = "half";
      setSheetSnap(back);
    }, 180);
  });

  function relayout() { setSheetSnap(sheetSnap); }
  window.addEventListener("resize", relayout);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", relayout);
}

function mountMobile() {
  if (app.dataset.mounted === "true") return;
  app.dataset.mounted = "true";
  if (topbar) {
    topbar.innerHTML = '<button type="button" class="studio-back-chip" data-ws-action="back-cards" aria-label="Back to all cards"><span aria-hidden="true">&#8592;</span> Cards</button><div class="studio-topbar-title"><strong>Kablamity</strong><span id="studio-mobile-card-label"></span></div><button type="button" class="studio-icon-button studio-pager-button" data-ws-action="previous" aria-label="Previous card">&#8249;</button><button type="button" class="studio-icon-button studio-pager-button" data-ws-action="next" aria-label="Next card">&#8250;</button><button type="button" class="studio-icon-button" data-ws-action="tools" aria-label="More tools"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg></button>';
    app.insertBefore(topbar, app.firstChild);
  }
  stageSlot.appendChild(dock);
  sheetHead = document.createElement("div");
  sheetHead.className = "studio-sheet-head";
  sheetHead.innerHTML = '<div class="studio-sheet-grip" role="separator" aria-orientation="horizontal" aria-label="Drag to resize the editor"><span></span></div><div class="studio-sheet-tools"><div class="studio-sheet-history" role="group" aria-label="History"><button type="button" class="studio-icon-button" data-ws-action="undo" aria-label="Undo">&#8630;</button><button type="button" class="studio-icon-button" data-ws-action="redo" aria-label="Redo">&#8631;</button></div></div>';
  sheetBody = document.createElement("div");
  sheetBody.className = "studio-sheet-body";
  sheetBody.appendChild(panel);
  controlsSlot.appendChild(sheetHead);
  controlsSlot.appendChild(sheetBody);
  var toolsMenu = document.getElementById("studio-mobile-menu");
  if (toolsMenu && toolsMenu.parentNode !== app) app.appendChild(toolsMenu);
  if (nav.parentNode !== app) app.appendChild(nav);
  if (editor) {
    editor.open = true;
    editor.classList.add("studio-inline-editor");
    var sectionNav = document.createElement("nav");
    sectionNav.className = "studio-design-sections";
    sectionNav.setAttribute("aria-label", "Design card");
    sectionNav.innerHTML = [["artwork","Art"],["details","Card"],["stats","Stats"],["effects","Style"]].map(function (t) { return '<button type="button" data-design-section="' + t[0] + '" aria-pressed="' + (t[0] === "artwork") + '">' + t[1] + "</button>"; }).join("");
    sectionNav.addEventListener("click", function (event) {
      var button = event.target.closest("[data-design-section]");
      if (button) {
        if (sheetSnap === "peek") setSheetSnap("half");
        syncDesignSection(button.dataset.designSection, true);
      }
    });
    sheetHead.querySelector(".studio-sheet-tools").insertBefore(sectionNav, sheetHead.querySelector(".studio-sheet-history"));
    editorSections = sectionNav;
  }
  if (layout) layout.hidden = true;
  body.classList.add("studio-mobile-workspace");
  body.dataset.workspaceView = view;
  installSheet();
  render();
  syncDesignSection(section, false);
  updateStorageHealth();
}

// C2: surface this origin's storage usage so quota risk is visible before
// the browser evicts best-effort data. Refreshes on each mobile mount and
// whenever the Export view is shown.
function fmtBytes(n) {
  if (!n && n !== 0) return "0 B";
  var units = ["B", "KB", "MB", "GB"];
  var i = 0;
  while (n >= 1024 && i < units.length - 1) { n /= 1024; i++; }
  return (i ? n.toFixed(n >= 10 ? 0 : 1) : Math.round(n)) + " " + units[i];
}
function updateStorageHealth() {
  var node = document.getElementById("studio-storage-health");
  if (!node) return;
  if (!navigator.storage || typeof navigator.storage.estimate !== "function") {
    node.textContent = "Storage usage unavailable in this browser. Keep a project backup somewhere safe.";
    node.dataset.state = "unknown";
    return;
  }
  navigator.storage.estimate().then(function (est) {
    var usage = est.usage || 0;
    var quota = est.quota || 0;
    var pct = quota > 0 ? Math.round((usage / quota) * 100) : 0;
    node.dataset.state = pct >= 90 ? "critical" : pct >= 75 ? "warning" : "ok";
    node.textContent =
      "Storage: " + fmtBytes(usage) + " used" +
      (quota > 0 ? " of about " + fmtBytes(quota) + " (" + pct + "%)" : "") +
      (pct >= 75
        ? ". Space is running low — download a project backup now."
        : ". Download a project backup to keep a copy outside this browser.");
  }).catch(function () {
    node.textContent = "Could not read storage usage. Keep a project backup somewhere safe.";
    node.dataset.state = "unknown";
  });
}

function unmountMobile() {
  if (app.dataset.mounted !== "true") return;
  app.dataset.mounted = "false";
  layout.hidden = false;
  layout.insertBefore(dock, dockAnchor);
  layout.insertBefore(panel, panelAnchor);
  if (topbar && topbar.parentNode === app) body.insertBefore(topbar, body.firstChild);
  var toolsMenu = document.getElementById("studio-mobile-menu");
  if (toolsMenu && toolsMenu.parentNode === app) panel.appendChild(toolsMenu);
  if (nav.parentNode === app) panel.appendChild(nav);
  if (editorSections) editorSections.remove();
  if (sheetHead) { sheetHead.remove(); sheetHead = null; }
  if (sheetBody) { sheetBody.remove(); sheetBody = null; }
  if (editor) editor.classList.remove("studio-inline-editor");
  body.classList.remove("studio-mobile-workspace", "studio-focus-preview");
  body.style.removeProperty("--sheet-h");
  delete body.dataset.sheet;
  delete body.dataset.workspaceView;
}

function setDestinationFromHash(event) {
  if (!mq.matches) return;
  var route = location.hash.replace(/^#\/?/, "").split("/");
  var next = route[0] || "cards";
  if (["cards", "design", "review", "export"].indexOf(next) < 0) next = "cards";
  if (!event && next === "design" && route[1] && S.cards) {
    var id;
    try { id = decodeURIComponent(route[1]); } catch (err) { id = ""; }
    var index = S.cards.findIndex(function (card) { return card._studioId === id; });
    if (index >= 0 && index !== S.sel) {
      S.sel = index;
      if (window.renderAll) window.renderAll();
    }
  }
  var previousScreen = app.querySelector("#studio-view-" + view);
  if (previousScreen) viewScroll[view] = previousScreen.scrollTop;
  view = next;
  body.dataset.workspaceView = view;
  render();
  var activeScreen = app.querySelector("#studio-view-" + view);
  if (activeScreen) activeScreen.scrollTop = viewScroll[view] || 0;
}

function saveReview(index, field, value) {
  var card = S.cards[index];
  if (!card) return;
  if (field === "art") card.artStatus = ["pending", "draft", "approved"].indexOf(value) >= 0 ? value : "pending";
  if (field === "decision") card.decision = ["keep", "maybe", "cut"].indexOf(value) >= 0 ? value : "maybe";
  if (window.save) window.save();
  if (window.renderAll) window.renderAll();
  renderReview();
}

function compareSelected() {
  var ids = Object.keys(compareIds).filter(function (id) { return compareIds[id]; });
  if (ids.length !== 2) return;
  var cards = ids.map(function (id) { return S.cards.find(function (card) { return card._studioId === id; }); }).filter(Boolean);
  if (cards.length !== 2) return;
  var result = app.querySelector("#studio-review-comparison");
  if (!result) {
    result = document.createElement("div");
    result.id = "studio-review-comparison";
    result.className = "studio-review-comparison";
    app.querySelector("#studio-view-review").appendChild(result);
  }
  result.innerHTML = '<div class="studio-review-compare-head"><h2>Card comparison</h2><button type="button" class="studio-secondary" data-ws-action="close-compare">Close</button></div><div class="studio-review-compare-grid">' + cards.map(function (card) { return '<article><div class="studio-review-compare-art"><span>Rendering…</span></div><h3>' + esc(card.name || "Untitled") + '</h3></article>'; }).join("") + '</div>';
  result.scrollIntoView({ block: "nearest", behavior: "smooth" });
  var originalSel = S.sel;
  var urls = [];
  var rendered = cards.map(function (card) { return '<article><div class="studio-review-compare-art"><span>Rendering…</span></div><h3>' + esc(card.name || "Untitled") + '</h3></article>'; });
  function renderNext(index) {
    if (!result.isConnected) {
      S.sel = originalSel;
      if (window.renderAll) window.renderAll();
      return;
    }
    if (index >= cards.length) {
      S.sel = originalSel;
      if (window.renderAll) window.renderAll();
      result.dataset.objectUrls = urls.join("|");
      result.querySelector(".studio-review-compare-grid").innerHTML = rendered.join("");
      return;
    }
    S.sel = S.cards.indexOf(cards[index]);
    if (window.renderAll) window.renderAll();
    if (!appRenderPng) return renderNext(index + 1);
    appRenderPng().then(function (blob) {
      var url = URL.createObjectURL(blob);
      if (!result.isConnected) {
        URL.revokeObjectURL(url);
        S.sel = originalSel;
        if (window.renderAll) window.renderAll();
        return;
      }
      urls.push(url);
      var card = cards[index];
      rendered[index] = '<article><div class="studio-review-compare-art"><img src="' + esc(url) + '" alt="Rendered card ' + esc(card.name || "Untitled") + '"></div><h3>' + esc(card.name || "Untitled") + '</h3><p>' + esc(card.no || "") + ' · ' + esc((R[card.rar] && R[card.rar].n) || card.rar || "Common") + '</p><p>Art: ' + esc(card.artStatus || "pending") + ' · Decision: ' + esc(card.decision || "maybe") + '</p><button type="button" class="studio-secondary" data-open-review-card="' + esc(card._studioId) + '">Open design</button></article>';
      result.querySelector(".studio-review-compare-grid").innerHTML = rendered.join("");
      renderNext(index + 1);
    }).catch(function () { renderNext(index + 1); });
  }
  renderNext(0);
}

function triggerLegacy(selector) {
  var button = document.querySelector(selector);
  if (button) button.click();
}

app.addEventListener("click", function (event) {
  var destination = event.target.closest("#studio-mobile-actions [data-workspace-view]");
  if (destination) return navigate(destination.dataset.workspaceView, true);
  var filter = event.target.closest("[data-card-filter]");
  if (filter) { cardFilter = filter.dataset.cardFilter; return renderCards(); }
  var reviewChip = event.target.closest("[data-review-filter]");
  if (reviewChip) { reviewFilter = reviewChip.dataset.reviewFilter; return renderReview(); }
  var reviewBulk = event.target.closest("[data-review-bulk]");
  if (reviewBulk) {
    var parts = reviewBulk.dataset.reviewBulk.split(":");
    var field = parts[0];
    var value = parts[1];
    var targets = (S.cards || []).filter(reviewFiltersMatch);
    var changes = [];
    targets.forEach(function (c) {
      var prev = field === "art" ? (c.artStatus || "pending") : (c.decision || "maybe");
      if (prev !== value) changes.push({ card: c, prev: prev });
      if (field === "art") c.artStatus = value;
      if (field === "decision") c.decision = value;
    });
    if (!changes.length) return;
    lastBulk = { field: field, value: value, changes: changes, expires: Date.now() + 10000 };
    clearTimeout(bulkUndoTimer);
    bulkUndoTimer = setTimeout(function () { lastBulk = null; renderReview(); }, 10000);
    if (window.save) window.save();
    if (window.renderAll) window.renderAll();
    renderReview();
    return;
  }
  var openCard = event.target.closest("[data-card-index], [data-review-open]");
  if (openCard) {
    var index = Number(openCard.dataset.cardIndex != null ? openCard.dataset.cardIndex : openCard.dataset.reviewOpen);
    if (isFinite(index) && S.cards[index]) {
      S.sel = index;
      if (window.renderAll) window.renderAll();
      section = "artwork";
      return navigate("design", true);
    }
  }
  var action = event.target.closest("[data-ws-action]");
  if (!action) {
    var openCompared = event.target.closest("[data-open-review-card]");
    if (openCompared) {
      var idx = S.cards.findIndex(function (card) { return card._studioId === openCompared.dataset.openReviewCard; });
      if (idx >= 0) { S.sel = idx; if (window.renderAll) window.renderAll(); navigate("design", true); }
    }
    return;
  }
  var name = action.dataset.wsAction;
  if (name === "undo-bulk") {
    if (!lastBulk) return;
    lastBulk.changes.forEach(function (change) {
      if (lastBulk.field === "art") change.card.artStatus = change.prev;
      if (lastBulk.field === "decision") change.card.decision = change.prev;
    });
    lastBulk = null;
    clearTimeout(bulkUndoTimer);
    if (window.save) window.save();
    if (window.renderAll) window.renderAll();
    renderReview();
    return;
  }
  if (name === "clear-review-filters") {
    reviewFilter = "all";
    reviewRarity = "all";
    reviewType = "all";
    renderReview();
    return;
  }
  if (name === "clear-search") {
    event.preventDefault();
    event.stopPropagation();
    var searchInput = app.querySelector("#studio-card-search");
    if (searchInput) { searchInput.value = ""; cardQuery = ""; renderCards(); searchInput.focus(); }
  } else if (name === "toggle-view") {
    cardView = cardView === "compact" ? "large" : "compact";
    try { localStorage.setItem("kbl_card_view", cardView); } catch (e) {}
    renderCards();
  } else if (name === "add-card") {
    var add = document.getElementById("nw");
    if (add) add.click();
    section = "artwork";
    navigate("design", true);
  } else if (name === "advanced-gallery") {
    triggerLegacy('#studio-mobile-menu [data-studio="gallery"]');
  } else if (name === "undo") {
    if (window.editorHistoryAction) window.editorHistoryAction(-1);
  } else if (name === "redo") {
    if (window.editorHistoryAction) window.editorHistoryAction(1);
  } else if (name === "back-cards") {
    navigate("cards", true);
  } else if (name === "next") {
    if (S.sel < S.cards.length - 1) { S.sel++; if (window.renderAll) window.renderAll(); render(); }
  } else if (name === "previous") {
    if (S.sel > 0) { S.sel--; if (window.renderAll) window.renderAll(); render(); }
  } else if (name === "focus-preview") {
    focusPreview = !focusPreview;
    body.classList.toggle("studio-focus-preview", focusPreview);
    setSheetSnap(focusPreview ? "peek" : "half");
    renderDesign();
  } else if (name === "flip") {
    var view = window.kblGetCardView ? window.kblGetCardView() : "front";
    var next = view === "back" ? "front" : "back";
    if (typeof window.kblSetCardView === "function") window.kblSetCardView(next);
    var flipBtn = app.querySelector('[data-ws-action="flip"]');
    if (flipBtn) {
      flipBtn.setAttribute("aria-pressed", String(next === "back"));
    }
  } else if (name === "crop") {
    triggerLegacy('#studio-mobile-menu [data-studio="crop"]');
  } else if (name === "tools") {
    var menu = document.getElementById("studio-mobile-menu");
    if (menu) menu.hidden = !menu.hidden;
  } else if (name === "compare") {
    compareSelected();
  } else if (name === "close-compare") {
    var cmp = app.querySelector("#studio-review-comparison");
    if (cmp) {
      String(cmp.dataset.objectUrls || "").split("|").filter(Boolean).forEach(function (url) { URL.revokeObjectURL(url); });
      cmp.remove();
    }
  } else if (name === "png") {
    if (appExportPng) appExportPng();
  } else if (name === "zip") {
    triggerLegacy('#studio-mobile-menu [data-studio="zip"]');
  } else if (name === "backup") {
    triggerLegacy('#studio-mobile-menu [data-studio="project-save"]');
  } else if (name === "open-project") {
    triggerLegacy('#studio-mobile-menu [data-studio="project-open"]');
  } else if (name === "print") {
    triggerLegacy('#studio-mobile-menu [data-studio="export-center"]');
    window.setTimeout(function () { var print = document.querySelector('[data-export-action="print"]'); if (print) print.click(); }, 0);
  }
});

app.addEventListener("click", function (event) {
  var button = event.target.closest(".kbl-seg button");
  if (!button) return;
  var group = button.parentNode, field = group.hasAttribute("data-review-art") ? "art" : "decision";
  saveReview(+group.getAttribute("data-review-" + field), field, button.dataset.value);
});

app.addEventListener("change", function (event) {
  var field = event.target;
  if (field.matches("#studio-card-search")) { cardQuery = field.value; renderCards(); }
  if (field.matches("[data-review-rarity-select]")) { reviewRarity = field.value; renderReview(); }
  if (field.matches("[data-review-type-select]")) { reviewType = field.value; renderReview(); }
  if (field.matches("[data-compare-id]")) {
    var picked = Object.keys(compareIds).filter(function (id) { return compareIds[id]; });
    if (field.checked && picked.length >= 2) field.checked = false;
    else compareIds[field.dataset.compareId] = field.checked;
    if (!field.checked) delete compareIds[field.dataset.compareId];
    renderReview();
  }
});

app.addEventListener("click", function (event) {
  var legacyTab = event.target.closest("#editor-sheet .tabs [data-tab]");
  if (!syncingLegacyTab && legacyTab && section === "details") {
    detailTab = legacyTab.dataset.tab;
    if (["info", "stats", "text"].indexOf(detailTab) < 0) detailTab = "info";
    window.setTimeout(function () { syncDesignSection("details", false); }, 0);
  }
}, true);

app.addEventListener("input", function (event) {
  if (event.target.matches("#studio-card-search")) { cardQuery = event.target.value; renderCards(); event.target.focus(); }
});

window.addEventListener("hashchange", setDestinationFromHash);
window.addEventListener("popstate", setDestinationFromHash);
window.addEventListener("resize", function () {
  if (mq.matches) mountMobile();
  else unmountMobile();
});
if (mq.addEventListener) mq.addEventListener("change", function (event) { if (event.matches) mountMobile(); else unmountMobile(); });

var originalRenderAll = window.renderAll;
if (typeof originalRenderAll === "function") {
  window.renderAll = function () {
    var result = originalRenderAll.apply(this, arguments);
    if (app.dataset.mounted === "true") {
      render();
      if (view === "design") syncDesignSection(section, false);
    }
    return result;
  };
}

window.KBLMobileWorkspace = { navigate: navigate, render: render, getView: function () { return view; } };
if (mq.matches) {
  mountMobile();
  setDestinationFromHash();
  if (!location.hash) history.replaceState({ view: view }, "", "#/cards");
}
}

/* Phase 4: long-press two cards in Cards to compare them */
(function () {
  var timer = 0, start = null, held = false;
  function cancel() { clearTimeout(timer); }
  app.addEventListener("pointerdown", function (e) {
    var tile = e.target.closest(".studio-library-card[data-card-index]");
    held = false; cancel();
    if (!tile) return;
    start = [e.clientX, e.clientY];
    timer = setTimeout(function () {
      var index = +tile.dataset.cardIndex, id = S.cards[index]._studioId || index;
      held = true;
      compareIds[id] = !compareIds[id];
      tile.classList.toggle("kbl-picked", compareIds[id]);
      if (navigator.vibrate) navigator.vibrate(30);
      if (Object.keys(compareIds).filter(function (k) { return compareIds[k]; }).length === 2) {
        app.querySelector('[data-workspace-view="review"]').click();
        renderReview();
        compareSelected();
      }
    }, 500);
  });
  app.addEventListener("pointermove", function (e) { if (start && Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 10) cancel(); });
  app.addEventListener("pointerup", cancel);
  app.addEventListener("pointercancel", cancel);
  app.addEventListener("contextmenu", function (e) { if (e.target.closest(".studio-library-card")) e.preventDefault(); });
  app.addEventListener("click", function (e) { if (held) { held = false; e.stopPropagation(); e.preventDefault(); } }, true);
}());

/* Phase 5: swipe the Design top bar to change card, light haptic on controls */
(function () {
  var from = null;
  app.addEventListener("touchstart", function (e) {
    from = e.target.closest("#studio-mobile-topbar") && e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null;
  }, { passive: true });
  app.addEventListener("touchend", function (e) {
    if (!from) return;
    var dx = e.changedTouches[0].clientX - from[0], dy = e.changedTouches[0].clientY - from[1];
    from = null;
    if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    var button = app.querySelector('#studio-mobile-topbar [data-ws-action="' + (dx < 0 ? "next" : "previous") + '"]');
    if (button) button.click();
  }, { passive: true });
  app.addEventListener("click", function (e) {
    if (e.target.closest("button") && navigator.vibrate) navigator.vibrate(8);
  });
}());
