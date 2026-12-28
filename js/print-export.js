/* Print PDF: A4 portrait, 8 cards turned sideways, 3 mm bleed,
   crop marks in the page margins only. */
import { S, R, renderAll, renderPng } from "./app.js";
import { PDFDocument, degrees, rgb } from "./vendor/pdf-lib.min.js";

var DPI = 400;
var BLEED = 3;
var INSET = 2; /* frame sits this far inside the cut line */
var W = 63, H = 88;
var PAGE_W = 210, PAGE_H = 297;
var COLS = 2, ROWS = 4;
var CELL_W = H + BLEED * 2; /* sideways */
var CELL_H = W + BLEED * 2;
var LEFT = (PAGE_W - COLS * CELL_W) / 2;
var BOTTOM = (PAGE_H - ROWS * CELL_H) / 2;

function pt(mm) { return mm * 72 / 25.4; }
function px(mm) { return Math.round(mm * DPI / 25.4); }

function loadImage(src) {
  return new Promise(function (resolve, reject) {
    var img = new Image();
    img.onload = function () { resolve(img); };
    img.onerror = function () { reject(new Error("Could not load a card image.")); };
    img.src = src;
  });
}

/* One card as an opaque (W + bleed) x (H + bleed) image.
   side is "front" or "back"; the caller must switch the view before calling. */
async function composeCard(card, side) {
  side = side || "front";
  var canvas = document.createElement("canvas");
  canvas.width = px(W + BLEED * 2);
  canvas.height = px(H + BLEED * 2);
  var ctx = canvas.getContext("2d");
  var edge = px(BLEED + INSET);

  if (side === "back") {
    var url = URL.createObjectURL(await renderPng(3));
    try {
      var backFace = await loadImage(url);
      /* Sample the top-left 8x8 to extend the bleed with the back's edge colour. */
      var sample = document.createElement("canvas");
      sample.width = 8;
      sample.height = 8;
      var sctx = sample.getContext("2d");
      sctx.drawImage(backFace, 0, 0, 8, 8);
      var px8 = sctx.getImageData(0, 0, 8, 8).data;
      var sr = 0, sg = 0, sb = 0;
      for (var j = 0; j < px8.length; j += 4) {
        sr += px8[j]; sg += px8[j + 1]; sb += px8[j + 2];
      }
      var count = px8.length / 4;
      ctx.fillStyle = "rgb(" + Math.round(sr / count) + "," + Math.round(sg / count) + "," + Math.round(sb / count) + ")";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(backFace, edge, edge, canvas.width - edge * 2, canvas.height - edge * 2);
    } finally {
      URL.revokeObjectURL(url);
    }
  } else {
    var rarity = R[card.rar] || R.common;
    var fill = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    fill.addColorStop(0, rarity.r1);
    fill.addColorStop(0.5, rarity.r2);
    fill.addColorStop(1, rarity.r1);
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (card.img) {
      var art = await loadImage(card.img);
      var cover = Math.max(canvas.width / art.naturalWidth, canvas.height / art.naturalHeight);
      var aw = art.naturalWidth * cover, ah = art.naturalHeight * cover;
      ctx.drawImage(art, (canvas.width - aw) / 2, (canvas.height - ah) / 2, aw, ah);
    }

    var url = URL.createObjectURL(await renderPng(3));
    try {
      var face = await loadImage(url);
      ctx.drawImage(face, edge, edge, canvas.width - edge * 2, canvas.height - edge * 2);
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  var blob = await new Promise(function (resolve) { canvas.toBlob(resolve, "image/png"); });
  if (!blob) throw new Error("Could not create the print image.");
  return new Uint8Array(await blob.arrayBuffer());
}

function cropMarks(page) {
  function line(x1, y1, x2, y2) {
    page.drawLine({
      start: { x: pt(x1), y: pt(y1) }, end: { x: pt(x2), y: pt(y2) },
      color: rgb(0, 0, 0), thickness: 0.25
    });
  }
  var far = 5.5, near = 1; /* mm from page edge, mm gap from bleed */
  for (var c = 0; c < COLS; c++) {
    [BLEED, CELL_W - BLEED].forEach(function (offset) {
      var x = LEFT + c * CELL_W + offset;
      line(x, far, x, BOTTOM - near);
      line(x, PAGE_H - far, x, PAGE_H - BOTTOM + near);
    });
  }
  for (var r = 0; r < ROWS; r++) {
    [BLEED, CELL_H - BLEED].forEach(function (offset) {
      var y = BOTTOM + r * CELL_H + offset;
      line(far, y, LEFT - near, y);
      line(PAGE_W - far, y, PAGE_W - LEFT + near, y);
    });
  }
}

export async function downloadPrintPdf() {
  var progress = document.querySelector("#studio-print-progress");
  var button = document.querySelector('[data-print-action="pdf"]');
  var paper = document.querySelector("#studio-paper");
  if (paper && paper.value !== "A4") {
    progress.textContent = "This print layout is A4 only. Choose A4.";
    return;
  }
  var selected = S.sel;
  var originalView = window.kblGetCardView ? window.kblGetCardView() : "front";
  button.disabled = true;
  try {
    var doc = await PDFDocument.create();
    var pageCount = Math.ceil(S.cards.length / (COLS * ROWS));

    function markPage(page) {
      page.setBleedBox(pt(LEFT), pt(BOTTOM), pt(COLS * CELL_W), pt(ROWS * CELL_H));
      page.setTrimBox(pt(LEFT + BLEED), pt(BOTTOM + BLEED), pt(COLS * CELL_W - BLEED * 2), pt(ROWS * CELL_H - BLEED * 2));
    }

    for (var p = 0; p < pageCount; p++) {
      /* Front page: same order as the set. */
      if (window.kblSetCardView && window.kblGetCardView && window.kblGetCardView() !== "front") {
        window.kblSetCardView("front");
      }
      var frontPage = doc.addPage([pt(PAGE_W), pt(PAGE_H)]);
      markPage(frontPage);
      cropMarks(frontPage);
      for (var slot = 0; slot < COLS * ROWS; slot++) {
        var i = p * COLS * ROWS + slot;
        if (i >= S.cards.length) break;
        if (!button.isConnected) return;
        progress.textContent = "Rendering print PDF: fronts " + (i + 1) + " of " + S.cards.length;
        S.sel = i;
        renderAll();
        var image = await doc.embedPng(await composeCard(S.cards[i], "front"));
        var col = slot % COLS;
        var row = Math.floor(slot / COLS);
        frontPage.drawImage(image, {
          x: pt(LEFT + (col + 1) * CELL_W),
          y: pt(BOTTOM + (ROWS - 1 - row) * CELL_H),
          width: pt(CELL_H),
          height: pt(CELL_W),
          rotate: degrees(90)
        });
      }

      /* Back page: columns mirrored for long-edge duplex (portrait flip). */
      if (window.kblSetCardView && window.kblGetCardView && window.kblGetCardView() !== "back") {
        window.kblSetCardView("back");
      }
      var backPage = doc.addPage([pt(PAGE_W), pt(PAGE_H)]);
      markPage(backPage);
      for (var slot2 = 0; slot2 < COLS * ROWS; slot2++) {
        var j = p * COLS * ROWS + slot2;
        if (j >= S.cards.length) break;
        if (!button.isConnected) return;
        progress.textContent = "Rendering print PDF: backs " + (j + 1) + " of " + S.cards.length;
        S.sel = j;
        renderAll();
        var backImage = await doc.embedPng(await composeCard(S.cards[j], "back"));
        var col2 = slot2 % COLS;
        var row2 = Math.floor(slot2 / COLS);
        var mirrorCol = COLS - 1 - col2;
        backPage.drawImage(backImage, {
          x: pt(LEFT + (mirrorCol + 1) * CELL_W),
          y: pt(BOTTOM + (ROWS - 1 - row2) * CELL_H),
          width: pt(CELL_H),
          height: pt(CELL_W),
          rotate: degrees(90)
        });
      }
    }

    var url = URL.createObjectURL(new Blob([await doc.save()], { type: "application/pdf" }));
    var link = document.createElement("a");
    link.href = url;
    var now = new Date();
    var stamp = now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
    link.download = "kablamity-print-a4-2col-" + stamp + ".pdf";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 30000);
    progress.textContent = "Print PDF downloaded (" + S.cards.length + " cards, front and back). Print at 100% / actual size, flip on long edge.";
  } catch (err) {
    progress.textContent = "Print PDF failed: " + (err && err.message ? err.message : err);
  } finally {
    button.disabled = false;
    S.sel = Math.max(0, Math.min(selected, S.cards.length - 1));
    if (window.kblSetCardView) window.kblSetCardView(originalView);
    renderAll();
  }
}