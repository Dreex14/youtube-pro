/**
 * Enlaces limpios:
 *  - Quita parámetros de seguimiento de la URL actual (si, pp, feature, utm_*, fbclid, gclid).
 *    Nunca toca v, list, t, index, sp, search_query ni nada que cambie el destino.
 *  - Añade un botón «Enlace limpio» junto a los botones del vídeo.
 *  (La limpieza del botón nativo «Compartir» se hace en src/main/player.js.)
 */
(function () {
  'use strict';
  const YT = globalThis.YTPro;
  const TRACKING = /^(si|pp|feature|fbclid|gclid|igshid|mc_cid|mc_eid|utm_[a-z]+)$/i;
  const BTN_CLASS = 'ytpro-copy-link';
  const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.9 12a3.1 3.1 0 0 1 3.1-3.1h4V7H7a5 5 0 0 0 0 10h4v-1.9H7A3.1 3.1 0 0 1 3.9 12zM8 13h8v-2H8v2zm9-6h-4v1.9h4a3.1 3.1 0 0 1 0 6.2h-4V17h4a5 5 0 0 0 0-10z"/></svg>';

  function stripCurrentUrl() {
    const url = new URL(location.href);
    let changed = false;
    for (const k of [...url.searchParams.keys()]) {
      if (TRACKING.test(k)) { url.searchParams.delete(k); changed = true; }
    }
    if (changed) history.replaceState(history.state, '', url.pathname + url.search + url.hash);
  }

  function removeButton() {
    document.querySelectorAll('.' + BTN_CLASS).forEach((b) => b.remove());
  }

  let waiter = null;
  function ensureButton(s) {
    if (waiter) { waiter.cancel(); waiter = null; }
    if (!YT.on(s, 'copyCleanLink') || YT.page() !== 'watch') { removeButton(); return; }
    waiter = YT.waitFor(() => document.querySelector('ytd-watch-metadata #top-level-buttons-computed'), 8000);
    waiter.promise.then((host) => {
      waiter = null;
      if (!host || host.querySelector('.' + BTN_CLASS)) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = BTN_CLASS;
      b.title = 'Copiar el enlace del vídeo sin parámetros de seguimiento';
      b.innerHTML = ICON + '<span>Enlace limpio</span>';
      b.addEventListener('click', async () => {
        const id = YT.videoId();
        if (!id) return;
        const label = b.querySelector('span');
        try {
          await navigator.clipboard.writeText('https://www.youtube.com/watch?v=' + id);
          label.textContent = '¡Copiado!';
        } catch (_) {
          label.textContent = 'No se pudo copiar';
        }
        setTimeout(() => { label.textContent = 'Enlace limpio'; }, 1600);
      });
      host.appendChild(b);
    });
  }

  YT.register({
    name: 'links',
    apply: (s) => { ensureButton(s); },
    nav: (s) => {
      if (YT.on(s, 'cleanLinks')) stripCurrentUrl();
      ensureButton(s);
    }
  });
})();
