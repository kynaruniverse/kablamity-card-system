/* Shared image validation and normalization for card uploads and gallery imports. */
(function () {
  "use strict";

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
            var scale = Math.min(1, 1000 / Math.max(image.naturalWidth, image.naturalHeight));
            var canvas = document.createElement("canvas");
            canvas.width = Math.round(image.naturalWidth * scale);
            canvas.height = Math.round(image.naturalHeight * scale);
            var context = canvas.getContext("2d");
            if (!context) throw error("unreadable", "Canvas is unavailable.");
            context.drawImage(image, 0, 0, canvas.width, canvas.height);
            resolve({
              data: canvas.toDataURL("image/jpeg", 0.82),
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

  window.KBLImageImport = { process: processImage };
})();
