/* Bright redesign wiring: Save in the top bar, pager and undo/redo under the card, icon tabs — ES module (B3 Phase 4). */
import { S } from "./app.js";

var svg = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; };
var ICON = {
  artwork: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  details: '<path d="M5 6h14M5 12h14M5 18h9"/>',
  stats: '<path d="M6 20V10M12 20V4M18 20V14"/>',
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

/* ---- light / dark switch (saved on this phone) ---- */
var saved = "light";
try { saved = localStorage.getItem("kbl_look_mode") || "light"; } catch (e) {}
function setUi(mode) {
  document.body.dataset.ui = mode;
  try { localStorage.setItem("kbl_look_mode", mode); } catch (e) {}
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = mode === "dark" ? "#0b0d11" : "#f2f5fa";
  document.querySelectorAll("#rd-ui button").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.ui === mode)); });
}
setUi(saved);
function addSwitch() {
  var menu = document.getElementById("studio-mobile-menu");
  if (!menu || menu.querySelector("#rd-ui")) return;
  var row = document.createElement("div");
  row.id = "rd-ui"; row.setAttribute("role", "group"); row.setAttribute("aria-label", "App look");
  row.innerHTML = '<button type="button" data-ui="light">Light</button><button type="button" data-ui="dark">Dark</button>';
  row.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) setUi(b.dataset.ui); });
  menu.appendChild(row); setUi(document.body.dataset.ui);
}

/* ---- tap the art to edit it; tap a stat/title to edit that (handled by studio.js) ---- */
var down = null;
document.addEventListener("pointerdown", function (e) { down = { x: e.clientX, y: e.clientY, t: Date.now(), art: !!e.target.closest("#stage .artl") }; }, true);
document.addEventListener("pointerup", function (e) {
  if (!down || !down.art || document.body.dataset.workspaceView !== "design") return;
  var moved = Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y), quick = Date.now() - down.t < 350;
  if (e.target.closest("[data-studio-field]") || moved > 8 || !quick) return;
  var nav = document.querySelector('[data-design-section="artwork"]');
  if (nav && nav.getAttribute("aria-pressed") !== "true") nav.click();
}, true);

/* ---- sliders: double-tap to reset ---- */
var DEFAULTS = { f_px: 50, f_py: 35, f_int: 75 }, lastTap = { id: "", t: 0 };
document.addEventListener("pointerup", function (e) {
  var el = e.target.closest && e.target.closest('#tp input[type="range"]');
  if (!el || !(el.id in DEFAULTS)) return;
  var now = Date.now();
  if (lastTap.id === el.id && now - lastTap.t < 350) {
    el.value = DEFAULTS[el.id]; el.dispatchEvent(new Event("input", { bubbles: true })); lastTap.t = 0;
  } else lastTap = { id: el.id, t: now };
}, true);

/* ---- bar above the keyboard ---- */
var bar = document.createElement("div");
bar.id = "rd-kb"; bar.hidden = true; bar.setAttribute("role", "toolbar"); bar.setAttribute("aria-label", "Text tools");
bar.innerHTML = ["Prev", "Next", "\u2022", "\u2014", "+", "\u2212", "\u2192", "Done"].map(function (t) {
  return '<button type="button" data-k="' + t + '">' + t + "</button>";
}).join("");
document.body.appendChild(bar);
var field = null;
var typing = function (el) { return el && el.matches && el.matches('#tp input:not([type=range]):not([type=checkbox]):not([type=file]), #tp textarea'); };
function place() {
  var v = window.visualViewport;
  bar.style.bottom = v ? Math.max(0, window.innerHeight - v.height - v.offsetTop) + "px" : "0px";
}
document.addEventListener("focusin", function (e) { if (typing(e.target)) { field = e.target; bar.hidden = false; place(); } });
document.addEventListener("focusout", function () { setTimeout(function () { if (!typing(document.activeElement)) bar.hidden = true; }, 120); });
if (window.visualViewport) { window.visualViewport.addEventListener("resize", place); window.visualViewport.addEventListener("scroll", place); }
bar.addEventListener("pointerdown", function (e) { e.preventDefault(); });
bar.addEventListener("click", function (e) {
  var b = e.target.closest("button"); if (!b || !field) return;
  var k = b.dataset.k;
  if (k === "Done") { field.blur(); bar.hidden = true; return; }
  if (k === "Prev" || k === "Next") {
    var all = [].filter.call(document.querySelectorAll("#tp input, #tp textarea"), typing);
    var n = all[all.indexOf(field) + (k === "Next" ? 1 : -1)]; if (n) n.focus(); return;
  }
  if (field.type === "number") return;
  field.setRangeText(k, field.selectionStart, field.selectionEnd, "end");
  field.dispatchEvent(new Event("input", { bubbles: true }));
});
new MutationObserver(addSwitch).observe(document.body, { childList: true, subtree: true });
addSwitch();
