/* Kablamity mobile surfaces.
   One controller for every popup on phone widths:
   - live sheets  (.ksheet--live)   sit above the tab bar; the card stays visible and usable
   - action sheets(.ksheet--action) short, dimmed, cover the tab bar
   - pages        (.ksheet--page)   full screen, cover everything
   The legacy #md modal host is presented as a page on phones (see decorate()).
   Layer rule: chrome (100) < live sheet (200) < page (300) < #md (350) < toast (400). */
(function () {
  "use strict";

  var root = document.documentElement;
  var body = document.body;
  var mq = window.matchMedia("(max-width: 720px)");
  var md = document.getElementById("md");
  var layers = [];
  var opener = {};
  var ignorePop = 0;
  var mdOpen = false;
  var fullHeight = window.innerHeight;

  function $(id) { return document.getElementById(id); }
  function isMobile() { return mq.matches; }
  function isLive(id) { var n = $(id); return !!n && n.classList.contains("ksheet--live"); }
  function isOpen(id) { var n = $(id); return !!n && n.hasAttribute("data-open"); }
  function emit(name, id) { document.dispatchEvent(new CustomEvent(name, { detail: { id: id } })); }

  function liveLayer() {
    for (var i = layers.length - 1; i >= 0; i--) {
      if (layers[i].t === "sheet" && isLive(layers[i].id)) return layers[i];
    }
    return null;
  }
  function updateLock() {
    var locked = layers.some(function (l) { return l.t === "md" || !isLive(l.id); });
    body.classList.toggle("scroll-lock", locked);
  }

  /* ---- sizing: --vvh (visual viewport), --kb (keyboard), --sheet-h (live sheet height) ---- */
  function typing() {
    var a = document.activeElement;
    return !!(a && a.matches && a.matches("input:not([type=button]):not([type=checkbox]):not([type=radio]):not([type=range]):not([type=color]):not([type=file]),textarea,select"));
  }
  function syncViewport() {
    if (!isMobile()) {
      root.style.removeProperty("--vvh");
      root.style.removeProperty("--kb");
      root.style.removeProperty("--sheet-h");
      body.classList.remove("kb-open", "sheet-open");
      return;
    }
    var vv = window.visualViewport;
    var h = vv ? vv.height : window.innerHeight;
    var hidden = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
    var kbOpen = typing() && (fullHeight - h > 120);
    if (!typing()) fullHeight = Math.max(window.innerHeight, h);
    root.style.setProperty("--vvh", Math.round(h) + "px");
    root.style.setProperty("--kb", (kbOpen ? Math.round(hidden) : 0) + "px");
    body.classList.toggle("kb-open", kbOpen);
    syncHeight();
  }
  function syncHeight() {
    var live = liveLayer();
    var px = 0;
    if (live) {
      var panel = $(live.id).querySelector(".ksheet__panel");
      var h = panel.getBoundingClientRect().height;
      var vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
      var cs = getComputedStyle(root);
      var top = parseFloat(cs.getPropertyValue("--top-h")) || 52;
      var nav = body.classList.contains("kb-open") ? 0 : (parseFloat(cs.getPropertyValue("--nav-h")) || 56);
      px = Math.max(0, Math.min(h, vh - top - nav - 190));
    }
    root.style.setProperty("--sheet-h", Math.round(px) + "px");
    body.classList.toggle("sheet-open", !!live);
  }

  /* ---- history: Android Back closes the top layer ---- */
  function pushLayer(layer) {
    layers.push(layer);
    try { history.pushState({ kbl: layer.id }, ""); } catch (e) {}
  }
  function popLayerHistory(id, wasTop) {
    if (wasTop && history.state && history.state.kbl === id) {
      ignorePop++;
      history.back();
    }
  }

  /* ---- sheets ---- */
  function openDom(id, from) {
    var s = $(id);
    opener[id] = from || document.activeElement;
    emit("kblsheetopen", id);
    s.removeAttribute("inert");
    s.setAttribute("aria-hidden", "false");
    s.setAttribute("data-open", "");
    updateLock();
    requestAnimationFrame(function () {
      syncHeight();
      var p = s.querySelector(".ksheet__panel");
      if (p && !typing()) p.focus({ preventScroll: true });
    });
  }
  function closeDom(id) {
    var s = $(id);
    s.removeAttribute("data-open");
    s.setAttribute("aria-hidden", "true");
    s.setAttribute("inert", "");
    emit("kblsheetclose", id);
  }

  function open(id, from) {
    var s = $(id);
    if (!s || isOpen(id)) return;
    var prev = isLive(id) ? liveLayer() : null;
    if (prev) {
      var idx = layers.indexOf(prev);
      var wasTop = idx === layers.length - 1;
      closeDom(prev.id);
      layers[idx] = { t: "sheet", id: id };
      if (wasTop) { try { history.replaceState({ kbl: id }, ""); } catch (e) {} }
    } else {
      pushLayer({ t: "sheet", id: id });
    }
    openDom(id, from);
  }

  function close(id, fromPop) {
    if (!isOpen(id)) return;
    var i = -1;
    layers.forEach(function (l, n) { if (l.t === "sheet" && l.id === id) i = n; });
    closeDom(id);
    var wasTop = i === layers.length - 1;
    if (i >= 0) layers.splice(i, 1);
    updateLock();
    syncHeight();
    if (!fromPop) popLayerHistory(id, wasTop);
    var o = opener[id];
    if (o && o.focus && document.contains(o)) { try { o.focus({ preventScroll: true }); } catch (e) {} }
  }

  function closeLive(fromPop) { var l = liveLayer(); if (l) close(l.id, fromPop); }

  function closeAll() {
    layers.slice().reverse().forEach(function (l) {
      if (l.t === "sheet") close(l.id, true);
    });
    layers = layers.filter(function (l) { return l.t === "md"; });
    updateLock();
    syncHeight();
  }

  /* ---- legacy #md host presented as a full-screen page ---- */
  function closeMd() {
    var orig = md.querySelector("[data-close]");
    if (orig) orig.click();
    else { md.hidden = true; md.innerHTML = ""; }
  }
  function decorate() {
    var box = md.querySelector(".studio-modal");
    md.classList.toggle("md--page", !!box);
    if (!box || box.querySelector(":scope > .ksheet__head")) return;
    var h2 = box.querySelector("h2");
    var head = document.createElement("header");
    head.className = "ksheet__head";
    head.innerHTML = '<span class="ksheet__grab"></span><h2></h2><button type="button" class="ksheet__done">Done</button>';
    head.querySelector("h2").textContent = h2 ? h2.textContent : "";
    head.querySelector(".ksheet__done").addEventListener("click", closeMd);
    box.insertBefore(head, box.firstChild);
  }
  function syncMd() {
    if (!isMobile()) { mdOpen = false; return; }
    var open = !md.hidden;
    if (open) decorate();
    if (open && !mdOpen) {
      mdOpen = true;
      pushLayer({ t: "md", id: "md" });
      updateLock();
    } else if (!open && mdOpen) {
      mdOpen = false;
      var i = -1;
      layers.forEach(function (l, n) { if (l.t === "md") i = n; });
      if (i >= 0) {
        var wasTop = i === layers.length - 1;
        layers.splice(i, 1);
        popLayerHistory("md", wasTop);
      }
      updateLock();
    }
  }
  if (md) new MutationObserver(syncMd).observe(md, { attributes: true, attributeFilter: ["hidden"], childList: true });

  window.addEventListener("popstate", function () {
    if (ignorePop > 0) { ignorePop--; return; }
    var top = layers[layers.length - 1];
    if (!top) return;
    if (top.t === "md") { mdOpen = true; closeMd(); return; }
    close(top.id, true);
  });

  /* ---- delegated controls ---- */
  document.addEventListener("click", function (e) {
    var c = e.target.closest("[data-sheet-close]");
    if (c) {
      var s = c.closest(".ksheet");
      if (s) close(s.id);
      return;
    }
    var o = e.target.closest("[data-sheet-open]");
    if (o) open(o.dataset.sheetOpen, o);
  });

  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || !isMobile()) return;
    if (md && !md.hidden) return; // studio.js closes the page
    var top = layers[layers.length - 1];
    if (top && top.t === "sheet") { e.preventDefault(); close(top.id); }
  });

  /* swipe down on any header dismisses its surface */
  document.addEventListener("pointerdown", function (e) {
    var head = e.target.closest(".ksheet__head");
    if (!head || e.pointerType !== "touch" || e.target.closest("button")) return;
    var y0 = e.clientY, x0 = e.clientX;
    function up(u) {
      document.removeEventListener("pointerup", up);
      document.removeEventListener("pointercancel", up);
      var dy = u.clientY - y0, dx = u.clientX - x0;
      if (u.type !== "pointerup" || dy < 64 || dy < Math.abs(dx)) return;
      var sheet = head.closest(".ksheet");
      if (sheet) close(sheet.id);
      else if (head.closest("#md")) closeMd();
    }
    document.addEventListener("pointerup", up);
    document.addEventListener("pointercancel", up);
  }, { passive: true });

  /* ---- adopting existing nodes into sheets (and giving them back on desktop) ---- */
  function adopt(node, target, before) {
    if (!node || !target) return;
    if (!node.__kblHome) {
      var m = document.createComment("kbl-home");
      node.parentNode.insertBefore(m, node);
      node.__kblHome = m;
    }
    if (before) target.insertBefore(node, before); else target.appendChild(node);
  }
  function giveBack(node) {
    if (!node || !node.__kblHome || !node.__kblHome.parentNode) return;
    node.__kblHome.parentNode.insertBefore(node, node.__kblHome);
  }

  /* ---- viewport plumbing ---- */
  if (window.visualViewport) {
    window.visualViewport.addEventListener("resize", syncViewport);
    window.visualViewport.addEventListener("scroll", syncViewport);
  }
  window.addEventListener("resize", syncViewport);
  window.addEventListener("orientationchange", syncViewport);
  document.addEventListener("focusin", syncViewport, true);
  document.addEventListener("focusout", function () { requestAnimationFrame(syncViewport); }, true);
  if (window.ResizeObserver) {
    var ro = new ResizeObserver(syncHeight);
    document.querySelectorAll(".ksheet--live .ksheet__panel").forEach(function (p) { ro.observe(p); });
  }
  mq.addEventListener("change", function () {
    if (!isMobile()) {
      closeAll();
      emit("kblsheetdesktop", "");
    }
    syncViewport();
  });
  syncViewport();

  window.KBLSheets = {
    open: open,
    close: close,
    closeLive: closeLive,
    closeAll: closeAll,
    isOpen: isOpen,
    hasLive: function () { return !!liveLayer(); },
    isMobile: isMobile,
    adopt: adopt,
    giveBack: giveBack
  };
})();
