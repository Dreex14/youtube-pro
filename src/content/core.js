/**
 * YouTube Pro — núcleo del script de contenido (mundo aislado).
 *
 * Responsabilidades:
 *  - Cargar y observar los ajustes (chrome.storage.local).
 *  - Reflejar los ajustes booleanos de CSS como tokens en <html data-ytpro>.
 *  - Detectar la navegación interna (SPA) de YouTube.
 *  - Enlazar con el script del mundo MAIN (API del reproductor) mediante eventos.
 *  - Ofrecer utilidades comunes a los módulos de src/content/features.
 *
 * Contrato de un módulo: YTPro.register({ name, apply(settings), nav(settings), dispose() })
 *  - apply: se llama al arrancar y en cada cambio de ajustes. Debe ser idempotente.
 *  - nav:   se llama tras cada navegación terminada.
 */
(function () {
  'use strict';

  const YT = globalThis.YTPro;
  const modules = [];
  let settings = YT.sanitize(null);
  let started = false;

  /* ------------------------------ utilidades ------------------------------ */

  YT.register = (mod) => { modules.push(mod); };
  YT.getSettings = () => settings;

  /** ¿Función activa? (respeta el interruptor general) */
  YT.on = (s, key) => !!(s && s.enabled && s[key]);

  YT.debounce = (fn, ms) => {
    let t = 0;
    return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); };
  };

  YT.page = () => {
    const p = location.pathname;
    if (p === '/' || p === '') return 'home';
    if (p.startsWith('/watch')) return 'watch';
    if (p.startsWith('/shorts/')) return 'shorts';
    if (p.startsWith('/results')) return 'search';
    if (p.startsWith('/feed/subscriptions')) return 'subscriptions';
    if (/^\/(@[^/]+|channel\/[^/]+|c\/[^/]+|user\/[^/]+)(\/|$)/.test(p)) return 'channel';
    return 'other';
  };

  YT.videoId = () => (YT.page() === 'watch' ? new URLSearchParams(location.search).get('v') : null);

  /**
   * Espera a que exista un elemento. Usa un único MutationObserver temporal que
   * se desconecta al encontrarlo o al agotar el tiempo (sin fugas).
   * Devuelve { promise, cancel }.
   */
  YT.waitFor = (find, timeout = 8000) => {
    let obs = null;
    let timer = 0;
    let done = false;
    const promise = new Promise((resolve) => {
      const finish = (v) => {
        if (done) return;
        done = true;
        if (obs) obs.disconnect();
        clearTimeout(timer);
        resolve(v);
      };
      const first = find();
      if (first) return finish(first);
      obs = new MutationObserver(() => { const el = find(); if (el) finish(el); });
      obs.observe(document.documentElement, { childList: true, subtree: true });
      timer = setTimeout(() => finish(null), timeout);
    });
    return { promise, cancel: () => { if (!done) { done = true; if (obs) obs.disconnect(); clearTimeout(timer); } } };
  };

  /* ---------------------- puente con el mundo MAIN ----------------------- */

  YT.toMain = (type, payload) => {
    window.dispatchEvent(new CustomEvent('ytpro:to-main', { detail: JSON.stringify({ type, payload }) }));
  };

  const mainListeners = new Map();
  YT.onMain = (type, fn) => {
    if (!mainListeners.has(type)) mainListeners.set(type, new Set());
    mainListeners.get(type).add(fn);
  };
  window.addEventListener('ytpro:to-iso', (e) => {
    let msg;
    try { msg = JSON.parse(e.detail); } catch (_) { return; }
    const set = mainListeners.get(msg && msg.type);
    if (set) set.forEach((fn) => fn(msg.payload));
  });

  /* ------------------------- aplicación de ajustes ------------------------ */

  function applyAttributes(s) {
    const tokens = [];
    if (s.enabled) {
      tokens.push('on', 'cols' + s.gridColumns);
      for (const k of YT.CSS_FLAGS) if (s[k]) tokens.push(k);
    }
    const value = tokens.join(' ');
    const root = document.documentElement;
    if (root.getAttribute('data-ytpro') !== value) {
      if (value) root.setAttribute('data-ytpro', value);
      else root.removeAttribute('data-ytpro');
    }
  }

  function applyAll() {
    applyAttributes(settings);
    YT.toMain('settings', settings);
    for (const m of modules) {
      try { if (m.apply) m.apply(settings); } catch (err) { console.warn('[YouTube Pro]', m.name, err); }
    }
  }

  function setSettings(raw) {
    settings = YT.sanitize(raw);
    applyAll();
  }

  /* ------------------------------ navegación ------------------------------ */

  let lastNavKey = '';
  function emitNav(force) {
    const key = location.pathname + location.search;
    if (!force && key === lastNavKey) return;
    lastNavKey = key;
    for (const m of modules) {
      try { if (m.nav) m.nav(settings); } catch (err) { console.warn('[YouTube Pro]', m.name, err); }
    }
  }

  YT.start = function start() {
    if (started) return;
    started = true;

    chrome.storage.local.get('settings', (res) => {
      setSettings(res && res.settings);
      // Navegación inicial cuando el DOM esté listo.
      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', () => emitNav(true), { once: true });
      } else {
        emitNav(true);
      }
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === 'local' && changes.settings) setSettings(changes.settings.newValue);
    });

    // Eventos propios de YouTube (se emiten en el DOM y son visibles desde aquí).
    document.addEventListener('yt-navigate-finish', () => emitNav(true));
    window.addEventListener('popstate', () => setTimeout(() => emitNav(false), 50));

    // El MAIN puede pedir los ajustes si se cargó después.
    YT.onMain('hello', () => YT.toMain('settings', settings));
  };
})();
