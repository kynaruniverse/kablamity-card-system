/* ==========================================================================
   Kablamity Card Studio — image-import.js
   Image validation · decode · downscale · re-encode per C6.6 spec
   ========================================================================== */

(function (KBL) {
  'use strict';

  const MAX_SOURCE_BYTES = 20 * 1024 * 1024;   // 20 MB
  const MAX_SOURCE_DIM   = 8192;                // 8192 px on longest side
  const MAX_TARGET_W     = 1890;                // 3× card at ~300 DPI
  const MAX_TARGET_H     = 2640;
  const JPEG_QUALITY     = 0.85;

  const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];

  /* ---------------------- Decode ---------------------- */

  async function decodeImage(file) {
    if (typeof createImageBitmap === 'function') {
      try {
        const bmp = await createImageBitmap(file);
        return {
          img: bmp,
          w: bmp.width,
          h: bmp.height,
          cleanup: function () { if (bmp.close) bmp.close(); }
        };
      } catch (e) {
        // Fall through to Image element path
      }
    }

    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise(function (resolve, reject) {
        const i = new Image();
        i.onload = function () { resolve(i); };
        i.onerror = function () { reject(new Error('Image decode failed')); };
        i.src = url;
      });
      return {
        img: img,
        w: img.naturalWidth || img.width,
        h: img.naturalHeight || img.height,
        cleanup: function () { URL.revokeObjectURL(url); }
      };
    } catch (e) {
      URL.revokeObjectURL(url);
      throw e;
    }
  }

  /* ---------------------- Import ---------------------- */

  async function importImage(file) {
    if (!file) throw new Error('No file provided');

    if (!ACCEPTED.includes(file.type)) {
      throw new Error('Unsupported image type: ' + (file.type || 'unknown'));
    }

    if (file.size > MAX_SOURCE_BYTES) {
      const mb = (file.size / (1024 * 1024)).toFixed(1);
      throw new Error('Image too large (' + mb + ' MB, max 20 MB)');
    }

    const decoded = await decodeImage(file);
    try {
      if (decoded.w > MAX_SOURCE_DIM || decoded.h > MAX_SOURCE_DIM) {
        throw new Error('Image dimensions too large (max ' + MAX_SOURCE_DIM + ' px)');
      }

      // Downscale factor — never upscale
      const ratio = Math.min(
        MAX_TARGET_W / decoded.w,
        MAX_TARGET_H / decoded.h,
        1
      );
      const targetW = Math.max(1, Math.round(decoded.w * ratio));
      const targetH = Math.max(1, Math.round(decoded.h * ratio));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(decoded.img, 0, 0, targetW, targetH);

      // Preserve JPEG; convert PNG + WebP → PNG
      const outputType = file.type === 'image/jpeg' ? 'image/jpeg' : 'image/png';
      const quality = file.type === 'image/jpeg' ? JPEG_QUALITY : undefined;

      const blob = await new Promise(function (resolve, reject) {
        canvas.toBlob(function (b) {
          if (!b) reject(new Error('Image encoding failed'));
          else resolve(b);
        }, outputType, quality);
      });

      return blob;
    } finally {
      decoded.cleanup();
    }
  }

  /* ---------------------- Public API ---------------------- */

  KBL.imageImport = {
    importImage: importImage,
    ACCEPTED: ACCEPTED,
    MAX_SOURCE_BYTES: MAX_SOURCE_BYTES,
    MAX_SOURCE_DIM: MAX_SOURCE_DIM,
    MAX_TARGET_W: MAX_TARGET_W,
    MAX_TARGET_H: MAX_TARGET_H
  };

  console.log('[KBL.imageImport] loaded');

})(window.KBL = window.KBL || {});