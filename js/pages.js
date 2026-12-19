/* Kablamity merge layer for the Cards / Design / Review / Export workspace.
   - presents every legacy #md popup as a full-screen page with a sticky Done button
   - Android Back closes the open popup; page behind it is locked
   - tracks the on-screen keyboard (body.kb-open) so Design can shrink the card
   - press and hold the card to see the artwork without its foil and effect layers
   - adds a "Share card image" action to Export (Web Share with file, falling back to PNG download) */
(function () {
  "use strict";

  var mq = window.matchMedia("(max-width: 720px)");
  var md = document.getElementById("md");
  var root = document.documentElement;
  var body = document.body;
  var mdOpen = false;
  var ignorePop = 0;
  var fullHeight = window.innerHeight;

  function $(s, r) { return (r || document).querySelector(s); }
  function isMobile() { return mq.matches; }

  /* ---------- keyboard / visual viewport ---------- */
  function typing() {
    var a = document.activeElement;
    return !!(a && a.matches && a.matches("input:not([type=button]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]),textarea,select"));
  }
  function syncViewport() {
    if (!isMobile()) {
      root.style.removeProperty("--vvh");
      body.classList.remove("kb-open");
      return;
    }
    var vv = window.visualViewport;
    var h = vv ? vv.height : window.innerHeight;
    if (!typing()) fullHeight = Math.max(window.innerHeight, h);
    root.style.setProperty("--vvh", Math.round(h) + "px");
    body.classList.toggle("kb-open", typing() && fullHeight - h > 120);
  }
  if (window.visualViewport) window.visualViewport.addEventListener("resize", syncViewport);
  window.addEventListener("resize", syncViewport);
  document.addEventListener("focusin", syncViewport, true);
  document.addEventListener("focusout", function () { requestAnimationFrame(syncViewport); }, true);
  syncViewport();

  /* ---------- #md popups as full-screen pages ---------- */
  function closeMd() {
    var original = md.querySelector("[data-close]");
    if (original) original.click();
    else { md.hidden = true; md.innerHTML = ""; }
  }
  function decorate() {
    var box = md.querySelector(".studio-modal");
    md.classList.toggle("md--page", !!box);
    if (!box || box.querySelector(":scope > .kpg-head")) return;
    var h2 = box.querySelector("h2");
    var head = document.createElement("div");
    head.className = "kpg-head";
    head.innerHTML = '<h2></h2><button type="button" class="kpg-done">Done</button>';
    head.querySelector("h2").textContent = h2 ? h2.textContent : "";
    head.querySelector(".kpg-done").addEventListener("click", closeMd);
    box.insertBefore(head, box.firstChild);
  }
  function syncMd() {
    if (!isMobile()) { mdOpen = false; return; }
    var open = !md.hidden;
    if (open) decorate();
    if (open && !mdOpen) {
      mdOpen = true;
      body.classList.add("scroll-lock");
      try { history.pushState({ kblPage: true }, ""); } catch (e) {}
    } else if (!open && mdOpen) {
      mdOpen = false;
      body.classList.remove("scroll-lock");
      if (history.state && history.state.kblPage) { ignorePop++; history.back(); }
    }
  }
  if (md) new MutationObserver(syncMd).observe(md, { attributes: true, attributeFilter: ["hidden"], childList: true });

  window.addEventListener("popstate", function () {
    if (ignorePop > 0) { ignorePop--; return; }
    if (mdOpen && md && !md.hidden) { mdOpen = true; closeMd(); }
  });

  /* swipe down on the page header closes the page */
  document.addEventListener("pointerdown", function (e) {
    var head = e.target.closest(".kpg-head");
    if (!head || e.pointerType !== "touch" || e.target.closest("button")) return;
    var y0 = e.clientY, x0 = e.clientX;
    function up(u) {
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", up);
      if (u.type === "pointerup" && u.clientY - y0 > 64 && u.clientY - y0 > Math.abs(u.clientX - x0)) closeMd();
    }
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", up);
  }, { passive: true });

  /* ---------- hold the card to hide effect layers ---------- */
  (function holdToCompare() {
    var stage = document.getElementById("stage");
    if (!stage) return;
    var timer = null, held = false, x0 = 0, y0 = 0;
    function clear() { clearTimeout(timer); timer = null; }
    function release() {
      clear();
      if (held) { stage.classList.remove("fx-off"); setTimeout(function () { held = false; }, 350); }
    }
    stage.addEventListener("pointerdown", function (e) {
      if (!isMobile() || e.pointerType !== "touch" || !e.isPrimary || !e.target.closest(".wrap")) return;
      if (body.dataset.workspaceView !== "design") return;
      x0 = e.clientX; y0 = e.clientY;
      clear();
      timer = setTimeout(function () {
        held = true;
        stage.classList.add("fx-off");
        if (navigator.vibrate) navigator.vibrate(8);
      }, 380);
    }, { passive: true });
    stage.addEventListener("pointermove", function (e) {
      if (timer && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) clear();
    }, { passive: true });
    stage.addEventListener("pointerup", release, { passive: true });
    stage.addEventListener("pointercancel", release, { passive: true });
    stage.addEventListener("contextmenu", function (e) { if (isMobile()) e.preventDefault(); });
    stage.addEventListener("click", function (e) {
      if (held) { e.stopImmediatePropagation(); e.preventDefault(); }
    }, true);
  })();

  /* ---------- Export: Share card image ---------- */
  function addShareAction() {
    var host = $(".studio-export-actions");
    if (!host || $('[data-ws-action="share-card"]', host)) return;
    var button = document.createElement("button");
    button.type = "button";
    button.className = "studio-export-action";
    button.setAttribute("data-ws-action", "share-card");
    button.innerHTML = '<span class="studio-export-icon" aria-hidden="true">&#8599;</span><strong>Share card image</strong><small>Send the current card from your phone</small>';
    host.insertBefore(button, host.children[1] || null);
  }
  function shareCard() {
    if (typeof window.renderPng !== "function") { if (window.exportPng) window.exportPng(); return; }
    var c = window.S && S.cards[S.sel];
    window.renderPng().then(function (blob) {
      var name = ((window.S && S.code) || "KBL") + "-" + ((c && c.no) || "") + "-" + ((c && c.name) || "card");
      name = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") + ".png";
      var file = new File([blob], name, { type: "image/png" });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        return navigator.share({ files: [file], title: (c && c.name) || "Card" }).catch(function () {});
      }
      if (window.exportPng) window.exportPng();
    }).catch(function () { if (window.exportPng) window.exportPng(); });
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest('[data-ws-action="share-card"]')) shareCard();
  });
  addShareAction();
})();
