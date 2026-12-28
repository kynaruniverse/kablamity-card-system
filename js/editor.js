/* kablamity editor v2 — ES module (B3 Phase 3). Imports app core explicitly;
   exposes buildEditor/render decoration via named exports + window compat. */
import { S, cc, esc, FX, FX_TOP, TY, R, FRAME_OPTIONS, STORAGE_KEY as APP_STORAGE_KEY, st, tg, cu, cl, crew, opts, msg, sel, renderSel, renderAll as appRenderAll, renderCard as appRenderCard, save as appSave, exportPng } from "./app.js";
import { KBLStorage } from "./storage.js";
import { processImage, processCutout } from "./image-import.js";

var baseRenderCard = appRenderCard;
var renderAll = appRenderAll;
function renderCardViaWindow() { if (typeof window.renderCard === "function" && window.renderCard !== renderCardViaWindow) return window.renderCard(); return baseRenderCard(); }
function save() {
  if (typeof window.__kblComposedSave === "function") return window.__kblComposedSave();
  if (typeof window.save === "function" && window.save !== save) return window.save.apply(this, arguments);
  return appSave.apply(this, arguments);
}
  var ed = document.getElementById("ed");
  var bar = document.getElementById("labbar");
  var dock = document.getElementById("dock");
  var body = document.body;

  function q(s, r) { return (r || document).querySelector(s); }
  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  var STORAGE_KEY = APP_STORAGE_KEY || "kbl_v5";
  function read(k, d) {
    try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; }
  }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
  var storedPrefs = read("kbl_ui", {});
  var prefs = Object.assign(
    { pin: true, ambient: true, saver: false, reduceMode: "system", exportScale: 3, contrast: false, backStyle: "custom" },
    storedPrefs
  );
  var BACK_OPTIONS = {
    "gator-vault": "Gator Vault",
    "chrome-blast": "Kablamity Chrome",
    "storm-eye": "Storm Eye",
    custom: "Studio back",
    standard: "Standard",
    holographic: "Holographic",
    prototype: "Prototype",
    "dark-test": "Midnight"
  };
  var BACK_ASSETS = {
    "gator-vault": "assets/backs/gator-vault.webp",
    "chrome-blast": "assets/backs/chrome-blast.webp",
    "storm-eye": "assets/backs/storm-eye.webp",
    standard: "assets/backs/standard.svg",
    holographic: "assets/backs/holographic.svg",
    prototype: "assets/backs/prototype.svg",
    "dark-test": "assets/backs/dark-test.svg"
  };
  if (!Object.prototype.hasOwnProperty.call(BACK_OPTIONS, prefs.backStyle)) prefs.backStyle = "custom";

  if (["system", "on", "off"].indexOf(prefs.reduceMode) === -1) {
    prefs.reduceMode = typeof storedPrefs.reduce === "boolean"
      ? (storedPrefs.reduce ? "on" : "off")
      : "system";
  }

  prefs.exportScale = Number(prefs.exportScale) === 2 ? 2 : 3;
  delete prefs.reduce;

  function reduceMotionActive() {
    return prefs.reduceMode === "on" ||
      (prefs.reduceMode === "system" && motionQuery.matches);
  }

  var migratedCards = false;
  (S.cards || []).forEach(function (card) {
    if (card.effect && !Object.prototype.hasOwnProperty.call(FX, card.effect)) { card.effect = "auto"; migratedCards = true; }
    if (!Object.prototype.hasOwnProperty.call(FRAME_OPTIONS, card.frame)) { card.frame = "auto"; migratedCards = true; }
    if (!Object.prototype.hasOwnProperty.call(TY, card.type)) { card.type = "character"; migratedCards = true; }
    if (!Object.prototype.hasOwnProperty.call(R, card.rar)) { card.rar = "common"; migratedCards = true; }
    if (card.texture === "scanlines") { card.texture = ""; migratedCards = true; }
    if (!Object.prototype.hasOwnProperty.call(BACK_OPTIONS, card.backStyle)) { card.backStyle = prefs.backStyle; migratedCards = true; }
    if (typeof card.backTitle !== "string" || !card.backTitle) { card.backTitle = "KABLAMITY"; migratedCards = true; }
    if (!/^#[0-9a-f]{6}$/i.test(card.backTint || "")) { card.backTint = "#ff4fa8"; migratedCards = true; }
  });
  var savedPresets = read("kbl_effect_presets", []);
  if (!Array.isArray(savedPresets)) {
    savedPresets = [];
    write("kbl_effect_presets", savedPresets);
  }
  var presets = savedPresets.filter(function (preset) { return preset && FX[preset.effect]; });
  if (presets.length !== savedPresets.length) write("kbl_effect_presets", presets);
  var tab = "art";
  var viewMode = "front";

  window.kblSetCardView = function (mode) {
    viewMode = mode === "back" ? "back" : "front";
    renderCardViaWindow();
  };
  window.kblGetCardView = function () { return viewMode; };

  /* ---------- Preferences ---------- */

  function applyPrefs() {
    var c = body.classList;
    c.toggle("pin", !!prefs.pin);
    c.toggle("saver", !!prefs.saver);
    c.toggle("reduce-motion", reduceMotionActive());
    c.toggle("high-contrast", !!prefs.contrast);

    prefs.exportScale = Number(prefs.exportScale) === 2 ? 2 : 3;
    window.kblExportScale = prefs.exportScale;
    window.kblMotionAllowed = function () {
      return !prefs.saver && !reduceMotionActive();
    };

    if (!window.kblMotionAllowed()) {
      tg.x = cu.x = 0.5;
      tg.y = cu.y = 0.5;
      lastIn = 0;
    }

    write("kbl_ui", prefs);
    kick();
    syncDock();
    drawBar();
  }

  function onMotionPreferenceChange() {
    if (prefs.reduceMode === "system") applyPrefs();
  }

  if (motionQuery.addEventListener) {
    motionQuery.addEventListener("change", onMotionPreferenceChange);
  } else if (motionQuery.addListener) {
    motionQuery.addListener(onMotionPreferenceChange);
  }


  function syncDock() {
    var pinned = body.classList.contains("pin") && !matchMedia("(min-width: 900px)").matches;
    document.documentElement.style.setProperty("--dockh", pinned ? Math.round(dock.getBoundingClientRect().height) + "px" : "0px");
  }

  /* ---------- Saving and undo history ---------- */

  var blobs = [], blobIds = new Map();
  var isArt = function (key) { return key === "img" || key === "cutout"; };
  function pack(state) {
    return JSON.stringify(state, function (key, value) {
      if (!isArt(key) || typeof value !== "string") return value;
      if (!blobIds.has(value)) {
        blobs.push(value);
        blobIds.set(value, blobs.length - 1);
      }
      return "@@" + blobIds.get(value);
    });
  }
  function unpack(serialized) {
    return JSON.parse(serialized, function (key, value) {
      return isArt(key) && typeof value === "string" && value.indexOf("@@") === 0
        ? blobs[+value.slice(2)]
        : value;
    });
  }
  var history = [pack({ cards: S.cards, sel: S.sel, total: S.total })];
  var hi = 0;
  var hTimer = null;
  var persistTimer = null;
  var warned = false;

  function persistNow() {
    syncActiveVariant(cc());
    if (KBLStorage) {
      KBLStorage.save(S).then(function () {
        if (warned) { warned = false; msg(""); }
        if (window.kblStorageStatus) window.kblStorageStatus("Saved locally", "saved");
      }).catch(function (e) {
        warned = true;
        var message = e && e.message ? e.message : "Could not save the latest changes. Export a project backup.";
        msg(message);
        if (window.kblStorageStatus) window.kblStorageStatus(message, "error");
      });
      return;
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
      if (warned) { warned = false; msg(""); }
    } catch (e) {
      warned = true;
      msg("Storage is full, so the latest changes are not saved. Export a project backup.");
    }
  }

  function persist() {
    clearTimeout(persistTimer);
    persistTimer = setTimeout(function () {
      persistTimer = null;
      persistNow();
    }, 300);
  }

  function flushPersist() {
    if (!persistTimer) return;
    clearTimeout(persistTimer);
    persistTimer = null;
    persistNow();
  }

  function syncActiveVariant(card) {
    if (!card || !card.activeVariant || !Array.isArray(card.artVariants)) return;
    var active = card.artVariants.find(function (variant) { return variant._artId === card.activeVariant; });
    if (!active) return;
    active.img = card.img || null;
    active.cutout = card.cutout || null;
    active.fit = card.fit || 0;
    active.pos = card.pos || "50% 35%";
    active.zoom = card.zoom || 1;
  }

  function saveArtVariant() {
    var card = cc();
    if (!card.img) { msg("Upload artwork before saving a variant."); return; }
    if (!Array.isArray(card.artVariants)) card.artVariants = [];
    syncActiveVariant(card);
    var id = "artv-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
    var variant = { _artId: id, name: "Art variant " + (card.artVariants.length + 1), img: card.img, cutout: card.cutout || null, fit: card.fit || 0, pos: card.pos || "50% 35%", zoom: card.zoom || 1 };
    card.artVariants.push(variant);
    card.activeVariant = id;
    save(); renderCardViaWindow(); renderPanel(); msg("Art variant saved.");
  }

  function useArtVariant() {
    var card = cc();
    var select = q("#f_variant_pick");
    var chosen = select && select.value;
    var variant = (card.artVariants || []).filter(function (item) { return item._artId === chosen; })[0];
    if (!variant) return;
    syncActiveVariant(card);
    card.img = variant.img;
    card.cutout = variant.cutout || null;
    card.fit = variant.fit || 0;
    card.pos = variant.pos || "50% 35%";
    card.zoom = variant.zoom || 1;
    card.activeVariant = variant._artId;
    save(); renderAll(); msg("Art variant applied.");
  }

  function deleteArtVariant() {
    var card = cc();
    var select = q("#f_variant_pick");
    var chosen = select && select.value;
    var index = (card.artVariants || []).findIndex(function (item) { return item._artId === chosen; });
    if (index < 0) return;
    if (!confirm("Delete this saved art variant?")) return;
    if (card.activeVariant === chosen) card.activeVariant = "";
    card.artVariants.splice(index, 1);
    save(); renderCardViaWindow(); renderPanel(); msg("Art variant deleted.");
  }

  function pushHistory() {
    hTimer = null;
    var j = pack({ cards: S.cards, sel: S.sel, total: S.total });
    if (history[hi] === j) return;
    history = history.slice(0, hi + 1);
    history.push(j);
    if (history.length > 40) history.shift();
    hi = history.length - 1;
    syncBar();
  }

  window.editorHistoryAction = function (step) { go(step); };
  window.editorHistoryState = function () { flush(); return { canUndo: hi > 0, canRedo: hi < history.length - 1 }; };

  function flush() { if (hTimer) { clearTimeout(hTimer); pushHistory(); } }

  function saveEditor() {
    persist();
    clearTimeout(hTimer);
    hTimer = setTimeout(pushHistory, 500);
    syncBar();
  }
  window.__kblRawEditorSave = saveEditor;

  function go(step) {
    flush();
    var n = hi + step;
    if (n < 0 || n >= history.length) return;
    hi = n;
    var s = unpack(history[hi]);
    S.cards = s.cards;
    S.sel = Math.max(0, Math.min(s.sel, s.cards.length - 1));
    S.total = s.total;
    persist();
    renderAll();
    syncBar();
  }

  /* ---------- Card rendering hook ---------- */

  var BACK =
    '<div class="face back"><div class="bk"><b>K</b><strong>KABLAMITY</strong>' +
    "<span>VICE CITY CARD SYSTEM</span><i>FAN-MADE · UNOFFICIAL</i></div></div>";

  function safeBackTint(value) {
    return /^#[0-9a-f]{6}$/i.test(value || "") ? String(value).toLowerCase() : "#ff4fa8";
  }

  function renderBackMarkup(d) {
    var style = Object.prototype.hasOwnProperty.call(BACK_OPTIONS, d.backStyle) ? d.backStyle : "custom";
    if (style === "custom" && d.backImg) {
      return '<div class="face back"><img class="kbl-card-back-art" alt="Custom card back" src="' + esc(d.backImg) + '"></div>';
    }
    if (Object.prototype.hasOwnProperty.call(BACK_ASSETS, style)) {
      return '<div class="face back"><img class="kbl-card-back-art" alt="' + esc(BACK_OPTIONS[style]) + ' card back" src="' + BACK_ASSETS[style] + '"></div>';
    }
    var title = String(d.backTitle || "KABLAMITY").slice(0, 40) || "KABLAMITY";
    var tint = safeBackTint(d.backTint);
    return (
      '<div class="face back"><div class="bk" style="--bk-tint:' + tint + '"><b>K</b>' +
      "<strong>" + esc(title.toUpperCase()) + "</strong>" +
      "<span>VICE CITY CARD SYSTEM</span><i>FAN-MADE · UNOFFICIAL</i></div></div>"
    );
  }

  function renderCardEditor() {
    baseRenderCard();
    var w = st.querySelector(".wrap");
    if (!w) return;
    var d = cc();
    w.style.setProperty("--fi", ((d.intensity == null ? 75 : +d.intensity) / 100).toFixed(2));
    if (viewMode === "back") {
      var c = w.querySelector(".card");
      if (c) c.innerHTML = renderBackMarkup(d);
    }
    kick();
  }

  /* ---------- Light loop: pointer, gyro, or a slow ambient sweep ---------- */

  var lastIn = 0;
  var asleep = false;
  var lastG = null;
  var stageVisible = true;
  var framePending = false;

  function ambient() {
    return prefs.ambient && !prefs.saver && !reduceMotionActive();
  }

  function scheduleTick() {
    if (framePending || document.hidden || !stageVisible) return;

    framePending = true;
    requestAnimationFrame(function () {
      framePending = false;
      window.tick();
    });
  }

  function kick() {
    if (document.hidden || !stageVisible) {
      asleep = true;
      return;
    }
    asleep = false;
    scheduleTick();
  }

  window.kick = window.wakeCardRenderer = kick;

  function touched() {
    if (window.kblMotionAllowed && !window.kblMotionAllowed()) return;
    lastIn = performance.now();
    kick();
  }

  window.tick = function () {
    if (document.hidden || !stageVisible) {
      asleep = true;
      return;
    }

    var now = performance.now();
    var amb = ambient();

    if (window.kblMotionAllowed && !window.kblMotionAllowed()) {
      tg.x = cu.x = 0.5;
      tg.y = cu.y = 0.5;
    }

    if (amb && now - lastIn > 2200) {
      tg.x = 0.5 + 0.3 * Math.sin(now / 2300);
      tg.y = 0.5 + 0.22 * Math.sin(now / 3100 + 1.3);
    }

    cu.x += (tg.x - cu.x) * 0.12;
    cu.y += (tg.y - cu.y) * 0.12;

    var w = st.querySelector(".wrap");
    if (w) {
      w.style.setProperty("--px", cu.x.toFixed(3));
      w.style.setProperty("--py", cu.y.toFixed(3));
      w.style.setProperty("--rx", ((0.5 - cu.y) * 16).toFixed(2) + "deg");
      w.style.setProperty("--ry", ((cu.x - 0.5) * 20).toFixed(2) + "deg");
      w.style.setProperty("--spark", cl((Math.abs(cu.x - 0.5) - 0.22) * 6).toFixed(2));
    }

    var moving = Math.abs(tg.x - cu.x) + Math.abs(tg.y - cu.y) > 0.0008;
    if (amb || moving || now - lastIn < 1500) scheduleTick();
    else asleep = true;
  };

  st.addEventListener("pointermove", touched);
  st.addEventListener("pointerdown", touched);
  st.addEventListener("pointerleave", kick);

  window.addEventListener("deviceorientation", function (e) {
    if (e.gamma == null) return;
    if (window.kblMotionAllowed && !window.kblMotionAllowed()) return;
    if (!lastG) {
      lastG = [e.gamma, e.beta];
      return;
    }
    if (Math.abs(e.gamma - lastG[0]) > 1.2 || Math.abs(e.beta - lastG[1]) > 1.2) {
      lastG = [e.gamma, e.beta];
      touched();
    }
  });

  function updateMotionVisibility() {
    var visible = !document.hidden && stageVisible;
    body.classList.toggle("motion-paused", !visible);

    if (visible) kick();
    else asleep = true;
  }

  document.addEventListener("visibilitychange", updateMotionVisibility);

  if ("IntersectionObserver" in window) {
    var stageObserver = new IntersectionObserver(function (entries) {
      stageVisible = entries.length > 0 && entries[0].isIntersecting;
      updateMotionVisibility();
    });
    stageObserver.observe(st);
  }

  updateMotionVisibility();


  /* ---------- Image import ---------- */

  window.loadImg = function (file) {
    var target = cc();
    if (!window.KBLImageImport) { msg("Image import is unavailable; reload the Studio and try again."); return; }
    processImage(file).then(function (data) {
      target.img = data.data;
      target.cutout = null;
      target.fit = data.fit;
      target.activeVariant = "";
      save(); renderCardViaWindow(); renderPanel(); msg("Art added");
    }).catch(function (err) {
      msg(err && err.message ? err.message : "Could not process that image.");
    });
  };

  window.loadCutout = function (file) {
    var target = cc();
    if (!window.KBLImageImport || !target.img) { msg("Add the artwork first, then add its cutout."); return; }
    processCutout(file, target.img).then(function (data) {
      target.cutout = data.data;
      save(); renderAll(); msg("Cutout added. It always shows; pick 2.5D breakout for depth movement.");
    }).catch(function (err) {
      msg(err && err.message ? err.message : "Could not process that cutout.");
    });
  };

  window.loadBackImg = function (file) {
    var target = cc();
    if (!window.KBLImageImport) { msg("Image import is unavailable; reload the Studio and try again."); return; }
    processImage(file).then(function (data) {
      target.backImg = data.data;
      if (target.backStyle === "custom") { /* custom artwork overrides the generated panel */ }
      save(); renderCardViaWindow(); renderPanel(); msg("Card back artwork added");
    }).catch(function (err) {
      msg(err && err.message ? err.message : "Could not process that image.");
    });
  };

  st.addEventListener("dragover", function (e) { e.preventDefault(); });
  st.addEventListener("drop", function (e) {
    e.preventDefault();
    var f = e.dataTransfer && e.dataTransfer.files[0];
    if (f && /^image\//.test(f.type)) loadImg(f);
  });

  /* ---------- PNG export: inline fonts, textures and art ---------- */

  /* ---------- Small HTML helpers ---------- */

  function field(label, html, cls) {
    return '<label class="f ' + (cls || "") + '"><span>' + label + "</span>" + html + "</label>";
  }

  function text(id, val, ph) {
    return '<input id="' + id + '" value="' + esc(val) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : "") + ' autocomplete="off">';
  }

  function stepper(id, val, min, max, label) {
    return (
      '<div class="step"><button type="button" data-st="-1" aria-label="Decrease">\u2212</button>' +
      '<input id="' + id + '"' + (label ? ' aria-label="' + label + '"' : "") + ' type="number" inputmode="numeric" min="' + min + '" max="' + max + '" value="' + esc(val) + '">' +
      '<button type="button" data-st="1" aria-label="Increase">+</button></div>'
    );
  }

  function slider(id, label, val) {
    return (
      '<label class="rng"><span>' + label + " <output>" + val + '%</output></span>' +
      '<input id="' + id + '" type="range" min="0" max="100" step="1" value="' + val + '"></label>'
    );
  }

  function seg(id, items, cur) {
    return (
      '<div class="seg" id="' + id + '" style="--b:#4ff0ff">' +
      items.map(function (it) {
        return '<button type="button" data-v="' + esc(it[0]) + '" aria-pressed="' + (String(cur) === String(it[0])) + '">' + it[1] + "</button>";
      }).join("") + "</div>"
    );
  }

  function check(id, label, on) {
    return '<label class="chk"><input type="checkbox" id="' + id + '"' + (on ? " checked" : "") + "><span>" + label + "</span></label>";
  }

  /* ---------- Tabs ---------- */

  var TABS = [["art", "Art"], ["look", "Look"], ["info", "Info"], ["stats", "Stats"], ["text", "Text"], ["more", "More"]];

  var panels = {
    art: function (d) {
      var pos = (d.pos || "50% 35%").split(" ");
      var x = parseFloat(pos[0]) || 50;
      var y = parseFloat(pos[1]) || 35;
      var h = '<label class="pick">Upload image<input type="file" accept="image/*" id="f_img" hidden></label>';
      h += '<p class="hint">' + (d.img
        ? "Image added. Upload another to replace it, or drop one onto the card."
        : "No image yet, so this card shows generated art. Upload an image to make this card review-ready, or drop an image onto the card.") + "</p>";
      if (d.img) {
        h += seg("fit", [["0", "Fill card"], ["1", "Fit with blur"]], d.fit ? 1 : 0);
        h += slider("f_py", "Move art up and down", y);
        if (!d.fit) h += slider("f_px", "Move art left and right", x);
        
        h += '<button type="button" id="b_rm" class="danger">Remove image</button>';
        if (!d.fit) {
          h += '<div class="sec">Subject cutout</div>';
          h += '<p class="hint">' + (d.cutout
            ? "Cutout added. It always shows. Choose 2.5D breakout in Effects to make it float when the card tilts."
            : "Optional. Upload this same picture with the background removed (a transparent PNG) and the subject will pop in front of the art, and float when you choose 2.5D breakout. On many phones you can long-press the subject in your gallery to cut it out.") + "</p>";
          h += '<label class="pick">' + (d.cutout ? "Replace cutout" : "Upload cutout") + '<input type="file" accept="image/png,image/webp" id="f_cut" hidden></label>';
          if (d.cutout) h += '<button type="button" id="b_cut_rm" class="danger">Remove cutout</button>';
        }
      }
      var variants = Array.isArray(d.artVariants) ? d.artVariants : [];
      h += '<details><summary>Advanced: art variants</summary><div class="sec">Saved art variants (' + variants.length + ')</div>';
      h += '<div class="g2"><select id="f_variant_pick" aria-label="Saved art variant"><option value="">Choose a saved variant</option>' + variants.map(function (variant) {
        return '<option value="' + esc(variant._artId) + '"' + (d.activeVariant === variant._artId ? ' selected' : '') + '>' + esc(variant.name || "Untitled variant") + '</option>';
      }).join("") + '</select><button type="button" id="b_variant_use"' + (variants.length ? "" : " disabled") + '>Use variant</button></div>';
      h += '<div class="g3"><button type="button" id="b_variant_save"' + (d.img ? "" : " disabled") + '>Save current as variant</button>' +
        '<button type="button" id="b_variant_delete"' + (variants.length ? "" : " disabled") + '>Delete selected</button>' +
        '<button type="button" id="b_variant_compare"' + (variants.length >= 2 ? "" : " disabled") + '>Compare variants</button></div></details>';
      return h;
    },

    look: function (d) {
      var cur = d.effect || "auto";
      var inten = d.intensity == null ? 75 : +d.intensity;
      var h = '<div class="f wide"><span>Rarity</span><div class="seg studio-look-carousel" id="studio-rarity">' + Object.keys(R).map(function (key) {
        return '<button type="button" class="studio-rarity-choice" data-rarity="' + key + '" aria-pressed="' + (d.rar === key) + '">' + esc(R[key].n) + '</button>';
      }).join("") + '</div></div>';
      h += field("Frame (independent of rarity)", '<select id="f_frame">' + Object.keys(FRAME_OPTIONS).map(function (key) {
        return '<option value="' + key + '"' + ((d.frame || "auto") === key ? " selected" : "") + '>' + esc(FRAME_OPTIONS[key]) + '</option>';
      }).join("") + '</select>', "wide");
      h += '<div class="chips studio-look-carousel" id="chips">' + Object.keys(FX).sort(function (a, b) { return (FX_TOP.indexOf(a) + 1 || 99) - (FX_TOP.indexOf(b) + 1 || 99); }).map(function (k) {
        return '<button type="button" class="chip' + (FX_TOP.indexOf(k) < 0 ? ' adv' : '') + '" data-fx="' + k + '" aria-pressed="' + (k === cur) + '"><i></i><span>' + esc(FX[k].n) + "</span></button>";
      }).join("") + "</div>";
      h += '<button type="button" id="b_fxall">Show / hide more effects</button>';
      h += '<p class="hint" id="fxd">' + esc(FX[cur].d) + "</p>";
      if (cur === "breakout" && d.img && !d.fit && !d.cutout) {
        h += '<p class="hint">No subject cutout yet, so the whole picture moves as one layer. Open Artwork and upload a transparent cutout for true 2.5D.</p>';
      }
      h += slider("f_int", "Effect strength", inten);
      h += '<div class="sec">Saved looks</div><div class="pres">';
      h += presets.map(function (p, i) {
        return '<span class="pr"><button type="button" data-pi="' + i + '">' + esc(p.name) + '</button><button type="button" data-pd="' + i + '" aria-label="Delete ' + esc(p.name) + '">\u00d7</button></span>';
      }).join("");
      h += '<button type="button" id="b_prs" class="ghost">Save this look</button></div>';
      return h;
    },

    info: function (d) {
      var cr = crew(d.type);
      var loc = d.type === "location";
      var h = field("Card name", text("f_name", d.name), "wide");
      h += '<div class="g2">';
      h += field("Card type", '<select id="f_type">' + opts(Object.keys(TY), d.type, function (x) { return TY[x].l; }) + "</select>");
      h += field("Card number", text("f_no", d.no));
      h += loc
        ? field("Heat limit", stepper("f_lim", d.limit, 3, 9))
        : field("Cost", stepper("f_cost", d.cost, 0, 9));
      if (cr) h += field("Heat pips", stepper("f_heat", d.heat, 0, 4));
      h += "</div>";
      h += field("Subtype", text("f_sub", d.sub, "Driver, Long Gun, Heist"), "wide");
      h += '<details class="info-advanced"><summary>Advanced: variant and tags</summary>' +
        field("Variant", text("f_var", d.variant, "Leave blank for the base card"), "wide") +
        field("Tags", text("f_tags", d.tags, "Comma separated, used by Specials"), "wide") +
        '</details>';
      return h;
    },

    stats: function (d) {
      var h = '<p class="hint">' + (TY[d.type].powerIndex === 0 ? "DMG is this card’s Power and glows gold." : "The highest value is this card’s Power and glows gold.") + "</p>";
      [0, 1, 2].forEach(function (i) {
        h += '<div class="stat"><input id="f_sl' + i + '" maxlength="6" aria-label="Stat ' + (i + 1) + ' label" value="' + esc(d.st[i][0]) + '">' +
          stepper("f_sv" + i, d.st[i][1], 0, 10, "Stat " + (i + 1) + " value") + "</div>";
      });
      return h;
    },

    text: function (d) {
      return (
        '<div class="sec">Special timing</div>' +
        seg("spk", [["", "None"], ["When played", "When played"], ["Ongoing", "Ongoing"]], d.spk || "") +
        field("Special name", text("f_spn", d.spn), "wide") +
        field("What it does", '<textarea id="f_spt" rows="4">' + esc(d.spt) + "</textarea>", "wide") +
        field("Flavour text (shown on the card)", '<textarea id="f_fl" rows="3">' + esc(d.fl) + "</textarea>", "wide")
      );
    },

    more: function (d) {
      var rd = [["Name", d.name], ["Number", d.no], ["Ability", d.spn || d.spt], ["Art", d.img], ["Tags", d.tags]]
        .map(function (x) { return '<span class="rd ' + (x[1] ? "yes" : "no") + '">' + (x[1] ? "\u2713 " : "\u25cb ") + x[0] + "</span>"; }).join("");
      return (
        '<div class="sec">Set</div><div class="g2">' +
        field("Cards in set", stepper("f_tot", S.total, 1, 999)) +
        '</div><div class="sec">Card</div><div class="g2"><button type="button" id="b_dup" style="--b:#4ff0ff">Duplicate</button>' +
        '<button type="button" id="b_del" style="--b:#ff3b4a">Delete</button></div>' +
        '<div class="sec">Preview</div><div class="g3"><button type="button" id="b_cmp" style="--b:#888">Before and after</button>' +
        '<button type="button" id="b_back" style="--b:#888">' + (viewMode === "back" ? "Show front" : "Show back") + "</button>" +
        '<button type="button" id="b_full" style="--b:#888">Fullscreen</button></div>' +
        '<div class="sec">Art review</div><div class="g2">' +
        field("Art status", '<select id="f_artStatus"><option value="pending"' + ((d.artStatus || "pending") === "pending" ? " selected" : "") + '>Pending art</option><option value="draft"' + (d.artStatus === "draft" ? " selected" : "") + '>Draft</option><option value="approved"' + (d.artStatus === "approved" ? " selected" : "") + '>Approved</option></select>') +
        field("Set decision", '<select id="f_decision"><option value="keep"' + ((d.decision || "maybe") === "keep" ? " selected" : "") + '>Keep</option><option value="maybe"' + ((d.decision || "maybe") === "maybe" ? " selected" : "") + '>Maybe</option><option value="cut"' + (d.decision === "cut" ? " selected" : "") + '>Cut</option></select>') +
        '</div>' +
        '<div class="sec">Apply one effect to every card of a rarity</div><div class="g3 apply">' +
        '<select id="ba_r" aria-label="Rarity">' + opts(Object.keys(R), "common", function (x) { return R[x].n; }) + "</select>" +
        '<select id="ba_e" aria-label="Effect">' + opts(Object.keys(FX), d.effect || "auto", function (x) { return FX[x].n; }) + "</select>" +
        '<button type="button" id="b_ba" style="--b:#4ff0ff">Apply</button></div>' +
        '<div class="sec">Display</div>' +
        check("p_ambient", "Ambient light (the card shimmers when idle)", prefs.ambient) +
        check("p_saver", "Battery saver (less motion and blur)", prefs.saver) +
        field("Reduced motion",
          '<select id="p_reduceMode">' +
          '<option value="system"' + (prefs.reduceMode === "system" ? " selected" : "") + '>System preference</option>' +
          '<option value="on"' + (prefs.reduceMode === "on" ? " selected" : "") + '>On</option>' +
          '<option value="off"' + (prefs.reduceMode === "off" ? " selected" : "") + '>Off</option>' +
          '</select>') +
        field("PNG export resolution",
          '<select id="p_exportScale">' +
          '<option value="2"' + (prefs.exportScale === 2 ? " selected" : "") + '>2× — lower memory</option>' +
          '<option value="3"' + (prefs.exportScale === 3 ? " selected" : "") + '>3× — higher detail</option>' +
          '</select>') +
        '<div class="sec">Card back (this card)</div>' +
        '<div class="g2">' +
        field("Back style", '<select id="f_backStyle">' + Object.keys(BACK_OPTIONS).map(function (key) {
          return '<option value="' + key + '"' + ((d.backStyle || "custom") === key ? " selected" : "") + '>' + esc(BACK_OPTIONS[key]) + '</option>';
        }).join("") + '</select>') +
        field("Back title", text("f_backTitle", d.backTitle || "KABLAMITY", "KABLAMITY")) +
        '</div>' +
        '<div class="g2">' +
        field("Back tint", '<input type="color" id="f_backTint" value="' + esc(safeBackTint(d.backTint)) + '">') +
        '<label class="pick">' + (d.backImg ? "Replace back artwork" : "Upload back artwork") + '<input type="file" accept="image/*" id="f_backImg" hidden></label>' +
        '</div>' +
        (d.backImg ? '<button type="button" id="b_back_rm" style="--b:#ff3b4a">Remove back artwork</button>' : "") +
        check("p_contrast", "High contrast", prefs.contrast) +
        '<div class="sec">Checklist</div><div class="rds">' + rd + "</div>" +
        '<button type="button" id="b_rst" class="danger">Reset everything</button>'
      );
    }
  };

  function renderPanel() {
    var tp = q("#tp");
    if (!tp) return;
    var d = cc();
    if (tab !== "info") { var was = tp.querySelector("details[open]"); tp.innerHTML = panels[tab](d); var more = tp.querySelector("details"); if (was && more) more.open = true; return; }
    var open = tp.querySelector("details[open]") ? " open" : "";
    tp.innerHTML =
      '<div data-block="info">' + panels.info(d) + '</div>' +
      '<div class="only-rarity" data-block="rarity">' + panels.look(d) + '</div>' +
      (q('.tabs [data-tab="stats"]') ? '<div data-block="stats">' + panels.stats(d) + '</div>' : '') +
      '<div data-block="text">' + panels.text(d) + '</div>' +
      "<details data-block='more'" + open + "><summary>Advanced options</summary>" + panels.more(d) + "</details>";
  }

  function buildEditorEditor() {
    var cr = crew(cc().type);
    if (tab === "stats" && !cr) tab = "info";
    ed.innerHTML =
      '<div class="tabs" role="tablist">' +
      TABS.filter(function (t) { return t[0] !== "stats" || cr; }).map(function (t) {
        return '<button type="button" role="tab" data-tab="' + t[0] + '" aria-selected="' + (t[0] === tab) + '">' + t[1] + "</button>";
      }).join("") + '</div><div class="tp" id="tp"></div>';
    renderPanel();
  }

  /* ---------- Editor events (delegated, so they survive rebuilds) ---------- */

  var SETTERS = {
    f_name: function (d, v) { d.name = v; },
    f_no: function (d, v) { d.no = v; },
    f_cost: function (d, v) { d.cost = v; },
    f_lim: function (d, v) { d.limit = v; },
    f_heat: function (d, v) { d.heat = +v; },
    f_sub: function (d, v) { d.sub = v; },
    f_var: function (d, v) { d.variant = v; },
    f_tags: function (d, v) { d.tags = v; },
    f_spn: function (d, v) { d.spn = v; },
    f_spt: function (d, v) { d.spt = v; },
    f_fl: function (d, v) { d.fl = v; },
    f_int: function (d, v) { d.intensity = +v; },
    f_backTitle: function (d, v) { d.backTitle = String(v || "").slice(0, 40); },
    f_backTint: function (d, v) { d.backTint = safeBackTint(v); },
    f_tot: function () { S.total = +q("#f_tot").value || 50; },
    f_px: function (d) { setPos(d); },
    f_py: function (d) { setPos(d); }
  };

  function setPos(d) {
    var x = q("#f_px");
    var y = q("#f_py");
    var old = (d.pos || "50% 35%").split(" ");
    d.pos = (x ? x.value : parseFloat(old[0]) || 50) + "% " + (y ? y.value : parseFloat(old[1]) || 35) + "%";
  }

  function commit() { save(); renderCardViaWindow(); renderSel(); }

  ed.addEventListener("input", function (e) {
    var t = e.target;
    var id = t.id;
    var d = cc();

    if (t.type === "range") {
      var o = q("output", t.parentNode);
      if (o) o.textContent = t.value + "%";
    }
    if (id === "f_img") { if (t.files[0]) loadImg(t.files[0]); t.value = ""; return; }
    if (id === "f_cut") { if (t.files[0]) loadCutout(t.files[0]); t.value = ""; return; }
    if (id === "f_backImg") { if (t.files[0]) loadBackImg(t.files[0]); t.value = ""; return; }
    if (/^p_/.test(id) && t.type === "checkbox") {
      prefs[id.slice(2)] = t.checked;
      applyPrefs();
      return;
    }


    var m = id.match(/^f_s([lv])(\d)$/);
    if (m) { d.st[+m[2]][m[1] === "l" ? 0 : 1] = t.value; commit(); return; }

    if (id === "f_type") {
      d.type = t.value;
      var df = TY[d.type].d;
      d.st = df.map(function (l, i) { return [l, (d.st && d.st[i] && +d.st[i][1]) || 5]; });
      if (!d.limit) d.limit = 6;
      if (!df.length) d.heat = 0;
      save();
      renderAll();
      return;
    }

    if (SETTERS[id]) { SETTERS[id](d, t.value); commit(); }
  });

  ed.addEventListener("change", function (e) {
    if (e.target.id === "p_reduceMode") {
      prefs.reduceMode = e.target.value;
      applyPrefs();
      return;
    }
    if (e.target.id === "p_exportScale") {
      prefs.exportScale = Number(e.target.value) === 2 ? 2 : 3;
      applyPrefs();
      return;
    }
    if (e.target.id === "f_backStyle") {
      cc().backStyle = BACK_OPTIONS[e.target.value] ? e.target.value : "custom";
      save();
      renderCardViaWindow();
      renderPanel();
      return;
    }
    if (e.target.id === "f_img" && e.target.files[0]) { loadImg(e.target.files[0]); e.target.value = ""; }
    if (e.target.id === "f_cut" && e.target.files[0]) { loadCutout(e.target.files[0]); e.target.value = ""; }
    if (e.target.id === "f_backImg" && e.target.files[0]) { loadBackImg(e.target.files[0]); e.target.value = ""; }
    if (e.target.id === "f_frame") { cc().frame = FRAME_OPTIONS[e.target.value] ? e.target.value : "auto"; commit(); }
    if (e.target.id === "f_artStatus") { cc().artStatus = ["pending", "draft", "approved"].indexOf(e.target.value) >= 0 ? e.target.value : "pending"; commit(); }
    if (e.target.id === "f_decision") { cc().decision = ["keep", "maybe", "cut"].indexOf(e.target.value) >= 0 ? e.target.value : "maybe"; commit(); }
  });


  ed.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b || !ed.contains(b)) return;
    var d = cc();

    if (b.dataset.tab) {
      tab = b.dataset.tab;
      [].forEach.call(ed.querySelectorAll(".tabs button"), function (x) { x.setAttribute("aria-selected", x === b); });
      renderPanel();
      return;
    }

    if (b.dataset.st) {
      var i = b.parentNode.querySelector("input");
      i.value = Math.max(+i.min, Math.min(+i.max, (+i.value || 0) + +b.dataset.st));
      i.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }

    if (b.classList.contains("chip")) {
      d.effect = b.dataset.fx;
      [].forEach.call(ed.querySelectorAll(".chip"), function (x) { x.setAttribute("aria-pressed", x === b); });
      q("#fxd").textContent = FX[d.effect].d;
      commit();
      return;
    }

    if (b.classList.contains("studio-rarity-choice")) {
      d.rar = R[b.dataset.rarity] ? b.dataset.rarity : "common";
      [].forEach.call(ed.querySelectorAll(".studio-rarity-choice"), function (x) {
        x.setAttribute("aria-pressed", x === b);
      });
      commit();
      return;
    }

    if (b.dataset.pi != null) {
      var p = presets[+b.dataset.pi];
      if (p) { d.effect = p.effect; d.intensity = p.intensity; commit(); renderPanel(); }
      return;
    }
    if (b.dataset.pd != null) {
      presets.splice(+b.dataset.pd, 1);
      write("kbl_effect_presets", presets);
      renderPanel();
      return;
    }

    if (b.parentNode.classList.contains("seg")) {
      if (b.parentNode.id === "fit") { if (+b.dataset.v !== (d.fit ? 1 : 0)) { var other = d.posAlt || "50% 35%"; d.posAlt = d.pos || "50% 35%"; d.pos = other; d.fit = +b.dataset.v; } commit(); renderPanel(); }
      else { d.spk = b.dataset.v; [].forEach.call(b.parentNode.children, function (x) { x.setAttribute("aria-pressed", x === b); }); commit(); }
      return;
    }

    switch (b.id) {
      case "b_rm": d.img = null; d.cutout = null; d.fit = 0; save(); renderCardViaWindow(); renderPanel(); break;
      case "b_cut_rm": d.cutout = null; save(); renderCardViaWindow(); renderPanel(); msg("Cutout removed."); break;
      case "b_back_rm": d.backImg = null; save(); renderCardViaWindow(); renderPanel(); msg("Back artwork removed."); break;
      case "b_variant_save": saveArtVariant(); break;
      case "b_variant_use": useArtVariant(); break;
      case "b_variant_delete": deleteArtVariant(); break;
      case "b_variant_compare": compareArtVariants(); break;
      case "b_prs":
        var name = FX[d.effect || "auto"].n + " " + (d.intensity == null ? 75 : d.intensity) + "%";
        presets.push({ name: name, effect: d.effect || "auto", intensity: d.intensity == null ? 75 : +d.intensity });
        write("kbl_effect_presets", presets);
        renderPanel();
        break;
      case "b_dup":
        S.cards.splice(S.sel + 1, 0, clone(d));
        S.sel++;
        save();
        renderAll();
        msg("Card duplicated");
        break;
      case "b_del":
        if (S.cards.length < 2) { msg("Keep at least one card"); break; }
        S.cards.splice(S.sel, 1);
        S.sel = Math.max(0, S.sel - 1);
        save();
        renderAll();
        msg("Card deleted. Tap Undo to bring it back.");
        break;
      case "b_cmp": compare(); break;
      case "b_back":
        viewMode = viewMode === "front" ? "back" : "front";
        b.textContent = viewMode === "back" ? "Show front" : "Show back";
        renderCardViaWindow();
        break;
      case "b_full": setFs(true); break;
      case "b_ba":
        var rar = q("#ba_r").value;
        var fx = q("#ba_e").value;
        var n = 0;
        S.cards.forEach(function (c) { if (c.rar === rar) { c.effect = fx; n++; } });
        save();
        renderCardViaWindow();
        msg("Applied " + FX[fx].n + " to " + n + " " + R[rar].n + " card" + (n === 1 ? "" : "s") + ". Tap Undo to revert.");
        break;
      case "b_rst":
        if (!confirm("Reset all cards and settings to defaults? A full project backup will be exported first. Continue?")) break;
        if (typeof window.kblExportProject === "function") {
          if (!window.kblExportProject()) { msg("Backup export failed; reset cancelled."); break; }
        } else if (!confirm("The backup tool is unavailable. Reset without a project backup?")) {
          break;
        }
        setTimeout(function () {
          clearTimeout(persistTimer);
          persistTimer = null;
          try { localStorage.removeItem(STORAGE_KEY); } catch (err) {}
          location.reload();
        }, 500);
        break;
    }
  });

  /* ---------- Before and after, fullscreen ---------- */

  function compareArtVariants() {
    var card = cc();
    var variants = (card.artVariants || []).filter(function (variant) {
      return variant && typeof variant.img === "string" && /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(variant.img) && variant.img.length <= 28 * 1024 * 1024;
    });
    if (variants.length < 2) { msg("Save at least two image variants to compare them."); return; }
    var modal = document.getElementById("md");
    modal.innerHTML = '<div class="mb studio-modal variant-compare" role="dialog" aria-modal="true" aria-labelledby="studio-variant-compare-title"><button class="studio-close" data-close>Close</button><h3 id="studio-variant-compare-title">Art variant comparison</h3><div class="variant-compare-grid">' + variants.map(function (variant, index) {
      return '<figure><figcaption>' + esc(variant.name || ("Variant " + (index + 1))) + (variant._artId === card.activeVariant ? ' · Active' : '') + '</figcaption><img alt="' + esc(variant.name || ("Art variant " + (index + 1))) + '" src="' + esc(variant.img) + '" style="object-fit:' + (variant.fit ? "contain" : "cover") + '"></figure>';
    }).join("") + '</div></div>';
    modal.hidden = false;
    var close = q("[data-close]", modal);
    if (close) close.addEventListener("click", function () { modal.hidden = true; modal.innerHTML = ""; });
  }

  function compare() {
    flush();
    if (hi < 1) { msg("Nothing to compare yet. Make a change first."); return; }
    var live = { cards: S.cards, sel: S.sel, total: S.total };
    var vm = viewMode;
    viewMode = "front";
    var prev = unpack(history[hi - 1]);
    S.cards = prev.cards; S.sel = Math.max(0, Math.min(prev.sel, prev.cards.length - 1)); S.total = prev.total;
    renderCardViaWindow();
    var before = st.innerHTML;
    S.cards = live.cards; S.sel = live.sel; S.total = live.total;
    viewMode = vm;
    renderCardViaWindow();
    var after = st.innerHTML;
    var m = document.getElementById("md");
    m.innerHTML = '<div class="mb studio-modal cmp" role="dialog" aria-modal="true" aria-labelledby="studio-before-after-title"><button class="studio-close" data-close>Close</button><h3 id="studio-before-after-title">Before and after</h3><div class="cmpgrid"><div><b>Before</b>' + before +
      "</div><div><b>After</b>" + after + '</div></div><p style="font-size:14px;opacity:.8">Compares your last change.</p></div>';
    m.hidden = false;
    m.querySelector("[data-close]").addEventListener("click", function () { m.hidden = true; m.innerHTML = ""; });
  }

  function setFs(on) {
    body.classList.toggle("fs", on);
    var x = q("#fsx");
    if (on && !x) {
      x = document.createElement("button");
      x.id = "fsx";
      x.type = "button";
      x.textContent = "Close";
      x.onclick = function () { setFs(false); }
      body.appendChild(x);
    }
    if (!on && x) x.remove();
    kick();
  }

  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setFs(false); });
  dock.addEventListener("click", function (e) {
    if (body.classList.contains("fs") && !e.target.closest(".wrap")) setFs(false);
  });

  /* ---------- Toolbar ---------- */

  function drawBar() {
    var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    var tilt = ios && window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function";
    bar.innerHTML =
      '<button type="button" id="t_undo" style="--b:#888">\u21b6 Undo</button>' +
      '<button type="button" id="t_redo" style="--b:#888">\u21b7 Redo</button>' +
      '<button type="button" id="t_pin" class="pinbtn" style="--b:#4ff0ff" aria-pressed="' + !!prefs.pin + '">Pin card</button>' +
      (tilt ? '<button type="button" id="t_tilt" style="--b:#ff4fa8">Enable tilt</button>' : "") +
      '<button type="button" id="t_exp" class="primary">Export PNG</button>' +
      '<span class="msg" id="msg"></span>';
    syncBar();
  }

  function syncBar() {
    var u = q("#t_undo");
    var r = q("#t_redo");
    if (u) u.disabled = hi <= 0 && !hTimer;
    if (r) r.disabled = hi >= history.length - 1;
    var mobileUndo = q('#studio-mobile-menu [data-studio="undo"]');
    var mobileRedo = q('#studio-mobile-menu [data-studio="redo"]');
    if (mobileUndo) mobileUndo.disabled = hi <= 0 && !hTimer;
    if (mobileRedo) mobileRedo.disabled = hi >= history.length - 1;
  }
  window.syncEditorHistoryUI = syncBar;

  bar.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    if (b.id === "t_undo") go(-1);
    else if (b.id === "t_redo") go(1);
    else if (b.id === "t_pin") { prefs.pin = !prefs.pin; applyPrefs(); }
    else if (b.id === "t_exp") exportPng();
    else if (b.id === "t_tilt") {
      DeviceOrientationEvent.requestPermission().then(function (r) { if (r === "granted") b.remove(); });
    }
  });

  /* ---------- Keyboard-aware pinning, dock height ---------- */

  var TYPING = "input:not([type=range]):not([type=checkbox]):not([type=file]), textarea";

  document.addEventListener("focusin", function (e) {
    if (e.target.matches && e.target.matches(TYPING)) body.classList.add("typing");
  });
  document.addEventListener("focusout", function () {
    setTimeout(function () {
      var a = document.activeElement;
      if (!a || !a.matches(TYPING)) body.classList.remove("typing");
    }, 80);
  });

  if (window.ResizeObserver) new ResizeObserver(syncDock).observe(dock);
  window.addEventListener("resize", syncDock);
  window.addEventListener("pagehide", flushPersist);
  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "hidden") flushPersist();
  });

  /* ---------- Start ---------- */

  applyPrefs();
  if (migratedCards) persist();
  renderAll();
export { buildEditorEditor as buildEditor, renderCardEditor as renderCardEditorFn, saveEditor };

document.addEventListener("click", function (event) {
  if (event.target.id === "b_fxall") document.getElementById("chips").classList.toggle("all");
});
