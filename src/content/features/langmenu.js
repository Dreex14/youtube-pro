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
