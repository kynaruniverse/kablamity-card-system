/* ==========================================================================
   Kablamity Card Studio — exporter.js
   PNG canvas renderer · print sheet · zero-dependency ZIP packer
   ========================================================================== */

(function (KBL) {
  'use strict';

  /* ---------------------- Utilities ---------------------- */

  function downloadBlob(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  async function ensureFonts() {
    try {
      if (document.fonts) {
        await Promise.all([
          document.fonts.load('40px Anton'),
          document.fonts.load('20px "Source Sans 3"')
        ]);
        await document.fonts.ready;
      }
    } catch (e) {}
    await new Promise(function (r) { setTimeout(r, 30); });
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      const img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = function () { reject(new Error('Image load failed')); };
      img.src = src;
    });
  }

  async function loadArtImage(card) {
    if (!card._artId) return null;
    try {
      const blob = await KBL.storage.loadArt(card.id, card._artId);
      if (!blob) return null;
      const url = URL.createObjectURL(blob);
      try {
        return await loadImage(url);
      } finally {
        setTimeout(function () { URL.revokeObjectURL(url); }, 100);
      }
    } catch (e) {
      return null;
    }
  }

  const frameSvgCache = new Map();

  async function loadFrameSvg(rarity) {
    const key = String(rarity || 'common').toLowerCase();
    if (frameSvgCache.has(key)) return frameSvgCache.get(key);
    try {
      const img = await loadImage('assets/frames/frame_' + key + '.svg');
      frameSvgCache.set(key, img);
      return img;
    } catch (e) {
      console.warn('[KBL.exporter] frame svg load failed:', rarity, e);
      frameSvgCache.set(key, null);
      return null;
    }
  }

  function hexToRgba(hex, alpha) {
    const h = hex.replace('#', '');
    const r = parseInt(h.substring(0, 2), 16);
    const g = parseInt(h.substring(2, 4), 16);
    const b = parseInt(h.substring(4, 6), 16);
    return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + alpha + ')';
  }

  /* ---------------------- Palettes ---------------------- */

  const TYPE_COLORS = {
    Character: ['#00F0FF', '#0080FF'],
    Vehicle:   ['#FF6B00', '#FFB800'],
    Weapon:    ['#FF0055', '#FF2A00'],
    Contact:   ['#b6ff3c', '#e4ffa8'],
    Location:  ['#9D00FF', '#D400FF'],
    Event:     ['#00FF66', '#05FFA1']
  };

  const RAR_COLORS = {
    Common:    ['#8a5a2b', '#e0a96d'],
    Uncommon:  ['#7a7a86', '#d8d8e0'],
    Rare:      ['#b8860b', '#ffd23f'],
    Epic:      ['#a01ec0', '#ff5ec8'],
    Legendary: ['#c9c9d4', '#ffffff']
  };

  const RAR_SYMBOL = {
    Common: '●', Uncommon: '●', Rare: '★', Epic: '★★', Legendary: '✦'
  };

  const STAT_LABELS = {
    Character: ['HP', 'STA', 'FOC'],
    Vehicle:   ['SPD', 'ARM', 'TRK'],
    Weapon:    ['DMG', 'ACC', 'AMM'],
    Contact:   ['HIRE', 'TRUST', 'NERVE']
  };

  /* ---------------------- Canvas helpers ---------------------- */

  function roundRect(ctx, x, y, w, h, r) {
    if (r > w / 2) r = w / 2;
    if (r > h / 2) r = h / 2;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function chamferPath(ctx, x, y, w, h, notch) {
    ctx.beginPath();
    ctx.moveTo(x + notch, y);
    ctx.lineTo(x + w - notch, y);
    ctx.lineTo(x + w, y + notch);
    ctx.lineTo(x + w, y + h - notch);
    ctx.lineTo(x + w - notch, y + h);
    ctx.lineTo(x + notch, y + h);
    ctx.lineTo(x, y + h - notch);
    ctx.lineTo(x, y + notch);
    ctx.closePath();
  }

  function fitText(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    let t = text;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxWidth) {
      t = t.slice(0, -1);
    }
    return t + '…';
  }

  function wrapText(ctx, text, maxWidth, maxLines) {
    const words = String(text).split(/\s+/);
    const lines = [];
    let current = '';
    for (const word of words) {
      const test = current ? current + ' ' + word : word;
      if (ctx.measureText(test).width <= maxWidth) {
        current = test;
      } else {
        if (current) lines.push(current);
        if (lines.length >= maxLines) break;
        if (ctx.measureText(word).width > maxWidth) {
          current = fitText(ctx, word, maxWidth);
        } else {
          current = word;
        }
      }
    }
    if (current) lines.push(current);
    if (lines.length > maxLines) lines.length = maxLines;
    return lines;
  }

  /* ---------------------- Render card to canvas ---------------------- */

  async function renderCardToCanvas(card, scale) {
    scale = scale || 2;
    await ensureFonts();

    // Base 1× = 630×880 px. 2× = 1260×1760. 3× = 1890×2640.
    const S = scale;
    const W = 630 * S;
    const H = 880 * S;

    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const isLocation = card.typ === 'Location';
    const isActive = !!STAT_LABELS[card.typ];

    // Clip everything to chamfered card shape
    ctx.save();
    chamferPath(ctx, 0, 0, W, H, W * 0.05);
    ctx.clip();

    // === 1. Background ===
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#1a1a3a');
    bgGrad.addColorStop(1, '#2a2a5a');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // === 2. Art ===
    const art = await loadArtImage(card);
    if (art) {
      // Read focus from active variant (default 50%/30%, no zoom)
      let focus = { x: 0.5, y: 0.3, zoom: 1 };
      if (card.variants && card._artId) {
        const activeV = card.variants.find(function (v) { return v.id === card._artId; });
        if (activeV && activeV.focus) {
          focus = activeV.focus;
        }
      }
    
      const imgW = art.width;
      const imgH = art.height;
      const coverScale = Math.max(W / imgW, H / imgH);
      const zoom = Math.max(1, Math.min(3, focus.zoom || 1));
      const dw = imgW * coverScale * zoom;
      const dh = imgH * coverScale * zoom;
      const dx = focus.x * (W - dw);
      const dy = focus.y * (H - dh);
      ctx.drawImage(art, dx, dy, dw, dh);
    }

    // === 2.5. Type overlay (decorative SVG on top of art) ===
    try {
      const typeOverlaySvg = await loadImage(
        'assets/textures/type_' + card.typ.toLowerCase() + '.svg'
      );
      if (typeOverlaySvg) {
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.globalCompositeOperation = 'screen';
        ctx.drawImage(typeOverlaySvg, 0, 0, W, H);
        ctx.restore();
      }
    } catch (e) {
      // Overlay SVG missing or failed to load — skip silently
    }
    
    // === 2.6. Surface texture ===
    const texture = card.texture || 'none';
    if (texture !== 'none') {
      try {
        const texSvg = await loadImage('assets/textures/' + texture + '.svg');
        if (texSvg) {
          ctx.save();
          ctx.globalAlpha = 0.2;
          ctx.globalCompositeOperation = 'screen';
          ctx.drawImage(texSvg, 0, 0, W, H);
          ctx.restore();
        }
      } catch (e) {
        // Texture SVG missing — skip silently
      }
    }

    // === 3. Type accent glow ===
    const typeColors = TYPE_COLORS[card.typ] || ['#00F0FF', '#0080FF'];
    const glowGrad = ctx.createRadialGradient(W/2, H/2, W*0.1, W/2, H/2, W*1.2);
    glowGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
    glowGrad.addColorStop(1, hexToRgba(typeColors[0], 0.15));
    ctx.fillStyle = glowGrad;
    ctx.fillRect(0, 0, W, H);

    // === 4. Header background ===
    const headerH = 130 * S;
    const headerGrad = ctx.createLinearGradient(0, 0, 0, headerH);
    headerGrad.addColorStop(0, 'rgba(16, 16, 39, 0.94)');
    headerGrad.addColorStop(0.7, 'rgba(16, 16, 39, 0.72)');
    headerGrad.addColorStop(1, 'rgba(16, 16, 39, 0)');
    ctx.fillStyle = headerGrad;
    ctx.fillRect(0, 0, W, headerH);

    // Accent strip under header
    const stripGrad = ctx.createLinearGradient(0, 0, W, 0);
    stripGrad.addColorStop(0, typeColors[0]);
    stripGrad.addColorStop(1, typeColors[1]);
    ctx.fillStyle = stripGrad;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(0, headerH - 2 * S, W, 2 * S);
    ctx.globalAlpha = 1;

    // === 5. Cost badge ===
    if (!isLocation) {
      const badgeW = 60 * S;
      const badgeH = 60 * S;
      const badgeX = 24 * S;
      const badgeY = 24 * S;
      roundRect(ctx, badgeX, badgeY, badgeW, badgeH, 12 * S);
      ctx.fillStyle = '#00F0FF';
      ctx.fill();
      ctx.fillStyle = '#0a0a1e';
      ctx.font = 'bold ' + (34 * S) + 'px Anton, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(card.cst), badgeX + badgeW/2, badgeY + badgeH/2 + 2 * S);
    }

    // === 6. Card name ===
    const nameX = isLocation ? 24 * S : 100 * S;
    const nameY = 44 * S;
    const maxNameW = W - nameX - 100 * S;
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold ' + (34 * S) + 'px Anton, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(fitText(ctx, card.nam, maxNameW), nameX, nameY);

    // === 7. Subtitle ===
    if (card.sub) {
      ctx.fillStyle = '#9a9ab8';
      ctx.font = 'normal ' + (15 * S) + 'px "Source Sans 3", sans-serif';
      ctx.fillText(fitText(ctx, card.sub.toUpperCase(), maxNameW), nameX, nameY + 42 * S);
    }

    // === 8. Heat / Heat Limit ===
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    if (isLocation) {
      ctx.fillStyle = '#FFD23F';
      ctx.font = 'bold ' + (18 * S) + 'px "Source Sans 3", sans-serif';
      ctx.fillText('HEAT LIMIT: ' + card.heatLimit + '★', W - 24 * S, 44 * S);
    } else if (card.heat > 0) {
      ctx.fillStyle = '#FFD23F';
      ctx.font = 'normal ' + (26 * S) + 'px "Source Sans 3", sans-serif';
      ctx.fillText('★'.repeat(card.heat), W - 24 * S, 40 * S);
    }

    // === 9. Stats stack ===
    if (isActive) {
      const labels = STAT_LABELS[card.typ];
      const maxVal = Math.max.apply(null, card.st);
      const statsX = 24 * S;
      let statsY = 165 * S;
      const boxW = 150 * S;
      const boxH = 56 * S;
      const boxGap = 12 * S;

      for (let i = 0; i < 3; i++) {
        const isPrimary = card.st[i] === maxVal && maxVal > 0;

        roundRect(ctx, statsX, statsY, boxW, boxH, 10 * S);
        ctx.fillStyle = 'rgba(16, 16, 39, 0.85)';
        ctx.fill();

        ctx.strokeStyle = isPrimary ? '#FFD23F' : 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = (isPrimary ? 2.5 : 1) * S;
        ctx.stroke();

        if (isPrimary) {
          ctx.save();
          ctx.shadowBlur = 20 * S;
          ctx.shadowColor = 'rgba(255, 210, 63, 0.6)';
          ctx.strokeStyle = '#FFD23F';
          ctx.lineWidth = 1 * S;
          ctx.stroke();
          ctx.restore();
        }

        ctx.fillStyle = '#9a9ab8';
        ctx.font = 'bold ' + (14 * S) + 'px "Source Sans 3", sans-serif';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(labels[i], statsX + 12 * S, statsY + boxH / 2);

        ctx.fillStyle = isPrimary ? '#FFD23F' : '#ffffff';
        ctx.font = 'bold ' + (34 * S) + 'px Anton, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText(String(card.st[i]), statsX + boxW - 12 * S, statsY + boxH / 2 + 2 * S);

        statsY += boxH + boxGap;
      }
    }

    // === 10. Rules panel ===
    const rulesX = 24 * S;
    const rulesY = H - 220 * S;
    const rulesW = W - 48 * S;
    const rulesH = 130 * S;
    roundRect(ctx, rulesX, rulesY, rulesW, rulesH, 14 * S);
    ctx.fillStyle = 'rgba(16, 16, 39, 0.85)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 1 * S;
    ctx.stroke();

    let textY = rulesY + 14 * S;
    if (card.spk && card.spk !== 'NONE') {
      ctx.fillStyle = '#FF007A';
      ctx.font = 'bold ' + (16 * S) + 'px Anton, sans-serif';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillText('[' + card.spk + ']', rulesX + 14 * S, textY);
      textY += 22 * S;
    }

    ctx.fillStyle = '#e8e8f0';
    ctx.font = 'normal ' + (14 * S) + 'px "Source Sans 3", sans-serif';
    const maxTextW = rulesW - 28 * S;
    const lines = wrapText(ctx, card.txt, maxTextW, 4);
    const lineH = 17 * S;
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], rulesX + 14 * S, textY);
      textY += lineH;
    }

    // === 11. Flavor ===
    if (card.flv) {
      ctx.fillStyle = '#9a9ab8';
      ctx.font = 'italic ' + (13 * S) + 'px "Source Sans 3", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(fitText(ctx, '"' + card.flv + '"', W - 80 * S), W / 2, rulesY - 12 * S);
    }

    // === 12. Footer ===
    const footerH = 56 * S;
    const footerY = H - footerH;
    const footerGrad = ctx.createLinearGradient(0, footerY, 0, H);
    footerGrad.addColorStop(0, 'rgba(16, 16, 39, 0)');
    footerGrad.addColorStop(1, 'rgba(16, 16, 39, 0.92)');
    ctx.fillStyle = footerGrad;
    ctx.fillRect(0, footerY, W, footerH);

    ctx.fillStyle = '#9a9ab8';
    ctx.font = 'bold ' + (14 * S) + 'px Anton, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(card.num, 24 * S, H - 20 * S);

    ctx.fillStyle = '#FFD23F';
    ctx.font = 'normal ' + (16 * S) + 'px "Source Sans 3", sans-serif';
    ctx.fillText(RAR_SYMBOL[card.rar] || '', 152 * S, H - 20 * S);

    if (card.tags && card.tags.length > 0) {
      ctx.fillStyle = '#6a6a88';
      ctx.font = 'normal ' + (12 * S) + 'px "Source Sans 3", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(card.tags.join(' · ').toUpperCase(), W - 24 * S, H - 20 * S);
    }

    // === 13. Rarity frame (SVG, with rounded-rect fallback) ===
    // Respect frameStyle override: auto = rarity, borderless = skip, else force that rarity frame
    const frameStyle = card.frameStyle || 'auto';
    let skipFrame = false;
    let frameRarity = card.rar;
    if (frameStyle === 'borderless') {
      skipFrame = true;
    } else if (frameStyle !== 'auto') {
      frameRarity = frameStyle.charAt(0).toUpperCase() + frameStyle.slice(1);
    }

    if (!skipFrame) {
      const frameImg = await loadFrameSvg(frameRarity);
      if (frameImg) {
        ctx.drawImage(frameImg, 0, 0, W, H);
      } else {
        // Fallback — original rounded-rect stroke
        const rarColors = RAR_COLORS[frameRarity] || RAR_COLORS.Common;
        const inset = (W / 100) * 1.2;
        const lineW = (W / 100) * 0.7;
        roundRect(ctx, inset, inset, W - inset * 2, H - inset * 2, (W / 100) * 1.2);
        const frameGrad = ctx.createLinearGradient(0, 0, W, H);
        frameGrad.addColorStop(0, rarColors[0]);
        frameGrad.addColorStop(1, rarColors[1]);
        ctx.strokeStyle = frameGrad;
        ctx.lineWidth = lineW;
        ctx.stroke();
      }
    }

    ctx.restore();
    return canvas;
  }

  /* ---------------------- PNG export ---------------------- */

  async function exportPNG(card, scale) {
    scale = scale || 2;
    KBL.app.toast('Rendering PNG…', 1200);
    try {
      const canvas = await renderCardToCanvas(card, scale);
      const blob = await new Promise(function (resolve) {
        canvas.toBlob(resolve, 'image/png');
      });
      if (!blob) throw new Error('toBlob failed');
      const shortNum = (card.num || '').substring(4, 7);
      const filename = shortNum + '-' + sanitizeFilename(card.nam) + '-' + scale + 'x.png';
      downloadBlob(blob, filename);
      KBL.app.toast('PNG exported: ' + filename, 3000);
      return true;
    } catch (e) {
      console.error('[KBL.exporter] exportPNG failed:', e);
      KBL.app.toast('PNG export failed');
      return false;
    }
  }

  function sanitizeFilename(s) {
    return String(s || '')
      .replace(/[^a-z0-9_-]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .substring(0, 40);
  }

  /* ---------------------- CRC32 ---------------------- */

  let crcTable = null;
  function crc32(bytes) {
    if (!crcTable) {
      crcTable = new Uint32Array(256);
      for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) {
          c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
        }
        crcTable[i] = c;
      }
    }
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) {
      crc = crcTable[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    }
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  /* ---------------------- ZIP builder ---------------------- */

  function ZipBuilder() {
    this.chunks = [];
    this.entries = [];
    this.offset = 0;
  }

  ZipBuilder.prototype.addFile = async function (name, data) {
    let bytes;
    if (data instanceof Blob) {
      bytes = new Uint8Array(await data.arrayBuffer());
    } else if (typeof data === 'string') {
      bytes = new TextEncoder().encode(data);
    } else if (data instanceof Uint8Array) {
      bytes = data;
    } else if (data instanceof ArrayBuffer) {
      bytes = new Uint8Array(data);
    } else {
      throw new Error('Unsupported data type for ZIP entry');
    }

    const nameBytes = new TextEncoder().encode(name);
    const crc = crc32(bytes);
    const size = bytes.length;

    const localHeader = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(localHeader.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(6, 0, true);
    lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true);
    lv.setUint16(12, 0, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, size, true);
    lv.setUint32(22, size, true);
    lv.setUint16(26, nameBytes.length, true);
    lv.setUint16(28, 0, true);
    localHeader.set(nameBytes, 30);

    this.chunks.push(localHeader, bytes);
    this.entries.push({
      name: nameBytes,
      crc: crc,
      size: size,
      offset: this.offset
    });

    this.offset += localHeader.length + bytes.length;
  };

  ZipBuilder.prototype.finalize = function () {
    const cdStart = this.offset;
    let cdSize = 0;

    for (const entry of this.entries) {
      const cdHeader = new Uint8Array(46 + entry.name.length);
      const cv = new DataView(cdHeader.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, 0, true);
      cv.setUint16(14, 0, true);
      cv.setUint32(16, entry.crc, true);
      cv.setUint32(20, entry.size, true);
      cv.setUint32(24, entry.size, true);
      cv.setUint16(28, entry.name.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, entry.offset, true);
      cdHeader.set(entry.name, 46);

      this.chunks.push(cdHeader);
      cdSize += cdHeader.length;
    }

    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, this.entries.length, true);
    ev.setUint16(10, this.entries.length, true);
    ev.setUint32(12, cdSize, true);
    ev.setUint32(16, cdStart, true);
    ev.setUint16(20, 0, true);

    this.chunks.push(eocd);

    let total = 0;
    for (const c of this.chunks) total += c.length;
    const out = new Uint8Array(total);
    let off = 0;
    for (const c of this.chunks) {
      out.set(c, off);
      off += c.length;
    }
    return out;
  };

  /* ---------------------- Set ZIP export ---------------------- */

  async function exportZIP() {
    KBL.app.toast('Building ZIP…', 2000);
    try {
      const cards = KBL.storage.listCards();
      const zip = new ZipBuilder();

      const manifest = {
        schemaVersion: '5.0',
        exportedAt: new Date().toISOString(),
        cardCount: cards.length,
        setName: KBL.state.meta.setName || 'Untitled Set',
        setNumber: KBL.state.meta.setNumber || ''
      };
      await zip.addFile('manifest.json', JSON.stringify(manifest, null, 2));
      await zip.addFile('set.json', JSON.stringify(cards, null, 2));

      for (const card of cards) {
        if (!card._artId) continue;
        try {
          const blob = await KBL.storage.loadArt(card.id, card._artId);
          if (!blob) continue;
          let ext = 'png';
          if (blob.type === 'image/jpeg') ext = 'jpg';
          else if (blob.type === 'image/webp') ext = 'webp';
          const filename = 'art/' + card.id + '/' + card._artId + '.' + ext;
          await zip.addFile(filename, blob);
        } catch (e) {
          console.warn('[KBL.exporter] art skipped for', card.id, e);
        }
      }

      const bytes = zip.finalize();
      const blob = new Blob([bytes], { type: 'application/zip' });
      const filename = 'kablamity-set1-' + new Date().toISOString().slice(0, 10) + '.kblset.zip';
      downloadBlob(blob, filename);
      KBL.app.toast('ZIP exported: ' + filename, 3000);
      return true;
    } catch (e) {
      console.error('[KBL.exporter] exportZIP failed:', e);
      KBL.app.toast('ZIP export failed: ' + e.message, 5000);
      return false;
    }
  }

  /* ---------------------- Print sheet ---------------------- */

  function drawPrintGuides(ctx, cardX, cardY, cardW, cardH, card) {
    // Physical dimensions at 300 DPI:
    // 3mm bleed ≈ 35px at A4 → scale by cardW ratio
    const bleed = Math.round(cardW * 0.05);
    const safeInset = Math.round(cardW * 0.05);
    const markLen = Math.round(cardW * 0.08);
    const markGap = Math.round(cardW * 0.015);
    const markW = Math.max(1, Math.round(cardW * 0.008));
  
    ctx.save();

    // --- Crop marks (corner ticks outside trim) ---
    ctx.strokeStyle = '#000000';
    ctx.lineWidth = markW;
    ctx.setLineDash([]);

    // Top-left
    ctx.beginPath();
    ctx.moveTo(cardX - markGap - markLen, cardY);
    ctx.lineTo(cardX - markGap, cardY);
    ctx.moveTo(cardX, cardY - markGap - markLen);
    ctx.lineTo(cardX, cardY - markGap);
    ctx.stroke();
  
    // Top-right
    ctx.beginPath();
    ctx.moveTo(cardX + cardW + markGap + markLen, cardY);
    ctx.lineTo(cardX + cardW + markGap, cardY);
    ctx.moveTo(cardX + cardW, cardY - markGap - markLen);
    ctx.lineTo(cardX + cardW, cardY - markGap);
    ctx.stroke();

    // Bottom-left
    ctx.beginPath();
    ctx.moveTo(cardX - markGap - markLen, cardY + cardH);
    ctx.lineTo(cardX - markGap, cardY + cardH);
    ctx.moveTo(cardX, cardY + cardH + markGap + markLen);
    ctx.lineTo(cardX, cardY + cardH + markGap);
    ctx.stroke();

    // Bottom-right
    ctx.beginPath();
    ctx.moveTo(cardX + cardW + markGap + markLen, cardY + cardH);
    ctx.lineTo(cardX + cardW + markGap, cardY + cardH);
    ctx.moveTo(cardX + cardW, cardY + cardH + markGap + markLen);
    ctx.lineTo(cardX + cardW, cardY + cardH + markGap);
    ctx.stroke();

    // --- Bleed outline (dashed, outside trim) ---
    ctx.strokeStyle = 'rgba(255, 0, 122, 0.55)';
    ctx.lineWidth = Math.max(1, Math.round(cardW * 0.005));
    ctx.setLineDash([markLen * 0.4, markLen * 0.3]);
    ctx.strokeRect(cardX - bleed, cardY - bleed, cardW + bleed * 2, cardH + bleed * 2);

    // --- Safe zone (dashed, inside trim) ---
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.7)';
    ctx.lineWidth = Math.max(1, Math.round(cardW * 0.005));
    ctx.setLineDash([markLen * 0.4, markLen * 0.3]);
    ctx.strokeRect(
      cardX + safeInset, cardY + safeInset,
      cardW - safeInset * 2, cardH - safeInset * 2
    );

    // --- Card label below ---
    ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.font = 'bold ' + Math.round(cardW * 0.045) + 'px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    const labelText = card.num + ' · ' + card.nam;
    ctx.fillText(fitText(ctx, labelText, cardW), cardX, cardY + cardH + bleed + 4);
  
    ctx.restore();
  }

  async function printSheet(opts) {
    opts = opts || {};
    const paper = opts.paper || 'a4';
    const cols = opts.cols || 3;
    const rows = opts.rows || 3;
    const guides = opts.guides !== false;
    const marginMm = opts.margin != null ? opts.margin : 3;

    KBL.app.toast('Building print sheet…', 2000);

    try {
      const cards = KBL.storage.listCards();
      const cardsPerPage = cols * rows;
      const pageCount = Math.ceil(cards.length / cardsPerPage);

      const existing = document.getElementById('kbl-print-sheet');
      if (existing) existing.remove();

      const container = document.createElement('div');
      container.id = 'kbl-print-sheet';
      document.body.appendChild(container);

      for (let p = 0; p < pageCount; p++) {
        const pageCards = cards.slice(p * cardsPerPage, (p + 1) * cardsPerPage);

        const canvas = document.createElement('canvas');
        const paperDims = paper === 'letter'
          ? { w: 2550, h: 3300 }
          : { w: 2480, h: 3508 };
        canvas.width = paperDims.w;
        canvas.height = paperDims.h;
        const ctx = canvas.getContext('2d');

        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const margin = Math.round((marginMm * 300) / 25.4);
        const usableW = canvas.width - margin * 2;
        const usableH = canvas.height - margin * 2;

        const cellW = usableW / cols;
        const cellH = usableH / rows;

        const cardAspect = 63 / 88;
        let cardW = cellW * 0.92;
        let cardH = cardW / cardAspect;
        if (cardH > cellH * 0.92) {
          cardH = cellH * 0.92;
          cardW = cardH * cardAspect;
        }

        for (let i = 0; i < pageCards.length; i++) {
          const card = pageCards[i];
          const col = i % cols;
          const row = Math.floor(i / cols);
          const cellX = margin + col * cellW;
          const cellY = margin + row * cellH;
          const cardX = cellX + (cellW - cardW) / 2;
          const cardY = cellY + (cellH - cardH) / 2;

          const cardCanvas = await renderCardToCanvas(card, 3);
          ctx.drawImage(cardCanvas, cardX, cardY, cardW, cardH);

          if (guides) {
            drawPrintGuides(ctx, cardX, cardY, cardW, cardH, card);
          }
        }

        ctx.fillStyle = '#888888';
        ctx.font = 'normal 20px sans-serif';
        ctx.textAlign = 'center';
        const setLabel = (KBL.state.meta && KBL.state.meta.setName) || 'Untitled Set';
        ctx.fillText(
          'Kablamity · ' + setLabel + ' · Page ' + (p + 1) + ' of ' + pageCount,
          canvas.width / 2,
          canvas.height - 12
        );

        const img = document.createElement('img');
        img.src = canvas.toDataURL('image/png');
        img.style.display = 'block';
        img.style.width = '100%';
        img.style.height = 'auto';
        container.appendChild(img);
      }

      setTimeout(function () { window.print(); }, 300);
      KBL.app.toast('Print dialog opening…', 2000);
      return true;
    } catch (e) {
      console.error('[KBL.exporter] printSheet failed:', e);
      KBL.app.toast('Print sheet failed: ' + e.message, 5000);
      return false;
    }
  }

  /* ---------------------- ZIP parser ---------------------- */

  async function decompressDeflate(bytes) {
    if (typeof DecompressionStream === 'undefined') {
      throw new Error('Browser does not support ZIP compression');
    }
    const ds = new DecompressionStream('deflate-raw');
    const writer = ds.writable.getWriter();
    const reader = ds.readable.getReader();
  
    writer.write(bytes);
    writer.close();
  
    const chunks = [];
    while (true) {
      const r = await reader.read();
      if (r.done) break;
      chunks.push(r.value);
    }
  
    let total = 0;
    for (const c of chunks) total += c.length;
    const out = new Uint8Array(total);
    let off = 0;
    for (const c of chunks) { out.set(c, off); off += c.length; }
    return out;
  }

  async function parseZip(bytes) {
    // Locate EOCD (End Of Central Directory) by scanning backwards
    let eocdOffset = -1;
    const minOffset = Math.max(0, bytes.length - 65557);
    for (let i = bytes.length - 22; i >= minOffset; i--) {
      if (bytes[i] === 0x50 && bytes[i + 1] === 0x4B &&
          bytes[i + 2] === 0x05 && bytes[i + 3] === 0x06) {
        eocdOffset = i;
        break;
      }
    }
    if (eocdOffset === -1) throw new Error('Invalid ZIP: no EOCD signature');
  
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const cdOffset = dv.getUint32(eocdOffset + 16, true);
    const entryCount = dv.getUint16(eocdOffset + 10, true);
  
    const files = new Map();
    let pos = cdOffset;
  
    for (let i = 0; i < entryCount; i++) {
      if (dv.getUint32(pos, true) !== 0x02014b50) {
        throw new Error('Invalid ZIP: bad central directory entry at ' + pos);
      }
  
      const method = dv.getUint16(pos + 10, true);
      const compSize = dv.getUint32(pos + 20, true);
      const nameLen = dv.getUint16(pos + 28, true);
      const extraLen = dv.getUint16(pos + 30, true);
      const commentLen = dv.getUint16(pos + 32, true);
      const localOffset = dv.getUint32(pos + 42, true);
  
      const nameBytes = bytes.subarray(pos + 46, pos + 46 + nameLen);
      const filename = new TextDecoder().decode(nameBytes);
  
      // Jump to local header
      if (dv.getUint32(localOffset, true) !== 0x04034b50) {
        throw new Error('Invalid ZIP: bad local header for ' + filename);
      }
      const lhNameLen = dv.getUint16(localOffset + 26, true);
      const lhExtraLen = dv.getUint16(localOffset + 28, true);
      const dataStart = localOffset + 30 + lhNameLen + lhExtraLen;
      const dataEnd = dataStart + compSize;
      const compressed = bytes.subarray(dataStart, dataEnd);
  
      let content;
      if (method === 0) {
        content = new Uint8Array(compressed); // copy
      } else if (method === 8) {
        content = await decompressDeflate(compressed);
      } else {
        throw new Error('Unsupported ZIP compression method: ' + method);
      }
  
      files.set(filename, content);
      pos += 46 + nameLen + extraLen + commentLen;
    }
  
    return files;
  }

  /* ---------------------- Import ZIP ---------------------- */

  async function importZIP(file) {
    KBL.app.toast('Reading ZIP…', 2000);
  
    try {
      const arrayBuf = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuf);
      const files = await parseZip(bytes);
  
      // --- set.json ---
      const setBytes = files.get('set.json');
      if (!setBytes) throw new Error('Missing set.json in ZIP');
      const setJson = JSON.parse(new TextDecoder().decode(setBytes));
      if (!Array.isArray(setJson)) throw new Error('set.json is not a card array');
  
      // --- Validate cards ---
      const validated = [];
      const errors = [];
      for (const rawCard of setJson) {
        const card = KBL.storage._repairCard(rawCard);
        const errs = KBL.storage._validateCard(card);
        if (errs.length > 0) {
          errors.push((card && card.id || '?') + ': ' + errs.join(', '));
        } else {
          validated.push(card);
        }
      }
  
      if (validated.length === 0) {
        throw new Error('No valid cards found (' + errors.length + ' invalid)');
      }
  
      // --- Confirm replace ---
      const currentCount = KBL.state.cards.size;
      const promptMsg =
        'Replace all ' + currentCount + ' existing cards with ' +
        validated.length + ' imported card' + (validated.length === 1 ? '' : 's') + '?\n\n' +
        'Any local edits will be lost. Export first if unsure.';
      if (!window.confirm(promptMsg)) {
        KBL.app.toast('Import cancelled');
        return false;
      }
  
      // --- Read manifest (optional) ---
      const manBytes = files.get('manifest.json');
      let importedMeta = null;
      if (manBytes) {
        try {
          importedMeta = JSON.parse(new TextDecoder().decode(manBytes));
        } catch (e) {
          console.warn('[KBL.exporter] manifest parse failed:', e);
        }
      }
  
      // --- Replace state ---
      KBL.state.cards.clear();
      KBL.state.order = [];
      for (const card of validated) {
        KBL.state.cards.set(card.id, card);
        KBL.state.order.push(card.id);
      }
      // Renumber — positions and total from the ZIP are normalized
      KBL.storage.renumberAll();
      if (importedMeta) {
        if (importedMeta.setName) KBL.state.meta.setName = importedMeta.setName;
        if (importedMeta.setNumber) KBL.state.meta.setNumber = importedMeta.setNumber;
      }
  
      // --- Import art ---
      const validIds = new Set(validated.map(function (c) { return c.id; }));
      let artCount = 0;
      let artErrors = 0;
  
      for (const [filename, data] of files) {
        if (!filename.startsWith('art/')) continue;
        const match = filename.match(/^art\/([^\/]+)\/([^\/.]+)\.(png|jpg|jpeg|webp)$/);
        if (!match) continue;
  
        const cardId = match[1];
        const variantId = match[2];
        const ext = match[3].toLowerCase();
  
        if (!validIds.has(cardId)) continue; // orphaned art — skip
  
        const mime = ext === 'png' ? 'image/png'
                   : ext === 'webp' ? 'image/webp'
                   : 'image/jpeg';
        const blob = new Blob([data], { type: mime });
  
        try {
          await KBL.storage.saveArt(cardId, variantId, blob);
          artCount++;
        } catch (e) {
          console.warn('[KBL.exporter] art save failed:', cardId, variantId, e);
          artErrors++;
        }
      }
  
      // --- Persist ---
      try {
        localStorage.setItem('kbl_v5', JSON.stringify({
          schemaVersion: '5.0',
          cards: Array.from(KBL.state.cards.values()),
          order: KBL.state.order,
          meta: KBL.state.meta
        }));
      } catch (e) {
        throw new Error('Could not save to localStorage: ' + e.message);
      }
  
      // --- Reset current card + history ---
      KBL.state.currentCardId = KBL.state.order[0] || null;
      KBL.storage.clearHistory();
  
      // --- Refresh UI ---
      KBL.app.refresh();
  
      // --- Report ---
      let summary = 'Imported ' + validated.length + ' card' + (validated.length === 1 ? '' : 's');
      if (artCount > 0) summary += ' + ' + artCount + ' art file' + (artCount === 1 ? '' : 's');
      if (errors.length > 0) summary += ' (' + errors.length + ' skipped)';
      KBL.app.toast(summary, 5000);
  
      if (errors.length > 0) {
        console.warn('[KBL.exporter] skipped cards:', errors);
      }
      if (artErrors > 0) {
        console.warn('[KBL.exporter] failed art saves:', artErrors);
      }
  
      return true;
  
    } catch (e) {
      console.error('[KBL.exporter] importZIP failed:', e);
      KBL.app.toast('Import failed: ' + e.message, 6000);
      return false;
    }
  }
  
  /* ---------------------- Public API ---------------------- */

  KBL.exporter = {
    renderCardToCanvas: renderCardToCanvas,
    exportPNG: exportPNG,
    exportZIP: exportZIP,
    printSheet: printSheet,
    importZIP: importZIP,
    _crc32: crc32,
    _ZipBuilder: ZipBuilder,
    _parseZip: parseZip
  };

  console.log('[KBL.exporter] loaded');

})(window.KBL = window.KBL || {});