/* Kablamity Card Creator Studio layer
   Scope: deck builder and card-production tooling only. No game runtime. */
(function () {
  "use strict";

  var root = document.documentElement;
  var body = document.body;
  var md = document.getElementById("md");
  var dock = document.getElementById("dock");
  var panel = document.getElementById("panel");
  var stage = document.getElementById("stage");
  var bar = document.getElementById("labbar");
  var originalRender = window.renderCard;
  var originalBuild = window.buildEditor;
  var originalSave = window.save;
  var originalLoad = window.loadImg;
  var galleryState = { query: "", type: "all", rar: "all", art: "all" };
  var theme = localStorage.getItem("kbl_workspace_theme") || "default";
  var gesture = null;
  var saveTimer = null;
  var statusText = "Saved locally";

  var THEMES = {
    default: { n: "Studio Light", c: "#f0ebf5" },
    cyber: { n: "Cyber Neon", c: "#100824" },
    ocean: { n: "Ocean Drive", c: "#06212a" },
    gunmetal: { n: "Gunmetal Dark", c: "#11151d" }
  };

  function q(s, r) { return (r || document).querySelector(s); }
  function qa(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function esc(v) { return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]; }); }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function slug(v) { return String(v || "card").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "card"; }
  function current() { return window.cc ? window.cc() : S.cards[S.sel]; }
  function setStatus(t, kind) {
    statusText = t;
    var nodes = qa("[data-studio-status]");
    nodes.forEach(function (n) { n.textContent = t; n.dataset.state = kind || "saved"; });
  }
  function commit(message) {
    if (typeof originalSave === "function") originalSave();
    setStatus(message || "Saved locally", message ? "saving" : "saved");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () { setStatus("Saved locally", "saved"); }, 650);
  }
  function selectCard(i) {
    i = Math.max(0, Math.min(+i || 0, S.cards.length - 1));
    S.sel = i;
    commit();
    if (typeof window.renderAll === "function") window.renderAll();
    closeModal();
  }

  function applyTheme(next) {
    theme = next || "default";
    body.dataset.workspaceTheme = theme;
    localStorage.setItem("kbl_workspace_theme", theme);
    qa("[data-studio-theme]").forEach(function (x) { x.value = theme; });
  }

  function readiness(c) {
    var problems = [];
    if (!c.name) problems.push("name");
    if (!c.no) problems.push("number");
    if (!c.type) problems.push("type");
    if (!c.rar) problems.push("rarity");
    if (!c.img && (!c.art || c.art === "None")) problems.push("artwork");
    if (!c.spn && !c.spt) problems.push("ability");
    if (window.crew && crew(c.type) && (!c.st || c.st.some(function (x) { return x[1] == null || x[1] === ""; }))) problems.push("stats");
    return { ok: problems.length === 0, problems: problems };
  }

  function setStats() {
    var cards = S.cards || [];
    var ready = cards.filter(function (c) { return readiness(c).ok; }).length;
    var art = cards.filter(function (c) { return c.img || (c.art && c.art !== "None"); }).length;
    var abilities = cards.filter(function (c) { return c.spn || c.spt; }).length;
    var numbers = {};
    cards.forEach(function (c) { numbers[c.no] = (numbers[c.no] || 0) + 1; });
    var duplicateNumbers = Object.keys(numbers).filter(function (n) { return numbers[n] > 1; }).length;
    return { total: cards.length, ready: ready, art: art, abilities: abilities, duplicateNumbers: duplicateNumbers };
  }

  function identity() {
    var c = current();
    var host = q("#studio-identity");
    if (!host || !c) return;
    host.innerHTML = '<strong>' + esc(c.name || "Untitled card") + '</strong><span>' + esc((TY[c.type] && TY[c.type].l) || c.type) + ' · ' + esc((R[c.rar] && R[c.rar].n) || c.rar) + ' · Card ' + esc(c.no) + '/' + esc(S.total) + '</span><em data-studio-status data-state="saved">' + esc(statusText) + '</em>';
  }

  function addShell() {
    if (q("#studio-tools")) return;
    var identityNode = document.createElement("div");
    identityNode.id = "studio-identity";
    panel.insertBefore(identityNode, bar);
    var tools = document.createElement("section");
    tools.id = "studio-tools";
    tools.setAttribute("aria-label", "Studio tools");
    tools.innerHTML = '<div class="studio-tool-row"><button type="button" data-studio="gallery">Deck gallery</button><button type="button" data-studio="dashboard">Set readiness</button><button type="button" data-studio="capture">Capture mode</button><button type="button" data-studio="light">Studio light</button><button type="button" data-studio="compare">Compare effects</button><button type="button" data-studio="zip">Export set ZIP</button><label class="studio-theme">Workspace <select data-studio-theme>' + Object.keys(THEMES).map(function (k) { return '<option value="' + k + '">' + THEMES[k].n + '</option>'; }).join("") + '</select></label></div><div class="studio-status" data-studio-status data-state="saved">Saved locally</div>';
    panel.insertBefore(tools, bar.nextSibling);
    applyTheme(theme);
    var mobile = document.createElement("nav");
    mobile.id = "studio-mobile-actions";
    mobile.innerHTML = '<button data-studio="prev">Prev</button><button data-studio="duplicate">Duplicate</button><button data-studio="save">Save</button><button data-studio="export">Export</button><button data-studio="gallery">Gallery</button>';
    panel.appendChild(mobile);

    tools.addEventListener("click", toolClick);
    mobile.addEventListener("click", toolClick);
    tools.addEventListener("change", function (e) { if (e.target.matches("[data-studio-theme]")) applyTheme(e.target.value); });
  }

  function toolClick(e) {
    var b = e.target.closest("[data-studio]");
    if (!b) return;
    var action = b.dataset.studio;
    if (action === "gallery") showGallery();
    else if (action === "dashboard") showDashboard();
    else if (action === "capture") captureMode(true);
    else if (action === "light") showLightJoystick();
    else if (action === "compare") compareEffects();
    else if (action === "zip") exportZip();
    else if (action === "prev") { if (S.sel > 0) selectCard(S.sel - 1); }
    else if (action === "duplicate") { var d = clone(current()); S.cards.splice(S.sel + 1, 0, d); S.sel++; commit(); renderAll(); }
    else if (action === "save") commit();
    else if (action === "export" && typeof window.exportPng === "function") window.exportPng();
  }

  function renderGallery() {
    var host = q("#studio-gallery-grid");
    if (!host) return;
    var query = galleryState.query.toLowerCase();
    var cards = S.cards.map(function (c, i) { return { c: c, i: i }; }).filter(function (x) {
      var c = x.c;
      return (!query || (c.name + " " + c.no + " " + c.tags).toLowerCase().indexOf(query) >= 0) &&
        (galleryState.type === "all" || c.type === galleryState.type) &&
        (galleryState.rar === "all" || c.rar === galleryState.rar) &&
        (galleryState.art === "all" || (galleryState.art === "ready" ? !!c.img || c.art !== "None" : !c.img && (!c.art || c.art === "None")));
    });
    host.innerHTML = cards.map(function (x) {
      var c = x.c, rd = readiness(c), skin = TY[c.type] ? SK[TY[c.type].k] : SK.neon;
      var bg = c.img ? 'background-image:url(' + c.img + ')' : 'background:linear-gradient(145deg,' + skin.s1 + ',' + skin.s3 + ')';
      return '<article class="studio-card-item ' + (x.i === S.sel ? "selected" : "") + '" data-card-index="' + x.i + '"><button class="studio-thumb" style="--thumb-ac:' + skin.ac + '"><span class="studio-mini" style="' + bg + '"><b>' + esc(c.cost == null ? "" : c.cost) + '</b><strong>' + esc(c.name) + '</strong><small>' + esc((TY[c.type] && TY[c.type].l) || c.type) + ' · ' + esc((R[c.rar] && R[c.rar].n) || c.rar) + '</small></span><i>' + esc(c.no) + ' · ' + (rd.ok ? 'Ready' : rd.problems.join(", ")) + '</i></button><div class="studio-card-actions"><button type="button" data-gallery-action="up" title="Move card earlier">↑</button><button type="button" data-gallery-action="down" title="Move card later">↓</button><button type="button" data-gallery-action="duplicate" title="Duplicate card">＋</button><button type="button" data-gallery-action="delete" title="Delete card">×</button></div></article>';
    }).join("") || '<p class="studio-empty">No cards match these filters.</p>';
    q("#studio-count").textContent = cards.length + " shown / " + S.cards.length + " total";
  }

  function galleryControls() {
    return '<div class="studio-gallery-controls"><input id="studio-search" placeholder="Search name, number, or tag" value="' + esc(galleryState.query) + '"><select id="studio-type"><option value="all">All types</option>' + Object.keys(TY).map(function (k) { return '<option value="' + k + '">' + TY[k].l + '</option>'; }).join("") + '</select><select id="studio-rar"><option value="all">All rarities</option>' + Object.keys(R).map(function (k) { return '<option value="' + k + '">' + R[k].n + '</option>'; }).join("") + '</select><select id="studio-art"><option value="all">All artwork</option><option value="ready">Artwork ready</option><option value="missing">Artwork needed</option></select><span id="studio-count"></span></div>';
  }

  function showGallery() {
    md.hidden = false;
    md.innerHTML = '<div class="mb studio-modal studio-gallery-modal"><button class="studio-close" data-close>Close</button><h2>Deck gallery</h2><p>Manage the card set as a visual production library. Select a card to edit it.</p>' + galleryControls() + '<div id="studio-dropzone">Drop multiple images here to assign them in visible-card order</div><div id="studio-gallery-grid"></div></div>';
    var box = q(".studio-gallery-modal");
    box.addEventListener("click", function (e) {
      if (e.target.matches("[data-close]")) return closeModal();
      var item = e.target.closest("[data-card-index]");
      if (!item) return;
      var action = e.target.closest("[data-gallery-action]");
      if (action) return galleryAction(action.dataset.galleryAction, +item.dataset.cardIndex);
      if (e.target.closest(".studio-thumb")) selectCard(item.dataset.cardIndex);
    });
    ["studio-search", "studio-type", "studio-rar", "studio-art"].forEach(function (id) { q("#" + id).addEventListener("input", function (e) { if (id === "studio-search") galleryState.query = e.target.value; else if (id === "studio-type") galleryState.type = e.target.value; else if (id === "studio-rar") galleryState.rar = e.target.value; else galleryState.art = e.target.value; renderGallery(); }); });
    var drop = q("#studio-dropzone");
    drop.addEventListener("dragover", function (e) { e.preventDefault(); drop.classList.add("over"); });
    drop.addEventListener("dragleave", function () { drop.classList.remove("over"); });
    drop.addEventListener("drop", function (e) { e.preventDefault(); drop.classList.remove("over"); bulkImages([].slice.call(e.dataTransfer.files)); });
    renderGallery();
  }

  function galleryAction(action, index) {
    if (index < 0 || index >= S.cards.length) return;
    if (action === "duplicate") {
      S.cards.splice(index + 1, 0, clone(S.cards[index]));
      S.sel = index + 1;
      commit("Duplicating card…");
    } else if (action === "delete") {
      if (S.cards.length < 2) return setStatus("Keep at least one card", "error");
      S.cards.splice(index, 1);
      S.sel = Math.max(0, Math.min(S.sel === index ? index - 1 : S.sel, S.cards.length - 1));
      commit("Deleting card…");
    } else if (action === "up" || action === "down") {
      var next = action === "up" ? index - 1 : index + 1;
      if (next < 0 || next >= S.cards.length) return;
      var moved = S.cards.splice(index, 1)[0];
      S.cards.splice(next, 0, moved);
      if (S.sel === index) S.sel = next;
      else if (S.sel === next) S.sel = index;
      commit("Reordering cards…");
    }
    renderAll();
    renderGallery();
  }

  function closeModal() { md.hidden = true; md.innerHTML = ""; }

  function showDashboard() {
    var s = setStats();
    md.hidden = false;
    md.innerHTML = '<div class="mb studio-modal"><button class="studio-close" data-close>Close</button><h2>Set readiness</h2><p>Production status for the current deck-builder set.</p><div class="studio-metrics"><div><b>' + s.ready + '/' + s.total + '</b><span>cards ready</span></div><div><b>' + s.art + '/' + s.total + '</b><span>artwork ready</span></div><div><b>' + s.abilities + '/' + s.total + '</b><span>abilities drafted</span></div><div><b>' + s.duplicateNumbers + '</b><span>duplicate numbers</span></div></div><div class="studio-checklist">' + S.cards.map(function (c, i) { var r = readiness(c); return '<button data-card-index="' + i + '"><strong>' + esc(c.no) + ' · ' + esc(c.name) + '</strong><span class="' + (r.ok ? 'ok' : 'warn') + '">' + (r.ok ? 'Ready' : r.problems.join(" · ")) + '</span></button>'; }).join("") + '</div></div>';
    var box = q(".studio-modal");
    box.addEventListener("click", function (e) { if (e.target.matches("[data-close]")) closeModal(); var b = e.target.closest("[data-card-index]"); if (b) selectCard(b.dataset.cardIndex); });
  }

  function captureMode(on) {
    body.classList.toggle("studio-capture", on);
    if (on) {
      if (!q("#studio-capture-bar")) { var c = document.createElement("div"); c.id = "studio-capture-bar"; c.innerHTML = '<span>Capture mode</span><button data-studio-capture="freeze">Freeze effects</button><button data-studio-capture="bleed">Print bleed</button><button data-studio-capture="front">Front</button><button data-studio-capture="back">Back</button><button data-studio-capture="close">Close</button>'; body.appendChild(c); c.addEventListener("click", function (e) { var a = e.target.dataset.studioCapture; if (a === "close") captureMode(false); if (a === "freeze") body.classList.toggle("studio-frozen"); if (a === "bleed") body.classList.toggle("studio-bleed"); if (a === "back") { var b = q("#b_back"); if (b && b.textContent === "Show back") b.click(); } if (a === "front") { var b2 = q("#b_back"); if (b2 && b2.textContent === "Show front") b2.click(); } }); }
    } else { var x = q("#studio-capture-bar"); if (x) x.remove(); }
  }

  function showLightJoystick() {
    md.hidden = false;
    md.innerHTML = '<div class="mb studio-modal studio-light-modal"><button class="studio-close" data-close>Close</button><h2>Studio light</h2><p>Lock the foil highlight before capturing a card.</p><div id="studio-light-joystick"><i></i></div><button id="studio-light-reset">Reset light</button></div>';
    var dial = q("#studio-light-joystick"), knob = q("#studio-light-joystick i");
    function setLight(x, y) { x = Math.max(0, Math.min(1, x)); y = Math.max(0, Math.min(1, y)); if (window.tg) { tg.x = x; tg.y = y; } knob.style.left = (x * 100) + "%"; knob.style.top = (y * 100) + "%"; if (window.kick) kick(); }
    function move(e) { var r = dial.getBoundingClientRect(); setLight((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height); }
    dial.addEventListener("pointerdown", function (e) { dial.setPointerCapture(e.pointerId); move(e); dial.addEventListener("pointermove", move); });
    dial.addEventListener("pointerup", function () { dial.removeEventListener("pointermove", move); });
    q("#studio-light-reset").onclick = function () { setLight(.5, .5); };
    q("[data-close]", md).onclick = closeModal;
    setLight(window.tg ? tg.x : .5, window.tg ? tg.y : .5);
  }

  function decorateStage() {
    var w = q(".wrap", stage), d = current();
    if (!w || !d) return;
    w.style.setProperty("--studio-zoom", d.zoom || 1);
    var map = [[".title", "info", "f_name"], [".cost", "info", "f_cost"], [".bd", "stats", "f_sv0"], [".ar", "text", "f_spn"], [".at", "text", "f_spt"]];
    map.forEach(function (x) { var el = w.querySelector(x[0]); if (el) { el.dataset.studioTab = x[1]; el.dataset.studioField = x[2]; el.title = "Edit this field"; } });
    var art = w.querySelector(".artl");
    if (art && !art.dataset.studioBound) { art.dataset.studioBound = "1"; art.addEventListener("pointerdown", startArtGesture); art.addEventListener("wheel", zoomArt, { passive: false }); }
    var face = w.querySelector(".face"); if (face) face.dataset.studioZoom = d.zoom || 1;
  }

  function startArtGesture(e) {
    if (e.button !== 0) return;
    gesture = { x: e.clientX, y: e.clientY, pos: (current().pos || "50% 35%").split(" ").map(function (v) { return parseFloat(v) || 50; }), moved: false, target: e.currentTarget };
    e.currentTarget.setPointerCapture(e.pointerId);
    function move(ev) { if (!gesture) return; var dx = ev.clientX - gesture.x, dy = ev.clientY - gesture.y; if (Math.abs(dx) + Math.abs(dy) > 3) gesture.moved = true; var w = q(".wrap", stage); var rect = w.getBoundingClientRect(); var d = current(); d.pos = Math.max(0, Math.min(100, gesture.pos[0] - dx / rect.width * 100)) + "% " + Math.max(0, Math.min(100, gesture.pos[1] - dy / rect.height * 100)) + "%"; window.renderCard(); }
    function end() { if (gesture && gesture.moved) { commit("Saving artwork position…"); } gesture = null; e.currentTarget.removeEventListener("pointermove", move); e.currentTarget.removeEventListener("pointerup", end); }
    e.currentTarget.addEventListener("pointermove", move); e.currentTarget.addEventListener("pointerup", end); e.preventDefault();
  }

  function zoomArt(e) { e.preventDefault(); var d = current(); d.zoom = Math.max(.8, Math.min(2, (+d.zoom || 1) + (e.deltaY < 0 ? .05 : -.05))); window.renderCard(); commit("Saving artwork scale…"); }

  function focusField(e) {
    var el = e.target.closest("[data-studio-field]"); if (!el) return;
    e.stopPropagation(); var tabName = el.dataset.studioTab; var btn = q('[data-tab="' + tabName + '"]'); if (btn) btn.click(); setTimeout(function () { var f = document.getElementById(el.dataset.studioField); if (f) { f.focus(); f.scrollIntoView({ block: "center", behavior: "smooth" }); } }, 30);
  }

  function compareEffects() {
    var d = current(), before = stage.innerHTML, old = d.effect || "auto";
    if (!FX[old]) old = "auto";
    d.effect = old; window.renderCard(); var left = stage.innerHTML;
    d.effect = old === "geometric" ? "prism" : "geometric"; window.renderCard(); var right = stage.innerHTML;
    d.effect = old; stage.innerHTML = before;
    md.hidden = false;
    md.innerHTML = '<div class="mb studio-modal"><button class="studio-close" data-close>Close</button><h2>Effect comparison</h2><div class="studio-compare"><div><b>Current · ' + esc(FX[old].n) + '</b>' + left + '</div><div><b>Candidate · ' + esc(FX[d.effect].n) + '</b>' + right + '</div></div><p>Choose the candidate from the Look tab when you are ready to apply it.</p></div>';
    q("[data-close]", md).onclick = closeModal;
    decorateStage();
  }

  function fileData(file) { return new Promise(function (resolve, reject) { var fr = new FileReader(); fr.onerror = reject; fr.onload = function () { var im = new Image(); im.onerror = reject; im.onload = function () { var s = Math.min(1, 1000 / Math.max(im.naturalWidth, im.naturalHeight)); var c = document.createElement("canvas"); c.width = Math.round(im.naturalWidth * s); c.height = Math.round(im.naturalHeight * s); c.getContext("2d").drawImage(im, 0, 0, c.width, c.height); resolve({ data: c.toDataURL("image/jpeg", .82), fit: im.naturalWidth / im.naturalHeight > .9 ? 1 : 0 }); }; im.src = fr.result; }; fr.readAsDataURL(file); }); }
  function bulkImages(files) { var targets = S.cards.filter(function (c, i) { return !galleryState.query || (c.name + " " + c.no + " " + c.tags).toLowerCase().indexOf(galleryState.query.toLowerCase()) >= 0; }); Promise.all(files.filter(function (f) { return /^image\//.test(f.type); }).slice(0, targets.length).map(function (f, i) { return fileData(f).then(function (x) { targets[i].img = x.data; targets[i].fit = x.fit; targets[i].art = "Draft"; }); })).then(function () { commit("Saving imported artwork…"); renderAll(); showGallery(); }); }

  function download(blob, name) { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function crc32(buf) { var t = window.__kblCrc; if (!t) { t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1; t[n] = c >>> 0; } window.__kblCrc = t; } var c = 0xffffffff; for (var i = 0; i < buf.length; i++) c = t[(c ^ buf[i]) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0; }
  function u16(n) { return [n & 255, n >>> 8 & 255]; }
  function u32(n) { return [n & 255, n >>> 8 & 255, n >>> 16 & 255, n >>> 24 & 255]; }
  function zip(files) { var chunks = [], central = [], offset = 0; files.forEach(function (f) { var name = new TextEncoder().encode(f.name), data = f.data instanceof Uint8Array ? f.data : new TextEncoder().encode(f.data), crc = crc32(data); var local = new Uint8Array([80,75,3,4,20,0,0,0,0,0,0,0,0,0].concat(u32(crc), u32(data.length), u32(data.length), u16(name.length), [0,0]).concat([].slice.call(name), [].slice.call(data))); chunks.push(local); central.push(new Uint8Array([80,75,1,2,20,0,20,0,0,0,0,0,0,0,0,0].concat(u32(crc), u32(data.length), u32(data.length), u16(name.length), [0,0,0,0,0,0,0,0], [0,0,0,0], u32(offset), [].slice.call(name)))); offset += local.length; }); var csize = central.reduce(function (a, x) { return a + x.length; }, 0); var end = new Uint8Array([80,75,5,6,0,0,0,0].concat(u16(files.length), u16(files.length), u32(csize), u32(offset), [0,0])); return new Blob(chunks.concat(central).concat([end]), { type: "application/zip" }); }
  function exportZip() { if (typeof window.renderPng !== "function") { setStatus("PNG renderer unavailable", "error"); return; } var live = S.sel, files = [{ name: "kablamity-set.json", data: JSON.stringify({ cards: S.cards, total: S.total }, null, 2) }]; body.classList.add("studio-exporting"); setStatus("Rendering set…", "saving"); var next = function (i) { if (i >= S.cards.length) { S.sel = live; renderAll(); download(zip(files), "kablamity-set-" + new Date().toISOString().slice(0, 10) + ".zip"); body.classList.remove("studio-exporting"); setStatus("Set ZIP downloaded", "saved"); return; } S.sel = i; renderAll(); window.renderPng().then(function (blob) { files.push({ name: (slug(S.cards[i].no + "-" + S.cards[i].name) + ".png"), data: new Uint8Array(blob.arrayBuffer ? [] : []) }); return blob.arrayBuffer(); }).then(function (ab) { files[files.length - 1].data = new Uint8Array(ab); next(i + 1); }).catch(function () { next(i + 1); }); }; next(0); }

  function shortcuts(e) { var typing = e.target && (e.target.matches && e.target.matches("input,textarea,select,[contenteditable=true]")); if (typing) return; var mod = e.ctrlKey || e.metaKey; if (mod && e.key.toLowerCase() === "s") { e.preventDefault(); commit(); } else if (mod && e.key.toLowerCase() === "e") { e.preventDefault(); if (window.exportPng) window.exportPng(); } else if (e.key === "g") showGallery(); else if (e.key === "Escape") { closeModal(); captureMode(false); } else if (e.key === "ArrowRight" && S.sel < S.cards.length - 1) selectCard(S.sel + 1); else if (e.key === "ArrowLeft" && S.sel > 0) selectCard(S.sel - 1); }

  window.renderCard = function () { originalRender(); decorateStage(); identity(); };
  window.buildEditor = function () { originalBuild(); qa(".tabs [data-tab]").forEach(function (b) { b.textContent = ({ art: "Artwork", look: "Frame & effects", info: "Identity", stats: "Stats", text: "Ability", more: "Advanced" })[b.dataset.tab] || b.textContent; }); identity(); };
  window.save = function () { if (typeof originalSave === "function") originalSave.apply(this, arguments); setStatus("Saving…", "saving"); clearTimeout(saveTimer); saveTimer = setTimeout(function () { setStatus("Saved locally", "saved"); identity(); }, 500); };

  document.addEventListener("click", focusField, true);
  document.addEventListener("keydown", shortcuts);
  addShell();
  applyTheme(theme);
  window.addEventListener("resize", function () { identity(); });
  setTimeout(function () { identity(); decorateStage(); setStatus("Saved locally", "saved"); }, 0);
})();
