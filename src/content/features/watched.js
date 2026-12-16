/**
 * Oculta vídeos vistos casi por completo (barra de progreso >= umbral).
 * CSS no puede leer el porcentaje, así que este módulo marca los elementos con
 * data-ytpro-watched y youtube.css los oculta. Un único MutationObserver con
 * debounce, activo solo en páginas de recomendaciones y solo si la opción está
 * encendida.
 */
(function () {
  'use strict';
  const YT = globalThis.YTPro;
  const THRESHOLD = 90;
  const PAGES = new Set(['home', 'subscriptions', 'search', 'watch']);
  const BAR = [
    'ytd-thumbnail-overlay-resume-playback-renderer #progress',
    'yt-thumbnail-overlay-progress-bar-view-model [style*="width"]'
  ].join(',');
  const ITEM = 'ytd-rich-item-renderer, ytd-video-renderer, ytd-compact-video-renderer, ytd-grid-video-renderer';

  let observer = null;
  let active = false;

  function scan() {
    if (!active) return;
    document.querySelectorAll(BAR).forEach((bar) => {
      const item = bar.closest(ITEM) || bar.closest('yt-lockup-view-model');
      if (!item) return;
      const pct = parseFloat(bar.style.width);
      if (pct >= THRESHOLD) item.setAttribute('data-ytpro-watched', '');
      else item.removeAttribute('data-ytpro-watched');
    });
  }
  const scanSoon = YT.debounce(scan, 350);

  function stop() {
    if (observer) { observer.disconnect(); observer = null; }
  }
  function clear() {
    document.querySelectorAll('[data-ytpro-watched]').forEach((el) => el.removeAttribute('data-ytpro-watched'));
  }

  function refresh(s) {
    active = YT.on(s, 'hideWatched') && PAGES.has(YT.page());
    if (!active) { stop(); if (!YT.on(s, 'hideWatched')) clear(); return; }
    if (!observer) {
      observer = new MutationObserver(scanSoon);
      observer.observe(document.body || document.documentElement, { childList: true, subtree: true });
    }
    scanSoon();
  }

  YT.register({
    name: 'watched',
    apply: (s) => { if (document.body) refresh(s); else document.addEventListener('DOMContentLoaded', () => refresh(YT.getSettings()), { once: true }); },
    nav: refresh
  });
})();
