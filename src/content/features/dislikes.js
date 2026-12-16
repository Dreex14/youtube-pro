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
