/* Kablamity mobile shell: top bar, tab bar, Edit/Style/Review sheets, info pages,
   hold-to-compare and card sharing. Loads after studio.js; needs KBLSheets and KBLStudio. */
(function () {
  "use strict";
  var K = window.KBLSheets;
  var A = window.KBLStudio;
  if (!K || !A) return;

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function svg(d) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>";
  }
  var ICON = {
    cards: svg('<rect x="3" y="4" width="7" height="9" rx="1.5"/><rect x="14" y="4" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="18" height="4" rx="1.5"/>'),
    edit: svg('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>'),
    style: svg('<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="15.5" cy="10" r="1"/><path d="M12 21a2.5 2.5 0 010-5h2a2 2 0 000-4"/>'),
    review: svg('<path d="M20 6L9 17l-5-5"/>'),
    share: svg('<path d="M12 3v12"/><path d="M7 8l5-5 5 5"/><path d="M5 14v6h14v-6"/>'),
    undo: svg('<path d="M9 14L4 9l5-5"/><path d="M4 9h10a6 6 0 010 12h-3"/>'),
    menu: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg>'
  };

  /* ---------- top bar icons + tab bar ---------- */
  $$("[data-icon]").forEach(function (b) { b.innerHTML = ICON[b.dataset.icon]; });

  var tabbar = $("#tabbar");
  tabbar.innerHTML = [["cards", "Cards"], ["edit", "Edit"], ["style", "Style"], ["review", "Review"], ["share", "Share"]]
    .map(function (t) {
      return '<button type="button" data-tab-go="' + t[0] + '" aria-pressed="false">' + ICON[t[0]] + "<span>" + t[1] + "</span></button>";
    }).join("");

  var SHEET_FOR = { edit: "sheet-edit", style: "sheet-style", review: "sheet-review", share: "sheet-share" };

  function syncTabs() {
    $$("#tabbar button").forEach(function (b) {
      var id = SHEET_FOR[b.dataset.tabGo];
      b.setAttribute("aria-pressed", String(!!id && K.isOpen(id)));
    });
  }
  document.addEventListener("kblsheetopen", syncTabs);
  document.addEventListener("kblsheetclose", syncTabs);

  tabbar.addEventListener("click", function (e) {
    var b = e.target.closest("[data-tab-go]");
    if (!b) return;
    var go = b.dataset.tabGo;
    if (go === "cards") { K.closeLive(); A.run("gallery"); return; }
    var id = SHEET_FOR[go];
    if (K.isOpen(id)) { K.close(id); return; }
    if (go === "edit") $("#sheet-edit-t").textContent = "Edit";
    if (go === "style") $("#sheet-style-t").textContent = "Style";
    K.open(id, b);
  });

  /* ---------- editor scope: Edit = Info/Stats/Text, Style = Art/Look/More ---------- */
  var SCOPE = { edit: ["info", "stats", "text"], style: ["art", "look", "more"] };
  var ed = $("#ed");

  function scopeForTab(tab) { return SCOPE.style.indexOf(tab) >= 0 ? "style" : "edit"; }

  function applyScope(scope) {
    ed.dataset.scope = scope;
    var sel = $('.tabs [aria-selected="true"]', ed);
    if (sel && SCOPE[scope].indexOf(sel.dataset.tab) >= 0) return;
    var first = $$(".tabs button", ed).filter(function (b) { return SCOPE[scope].indexOf(b.dataset.tab) >= 0; })[0];
    if (first) first.click();
  }

  document.addEventListener("kblsheetopen", function (e) {
    var id = e.detail.id;
    if (id === "sheet-edit" || id === "sheet-style") {
      var scope = id === "sheet-edit" ? "edit" : "style";
      var host = $("#" + id + " .ksheet__body");
      K.adopt(ed, host);
      applyScope(scope);
    } else if (id === "sheet-review") {
      renderReview();
    }
  });

  /* ---------- Review sheet ---------- */
  function seg(label, field, items, value) {
    return '<div class="seg" role="group" aria-label="' + label + '"><span class="seg__label">' + label + "</span><div>" +
      items.map(function (it) {
        return '<button type="button" data-rv-field="' + field + '" data-rv-val="' + it[0] + '" aria-pressed="' + (value === it[0]) + '">' + it[1] + "</button>";
      }).join("") + "</div></div>";
  }
  function renderReview() {
    var host = $("#review-body");
    var c = S.cards[S.sel];
    if (!host || !c) return;
    host.innerHTML =
      seg("Set decision", "decision", [["keep", "Keep"], ["maybe", "Maybe"], ["cut", "Cut"]], c.decision || "maybe") +
      seg("Art status", "artStatus", [["pending", "Pending art"], ["draft", "Draft"], ["approved", "Approved"]], c.artStatus || "pending") +
      '<div class="grid2"><button type="button" data-studio="dashboard">Set readiness</button><button type="button" data-studio="compare">Compare effects</button></div>' +
      '<p class="hint">The star row on a character card is its heat rating (Edit &rsaquo; Info). Rarity, which sets the frame and foil, is chosen in Style &rsaquo; Look. Press and hold the card to see the artwork without its effect.</p>';
  }
  $("#review-body").addEventListener("click", function (e) {
    var b = e.target.closest("[data-rv-field]");
    if (b) {
      S.cards[S.sel][b.dataset.rvField] = b.dataset.rvVal;
      A.commit();
      window.renderAll();
      renderReview();
      return;
    }
    var s = e.target.closest("[data-studio]");
    if (s) A.run(s.dataset.studio);
  });

  /* keep Review, the pager and the haptic tick in step with the selected card */
  function syncPager() {
    var count = $("#pager-count");
    if (count) count.textContent = (S.sel + 1) + " / " + S.cards.length;
    var prev = $('#pager [data-studio="prev"]');
    var next = $('#pager [data-studio="next"]');
    if (prev) prev.disabled = S.sel <= 0;
    if (next) next.disabled = S.sel >= S.cards.length - 1;
  }
  var lastSel = S.sel;
  var baseRenderAll = window.renderAll;
  window.renderAll = function () {
    var r = baseRenderAll.apply(this, arguments);
    syncPager();
    if (K.isOpen("sheet-review")) renderReview();
    if (S.sel !== lastSel) { lastSel = S.sel; if (K.isMobile() && navigator.vibrate) navigator.vibrate(6); }
    return r;
  };
  syncPager();

  /* ---------- Style quick row, menu page and action sheet run Studio actions ---------- */
  document.addEventListener("click", function (e) {
    var b = e.target.closest("#sheet-style .quickrow [data-studio], #pg-menu [data-studio], #sheet-share [data-studio]");
    if (!b || !K.isMobile()) return;
    if (b.closest("#sheet-share")) K.close("sheet-share");
    var action = b.dataset.studio;
    if (action === "share-card") shareCard(); else A.run(action);
  });

  /* ---------- Info pages (All cards, Design guide) ---------- */
  var infoNodes = [];
  function releaseInfo() {
    infoNodes.forEach(K.giveBack);
    infoNodes = [];
  }
  function openInfo(id) {
    releaseInfo();
    var body = $("#pg-info-body");
    var title = $("#pg-info-t");
    if (id === "all-cards-sheet") {
      title.textContent = "All cards";
      infoNodes = [$("#tbl"), $("#all-cards-sheet .acts")];
    } else {
      title.textContent = "Design guide";
      infoNodes = [$("#sheet")];
    }
    infoNodes = infoNodes.filter(Boolean);
    infoNodes.forEach(function (n) { K.adopt(n, body); });
    K.open("pg-info");
  }
  document.addEventListener("kblsheetclose", function (e) { if (e.detail.id === "pg-info") releaseInfo(); });
  document.addEventListener("kblsheetdesktop", function () {
    releaseInfo();
    K.giveBack(ed);
    delete ed.dataset.scope;
  });

  /* ---------- Share card image (Web Share where the browser supports files) ---------- */
  function shareCard() {
    if (typeof window.renderPng !== "function") { window.exportPng(); return; }
    var c = S.cards[S.sel];
    window.renderPng().then(function (blob) {
      var name = ((S.code || "KBL") + "-" + (c.no || "") + "-" + (c.name || "card")).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") + ".png";
      var file = new File([blob], name, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: c.name || "Card" }).catch(function () {});
      }
      window.exportPng();
    }).catch(function () { window.exportPng(); });
  }

  /* ---------- Hold the card to see the artwork without its effect ---------- */
  (function holdToCompare() {
    var st = $("#stage");
    var timer = null, held = false, x0 = 0, y0 = 0;
    function clear() { clearTimeout(timer); timer = null; }
    function release() {
      clear();
      if (held) { st.classList.remove("fx-off"); setTimeout(function () { held = false; }, 350); }
    }
    st.addEventListener("pointerdown", function (e) {
      if (!K.isMobile() || e.pointerType !== "touch" || !e.isPrimary || !e.target.closest(".wrap")) return;
      x0 = e.clientX; y0 = e.clientY;
      clear();
      timer = setTimeout(function () {
        held = true;
        st.classList.add("fx-off");
        if (navigator.vibrate) navigator.vibrate(8);
      }, 380);
    }, { passive: true });
    st.addEventListener("pointermove", function (e) {
      if (timer && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) clear();
    }, { passive: true });
    st.addEventListener("pointerup", release, { passive: true });
    st.addEventListener("pointercancel", release, { passive: true });
    st.addEventListener("contextmenu", function (e) { if (K.isMobile()) e.preventDefault(); });
    st.addEventListener("click", function (e) {
      if (held) { e.stopImmediatePropagation(); e.preventDefault(); }
    }, true);
  })();

  window.KBLMobile = { openInfo: openInfo, scopeForTab: scopeForTab, renderReview: renderReview };
  syncTabs();
})();
