/* YouTube Pro 1.0.16 — main.js (generado por tools/build.py; no editar a mano) */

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

/* ===== src/main/player.js ===== */
;(function(){ try {
/**
 * YouTube Pro — script del mundo MAIN (la propia página).
 *
 * Es el único sitio donde se puede llamar a la API interna del reproductor
 * (#movie_player.setPlaybackRate, setAudioTrack…), porque los métodos del
 * elemento no son visibles desde el mundo aislado de la extensión.
 *
 * Seguridad: no hay chrome.* ni red aquí. Recibe los ajustes y órdenes por
 * eventos DOM ('ytpro:to-main') y responde por 'ytpro:to-iso'. Los datos que
 * intercambia son JSON simple; nunca se evalúa ni se ejecuta nada recibido.
 *
 * Principio de diseño: cada ajuste del reproductor se aplica UNA vez por vídeo,
 * de modo que lo que el usuario cambie a mano después se respeta.
 */
(function () {
  'use strict';
  if (globalThis.__ytproMainLoaded) return;
  globalThis.__ytproMainLoaded = true;

  const YT = globalThis.YTPro;
  const L = YT.lang;
  const QUALITY_ORDER = ['highres', 'hd2880', 'hd2160', 'hd1440', 'hd1080', 'hd720', 'large', 'medium', 'small', 'tiny'];

  let S = YT.sanitize(null);
  let state = { id: null };
  let timer = 0;

  /* ----------------------------- mensajería ----------------------------- */

  function toIso(type, payload) {
    window.dispatchEvent(new CustomEvent('ytpro:to-iso', { detail: JSON.stringify({ type, payload }) }));
  }

  window.addEventListener('ytpro:to-main', (e) => {
    let msg;
    try { msg = JSON.parse(e.detail); } catch (_) { return; }
    if (!msg || typeof msg.type !== 'string') return;
    if (msg.type === 'settings') {
      S = YT.sanitize(msg.payload);
      S.enabled = !!(msg.payload && msg.payload.enabled);
      state = { id: state.id }; // un cambio de ajustes se vuelve a aplicar al vídeo actual
      syncWheel();
      schedule();
    } else if (msg.type === 'getInfo' && msg.payload && typeof msg.payload.videoId === 'string') {
      getInfo(msg.payload.videoId);
    }
  });

  /* ------------------------------ utilidades ---------------------------- */

  const player = () => document.getElementById('movie_player');
  const onWatch = () => location.pathname === '/watch';
  const currentId = () => new URLSearchParams(location.search).get('v');
  const on = (k) => S.enabled && S[k];

  // Cada pista de audio lleva dentro la lista completa de subtítulos (captionTracks) y otros
  // datos que no son suyos: leerlo todo hace que cualquier pista parezca de varios idiomas.
  const AJENO = new Set(['captionTracks', 'translationLanguages', 'captionsInitialState']);

  function strings(o, depth, acc) {
    if (o == null || depth > 3 || acc.length > 40) return acc;
    if (typeof o === 'string') { if (o.length < 80 && !/^https?:/.test(o)) acc.push(o); return acc; }
    if (typeof o !== 'object' || o instanceof Node) return acc;
    for (const k of Object.keys(o)) {
      if (AJENO.has(k)) continue;
      try { strings(o[k], depth + 1, acc); } catch (_) { /* getter hostil */ }
    }
    return acc;
  }

  /** Descriptor propio de la pista: { name: 'Español (US) original', id: 'es-US.4', isDefault, isAutoDubbed }. */
  function descriptor(t) {
    if (!t || typeof t !== 'object') return null;
    for (const k of Object.keys(t)) {
      const v = t[k];
      if (v && typeof v === 'object' && typeof v.id === 'string' && ('isAutoDubbed' in v || 'isDefault' in v)) return v;
    }
    return null;
  }

  function describe(t) {
    const d = descriptor(t);
    if (d) {
      const info = L.classify([d.name, d.id]);
      if (typeof d.isAutoDubbed === 'boolean') info.dubbed = d.isAutoDubbed;
      return info;
    }
    return L.classify(strings(t, 0, []));
  }

  function sameTrack(a, b) {
    if (!a || !b) return false;
    if (a === b) return true;
    const da = descriptor(a); const db = descriptor(b);
    if (da && db) return da.id === db.id;
    return (a.id && a.id === b.id) || JSON.stringify(strings(a, 0, [])) === JSON.stringify(strings(b, 0, []));
  }

  /* --------------------------- aplicación por vídeo --------------------- */

  function schedule() {
    clearInterval(timer);
    timer = 0;
    if (!S.enabled || !onWatch()) return;
    const id = currentId();
    if (!id) return;
    if (state.id !== id) state = { id };
    let tries = 0;
    timer = setInterval(() => {
      tries++;
      if (!onWatch() || currentId() !== id || tries > 24) { clearInterval(timer); timer = 0; return; }
      if (applyOnce()) { clearInterval(timer); timer = 0; }
    }, 500);
  }

  /** Devuelve true cuando ya no queda nada pendiente para este vídeo. */
  function applyOnce() {
    const p = player();
    if (!p || typeof p.getVideoData !== 'function') return false;
    const vd = p.getVideoData();
    if (!vd || vd.video_id !== state.id) return false;
    let pending = false;

    if (on('speed') && S.speed !== 1 && !state.speed) {
      if (typeof p.setPlaybackRate === 'function') { p.setPlaybackRate(Number(S.speed)); state.speed = true; } else pending = true;
    }
    if (S.enabled && S.quality !== 'auto' && !state.quality) {
      const levels = typeof p.getAvailableQualityLevels === 'function' ? p.getAvailableQualityLevels() : [];
      if (levels && levels.length) {
        const start = Math.max(0, QUALITY_ORDER.indexOf(S.quality));
        const target = QUALITY_ORDER.slice(start).find((q) => levels.includes(q));
        if (target) {
          if (typeof p.setPlaybackQualityRange === 'function') p.setPlaybackQualityRange(target, target);
          if (typeof p.setPlaybackQuality === 'function') p.setPlaybackQuality(target);
        }
        state.quality = true;
      } else pending = true;
    }
    if (on('disableAutonav') && !state.autonav) {
      const t = document.querySelector('.ytp-autonav-toggle-button');
      if (t) { if (t.getAttribute('aria-checked') === 'true') t.click(); state.autonav = true; } else pending = true;
    }
    if (S.enabled && S.audioMode !== 'off' && !state.audio) {
      const tracks = typeof p.getAvailableAudioTracks === 'function' ? p.getAvailableAudioTracks() : null;
      if (tracks && tracks.length > 1) { chooseAudio(p, tracks); state.audio = true; } else if (state.tries === undefined || state.tries < 8) { state.tries = (state.tries || 0) + 1; pending = true; } else state.audio = true;
    }
    if (on('subsAdjust') && !state.subs) {
      const r = adjustSubtitles(p);
      if (r === 'wait') pending = true; else state.subs = true;
    }
    return !pending;
  }

  /* -------------------------------- audio ------------------------------- */

  function chooseAudio(p, tracks) {
    const mode = S.audioMode;
    const cur = typeof p.getAudioTrack === 'function' ? p.getAudioTrack() : null;
    const items = tracks.map((t) => ({ t, info: describe(t) }));
    const curInfo = cur ? describe(cur) : null;
    let pick = null;

    if (mode === 'original') {
      if (curInfo && !curInfo.dubbed) return; // ya es el original (o una pista humana): no se toca
      pick = (items.find((x) => x.info.original && !x.info.dubbed) || items.find((x) => !x.info.dubbed) || {}).t;
    } else {
      const allowDub = mode === 'any';
      const ranked = items
        .filter((x) => allowDub || !x.info.dubbed)
        .map((x) => ({ x, r: L.rankAudio(x.info) }))
        .filter((o) => o.r != null)
        .sort((a, b) => a.r - b.r);
      const curRank = curInfo ? L.rankAudio(curInfo) : null;
      const curOk = curInfo && (allowDub || !curInfo.dubbed);
      if (ranked.length && (!curOk || curRank == null || ranked[0].r < curRank)) pick = ranked[0].x.t;
      else if (!curOk) pick = (items.find((x) => x.info.original && !x.info.dubbed) || items.find((x) => !x.info.dubbed) || {}).t;
    }
    if (pick && !sameTrack(pick, cur) && typeof p.setAudioTrack === 'function') p.setAudioTrack(pick);
  }

  /* ----------------------------- subtítulos ----------------------------- */

  /**
   * Solo cambia de pista si los subtítulos YA están activados. Nunca los enciende.
   * Devuelve 'wait' si la API aún no está lista.
   */
  function adjustSubtitles(p) {
    if (typeof p.isSubtitlesOn !== 'function' || typeof p.getOption !== 'function') return 'done';
    if (!p.isSubtitlesOn()) { state.subsTries = (state.subsTries || 0) + 1; return state.subsTries > 6 ? 'done' : 'wait'; }
    let list; let cur;
    try { list = p.getOption('captions', 'tracklist'); cur = p.getOption('captions', 'track'); } catch (_) { return 'done'; }
    if (!list || !list.length || !cur) return 'wait';

    const trackInfo = (t) => L.classify([
      t.languageName && (t.languageName.simpleText || t.languageName.text || t.languageName),
      t.displayName, t.name && (t.name.simpleText || t.name), t.languageCode, t.vss_id,
      t.kind === 'asr' ? 'auto-generated' : ''
    ].filter((x) => typeof x === 'string'));

    const curTranslated = cur.translationLanguage && cur.translationLanguage.languageCode;
    const curRank = curTranslated && /^es/i.test(curTranslated) ? 4 : L.rankSubtitle(trackInfo(cur));

    let best = null;
    for (const t of list) {
      const r = L.rankSubtitle(trackInfo(t));
      if (r != null && (!best || r < best.r)) best = { t, r };
    }
    // Traducción automática al español (rank 4) si no hay nada mejor.
    let translated = null;
    if (!best || best.r > 4) {
      let tl = null;
      try { tl = p.getOption('captions', 'translationLanguages'); } catch (_) { /* sin API */ }
      const es = tl && tl.find((x) => /^es(-|$)/i.test(x.languageCode || ''));
      if (es) translated = { t: Object.assign({}, cur, { translationLanguage: es }), r: 4 };
    }
    const choice = translated || best;
    if (choice && (curRank == null || choice.r < curRank)) {
      try { p.setOption('captions', 'track', choice.t); } catch (_) { /* limitación documentada */ }
    }
    return 'done';
  }

  /* -------------------------- información del vídeo --------------------- */

  function getInfo(videoId) {
    let tries = 0;
    const iv = setInterval(() => {
      tries++;
      let pr = null;
      const p = player();
      try {
        if (p && typeof p.getVideoData === 'function' && p.getVideoData().video_id === videoId && typeof p.getPlayerResponse === 'function') pr = p.getPlayerResponse();
        if ((!pr || !pr.microformat) && globalThis.ytInitialPlayerResponse && globalThis.ytInitialPlayerResponse.videoDetails &&
            globalThis.ytInitialPlayerResponse.videoDetails.videoId === videoId) pr = globalThis.ytInitialPlayerResponse;
      } catch (_) { /* aún no */ }
      const mf = pr && pr.microformat && pr.microformat.playerMicroformatRenderer;
      if (mf && (mf.publishDate || mf.uploadDate)) {
        clearInterval(iv);
        toIso('info', { videoId, publishDate: mf.publishDate || null, uploadDate: mf.uploadDate || null });
      } else if (tries > 16) clearInterval(iv);
    }, 500);
  }

  /* ------------------------ volumen con la rueda ------------------------ */

  let wheelOn = false;
  let hud = null;
  let hudTimer = 0;

  function showHud(text, host) {
    if (!hud || !hud.isConnected) { hud = document.createElement('div'); hud.className = 'ytpro-hud'; }
    if (hud.parentElement !== host) host.appendChild(hud);
    hud.textContent = text;
    hud.setAttribute('data-visible', '');
    clearTimeout(hudTimer);
    hudTimer = setTimeout(() => hud && hud.removeAttribute('data-visible'), 900);
  }

  function onWheel(e) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const p = e.target && e.target.closest && e.target.closest('#movie_player');
    if (!p || typeof p.setVolume !== 'function') return;
    if (e.target.closest('.ytp-settings-menu, .ytp-popup, .ytp-ce-element')) return;
    e.preventDefault();
    e.stopPropagation();
    if (p.isMuted && p.isMuted()) p.unMute();
    const v = Math.max(0, Math.min(100, p.getVolume() + (e.deltaY < 0 ? 5 : -5)));
    p.setVolume(v);
    showHud('Volumen ' + v + ' %', p);
  }

  function syncWheel() {
    const want = on('wheelVolume');
    if (want === wheelOn) return;
    wheelOn = want;
    if (want) document.addEventListener('wheel', onWheel, { capture: true, passive: false });
    else document.removeEventListener('wheel', onWheel, { capture: true });
  }

  /* ---------------- portapapeles: enlaces de «Compartir» limpios --------- */

  const TRACKING = /^(si|pp|feature|fbclid|gclid|igshid|utm_[a-z]+)$/i;
  function cleanUrlText(text) {
    if (typeof text !== 'string' || text.length > 400 || /\s/.test(text.trim())) return text;
    let u;
    try { u = new URL(text.trim()); } catch (_) { return text; }
    if (!/^(www\.|m\.)?youtube\.com$|^youtu\.be$/.test(u.hostname)) return text;
    let changed = false;
    for (const k of [...u.searchParams.keys()]) if (TRACKING.test(k)) { u.searchParams.delete(k); changed = true; }
    return changed ? u.toString() : text;
  }
  try {
    const proto = globalThis.Clipboard && Clipboard.prototype;
    const orig = proto && proto.writeText;
    if (orig) {
      proto.writeText = function (text) {
        return orig.call(this, on('cleanLinks') ? cleanUrlText(text) : text);
      };
    }
  } catch (_) { /* si no se puede parchear, el botón «Enlace limpio» sigue funcionando */ }

  /* ---------------------------------- arranque -------------------------- */

  document.addEventListener('yt-navigate-finish', schedule);
  document.addEventListener('yt-page-data-updated', schedule);
  document.addEventListener('DOMContentLoaded', () => toIso('hello', null));
})();

} catch (e) { console.error('[YouTube Pro] error en src/main/player.js:', e); } })();
