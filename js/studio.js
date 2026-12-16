/* Kablamity Card Creator Studio layer
   Scope: artwork/card-design evaluation and card-production tooling only. No game runtime. */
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
  var galleryState = { query: "", type: "all", rar: "all", art: "all", sort: "order", selected: {}, texture: "holo-rainbow" };
  var theme = localStorage.getItem("kbl_workspace_theme") || "default";
  var gesture = null;
  var saveTimer = null;
  var statusText = "Saved locally";
  var MAX_IMAGE_BYTES = 20 * 1024 * 1024;
  var MAX_IMAGE_PIXELS = 40000000;

  function newCardId() {
    return "kbl-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
  }
  function ensureCardIds() {
    var seen = {};
    (S.cards || []).forEach(function (card) {
      if (!card._studioId || seen[card._studioId]) card._studioId = newCardId();
      seen[card._studioId] = true;
    });
  }
  function assignNewCardId(card) { card._studioId = newCardId(); return card; }
  ensureCardIds();

  var THEMES = {
    default: { n: "Studio Light", c: "#f0ebf5" },
    cyber: { n: "Cyber Neon", c: "#100824" },
    ocean: { n: "Ocean Drive", c: "#06212a" },
    gunmetal: { n: "Gunmetal Dark", c: "#11151d" }
  };

  var TEXTURES = {
    none: { n: "No texture", file: "" },
    "holo-rainbow": { n: "Holo rainbow", file: "holo-rainbow.svg" },
    "geometric-shards": { n: "Geometric shards", file: "geometric-shards.svg" },
    "liquid-chrome": { n: "Liquid chrome", file: "liquid-chrome.svg" },
    "carbon-fiber": { n: "Carbon fiber", file: "carbon-fiber.svg" },
    "neon-grid": { n: "Neon grid", file: "neon-grid.svg" },
    "ember-specks": { n: "Ember specks", file: "ember-specks.svg" }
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
    if (!c.img) problems.push("artwork");
    if (!c.spn && !c.spt) problems.push("ability");
    if (window.crew && crew(c.type) && (!c.st || c.st.some(function (x) { return x[1] == null || x[1] === ""; }))) problems.push("stats");
    return { ok: problems.length === 0, problems: problems };
  }

  function setStats() {
    var cards = S.cards || [];
    var ready = cards.filter(function (c) { return readiness(c).ok; }).length;
    var art = cards.filter(function (c) { return !!c.img; }).length;
    var abilities = cards.filter(function (c) { return c.spn || c.spt; }).length;
    var numbers = {};
    cards.forEach(function (c) { numbers[c.no] = (numbers[c.no] || 0) + 1; });
    var duplicateNumbers = Object.keys(numbers).filter(function (n) { return numbers[n] > 1; }).length;
    return { total: cards.length, ready: ready, art: art, abilities: abilities, duplicateNumbers: duplicateNumbers };
  }

  function galleryItems() {
    var query = galleryState.query.toLowerCase();
    var cards = S.cards.map(function (c, i) { return { c: c, i: i }; }).filter(function (x) {
      var c = x.c;
      return (!query || (c.name + " " + c.no + " " + c.tags).toLowerCase().indexOf(query) >= 0) &&
        (galleryState.type === "all" || c.type === galleryState.type) &&
        (galleryState.rar === "all" || c.rar === galleryState.rar) &&
        (galleryState.art === "all" || (galleryState.art === "ready" ? !!c.img : !c.img));
    });
    if (galleryState.sort !== "order") cards.sort(function (a, b) {
      if (galleryState.sort === "name") return String(a.c.name).localeCompare(String(b.c.name));
      if (galleryState.sort === "type") return String(a.c.type).localeCompare(String(b.c.type));
      if (galleryState.sort === "rarity") return String(a.c.rar).localeCompare(String(b.c.rar));
      if (galleryState.sort === "readiness") return readiness(a.c).ok === readiness(b.c).ok ? 0 : readiness(a.c).ok ? -1 : 1;
      if (galleryState.sort === "art") {
        var rank = function (c) { return c.img ? 0 : 1; };
        return rank(a.c) - rank(b.c);
      }
      return String(a.c.no).localeCompare(String(b.c.no), undefined, { numeric: true });
    });
    return cards;
  }

  function identity() {
    var c = current();
    var host = q("#studio-identity");
    if (!host || !c) return;
    host.innerHTML = '<strong>' + esc(c.name || "Untitled card") + '</strong><span>' + esc(S.setName || "The Leonida Collection") + ' · ' + esc((TY[c.type] && TY[c.type].l) || c.type) + ' · ' + esc((R[c.rar] && R[c.rar].n) || c.rar) + ' · ' + esc(window.cardLabel ? window.cardLabel(c.no, true) : "KBL " + c.no + "/" + S.total) + '</span><em data-studio-status data-state="saved">' + esc(statusText) + '</em>';
  }

  function addShell() {
    if (q("#studio-tools")) return;
    var identityNode = document.createElement("div");
    identityNode.id = "studio-identity";
    panel.insertBefore(identityNode, bar);
    var tools = document.createElement("section");
    tools.id = "studio-tools";
    tools.setAttribute("aria-label", "Studio tools");
    tools.innerHTML = '<div class="studio-tool-row"><button type="button" data-studio="gallery">Set gallery</button><button type="button" data-studio="dashboard">Set readiness</button><button type="button" data-studio="texture">Texture library</button><button type="button" data-studio="capture">Capture mode</button><button type="button" data-studio="light">Studio light</button><button type="button" data-studio="compare">Compare effects</button><button type="button" data-studio="zip">Export set ZIP</button><label class="studio-theme">Workspace <select data-studio-theme>' + Object.keys(THEMES).map(function (k) { return '<option value="' + k + '">' + THEMES[k].n + '</option>'; }).join("") + '</select></label></div><div class="studio-status" data-studio-status data-state="saved">Saved locally</div>';
    panel.insertBefore(tools, bar.nextSibling);
    applyTheme(theme);
    var mobile = document.createElement("nav");
    mobile.id = "studio-mobile-actions";
    mobile.innerHTML = '<button data-studio="prev">Prev</button><button data-studio="next">Next</button><button data-studio="save">Save</button><button data-studio="more" aria-expanded="false">More</button>';
    panel.appendChild(mobile);
    var mobileMenu = document.createElement("div");
    mobileMenu.id = "studio-mobile-menu";
    mobileMenu.hidden = true;
    mobileMenu.innerHTML = '<div class="studio-mobile-menu-head"><strong>Studio tools</strong><button data-studio="more">Close</button></div><div class="studio-mobile-menu-grid"><button data-studio="undo">Undo</button><button data-studio="redo">Redo</button><button data-studio="export">Current card PNG</button><button data-studio="gallery">Organize gallery</button><button data-studio="crop">Crop & focus</button><button data-studio="texture">Texture library</button><button data-studio="dashboard">Set readiness</button><button data-studio="capture">Capture mode</button><button data-studio="light">Studio light</button><button data-studio="compare">Compare effects</button><button data-studio="export-center">Export center</button><button data-studio="project-save">Save project</button><button data-studio="project-open">Open project</button></div><input id="studio-project-file" type="file" accept=".json,.kblset.json,application/json" hidden>';
    panel.appendChild(mobileMenu);

    tools.addEventListener("click", toolClick);
    mobile.addEventListener("click", toolClick);
    mobileMenu.addEventListener("click", toolClick);
    q("#studio-project-file").addEventListener("change", function (e) { if (e.target.files[0]) importProject(e.target.files[0]); e.target.value = ""; });
    tools.addEventListener("change", function (e) { if (e.target.matches("[data-studio-theme]")) applyTheme(e.target.value); });
  }

  function toolClick(e) {
    var b = e.target.closest("[data-studio]");
    if (!b) return;
    var action = b.dataset.studio;
    if (action === "gallery") showGallery();
    else if (action === "dashboard") showDashboard();
    else if (action === "texture") showTextureLibrary();
    else if (action === "crop") showCropTool();
    else if (action === "capture") captureMode(true);
    else if (action === "light") showLightJoystick();
    else if (action === "compare") compareEffects();
    else if (action === "zip") exportZip();
    else if (action === "export-center") showExportCenter();
    else if (action === "project-save") saveProject();
    else if (action === "project-open") { var projectInput = q("#studio-project-file"); if (projectInput) projectInput.click(); }
    else if (action === "prev") { if (S.sel > 0) selectCard(S.sel - 1); }
    else if (action === "next") { if (S.sel < S.cards.length - 1) selectCard(S.sel + 1); }
    else if (action === "more") { var menu = q("#studio-mobile-menu"); if (menu) { menu.hidden = !menu.hidden; var more = q('#studio-mobile-actions [data-studio="more"]'); if (more) more.setAttribute("aria-expanded", String(!menu.hidden)); } }
    else if (action === "duplicate") { var d = clone(current()); S.cards.splice(S.sel + 1, 0, d); S.sel++; commit(); renderAll(); }
    else if (action === "save") commit();
    else if ((action === "undo" || action === "redo") && typeof window.editorHistoryAction === "function") window.editorHistoryAction(action === "undo" ? -1 : 1);
    else if (action === "export" && typeof window.exportPng === "function") window.exportPng();
  }

  function renderGallery() {
    var host = q("#studio-gallery-grid");
    if (!host) return;
    ensureCardIds();
    var cards = galleryItems();
    host.innerHTML = cards.map(function (x) {
      var c = x.c, rd = readiness(c), skin = TY[c.type] ? SK[TY[c.type].k] : SK.neon;
      var bg = c.img ? 'background-image:url(' + c.img + ')' : 'background:linear-gradient(145deg,' + skin.s1 + ',' + skin.s3 + ')';
      return '<article class="studio-card-item ' + (x.i === S.sel ? "selected" : "") + '" data-card-index="' + x.i + '" data-card-id="' + esc(c._studioId) + '" draggable="true"><label class="studio-select-card"><input type="checkbox" data-gallery-select="' + esc(c._studioId) + '"' + (galleryState.selected[c._studioId] ? ' checked' : '') + '><span>Select</span></label><button class="studio-thumb" style="--thumb-ac:' + skin.ac + '"><span class="studio-mini" style="' + bg + '"><b>' + esc(c.cost == null ? "" : c.cost) + '</b><strong>' + esc(c.name) + '</strong><small>' + esc((TY[c.type] && TY[c.type].l) || c.type) + ' · ' + esc((R[c.rar] && R[c.rar].n) || c.rar) + '</small></span><i>' + esc(c.no) + ' · ' + (rd.ok ? 'Ready' : rd.problems.join(", ")) + '</i></button><div class="studio-card-actions"><button type="button" data-gallery-action="up" title="Move card earlier">↑</button><button type="button" data-gallery-action="down" title="Move card later">↓</button><button type="button" data-gallery-action="duplicate" title="Duplicate card">＋</button><button type="button" data-gallery-action="delete" title="Delete card">×</button></div></article>';
    }).join("") || '<p class="studio-empty">No cards match these filters.</p>';
    q("#studio-count").textContent = cards.length + " shown / " + S.cards.length + " total";
  }

  function galleryControls() {
    function selected(value, current) { return value === current ? " selected" : ""; }
    return '<div class="studio-gallery-controls"><input id="studio-search" placeholder="Search name, number, or tag" value="' + esc(galleryState.query) + '"><select id="studio-type"><option value="all"' + selected("all", galleryState.type) + '>All types</option>' + Object.keys(TY).map(function (k) { return '<option value="' + k + '"' + selected(k, galleryState.type) + '>' + TY[k].l + '</option>'; }).join("") + '</select><select id="studio-rar"><option value="all"' + selected("all", galleryState.rar) + '>All rarities</option>' + Object.keys(R).map(function (k) { return '<option value="' + k + '"' + selected(k, galleryState.rar) + '>' + R[k].n + '</option>'; }).join("") + '</select><select id="studio-art"><option value="all"' + selected("all", galleryState.art) + '>All artwork</option><option value="ready"' + selected("ready", galleryState.art) + '>Image attached</option><option value="missing"' + selected("missing", galleryState.art) + '>No image attached</option></select><select id="studio-sort"><option value="order"' + selected("order", galleryState.sort) + '>Set order</option><option value="number"' + selected("number", galleryState.sort) + '>Card number</option><option value="name"' + selected("name", galleryState.sort) + '>Name</option><option value="type"' + selected("type", galleryState.sort) + '>Type</option><option value="rarity"' + selected("rarity", galleryState.sort) + '>Rarity</option><option value="readiness"' + selected("readiness", galleryState.sort) + '>Readiness</option><option value="art"' + selected("art", galleryState.sort) + '>Artwork presence</option></select><span id="studio-count"></span></div><div class="studio-gallery-actions"><button data-gallery-bulk="select-all">Select visible</button><button data-gallery-bulk="clear">Clear selection</button><button data-gallery-bulk="duplicate">Duplicate selected</button><button data-gallery-bulk="delete">Delete selected</button><select id="studio-bulk-texture" aria-label="Texture to apply">' + Object.keys(TEXTURES).map(function (k) { return '<option value="' + k + '"' + (galleryState.texture === k ? ' selected' : '') + '>' + TEXTURES[k].n + '</option>'; }).join("") + '</select><button data-gallery-bulk="texture">Apply texture</button></div>';
  }

  function showGallery() {
    md.hidden = false;
    md.innerHTML = '<div class="mb studio-modal studio-gallery-modal"><button class="studio-close" data-close>Close</button><h2>Set gallery</h2><p>Review the set as an artwork design library. Select a card to edit it.</p>' + galleryControls() + '<div id="studio-dropzone">Drop multiple images here to assign them in visible-card order</div><div id="studio-gallery-grid"></div></div>';
    var box = q(".studio-gallery-modal");
    box.addEventListener("click", function (e) {
      if (e.target.matches("[data-close]")) return closeModal();
      var bulk = e.target.closest("[data-gallery-bulk]");
      if (bulk) return galleryBulk(bulk.dataset.galleryBulk);
      var select = e.target.closest("[data-gallery-select]");
      if (select) { galleryState.selected[select.dataset.gallerySelect] = select.checked; return renderGallery(); }
      var item = e.target.closest("[data-card-index]");
      if (!item) return;
      var action = e.target.closest("[data-gallery-action]");
      if (action) return galleryAction(action.dataset.galleryAction, +item.dataset.cardIndex);
      if (e.target.closest(".studio-thumb")) selectCard(item.dataset.cardIndex);
    });
    ["studio-search", "studio-type", "studio-rar", "studio-art", "studio-sort"].forEach(function (id) { q("#" + id).addEventListener("input", function (e) { if (id === "studio-search") galleryState.query = e.target.value; else if (id === "studio-type") galleryState.type = e.target.value; else if (id === "studio-rar") galleryState.rar = e.target.value; else if (id === "studio-art") galleryState.art = e.target.value; else galleryState.sort = e.target.value; renderGallery(); }); });
    var drop = q("#studio-dropzone");
    drop.addEventListener("dragover", function (e) { e.preventDefault(); drop.classList.add("over"); });
    drop.addEventListener("dragleave", function () { drop.classList.remove("over"); });
    drop.addEventListener("drop", function (e) { e.preventDefault(); drop.classList.remove("over"); bulkImages([].slice.call(e.dataTransfer.files)); });
    box.addEventListener("dragstart", function (e) { var item = e.target.closest("[data-card-index]"); if (item) { e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", item.dataset.cardIndex); item.classList.add("dragging"); } });
    box.addEventListener("dragend", function (e) { var item = e.target.closest("[data-card-index]"); if (item) item.classList.remove("dragging"); });
    box.addEventListener("dragover", function (e) { var item = e.target.closest("[data-card-index]"); if (item && Array.prototype.indexOf.call(e.dataTransfer.types, "text/plain") >= 0) { e.preventDefault(); item.classList.add("drop-target"); } });
    box.addEventListener("dragleave", function (e) { var item = e.target.closest("[data-card-index]"); if (item) item.classList.remove("drop-target"); });
    box.addEventListener("drop", function (e) { var target = e.target.closest("[data-card-index]"), source = +e.dataTransfer.getData("text/plain"); if (!target || isNaN(source) || source === +target.dataset.cardIndex) return; e.preventDefault(); galleryMove(source, +target.dataset.cardIndex); });
    renderGallery();
  }

  function selectedIndexes() {
    ensureCardIds();
    return S.cards.map(function (card, i) { return galleryState.selected[card._studioId] ? i : -1; }).filter(function (i) { return i >= 0; });
  }
  function galleryMove(source, target) { var activeId = S.cards[S.sel] && S.cards[S.sel]._studioId; var moved = S.cards.splice(source, 1)[0]; S.cards.splice(source < target ? target - 1 : target, 0, moved); S.sel = S.cards.findIndex(function (c) { return c._studioId === activeId; }); commit("Reordering cards…"); renderAll(); showGallery(); }
  function galleryBulk(action) {
    var visible = galleryItems().map(function (x) { return x.i; });
    if (action === "select-all") { visible.forEach(function (i) { galleryState.selected[S.cards[i]._studioId] = true; }); return renderGallery(); }
    if (action === "clear") { galleryState.selected = {}; return renderGallery(); }
    var indexes = selectedIndexes();
    if (!indexes.length) return setStatus("Select cards first", "error");
    if (action === "duplicate") { indexes.slice().sort(function (a, b) { return b - a; }).forEach(function (i) { S.cards.splice(i + 1, 0, assignNewCardId(clone(S.cards[i]))); }); }
    if (action === "delete") {
      if (indexes.length >= S.cards.length) return setStatus("Keep at least one card", "error");
      var activeId = S.cards[S.sel] && S.cards[S.sel]._studioId;
      var nearest = Math.min.apply(null, indexes);
      S.cards = S.cards.filter(function (c, i) { return indexes.indexOf(i) < 0; });
      var activeIndex = S.cards.findIndex(function (c) { return c._studioId === activeId; });
      S.sel = activeIndex >= 0 ? activeIndex : Math.min(nearest, S.cards.length - 1);
    }
    if (action === "texture") { var tsel = q("#studio-bulk-texture"); var tkey = tsel ? tsel.value : galleryState.texture; galleryState.texture = tkey; indexes.forEach(function (i) { S.cards[i].texture = tkey === "none" ? "" : tkey; }); }
    galleryState.selected = {}; commit("Saving bulk card changes…"); renderAll(); showGallery();
  }

  function galleryAction(action, index) {
    if (index < 0 || index >= S.cards.length) return;
    if (action === "duplicate") {
      S.cards.splice(index + 1, 0, assignNewCardId(clone(S.cards[index])));
      S.sel = index + 1;
      commit("Duplicating card…");
    } else if (action === "delete") {
      if (S.cards.length < 2) return setStatus("Keep at least one card", "error");
      var activeId = S.cards[S.sel] && S.cards[S.sel]._studioId;
      S.cards.splice(index, 1);
      var activeIndex = S.cards.findIndex(function (c) { return c._studioId === activeId; });
      S.sel = activeIndex >= 0 ? activeIndex : Math.max(0, Math.min(index - 1, S.cards.length - 1));
      commit("Deleting card…");
    } else if (action === "up" || action === "down") {
      var next = action === "up" ? index - 1 : index + 1;
      if (next < 0 || next >= S.cards.length) return;
      var activeId = S.cards[S.sel] && S.cards[S.sel]._studioId;
      var moved = S.cards.splice(index, 1)[0];
      S.cards.splice(next, 0, moved);
      S.sel = S.cards.findIndex(function (c) { return c._studioId === activeId; });
      commit("Reordering cards…");
    }
    renderAll();
    renderGallery();
  }

  function closeModal() {
    if (q(".studio-crop-modal")) commit("Saving crop…");
    if (window.revokeExportPreviewUrl) window.revokeExportPreviewUrl();
    md.hidden = true; md.innerHTML = "";
  }


  function projectData() { ensureCardIds(); return { format: "kablamity-card-studio", version: 2, project: { name: S.setName || "The Leonida Collection", modified: new Date().toISOString() }, set: { code: S.code || "KBL", name: S.setName || "The Leonida Collection", total: S.total }, workspace: { theme: theme }, cards: S.cards, total: S.total }; }
  function saveProject() { download(new Blob([JSON.stringify(projectData(), null, 2)], { type: "application/json" }), (S.code || "KBL") + "-the-leonida-collection.kblset.json"); setStatus("Project downloaded", "saved"); }
  function normalizeImportedCard(card) {
    var c = clone(card || {});
    if (c.type === "npc") c.type = "contact";
    if (c.type === "weapon") c.type = "gear";
    if (!TY[c.type]) throw new Error("unknown-type");
    if (c.no == null) c.no = String(c.number == null ? "" : c.number).padStart(3, "0");
    if (c.sub == null) c.sub = c.subtype || "";
    if (c.rar == null) c.rar = c.rarity || "common";
    if (c.fl == null) c.fl = c.flavour || "";
    if (c.limit == null && c.heatLimit != null) c.limit = c.heatLimit;
    if (c.tags instanceof Array) c.tags = c.tags.join(", ");
    var special = c.special || {};
    if (c.spk == null) c.spk = special.timing || "";
    if (c.spn == null) c.spn = special.name || "";
    if (c.spt == null) c.spt = special.text || special.description || "";
    var stats = c.st instanceof Array ? c.st : c.stats;
    c.st = stats instanceof Array ? stats.map(function (x) { return x instanceof Array ? x : [x.label, x.value]; }) : TY[c.type].d.map(function (label) { return [label, 5]; });
    if (c.img == null) c.img = null;
    if (c.fit == null) c.fit = 0;
    if (c.pos == null) c.pos = "50% 35%";
    if (!FX[c.effect]) c.effect = "auto";
    if (c.texture === "scanlines") c.texture = "";
    delete c.art;
    delete c.artwork;
    return c;
  }
  function importProject(file) { var fr = new FileReader(); fr.onload = function () { try { var p = JSON.parse(fr.result); if (!p || !Array.isArray(p.cards) || !p.cards.length) throw new Error("invalid"); S.cards = p.cards.map(normalizeImportedCard); ensureCardIds(); S.code = p.set && p.set.code || p.code || S.code || "KBL"; S.setName = p.set && p.set.name || p.setName || (p.project && p.project.name) || S.setName || "The Leonida Collection"; S.total = +(p.total || p.set && p.set.total) || S.cards.length; S.sel = 0; if (p.workspace && THEMES[p.workspace.theme]) applyTheme(p.workspace.theme); commit("Project imported"); renderAll(); } catch (e) { setStatus("Project file not recognized", "error"); } }; fr.readAsText(file); }

  function showExportCenter() {
    md.hidden = false;
    md.innerHTML = '<div class="mb studio-modal studio-export-modal"><button class="studio-close" data-close>Close</button><h2>Export center</h2><p>Choose a production output without leaving the card workspace.</p><div class="studio-export-grid"><button data-export-action="png">Current card PNG<small>One rendered card</small></button><button data-export-action="zip">Complete set ZIP<small>PNG cards plus JSON</small></button><button data-export-action="project">Project file<small>Portable .kblset.json</small></button><button data-export-action="print">Print sheet<small>A4 / Letter preview</small></button></div></div>';
    q(".studio-export-modal").addEventListener("click", function (e) { if (e.target.matches("[data-close]")) return closeModal(); var a = e.target.closest("[data-export-action]"); if (!a) return; if (a.dataset.exportAction === "png") window.exportPng(); else if (a.dataset.exportAction === "zip") exportZip(); else if (a.dataset.exportAction === "project") saveProject(); else showPrintSheet(); });
  }

  function showPrintSheet() {
    if (typeof window.renderPng !== "function") return setStatus("PNG renderer unavailable", "error");
    var live = S.sel, urls = [], index = 0, failed = 0, cancelled = false;
    md.hidden = false;
    md.innerHTML = '<div class="mb studio-modal studio-print-modal"><button class="studio-close" data-close>Close</button><h2>Print sheet</h2><p>Cards are arranged for review and home printing. Use your browser print dialog for PDF output.</p><div class="studio-print-options"><label>Paper <select id="studio-paper"><option value="A4">A4</option><option value="Letter">US Letter</option></select></label><label>Columns <select id="studio-columns"><option value="3">3</option><option value="2">2</option><option value="4">4</option></select></label><button data-print-action="print" disabled>Rendering cards…</button></div><p id="studio-print-progress" role="status" aria-live="polite">Preparing print sheet…</p><div id="studio-print-sheet" class="studio-print-sheet"></div></div>';
    var box = q(".studio-print-modal"), sheet = q("#studio-print-sheet"), printButton = q('[data-print-action="print"]'), progress = q("#studio-print-progress");
    function updateLayout() {
      var columns = q("#studio-columns").value;
      var paper = q("#studio-paper").value;
      sheet.style.setProperty("--print-columns", columns);
      sheet.dataset.paper = paper;
      var style = q("#studio-print-page-style");
      if (!style) { style = document.createElement("style"); style.id = "studio-print-page-style"; document.head.appendChild(style); }
      style.textContent = "@page { size: " + (paper === "Letter" ? "letter" : "A4") + " portrait; margin: 8mm; }";
    }
    q("#studio-paper").addEventListener("change", updateLayout);
    q("#studio-columns").addEventListener("change", updateLayout);
    updateLayout();
    function restore() { S.sel = Math.max(0, Math.min(live, S.cards.length - 1)); renderAll(); }
    function backdropExit(e) { if (e.target === md) closePrint(); }
    function closePrint() {
      if (cancelled) return;
      cancelled = true;
      md.removeEventListener("click", backdropExit);
      urls.forEach(function (url) { URL.revokeObjectURL(url); });
      var pageStyle = q("#studio-print-page-style"); if (pageStyle) pageStyle.remove();
      restore(); closeModal();
    }
    md.addEventListener("click", backdropExit);
    box.addEventListener("click", function (e) {
      if (e.target.matches("[data-close]")) return closePrint();
      if (e.target.matches('[data-print-action="print"]') && !printButton.disabled) {
        body.classList.add("studio-printing");
        try { window.print(); } finally { body.classList.remove("studio-printing"); }
      }
    });
    function next() {
      if (cancelled) return;
      if (index >= S.cards.length) {
        restore();
        printButton.disabled = false;
        printButton.textContent = "Print / Save PDF";
        progress.textContent = failed ? "Ready to print; " + failed + " card" + (failed === 1 ? "" : "s") + " could not be rendered." : "Print sheet ready.";
        return;
      }
      progress.textContent = "Rendering card " + (index + 1) + " of " + S.cards.length + "…";
      S.sel = index;
      try { renderAll(); } catch (err) { failed++; index++; return next(); }
      Promise.resolve().then(function () { return window.renderPng(); }).then(function (blob) {
        if (cancelled) return;
        var img = document.createElement("img");
        img.alt = (window.cardLabel ? window.cardLabel(S.cards[index].no, false) + " " : "") + (S.cards[index].name || "Card");
        img.src = URL.createObjectURL(blob);
        urls.push(img.src);
        sheet.appendChild(img);
      }).catch(function () { failed++; }).then(function () { index++; next(); });
    }
    next();
  }

  function showCropTool() {
    var d = current();
    if (!d || !d.img) return setStatus("Upload artwork before cropping", "error");
    var pos = (d.pos || "50% 35%").split(" "), x = parseFloat(pos[0]), y = parseFloat(pos[1]);
    if (isNaN(x)) x = 50; if (isNaN(y)) y = 35;
    md.hidden = false;
    md.innerHTML = '<div class="mb studio-modal studio-crop-modal"><button class="studio-close" data-close>Close</button><h2>Crop & focus</h2><p>The preview mirrors the current card artwork crop and zoom. Drag on the card or use the controls to adjust composition.</p><div class="studio-crop-preview"><span></span></div><label>Horizontal focus <output id="studio-crop-x-out">' + Math.round(x) + '%</output><input id="studio-crop-x" type="range" min="0" max="100" value="' + x + '"></label><label>Vertical focus <output id="studio-crop-y-out">' + Math.round(y) + '%</output><input id="studio-crop-y" type="range" min="0" max="100" value="' + y + '"></label><label>Zoom <output id="studio-crop-z-out">' + Math.round((d.zoom || 1) * 100) + '%</output><input id="studio-crop-z" type="range" min="80" max="200" value="' + Math.round((d.zoom || 1) * 100) + '"></label><button data-crop-action="reset">Reset crop</button></div>';
    var box = q(".studio-crop-modal"), preview = q(".studio-crop-preview");
    function refreshPreview() {
      var live = q(".wrap", stage);
      if (!live) return;
      var copy = live.cloneNode(true);
      copy.style.cssText = "width:100%;height:100%;filter:none;perspective:none;margin:0;cursor:crosshair";
      var card = copy.querySelector(".card"); if (card) card.style.transform = "none";
      preview.querySelectorAll(".wrap").forEach(function (node) { node.remove(); });
      preview.insertBefore(copy, preview.querySelector("span"));
    }
    function update() { x = +q("#studio-crop-x").value; y = +q("#studio-crop-y").value; d.zoom = (+q("#studio-crop-z").value / 100).toFixed(2); d.pos = x + "% " + y + "%"; q("#studio-crop-x-out").textContent = Math.round(x) + "%"; q("#studio-crop-y-out").textContent = Math.round(y) + "%"; q("#studio-crop-z-out").textContent = Math.round(d.zoom * 100) + "%"; window.renderCard(); refreshPreview(); }
    refreshPreview();
    ["studio-crop-x", "studio-crop-y", "studio-crop-z"].forEach(function (id) { q("#" + id).addEventListener("input", update); });
    preview.addEventListener("pointerdown", function (e) { if (e.target.closest("button")) return; var r = preview.getBoundingClientRect(); q("#studio-crop-x").value = ((e.clientX - r.left) / r.width * 100).toFixed(0); q("#studio-crop-y").value = ((e.clientY - r.top) / r.height * 100).toFixed(0); update(); });
    box.addEventListener("click", function (e) { if (e.target.matches("[data-close]")) return closeModal(); if (e.target.matches('[data-crop-action="reset"]')) { q("#studio-crop-x").value = 50; q("#studio-crop-y").value = 35; q("#studio-crop-z").value = 100; update(); } });
  }

  function applyTexture(key) {
    var d = current();
    if (!d) return;
    d.texture = key === "none" ? "" : key;
    commit("Saving texture choice…");
    renderAll();
    showTextureLibrary();
  }

  function showTextureLibrary() {
    var d = current(), selected = d && d.texture || "none";
    md.hidden = false;
    md.innerHTML = '<div class="mb studio-modal studio-texture-modal"><button class="studio-close" data-close>Close</button><h2>Texture library</h2><p>Apply a reusable overlay to the current card. Your uploaded artwork stays separate and remains editable in Artwork.</p><div class="studio-texture-grid">' + Object.keys(TEXTURES).map(function (key) { var t = TEXTURES[key]; var bg = t.file ? ' style="--texture-swatch:url(assets/textures/' + t.file + ')"' : ''; return '<button type="button" class="studio-texture-swatch ' + (selected === key ? "selected" : "") + '" data-texture="' + key + '"' + bg + '><span></span><strong>' + esc(t.n) + '</strong><small>' + (selected === key ? 'Applied' : 'Test on card') + '</small></button>'; }).join("") + '</div><p class="studio-texture-note">Textures are local SVG assets, so they stay sharp in PNG exports and remain separate from uploaded card art.</p></div>';
    var box = q(".studio-texture-modal");
    box.addEventListener("click", function (e) { if (e.target.matches("[data-close]")) return closeModal(); var b = e.target.closest("[data-texture]"); if (b) applyTexture(b.dataset.texture); });
  }

  function showDashboard() {
    var s = setStats();
    md.hidden = false;
    md.innerHTML = '<div class="mb studio-modal"><button class="studio-close" data-close>Close</button><h2>Set readiness</h2><p>Design review checks for the current card set.</p><div class="studio-metrics"><div><b>' + s.ready + '/' + s.total + '</b><span>cards complete</span></div><div><b>' + s.art + '/' + s.total + '</b><span>images attached</span></div><div><b>' + s.abilities + '/' + s.total + '</b><span>Specials present</span></div><div><b>' + s.duplicateNumbers + '</b><span>duplicate numbers</span></div></div><div class="studio-checklist">' + S.cards.map(function (c, i) { var r = readiness(c); return '<button data-card-index="' + i + '"><strong>' + esc(c.no) + ' · ' + esc(c.name) + '</strong><span class="' + (r.ok ? 'ok' : 'warn') + '">' + (r.ok ? 'Ready' : r.problems.join(" · ")) + '</span></button>'; }).join("") + '</div></div>';
    var box = q(".studio-modal");
    box.addEventListener("click", function (e) { if (e.target.matches("[data-close]")) closeModal(); var b = e.target.closest("[data-card-index]"); if (b) selectCard(b.dataset.cardIndex); });
  }

  function captureMode(on) {
    body.classList.toggle("studio-capture", on);
    if (on) {
      if (!q("#studio-capture-bar")) { var c = document.createElement("div"); c.id = "studio-capture-bar"; c.innerHTML = '<span>Capture mode</span><button data-studio-capture="freeze">Freeze effects</button><button data-studio-capture="bleed">Print bleed</button><button data-studio-capture="front">Front</button><button data-studio-capture="back">Back</button><button data-studio-capture="close">Close</button>'; body.appendChild(c); c.addEventListener("click", function (e) { var a = e.target.dataset.studioCapture; if (a === "close") captureMode(false); if (a === "freeze") body.classList.toggle("studio-frozen"); if (a === "bleed") body.classList.toggle("studio-bleed"); if (a === "back") { var b = q("#b_back"); if (b && b.textContent === "Show back") b.click(); } if (a === "front") { var b2 = q("#b_back"); if (b2 && b2.textContent === "Show front") b2.click(); } }); }
    } else {
      body.classList.remove("studio-frozen", "studio-bleed");
      var x = q("#studio-capture-bar"); if (x) x.remove();
    }
  }

  function showLightJoystick() {
    md.hidden = false;
    md.innerHTML = '<div class="mb studio-modal studio-light-modal"><button class="studio-close" data-close>Close</button><h2>Studio light</h2><p>Lock the foil highlight before capturing a card.</p><div id="studio-light-joystick"><i></i></div><button id="studio-light-reset">Reset light</button></div>';
    var dial = q("#studio-light-joystick"), knob = q("#studio-light-joystick i");
    function setLight(x, y) { x = Math.max(0, Math.min(1, x)); y = Math.max(0, Math.min(1, y)); if (window.tg) { tg.x = x; tg.y = y; } knob.style.left = (x * 100) + "%"; knob.style.top = (y * 100) + "%"; if (typeof window.wakeCardRenderer === "function") window.wakeCardRenderer(); else if (typeof window.kick === "function") window.kick(); }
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
    w.classList.add("studio-art-zoom");
    var face = q(".face", w);
    if (face) {
      var oldTexture = face.querySelector(".studio-texture-layer");
      if (oldTexture) oldTexture.remove();
      var texture = TEXTURES[d.texture || "none"];
      if (texture && texture.file) { var layer = document.createElement("img"); layer.className = "studio-texture-layer"; layer.alt = ""; layer.src = "assets/textures/" + texture.file; face.insertBefore(layer, face.querySelector(".foil") || face.firstChild); }
    }
    var map = [[".title", "info", "f_name"], [".kind", "info", "f_type"], [".cost", "info", "f_cost"], [".ar", "text", "f_spn"], [".at", "text", "f_spt"], [".pips", "info", "f_heat"], [".no", "info", "f_no"], ["[data-card-subtype]", "info", "f_sub"], ["[data-card-variant]", "info", "f_var"]];
    map.forEach(function (x) { var el = w.querySelector(x[0]); if (el) { el.dataset.studioTab = x[1]; el.dataset.studioField = x[2]; el.title = "Edit this field"; } });
    qa(".bd", w).forEach(function (el, i) { if (!el.classList.contains("lim")) { el.dataset.studioTab = "stats"; el.dataset.studioField = "f_sv" + i; el.title = "Edit this stat"; var label = q("small", el); if (label) { label.dataset.studioTab = "stats"; label.dataset.studioField = "f_sl" + i; label.title = "Edit this stat label"; } } else { el.dataset.studioTab = "info"; el.dataset.studioField = "f_lim"; el.title = "Edit heat limit"; } });
    var art = w.querySelector(".artl");
    if (art && !art.dataset.studioBound) { art.dataset.studioBound = "1"; art.addEventListener("pointerdown", startArtGesture); art.addEventListener("wheel", zoomArt, { passive: false }); }
    face = w.querySelector(".face"); if (face) face.dataset.studioZoom = d.zoom || 1;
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
    var candidateEffect = old === "geometric" ? "prism" : "geometric";
    d.effect = candidateEffect; window.renderCard(); var right = stage.innerHTML;
    d.effect = old; stage.innerHTML = before;
    md.hidden = false;
    md.innerHTML = '<div class="mb studio-modal"><button class="studio-close" data-close>Close</button><h2>Effect comparison</h2><div class="studio-compare"><div><b>Current · ' + esc(FX[old].n) + '</b>' + left + '</div><div><b>Candidate · ' + esc(FX[candidateEffect].n) + '</b>' + right + '</div></div><p>Choose the candidate from the Look tab when you are ready to apply it.</p></div>';
    q("[data-close]", md).onclick = closeModal;
    decorateStage();
  }

  function fileData(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) { var typeError = new Error("not-image"); typeError.code = "not-image"; return reject(typeError); }
      if (file.size > MAX_IMAGE_BYTES) { var sizeError = new Error("too-large"); sizeError.code = "too-large"; return reject(sizeError); }
      var fr = new FileReader();
      fr.onerror = function () { var readError = new Error("read-failed"); readError.code = "unreadable"; reject(readError); };
      fr.onload = function () {
        var im = new Image();
        im.onerror = function () { var decodeError = new Error("decode-failed"); decodeError.code = "unreadable"; reject(decodeError); };
        im.onload = function () {
          if (!im.naturalWidth || !im.naturalHeight || im.naturalWidth * im.naturalHeight > MAX_IMAGE_PIXELS) { var pixelsError = new Error("too-many-pixels"); pixelsError.code = "too-large"; return reject(pixelsError); }
          try {
            var scale = Math.min(1, 1000 / Math.max(im.naturalWidth, im.naturalHeight));
            var canvas = document.createElement("canvas");
            canvas.width = Math.round(im.naturalWidth * scale); canvas.height = Math.round(im.naturalHeight * scale);
            var context = canvas.getContext("2d");
            if (!context) throw new Error("canvas-unavailable");
            context.drawImage(im, 0, 0, canvas.width, canvas.height);
            resolve({ data: canvas.toDataURL("image/jpeg", .82), fit: im.naturalWidth / im.naturalHeight > .9 ? 1 : 0 });
          } catch (err) { err.code = err.code || "unreadable"; reject(err); }
        };
        im.src = fr.result;
      };
      fr.readAsDataURL(file);
    });
  }
  function bulkImages(files) {
    var all = files || [];
    var nonImages = all.filter(function (f) { return !/^image\//.test(f.type); }).length;
    var images = all.filter(function (f) { return /^image\//.test(f.type); });
    var targets = galleryItems().map(function (x) { return x.c; });
    var imported = 0, unreadable = 0, oversized = 0, cursor = 0;
    function finish() {
      commit(); renderAll(); showGallery();
      var leftover = Math.max(0, images.length - targets.length);
      var parts = ["Imported " + imported + " image" + (imported === 1 ? "" : "s")];
      if (nonImages) parts.push("rejected " + nonImages + " non-image file" + (nonImages === 1 ? "" : "s"));
      if (unreadable) parts.push(unreadable + " unreadable image" + (unreadable === 1 ? "" : "s"));
      if (oversized) parts.push(oversized + " oversized image" + (oversized === 1 ? "" : "s"));
      if (leftover) parts.push(leftover + " image" + (leftover === 1 ? "" : "s") + " left unassigned");
      clearTimeout(saveTimer);
      setStatus(parts.join("; ") + ".", unreadable || oversized || leftover || nonImages ? "error" : "saved");
    }
    function next() {
      if (cursor >= images.length || cursor >= targets.length) return finish();
      var file = images[cursor], target = targets[cursor]; cursor++;
      fileData(file).then(function (data) { target.img = data.data; target.fit = data.fit; delete target.art; imported++; }).catch(function (err) {
        if (err && err.code === "too-large") oversized++; else unreadable++;
      }).then(next);
    }
    next();
  }

  function download(blob, name) { var a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); }
  function crc32(buf) { var t = window.__kblCrc; if (!t) { t = []; for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ c >>> 1 : c >>> 1; t[n] = c >>> 0; } window.__kblCrc = t; } var c = 0xffffffff; for (var i = 0; i < buf.length; i++) c = t[(c ^ buf[i]) & 255] ^ c >>> 8; return (c ^ 0xffffffff) >>> 0; }
  function u16(n) { return [n & 255, n >>> 8 & 255]; }
  function u32(n) { return [n & 255, n >>> 8 & 255, n >>> 16 & 255, n >>> 24 & 255]; }
  function zip(files) { var chunks = [], central = [], offset = 0; files.forEach(function (f) { var name = new TextEncoder().encode(f.name), data = f.data instanceof Uint8Array ? f.data : new TextEncoder().encode(f.data), crc = crc32(data); var local = new Uint8Array([80,75,3,4,20,0,0,0,0,0,0,0,0,0].concat(u32(crc), u32(data.length), u32(data.length), u16(name.length), [0,0]).concat([].slice.call(name), [].slice.call(data))); chunks.push(local); central.push(new Uint8Array([80,75,1,2,20,0,20,0,0,0,0,0,0,0,0,0].concat(u32(crc), u32(data.length), u32(data.length), u16(name.length), [0,0,0,0,0,0,0,0], [0,0,0,0], u32(offset), [].slice.call(name)))); offset += local.length; }); var csize = central.reduce(function (a, x) { return a + x.length; }, 0); var end = new Uint8Array([80,75,5,6,0,0,0,0].concat(u16(files.length), u16(files.length), u32(csize), u32(offset), [0,0])); return new Blob(chunks.concat(central).concat([end]), { type: "application/zip" }); }
  function exportZip() {
    if (typeof window.renderPng !== "function") { setStatus("PNG renderer unavailable", "error"); return; }
    ensureCardIds();
    var live = S.sel, activeId = S.cards[S.sel] && S.cards[S.sel]._studioId, initialCards = S.cards.slice(), initialCount = S.cards.length, failed = 0;
    var files = [{ name: (S.code || "KBL") + "-set.json", data: JSON.stringify({ format: "kablamity-card-studio", version: 2, set: { code: S.code || "KBL", name: S.setName || "The Leonida Collection", total: S.total }, cards: initialCards, total: S.total }, null, 2) }];
    body.classList.add("studio-exporting");
    setStatus("Rendering card 1 of " + initialCount + "…", "saving");
    function finish() {
      try {
        var activeIndex = S.cards.findIndex(function (c) { return c._studioId === activeId; });
        S.sel = activeIndex >= 0 ? activeIndex : Math.max(0, Math.min(live, S.cards.length - 1));
        renderAll();
      } catch (err) { failed++; }
      finally { body.classList.remove("studio-exporting"); }
      var message;
      if (files.length > 1) {
        try { download(zip(files), (S.code || "KBL") + "-set-" + new Date().toISOString().slice(0, 10) + ".zip"); message = "Set ZIP downloaded"; }
        catch (err) { failed++; message = "Could not download set ZIP"; }
      } else message = "No card PNGs rendered; set ZIP was not created";
      clearTimeout(saveTimer);
      setStatus(message + (failed && files.length > 1 ? "; " + failed + " card" + (failed === 1 ? "" : "s") + " omitted after render errors" : failed && files.length === 1 ? "; " + failed + " card" + (failed === 1 ? "" : "s") + " could not be rendered" : ""), failed ? "error" : "saved");
    }
    function next(i) {
      if (i >= initialCount) return finish();
      if (!initialCards[i]) { failed++; return next(i + 1); }
      S.sel = i;
      try { renderAll(); } catch (err) { failed++; return next(i + 1); }
      setStatus("Rendering card " + (i + 1) + " of " + initialCount + "…", "saving");
      Promise.resolve().then(function () { return window.renderPng(); }).then(function (blob) {
        return blob.arrayBuffer().then(function (buffer) { files.push({ name: slug((S.code || "KBL") + "-" + initialCards[i].no + "-" + initialCards[i].name) + ".png", data: new Uint8Array(buffer) }); });
      }).catch(function () { failed++; }).then(function () { next(i + 1); });
    }
    try { next(0); } catch (err) { failed++; finish(); }
  }


  function shortcuts(e) {
    var typing = e.target && e.target.matches && e.target.matches("input,textarea,select,[contenteditable=true]");
    if (e.key === "Escape") {
      var printClose = q(".studio-print-modal [data-close]"), cropClose = q(".studio-crop-modal [data-close]");
      if (printClose) { e.preventDefault(); printClose.click(); }
      else if (cropClose) { e.preventDefault(); cropClose.click(); }
      else if (!typing) closeModal();
      captureMode(false);
      return;
    }
    if (typing || body.classList.contains("studio-exporting")) return;
    var mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === "s") { e.preventDefault(); commit(); }
    else if (mod && e.key.toLowerCase() === "e") { e.preventDefault(); if (window.exportPng) window.exportPng(); }
    else if (e.key === "g") showGallery();
    else if (e.key === "ArrowRight" && S.sel < S.cards.length - 1) selectCard(S.sel + 1);
    else if (e.key === "ArrowLeft" && S.sel > 0) selectCard(S.sel - 1);
  }

  window.renderCard = function () { originalRender(); decorateStage(); identity(); };
  window.buildEditor = function () { originalBuild(); qa(".tabs [data-tab]").forEach(function (b) { b.textContent = ({ art: "Artwork", look: "Frame & effects", info: "Identity", stats: "Stats", text: "Ability", more: "Advanced" })[b.dataset.tab] || b.textContent; }); identity(); };
  window.save = function () { if (typeof originalSave === "function") originalSave.apply(this, arguments); setStatus("Saving…", "saving"); clearTimeout(saveTimer); saveTimer = setTimeout(function () { setStatus("Saved locally", "saved"); identity(); }, 500); };

  document.addEventListener("click", focusField, true);
  document.addEventListener("keydown", shortcuts);
  addShell();
  if (typeof window.syncEditorHistoryUI === "function") window.syncEditorHistoryUI();
  applyTheme(theme);
  window.addEventListener("resize", function () { identity(); });
  setTimeout(function () { identity(); decorateStage(); setStatus("Saved locally", "saved"); }, 0);
})();
