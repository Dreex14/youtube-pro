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
