/* Bright redesign wiring: Save in the top bar, pager and undo/redo under the card, icon tabs. */
(function () {
  var svg = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; };
  var ICON = {
    artwork: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
    details: '<path d="M5 6h14M5 12h14M5 18h9"/>',
    effects: '<path d="M12 3l2.2 5.6L20 11l-5.8 2.4L12 19l-2.2-5.6L4 11l5.8-2.4z"/>'
  };
  function build() {
    var top = document.getElementById("studio-mobile-topbar"), save = document.querySelector(".qs-btn");
    var stage = document.getElementById("dock") && document.getElementById("dock").parentNode;
    if (!top || !save || !stage || document.getElementById("rd-bar")) return;
    var tools = top.querySelector('[data-ws-action="tools"]');
    top.insertBefore(save, tools);
    var bar = document.createElement("div");
    bar.id = "rd-bar";
    var count = document.createElement("span");
    count.setAttribute("aria-live", "polite");
    var pick = function (a) { return document.querySelector('[data-ws-action="' + a + '"]'); };
    [pick("previous"), pick("undo"), count, pick("redo"), pick("next")].forEach(function (n) { if (n) bar.appendChild(n); });
    stage.appendChild(bar);
    var refresh = function () { count.textContent = (S.sel + 1) + " of " + S.cards.length; };
    var render = window.renderCard;
    window.renderCard = function () { var out = render.apply(this, arguments); refresh(); return out; };
    refresh();
  }
  function icons() {
    document.querySelectorAll(".studio-design-sections button").forEach(function (b) {
      if (b.querySelector("svg") || !ICON[b.dataset.designSection]) return;
      var label = b.textContent.trim();
      b.innerHTML = svg(ICON[b.dataset.designSection]) + "<span>" + label + "</span>";
    });
  }
  function run() { build(); icons(); }
  run();
  new MutationObserver(run).observe(document.body, { childList: true, subtree: true });
})();
