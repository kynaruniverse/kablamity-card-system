/* B3 bootstrap: leaf modules load statically; storage hydrates first, then
   the remaining modules are imported sequentially in dependency order so app
   state is built from the hydrated IndexedDB state and each layer's window
   wrappers capture the correct predecessor. Composition happens once here;
   every script in the app is now an ES module. */
import { init } from "./storage.js";
import "./image-import.js";
import "./set1-data.js";
import "./vendor/fflate.min.js";

init().then(function () {
  return import("./app.js")
    .then(function (app) {
      return import("./editor.js").then(function (editor) {
        return import("./studio.js").then(function (studio) {
          function composedRenderCard() { studio.renderCardStudio(); }
          function composedBuildEditor() { studio.buildEditorStudio(); }
          function composedSave() { studio.saveStudio(); }
          window.__kblEditorSave = editor.saveEditor;
          window.__kblComposedSave = composedSave;
          window.renderCard = composedRenderCard;
          window.buildEditor = composedBuildEditor;
          window.save = composedSave;
          return import("./mobile-workspace.js")
            .then(function () { return import("./pages.js"); })
            .then(function () { return import("./quicksave.js"); })
            .then(function () { return import("./redesign.js"); })
            .then(function () { app.renderAll(); });
        });
      });
    });
}).catch(function (err) {
  var error = document.createElement("p");
  error.setAttribute("role", "alert");
  error.textContent = "Kablamity Card Studio could not start: " + err.message;
  document.body.appendChild(error);
});
