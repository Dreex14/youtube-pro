/**
 * Abre la pestaña «Vídeos» al entrar en un canal.
 *
 * - Solo actúa sobre la raíz del canal (/@usuario, /channel/UC…, /c/x, /user/x);
 *   cualquier enlace directo a otra pestaña (/videos, /shorts, /streams,
 *   /playlists, /featured…) se respeta.
 * - No recarga la página: pulsa la propia pestaña «Vídeos» de YouTube, de modo
 *   que la navegación sigue siendo interna (SPA).
 * - Antibucle: se recuerda el canal ya gestionado; las pulsaciones del usuario
 *   en las pestañas y los botones atrás/adelante del navegador se respetan.
 */
(function () {
  'use strict';
  const YT = globalThis.YTPro;
  const ROOT = /^\/(@[^/]+|channel\/[^/]+|c\/[^/]+|user\/[^/]+)\/?$/;
  const VIDEOS_LABEL = /^(v[ií]deos|videos)$/i;

  let handledPath = null;
  let skipUntil = 0;
  let waiter = null;
  let listening = false;

  function onTabClick(e) {
    const t = e.target && e.target.closest && e.target.closest('yt-tab-shape, tp-yt-paper-tab');
    if (t) { skipUntil = Date.now() + 2500; handledPath = location.pathname; }
  }
  function onPop() { skipUntil = Date.now() + 2500; }

  function listen(on) {
    if (on === listening) return;
    listening = on;
    const fn = on ? 'addEventListener' : 'removeEventListener';
    document[fn]('click', onTabClick, true);
    window[fn]('popstate', onPop, true);
  }

  function findVideosTab() {
    const base = location.pathname.replace(/\/$/, '');
    const browse = document.querySelector('ytd-browse[page-subtype="channels"]');
    if (!browse) return null;
    const tabs = browse.querySelectorAll('yt-tab-shape, tp-yt-paper-tab');
    for (const t of tabs) {
      const a = t.closest('a') || t.querySelector('a');
      const href = a && a.getAttribute('href');
      if (href) {
        const path = href.split('?')[0].replace(/\/$/, '');
        if (path === base + '/videos') return a;
        continue;
      }
      const label = (t.getAttribute('tab-title') || t.textContent || '').trim();
      if (VIDEOS_LABEL.test(label)) return t;
    }
    return null;
  }

  /**
   * Sondea cada 250 ms. No se usa YT.waitFor porque YouTube marca la página como canal
   * (atributo page-subtype) DESPUÉS de insertar las pestañas, y un observador de nodos
   * no se entera de ese cambio de atributo: al abrir el canal por URL no llegaba a pulsar.
   */
  function poll(find, timeout) {
    let cancelled = false;
    const promise = new Promise((resolve) => {
      const start = Date.now();
      const iv = setInterval(() => {
        const el = cancelled ? null : find();
        if (el || cancelled || Date.now() - start > timeout) { clearInterval(iv); resolve(el); }
      }, 250);
    });
    return { promise, cancel: () => { cancelled = true; } };
  }

  function nav(s) {
    if (waiter) { waiter.cancel(); waiter = null; }
    const enabled = YT.on(s, 'channelVideos');
    listen(enabled);
    if (!enabled) return;

    const path = location.pathname;
    if (!ROOT.test(path)) {
      if (YT.page() !== 'channel') handledPath = null; // salimos de canales: se podrá volver a redirigir
      return;
    }
    if (Date.now() < skipUntil || handledPath === path) return;
    handledPath = path;

    const mine = poll(findVideosTab, 10000);
    waiter = mine;
    mine.promise.then((tab) => {
      if (waiter === mine) waiter = null;
      if (tab && ROOT.test(location.pathname)) tab.click();
    });
  }

  YT.register({
    name: 'channel',
    apply: (s) => { if (!YT.on(s, 'channelVideos')) { listen(false); if (waiter) { waiter.cancel(); waiter = null; } } },
    nav
  });
})();
