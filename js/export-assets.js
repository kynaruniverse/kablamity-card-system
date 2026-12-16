/* Export asset inlining for the legacy card renderer.
   Keeps stylesheet/font/image preparation separate from editor controls. */
(function (root) {
  "use strict";

  var cache = {};
  var cssCache = {};
  var URL_RE = /url\(\s*(['"]?)([^)'\"]+)\1\s*\)/g;

  function loadCss(file) {
    if (!cssCache[file]) {
      cssCache[file] = fetch(file).then(function (response) {
        if (!response.ok) throw new Error("Could not load export stylesheet: " + file);
        return response.text();
      }).catch(function (err) {
        delete cssCache[file];
        throw err;
      });
    }
    return cssCache[file];
  }

  function toData(url) {
    if (!cache[url]) {
      cache[url] = fetch(url).then(function (response) {
        if (!response.ok) throw new Error("Could not load export asset: " + url);
        return response.blob();
      }).then(function (blob) {
        return new Promise(function (resolve, reject) {
          var reader = new FileReader();
          reader.onload = function () { resolve(reader.result); };
          reader.onerror = function () { reject(new Error("Could not inline export asset.")); };
          reader.readAsDataURL(blob);
        });
      }).catch(function (err) {
        delete cache[url];
        throw err;
      });
    }
    return cache[url];
  }

  function inline(wrap) {
    if (!wrap || !wrap.querySelectorAll) return Promise.reject(new Error("Export card is missing."));
    wrap.classList.add("exporting");

    var stylesheetFiles = ["css/styles.css", "css/effects.css", "css/editor.css", "css/studio.css"];
    var stylesheets = stylesheetFiles.map(function (file) {
      return loadCss(file).then(function (css) {
        var base = new URL(file, location.href);
        var jobs = [];
        css.replace(URL_RE, function (match, quote, url) {
          if (!/^(data:|#)/.test(url)) jobs.push(toData(new URL(url, base).href));
          return match;
        });
        return Promise.all(jobs).then(function (dataUrls) {
          var index = 0;
          return css.replace(URL_RE, function (match, quote, url) {
            return /^(data:|#)/.test(url) ? match : 'url("' + dataUrls[index++] + '")';
          });
        });
      });
    });

    var pictures = Array.prototype.slice.call(wrap.querySelectorAll("img"))
      .filter(function (image) { return !/^data:/.test(image.getAttribute("src") || ""); })
      .map(function (image) {
        return toData(new URL(image.getAttribute("src"), location.href).href).then(function (dataUrl) {
          image.setAttribute("src", dataUrl);
        });
      });

    return Promise.all(stylesheets.concat(pictures)).then(function (parts) {
      return new Response(parts.slice(0, stylesheets.length).join("\n"));
    });
  }

  var api = { inline: inline };
  root.KBLExportAssets = api;
  // Compatibility with app.js renderPng() and the existing Studio ZIP exporter.
  root.exportAssets = inline;
})(window);
