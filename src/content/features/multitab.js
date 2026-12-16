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
