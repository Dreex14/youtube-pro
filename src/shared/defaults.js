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
