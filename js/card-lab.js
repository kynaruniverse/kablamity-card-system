(function () {
  "use strict";

  var baseBuildEditor = window.buildEditor;
  var baseRenderCard = window.renderCard;
  var baseSave = window.save;
  var viewMode = "front";
  var compareBase = null;
  var applyPreview = null;
  var history = [];
  var historyIndex = -1;
  var historyBusy = false;
  var presets = [];
  var settings = { quality: "balanced", reducedMotion: false, highContrast: false };

  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }
  function stateSnapshot() {
    return { cards: clone(S.cards), sel: S.sel, total: S.total };
  }
  function restore(s) {
    S.cards = clone(s.cards);
    S.sel = Math.max(0, Math.min(s.sel, S.cards.length - 1));
    S.total = s.total;
    saveRaw();
    renderAll();
    syncLab();
  }
  function saveRaw() {
    baseSave.call(window);
  }
  function pushHistory() {
    if (historyBusy) return;
    var now = JSON.stringify(stateSnapshot());
    if (history[historyIndex] && JSON.stringify(history[historyIndex]) === now) return;
    history = history.slice(0, historyIndex + 1);
    history.push(stateSnapshot());
    if (history.length > 40) history.shift();
    historyIndex = history.length - 1;
    syncLab();
  }
  function setMessage(t) {
    var m = document.getElementById("msg");
    if (m) m.textContent = t || "";
    var lm = document.getElementById("lab-msg");
    if (lm) lm.textContent = t || "";
  }

  try {
    presets = JSON.parse(localStorage.getItem("kbl_effect_presets") || "[]");
    settings = Object.assign(settings, JSON.parse(localStorage.getItem("kbl_lab_settings") || "{}"));
  } catch (e) {}
  history = [stateSnapshot()];
  historyIndex = 0;

  window.save = function () {
    baseSave.call(window);
    pushHistory();
  };

  function renderCardWithLab() {
    baseRenderCard.call(window);
    var d = cc();
    var wrap = st.querySelector(".wrap");
    if (!wrap) return;
    wrap.style.setProperty("--fx-intensity", ((+d.intensity || 75) / 100).toFixed(2));
    wrap.style.setProperty("--quality", settings.quality);
    if (viewMode === "back") {
      var card = wrap.querySelector(".card");
      if (card) {
        card.classList.add("card-back");
        card.innerHTML = '<div class="back-face"><div class="back-mark">K</div><b>KABLAMITY</b><span>VICE CITY CARD SYSTEM</span><i>FAN-MADE · UNOFFICIAL</i></div>';
      }
    }
    document.body.classList.remove("quality-low", "quality-balanced", "quality-high");
    document.body.classList.add("quality-" + settings.quality);
    if (settings.reducedMotion) document.body.classList.add("reduce-motion");
    else document.body.classList.remove("reduce-motion");
  }
  window.renderCard = renderCardWithLab;

  function inputId(el) {
    var input = el.querySelector("input,select,textarea");
    return input ? input.id : "";
  }
  function sectionFor(el) {
    var id = inputId(el);
    if (/f_(name|type|cost|lim|sub|var|no|tags|art)$/.test(id)) return "identity";
    if (/f_(heat|sl|sv)/.test(id) || el.classList.contains("st3")) return "stats";
    if (/f_(spk|spn|spt|fl)/.test(id)) return "ability";
    if (/f_(pos|img|effect)/.test(id)) return "artwork";
    return "advanced";
  }
  function effectPreviewHtml(d) {
    return '<div class="effect-lab"><div class="effect-lab-head"><div><b>Effect preview lab</b><span>Try a finish without changing rarity.</span></div><span id="fx-readout">' + ((+d.intensity || 75)) + '% intensity</span></div><div class="effect-strip" id="effect-strip">' + Object.keys(FX).map(function (key) {
      var f = FX[key];
      var recommended = key === "auto" ? "All rarities" : (key === "geometric" || key === "chrome" ? "Legendary / Epic" : key === "ember" || key === "busted" ? "Heat / Event" : "Rare / Epic");
      return '<button type="button" class="effect-chip' + (key === (d.effect || "auto") ? " on" : "") + '" data-fx="' + key + '"><span class="fx-swatch fx-' + key + '"></span><b>' + esc(f.n) + '</b><small>' + esc(f.d) + '</small><i>' + recommended + '</i></button>';
    }).join("") + '</div></div>';
  }
  function decorateEditor() {
    var ed = document.getElementById("ed");
    if (!ed) return;
    var quick = ed.querySelector(".quick-hub");
    if (quick) {
      var d = cc();
      var row = quick.querySelector(".quick-row:last-child");
      if (row) {
        row.insertAdjacentHTML("beforeend", '<div class="quick-field intensity-field"><label>Effect intensity <output id="intensity-out">' + (+d.intensity || 75) + '%</output><input id="f_intensity" type="range" min="0" max="100" step="5" value="' + (+d.intensity || 75) + '"></label></div>');
      }
      quick.insertAdjacentHTML("beforeend", effectPreviewHtml(d));
      var effects = quick.querySelectorAll("[data-fx]");
      effects.forEach(function (b) { b.onclick = function () { applyEffect(b.getAttribute("data-fx")); }; });
      var intensity = document.getElementById("f_intensity");
      if (intensity) intensity.oninput = function () { d.intensity = +this.value; document.getElementById("intensity-out").textContent = this.value + "%"; var out = document.getElementById("fx-readout"); if (out) out.textContent = this.value + "% intensity"; save(); renderCard(); };
    }
    var children = Array.prototype.slice.call(ed.children);
    var keep = children.filter(function (x) { return x.classList.contains("quick-hub") || x.classList.contains("editor-divider"); });
    var tabs = document.createElement("div");
    tabs.className = "editor-tabs";
    var panels = {};
    ["identity", "stats", "ability", "artwork", "advanced"].forEach(function (name, i) {
      var tab = document.createElement("button");
      tab.type = "button"; tab.textContent = name[0].toUpperCase() + name.slice(1); tab.setAttribute("aria-selected", i === 0 ? "true" : "false"); tab.dataset.tab = name;
      tabs.appendChild(tab);
      var panel = document.createElement("div"); panel.className = "editor-panel" + (i === 0 ? " active" : ""); panel.dataset.panel = name; panels[name] = panel;
      tab.onclick = function () { tabs.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-selected", "false"); }); tab.setAttribute("aria-selected", "true"); Object.keys(panels).forEach(function (x) { panels[x].classList.toggle("active", x === name); }); };
    });
    children.forEach(function (el) {
      if (keep.indexOf(el) >= 0) return;
      var s = sectionFor(el);
      if (panels[s]) panels[s].appendChild(el);
    });
    ed.innerHTML = "";
    keep.forEach(function (x) { ed.appendChild(x); });
    ed.appendChild(tabs);
    Object.keys(panels).forEach(function (x) { ed.appendChild(panels[x]); });
    var advanced = panels.advanced;
    advanced.insertAdjacentHTML("afterbegin", '<div class="advanced-tools full"><b>Batch effect test</b><div class="batch-row"><select id="apply_rarity">' + Object.keys(R).map(function (x) { return '<option value="' + x + '">' + R[x].n + '</option>'; }).join("") + '</select><select id="apply_effect">' + Object.keys(FX).map(function (x) { return '<option value="' + x + '">' + FX[x].n + '</option>'; }).join("") + '</select><button type="button" id="b_apply_rarity">Preview on rarity</button></div><div class="batch-row"><button type="button" id="b_compare">Before / after</button><button type="button" id="b_back">Show card back</button><button type="button" id="b_full">Fullscreen preview</button></div><div id="batch-msg" class="msg"></div><div id="readiness" class="ready-panel"></div></div>');
    bindLabEditor();
    renderReadiness();
  }
  function bindLabEditor() {
    var d = cc();
    var a = document.getElementById("b_apply_rarity");
    if (a) a.onclick = function () { previewRarity(document.getElementById("apply_rarity").value, document.getElementById("apply_effect").value); };
    var c = document.getElementById("b_compare"); if (c) c.onclick = showComparison;
    var b = document.getElementById("b_back"); if (b) b.onclick = function () { viewMode = viewMode === "front" ? "back" : "front"; renderCard(); this.textContent = viewMode === "back" ? "Show card front" : "Show card back"; };
    var f = document.getElementById("b_full"); if (f) f.onclick = function () { document.body.classList.toggle("preview-fullscreen"); this.textContent = document.body.classList.contains("preview-fullscreen") ? "Exit fullscreen" : "Fullscreen preview"; };
    var p = document.getElementById("preset_select"); if (p) p.onchange = function () { if (presets[this.value]) { cc().effect = presets[this.value].effect; cc().intensity = presets[this.value].intensity; save(); renderAll(); } };
  }
  function applyEffect(key) { cc().effect = key; save(); renderCard(); document.querySelectorAll(".effect-chip").forEach(function (x) { x.classList.toggle("on", x.dataset.fx === key); }); }
  function previewRarity(rarity, effect) {
    if (applyPreview) cancelPreview();
    applyPreview = stateSnapshot();
    S.cards.forEach(function (c) { if (c.rar === rarity) c.effect = effect; });
    renderAll();
    var box = document.getElementById("batch-msg");
    if (box) box.innerHTML = 'Previewing <b>' + esc(FX[effect].n) + '</b> on ' + esc(R[rarity].n) + ' cards. <button type="button" id="b_confirm_apply">Keep changes</button> <button type="button" id="b_cancel_apply">Undo preview</button>';
    document.getElementById("b_confirm_apply").onclick = function () { applyPreview = null; pushHistory(); setMessage("Batch effect applied"); renderAll(); };
    document.getElementById("b_cancel_apply").onclick = cancelPreview;
  }
  function cancelPreview() { if (!applyPreview) return; var snap = applyPreview; applyPreview = null; restore(snap); }
  function showComparison() {
    var m = document.getElementById("md");
    var current = st.innerHTML;
    var before = compareBase || (historyIndex > 0 ? history[historyIndex - 1] : history[historyIndex]);
    var live = stateSnapshot();
    historyBusy = true;
    if (before) { restoreWithoutRender(before); baseRenderCard.call(window); var left = st.innerHTML; restoreWithoutRender(live); }
    st.innerHTML = current;
    historyBusy = false;
    m.innerHTML = '<div class="mb compare-modal"><h3>Before / after</h3><div class="compare-grid"><div><b>Before</b><div class="compare-card">' + (left || current) + '</div></div><div><b>After</b><div class="compare-card">' + current + '</div></div></div><p>Tap outside to close.</p></div>'; m.hidden = false;
  }
  function restoreWithoutRender(s) { S.cards = clone(s.cards); S.sel = s.sel; S.total = s.total; }
  function renderReadiness() {
    var d = cc();
    var checks = [ ["Card name", !!d.name], ["Rarity selected", !!d.rar], ["Card number", !!d.no], ["Ability text", !!(d.spn || d.spt)], ["Artwork", !!d.img], ["Tags", !!d.tags] ];
    var panel = document.getElementById("readiness"); if (!panel) return;
    panel.innerHTML = '<b>Card readiness</b>' + checks.map(function (x) { return '<span class="ready-' + (x[1] ? "yes" : "no") + '">' + (x[1] ? "✓" : "○") + ' ' + x[0] + '</span>'; }).join("");
  }
  function syncLab() { renderReadiness(); var u = document.getElementById("undo-lab"); var r = document.getElementById("redo-lab"); if (u) u.disabled = historyIndex <= 0; if (r) r.disabled = historyIndex >= history.length - 1; }
  function undo() { if (historyIndex <= 0) return; historyIndex--; historyBusy = true; restore(history[historyIndex]); historyBusy = false; }
  function redo() { if (historyIndex >= history.length - 1) return; historyIndex++; historyBusy = true; restore(history[historyIndex]); historyBusy = false; }
  function addTopLab() {
    var host = document.getElementById("labbar");
    if (!host) return;
    host.innerHTML = '<div class="labbar-title"><b>Card Lab</b><span id="lab-msg">Ready</span></div><div class="labbar-actions"><button type="button" id="undo-lab" style="--b:#888">Undo</button><button type="button" id="redo-lab" style="--b:#888">Redo</button><label>Quality <select id="quality-lab"><option value="low">Low</option><option value="balanced">Balanced</option><option value="high">High</option></select></label><label><input type="checkbox" id="motion-lab"> Reduced motion</label><label><input type="checkbox" id="contrast-lab"> High contrast</label></div><div class="preset-row"><label>Saved effect preset <select id="preset_select"><option value="">Choose preset</option>' + presets.map(function (p, i) { return '<option value="' + i + '">' + esc(p.name) + '</option>'; }).join("") + '</select></label><button type="button" id="save-preset" style="--b:#4ff0ff">Save current effect as preset</button></div>';
    document.getElementById("quality-lab").value = settings.quality;
    document.getElementById("motion-lab").checked = settings.reducedMotion;
    document.getElementById("contrast-lab").checked = settings.highContrast;
    document.getElementById("undo-lab").onclick = undo; document.getElementById("redo-lab").onclick = redo;
    document.getElementById("quality-lab").onchange = function () { settings.quality = this.value; localStorage.setItem("kbl_lab_settings", JSON.stringify(settings)); renderCard(); };
    document.getElementById("motion-lab").onchange = function () { settings.reducedMotion = this.checked; localStorage.setItem("kbl_lab_settings", JSON.stringify(settings)); renderCard(); };
    document.getElementById("contrast-lab").onchange = function () { settings.highContrast = this.checked; document.body.classList.toggle("high-contrast", this.checked); localStorage.setItem("kbl_lab_settings", JSON.stringify(settings)); };
    document.getElementById("save-preset").onclick = function () { var name = prompt("Preset name", FX[cc().effect || "auto"].n); if (!name) return; presets.push({ name: name, effect: cc().effect || "auto", intensity: +cc().intensity || 75 }); localStorage.setItem("kbl_effect_presets", JSON.stringify(presets)); addTopLab(); buildEditor(); setMessage("Preset saved"); };
    document.body.classList.toggle("high-contrast", settings.highContrast);
    syncLab();
  }
  window.buildEditor = function () { baseBuildEditor.call(window); decorateEditor(); };

  var oldRenderAll = window.renderAll;
  window.renderAll = function () { oldRenderAll.call(window); };
  addTopLab();
  renderAll();
  syncLab();
})();
