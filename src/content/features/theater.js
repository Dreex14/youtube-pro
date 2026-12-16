/**
 * Recuerda el modo cine: guarda el estado en chrome.storage.local (clave
 * «theater», separada de los ajustes) y lo restaura al abrir un vídeo.
 */
(function () {
  'use strict';
  const YT = globalThis.YTPro;
  let observer = null;
  let observed = null;
  let remembered = false;
  let restoring = false;

  chrome.storage.local.get('theater', (r) => { remembered = !!(r && r.theater); });

  function wideEnough() { return window.innerWidth >= 1000; }

  function save(isTheater) {
    if (!wideEnough() || restoring) return;
    remembered = isTheater;
    chrome.storage.local.set({ theater: isTheater });
  }

  function watchFlexy(flexy) {
    if (observed === flexy) return;
    stop();
    observed = flexy;
    observer = new MutationObserver(() => save(flexy.hasAttribute('theater')));
    observer.observe(flexy, { attributes: true, attributeFilter: ['theater'] });
  }

  function stop() {
    if (observer) observer.disconnect();
    observer = null;
    observed = null;
  }

  let waiter = null;
  function nav(s) {
    if (waiter) { waiter.cancel(); waiter = null; }
    if (!YT.on(s, 'rememberTheater') || YT.page() !== 'watch') { stop(); return; }
    waiter = YT.waitFor(() => document.querySelector('ytd-watch-flexy .ytp-size-button'), 8000);
    waiter.promise.then((btn) => {
      waiter = null;
      const flexy = document.querySelector('ytd-watch-flexy');
      if (!btn || !flexy) return;
      if (remembered !== flexy.hasAttribute('theater') && wideEnough() && btn.offsetParent !== null) {
        restoring = true;
        btn.click();
        setTimeout(() => { restoring = false; }, 800);
      }
      watchFlexy(flexy);
    });
  }

  YT.register({
    name: 'theater',
    apply: (s) => { if (!YT.on(s, 'rememberTheater')) stop(); },
    nav
  });
})();
