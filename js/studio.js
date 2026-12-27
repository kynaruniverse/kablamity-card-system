/* Kablamity Card Creator Studio layer — ES module (B3 Phase 3).
   Scope: artwork/card-design evaluation and card-production tooling only. No game runtime. */
import { S, FX, TY, R, SK, FRAME_OPTIONS, bg, btn, crew, tg, sheet, renderAll as appRenderAll, renderCard as appRenderCard, save as appSave } from "./app.js";
import { KBLStorage } from "./storage.js";
import { processImage } from "./image-import.js";
import { buildEditor as editorBuildEditor, renderCardEditorFn } from "./editor.js";
import { PDFDocument, rgb, StandardFonts } from "./vendor/pdf-lib.min.js";

  var root = document.documentElement;
  var body = document.body;
  var md = document.getElementById("md");
  var dock = document.getElementById("dock");
  var panel = document.getElementById("panel");
  var stage = document.getElementById("stage");
  var bar = document.getElementById("labbar");
  var originalRender = renderCardEditorFn;
  var originalBuild = editorBuildEditor;
  var originalSave = appSave;
  var renderAll = appRenderAll;
  function save() {
    if (typeof window.__kblComposedSave === "function") return window.__kblComposedSave();
    if (typeof window.save === "function" && window.save !== save) return window.save.apply(this, arguments);
    return appSave.apply(this, arguments);
  }
  var galleryState = {
    query: "",
    type: "all",
    rar: "all",
    art: "all",
    status: "all",
    decision: "all",
    sort: "order",
    selected: {},
    texture: "holo-rainbow",
  };
  var theme = localStorage.getItem("kbl_workspace_theme") || "gunmetal";
  var accentColor = localStorage.getItem("kbl_workspace_accent") || "#ff4fa8";
  var BACKUP_KEY = "kbl_last_backup";
  var gesture = null;
  var artPointers = {};
  var artPinch = null;
  var saveTimer = null;
  var statusText = "Saved locally";
  var PRINT_GUIDES = {
    none: "",
    bleed: "assets/print/bleed-guide.svg",
    crop: "assets/print/crop-marks.svg",
    safe: "assets/print/safe-area.svg",
  };

  function newCardId() {
    return (
      "kbl-" +
      Date.now().toString(36) +
      "-" +
      Math.random().toString(36).slice(2, 10)
    );
  }
  function ensureCardIds() {
    var seen = {};
    (S.cards || []).forEach(function (card) {
      if (!card._studioId || seen[card._studioId]) card._studioId = newCardId();
      seen[card._studioId] = true;
    });
  }
  function assignNewCardId(card) {
    card._studioId = newCardId();
    return card;
  }
  ensureCardIds();

  var THEMES = {
    default: { n: "Studio Light", c: "#f0ebf5" },
    cyber: { n: "Cyber Neon", c: "#100824" },
    ocean: { n: "Ocean Drive", c: "#06212a" },
    gunmetal: { n: "Gunmetal Dark", c: "#11151d" },
  };

  var TEXTURES = {
    none: { n: "No texture", file: "" },
    "holo-rainbow": { n: "Holo rainbow", file: "holo-rainbow.svg" },
    "geometric-shards": { n: "Geometric shards", file: "geometric-shards.svg" },
    "liquid-chrome": { n: "Liquid chrome", file: "liquid-chrome.svg" },
    "carbon-fiber": { n: "Carbon fiber", file: "carbon-fiber.svg" },
    "neon-grid": { n: "Neon grid", file: "neon-grid.svg" },
    "ember-specks": { n: "Ember specks", file: "ember-specks.svg" },
  };

  function q(s, r) {
    return (r || document).querySelector(s);
  }
  function qa(s, r) {
    return [].slice.call((r || document).querySelectorAll(s));
  }
  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c];
    });
  }
  function clone(v) {
    return JSON.parse(JSON.stringify(v));
  }
  function slug(v) {
    return (
      String(v || "card")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || "card"
    );
  }
  function current() {
    return window.cc ? window.cc() : S.cards[S.sel];
  }
  function setStatus(t, kind) {
    statusText = t;
    var nodes = qa("[data-studio-status]");
    nodes.forEach(function (n) {
      n.textContent = t;
      n.dataset.state = kind || "saved";
    });
    var mobileSaved = q("#studio-mobile-saved");
    if (mobileSaved) {
      mobileSaved.textContent = kind === "saving" ? "Saving…" : kind === "error" ? "Needs attention" : "Saved";
      mobileSaved.dataset.state = kind || "saved";
    }
  }
  function backupLabel() {
    return backupInfo().text;
  }
  function backupInfo() {
    var value = "";
    try { value = localStorage.getItem(BACKUP_KEY) || ""; } catch (err) {}
    if (!value) return { state: "warning", text: "No project backup yet. Export a backup to keep a separate copy." };
    var date = new Date(value);
    if (isNaN(date.getTime())) return { state: "warning", text: "Last backup time is unknown. Export a fresh backup." };
    var days = Math.floor((Date.now() - date.getTime()) / 86400000);
    if (days < 1) return { state: "ok", text: "Last backup: today." };
    if (days < 14) return { state: "ok", text: "Last backup: " + days + " day" + (days === 1 ? "" : "s") + " ago." };
    if (days < 30) return { state: "warning", text: "Last backup: " + days + " days ago. Export a fresh backup." };
    return { state: "critical", text: "Last backup: " + days + " days ago. Export a backup soon." };
  }
  function updateBackupLabel() {
    var info = backupInfo();
    qa(".studio-backup-status").forEach(function (node) {
      node.textContent = info.text;
      node.dataset.state = info.state;
    });
  }
  function commit(message) {
    save();
    setStatus(message || "Saved locally", message ? "saving" : "saved");
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      identity();
    }, 650);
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
    qa("[data-studio-theme]").forEach(function (x) {
      x.value = theme;
    });
  }

  function applyAccent(next) {
    accentColor = /^#[0-9a-f]{6}$/i.test(next || "") ? next : "#ff4fa8";
    root.style.setProperty("--studio-accent", accentColor);
    localStorage.setItem("kbl_workspace_accent", accentColor);
    qa("[data-studio-accent]").forEach(function (input) {
      input.value = accentColor;
    });
  }

  function setEditorSheet(open, restoreFocus) {
    var sheet = q("#editor-sheet");
    if (!sheet) return;
    sheet.open = !!open;
    var mobile = window.matchMedia("(max-width: 720px)").matches;
    body.classList.toggle("mobile-editor-open", mobile && sheet.open);
    var button = q('#studio-mobile-actions [data-studio="edit-sheet"]');
    if (button) button.setAttribute("aria-expanded", String(mobile && sheet.open));
    if (restoreFocus && button) button.focus({ preventScroll: true });
  }

  function setEditorContext(label) {
    var summary = q("#editor-sheet > summary");
    if (summary) summary.textContent = label || "Edit card";
  }

  function openEditorTab(tab, contextLabel) {
    setEditorContext(contextLabel || "Edit card");
    setEditorSheet(true);
    window.requestAnimationFrame(function () {
      var section = tab === "art" ? "artwork" : tab === "look" ? "effects" : "details";
      var nav = q('[data-design-section="' + section + '"]');
      var button = q('.tabs [data-tab="' + tab + '"]');
      if (nav) nav.click();
      else if (button) button.click();
    });
  }


  function syncMobileViewport() {
    if (!window.matchMedia("(max-width: 720px)").matches) {
      root.style.removeProperty("--studio-visible-height");
      root.style.removeProperty("--studio-keyboard-inset");
      return;
    }
    var viewport = window.visualViewport;
    var visibleHeight = viewport ? viewport.height : window.innerHeight;
    var active = document.activeElement;
    var editing =
      active &&
      active.matches &&
      active.matches(
        'input:not([type="button"]):not([type="submit"]):not([type="reset"]):not([type="color"]),textarea,[contenteditable="true"]',
      ) &&
      active.closest("#editor-sheet");
    var keyboardInset = 0;
    if (viewport && editing) {
      var hiddenHeight = window.innerHeight - (viewport.offsetTop + viewport.height);
      if (hiddenHeight > 120) keyboardInset = hiddenHeight;
    }
    root.style.setProperty(
      "--studio-visible-height",
      Math.max(180, visibleHeight) + "px",
    );
    root.style.setProperty("--studio-keyboard-inset", keyboardInset + "px");
  }

  function installMobileViewport() {
    syncMobileViewport();
    window.addEventListener("resize", syncMobileViewport, { passive: true });
    window.addEventListener("orientationchange", syncMobileViewport, {
      passive: true,
    });
    document.addEventListener("focusin", syncMobileViewport, true);
    document.addEventListener("focusout", function () {
      window.requestAnimationFrame(syncMobileViewport);
    }, true);
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", syncMobileViewport, {
        passive: true,
      });
      window.visualViewport.addEventListener("scroll", syncMobileViewport, {
        passive: true,
      });
    }
  }

  function installSheetGestures(sheet) {
    var handle = q(":scope > summary", sheet);
    if (!handle || handle.dataset.dismissBound) return;
    handle.dataset.dismissBound = "1";
    var start = null;
    var suppressClick = false;
    handle.addEventListener("click", function (event) {
      if (!suppressClick) return;
      suppressClick = false;
      event.preventDefault();
      event.stopImmediatePropagation();
    });
    handle.addEventListener("pointerdown", function (event) {
      if (event.pointerType !== "touch" || !event.isPrimary) return;
      start = { x: event.clientX, y: event.clientY, id: event.pointerId };
    }, { passive: true });
    handle.addEventListener("pointerup", function (event) {
      if (!start || event.pointerId !== start.id) return;
      var dx = event.clientX - start.x;
      var dy = event.clientY - start.y;
      start = null;
      if (dy < 64 || dy < Math.abs(dx) * 1.2) return;
      suppressClick = true;
      window.setTimeout(function () { suppressClick = false; }, 350);
      event.preventDefault();
      setEditorSheet(false);
    });
    handle.addEventListener("pointercancel", function () {
      start = null;
    }, { passive: true });
  }

  function installCardSwipe() {
    if (!stage || stage.dataset.swipeBound) return;
    stage.dataset.swipeBound = "1";
    var start = null;
    stage.addEventListener("pointerdown", function (event) {
      if (event.pointerType !== "touch" || !event.isPrimary) return;
      if (event.target.closest("button,input,select,textarea,a,.artl,[data-studio-field],[data-no-swipe]")) return;
      start = { x: event.clientX, y: event.clientY, id: event.pointerId };
    }, { passive: true });
    stage.addEventListener("pointerup", function (event) {
      if (!start || event.pointerId !== start.id) return;
      var dx = event.clientX - start.x;
      var dy = event.clientY - start.y;
      start = null;
      if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.35) return;
      selectCard(S.sel + (dx < 0 ? 1 : -1));
    }, { passive: true });
    stage.addEventListener("pointercancel", function () { start = null; }, { passive: true });
  }

  function readiness(c) {
    var problems = [];
    if (!c.name) problems.push("name");
    if (!c.no) problems.push("number");
    if (!c.type) problems.push("type");
    if (!c.rar) problems.push("rarity");
    if (!c.img) problems.push("artwork");
    if (!c.spn && !c.spt) problems.push("ability");
    if (
      window.crew &&
      crew(c.type) &&
      (!c.st ||
        c.st.some(function (x) {
          return x[1] == null || x[1] === "";
        }))
    )
      problems.push("stats");
    return { ok: problems.length === 0, problems: problems };
  }

  function setStats() {
    var cards = S.cards || [];
    var ready = cards.filter(function (c) {
      return readiness(c).ok;
    }).length;
    var art = cards.filter(function (c) {
      return !!c.img;
    }).length;
    var abilities = cards.filter(function (c) {
      return c.spn || c.spt;
    }).length;
    var numbers = {};
    cards.forEach(function (c) {
      numbers[c.no] = (numbers[c.no] || 0) + 1;
    });
    var duplicateNumbers = Object.keys(numbers).filter(function (n) {
      return numbers[n] > 1;
    }).length;
    return {
      total: cards.length,
      ready: ready,
      art: art,
      abilities: abilities,
      duplicateNumbers: duplicateNumbers,
    };
  }

  function galleryItems() {
    var query = galleryState.query.toLowerCase();
    var cards = S.cards
      .map(function (c, i) {
        return { c: c, i: i };
      })
      .filter(function (x) {
        var c = x.c;
        return (
          (!query ||
            (c.name + " " + c.no + " " + c.tags).toLowerCase().indexOf(query) >=
              0) &&
          (galleryState.type === "all" || c.type === galleryState.type) &&
          (galleryState.rar === "all" || c.rar === galleryState.rar) &&
          (galleryState.art === "all" ||
            (galleryState.art === "ready" ? !!c.img : !c.img)) &&
          (galleryState.status === "all" ||
            (c.artStatus || "pending") === galleryState.status) &&
          (galleryState.decision === "all" ||
            (c.decision || "maybe") === galleryState.decision)
        );
      });
    if (galleryState.sort !== "order")
      cards.sort(function (a, b) {
        if (galleryState.sort === "name")
          return String(a.c.name).localeCompare(String(b.c.name));
        if (galleryState.sort === "type")
          return String(a.c.type).localeCompare(String(b.c.type));
        if (galleryState.sort === "rarity")
          return String(a.c.rar).localeCompare(String(b.c.rar));
        if (galleryState.sort === "readiness")
          return readiness(a.c).ok === readiness(b.c).ok
            ? 0
            : readiness(a.c).ok
              ? -1
              : 1;
        if (galleryState.sort === "art") {
          var rank = function (c) {
            return c.img ? 0 : 1;
          };
          return rank(a.c) - rank(b.c);
        }
        return String(a.c.no).localeCompare(String(b.c.no), undefined, {
          numeric: true,
        });
      });
    return cards;
  }

  function identity() {
    var c = current();
    var host = q("#studio-identity");
    if (!host || !c) return;
    host.innerHTML =
      "<strong>" +
      esc(c.name || "Untitled card") +
      "</strong><span>" +
      esc(S.setName || "The Leonida Collection") +
      " · " +
      esc((TY[c.type] && TY[c.type].l) || c.type) +
      " · " +
      esc((R[c.rar] && R[c.rar].n) || c.rar) +
      " · " +
      esc(
        window.cardLabel
          ? window.cardLabel(c.no, true)
          : "KBL " + c.no + "/" + S.total,
      ) +
      '</span><em data-studio-status data-state="saved">' +
      esc(statusText) +
      "</em>";
    var topLabel = q("#studio-mobile-card-label");
    if (topLabel) {
      topLabel.textContent =
        (window.cardLabel
          ? window.cardLabel(c.no, true)
          : "KBL " + c.no + "/" + S.total) +
        " · " +
        (c.name || "Untitled card");
    }
    updateBackupLabel();
  }

  function addShell() {
    if (q("#studio-tools")) return;
    var identityNode = document.createElement("div");
    identityNode.id = "studio-identity";
    panel.insertBefore(identityNode, bar);
    var tools = document.createElement("section");
    tools.id = "studio-tools";
    tools.setAttribute("aria-label", "Studio tools");
    tools.innerHTML = `
      <div class="studio-tool-row">
        <button type="button" data-studio="gallery">Set gallery</button>
        <button type="button" data-studio="dashboard">Set readiness</button>
        <button type="button" data-studio="texture">Texture library</button>
        <button type="button" data-studio="capture">Capture mode</button>
        <button type="button" data-studio="light">Studio light</button>
        <button type="button" data-studio="compare">Compare effects</button>
        <button type="button" data-studio="zip">Export set ZIP</button>
        <button type="button" data-studio="project-save">Save project backup</button>
        <button type="button" data-studio="project-open">Open project</button>
        <label class="studio-theme">Workspace
          <select data-studio-theme>
            ${Object.keys(THEMES)
              .map(function (k) {
                return '<option value="' + k + '">' + THEMES[k].n + "</option>";
              })
              .join("")}
          </select>
        </label>
        <label class="studio-accent">Accent <input type="color" data-studio-accent value="${esc(accentColor)}"></label>
      </div>
      <div class="studio-backup-status" id="studio-backup-status">${esc(backupLabel())}</div>
      <div class="studio-status" data-studio-status data-state="saved">Saved locally</div>`;
    panel.insertBefore(tools, bar.nextSibling);
    applyTheme(theme);
    var topbar = document.createElement("div");
    topbar.id = "studio-mobile-topbar";
    topbar.setAttribute("role", "navigation");
    topbar.setAttribute("aria-label", "Card controls");
    topbar.innerHTML =
      '<button type="button" data-studio="prev" class="studio-top-icon" aria-label="Previous card">‹</button>' +
      '<button type="button" data-studio="next" class="studio-top-icon" aria-label="Next card">›</button>' +
      '<button type="button" data-studio="picker" id="studio-mobile-card-picker" class="studio-mobile-card-picker" title="Search and choose card"><span id="studio-mobile-card-label">KBL 001 / 050</span></button>' +
      '<button type="button" data-studio="tools" class="studio-top-icon" aria-label="Open tools">⋯</button>' +
      '<button type="button" data-studio="undo" class="studio-top-icon" aria-label="Undo">↶</button>' +
      '<button type="button" data-studio="redo" class="studio-top-icon" aria-label="Redo">↷</button>' +
      '<button type="button" data-studio="export" class="studio-top-icon" aria-label="Export current card">⇩</button>' +
      '<span id="studio-mobile-saved" aria-live="polite">Saved</span>';
    document.body.insertBefore(topbar, document.body.firstChild);
    topbar.addEventListener("click", toolClick);
    var mobile = document.createElement("nav");
    mobile.id = "studio-mobile-actions";
    mobile.innerHTML =
      '<button data-studio="cards" aria-label="Open cards gallery">Cards</button>' +
      '<button data-studio="look" aria-label="Open card look controls">Look</button>' +
      '<button data-studio="edit-sheet" aria-label="Edit card fields" aria-controls="editor-sheet" aria-expanded="false">Edit</button>' +
      '<button data-studio="export-center" aria-label="Open export actions">Export</button>';
    panel.appendChild(mobile);
    var mobileMenu = document.createElement("div");
    mobileMenu.id = "studio-mobile-menu";
    mobileMenu.hidden = true;
    mobileMenu.innerHTML = `
      <div class="studio-mobile-menu-head"><strong>Tools</strong><button data-studio="tools">Done</button></div>
      <label class="studio-tools-search">Search tools<input type="search" id="studio-tools-search" placeholder="Search tools" autocomplete="off"></label>
      <div class="studio-tool-group"><h3>Review</h3><div class="studio-mobile-menu-grid"><button data-studio="gallery">Organize gallery</button><button data-studio="dashboard">Set readiness</button></div></div>
      <div class="studio-tool-group"><h3>Adjust</h3><div class="studio-mobile-menu-grid"><button data-studio="crop">Crop &amp; focus</button><button data-studio="texture">Texture library</button><button data-studio="light">Studio light</button><button data-studio="compare">Compare effects</button></div></div>
      <div class="studio-tool-group"><h3>Export and project</h3><div class="studio-mobile-menu-grid"><button data-studio="export-center">Export center</button><button data-studio="zip">Export set ZIP</button><button data-studio="project-save">Save project</button><button data-studio="project-open">Open project</button></div></div>
      <div class="studio-tool-group"><h3>History</h3><div class="studio-mobile-menu-grid"><button data-studio="undo">Undo</button><button data-studio="redo">Redo</button><button data-studio="export">Current card PNG</button><button data-studio="capture">Capture mode</button></div></div>
      <div class="studio-mobile-settings">
        <label>Workspace <select data-studio-theme>${Object.keys(THEMES).map(function (k) { return '<option value="' + k + '">' + THEMES[k].n + '</option>'; }).join("")}</select></label>
        <label>Accent <input type="color" data-studio-accent value="${esc(accentColor)}"></label>
      </div>
      <input id="studio-project-file" type="file" accept=".json,.kblset.json,application/json" hidden>`;
    panel.appendChild(mobileMenu);

    tools.addEventListener("click", toolClick);
    mobile.addEventListener("click", toolClick);
    mobileMenu.addEventListener("click", toolClick);
    q("#studio-tools-search").addEventListener("input", function (e) {
      var query = e.target.value.toLowerCase().trim();
      qa(".studio-tool-group", mobileMenu).forEach(function (group) {
        var matches = false;
        qa("button", group).forEach(function (button) {
          var visible = !query || button.textContent.toLowerCase().indexOf(query) >= 0;
          button.hidden = !visible;
          matches = matches || visible;
        });
        group.hidden = !matches;
      });
    });
    q("#studio-project-file").addEventListener("change", function (e) {
      if (e.target.files[0]) importProject(e.target.files[0]);
      e.target.value = "";
    });
    var settingsChange = function (e) {
      if (e.target.matches("[data-studio-theme]")) applyTheme(e.target.value);
      if (e.target.matches("[data-studio-accent]")) applyAccent(e.target.value);
    };
    tools.addEventListener("change", settingsChange);
    mobileMenu.addEventListener("change", settingsChange);
    applyAccent(accentColor);
    var editorSheet = q("#editor-sheet");
    if (editorSheet) {
      var mobileViewport = window.matchMedia("(max-width: 720px)").matches;
      if (mobileViewport) setEditorSheet(false);
      root.classList.remove("kbl-mobile-preinit");
      editorSheet.addEventListener("toggle", function () { setEditorSheet(editorSheet.open); });
      window.addEventListener("resize", function () {
        var nextMobileViewport = window.matchMedia("(max-width: 720px)").matches;
        if (nextMobileViewport === mobileViewport) return;
        mobileViewport = nextMobileViewport;
        setEditorSheet(!mobileViewport);
      });
      installSheetGestures(editorSheet);
    }
    installMobileViewport();
    installCardSwipe();
  }

  function closeMobileMenu() {
    var menu = q("#studio-mobile-menu");
    if (!menu) return;
    menu.hidden = true;
    var more = q('#studio-mobile-actions [data-studio="more"]');
    if (more) more.setAttribute("aria-expanded", "false");
  }

  function openMobileSection(id) {
    var section = q("#" + id);
    if (!section) return;
    section.open = true;
    section.classList.add("mobile-section-open");
    closeMobileMenu();
    section.scrollIntoView({ block: "start", behavior: "smooth" });
  }

  function toolClick(e) {
    var b = e.target.closest("[data-studio]");
    if (!b) return;
    var action = b.dataset.studio;
    if (action !== "more") closeMobileMenu();
    if (action === "picker") showCardPicker();
    else if (action === "tools") {
      var toolsMenu = q("#studio-mobile-menu");
      if (toolsMenu) {
        toolsMenu.hidden = !toolsMenu.hidden;
        if (!toolsMenu.hidden) q("#studio-tools-search").focus();
      }
    }
    else if (action === "cards" || action === "gallery") showGallery();
    else if (action === "all-cards") openMobileSection("all-cards-sheet");
    else if (action === "design-guide") openMobileSection("design-guide-sheet");
    else if (action === "look") openEditorTab("look", "Adjust look");
    else if (action === "dashboard") showDashboard();
    else if (action === "texture") showTextureLibrary();
    else if (action === "crop") showCropTool();
    else if (action === "capture") {
      if (window.matchMedia("(max-width: 720px)").matches && window.KBLMobileWorkspace)
        window.KBLMobileWorkspace.navigate("design");
      captureMode(true);
    }
    else if (action === "light") showLightJoystick();
    else if (action === "compare") compareEffects();
    else if (action === "zip") exportZip();
    else if (action === "export-center") showExportCenter();
    else if (action === "project-save") saveProject();
    else if (action === "project-open") {
      var projectInput = q("#studio-project-file");
      if (projectInput) projectInput.click();
    } else if (action === "prev") {
      if (S.sel > 0) selectCard(S.sel - 1);
    } else if (action === "next") {
      if (S.sel < S.cards.length - 1) selectCard(S.sel + 1);
    } else if (action === "more") {
      var menu = q("#studio-mobile-menu");
      if (menu) {
        menu.hidden = !menu.hidden;
        var more = q('#studio-mobile-actions [data-studio="more"]');
        if (more) more.setAttribute("aria-expanded", String(!menu.hidden));
      }
    } else if (action === "edit-sheet") {
      var sheet = q("#editor-sheet");
      if (!sheet || !sheet.open) setEditorContext("Edit card");
      setEditorSheet(sheet ? !sheet.open : true);
    } else if (action === "duplicate") {
      var d = clone(current());
      S.cards.splice(S.sel + 1, 0, d);
      S.sel++;
      commit();
      renderAll();
    } else if (action === "save") commit();
    else if (
      (action === "undo" || action === "redo") &&
      typeof window.editorHistoryAction === "function"
    )
      window.editorHistoryAction(action === "undo" ? -1 : 1);
    else if (action === "export" && typeof window.exportPng === "function")
      window.exportPng();
  }

  function renderGallery() {
    var host = q("#studio-gallery-grid");
    if (!host) return;
    ensureCardIds();
    var cards = galleryItems();
    host.innerHTML =
      cards
        .map(function (x) {
          var c = x.c,
            rd = readiness(c),
            skin = TY[c.type] ? SK[TY[c.type].k] : SK.neon;
          var bg = hasSafeImageData(c.img)
            ? ""
            : "background:linear-gradient(145deg," +
              skin.s1 +
              "," +
              skin.s3 +
              ")";
          return (
            '<article class="studio-card-item ' +
            (x.i === S.sel ? "selected" : "") +
            '" data-card-index="' +
            x.i +
            '" data-card-id="' +
            esc(c._studioId) +
            '" draggable="true"><label class="studio-select-card"><input type="checkbox" data-gallery-select="' +
            esc(c._studioId) +
            '"' +
            (galleryState.selected[c._studioId] ? " checked" : "") +
            '><span>Select</span></label><button class="studio-thumb" style="--thumb-ac:' +
            skin.ac +
            '"><span class="studio-mini" style="' +
            bg +
            '"><b>' +
            esc(c.cost == null ? "" : c.cost) +
            "</b><strong>" +
            esc(c.name) +
            "</strong><small>" +
            esc((TY[c.type] && TY[c.type].l) || c.type) +
            " · " +
            esc((R[c.rar] && R[c.rar].n) || c.rar) +
            "</small></span><i>" +
            esc(c.no) +
            " · " +
            (rd.ok ? "Ready" : rd.problems.join(", ")) +
            '</i></button><div class="studio-card-review"><div class="studio-review-group" aria-label="Review decision">' +
            '<span>Decision</span>' +
            ['keep', 'maybe', 'cut'].map(function (decision) {
              return '<button type="button" data-gallery-review="' + decision + '" aria-label="Mark ' + decision + '" aria-pressed="' + (c.decision === decision) + '" class="' + (c.decision === decision ? 'active' : '') + '">' + decision + '</button>';
            }).join('') +
            '</div><div class="studio-review-group" aria-label="Artwork status"><span>Art</span>' +
            ['pending', 'draft', 'approved'].map(function (status) {
              return '<button type="button" data-gallery-art-status="' + status + '" aria-label="Mark art ' + status + '" aria-pressed="' + (c.artStatus === status) + '" class="' + (c.artStatus === status ? 'active' : '') + '">' + status + '</button>';
            }).join('') +
            '</div><div class="studio-review-summary">Art: ' +
            esc(c.artStatus || "pending") +
            " · Decision: " +
            esc(c.decision || "maybe") +
            '</div></div><div class="studio-card-actions">' +
            '<button type="button" data-gallery-action="up" title="Move card earlier">↑</button>' +
            '<button type="button" data-gallery-action="down" title="Move card later">↓</button>' +
            '<button type="button" data-gallery-action="duplicate" title="Duplicate card">＋</button>' +
            '<button type="button" data-gallery-action="delete" title="Delete card">×</button>' +
            "</div></article>"
          );
        })
        .join("") ||
      '<p class="studio-empty">No cards match these filters.</p>';
    cards.forEach(function (item) {
      if (!hasSafeImageData(item.c.img)) return;
      var thumbnail = q(
        '[data-card-index="' + item.i + '"] .studio-mini',
        host,
      );
      if (thumbnail)
        thumbnail.style.backgroundImage = 'url("' + item.c.img + '")';
    });
    q("#studio-count").textContent =
      cards.length + " shown / " + S.cards.length + " total";
  }

  function galleryControls() {
    function selected(value, current) {
      return value === current ? " selected" : "";
    }
    function options(items, current, label) {
      return items
        .map(function (key) {
          return (
            '<option value="' +
            key +
            '"' +
            selected(key, current) +
            ">" +
            label(key) +
            "</option>"
          );
        })
        .join("");
    }
    return [
      '<details class="studio-filter-panel"><summary>Filters <span id="studio-filter-summary">Search and refine cards</span></summary><div class="studio-gallery-controls">',
      '<input id="studio-search" placeholder="Search name, number, or tag" value="' +
        esc(galleryState.query) +
        '">',
      '<select id="studio-type" aria-label="Filter by card type"><option value="all"' +
        selected("all", galleryState.type) +
        ">All types</option>" +
        options(Object.keys(TY), galleryState.type, function (key) {
          return TY[key].l;
        }) +
        "</select>",
      '<select id="studio-rar" aria-label="Filter by rarity"><option value="all"' +
        selected("all", galleryState.rar) +
        ">All rarities</option>" +
        options(Object.keys(R), galleryState.rar, function (key) {
          return R[key].n;
        }) +
        "</select>",
      '<select id="studio-art" aria-label="Filter by artwork"><option value="all"' +
        selected("all", galleryState.art) +
        ">All artwork</option>" +
        '<option value="ready"' +
        selected("ready", galleryState.art) +
        ">Image attached</option>" +
        '<option value="missing"' +
        selected("missing", galleryState.art) +
        ">No image attached</option></select>",
      '<select id="studio-status" aria-label="Filter by art status"><option value="all"' +
        selected("all", galleryState.status) +
        ">All art statuses</option>" +
        '<option value="pending"' +
        selected("pending", galleryState.status) +
        ">Pending art</option>" +
        '<option value="draft"' +
        selected("draft", galleryState.status) +
        ">Draft</option>" +
        '<option value="approved"' +
        selected("approved", galleryState.status) +
        ">Approved</option></select>",
      '<select id="studio-decision" aria-label="Filter by review decision"><option value="all"' +
        selected("all", galleryState.decision) +
        ">All decisions</option>" +
        '<option value="keep"' +
        selected("keep", galleryState.decision) +
        ">Keep</option>" +
        '<option value="maybe"' +
        selected("maybe", galleryState.decision) +
        ">Maybe</option>" +
        '<option value="cut"' +
        selected("cut", galleryState.decision) +
        ">Cut</option></select>",
      '<select id="studio-sort" aria-label="Sort cards by"><option value="order"' +
        selected("order", galleryState.sort) +
        ">Set order</option>" +
        '<option value="number"' +
        selected("number", galleryState.sort) +
        ">Card number</option>" +
        '<option value="name"' +
        selected("name", galleryState.sort) +
        ">Name</option>" +
        '<option value="type"' +
        selected("type", galleryState.sort) +
        ">Type</option>" +
        '<option value="rarity"' +
        selected("rarity", galleryState.sort) +
        ">Rarity</option>" +
        '<option value="readiness"' +
        selected("readiness", galleryState.sort) +
        ">Readiness</option>" +
        '<option value="art"' +
        selected("art", galleryState.sort) +
        ">Artwork presence</option></select>",
      '<span id="studio-count"></span></div></details>',
      '<div class="studio-gallery-actions">',
      '<button data-gallery-bulk="select-all">Select visible</button>',
      '<button data-gallery-bulk="clear">Clear selection</button>',
      '<button data-gallery-bulk="compare">Compare two selected</button>',
      '<button data-gallery-bulk="duplicate">Duplicate selected</button>',
      '<button data-gallery-bulk="delete">Delete selected</button>',
      '<select id="studio-bulk-texture" aria-label="Texture to apply">' +
        options(Object.keys(TEXTURES), galleryState.texture, function (key) {
          return TEXTURES[key].n;
        }) +
        "</select>",
      '<button data-gallery-bulk="texture">Apply texture</button></div>',
    ].join("");
  }

  function showCardPicker() {
    md.hidden = false;
    md.innerHTML = '<div class="mb studio-modal studio-card-picker-modal" role="dialog" aria-modal="true" aria-labelledby="studio-picker-title"><button class="studio-close" data-close>Close</button><h2 id="studio-picker-title">Choose a card</h2><label class="studio-picker-search">Search cards<input id="studio-picker-search" type="search" placeholder="Name, number, or tag" autocomplete="off"></label><div id="studio-picker-grid" class="studio-picker-grid"></div></div>';
    var box = q(".studio-card-picker-modal");
    function renderPicker() {
      var query = (q("#studio-picker-search").value || "").toLowerCase().trim();
      q("#studio-picker-grid").innerHTML = S.cards.map(function (c, i) {
        var haystack = (c.name + " " + c.no + " " + (c.tags || "")).toLowerCase();
        if (query && haystack.indexOf(query) < 0) return "";
        var skin = TY[c.type] ? SK[TY[c.type].k] : SK.neon;
        var bg = hasSafeImageData(c.img) ? "" : "background:linear-gradient(145deg," + skin.s1 + "," + skin.s3 + ")";
        return '<button type="button" class="studio-picker-card ' + (i === S.sel ? "selected" : "") + '" data-picker-index="' + i + '"><span class="studio-mini" style="' + bg + '"><b>' + esc(c.cost == null ? "" : c.cost) + '</b><strong>' + esc(c.name || "Untitled") + '</strong><small>' + esc(c.no || "") + '</small></span><span>' + esc(c.name || "Untitled") + '</span></button>';
      }).join("") || '<p class="studio-empty">No cards match that search.</p>';
      S.cards.forEach(function (c, i) {
        if (!hasSafeImageData(c.img)) return;
        var tile = q('[data-picker-index="' + i + '"] .studio-mini', box);
        if (tile) tile.style.backgroundImage = 'url("' + c.img + '")';
      });
    }
    box.addEventListener("click", function (e) {
      if (e.target.matches("[data-close]")) return closeModal();
      var card = e.target.closest("[data-picker-index]");
      if (card) selectCard(+card.dataset.pickerIndex);
    });
    q("#studio-picker-search").addEventListener("input", renderPicker);
    renderPicker();
    q("#studio-picker-search").focus();
  }

  function showGallery() {
    md.hidden = false;
    md.innerHTML =
      '<div class="mb studio-modal studio-gallery-modal" role="dialog" aria-modal="true" aria-labelledby="studio-gallery-title"><button class="studio-close" data-close>Close</button><h2 id="studio-gallery-title">Set gallery</h2><p>Review the set as an artwork design library. Select a card to edit it.</p><p class="studio-gallery-card-swipe">Swipe a card right to Keep, left to Cut, or use the one-tap review buttons for Maybe and art status.</p>' +
      galleryControls() +
      '<div id="studio-dropzone">Drop multiple images here to assign them in visible-card order</div><div id="studio-gallery-grid"></div></div>';
    var box = q(".studio-gallery-modal");
    var swipeStart = null;
    box.addEventListener("touchstart", function (e) {
      var item = e.target.closest("[data-card-index]");
      if (!item || e.touches.length !== 1) return;
      swipeStart = { x: e.touches[0].clientX, y: e.touches[0].clientY, index: +item.dataset.cardIndex };
    }, { passive: true });
    box.addEventListener("touchend", function (e) {
      if (!swipeStart || e.changedTouches.length !== 1) return;
      var end = e.changedTouches[0];
      var dx = end.clientX - swipeStart.x;
      var dy = end.clientY - swipeStart.y;
      var index = swipeStart.index;
      swipeStart = null;
      if (Math.abs(dx) < 56 || Math.abs(dx) < Math.abs(dy) * 1.25) return;
      galleryAction(dx > 0 ? "decision:keep" : "decision:cut", index);
    }, { passive: true });
    box.addEventListener("click", function (e) {
      if (e.target.matches("[data-close]")) return closeModal();
      var bulk = e.target.closest("[data-gallery-bulk]");
      if (bulk) return galleryBulk(bulk.dataset.galleryBulk);
      var select = e.target.closest("[data-gallery-select]");
      if (select) {
        galleryState.selected[select.dataset.gallerySelect] = select.checked;
        return renderGallery();
      }
      var item = e.target.closest("[data-card-index]");
      if (!item) return;
      var review = e.target.closest("[data-gallery-review]");
      if (review) return galleryAction("decision:" + review.dataset.galleryReview, +item.dataset.cardIndex);
      var artStatus = e.target.closest("[data-gallery-art-status]");
      if (artStatus) return galleryAction("art-status:" + artStatus.dataset.galleryArtStatus, +item.dataset.cardIndex);
      var action = e.target.closest("[data-gallery-action]");
      if (action)
        return galleryAction(
          action.dataset.galleryAction,
          +item.dataset.cardIndex,
        );
      if (e.target.closest(".studio-thumb")) selectCard(item.dataset.cardIndex);
    });
    [
      "studio-search",
      "studio-type",
      "studio-rar",
      "studio-art",
      "studio-status",
      "studio-decision",
      "studio-sort",
    ].forEach(function (id) {
      q("#" + id).addEventListener("input", function (e) {
        if (id === "studio-search") galleryState.query = e.target.value;
        else if (id === "studio-type") galleryState.type = e.target.value;
        else if (id === "studio-rar") galleryState.rar = e.target.value;
        else if (id === "studio-art") galleryState.art = e.target.value;
        else if (id === "studio-status") galleryState.status = e.target.value;
        else if (id === "studio-decision")
          galleryState.decision = e.target.value;
        else galleryState.sort = e.target.value;
        renderGallery();
      });
    });
    var drop = q("#studio-dropzone");
    drop.addEventListener("dragover", function (e) {
      e.preventDefault();
      drop.classList.add("over");
    });
    drop.addEventListener("dragleave", function () {
      drop.classList.remove("over");
    });
    drop.addEventListener("drop", function (e) {
      e.preventDefault();
      drop.classList.remove("over");
      bulkImages([].slice.call(e.dataTransfer.files));
    });
    box.addEventListener("dragstart", function (e) {
      var item = e.target.closest("[data-card-index]");
      if (item) {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", item.dataset.cardIndex);
        item.classList.add("dragging");
      }
    });
    box.addEventListener("dragend", function (e) {
      var item = e.target.closest("[data-card-index]");
      if (item) item.classList.remove("dragging");
    });
    box.addEventListener("dragover", function (e) {
      var item = e.target.closest("[data-card-index]");
      if (
        item &&
        Array.prototype.indexOf.call(e.dataTransfer.types, "text/plain") >= 0
      ) {
        e.preventDefault();
        item.classList.add("drop-target");
      }
    });
    box.addEventListener("dragleave", function (e) {
      var item = e.target.closest("[data-card-index]");
      if (item) item.classList.remove("drop-target");
    });
    box.addEventListener("drop", function (e) {
      var target = e.target.closest("[data-card-index]"),
        source = +e.dataTransfer.getData("text/plain");
      if (!target || isNaN(source) || source === +target.dataset.cardIndex)
        return;
      e.preventDefault();
      galleryMove(source, +target.dataset.cardIndex);
    });
    renderGallery();
  }

  function selectedIndexes() {
    ensureCardIds();
    return S.cards
      .map(function (card, i) {
        return galleryState.selected[card._studioId] ? i : -1;
      })
      .filter(function (i) {
        return i >= 0;
      });
  }
  function galleryMove(source, target) {
    var activeId = S.cards[S.sel] && S.cards[S.sel]._studioId;
    var moved = S.cards.splice(source, 1)[0];
    S.cards.splice(source < target ? target - 1 : target, 0, moved);
    S.sel = S.cards.findIndex(function (c) {
      return c._studioId === activeId;
    });
    commit("Reordering cards…");
    renderAll();
    showGallery();
  }
  function galleryBulk(action) {
    var visible = galleryItems().map(function (x) {
      return x.i;
    });
    if (action === "select-all") {
      visible.forEach(function (i) {
        galleryState.selected[S.cards[i]._studioId] = true;
      });
      return renderGallery();
    }
    if (action === "clear") {
      galleryState.selected = {};
      return renderGallery();
    }
    var indexes = selectedIndexes();
    if (!indexes.length) return setStatus("Select cards first", "error");
    if (action === "compare") {
      if (indexes.length !== 2)
        return setStatus("Select exactly two cards to compare", "error");
      return compareCards(indexes);
    }
    if (action === "duplicate") {
      indexes
        .slice()
        .sort(function (a, b) {
          return b - a;
        })
        .forEach(function (i) {
          S.cards.splice(i + 1, 0, assignNewCardId(clone(S.cards[i])));
        });
    }
    if (action === "delete") {
      if (indexes.length >= S.cards.length)
        return setStatus("Keep at least one card", "error");
      if (
        !confirm(
          "Delete " +
            indexes.length +
            " selected card" +
            (indexes.length === 1 ? "" : "s") +
            "? This can be undone only until you reload.",
        )
      )
        return;
      var activeId = S.cards[S.sel] && S.cards[S.sel]._studioId;
      var nearest = Math.min.apply(null, indexes);
      S.cards = S.cards.filter(function (c, i) {
        return indexes.indexOf(i) < 0;
      });
      var activeIndex = S.cards.findIndex(function (c) {
        return c._studioId === activeId;
      });
      S.sel =
        activeIndex >= 0 ? activeIndex : Math.min(nearest, S.cards.length - 1);
    }
    if (action === "texture") {
      var tsel = q("#studio-bulk-texture");
      var tkey = tsel ? tsel.value : galleryState.texture;
      galleryState.texture = tkey;
      indexes.forEach(function (i) {
        S.cards[i].texture = tkey === "none" ? "" : tkey;
      });
    }
    galleryState.selected = {};
    commit("Saving bulk card changes…");
    renderAll();
    showGallery();
  }

  function compareCards(indexes) {
    var active = S.sel;
    var stage = q("#stage");
    if (!stage || typeof window.renderCard !== "function")
      return setStatus("Card renderer unavailable", "error");
    var previews = indexes.map(function (index) {
      S.sel = index;
      window.renderCard();
      return { card: S.cards[index], markup: stage.innerHTML };
    });
    S.sel = active;
    renderAll();
    md.hidden = false;
    md.innerHTML =
      '<div class="mb cmp studio-modal studio-card-compare-modal" role="dialog" aria-modal="true" aria-labelledby="studio-card-compare-title"><button class="studio-close" data-close>Close</button><h3 id="studio-card-compare-title">Card comparison</h3><div class="cmpgrid">' +
      previews
        .map(function (item) {
          return (
            "<div><b>" +
            esc(item.card.name || "Untitled card") +
            " · " +
            esc(item.card.no || "") +
            "</b>" +
            item.markup +
            "</div>"
          );
        })
        .join("") +
      "</div><p>Side-by-side comparison of the selected card designs.</p></div>";
    var close = q("[data-close]", md);
    if (close) close.addEventListener("click", closeModal);
  }

  function galleryAction(action, index) {
    if (index < 0 || index >= S.cards.length) return;
    if (action.indexOf("decision:") === 0) {
      S.cards[index].decision = action.slice(9);
      commit("Saving review decision…");
    } else if (action.indexOf("art-status:") === 0) {
      S.cards[index].artStatus = action.slice(11);
      commit("Saving artwork status…");
    } else if (action === "duplicate") {
      S.cards.splice(index + 1, 0, assignNewCardId(clone(S.cards[index])));
      S.sel = index + 1;
      commit("Duplicating card…");
    } else if (action === "delete") {
      if (S.cards.length < 2)
        return setStatus("Keep at least one card", "error");
      if (
        !confirm("Delete this card? This can be undone only until you reload.")
      )
        return;
      var activeId = S.cards[S.sel] && S.cards[S.sel]._studioId;
      S.cards.splice(index, 1);
      var activeIndex = S.cards.findIndex(function (c) {
        return c._studioId === activeId;
      });
      S.sel =
        activeIndex >= 0
          ? activeIndex
          : Math.max(0, Math.min(index - 1, S.cards.length - 1));
      commit("Deleting card…");
    } else if (action === "up" || action === "down") {
      var next = action === "up" ? index - 1 : index + 1;
      if (next < 0 || next >= S.cards.length) return;
      var activeId = S.cards[S.sel] && S.cards[S.sel]._studioId;
      var moved = S.cards.splice(index, 1)[0];
      S.cards.splice(next, 0, moved);
      S.sel = S.cards.findIndex(function (c) {
        return c._studioId === activeId;
      });
      commit("Reordering cards…");
    }
    renderAll();
    renderGallery();
  }

  function closeModal() {
    closeMobileMenu();
    if (q(".studio-crop-modal")) commit("Saving crop…");
    if (window.revokeExportPreviewUrl) window.revokeExportPreviewUrl();
    md.hidden = true;
    md.innerHTML = "";
  }

  function projectData() {
    ensureCardIds();
    return {
      format: "kablamity-card-studio",
      version: 2,
      project: {
        name: S.setName || "The Leonida Collection",
        modified: new Date().toISOString(),
      },
      set: {
        code: S.code || "KBL",
        name: S.setName || "The Leonida Collection",
        total: S.total,
      },
      workspace: { theme: theme },
      cards: S.cards,
      total: S.total,
    };
  }
  function saveProject() {
    try {
      download(
        new Blob([JSON.stringify(projectData(), null, 2)], {
          type: "application/json",
        }),
        (S.code || "KBL") + "-the-leonida-collection.kblset.json",
      );
      var now = new Date().toISOString();
      try {
        localStorage.setItem(BACKUP_KEY, now);
      } catch (err) {}
      updateBackupLabel();
      setStatus("Project backup exported", "saved");
      return true;
    } catch (err) {
      setStatus("Could not export the project backup", "error");
      return false;
    }
  }
  window.kblExportProject = saveProject;
  function cleanText(value, fallback, maxLength) {
    if (value == null) return fallback || "";
    if (typeof value !== "string" && typeof value !== "number")
      return fallback || "";
    return String(value).slice(0, maxLength || 500);
  }
  function hasSafeImageData(value) {
    return (
      typeof value === "string" &&
      value.length <= 28 * 1024 * 1024 &&
      /^data:image\/(?:jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+={0,2}$/.test(
        value,
      )
    );
  }
  function safeImageData(value) {
    if (value == null || value === "") return null;
    if (!hasSafeImageData(value)) throw new Error("invalid-image-data");
    return value;
  }
  function safePosition(value) {
    if (typeof value !== "string" || !/^\d{1,3}%\s+\d{1,3}%$/.test(value))
      return "50% 35%";
    var parts = value.match(/\d+/g).map(Number);
    return Math.min(100, parts[0]) + "% " + Math.min(100, parts[1]) + "%";
  }
  function normalizeImportedCard(card) {
    if (!card || typeof card !== "object" || Array.isArray(card))
      throw new Error("invalid-card");
    var c = clone(card);
    if (c.type === "npc") c.type = "contact";
    if (c.type === "weapon") c.type = "gear";
    if (!Object.prototype.hasOwnProperty.call(TY, c.type))
      throw new Error("unknown-type");
    c.name = cleanText(c.name, "Untitled card", 120);
    c.no = cleanText(c.no == null ? c.number : c.no, "", 32).padStart(3, "0");
    c.sub = cleanText(c.sub == null ? c.subtype : c.sub, "", 80);
    c.variant = cleanText(c.variant, "", 80);
    c.rar = Object.prototype.hasOwnProperty.call(R, c.rar)
      ? c.rar
      : Object.prototype.hasOwnProperty.call(R, c.rarity)
        ? c.rarity
        : "common";
    c.fl = cleanText(c.fl == null ? c.flavour : c.fl, "", 500);
    c.limit = Math.max(
      0,
      Math.min(99, Number(c.limit == null ? c.heatLimit : c.limit) || 0),
    );
    c.cost = Math.max(0, Math.min(99, Number(c.cost) || 0));
    c.heat = Math.max(0, Math.min(4, Number(c.heat) || 0));
    c.tags = cleanText(
      Array.isArray(c.tags) ? c.tags.join(", ") : c.tags,
      "",
      300,
    );
    var special = c.special && typeof c.special === "object" ? c.special : {};
    c.spk = cleanText(c.spk == null ? special.timing : c.spk, "", 40);
    c.spn = cleanText(c.spn == null ? special.name : c.spn, "", 120);
    c.spt = cleanText(
      c.spt == null ? special.text || special.description : c.spt,
      "",
      1000,
    );
    var stats = Array.isArray(c.st) ? c.st : c.stats;
    c.st = Array.isArray(stats)
      ? stats.slice(0, 3).map(function (x, i) {
          var pair = Array.isArray(x) ? x : [x && x.label, x && x.value];
          return [
            cleanText(pair[0], TY[c.type].d[i] || "Stat", 24),
            Math.max(0, Math.min(10, Number(pair[1]) || 0)),
          ];
        })
      : TY[c.type].d.map(function (label) {
          return [label, 5];
        });
    c.img = safeImageData(c.img);
    c.cutout = c.img && /^data:image\/(?:png|webp);base64,/.test(String(c.cutout || "")) ? safeImageData(c.cutout) : null;
    c.fit = c.fit ? 1 : 0;
    c.pos = safePosition(c.pos);
    c.zoom = Math.max(0.8, Math.min(2, Number(c.zoom) || 1));
    c.effect = Object.prototype.hasOwnProperty.call(FX, c.effect)
      ? c.effect
      : "auto";
    c.frame = Object.prototype.hasOwnProperty.call(FRAME_OPTIONS, c.frame)
      ? c.frame
      : "auto";
    c.texture = Object.prototype.hasOwnProperty.call(TEXTURES, c.texture)
      ? c.texture
      : "";
    c.backStyle =
      ["custom", "standard", "holographic", "prototype", "dark-test"].indexOf(c.backStyle) >= 0
        ? c.backStyle
        : "custom";
    c.backTitle = cleanText(c.backTitle, "KABLAMITY", 40) || "KABLAMITY";
    c.backTint = /^#[0-9a-f]{6}$/i.test(c.backTint || "")
      ? String(c.backTint).toLowerCase()
      : "#ff4fa8";
    c.backImg = safeImageData(c.backImg);
    c.artStatus =
      ["pending", "draft", "approved"].indexOf(c.artStatus) >= 0
        ? c.artStatus
        : "pending";
    c.decision =
      ["keep", "maybe", "cut"].indexOf(c.decision) >= 0 ? c.decision : "maybe";
    c.artVariants = Array.isArray(c.artVariants)
      ? c.artVariants.slice(0, 20).map(function (variant, i) {
          if (!variant || typeof variant !== "object")
            throw new Error("invalid-art-variant");
          return {
            _artId:
              typeof variant._artId === "string" &&
              /^[A-Za-z0-9_-]{1,80}$/.test(variant._artId)
                ? variant._artId
                : "",
            name: cleanText(variant.name, "Art variant " + (i + 1), 80),
            img: safeImageData(variant.img),
            cutout: variant.img && /^data:image\/(?:png|webp);base64,/.test(String(variant.cutout || "")) ? safeImageData(variant.cutout) : null,
            fit: variant.fit ? 1 : 0,
            pos: safePosition(variant.pos),
            zoom: Math.max(0.8, Math.min(2, Number(variant.zoom) || 1)),
          };
        })
      : [];
    if (
      typeof c.activeVariant !== "string" ||
      !c.artVariants.some(function (variant) {
        return variant._artId === c.activeVariant;
      })
    )
      c.activeVariant = "";
    delete c.art;
    delete c.artwork;
    return c;
  }
  function importProject(file) {
    if (!file || file.size > 100 * 1024 * 1024)
      return setStatus("Project file is too large to import", "error");
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var p = JSON.parse(fr.result);
        if (
          !p ||
          !Array.isArray(p.cards) ||
          !p.cards.length ||
          p.cards.length > 999
        )
          throw new Error("invalid");
        var importedCards = p.cards.map(normalizeImportedCard);
        var hasArt = function (card) {
          return card.img || (card.artVariants || []).some(function (variant) { return variant && variant.img; });
        };
        var now = S.cards.filter(hasArt).length;
        var next = importedCards.filter(hasArt).length;
        var warning = next < now ? "WARNING: this file has less artwork. " : "";
        if (!confirm(warning + "Replace " + S.cards.length + " cards (" + now + " with art) with " + importedCards.length + " (" + next + " with art)?")) return;
        if (!saveProject()) return;
        if (KBLStorage) KBLStorage.readFailed = false;
        S.cards = importedCards;
        ensureCardIds();
        S.code = cleanText(
          (p.set && p.set.code) || p.code || S.code || "KBL",
          "KBL",
          16,
        );
        S.setName = cleanText(
          (p.set && p.set.name) ||
            p.setName ||
            (p.project && p.project.name) ||
            S.setName ||
            "The Leonida Collection",
          "The Leonida Collection",
          120,
        );
        S.total = Math.max(
          S.cards.length,
          Math.min(
            999,
            Number(p.total || (p.set && p.set.total)) || S.cards.length,
          ),
        );
        S.sel = 0;
        if (p.workspace && THEMES[p.workspace.theme])
          applyTheme(p.workspace.theme);
        commit("Project imported");
        renderAll();
      } catch (e) {
        setStatus(
          "Project file not recognized or contains unsupported data",
          "error",
        );
      }
    };
    fr.onerror = function () {
      setStatus("Could not read project file", "error");
    };
    fr.readAsText(file);
  }

  function showExportCenter() {
    md.hidden = false;
    md.innerHTML = `
      <div class="mb studio-modal studio-export-modal" role="dialog" aria-modal="true" aria-labelledby="studio-export-title">
        <button class="studio-close" data-close>Close</button>
        <h2 id="studio-export-title">Export center</h2>
        <p>Choose a production output without leaving the card workspace.</p>
        <div class="studio-export-grid">
          <button data-export-action="png">Current card PNG<small>One rendered card</small></button>
          <button data-export-action="zip">Complete set ZIP<small>PNG cards plus JSON</small></button>
          <button data-export-action="project">Project file<small>Portable .kblset.json</small></button>
          <button data-export-action="project-open">Open project<small>Import a .kblset.json backup</small></button>
          
          <button data-export-action="print">Print sheet<small>A4 / Letter preview</small></button>
        </div>
      </div>`;
    q(".studio-export-modal").addEventListener("click", function (e) {
      if (e.target.matches("[data-close]")) return closeModal();
      var a = e.target.closest("[data-export-action]");
      if (!a) return;
      if (a.dataset.exportAction === "png") window.exportPng();
      else if (a.dataset.exportAction === "zip") exportZip();
      else if (a.dataset.exportAction === "project") saveProject();
      else if (a.dataset.exportAction === "project-open") {
        var projectInput = q("#studio-project-file");
        if (projectInput) projectInput.click();
      }      
      else showPrintSheet();
    });
  }

  function showPrintSheet() {
    if (typeof window.renderPng !== "function")
      return setStatus("PNG renderer unavailable", "error");
    var live = S.sel,
      urls = [],
      index = 0,
      failed = 0,
      cancelled = false;
  async function downloadPrintPdf() {
    var paperEl = q("#studio-paper");
    var columnsEl = q("#studio-columns");
    var guideEl = q("#studio-print-guide");
    var progressEl = q("#studio-print-progress");
    var pdfBtn = q('[data-print-action="pdf"]');
    var paper = paperEl ? paperEl.value : "A4";
    var columns = Math.max(1, Number(columnsEl && columnsEl.value) || 3);
    var guide = guideEl ? guideEl.value : "none";
    var MM = 72 / 25.4;
    var pageWmm = paper === "Letter" ? 215.9 : 210;
    var pageHmm = paper === "Letter" ? 279.4 : 297;
    var marginMm = 5;
    var cardWmm = 63;
    var cardHmm = 88;
    var bleedMm = 3;
    var gapMm = 2;
    var liveSel = S.sel;
    pdfBtn.disabled = true;
    progressEl.textContent = "Rendering print PDF at 300 DPI…";
    try {
      var doc = await PDFDocument.create();
      doc.setTitle("Kablamity Card Studio — print sheet (" + paper + ")");
      doc.setCreator("Kablamity Card Studio");
      doc.setProducer("Kablamity Card Studio (pdf-lib)");
      var font = await doc.embedFont(StandardFonts.Helvetica);
      var pageW = pageWmm * MM;
      var pageH = pageHmm * MM;
      var usableW = (pageWmm - marginMm * 2) * MM;
      var startX = (pageW - usableW) / 2;
      var topY = pageH - marginMm * MM;
      var cellW = cardWmm * MM;
      var cellH = cardHmm * MM;
      var bleed = bleedMm * MM;
      var gap = gapMm * MM;
      var rowsPerPage = Math.max(1, Math.floor(((pageHmm - marginMm * 2) * MM + gap) / (cellH + gap)));
      var perPage = rowsPerPage * columns;
      var page = null;
      var col = 0;
      var row = 0;
      var rendered = 0;
      var failedPdf = 0;
      function newPage() {
        page = doc.addPage([pageW, pageH]);
        page.setMediaBox(0, 0, pageW, pageH);
        page.setCropBox(0, 0, pageW, pageH);
        col = 0;
        row = 0;
      }
      for (var i = 0; i < S.cards.length; i++) {
        if (cancelled) return;
        if (!page || col >= columns) {
          if (page && col >= columns) { row++; col = 0; }
          if (!page || row >= rowsPerPage) newPage();
        }
        progressEl.textContent = "Rendering print PDF — card " + (i + 1) + " of " + S.cards.length + "…";
        S.sel = i;
        try { renderAll(); } catch (err) { failedPdf++; continue; }
        var blob;
        try {
          blob = await window.renderPng(300 / 96);
        } catch (err) {
          failedPdf++;
          continue;
        }
        var bytes = new Uint8Array(await blob.arrayBuffer());
        var image = await doc.embedPng(bytes);
        var x = startX + col * (cellW + gap);
        var yTop = topY - row * (cellH + gap);
        var y = yTop - cellH;
        page.drawImage(image, { x: x, y: y, width: cellW, height: cellH });
        page.setTrimBox(x, y, cellW, cellH);
        page.setBleedBox(x - bleed, y - bleed, cellW + bleed * 2, cellH + bleed * 2);
        if (guide === "crop") {
          var markLen = 4 * MM;
          var offset = bleed + 1 * MM;
          var c = rgb(0, 0, 0);
          var sw = 0.25;
          page.drawLine({ start: { x: x - offset - markLen, y: y }, end: { x: x - offset, y: y }, color: c, thickness: sw });
          page.drawLine({ start: { x: x - offset - markLen, y: y + cellH }, end: { x: x - offset, y: y + cellH }, color: c, thickness: sw });
          page.drawLine({ start: { x: x + cellW + offset, y: y }, end: { x: x + cellW + offset + markLen, y: y }, color: c, thickness: sw });
          page.drawLine({ start: { x: x + cellW + offset, y: y + cellH }, end: { x: x + cellW + offset + markLen, y: y + cellH }, color: c, thickness: sw });
          page.drawLine({ start: { x: x, y: y - offset - markLen }, end: { x: x, y: y - offset }, color: c, thickness: sw });
          page.drawLine({ start: { x: x + cellW, y: y - offset - markLen }, end: { x: x + cellW, y: y - offset }, color: c, thickness: sw });
          page.drawLine({ start: { x: x, y: y + cellH + offset }, end: { x: x, y: y + cellH + offset + markLen }, color: c, thickness: sw });
          page.drawLine({ start: { x: x + cellW, y: y + cellH + offset }, end: { x: x + cellW, y: y + cellH + offset + markLen }, color: c, thickness: sw });
        }
        if (guide === "bleed") {
          page.drawRectangle({ x: x - bleed, y: y - bleed, width: cellW + bleed * 2, height: cellH + bleed * 2, borderColor: rgb(1, 0.25, 0.65), borderWidth: 0.5 });
        }
        if (guide === "safe") {
          var safeMm = 3 * MM;
          page.drawRectangle({ x: x + safeMm, y: y + safeMm, width: cellW - safeMm * 2, height: cellH - safeMm * 2, borderColor: rgb(0.1, 0.6, 1), borderWidth: 0.5 });
        }
        rendered++;
        col++;
      }
      if (!rendered) throw new Error("No cards could be rendered for the print PDF.");
      var footer = "Kablamity Card Studio — 300 DPI RGB print PDF · " + rendered + " cards · trim 63×88 mm · 3 mm bleed" + (failedPdf ? " · " + failedPdf + " failed" : "");
      doc.getPages().forEach(function (pg, idx) {
        pg.drawText(footer + " · page " + (idx + 1) + " of " + doc.getPageCount(), { x: marginMm * MM, y: 4 * MM, size: 7, font: font, color: rgb(0.35, 0.35, 0.35) });
      });
      var pdfBytes = await doc.save();
      var pdfBlob = new Blob([pdfBytes], { type: "application/pdf" });
      var name = ("kablamity-print-" + paper.toLowerCase() + "-" + columns + "col.pdf");
      download(pdfBlob, name);
      progressEl.textContent = "Print PDF downloaded (" + rendered + " cards, 300 DPI)." + (failedPdf ? " " + failedPdf + " card(s) failed to render." : "");
      pdfBtn.disabled = false;
    } catch (err) {
      progressEl.textContent = "Print PDF failed: " + (err && err.message ? err.message : err);
      pdfBtn.disabled = false;
    } finally {
      S.sel = Math.max(0, Math.min(liveSel, S.cards.length - 1));
      try { renderAll(); } catch (e) {}
    }
  }
    md.hidden = false;
    md.innerHTML = `
      <div class="mb studio-modal studio-print-modal" role="dialog" aria-modal="true" aria-labelledby="studio-print-title">
        <button class="studio-close" data-close>Close</button>
        <h2 id="studio-print-title">Print sheet</h2>
        <p>Cards are arranged for review and home printing. Download a 300-DPI print PDF with 3 mm bleed, or use your browser print dialog.</p>
        <div class="studio-print-options">
          <label>Paper <select id="studio-paper"><option value="A4">A4</option><option value="Letter">US Letter</option></select></label>
          <label>Columns <select id="studio-columns"><option value="3">3</option><option value="2">2</option></select></label>
          <label>Print guide <select id="studio-print-guide"><option value="none">None</option><option value="bleed">Bleed</option><option value="crop">Crop marks</option><option value="safe">Safe area</option></select></label>
          <button data-print-action="print" disabled>Rendering cards…</button>
          <button data-print-action="pdf" disabled>Download print PDF<small>300 DPI · 3 mm bleed</small></button>
        </div>
        <p id="studio-print-progress" role="status" aria-live="polite">Preparing print sheet…</p>
        <div id="studio-print-sheet" class="studio-print-sheet"></div>
      </div>`;
    var box = q(".studio-print-modal"),
      sheet = q("#studio-print-sheet"),
      printButton = q('[data-print-action="print"]'),
      pdfButton = q('[data-print-action="pdf"]'),
      progress = q("#studio-print-progress");
    function updateGuides() {
      var key = q("#studio-print-guide").value;
      var guide = PRINT_GUIDES[key] || "";
      qa(".studio-print-guide", sheet).forEach(function (node) {
        node.remove();
      });
      if (!guide) return;
      qa(".studio-print-item", sheet).forEach(function (item) {
        var overlay = document.createElement("img");
        overlay.className = "studio-print-guide";
        overlay.alt = "";
        overlay.setAttribute("aria-hidden", "true");
        overlay.src = guide;
        item.appendChild(overlay);
      });
    }
    function updateLayout() {
      var columns = q("#studio-columns").value;
      var paper = q("#studio-paper").value;
      sheet.style.setProperty("--print-columns", columns);
      sheet.dataset.paper = paper;
      updateGuides();
      var style = q("#studio-print-page-style");
      if (!style) {
        style = document.createElement("style");
        style.id = "studio-print-page-style";
        document.head.appendChild(style);
      }
      style.textContent =
        "@page { size: " +
        (paper === "Letter" ? "letter" : "A4") +
        " portrait; margin: 5mm; }";
    }
    q("#studio-paper").addEventListener("change", updateLayout);
    q("#studio-columns").addEventListener("change", updateLayout);
    q("#studio-print-guide").addEventListener("change", updateGuides);
    updateLayout();
    function restore() {
      S.sel = Math.max(0, Math.min(live, S.cards.length - 1));
      renderAll();
    }
    function backdropExit(e) {
      if (e.target === md) closePrint();
    }
    function closePrint() {
      if (cancelled) return;
      cancelled = true;
      md.removeEventListener("click", backdropExit);
      urls.forEach(function (url) {
        URL.revokeObjectURL(url);
      });
      var pageStyle = q("#studio-print-page-style");
      if (pageStyle) pageStyle.remove();
      restore();
      closeModal();
    }
    md.addEventListener("click", backdropExit);
    box.addEventListener("click", function (e) {
      if (e.target.matches("[data-close]")) return closePrint();
      if (
        e.target.matches('[data-print-action="pdf"]') &&
        !pdfButton.disabled
      ) {
        downloadPrintPdf();
        return;
      }
      if (
        e.target.matches('[data-print-action="print"]') &&
        !printButton.disabled
      ) {
        body.classList.add("studio-printing");
        var donePrinting = function () {
          body.classList.remove("studio-printing");
          window.removeEventListener("afterprint", donePrinting);
        };
        window.addEventListener("afterprint", donePrinting);
        setTimeout(donePrinting, 120000);
        window.print();
      }
    });
    function next() {
      if (cancelled) return;
      if (index >= S.cards.length) {
        restore();
        printButton.disabled = false;
        printButton.textContent = "Print / Save PDF";
        pdfButton.disabled = false;
        progress.textContent = failed
          ? "Ready to print; " +
            failed +
            " card" +
            (failed === 1 ? "" : "s") +
            " could not be rendered."
          : "Print sheet ready.";
        return;
      }
      progress.textContent =
        "Rendering card " + (index + 1) + " of " + S.cards.length + "…";
      S.sel = index;
      try {
        renderAll();
      } catch (err) {
        failed++;
        index++;
        return next();
      }
      Promise.resolve()
        .then(function () {
          return window.renderPng();
        })
        .then(function (blob) {
          if (cancelled) return;
          var img = document.createElement("img");
          img.alt =
            (window.cardLabel
              ? window.cardLabel(S.cards[index].no, false) + " "
              : "") + (S.cards[index].name || "Card");
          img.src = URL.createObjectURL(blob);
          urls.push(img.src);
          var item = document.createElement("div");
          item.className = "studio-print-item";
          item.appendChild(img);
          sheet.appendChild(item);
          updateGuides();
        })
        .catch(function () {
          failed++;
        })
        .then(function () {
          index++;
          next();
        });
    }
    next();
  }

  function showCropTool() {
    var d = current();
    if (!d || !d.img)
      return setStatus("Upload artwork before cropping", "error");
    var pos = (d.pos || "50% 35%").split(" "),
      x = parseFloat(pos[0]),
      y = parseFloat(pos[1]);
    if (isNaN(x)) x = 50;
    if (isNaN(y)) y = 35;
    md.hidden = false;
    md.innerHTML =
      '<div class="mb studio-modal studio-crop-modal" role="dialog" aria-modal="true" aria-labelledby="studio-crop-title"><button class="studio-close" data-close>Close</button><h2 id="studio-crop-title">Crop & focus</h2><p>The preview mirrors the current card artwork crop and zoom. Drag on the card or use the controls to adjust composition.</p><div class="studio-crop-preview"><span></span></div><label>Horizontal focus <output id="studio-crop-x-out">' +
      Math.round(x) +
      '%</output><input id="studio-crop-x" type="range" min="0" max="100" value="' +
      x +
      '"></label><label>Vertical focus <output id="studio-crop-y-out">' +
      Math.round(y) +
      '%</output><input id="studio-crop-y" type="range" min="0" max="100" value="' +
      y +
      '"></label><label>Zoom <output id="studio-crop-z-out">' +
      Math.round((d.zoom || 1) * 100) +
      '%</output><input id="studio-crop-z" type="range" min="100" max="200" value="' +
      Math.round((d.zoom || 1) * 100) +
      '"></label><button data-crop-action="reset">Reset crop</button></div>';
    var box = q(".studio-crop-modal"),
      preview = q(".studio-crop-preview");
    function refreshPreview() {
      var live = q(".wrap", stage);
      if (!live) return;
      var copy = live.cloneNode(true);
      copy.style.cssText =
        "width:100%;height:100%;filter:none;perspective:none;margin:0;cursor:crosshair";
      var card = copy.querySelector(".card");
      if (card) card.style.transform = "none";
      preview.querySelectorAll(".wrap").forEach(function (node) {
        node.remove();
      });
      preview.insertBefore(copy, preview.querySelector("span"));
    }
    function update() {
      x = +q("#studio-crop-x").value;
      y = +q("#studio-crop-y").value;
      d.zoom = (+q("#studio-crop-z").value / 100).toFixed(2);
      d.pos = x + "% " + y + "%";
      q("#studio-crop-x-out").textContent = Math.round(x) + "%";
      q("#studio-crop-y-out").textContent = Math.round(y) + "%";
      q("#studio-crop-z-out").textContent = Math.round(d.zoom * 100) + "%";
      window.renderCard();
      refreshPreview();
    }
    refreshPreview();
    ["studio-crop-x", "studio-crop-y", "studio-crop-z"].forEach(function (id) {
      q("#" + id).addEventListener("input", update);
    });
    preview.addEventListener("pointerdown", function (e) {
      if (e.target.closest("button")) return;
      var r = preview.getBoundingClientRect();
      q("#studio-crop-x").value = (
        ((e.clientX - r.left) / r.width) *
        100
      ).toFixed(0);
      q("#studio-crop-y").value = (
        ((e.clientY - r.top) / r.height) *
        100
      ).toFixed(0);
      update();
    });
    box.addEventListener("click", function (e) {
      if (e.target.matches("[data-close]")) return closeModal();
      if (e.target.matches('[data-crop-action="reset"]')) {
        q("#studio-crop-x").value = 50;
        q("#studio-crop-y").value = 35;
        q("#studio-crop-z").value = 100;
        update();
      }
    });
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
    var d = current(),
      selected = (d && d.texture) || "none";
    md.hidden = false;
    md.innerHTML =
      '<div class="mb studio-modal studio-texture-modal" role="dialog" aria-modal="true" aria-labelledby="studio-texture-title"><button class="studio-close" data-close>Close</button><h2 id="studio-texture-title">Texture library</h2><p>Apply a reusable overlay to the current card. Your uploaded artwork stays separate and remains editable in Artwork.</p><div class="studio-texture-grid">' +
      Object.keys(TEXTURES)
        .map(function (key) {
          var t = TEXTURES[key];
          var bg = t.file
            ? ' style="--texture-swatch:url(../assets/textures/' + t.file + ')"'
            : "";
          return (
            '<button type="button" class="studio-texture-swatch ' +
            (selected === key ? "selected" : "") +
            '" data-texture="' +
            key +
            '"' +
            bg +
            "><span></span><strong>" +
            esc(t.n) +
            "</strong><small>" +
            (selected === key ? "Applied" : "Test on card") +
            "</small></button>"
          );
        })
        .join("") +
      '</div><p class="studio-texture-note">Textures are local SVG assets, so they stay sharp in PNG exports and remain separate from uploaded card art.</p></div>';
    var box = q(".studio-texture-modal");
    box.addEventListener("click", function (e) {
      if (e.target.matches("[data-close]")) return closeModal();
      var b = e.target.closest("[data-texture]");
      if (b) applyTexture(b.dataset.texture);
    });
  }

  function showDashboard() {
    var s = setStats();
    md.hidden = false;
    md.innerHTML =
      '<div class="mb studio-modal studio-readiness-modal" role="dialog" aria-modal="true" aria-labelledby="studio-readiness-title"><button class="studio-close" data-close>Close</button><h2 id="studio-readiness-title">Set readiness</h2><p>Design review checks for the current card set.</p><div class="studio-metrics"><div><b>' +
      s.ready +
      "/" +
      s.total +
      "</b><span>cards complete</span></div><div><b>" +
      s.art +
      "/" +
      s.total +
      "</b><span>images attached</span></div><div><b>" +
      s.abilities +
      "/" +
      s.total +
      "</b><span>Specials present</span></div><div><b>" +
      s.duplicateNumbers +
      '</b><span>duplicate numbers</span></div></div><div class="studio-checklist">' +
      S.cards
        .map(function (c, i) {
          var r = readiness(c);
          return (
            '<button data-card-index="' +
            i +
            '"><strong>' +
            esc(c.no) +
            " · " +
            esc(c.name) +
            '</strong><span class="' +
            (r.ok ? "ok" : "warn") +
            '">' +
            (r.ok ? "Ready" : r.problems.join(" · ")) +
            "</span></button>"
          );
        })
        .join("") +
      "</div></div>";
    var box = q(".studio-modal");
    box.addEventListener("click", function (e) {
      if (e.target.matches("[data-close]")) closeModal();
      var b = e.target.closest("[data-card-index]");
      if (b) selectCard(b.dataset.cardIndex);
    });
  }

  function captureMode(on) {
    body.classList.toggle("studio-capture", on);
    if (on) {
      if (!q("#studio-capture-bar")) {
        var c = document.createElement("div");
        c.id = "studio-capture-bar";
        c.innerHTML =
          '<span>Capture mode</span><button data-studio-capture="freeze">Freeze effects</button><button data-studio-capture="bleed">Print bleed</button><button data-studio-capture="front">Front</button><button data-studio-capture="back">Back</button><button data-studio-capture="close">Close</button>';
        body.appendChild(c);
        c.addEventListener("click", function (e) {
          var a = e.target.dataset.studioCapture;
          if (a === "close") captureMode(false);
          if (a === "freeze") body.classList.toggle("studio-frozen");
          if (a === "bleed") body.classList.toggle("studio-bleed");
          if (a === "back") {
            if (typeof window.kblSetCardView === "function") window.kblSetCardView("back");
            else { var b = q("#b_back"); if (b && b.textContent === "Show back") b.click(); }
          }
          if (a === "front") {
            if (typeof window.kblSetCardView === "function") window.kblSetCardView("front");
            else { var b2 = q("#b_back"); if (b2 && b2.textContent === "Show front") b2.click(); }
          }
        });
      }
    } else {
      body.classList.remove("studio-frozen", "studio-bleed");
      var x = q("#studio-capture-bar");
      if (x) x.remove();
    }
  }

  function showLightJoystick() {
    md.hidden = false;
    md.innerHTML =
      '<div class="mb studio-modal studio-light-modal" role="dialog" aria-modal="true" aria-labelledby="studio-light-title"><button class="studio-close" data-close>Close</button><h2 id="studio-light-title">Studio light</h2><p>Lock the foil highlight before capturing a card.</p><div id="studio-light-joystick" role="application" aria-label="Light position control"><i></i></div><button id="studio-light-reset">Reset light</button></div>';
    var dial = q("#studio-light-joystick"),
      knob = q("#studio-light-joystick i");
    function setLight(x, y) {
      x = Math.max(0, Math.min(1, x));
      y = Math.max(0, Math.min(1, y));
      if (window.tg) {
        tg.x = x;
        tg.y = y;
      }
      knob.style.left = x * 100 + "%";
      knob.style.top = y * 100 + "%";
      if (typeof window.wakeCardRenderer === "function")
        window.wakeCardRenderer();
      else if (typeof window.kick === "function") window.kick();
    }
    function move(e) {
      var r = dial.getBoundingClientRect();
      setLight((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    }
    dial.addEventListener("pointerdown", function (e) {
      dial.setPointerCapture(e.pointerId);
      move(e);
      dial.addEventListener("pointermove", move);
    });
    dial.addEventListener("pointerup", function () {
      dial.removeEventListener("pointermove", move);
    });
    dial.tabIndex = 0;
    dial.setAttribute("role", "application");
    dial.addEventListener("keydown", function (event) {
      var step = event.shiftKey ? 0.1 : 0.025;
      var x = window.tg ? tg.x : 0.5;
      var y = window.tg ? tg.y : 0.5;
      if (event.key === "ArrowLeft") x -= step;
      else if (event.key === "ArrowRight") x += step;
      else if (event.key === "ArrowUp") y -= step;
      else if (event.key === "ArrowDown") y += step;
      else if (event.key === "Home") { x = 0.5; y = 0.5; }
      else return;
      event.preventDefault();
      event.stopPropagation();
      setLight(x, y);
    });
    q("#studio-light-reset").onclick = function () {
      setLight(0.5, 0.5);
    };
    q("[data-close]", md).onclick = closeModal;
    setLight(window.tg ? tg.x : 0.5, window.tg ? tg.y : 0.5);
  }

  function decorateStage() {
    var w = q(".wrap", stage),
      d = current();
    if (!w || !d) return;
    w.style.setProperty("--studio-zoom", Math.max(1, d.zoom || 1));
    w.classList.add("studio-art-zoom");
    var face = q(".face", w);
    if (face) {
      var oldTexture = face.querySelector(".studio-texture-layer");
      if (oldTexture) oldTexture.remove();
      var texture = TEXTURES[d.texture || "none"];
      if (texture && texture.file) {
        var layer = document.createElement("img");
        layer.className = "studio-texture-layer";
        layer.alt = "";
        layer.src = "assets/textures/" + texture.file;
        face.insertBefore(
          layer,
          face.querySelector(".foil") || face.firstChild,
        );
      }
    }
    var map = [
      [".title", "info", "f_name"],
      [".kind", "info", "f_type"],
      [".cost", "info", "f_cost"],
      [".ar", "text", "f_spn"],
      [".at", "text", "f_spt"],
      [".pips", "info", "f_heat"],
      [".no", "info", "f_no"],
      ["[data-card-subtype]", "info", "f_sub"],
      ["[data-card-variant]", "info", "f_var"],
    ];
    map.forEach(function (x) {
      var el = w.querySelector(x[0]);
      if (el) {
        el.dataset.studioTab = x[1];
        el.dataset.studioField = x[2];
        el.title = "Edit this field";
      }
    });
    qa(".bd", w).forEach(function (el, i) {
      if (!el.classList.contains("lim")) {
        el.dataset.studioTab = "stats";
        el.dataset.studioField = "f_sv" + i;
        el.title = "Edit this stat";
        var label = q("small", el);
        if (label) {
          label.dataset.studioTab = "stats";
          label.dataset.studioField = "f_sl" + i;
          label.title = "Edit this stat label";
        }
      } else {
        el.dataset.studioTab = "info";
        el.dataset.studioField = "f_lim";
        el.title = "Edit heat limit";
      }
    });
    var art = w.querySelector(".artl");
    if (art && !art.dataset.studioBound) {
      art.dataset.studioBound = "1";
      art.addEventListener("pointerdown", startArtGesture);
      art.addEventListener("wheel", zoomArt, { passive: false });
      art.addEventListener("click", function (event) {
        if (window.matchMedia("(max-width: 720px)").matches) {
          event.preventDefault();
          event.stopPropagation();
        }
      });
    }
    face = w.querySelector(".face");
    if (face) face.dataset.studioZoom = d.zoom || 1;
  }

  function startArtGesture(e) {
    if (e.pointerType !== "touch" && e.button !== 0) return;
    var target = e.currentTarget;
    if (e.pointerType === "touch") {
      artPointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(artPointers);
      if (ids.length >= 2) {
        var a = artPointers[ids[0]], b = artPointers[ids[1]];
        artPinch = {
          distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
          zoom: Math.max(0.8, Math.min(2, +current().zoom || 1)),
          moved: false,
        };
        gesture = null;
        e.preventDefault();
        return;
      }
    }
    gesture = {
      x: e.clientX,
      y: e.clientY,
      pos: (current().pos || "50% 35%").split(" ").map(function (v) {
        return parseFloat(v) || 50;
      }),
      moved: false,
      target: target,
      pointerId: e.pointerId,
    };
    if (target.setPointerCapture) {
      try {
        target.setPointerCapture(e.pointerId);
      } catch (err) {}
    }
    function move(ev) {
      if (ev.pointerType === "touch") {
        artPointers[ev.pointerId] = { x: ev.clientX, y: ev.clientY };
        var ids = Object.keys(artPointers);
        if (artPinch && ids.length >= 2) {
          var p1 = artPointers[ids[0]], p2 = artPointers[ids[1]];
          var distance = Math.max(1, Math.hypot(p1.x - p2.x, p1.y - p2.y));
          var d = current();
          d.zoom = Math.max(1, Math.min(2, artPinch.zoom * distance / artPinch.distance));
          artPinch.moved = true;
          var wrap = q(".wrap", stage);
          if (wrap) wrap.style.setProperty("--studio-zoom", d.zoom);
          return;
        }
      }
      if (!gesture) return;
      var dx = ev.clientX - gesture.x,
        dy = ev.clientY - gesture.y;
      if (Math.abs(dx) + Math.abs(dy) > 3) gesture.moved = true;
      var w = q(".wrap", stage);
      var rect = w.getBoundingClientRect();
      var d = current();
      d.pos =
        Math.max(0, Math.min(100, gesture.pos[0] - (dx / rect.width) * 100)) +
        "% " +
        Math.max(0, Math.min(100, gesture.pos[1] - (dy / rect.height) * 100)) +
        "%";
      var face = q(".face", stage);
      if (face) face.style.setProperty("--pos", d.pos);
    }
    function end(ev) {
      if (ev && ev.pointerType === "touch") delete artPointers[ev.pointerId];
      if (artPinch) {
        if (Object.keys(artPointers).length < 2) {
          if (artPinch.moved) commit("Saving artwork scale…");
          artPinch = null;
        }
        return;
      }
      if (gesture && gesture.moved) {
        commit("Saving artwork position…");
      } else if (
        gesture &&
        ev &&
        ev.pointerType === "touch" &&
        window.matchMedia("(max-width: 720px)").matches
      ) {
        openEditorTab("art", "Adjust artwork");
      }
      gesture = null;
      target.removeEventListener("pointermove", move);
      target.removeEventListener("pointerup", end);
      target.removeEventListener("pointercancel", end);
    }
    target.addEventListener("pointermove", move);
    target.addEventListener("pointerup", end);
    target.addEventListener("pointercancel", end);
    e.preventDefault();
  }

  function zoomArt(e) {
    e.preventDefault();
    var d = current();
    d.zoom = Math.max(
      0.8,
      Math.min(2, (+d.zoom || 1) + (e.deltaY < 0 ? 0.05 : -0.05)),
    );
    window.renderCard();
    commit("Saving artwork scale…");
  }

  function focusField(e) {
    var el = e.target.closest("[data-studio-field]");
    if (!el) return;
    e.stopPropagation();
    var tabName = el.dataset.studioTab;
    var btn = q('[data-tab="' + tabName + '"]');
    var labels = {
      f_name: "Edit name",
      f_type: "Edit type",
      f_cost: "Edit cost",
      f_spt: "Edit ability",
      f_spn: "Edit ability name",
      f_heat: "Edit heat",
      f_no: "Edit card number",
    };
    if (window.matchMedia("(max-width: 720px)").matches) {
      openEditorTab(tabName, labels[el.dataset.studioField] || "Edit card");
    } else if (btn) btn.click();
    setTimeout(function () {
      var f = document.getElementById(el.dataset.studioField);
      if (f) {
        f.focus();
        if (!window.matchMedia("(max-width: 720px)").matches)
          f.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    }, 30);
  }

  function compareEffects() {
    var d = current(),
      before = stage.innerHTML,
      old = d.effect || "auto";
    if (!FX[old]) old = "auto";
    d.effect = old;
    window.renderCard();
    var left = stage.innerHTML;
    var candidateEffect = old === "geometric" ? "prism" : "geometric";
    d.effect = candidateEffect;
    window.renderCard();
    var right = stage.innerHTML;
    d.effect = old;
    stage.innerHTML = before;
    md.hidden = false;
    md.innerHTML =
      '<div class="mb studio-modal studio-effect-compare-modal" role="dialog" aria-modal="true" aria-labelledby="studio-effect-compare-title"><button class="studio-close" data-close>Close</button><h2 id="studio-effect-compare-title">Effect comparison</h2><div class="studio-compare-pickers"><label>Effect A<select id="studio-compare-a" aria-label="Effect A"></select></label><label>Effect B<select id="studio-compare-b" aria-label="Effect B"></select></label></div><div class="studio-compare"><div><b>Effect A · ' +
      esc(FX[old].n) +
      "</b>" +
      left +
      "</div><div><b>Effect B · " +
      esc(FX[candidateEffect].n) +
      "</b>" +
      right +
      '</div></div><p>Pick any two effects to compare. Choose the one you prefer from the Look tab when you are ready to apply it.</p></div>';
    var effects = Object.keys(FX);
    var pickA = q("#studio-compare-a", md);
    var pickB = q("#studio-compare-b", md);
    effects.forEach(function (key) {
      var optA = document.createElement("option");
      optA.value = key;
      optA.textContent = FX[key].n;
      pickA.appendChild(optA);
      var optB = document.createElement("option");
      optB.value = key;
      optB.textContent = FX[key].n;
      pickB.appendChild(optB);
    });
    pickA.value = old;
    pickB.value = candidateEffect;
    function refreshCompare() {
      var first = pickA.value;
      var second = pickB.value;
      if (!FX[first]) first = "auto";
      if (!FX[second]) second = "auto";
      var saved = d.effect;
      d.effect = first;
      window.renderCard();
      var leftHtml = stage.innerHTML;
      d.effect = second;
      window.renderCard();
      var rightHtml = stage.innerHTML;
      d.effect = saved;
      stage.innerHTML = before;
      var panes = qa(".studio-compare > div", md);
      if (panes[0]) panes[0].innerHTML = "<b>Effect A · " + esc(FX[first].n) + "</b>" + leftHtml;
      if (panes[1]) panes[1].innerHTML = "<b>Effect B · " + esc(FX[second].n) + "</b>" + rightHtml;
      decorateStage();
    }
    pickA.addEventListener("change", refreshCompare);
    pickB.addEventListener("change", refreshCompare);
    q("[data-close]", md).onclick = closeModal;
    decorateStage();
  }

  function fileData(file) {
    return processImage(file);
  }
  function bulkImages(files) {
    var all = files || [];
    var nonImages = all.filter(function (f) {
      return !/^image\//.test(f.type);
    }).length;
    var images = all.filter(function (f) {
      return /^image\//.test(f.type);
    });
    var targets = galleryItems().map(function (x) {
      return x.c;
    });
    var imported = 0,
      unreadable = 0,
      oversized = 0,
      cursor = 0;
    function finish() {
      commit();
      renderAll();
      showGallery();
      var leftover = Math.max(0, images.length - targets.length);
      var parts = [
        "Imported " + imported + " image" + (imported === 1 ? "" : "s"),
      ];
      if (nonImages)
        parts.push(
          "rejected " +
            nonImages +
            " non-image file" +
            (nonImages === 1 ? "" : "s"),
        );
      if (unreadable)
        parts.push(
          unreadable + " unreadable image" + (unreadable === 1 ? "" : "s"),
        );
      if (oversized)
        parts.push(
          oversized + " oversized image" + (oversized === 1 ? "" : "s"),
        );
      if (leftover)
        parts.push(
          leftover +
            " image" +
            (leftover === 1 ? "" : "s") +
            " left unassigned",
        );
      clearTimeout(saveTimer);
      setStatus(
        parts.join("; ") + ".",
        unreadable || oversized || leftover || nonImages ? "error" : "saved",
      );
    }
    function next() {
      if (cursor >= images.length || cursor >= targets.length) return finish();
      var file = images[cursor],
        target = targets[cursor];
      cursor++;
      fileData(file)
        .then(function (data) {
          target.img = data.data;
          target.fit = data.fit;
          target.activeVariant = "";
          delete target.art;
          imported++;
        })
        .catch(function (err) {
          if (err && err.code === "too-large") oversized++;
          else unreadable++;
        })
        .then(next);
    }
    next();
  }

  function download(blob, name) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
    }, 1000);
  }
  function crc32(buf) {
    var t = window.__kblCrc;
    if (!t) {
      t = [];
      for (var n = 0; n < 256; n++) {
        var c = n;
        for (var k = 0; k < 8; k++)
          c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        t[n] = c >>> 0;
      }
      window.__kblCrc = t;
    }
    var c = 0xffffffff;
    for (var i = 0; i < buf.length; i++) c = t[(c ^ buf[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  function u16(n) {
    return [n & 255, (n >>> 8) & 255];
  }
  function u32(n) {
    return [n & 255, (n >>> 8) & 255, (n >>> 16) & 255, (n >>> 24) & 255];
  }
  function zipStore(files) {
    var chunks = [],
      central = [],
      offset = 0;
    files.forEach(function (f) {
      var name = new TextEncoder().encode(f.name),
        data =
          f.data instanceof Uint8Array
            ? f.data
            : new TextEncoder().encode(f.data),
        crc = crc32(data);
      var local = new Uint8Array(
        [80, 75, 3, 4, 20, 0, 0, 0, 0, 0, 0, 0, 0, 0]
          .concat(
            u32(crc),
            u32(data.length),
            u32(data.length),
            u16(name.length),
            [0, 0],
          )
          .concat([].slice.call(name), [].slice.call(data)),
      );
      chunks.push(local);
      central.push(
        new Uint8Array(
          [80, 75, 1, 2, 20, 0, 20, 0, 0, 0, 0, 0, 0, 0, 0, 0].concat(
            u32(crc),
            u32(data.length),
            u32(data.length),
            u16(name.length),
            [0, 0, 0, 0, 0, 0, 0, 0],
            [0, 0, 0, 0],
            u32(offset),
            [].slice.call(name),
          ),
        ),
      );
      offset += local.length;
    });
    var csize = central.reduce(function (a, x) {
      return a + x.length;
    }, 0);
    var end = new Uint8Array(
      [80, 75, 5, 6, 0, 0, 0, 0].concat(
        u16(files.length),
        u16(files.length),
        u32(csize),
        u32(offset),
        [0, 0],
      ),
    );
    return new Blob(chunks.concat(central).concat([end]), {
      type: "application/zip",
    });
  }
  // Compressed ZIP (deflate) via the self-hosted fflate build when present;
  // falls back to the uncompressed writer above if it failed to load.
  function zip(files) {
    var fflate = window.fflate;
    if (fflate && typeof fflate.zipSync === "function") {
      try {
        var entries = {};
        files.forEach(function (f) {
          entries[f.name] =
            f.data instanceof Uint8Array
              ? f.data
              : new TextEncoder().encode(f.data);
        });
        var zipped = fflate.zipSync(entries, { level: 6 });
        return new Blob([zipped], { type: "application/zip" });
      } catch (err) {
        /* fall through to the uncompressed writer */
      }
    }
    return zipStore(files);
  }
  function exportZip() {
    if (typeof window.renderPng !== "function") {
      setStatus("PNG renderer unavailable", "error");
      return;
    }
    ensureCardIds();
    var live = S.sel,
      activeId = S.cards[S.sel] && S.cards[S.sel]._studioId,
      initialCards = S.cards.slice(),
      initialCount = S.cards.length,
      failed = 0;
    var files = [
      {
        name: (S.code || "KBL") + "-set.json",
        data: JSON.stringify(
          {
            format: "kablamity-card-studio",
            version: 2,
            set: {
              code: S.code || "KBL",
              name: S.setName || "The Leonida Collection",
              total: S.total,
            },
            cards: initialCards,
            total: S.total,
          },
          null,
          2,
        ),
      },
    ];
    body.classList.add("studio-exporting");
    setStatus("Rendering card 1 of " + initialCount + "…", "saving");
    function finish() {
      try {
        var activeIndex = S.cards.findIndex(function (c) {
          return c._studioId === activeId;
        });
        S.sel =
          activeIndex >= 0
            ? activeIndex
            : Math.max(0, Math.min(live, S.cards.length - 1));
        renderAll();
      } catch (err) {
        failed++;
      } finally {
        body.classList.remove("studio-exporting");
      }
      var message;
      if (files.length > 1) {
        try {
          download(
            zip(files),
            (S.code || "KBL") +
              "-set-" +
              new Date().toISOString().slice(0, 10) +
              ".zip",
          );
          message = "Set ZIP downloaded";
        } catch (err) {
          failed++;
          message = "Could not download set ZIP";
        }
      } else message = "No card PNGs rendered; set ZIP was not created";
      clearTimeout(saveTimer);
      setStatus(
        message +
          (failed && files.length > 1
            ? "; " +
              failed +
              " card" +
              (failed === 1 ? "" : "s") +
              " omitted after render errors"
            : failed && files.length === 1
              ? "; " +
                failed +
                " card" +
                (failed === 1 ? "" : "s") +
                " could not be rendered"
              : ""),
        failed ? "error" : "saved",
      );
    }
    function next(i) {
      if (i >= initialCount) return finish();
      if (!initialCards[i]) {
        failed++;
        return next(i + 1);
      }
      S.sel = i;
      try {
        renderAll();
      } catch (err) {
        failed++;
        return next(i + 1);
      }
      setStatus(
        "Rendering card " + (i + 1) + " of " + initialCount + "…",
        "saving",
      );
      Promise.resolve()
        .then(function () {
          return window.renderPng();
        })
        .then(function (blob) {
          return blob.arrayBuffer().then(function (buffer) {
            files.push({
              name:
                slug(
                  (S.code || "KBL") +
                    "-" +
                    initialCards[i].no +
                    "-" +
                    initialCards[i].name,
                ) + ".png",
              data: new Uint8Array(buffer),
            });
          });
        })
        .catch(function () {
          failed++;
        })
        .then(function () {
          next(i + 1);
        });
    }
    try {
      next(0);
    } catch (err) {
      failed++;
      finish();
    }
  }

  function shortcuts(e) {
    var typing =
      e.target &&
      e.target.matches &&
      e.target.matches("input,textarea,select,[contenteditable=true]");
    if (e.key === "Escape") {
      var printClose = q(".studio-print-modal [data-close]"),
        cropClose = q(".studio-crop-modal [data-close]");
      if (printClose) {
        e.preventDefault();
        printClose.click();
      } else if (cropClose) {
        e.preventDefault();
        cropClose.click();
      } else if (
        q("#editor-sheet") &&
        q("#editor-sheet").open &&
        window.matchMedia("(max-width: 720px)").matches
      ) {
        e.preventDefault();
        setEditorSheet(false, true);
      } else if (!typing) closeModal();
      captureMode(false);
      return;
    }
    if (typing || body.classList.contains("studio-exporting")) return;
    var mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === "s") {
      e.preventDefault();
      commit();
    } else if (mod && e.key.toLowerCase() === "e") {
      e.preventDefault();
      if (window.exportPng) window.exportPng();
    } else if (e.key === "g") showGallery();
    else if (e.key === "ArrowRight" && S.sel < S.cards.length - 1)
      selectCard(S.sel + 1);
    else if (e.key === "ArrowLeft" && S.sel > 0) selectCard(S.sel - 1);
  }

  function renderCardStudio() {
    originalRender();
    decorateStage();
    identity();
  }
  function buildEditorStudio() {
    originalBuild();
    qa(".tabs [data-tab]").forEach(function (b) {
      b.textContent =
        {
          art: "Artwork",
          look: "Frame & effects",
          info: "Identity",
          stats: "Stats",
          text: "Ability",
          more: "Advanced",
        }[b.dataset.tab] || b.textContent;
    });
    identity();
  }
  function saveStudio() {
    if (typeof window.__kblEditorSave === "function") window.__kblEditorSave.apply(this, arguments);
    else if (typeof originalSave === "function") originalSave.apply(this, arguments);
    setStatus("Saving…", "saving");
    clearTimeout(saveTimer);
  }
  window.kblStorageStatus = function (message, kind) {
    setStatus(message || "Saved locally", kind || "saved");
    qa(".kbl-reload").forEach(function (button) { button.remove(); });
    if (message === "Changed in another tab. Reload.") {
      qa(".studio-status").forEach(function (node) {
        var reload = document.createElement("button");
        reload.type = "button";
        reload.className = "kbl-reload";
        reload.textContent = "Reload";
        reload.addEventListener("click", function () { location.reload(); });
        node.appendChild(document.createTextNode(" "));
        node.appendChild(reload);
      });
    }
    identity();
  };

  document.addEventListener("click", focusField, true);
  document.addEventListener("keydown", shortcuts);
  addShell();
  if (typeof window.syncEditorHistoryUI === "function")
    window.syncEditorHistoryUI();
  applyTheme(theme);
  window.addEventListener("resize", function () {
    identity();
  });
  setTimeout(function () {
    identity();
    decorateStage();
    if (KBLStorage && KBLStorage.startupWarning)
      setStatus(KBLStorage.startupWarning, "error");
    else setStatus("Saved locally", "saved");
  }, 0);
export { renderCardStudio, buildEditorStudio, saveStudio };
