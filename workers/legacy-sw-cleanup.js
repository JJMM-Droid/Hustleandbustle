/* Web only: update an existing root worker, but never register on a fresh visit. */
(async () => {
  if (!window.isSecureContext || !('serviceWorker' in navigator)) return;
  const scope = new URL('../', document.currentScript.src).href;
  const workerURL = new URL('sw.js', scope).href;
  try {
    const registration = await navigator.serviceWorker.getRegistration(scope);
    if (!registration || registration.scope !== scope) return;
    const workers = [registration.active, registration.waiting, registration.installing].filter(Boolean);
    if (!workers.some(worker => worker.scriptURL === workerURL)) return;
    await navigator.serviceWorker.register(workerURL, {scope, updateViaCache:'none'});
  } catch (error) { console.warn('Legacy worker cleanup deferred:', error); }
})();
