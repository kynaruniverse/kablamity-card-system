/* Runs synchronously in <head> before first paint: flag narrow viewports so
   the mobile shell can hide the editor sheet before it flashes on screen. */
if (window.matchMedia && window.matchMedia("(max-width: 720px)").matches) {
  document.documentElement.classList.add("kbl-mobile-preinit");
}
