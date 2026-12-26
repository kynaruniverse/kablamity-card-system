/* Shared image validation and normalization for card uploads and gallery imports. */

  var MAX_IMAGE_BYTES = 20 * 1024 * 1024;
  var MAX_IMAGE_PIXELS = 40000000;
  var SUPPORTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

  function error(code, message) {
    var err = new Error(message);
    err.code = code;
    return err;
  }

  function processImage(file) {
    return new Promise(function (resolve, reject) {
      if (!file || SUPPORTED_TYPES.indexOf(file.type) < 0) {
        reject(error("not-image", "Choose a JPEG, PNG, WebP, GIF, or AVIF image."));
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) {
        reject(error("too-large", "Image is too large (maximum 20 MB)."));
        return;
      }

      var reader = new FileReader();
      reader.onerror = function () { reject(error("unreadable", "Could not read that image.")); };
      reader.onload = function () {
        var image = new Image();
        image.onerror = function () { reject(error("unreadable", "That file is not a readable image.")); };
        image.onload = function () {
          if (!image.naturalWidth || !image.naturalHeight) {
            reject(error("unreadable", "That file is not a readable image."));
            return;
          }
          if (image.naturalWidth * image.naturalHeight > MAX_IMAGE_PIXELS) {
            reject(error("too-large", "Image dimensions are too large to import safely."));
            return;
          }
          try {
            var scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight));
            var canvas = document.createElement("canvas");
            canvas.width = Math.round(image.naturalWidth * scale);
            canvas.height = Math.round(image.naturalHeight * scale);
            var context = canvas.getContext("2d");
            if (!context) throw error("unreadable", "Canvas is unavailable.");
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            var preserveTransparency = file.type === "image/png" || file.type === "image/webp";
            var data = canvas.toDataURL(preserveTransparency ? "image/webp" : "image/jpeg", 0.82);
            if (preserveTransparency && data.indexOf("data:image/webp") !== 0)
              data = canvas.toDataURL("image/png");
            resolve({
              data: data,
              fit: image.naturalWidth / image.naturalHeight > 0.9 ? 1 : 0
            });
          } catch (err) {
            reject(err && err.code ? err : error("unreadable", "Could not process that image."));
          }
        };
        image.src = reader.result;
      };
      try { reader.readAsDataURL(file); }
      catch (err) { reject(error("unreadable", "Could not read that image.")); }
    });
  }

  function loadImage(src) {
    return new Promise(function (resolve, reject) {
      var image = new Image();
      image.onload = function () { resolve(image); };
      image.onerror = function () { reject(error("unreadable", "That file is not a readable image.")); };
      image.src = src;
    });
  }

  /* A subject cutout must be a transparent PNG/WebP drawn from the same picture as the artwork.
     It is resampled to the stored artwork's pixel size so both layers line up exactly. */
  function processCutout(file, artData) {
    return new Promise(function (resolve, reject) {
      if (!file || ["image/png", "image/webp"].indexOf(file.type) < 0) {
        reject(error("not-cutout", "Use a transparent PNG or WebP cutout."));
        return;
      }
      if (file.size > MAX_IMAGE_BYTES) { reject(error("too-large", "Cutout is too large (maximum 20 MB).")); return; }
      if (!artData) { reject(error("no-art", "Add the artwork first, then add its cutout.")); return; }
      var reader = new FileReader();
      reader.onerror = function () { reject(error("unreadable", "Could not read that image.")); };
      reader.onload = function () {
        Promise.all([loadImage(artData), loadImage(reader.result)]).then(function (images) {
          var art = images[0], cut = images[1];
          if (!cut.naturalWidth || cut.naturalWidth * cut.naturalHeight > MAX_IMAGE_PIXELS) {
            throw error("too-large", "Cutout dimensions are too large to import safely.");
          }
          var artRatio = art.naturalWidth / art.naturalHeight;
          var cutRatio = cut.naturalWidth / cut.naturalHeight;
          if (Math.abs(artRatio - cutRatio) / artRatio > 0.03) {
            throw error("shape", "The cutout's shape does not match the artwork. Export it from the same picture without cropping.");
          }
          var canvas = document.createElement("canvas");
          canvas.width = art.naturalWidth;
          canvas.height = art.naturalHeight;
          var context = canvas.getContext("2d", { willReadFrequently: true });
          if (!context) throw error("unreadable", "Canvas is unavailable.");
          context.drawImage(cut, 0, 0, canvas.width, canvas.height);
          var pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
          var transparent = 0;
          for (var i = 3; i < pixels.length; i += 16) if (pixels[i] < 250) transparent++;
          if (transparent < 40) throw error("opaque", "That image has no transparent area. Use a cutout with the background removed.");
          var data = canvas.toDataURL("image/webp", 0.9);
          if (data.indexOf("data:image/webp") !== 0) data = canvas.toDataURL("image/png");
          resolve({ data: data });
        }).catch(function (err) { reject(err && err.code ? err : error("unreadable", "Could not process that cutout.")); });
      };
      try { reader.readAsDataURL(file); } catch (err) { reject(error("unreadable", "Could not read that image.")); }
    });
  }


export { processImage, processCutout };
window.KBLImageImport = { process: processImage, processCutout: processCutout };
