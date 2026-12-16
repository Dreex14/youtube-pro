/* YouTube Pro 1.0.16 — content.js (generado por tools/build.py; no editar a mano) */

/* ===== src/shared/defaults.js ===== */
;(function(){ try {
/**
 * YouTube Pro — ajustes predeterminados y utilidades compartidas.
 * Se carga en el panel, en el service worker y en los scripts de contenido
 * (tanto en el mundo aislado como en el mundo MAIN de la página).
 */
(function (root) {
  'use strict';

  const DEFAULTS = Object.freeze({
    enabled: true,

    // Apariencia
    gridColumns: 4,          // 3 | 4 | 5 | 6
    hideMiniGuide: true,
    hideVoice: true,
    hideCreate: true,
    hideCategories: true,
    hideNotifications: true,
    cleanTitle: true,        // quita el «(9)» del título de la pestaña
    hideComments: false,
    hideRelated: false,
    hideLiveChat: false,
    hideJoin: false,
    hideShare: true,         // botón Compartir bajo el vídeo
    hideAsk: true,           // botón Preguntar (Gemini)
    hideMore: true,          // botón «Más acciones» (⋯)

    // Página principal
    hideShorts: true,
    hidePlayables: true,
    hideCommunity: true,
    hidePromos: true,
    hideMixes: false,
    hideShelves: false,
    hideWatched: false,
    hideProducts: true,
    hideShortsSearch: true,
    hideShortsWatch: true,

    // Navegación
    channelVideos: true,
    cleanLinks: true,
    copyCleanLink: false,
    exactDate: true,

    // Reproductor
    quality: 'auto',         // 'auto' | 'hd2160' | 'hd1440' | 'hd1080' | 'hd720' | 'large' | 'medium' | 'small' | 'tiny'
    speed: 1,
    singlePlayback: true,    // solo reproduce la pestaña de vídeo más antigua salvo orden expresa
    disableAutonav: false,
    hideEndCards: false,
    hideCards: false,
    disableAmbient: true,
    rememberTheater: false,
    hideTopBarTheater: true, // oculta la barra superior en modo cine (reaparece al acercar el ratón)
    wheelVolume: false,

    // Idiomas
    simplifyLanguages: true,
    showAllLanguages: false,
    audioMode: 'human',      // 'off' | 'original' | 'human' | 'any'
    subsAdjust: true,

    // Dislikes: consulta a returnyoutubedislikeapi.com solo del vídeo que se está viendo
    showDislikes: true
  });

  /** Ajustes booleanos que se traducen en reglas CSS (atributo data-ytpro). */
  const CSS_FLAGS = [
    'hideMiniGuide', 'hideVoice', 'hideCreate', 'hideNotifications', 'hideCategories', 'hideComments',
    'hideRelated', 'hideLiveChat', 'hideJoin', 'hideShare', 'hideAsk', 'hideMore',
    'hideShorts', 'hidePlayables', 'hideCommunity', 'hidePromos', 'hideMixes',
    'hideShelves', 'hideWatched', 'hideProducts', 'hideShortsSearch', 'hideShortsWatch',
    'hideEndCards', 'hideCards', 'disableAmbient', 'hideTopBarTheater'
  ];

  const ALLOWED = {
    gridColumns: [3, 4, 5, 6],
    quality: ['auto', 'hd2160', 'hd1440', 'hd1080', 'hd720', 'large', 'medium', 'small', 'tiny'],
    speed: [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2],
    audioMode: ['off', 'original', 'human', 'any']
  };

  /** Valida y completa un objeto de ajustes (también para importaciones). */
  function sanitize(input) {
    const out = Object.assign({}, DEFAULTS);
    if (!input || typeof input !== 'object') return out;
    for (const key of Object.keys(DEFAULTS)) {
      if (!(key in input)) continue;
      const v = input[key];
      if (typeof DEFAULTS[key] === 'boolean') {
        if (typeof v === 'boolean') out[key] = v;
      } else if (ALLOWED[key]) {
        const hit = ALLOWED[key].find((a) => a === v || String(a) === String(v));
        if (hit !== undefined) out[key] = hit;
      }
    }
    return out;
  }

  root.YTPro = root.YTPro || {};
  root.YTPro.DEFAULTS = DEFAULTS;
  root.YTPro.CSS_FLAGS = CSS_FLAGS;
  root.YTPro.ALLOWED = ALLOWED;
  root.YTPro.sanitize = sanitize;
})(typeof globalThis !== 'undefined' ? globalThis : this);

} catch (e) { console.error('[YouTube Pro] error en src/shared/defaults.js:', e); } })();

/* ===== src/shared/lang.js ===== */
;(function(){ try {
/**
 * YouTube Pro — clasificación de idiomas de audio y subtítulos.
 *
 * YouTube describe las pistas de formas muy distintas según la interfaz, el
 * idioma de la cuenta y la API: "Español (España)", "Spanish (Spain)", "es-ES",
 * "es-419.4", "Español (Latinoamérica) doblado automáticamente"… Este módulo
 * extrae de un texto (o de una lista de campos) el idioma, la variante y varias
 * marcas (automático, doblaje automático, original) y calcula una prioridad.
 *
 * Es puro (sin DOM ni chrome.*), así que se puede probar con Node (tests/).
 */
(function (root) {
  'use strict';

  function norm(s) {
    return String(s == null ? '' : s)
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase();
  }

  /**
   * @param {string|string[]} input  etiqueta visible, códigos o ambos
   * @returns {{lang:'es'|'en'|'other', variant:'castilian'|'generic'|'latam'|null,
   *            auto:boolean, dubbed:boolean, original:boolean}}
   */
  function classify(input) {
    const raw = Array.isArray(input) ? input.filter(Boolean).join(' | ') : input;
    const t = norm(raw);
    const tokens = t.split(/[\s|,;()]+/).filter(Boolean);
    // Marcas internas de YouTube (xtags): acont=dubbed-auto:lang=es-US
    const lm = /lang=([a-z0-9-]+)/.exec(t);
    if (lm) tokens.push(lm[1]);
    const codeTok = (re) => tokens.some((x) => re.test(x));

    const dubbed = /(dubbed-auto|doblad[oa]s?\s+automaticamente|doblaje\s+automatico|auto-?\s?dubbed|automatically\s+dubbed|dubbed\s*\(?auto)/.test(t);
    const auto = !dubbed && /(generad[oa]s?\s+automaticamente|autogenerad|auto-?\s?generated|automatic(ally)?\s+generated|generados?\s+auto|\basr\b)/.test(t);
    const original = /\b(original)\b|acont=original/.test(t);

    let lang = 'other';
    let variant = null;

    const isEs = /\b(espanol|spanish|castellano|castilian)\b/.test(t) || codeTok(/^es([-_][a-z0-9]+)?(\.\d+)?$/);
    const isEn = /\b(english|ingles)\b/.test(t) || codeTok(/^en([-_][a-z0-9]+)?(\.\d+)?$/);

    if (isEs) {
      lang = 'es';
      if (/(latinoam|latin america|america latina|\b419\b|mexic|estados unidos|united states)/.test(t) ||
          codeTok(/^es[-_](419|mx|us|ar|co|cl|pe|ve|uy|ec|bo|py|cr|pa|do|gt|hn|ni|sv|pr|cu)(\.\d+)?$/)) {
        variant = 'latam';
      } else if (/(\bespana\b|\bspain\b|castellano|castilian|european spanish|espanol de europa)/.test(t) ||
                 codeTok(/^es[-_]es(\.\d+)?$/)) {
        variant = 'castilian';
      } else {
        variant = 'generic';
      }
    } else if (isEn) {
      lang = 'en';
    }
    return { lang, variant, auto, dubbed, original };
  }

  /**
   * Prioridad de una pista de SUBTÍTULOS (menor = mejor, null = irrelevante).
   * Orden pedido: castellano nativo, latino nativo, automático en español,
   * (traducción automática a español, gestionada aparte con rank 4), inglés.
   */
  function rankSubtitle(info) {
    if (info.lang === 'es') {
      if (info.auto) return 3;
      return { castilian: 0, generic: 1, latam: 2 }[info.variant];
    }
    if (info.lang === 'en') return info.auto ? 6 : 5;
    return null;
  }

  /** Prioridad de una pista de AUDIO. El doblaje automático penaliza ligeramente. */
  function rankAudio(info) {
    let r = null;
    if (info.lang === 'es') r = { castilian: 0, generic: 1, latam: 2 }[info.variant];
    else if (info.lang === 'en') r = 5;
    if (r == null) return null;
    return r + (info.dubbed ? 0.5 : 0);
  }

  root.YTPro = root.YTPro || {};
  root.YTPro.lang = { classify, rankSubtitle, rankAudio, norm };
  if (typeof module !== 'undefined' && module.exports) module.exports = root.YTPro.lang;
})(typeof globalThis !== 'undefined' ? globalThis : this);

} catch (e) { console.error('[YouTube Pro] error en src/shared/lang.js:', e); } })();

/* ===== src/content/core.js ===== */
;(function(){ try {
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

} catch (e) { console.error('[YouTube Pro] error en src/content/core.js:', e); } })();

/* ===== src/content/features/watched.js ===== */
;(function(){ try {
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

} catch (e) { console.error('[YouTube Pro] error en src/content/features/watched.js:', e); } })();

/* ===== src/content/features/channel.js ===== */
;(function(){ try {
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

} catch (e) { console.error('[YouTube Pro] error en src/content/features/channel.js:', e); } })();

/* ===== src/content/features/links.js ===== */
;(function(){ try {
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

} catch (e) { console.error('[YouTube Pro] error en src/content/features/links.js:', e); } })();

/* ===== src/content/features/dates.js ===== */
;(function(){ try {
/**
 * Muestra la fecha exacta de publicación junto a «hace X meses».
 * La fecha sale de los datos que YouTube ya ha descargado para el vídeo
 * (los lee el script del mundo MAIN); no se hace ninguna petición extra.
 */
(function () {
  'use strict';
  const YT = globalThis.YTPro;
  const CLS = 'ytpro-exact-date';
  let token = 0;
  let waiter = null;

  function remove() { document.querySelectorAll('.' + CLS).forEach((n) => n.remove()); }

  function format(iso) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
    if (!m) return null;
    const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function show(info, myToken) {
    if (myToken !== token || !info) return;
    const text = format(info.publishDate || info.uploadDate);
    if (!text) return;
    waiter = YT.waitFor(() => document.querySelector('ytd-watch-metadata #info-container #info, ytd-watch-metadata #description-inner #info'), 6000);
    waiter.promise.then((anchor) => {
      waiter = null;
      if (!anchor || myToken !== token) return;
      remove();
      const span = document.createElement('span');
      span.className = CLS;
      span.textContent = text;
      anchor.parentElement.insertBefore(span, anchor.nextSibling);
    });
  }

  function refresh(s) {
    token++;
    if (waiter) { waiter.cancel(); waiter = null; }
    remove();
    if (!YT.on(s, 'exactDate') || YT.page() !== 'watch') return;
    const id = YT.videoId();
    if (id) YT.toMain('getInfo', { videoId: id, token });
  }

  YT.onMain('info', (info) => { if (info && info.videoId === YT.videoId()) show(info, token); });

  YT.register({ name: 'dates', apply: (s) => { if (!YT.on(s, 'exactDate')) { token++; remove(); } else if (!document.querySelector('.' + CLS)) refresh(s); }, nav: refresh });
})();

} catch (e) { console.error('[YouTube Pro] error en src/content/features/dates.js:', e); } })();

/* ===== src/content/features/theater.js ===== */
;(function(){ try {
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

} catch (e) { console.error('[YouTube Pro] error en src/content/features/theater.js:', e); } })();

/* ===== src/content/features/multitab.js ===== */
;(function(){ try {
/**
 * Solo reproduce la pestaña (o ventana) de YouTube más antigua, salvo orden expresa.
 *
 * Caso de uso: abrir varios vídeos "para después" o restaurar pestañas fijadas.
 * Mientras exista otra pestaña de vídeo más antigua (o una que esté sonando) y no
 * hayas hecho tú un gesto (clic, teclado), cualquier vídeo que arranque solo se
 * pausa, aunque entres en su pestaña. Pulsar play en él es la «orden expresa»:
 * navigator.userActivation.isActive. Las pestañas cuyo vídeo ya terminó no bloquean.
 *
 * Coordinación con BroadcastChannel (mismo origen y mismo perfil del navegador,
 * sin permisos): cada pestaña de vídeo emite un latido con un identificador
 * aleatorio, su hora de nacimiento y si está sonando o terminada. No incluye datos
 * del vídeo ni del usuario.
 */
(function () {
  'use strict';
  const YT = globalThis.YTPro;
  const ID = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const BORN = performance.timeOrigin;     // comparable entre pestañas (época)
  const STALE = 150000;                    // ms sin latido: pestaña descartada (cubre el throttling de pestañas ocultas)

  let channel = null;
  let active = false;
  let playing = false;
  let ended = false;
  let announced = false;
  let timer = 0;
  const others = new Map();                // id -> { t, born, playing, ended }

  const onVideoPage = () => location.pathname === '/watch' || location.pathname.startsWith('/shorts/');
  const userInitiated = () => !!(navigator.userActivation && navigator.userActivation.isActive);

  function isMain(v) {
    return v instanceof HTMLVideoElement &&
      !v.closest('ytd-video-preview, #inline-preview-player, ytd-thumbnail') &&
      !!v.closest('#movie_player, ytd-player, #shorts-player');
  }

  /** ¿Hay otra pestaña que deba ir antes que esta? */
  function mustYield() {
    const now = Date.now();
    for (const [k, o] of others) {
      if (now - o.t > STALE) { others.delete(k); continue; }
      if (o.ended) continue;
      if (o.playing || o.born < BORN) return true;
    }
    return false;
  }

  function post(msg) {
    try { if (channel) channel.postMessage(Object.assign({ id: ID }, msg)); } catch (_) { /* canal cerrado */ }
  }
  function beat() {
    if (!channel) return;
    if (onVideoPage()) {
      announced = true;
      post({ type: 'beat', born: BORN, playing, ended });
    } else if (announced) {
      announced = false;
      post({ type: 'bye' });
    }
  }
  function setState(p, e) {
    if (p === playing && e === ended) return;
    playing = p; ended = e;
    beat();
  }

  function onMessage(ev) {
    const m = ev.data;
    if (!m || m.id === ID) return;
    if (m.type === 'beat') others.set(m.id, { t: Date.now(), born: m.born, playing: !!m.playing, ended: !!m.ended });
    else if (m.type === 'bye') others.delete(m.id);
    else if (m.type === 'who') beat();
  }

  function guard(ev) {
    if (!active || !isMain(ev.target)) return false;
    if (!userInitiated() && mustYield()) { ev.target.pause(); return true; }
    return false;
  }
  const onPlay = (ev) => { guard(ev); };
  const onPlaying = (ev) => {
    if (!active || !isMain(ev.target) || guard(ev)) return;
    if (!ev.target.paused) setState(true, false);
  };
  const onPause = (ev) => { if (isMain(ev.target)) setState(false, ended); };
  const onEnded = (ev) => { if (isMain(ev.target)) setState(false, true); };
  const onPageHide = () => { if (announced) { post({ type: 'bye' }); announced = false; } };

  let listening = false;
  function listen(on) {
    if (on === listening) return;
    listening = on;
    const fn = on ? 'addEventListener' : 'removeEventListener';
    document[fn]('play', onPlay, true);
    document[fn]('playing', onPlaying, true);
    document[fn]('pause', onPause, true);
    document[fn]('emptied', onPause, true);
    document[fn]('ended', onEnded, true);
    window[fn]('pagehide', onPageHide);
  }

  function apply(s) {
    active = YT.on(s, 'singlePlayback');
    listen(active);
    if (active && !channel && 'BroadcastChannel' in window) {
      channel = new BroadcastChannel('ytpro-playback');
      channel.onmessage = onMessage;
      timer = setInterval(beat, 2000);
      post({ type: 'who' });
      beat();
    } else if (!active && channel) {
      onPageHide();
      clearInterval(timer);
      channel.close();
      channel = null;
      others.clear();
      playing = false; ended = false;
    }
  }

  YT.register({ name: 'multitab', apply, nav: () => { ended = false; beat(); } });
})();

} catch (e) { console.error('[YouTube Pro] error en src/content/features/multitab.js:', e); } })();

/* ===== src/content/features/title.js ===== */
;(function(){ try {
/**
 * Quita el contador de notificaciones «(9)» del título de la pestaña.
 * YouTube lo antepone a document.title; aquí se elimina cada vez que aparece.
 * Un único MutationObserver sobre <title>, que se desconecta al apagar la opción.
 * Solo reescribe cuando hay prefijo, así que no puede entrar en bucle.
 */
(function () {
  'use strict';
  const YT = globalThis.YTPro;
  const PREFIJO = /^\(\d+\+?\)\s*/;
  let observer = null;
  let waiter = null;

  function limpiar() {
    if (PREFIJO.test(document.title)) document.title = document.title.replace(PREFIJO, '');
  }

  function parar() {
    if (waiter) { waiter.cancel(); waiter = null; }
    if (observer) { observer.disconnect(); observer = null; }
  }

  function apply(s) {
    if (!YT.on(s, 'cleanTitle')) { parar(); return; }
    if (observer || waiter) { limpiar(); return; }
    waiter = YT.waitFor(() => document.querySelector('title'), 10000);
    waiter.promise.then((el) => {
      waiter = null;
      if (!el || !YT.on(YT.getSettings(), 'cleanTitle')) return;
      observer = new MutationObserver(limpiar);
      observer.observe(el, { childList: true, characterData: true, subtree: true });
      limpiar();
    });
  }

  YT.register({ name: 'title', apply });
})();

} catch (e) { console.error('[YouTube Pro] error en src/content/features/title.js:', e); } })();

/* ===== src/content/features/langmenu.js ===== */
;(function(){ try {
/**
 * Simplifica los menús de audio, subtítulos y traducción automática del reproductor.
 *
 * Solo oculta (con una clase) las opciones de idiomas que no están en tu lista
 * de preferencias; nunca inventa ni elimina pistas. Se conserva siempre la opción
 * seleccionada, «Desactivados» y «Traducir automáticamente». Al final del menú se
 * añade «Mostrar todos los idiomas». Si YouTube cambia el menú y no se reconoce
 * un panel de idiomas, no se toca nada.
 */
(function () {
  'use strict';
  const YT = globalThis.YTPro;
  const L = YT.lang;
  const HIDE = 'ytpro-lang-hidden';
  const OFF = /^(off|desactivad[oa]s?|sin subtitulos|ninguno|none)$/;
  const NOT_LANG = /(\b\d{3,4}p\b|^\d+(\.\d+)?x?$|^normal$|^auto(matic[oa])?$)/;

  let observer = null;
  let bound = null;
  let waiter = null;

  function label(item) {
    const el = item.querySelector('.ytp-menuitem-label') || item;
    return (el.textContent || '').trim();
  }

  function restore(menu) {
    menu.querySelectorAll('.' + HIDE).forEach((n) => n.classList.remove(HIDE));
    menu.querySelectorAll('[data-ytpro-order]').forEach((n) => { n.style.order = ''; n.removeAttribute('data-ytpro-order'); });
    menu.querySelectorAll('.ytpro-showall-item').forEach((n) => n.remove());
    menu.removeAttribute('data-ytpro-sig');
    if (menu.hasAttribute('data-ytpro-flex')) {
      menu.style.display = '';
      menu.style.flexDirection = '';
      menu.removeAttribute('data-ytpro-flex');
    }
  }

  function process(menu, s) {
    const items = Array.from(menu.querySelectorAll(':scope > .ytp-menuitem[role="menuitemradio"]'));
    if (items.length < 5) return;
    const sig = items.map(label).join('\u0001');
    if (menu.getAttribute('data-ytpro-sig') === sig) return;

    const labels = items.map(label);
    if (labels.some((t) => NOT_LANG.test(L.norm(t)))) return; // calidad, velocidad…

    const infos = labels.map((t) => L.classify(t));
    if (!infos.some((i) => i.lang !== 'other')) return; // no es un panel de idiomas reconocible

    restore(menu);
    const showAll = s.showAllLanguages;
    let hidden = 0;
    items.forEach((item, i) => {
      const norm = L.norm(labels[i]);
      const info = infos[i];
      const rank = Math.min(
        L.rankSubtitle(info) ?? 99,
        L.rankAudio(info) ?? 99
      );
      const keep = rank < 99 || item.getAttribute('aria-checked') === 'true' || OFF.test(norm) ||
                   /(traducir|auto-?translate)/.test(norm);
      if (OFF.test(norm)) item.setAttribute('data-ytpro-order', '-1'), (item.style.order = '-1');
      else if (rank < 99) item.setAttribute('data-ytpro-order', String(rank)), (item.style.order = String(Math.round(rank * 10)));
      else item.setAttribute('data-ytpro-order', '99'), (item.style.order = '99');
      if (!keep && !showAll) { item.classList.add(HIDE); hidden++; }
    });
    menu.style.display = 'flex';
    menu.style.flexDirection = 'column';
    menu.setAttribute('data-ytpro-flex', '');

    if (hidden > 0) {
      const more = document.createElement('div');
      more.className = 'ytp-menuitem ytpro-showall-item';
      more.setAttribute('role', 'menuitem');
      more.style.order = '1000';
      more.tabIndex = 0;
      more.innerHTML = '<div class="ytp-menuitem-icon"></div><div class="ytp-menuitem-label">Mostrar todos los idiomas</div>';
      const reveal = (e) => {
        e.stopPropagation();
        menu.querySelectorAll('.' + HIDE).forEach((n) => n.classList.remove(HIDE));
        more.remove();
      };
      more.addEventListener('click', reveal);
      more.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') reveal(e); });
      menu.appendChild(more);
    }
    menu.setAttribute('data-ytpro-sig', sig);
  }

  function scan() {
    const s = YT.getSettings();
    if (!YT.on(s, 'simplifyLanguages')) return;
    document.querySelectorAll('.ytp-settings-menu .ytp-panel-menu').forEach((m) => process(m, s));
  }
  const scanSoon = YT.debounce(scan, 30);

  function detach() {
    if (observer) observer.disconnect();
    observer = null;
    bound = null;
    if (waiter) { waiter.cancel(); waiter = null; }
  }
  function cleanAll() {
    document.querySelectorAll('.ytp-settings-menu .ytp-panel-menu').forEach(restore);
  }

  function attach() {
    if (waiter) { waiter.cancel(); waiter = null; }
    waiter = YT.waitFor(() => document.querySelector('#movie_player .ytp-settings-menu'), 8000);
    waiter.promise.then((popup) => {
      waiter = null;
      if (!popup || bound === popup) return;
      if (observer) observer.disconnect();
      bound = popup;
      observer = new MutationObserver(scanSoon);
      observer.observe(popup, { childList: true, subtree: true });
    });
  }

  YT.register({
    name: 'langmenu',
    apply: (s) => {
      if (YT.on(s, 'simplifyLanguages')) { if (YT.page() === 'watch') { attach(); scanSoon(); } }
      else { detach(); cleanAll(); }
    },
    nav: (s) => { if (YT.on(s, 'simplifyLanguages') && YT.page() === 'watch') attach(); }
  });
})();

} catch (e) { console.error('[YouTube Pro] error en src/content/features/langmenu.js:', e); } })();

/* ===== src/content/features/dislikes.js ===== */
;(function(){ try {
/**
 * Contador de «no me gusta» (activado por defecto; se apaga en el panel).
 *
 * Solo se consulta el vídeo que se está viendo, nunca el feed. La petición la
 * hace el service worker (src/background/background.js) enviando únicamente el
 * identificador público del vídeo, sin cookies ni cabeceras de cuenta.
 * La cifra es SIEMPRE una estimación: YouTube dejó de publicar el dato real.
 *
 * Si la consulta falla, se muestra «?» con el motivo en el texto emergente, para
 * no dejar al usuario sin saber qué pasa.
 */
(function () {
  'use strict';
  const YT = globalThis.YTPro;
  const CLS = 'ytpro-dislike-count';
  const BTN = 'ytpro-has-dislikes';
  const SEL = 'ytd-watch-metadata dislike-button-view-model button, ytd-watch-metadata #segmented-dislike-button button';
  let token = 0;
  let waiter = null;
  let guard = null;      // observador que repone el contador si YouTube repinta el botón
  let current = null;    // { text, title }

  function compact(n) {
    return new Intl.NumberFormat('es-ES', { notation: 'compact', maximumFractionDigits: 1 }).format(n);
  }

  function stopGuard() { if (guard) { guard.disconnect(); guard = null; } }

  function remove() {
    stopGuard();
    current = null;
    document.querySelectorAll('.' + CLS).forEach((n) => n.remove());
    document.querySelectorAll('.' + BTN).forEach((b) => b.classList.remove(BTN));
  }

  function paint(btn) {
    if (!current || !btn) return;
    let span = btn.querySelector('.' + CLS);
    if (!span) { span = document.createElement('span'); span.className = CLS; btn.appendChild(span); }
    span.textContent = current.text;
    span.title = current.title;
    btn.classList.add(BTN);
  }

  function show(text, title, myToken) {
    current = { text, title };
    waiter = YT.waitFor(() => document.querySelector(SEL), 10000);
    waiter.promise.then((btn) => {
      waiter = null;
      if (!btn || myToken !== token) return;
      paint(btn);
      // YouTube vuelve a pintar el botón en ocasiones y se lleva nuestro contador: se repone.
      stopGuard();
      const host = btn.closest('dislike-button-view-model, #segmented-dislike-button') || btn.parentElement;
      let n = 0;
      guard = new MutationObserver(YT.debounce(() => {
        if (myToken !== token || !current || ++n > 40) { stopGuard(); return; }
        const b = document.querySelector(SEL);
        if (b && !b.querySelector('.' + CLS)) paint(b);
      }, 250));
      guard.observe(host, { childList: true, subtree: true });
    });
  }

  const MOTIVOS = {
    permission: 'Falta el permiso de acceso a returnyoutubedislikeapi.com. Concédelo en el panel (Dislikes › Probar conexión) o en Detalles de la extensión › Acceso al sitio.',
    disabled: 'Desactivado en los ajustes.',
    id: 'Identificador de vídeo no válido.',
    formato: 'El servicio devolvió un formato inesperado.'
  };

  function refresh(s) {
    token++;
    const my = token;
    if (waiter) { waiter.cancel(); waiter = null; }
    remove();
    if (!YT.on(s, 'showDislikes') || YT.page() !== 'watch') return;
    const id = YT.videoId();
    if (!id) return;
    chrome.runtime.sendMessage({ type: 'ryd:get', videoId: id }, (res) => {
      const err = chrome.runtime.lastError;
      if (my !== token) return;
      if (err) { show('?', 'No se pudo consultar: ' + err.message, my); return; }
      if (!res) { show('?', 'El servicio interno de la extensión no respondió.', my); return; }
      if (!res.ok) { show('?', MOTIVOS[res.error] || ('No se pudo obtener el contador (' + res.error + ').'), my); return; }
      const d = res.data;
      if (d.deleted) { show('?', 'El servicio no tiene datos de este vídeo.', my); return; }
      show(compact(d.dislikes),
        'Estimación de Return YouTube Dislike (' + d.dislikes.toLocaleString('es-ES') +
        '). YouTube ya no publica la cifra real: es un cálculo a partir de los votos de usuarios de esa extensión y datos archivados.', my);
    });
  }

  YT.register({
    name: 'dislikes',
    apply: (s) => {
      if (!YT.on(s, 'showDislikes')) { token++; remove(); }
      else if (YT.page() === 'watch' && !document.querySelector('.' + CLS)) refresh(s);
    },
    nav: refresh
  });
})();

} catch (e) { console.error('[YouTube Pro] error en src/content/features/dislikes.js:', e); } })();

/* ===== src/content/index.js ===== */
;(function(){ try {
/** Punto de entrada: todos los módulos ya se han registrado en YTPro. */
globalThis.YTPro.start();

} catch (e) { console.error('[YouTube Pro] error en src/content/index.js:', e); } })();
