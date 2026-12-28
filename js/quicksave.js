/* Quick Save, plus Save / Discard / Cancel when leaving an edited card — ES module (B3 Phase 4). */
import { S } from "./app.js";
import { KBLStorage } from "./storage.js";

var base = null, pass = false;
var card = function () { return S.cards[S.sel]; };
var plain = function (o) { return JSON.stringify(o, function (k, v) { return k.charAt(0) === "_" || k === "activeVariant" ? undefined : v; }); };
var mark = function () { base = { id: card()._studioId, full: JSON.stringify(card()) }; };
var dirty = function () { return base && base.id === card()._studioId && plain(card()) !== plain(JSON.parse(base.full)); };
function toast(text, kind) {
  var t = document.createElement("div");
  t.className = "qs-toast";
  if (kind) t.dataset.kind = kind;
  t.setAttribute("role", "status");
  t.textContent = text;
  document.body.appendChild(t);
  setTimeout(function () { t.remove(); }, kind === "error" ? 3500 : 1800);
}
window.kblToast = toast;
function save(then) {
  if (window.kblStorageStatus) window.kblStorageStatus("Saved locally", "saving");
  KBLStorage.save(S).then(function () { mark(); toast("Checkpoint saved ✓"); if (window.kblStorageStatus) window.kblStorageStatus("Saved locally", "saved"); if (then) then(); })
    .catch(function (e) { toast("Not saved: " + e.message); if (window.kblStorageStatus) window.kblStorageStatus((e && e.message) || "Could not save", "error"); });
}
/* The baseline is the card as it was when you first touched it in Design. */
var inDesign = function () { return document.body.dataset.workspaceView === "design"; };
["pointerdown", "focusin"].forEach(function (type) {
  document.addEventListener(type, function () {
    if (inDesign() && (!base || base.id !== card()._studioId)) mark();
  }, true);
});
var history = document.querySelector(".studio-sheet-history");
if (history) {
  var b = document.createElement("button");
  b.type = "button"; b.className = "qs-btn"; b.textContent = "Save checkpoint";
  b.onclick = function () { save(); };
  history.appendChild(b);
  var st = document.createElement("span");
  st.className = "qs-status"; st.setAttribute("data-studio-status", ""); st.setAttribute("aria-live", "polite");
  st.dataset.state = "saved"; st.textContent = "Saved locally";
  history.appendChild(st);
}
document.addEventListener("click", function (event) {
  var go = event.target.closest('[data-ws-action="previous"],[data-ws-action="next"],[data-ws-action="back-cards"],button[data-workspace-view]:not([data-workspace-view="design"])');
  if (!go || pass || !inDesign() || !dirty()) return;
  var open = document.querySelector(".qs-ask"); if (open) open.remove();
  event.preventDefault(); event.stopImmediatePropagation();
  var ask = document.createElement("div");
  ask.className = "qs-ask"; ask.setAttribute("role", "alertdialog");
  ask.innerHTML = "<div>Save changes to this card?</div><button>Save</button><button>Discard</button><button>Cancel</button>";
  function leave() { base = null; pass = true; go.click(); pass = false; }
  var btn = ask.querySelectorAll("button");
  btn[0].onclick = function () { ask.remove(); save(leave); };
  btn[1].onclick = function () {
    ask.remove();
    var c = card();
    Object.keys(c).forEach(function (k) { delete c[k]; });
    Object.assign(c, JSON.parse(base.full));
    window.save(); window.renderAll(); leave();
  };
  btn[2].onclick = function () { ask.remove(); };
  document.body.appendChild(ask);
}, true);
