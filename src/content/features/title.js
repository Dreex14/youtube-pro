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
