/* Register the offline service worker (secure contexts only). */
if ("serviceWorker" in navigator && window.isSecureContext) {
  navigator.serviceWorker.register("sw.js").catch(function (error) {
    window.__kblServiceWorkerRegistrationError = error && error.name
      ? error.name + ": " + error.message
      : String(error);
  });
}
