import { KBL_SET1 } from "./set1-data.js";
import { KBLStorage } from "./storage.js";
import { domToBlob } from "./vendor/modern-screenshot.mjs";

var HEX = "polygon(25% 3%,75% 3%,100% 50%,75% 97%,25% 97%,0 50%)";
var ELL = "ellipse(50% 50%)";
var PIN =
  "polygon(50% 100%,14% 64%,4% 42%,10% 22%,26% 8%,50% 2%,74% 8%,90% 22%,96% 42%,86% 64%)";
var AN = "Anton,Impact,sans-serif";

var SK = {
  neon: {
    n: "Neon Dusk",
    h: "Deep violet palette with neon pink and cyan accents",
    bg: "#0f0a24",
    ac: "#ff4fa8",
    ac2: "#4ff0ff",
    gl: "#120a30",
    cbg: "#12204a",
    cink: "#4ff0ff",
    rink: "#eaf6ff",
    tf: AN,
    shape: HEX,
    s1: "#1b0838",
    s2: "#8a1fa8",
    s3: "#ff4f8b",
    s4: "#12071a"
  },
  carbon: {
    n: "Carbon Violet",
    h: "Carbon-fibre weave on the panel and an italic racing title",
    bg: "#14101b",
    ac: "#c04bff",
    ac2: "#f0b0ff",
    gl: "#0f0a16",
    cbg: "#241a33",
    cink: "#f0b0ff",
    rink: "#f1e6ff",
    tf: AN,
    shape: HEX,
    s1: "#070b1f",
    s2: "#1d1a5c",
    s3: "#6b2bb8",
    s4: "#0a0612"
  },
  gunmetal: {
    n: "Gunmetal Red",
    h: "A thin rifle-scope viewfinder over the art",
    bk: "#ff3b4a",
    bg: "#12161c",
    ac: "#ff3b4a",
    ac2: "#ff9aa4",
    gl: "#0d1218",
    cbg: "#1b222b",
    cink: "#ff6b78",
    rink: "#eef3f7",
    tf: AN,
    shape: HEX,
    s1: "#0b1620",
    s2: "#28465f",
    s3: "#8fb3cf",
    s4: "#10161c"
  },
  map: {
    n: "Neon Map",
    h: "Map-pin badges, a street grid on the panel and a green road-sign tag",
    bg: "#0b1f26",
    ac: "#19d3a2",
    ac2: "#ffb199",
    gl: "#06222a",
    cbg: "#0f2f36",
    cink: "#19d3a2",
    rink: "#e8fff8",
    tf: AN,
    shape: PIN,
    s1: "#062a30",
    s2: "#0f7f7a",
    s3: "#ff9a7a",
    s4: "#08181c"
  },
  heist: {
    n: "Heist Amber",
    h: "A CCTV viewfinder with a REC tag, round badges",
    bk: "#ffffffd0",
    bg: "#100d06",
    ac: "#ffb400",
    ac2: "#ffe08a",
    gl: "#110d05",
    cbg: "#1c1708",
    cink: "#ffc933",
    rink: "#fff5d6",
    tf: AN,
    shape: ELL,
    s1: "#120d05",
    s2: "#5a3f08",
    s3: "#ffb400",
    s4: "#0a0803"
  },
  contact: {
    n: "Contact Lime",
    h: "Round avatar badges and a chat-bubble special",
    bg: "#0d130f",
    ac: "#b6ff3c",
    ac2: "#e4ffa8",
    gl: "#0a120b",
    cbg: "#162016",
    cink: "#b6ff3c",
    rink: "#f2fbe8",
    tf: AN,
    shape: ELL,
    s1: "#0b1a0e",
    s2: "#2f5a1c",
    s3: "#b6ff3c",
    s4: "#060c07"
  }
};

var TY = {
  character: { l: "Character", k: "neon", d: ["HP", "STA", "FOC"] },
  vehicle: { l: "Vehicle", k: "carbon", d: ["SPD", "ARM", "TRK"] },
  gear: { l: "Weapons & Gear", k: "gunmetal", d: ["DMG", "RNG", "AMO"], powerIndex: 0 },
  contact: { l: "Contact", k: "contact", d: ["INF", "TRU", "NRV"] },
  location: { l: "Location", k: "map", d: [] },
  event: { l: "Event", k: "heist", d: [] }
};

function crew(t) {
  return TY[t].d.length > 0;
}

var R = {
  common: {
    n: "Common",
    r1: "#8a5a2b",
    r2: "#e0a96d",
    rw: "1.2cqw",
    hl: "#ffffff40",
    f: 0,
    pop: 0,
    s: "●",
    d: "Thin bronze rim"
  },
  uncommon: {
    n: "Uncommon",
    r1: "#8f98a6",
    r2: "#f4f7fb",
    rw: "1.2cqw",
    hl: "#ffffff66",
    f: 0,
    pop: 0,
    s: "◆",
    d: "Thin silver rim"
  },
  rare: {
    n: "Rare",
    r1: "#c88a00",
    r2: "#fff0a8",
    rw: "1.8cqw",
    hl: "#fffbe6f0",
    f: 0,
    pop: 0,
    s: "★",
    d: "Gold rim, bright edge shine and corner glints"
  },
  epic: {
    n: "Epic",
    r1: "#d02f86",
    r2: "#ffd0ea",
    rw: "2.2cqw",
    hl: "#ffffffaa",
    f: 0.6,
    pop: 1,
    s: "★★",
    d: "Magenta chrome rim, rainbow holo, pop-out subject"
  },
  legendary: {
    n: "Legendary",
    r1: "#7f8da3",
    r2: "#ffffff",
    rw: ".8cqw",
    hl: "#ffffffcc",
    f: 0,
    pop: 1,
    s: "✦",
    d: "Almost no frame, full-card geometric holo, pop-out subject"
  }
};

var FRAME_OPTIONS = {
  auto: "Follow rarity",
  none: "No frame overlay",
  common: "Common · Bronze",
  uncommon: "Uncommon · Silver",
  rare: "Rare · Gold",
  epic: "Epic · Magenta",
  legendary: "Legendary · Holo"
};
var FRAME_FILES = {
  common: "assets/frames/common-bronze.svg",
  uncommon: "assets/frames/uncommon-silver.svg",
  rare: "assets/frames/rare-gold.svg",
  epic: "assets/frames/epic-magenta.svg",
  legendary: "assets/frames/legendary-holo.svg"
};
var FRAME_NONE = { r1: "#30283a", r2: "#625a69", rw: "0cqw", hl: "transparent", f: 0, pop: 0, s: "", d: "No frame overlay" };

var FX_TOP = ["auto", "foil", "prism", "ember"];
var FX = {
  foil: { n: "Foil shimmer", d: "Brushed metal foil with a slow light sweep" },
  rain: { n: "Rainfall", d: "Slanting rain over a cool wet tint" },
  auto: { n: "Rarity default", d: "Use the finish assigned by Common, Rare, Epic, or Legendary" },
  prism: { n: "Prism foil", d: "Rainbow refraction with a moving specular highlight" },
  geometric: { n: "Geometric holo", d: "Faceted holographic shards that change colour as the card tilts" },
  ember: { n: "Fire & ember", d: "Warm floating sparks for battle-scarred or fiery cards" },
  chrome: { n: "Liquid chrome", d: "Glossy metallic flow that pools toward the pointer" },
  breakout: { n: "2.5D breakout", d: "Depth parallax. Add a subject cutout in Artwork and the subject floats in front of the art" },
  busted: { n: "BUSTED heat flash", d: "Slow red and blue heat pulse for defeat testing. Never flashes rapidly" },
  dust: { n: "Dust particles", d: "Subtle drifting particles for cinematic depth" },
  haze: { n: "Neon haze", d: "Magenta and cyan colour grade with drifting light leaks and film grain" },
  xray: { n: "X-ray lens", d: "A scanning lens follows the light that inverts the art inside its ring" }
};

var G = {

  character:
    '<g fill="#12071a"><path d="M72 130Q74 96 100 90Q126 96 128 130Z"/><circle cx="100" cy="80" r="14"/><path d="M84 78Q86 60 102 60Q118 60 116 80Q114 70 100 68Q88 68 84 78Z"/></g>',
  vehicle:
    '<g fill="#0a0612"><path d="M28 112Q34 88 66 84L104 70Q132 70 150 88L176 96Q184 100 182 112Z"/><circle cx="62" cy="112" r="11"/><circle cx="148" cy="112" r="11"/></g>',
  gear:
    '<g fill="#0e1620"><rect x="30" y="70" width="120" height="7"/><rect x="62" y="75" width="62" height="16"/><path d="M62 78L30 96L42 104L66 92Z"/><rect x="96" y="90" width="11" height="26"/><rect x="150" y="68" width="16" height="4"/></g>',
  location:
    '<g><rect x="46" y="62" width="108" height="56" fill="#3d2a1e"/><path d="M38 62L162 62L150 46L50 46Z" fill="#c8483a"/><rect x="84" y="84" width="32" height="34" fill="#1a1008"/><rect x="56" y="76" width="20" height="18" fill="#f6d27a"/><rect x="124" y="76" width="20" height="18" fill="#f6d27a"/></g>',
  event:
    '<g><path d="M100 46L90 66Q66 88 74 114L126 114Q134 88 110 66Z" fill="#12071a"/><text x="100" y="104" text-anchor="middle" font-size="30" font-family="Anton,Impact,sans-serif" fill="#ffd23f">$</text></g>',
  contact:
    '<g fill="#12071a"><path d="M40 130Q42 104 62 98Q82 104 84 130Z"/><circle cx="62" cy="88" r="11"/><path d="M116 130Q118 100 140 94Q162 100 164 130Z"/><circle cx="140" cy="82" r="12"/></g>'
};

function C(type, name, cost, sub, variant, heat, st, spk, spn, spt, fl, no, rar, extra) {
  var o = {
    type: type,
    name: name,
    cost: cost,
    sub: sub,
    variant: variant,
    heat: heat,
    st: st,
    spk: spk,
    spn: spn,
    spt: spt,
    fl: fl,
    no: no,
    rar: rar,
    frame: "auto",
    effect: "auto",
    limit: 6,
    tags: "",
    img: null,
    fit: 0,
    pos: "50% 35%"
  };

  for (var k in extra) {
    o[k] = extra[k];
  }

  return o;
}

function pad(n) {
  return ("00" + n).slice(-3);
}

var DEF = JSON.parse(JSON.stringify(KBL_SET1.cards));

var STORAGE_KEY = "kbl_v5";
window.KBL_STORAGE_KEY = STORAGE_KEY;
export let S = {
  cards: DEF,
  sel: 0,
  total: KBL_SET1.total,
  code: KBL_SET1.code,
  setName: KBL_SET1.name
};
var DL = null;
var exportPreviewUrl = null;

window.revokeExportPreviewUrl = function () {
  if (!exportPreviewUrl) return;
  URL.revokeObjectURL(exportPreviewUrl);
  exportPreviewUrl = null;
};


try {
  if (KBLStorage && KBLStorage.initialState) {
    S = KBLStorage.initialState;
  } else {
    var j = localStorage.getItem(STORAGE_KEY);
    if (j) {
      var o = JSON.parse(j);
      if (o && o.cards && o.cards.length) S = o;
    }
  }
} catch (e) {}

function save() {
  if (KBLStorage) {
    KBLStorage.save(S).catch(function (e) {
      if (window.kblStorageStatus) window.kblStorageStatus(e.message || "Could not save project.", "error");
    });
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(S));
  } catch (e) {
    if (window.kblStorageStatus) window.kblStorageStatus("Could not save project data. Export a project backup.", "error");
  }
}

(function migrateKBL028Flavour() {
  var seedCard = KBL_SET1.cards.find(function (card) { return card.no === "028"; });
  var savedCard = S.cards.find(function (card) { return card && String(card.no).padStart(3, "0") === "028"; });
  if (seedCard && savedCard && savedCard.fl === "Military-grade optics for night stealth ops.") {
    savedCard.fl = seedCard.fl;
    save();
  }
})();

function cc() {
  return S.cards[S.sel];
}

function cardLabel(no, withTotal) {
  return (S.code || "KBL") + " " + String(no || "") + (withTotal ? "/" + pad(S.total) : "");
}
window.cardLabel = cardLabel;

function esc(s) {
  return String(s == null ? "" : s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function stars(n) {
  var s = "";

  for (var i = 0; i < 4; i++) {
    s +=
      '<svg class="hs' +
      (i < n ? " on" : "") +
      '" viewBox="0 0 24 24"><polygon points="12,2 14.9,8.6 22,9.3 16.6,14 18.2,21 12,17.3 5.8,21 7.4,14 2,9.3 9.1,8.6"/></svg>';
  }

  return s;
}

function vars(o, skip) {
  var s = "";

  for (var k in o) {
    if (skip.indexOf(k) < 0) {
      s += "--" + k + ":" + o[k] + ";";
    }
  }

  return s;
}

function bg(t) {
  return (
    '<svg class="bgs" viewBox="0 0 200 280" preserveAspectRatio="xMidYMid slice">' +
    '<defs><linearGradient id="g' +
    t +
    '" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" style="stop-color:var(--s1)"/>' +
    '<stop offset=".5" style="stop-color:var(--s2)"/>' +
    '<stop offset="1" style="stop-color:var(--s3)"/>' +
    "</linearGradient></defs>" +
    '<rect width="200" height="280" fill="url(#g' +
    t +
    ')"/>' +
    '<circle cx="100" cy="105" r="50" style="fill:var(--s3)" opacity=".92"/>' +
    /* sunset slats across the lower half of the sun */
    '<path d="M46 112h108v2H46zM46 123h108v3H46zM46 134h108v4H46zM46 146h108v5H46z" style="fill:var(--s2)"/>' +
    /* skyline on the horizon */
    '<path d="M0 170v-18h14v-12h12v20h10v-30h8v-8h6v38h16v-10h14v10h40v-16h10v-24h12v40h10v-22h16v14h14v-28h10v46h8v-12z" style="fill:var(--s4)" opacity=".8"/>' +
    '<rect y="170" width="200" height="110" style="fill:var(--s4)"/>' +
    /* neon road grid */
    '<path d="M0 171H200M0 180H200M0 194H200M0 216H200M0 250H200M100 170L-90 280M100 170L-10 280M100 170L60 280M100 170L140 280M100 170L210 280M100 170L290 280" fill="none" style="stroke:var(--s3)" stroke-width=".7" opacity=".45"/>' +
    "</svg>"
  );
}

var st = document.getElementById("stage");

function renderCard() {
  var d = cc();
  var ty = Object.prototype.hasOwnProperty.call(TY, d.type) ? TY[d.type] : TY.character;
  var k = SK[ty.k];
  var rarKey = Object.prototype.hasOwnProperty.call(R, d.rar) ? d.rar : "common";
  var frameKey = Object.prototype.hasOwnProperty.call(FRAME_OPTIONS, d.frame) ? d.frame : "auto";
  var r = R[rarKey];
  var frameSrc = frameKey === "auto" || frameKey === "none" ? "" : FRAME_FILES[frameKey];
  var pos = typeof d.pos === "string" && /^\d{1,3}%\s+\d{1,3}%$/.test(d.pos) && d.pos.split(/\s+/).every(function (part) { return parseInt(part, 10) <= 100; }) ? d.pos : "50% 35%";
  var n = parseFloat(pos.split(" ")[1]) || 35;

  var art = typeof d.img === "string" && d.img.length <= 28 * 1024 * 1024 && /^data:image\/(?:jpeg|png|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(d.img)
    ? d.fit
      ? '<img class="bgi" alt="" src="' + d.img + '"><img class="fgi" alt="" src="' + d.img + '">'
      : '<img class="cvr" alt="" src="' + d.img + '">'
    : bg(d.type);

  var hasSubject = !d.fit && typeof d.img === "string" && typeof d.cutout === "string" &&
    d.cutout.length <= 28 * 1024 * 1024 && /^data:image\/(?:png|webp);base64,[a-z0-9+/=\s]+$/i.test(d.cutout);
  var subject = hasSubject ? '<div class="subl"><img class="subj" alt="" src="' + d.cutout + '"></div>' : "";

  var cr = crew(d.type);
  var loc = d.type === "location";
  var ev = d.type === "event";
  var fx = Object.prototype.hasOwnProperty.call(FX, d.effect) ? d.effect : "auto";


  var mx = cr
    ? Math.max.apply(
        null,
        d.st.map(function (x) {
          return +x[1] || 0;
        })
      )
    : 0;

  var bds = cr
      ? d.st
        .map(function (x, i) {
          var isPower = ty.powerIndex == null ? (+x[1] || 0) === mx : i === ty.powerIndex;
          return (
            '<div class="bd' +
            (isPower ? " pw" : "") +
            '"><small>' +
            esc(x[0]) +
            "</small><b>" +
            esc(x[1]) +
            "</b></div>"
          );
        })
        .join("")
    : "";

  var gl = typeof d.img === "string" && d.img.length <= 28 * 1024 * 1024 && /^data:image\/(?:jpeg|png|webp|gif);base64,[a-z0-9+/=\s]+$/i.test(d.img)
    ? ""
    : '<div class="gl' + (r.pop ? " pop" : "") + '"><svg viewBox="0 0 200 140">' + G[d.type] + "</svg></div>";

  var spt = (d.spk ? "<b>" + esc(d.spk) + ":</b> " : "") + esc(d.spt);
  var sp =
    d.spn || d.spt
      ? '<div class="ar"><span class="an">' +
        esc(d.spn) +
        '</span><span class="ty">Special</span></div><div class="at">' +
        spt +
        "</div>"
      : "";

  var top = loc
    ? '<div class="lrow"><div class="bd lim"><small>HEAT LIMIT</small><b>' +
      esc(d.limit) +
      '</b></div><div class="ltx">' +
      sp +
      "</div></div>"
    : cr
      ? '<div class="bds">' + bds + "</div>" + sp
      : sp;

  var cost = loc ? "" : '<div class="cost"><b>' + esc(d.cost) + "</b></div>";
  var pips = cr ? '<span class="pips">' + stars(+d.heat) + "</span>" : "";
  var flavourClass = d.fl && String(d.fl).length > 90 ? " flavour-long" : "";
  var flavour = d.fl ? '<div class="flavour' + flavourClass + '">' + esc(d.fl) + "</div>" : "";
  var sub = '<span data-card-subtype>' + esc(d.sub) + '</span>' + (d.variant ? '<span aria-hidden="true"> · </span><span data-card-variant>' + esc(d.variant) + '</span>' : '');

  st.innerHTML =
    '<div class="wrap" data-fx="' + esc(fx) + '" style="--r1:' +
    r.r1 +
    ";--r2:" +
    r.r2 +
    ";--rw:" +
    (frameSrc ? "0cqw" : r.rw) +
    ";--hl:" +
    r.hl +
    ";--foil:" +
    r.f +
    '"><div class="card ' +
    rarKey +
    ' k-' +
    esc(fx) +
    (hasSubject ? " has-subj" : "") +
    '"><div class="face" data-skin="' +
    ty.k +
    '" style="' +
    vars(k, ["n", "h"]) +
    "--ty:" +
    (10 + n * 0.35).toFixed(1) +
    ";--pos:" +
    esc(pos) +
    '">' +
    '<div class="artl">' +
    art +
    '</div><div class="foil"></div><i class="fxl a"></i><i class="fxl b"></i><i class="fxl c"></i>' +
    subject +
    gl +

    (k.bk ? '<div class="vf"></div>' : "") +
    '<div class="hd' +
    (loc ? " nc" : "") +
    '">' +
    cost +
    '<div class="ht"><div class="kind">' +
    ty.l +
    '</div><div class="title">' +
    esc(d.name) +
    '</div><div class="sr"><span class="subline">' +
    sub +
    '</span>' +
    pips +
    "</div></div></div>" +
    '<div class="pn' +
    (ev ? " ev" : "") +
    '">' +
    top +
    flavour +
    '<div class="ft"><span class="no">' +
    esc(S.code || "KBL") + " " + esc(d.no) +
    "<i>/" +
    esc(pad(S.total)) +
    '</i></span><span class="rs">' +
    r.s +
    '</span><span class="fm">Fan-made · Unofficial</span></div></div>' +
    "</div>" +
    (frameSrc ? '<img class="kbl-frame-overlay" alt="" width="630" height="880" src="' + frameSrc + '">' : "") +
    "</div></div>";

  var tl = st.querySelector(".title");
  var fs = 8.4;
  var titleMin = 5.5;

  tl.style.fontSize = fs + "cqw";

  while (tl.scrollWidth > tl.clientWidth && fs > titleMin) {
    fs -= 0.4;
    tl.style.fontSize = fs + "cqw";
  }
  if (tl.scrollWidth > tl.clientWidth && typeof window.msg === "function") {
    window.msg("Card name is very long and may not fit on the card.");
  }

  var pn = st.querySelector(".pn");
  var at = pn && pn.querySelector(".at");
  var fl = pn && pn.querySelector(".flavour");
  if (at && pn.parentElement) {
    var abilityPx = parseFloat(getComputedStyle(at).fontSize) || 13;
    var minimumAbilityPx = abilityPx * 0.75;
    while (pn.offsetHeight > pn.parentElement.offsetHeight * 0.55 && abilityPx > minimumAbilityPx) {
      abilityPx -= 0.25;
      at.style.fontSize = abilityPx.toFixed(2) + "px";
    }
    if (fl && pn.offsetHeight > pn.parentElement.offsetHeight * 0.55) {
      var flPx = parseFloat(getComputedStyle(fl).fontSize) || 11;
      var minimumFlPx = flPx * 0.75;
      while (pn.offsetHeight > pn.parentElement.offsetHeight * 0.55 && flPx > minimumFlPx) {
        flPx -= 0.25;
        fl.style.fontSize = flPx.toFixed(2) + "px";
      }
    }
    if (pn.offsetHeight > pn.parentElement.offsetHeight * 0.55 && typeof window.msg === "function") {
      window.msg("Card text is very long and may not fit on the card.");
    }
  }
}

function sel(i) {
  S.sel = i;
  save();
  renderAll();
}

function btn(id, items, selIdx, fn, col) {
  var b = document.getElementById(id);
  b.innerHTML = "";
  items.forEach(function (it, i) {
    var e = document.createElement("button");
    e.textContent = it;
    e.setAttribute("aria-pressed", i === selIdx);
    e.style.setProperty("--b", col(i));
    e.onclick = function () { fn(i); };
    b.appendChild(e);
  });
}

function opts(arr, cur, lab) {
  return arr.map(function (x) {
    return '<option value="' + esc(x) + '"' + (x === cur ? " selected" : "") + ">" + esc(typeof lab === "function" ? lab(x) : x) + "</option>";
  }).join("");
}

function renderSel() {
  var sl = document.getElementById("cardsel");

  sl.innerHTML = S.cards
    .map(function (c, i) {
      return (
        '<option value="' +
        i +
        '"' +
        (i === S.sel ? " selected" : "") +
        ">" +
        esc(cardLabel(c.no, false)) +
        " · " +
        esc(c.name) +
        (c.variant ? " (" + esc(c.variant) + ")" : "") +
        "</option>"
      );
    })
    .join("");

  var ks = Object.keys(R);

  btn(
    "rar",
    ks.map(function (x) {
      return R[x].n;
    }),
    ks.indexOf(cc().rar),
    function (i) {
      cc().rar = ks[i];
      save();
      renderCard();
      renderSel();
    },
    function (i) {
      return R[ks[i]].r1;
    }
  );

  var h =
    '<table class="tb"><tr><th>#</th><th>Name</th><th>Cost</th><th>Stats</th><th>Heat</th><th>Rar</th><th>Artwork</th></tr>';

  S.cards.forEach(function (c, i) {
    var cr = crew(c.type);
    var statCell = cr
      ? c.st
          .map(function (s) {
            return esc(s[1]);
          })
          .join("/")
      : c.type === "location"
        ? "Limit " + esc(c.limit)
        : "-";

    h +=
      '<tr data-i="' +
      i +
      '"' +
      (i === S.sel ? ' class="on"' : "") +
      "><td>" +
      esc(cardLabel(c.no, false)) +
      '</td><td><u style="background:' +
      SK[(Object.prototype.hasOwnProperty.call(TY, c.type) ? TY[c.type] : TY.character).k].ac +
      '"></u>' +
      esc(c.name) +
      "</td><td>" +
      (c.type === "location" ? "-" : esc(c.cost)) +
      "</td><td>" +
      statCell +
      "</td><td>" +
      (cr ? esc(c.heat) : "-") +
      "</td><td>" +
      (Object.prototype.hasOwnProperty.call(R, c.rar) ? R[c.rar] : R.common).s +
      "</td><td>" +
      (c.img ? "Added" : "Missing") +
      "</td></tr>";
  });

  document.getElementById("tbl").innerHTML = h + "</table>";
}

function msg(t) {
  var m = document.getElementById("msg");
  if (m) m.textContent = t || "";
  var isError = /couldn't|too large|choose|unreadable|process/i.test(t || "");
  [].forEach.call(document.querySelectorAll("[data-studio-status]"), function (node) {
    node.textContent = t || "Saved locally";
    node.dataset.state = t ? (isError ? "error" : "saved") : "saved";
  });
  if (t && typeof window.kblToast === "function") {
    window.kblToast(t, isError ? "error" : "info");
  }
}

function renderPng(requestedScale) {
  var cardW = 340;
  var cardH = Math.round((cardW * 88) / 63);
  var scale = Number(requestedScale) > 0
    ? Number(requestedScale)
    : (Number(window.kblExportScale) === 2 ? 2 : 3);
  var liveWrap = st.querySelector(".wrap");

  if (!liveWrap) {
    return Promise.reject(new Error("Card not found"));
  }

  var savedStyle = liveWrap.getAttribute("style") || "";
  var savedClass = liveWrap.className || "";

  function restoreLiveWrap() {
    if (savedStyle) liveWrap.setAttribute("style", savedStyle);
    else liveWrap.removeAttribute("style");
    liveWrap.className = savedClass;
    var abilityNameNow = liveWrap.querySelector(".an");
    if (abilityNameNow) abilityNameNow.style.removeProperty("white-space");
  }

  ["--px", "--py", "--rx", "--ry", "--spark"].forEach(function (p) {
    liveWrap.style.removeProperty(p);
  });
  liveWrap.classList.add("exporting");
  liveWrap.style.filter = "none";
  liveWrap.style.perspective = "none";
  liveWrap.style.cursor = "auto";
  liveWrap.style.width = cardW + "px";
  liveWrap.style.height = cardH + "px";
  var abilityName = liveWrap.querySelector(".an");
  if (abilityName) abilityName.style.whiteSpace = "nowrap";

  var fontsReady = document.fonts && document.fonts.ready
    ? document.fonts.ready
    : Promise.resolve();

  return Promise.resolve(fontsReady)
    .then(function () {
      return domToBlob(liveWrap, {
        type: "image/png",
        scale: scale,
        width: cardW,
        height: cardH,
        backgroundColor: null,
        timeout: 60000,
        font: { preferredFormat: "woff2" }
      });
    })
    .then(function (blob) {
      restoreLiveWrap();
      if (!blob) throw new Error("PNG export failed");
      return blob;
    }, function (err) {
      restoreLiveWrap();
      throw err;
    });
}


function exportPng() {
  var d = cc();
  var savedView = window.kblGetCardView ? window.kblGetCardView() : "front";
  if (savedView !== "front" && window.kblSetCardView) window.kblSetCardView("front");
  msg("Rendering...");

  renderPng()
    .then(function (b) {
      var fn =
        ((S.code || "KBL") + "-" + (d.no || "") + "-" + (d.name || "card"))
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") + ".png";

      if (DL) {
        DL.save({ filename: fn, data: b })
          .then(function () {
            msg("Saved");
          })
          .catch(function (e) {
            msg(e && e.code === "declined" ? "Cancelled" : "Couldn't save here");
          });
      } else {
        var m = document.getElementById("md");
        window.revokeExportPreviewUrl();
        exportPreviewUrl = URL.createObjectURL(b);
        var u = exportPreviewUrl;


        m.innerHTML =
          '<div class="mb"><h3>Your card</h3><img alt="Exported card" src="' +
          u +
          '" style="width:100%;border-radius:8px"><p style="font-size:14px;opacity:.8">Press and hold the image to save it. Tap outside to close.</p></div>';
        m.hidden = false;
        msg("");
      }
    })
    .catch(function () {
      msg("Couldn't render the card");
    })
    .finally(function () {
      if (savedView !== "front" && window.kblSetCardView) window.kblSetCardView(savedView);
    });
}

function inspect() {
  var d = cc();
  var r = R[d.rar];
  var m = document.getElementById("md");
  var cr = crew(d.type);

  var nums =
    d.type === "location"
      ? "Heat limit " + esc(d.limit)
      : "Cost " +
        esc(d.cost) +
        (cr
          ? " · Heat " +
            esc(d.heat) +
            " · " +
            d.st
              .map(function (x) {
                return esc(x[0]) + " " + esc(x[1]);
              })
              .join(" · ")
          : "");

  m.innerHTML =
    '<div class="mb" style="--a:' +
    SK[TY[d.type].k].ac +
    '"><h3>' +
    esc(d.name) +
    "</h3><p><b>" +
    TY[d.type].l +
    " · " +
    esc([d.sub, d.variant].filter(Boolean).join(" · ")) +
    "</b></p><p>" +
    nums +
    "</p>" +
    (d.spn || d.spt
      ? "<p><b>" +
        esc(d.spn) +
        ":</b> " +
        (d.spk ? esc(d.spk) + ". " : "") +
        esc(d.spt) +
        "</p>"
      : "") +
    (d.tags ? "<p>Tags: " + esc(d.tags) + "</p>" : "") +
    (d.fl ? "<p><i>" + esc(d.fl) + "</i></p>" : "") +
    "<p>" +
    esc(cardLabel(d.no, true)) +
    " · " +
    r.n +
    " " +
    r.s +
    " · " +
    (d.img ? "Artwork attached" : "No artwork") +
    '</p><p style="opacity:.7;font-size:14px">Fan-made, unofficial. Tap anywhere to close.</p></div>';

  m.hidden = false;
}

function sheet() {
  var h =
    "<h2>Layout</h2><ol><li>Art runs edge to edge. No box around it.</li><li>Header: cost badge, card type, name, then subtype and variant with Heat pips (0 to 4).</li><li>Stat cards: three hex badges. The highest stat glows gold, except Weapons &amp; Gear where DMG is Power.</li><li>Locations: one big Heat Limit badge and a rule. No cost, no stat badges.</li><li>Events: no badges and no Heat pips, with bigger Special text.</li><li>Special: timing (When played or Ongoing), name, then what it does.</li><li>Footer: KBL card number, rarity symbol and fan-made tag. Flavour text appears below the Special text on the card face.</li></ol><h2>Type skins</h2>";

  Object.keys(TY).forEach(function (x) {
    var t = TY[x];
    var k = SK[t.k];

    h +=
      '<div class="sk"><b>' +
      t.l +
      " · " +
      k.n +
      " · " +
      (t.d.length ? t.d.join(" / ") : x === "location" ? "Heat Limit" : "No stats") +
      '</b><span style="flex:1 1 100%;font-size:13px">' +
      k.h +
      "</span>";

    ["bg", "ac", "ac2", "gl"].forEach(function (c) {
      h += '<i><u style="background:' + k[c] + '"></u>' + k[c] + "</i>";
    });

    h += "</div>";
  });

  h += "<h2>Rarity</h2><ul>";

  Object.keys(R).forEach(function (x) {
    h += "<li><b>" + R[x].n + " " + R[x].s + "</b>: " + R[x].d + "</li>";
  });

  h +=
    '</ul><h2>Art</h2><p style="margin:0">Portrait 5:7, subject in the top 60%, calm lower third. Landscape images are fitted across the card with a blurred fill.</p>';

  document.getElementById("sheet").innerHTML = h;
}

function exportJson() {
  var o = {
    set: { code: S.code || "KBL", name: S.setName || "The Leonida Collection", total: S.total },
    cards: S.cards.map(function (c) {
      var cardData = {
        number: c.no,
        type: c.type,
        name: c.name,
        subtype: c.sub,
        variant: c.variant,
        tags: (c.tags || "")
          .split(",")
          .map(function (t) {
            return t.trim();
          })
          .filter(Boolean),
        rarity: c.rar,
        special: { timing: c.spk, name: c.spn, text: c.spt },
        flavour: c.fl,
      };

      if (c.type === "location") {
        cardData.heatLimit = +c.limit;
      } else {
        cardData.cost = +c.cost;

        if (crew(c.type)) {
          cardData.stats = c.st.map(function (s) {
            return { label: s[0], value: +s[1] };
          });
          cardData.heat = +c.heat;
        }
      }

      return cardData;
    })
  };

  var txt = JSON.stringify(o, null, 2);

  if (DL) {
    DL.save({ filename: "KBL-the-leonida-collection.json", data: txt }).catch(function () {});
  } else {
    var m = document.getElementById("md");
    m.innerHTML =
      '<div class="mb kbl-stop"><h3>Card data</h3><textarea readonly style="width:100%;height:240px;font:12px monospace">' +
      esc(txt) +
      '</textarea><p style="font-size:14px;opacity:.8">Select all and copy. Tap outside to close.</p></div>';
    m.hidden = false;
  }
}

document.getElementById("cardsel").onchange = function () {
  sel(+this.value);
};

document.getElementById("pv").onclick = function () {
  sel((S.sel + S.cards.length - 1) % S.cards.length);
};

document.getElementById("nx").onclick = function () {
  sel((S.sel + 1) % S.cards.length);
};

document.getElementById("nw").onclick = function () {
  S.cards.push(
    C(
      "character",
      "New Card",
      3,
      "",
      "",
      1,
      [["HP", 5], ["STA", 5], ["FOC", 5]],
      "",
      "",
      "",
      "",
      pad(S.cards.length + 1),
      "common"
    )
  );
  S.sel = S.cards.length - 1;
  save();
  renderAll();
};

document.getElementById("tbl").onclick = function (e) {
  var r = e.target.closest("tr[data-i]");
  if (r) sel(+r.dataset.i);
};

document.getElementById("b_json").onclick = exportJson;

function renderAll() {
  renderSel();
  if (typeof window.renderCard === "function" && window.renderCard !== renderCard) window.renderCard();
  else renderCard();
  if (typeof window.buildEditor === "function") window.buildEditor();
}

export const tg = { x: 0.5, y: 0.5 };
export const cu = { x: 0.5, y: 0.5 };
var gy = false;

function cl(v) {
  return Math.max(0, Math.min(1, v));
}

function motionEnabled() {
  if (document.body.classList.contains("scroll-lock") || document.body.classList.contains("kb-open")) return false;
  return !window.kblMotionAllowed || window.kblMotionAllowed();
}

window.addEventListener("deviceorientation", function (e) {
  if (!motionEnabled()) {
    tg.x = tg.y = 0.5;
    return;
  }
  if (e.gamma == null || e.beta == null) return;
  gy = true;
  tg.x = cl(0.5 + e.gamma / 60);
  tg.y = cl(0.5 + (e.beta - 45) / 60);
});



st.addEventListener("click", function (e) {
  if (e.target.closest(".wrap")) inspect();
});

document.getElementById("md").addEventListener("click", function (e) {
  if (e.target === this || e.target.closest(".kbl-stop")) {
    if (e.target.closest(".kbl-stop")) return;
    this.hidden = true;
    window.revokeExportPreviewUrl();
  }
});



if (
  window.DeviceOrientationEvent &&
  typeof DeviceOrientationEvent.requestPermission === "function"
) {
  var mb = document.createElement("button");
  mb.textContent = "Enable tilt";
  mb.style.setProperty("--b", "#ff4fa8");
  mb.onclick = function () {
    DeviceOrientationEvent.requestPermission().then(function (r) {
      if (r === "granted") mb.remove();
    });
  };
  document.getElementById("rar").appendChild(mb);
}

if (window.claude && claude.use) {
  claude
    .use("downloads")
    .then(function (d) {
      DL = d;
    })
    .catch(function () {});
}

// The editor module performs the first render after storage and artwork are ready.
sheet();

window.S = S;
window.FX = FX;
window.TY = TY;
window.R = R;
window.SK = SK;
window.FRAME_OPTIONS = FRAME_OPTIONS;
window.FRAME_FILES = FRAME_FILES;
window.FRAME_NONE = FRAME_NONE;
window.FX_TOP = FX_TOP;
window.G = G;
window.HEX = HEX;
window.ELL = ELL;
window.PIN = PIN;
window.AN = AN;
window.btn = btn;
window.opts = opts;
window.crew = crew;
window.stars = stars;
window.vars = vars;
window.bg = bg;
window.C = C;
window.pad = pad;
window.cardLabel = cardLabel;
window.renderSel = renderSel;
window.sel = sel;
window.msg = msg;
window.inspect = inspect;
window.sheet = sheet;
window.exportJson = exportJson;
window.st = st;
window.cu = cu;
window.cl = cl;
window.motionEnabled = motionEnabled;
window.save = save;
window.renderCard = renderCard;
window.renderAll = renderAll;
window.renderPng = renderPng;
window.exportPng = exportPng;
window.cc = cc;
window.esc = esc;
window.tg = tg;
window.cu = cu;
export { cl, motionEnabled, save, renderCard, renderAll, renderPng, exportPng, cc, esc, cardLabel, pad, crew, sel, renderSel, msg, inspect, sheet, exportJson, C, btn, opts, stars, vars, bg, HEX, ELL, PIN, AN, SK, TY, R, FRAME_OPTIONS, FRAME_FILES, FRAME_NONE, FX_TOP, FX, G, STORAGE_KEY, DEF, DL, st };
