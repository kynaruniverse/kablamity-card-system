/* Reusable mobile surfaces for Kablamity Card Studio. */
(function () {
  "use strict";

  var root = document.documentElement;
  var stack = [];
  var openers = {};
  var sequence = 0;

  function byId(id) { return document.getElementById(id); }
  function all(selector, host) { return [].slice.call((host || document).querySelectorAll(selector)); }
  function isOpen(surface) { return !!surface && surface.hasAttribute("data-open"); }
  function isLive(surface) { return !!surface && surface.classList.contains("kbl-sheet--live"); }

  function syncViewport() {
    var viewport = window.visualViewport;
    var visibleHeight = viewport ? viewport.height : (window.innerHeight || document.documentElement.clientHeight);
    root.style.setProperty("--kbl-visible-height", Math.max(180, visibleHeight || 0) + "px");
    var live = null;
    for (var i = stack.length - 1; i >= 0; i--) {
      var candidate = byId(stack[i]);
      if (isOpen(candidate) && isLive(candidate)) { live = candidate; break; }
    }
    var height = live ? live.querySelector(".kbl-sheet-panel").getBoundingClientRect().height : 0;
    root.style.setProperty("--kbl-sheet-height", Math.round(height) + "px");
    document.body.classList.toggle("kbl-sheet-open", !!live);
    document.body.classList.toggle("kbl-surface-lock", stack.some(function (id) {
      var surface = byId(id);
      return isOpen(surface) && !isLive(surface);
    }));
  }

  function create(id, type, title, bodyHtml) {
    var surface = byId(id);
    if (!surface) {
      surface = document.createElement("section");
      surface.id = id;
      surface.className = "kbl-sheet kbl-sheet--" + type;
      surface.setAttribute("aria-hidden", "true");
      surface.setAttribute("inert", "");
      surface.innerHTML =
        '<div class="kbl-sheet-scrim" data-sheet-close></div>' +
        '<div class="kbl-sheet-panel" role="dialog" tabindex="-1" aria-modal="' + (type === "live" ? "false" : "true") + '">' +
          '<header class="kbl-sheet-head"><span class="kbl-sheet-grab" aria-hidden="true"></span><h2></h2><button type="button" class="kbl-sheet-done" data-sheet-close>Done</button></header>' +
          '<div class="kbl-sheet-body"></div>' +
        '</div>';
      document.body.appendChild(surface);
      bindSurface(surface);
    }
    surface.querySelector(".kbl-sheet-head h2").textContent = title || "Kablamity";
    surface.querySelector(".kbl-sheet-body").innerHTML = bodyHtml || "";
    surface.querySelector(".kbl-sheet-panel").setAttribute("aria-label", title || "Kablamity");
    return surface;
  }

  function bindSurface(surface) {
    var head = surface.querySelector(".kbl-sheet-head");
    if (!head || head.dataset.bound) return;
    head.dataset.bound = "1";
    var start = null;
    head.addEventListener("pointerdown", function (event) {
      if (event.pointerType !== "touch" || !event.isPrimary) return;
      start = { y: event.clientY, id: event.pointerId };
    }, { passive: true });
    head.addEventListener("pointerup", function (event) {
      if (!start || event.pointerId !== start.id) return;
      var distance = event.clientY - start.y;
      start = null;
      if (distance > 64) close(surface.id);
    }, { passive: true });
    head.addEventListener("pointercancel", function () { start = null; }, { passive: true });
  }

  function open(id, opener) {
    var surface = byId(id);
    if (!surface) return null;
    if (isLive(surface)) {
      stack.slice().forEach(function (otherId) {
        var other = byId(otherId);
        if (isLive(other) && isOpen(other)) close(otherId, true);
      });
    }
    if (isOpen(surface)) return surface;
    openers[id] = opener || document.activeElement;
    surface.removeAttribute("inert");
    surface.setAttribute("aria-hidden", "false");
    surface.setAttribute("data-open", "");
    stack.push(id);
    history.pushState({ kblSheet: id }, "");
    syncViewport();
    window.requestAnimationFrame(function () {
      var panel = surface.querySelector(".kbl-sheet-panel");
      if (panel) panel.focus({ preventScroll: true });
    });
    return surface;
  }

  function close(id, fromPop) {
    var surface = byId(id);
    if (!isOpen(surface)) return;
    surface.removeAttribute("data-open");
    surface.setAttribute("aria-hidden", "true");
    surface.setAttribute("inert", "");
    stack = stack.filter(function (item) { return item !== id; });
    syncViewport();
    if (!fromPop && history.state && history.state.kblSheet === id) history.back();
    var opener = openers[id];
    if (opener && opener.focus) opener.focus({ preventScroll: true });
  }

  function closeTop(fromPop) {
    var id = stack[stack.length - 1];
    if (id) close(id, fromPop);
  }

  function openPage(id, title, bodyHtml, opener) {
    return open(create(id, "page", title, bodyHtml).id, opener);
  }

  function openAction(id, title, bodyHtml, opener) {
    return open(create(id, "action", title, bodyHtml).id, opener);
  }

  function openLive(id, title, bodyHtml, opener) {
    return open(create(id, "live", title, bodyHtml).id, opener);
  }

  window.addEventListener("popstate", function () {
    if (stack.length) closeTop(true);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && stack.length) {
      event.preventDefault();
      closeTop(false);
    }
  });

  document.addEventListener("click", function (event) {
    var closeButton = event.target.closest("[data-sheet-close]");
    if (closeButton) {
      var surface = closeButton.closest(".kbl-sheet");
      if (surface) close(surface.id);
    }
    var opener = event.target.closest("[data-sheet-open]");
    if (opener) open(opener.dataset.sheetOpen, opener);
  });

  if (window.visualViewport) window.visualViewport.addEventListener("resize", syncViewport, { passive: true });
  window.addEventListener("resize", syncViewport, { passive: true });
  window.addEventListener("orientationchange", syncViewport, { passive: true });
  syncViewport();

  window.KBLSheets = {
    create: create,
    open: open,
    close: close,
    closeTop: closeTop,
    openPage: openPage,
    openAction: openAction,
    openLive: openLive,
    isOpen: function (id) { return isOpen(byId(id)); }
  };
})();
