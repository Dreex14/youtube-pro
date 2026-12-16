'use strict';
// Prueba el service worker con un chrome.* simulado: ajustes ausentes, permiso, caché y respuestas.
// Uso: node tests/background.test.js
const vm = require('node:vm'), fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');

function crear({ settings, permiso, api }) {
  const almacen = settings === undefined ? {} : { settings };
  let handler = null; let llamadasFetch = 0;
  const ctx = vm.createContext({
    console, Promise, Date, Object, Number, JSON, encodeURIComponent, URL, String, Math,
    importScripts(rel) { vm.runInContext(fs.readFileSync(path.join('src/background', rel), 'utf8'), ctx); },
    fetch: async (url) => { llamadasFetch++; return api(url); },
    chrome: {
      runtime: { id: 'x', onMessage: { addListener: (f) => { handler = f; } }, onInstalled: { addListener() {} }, onStartup: { addListener() {} } },
      permissions: { contains: async () => permiso },
      storage: { local: {
        get: async (k) => (typeof k === 'string' ? { [k]: almacen[k] } : almacen),
        set: async (o) => { Object.assign(almacen, o); }, remove: async (k) => { delete almacen[k]; } } }
    }
  });
  ctx.globalThis = ctx;
  vm.runInContext(fs.readFileSync('src/background/background.js', 'utf8'), ctx);
  const pedir = (msg, tab = true) => new Promise((res) => handler(msg, { id: 'x', tab: tab ? {} : undefined, url: 'https://www.youtube.com/watch?v=aaaaaaaaaaa' }, res));
  return { pedir, almacen, llamadas: () => llamadasFetch };
}
const apiOk = async () => ({ ok: true, json: async () => ({ dislikes: 522907, likes: 19542311, deleted: false }) });

(async () => {
  // 1) Sin ningún ajuste guardado (caso que fallaba): debe usar los valores por defecto y consultar
  let b = crear({ settings: undefined, permiso: true, api: apiOk });
  let r = await b.pedir({ type: 'ryd:get', videoId: 'dQw4w9WgXcQ' });
  assert.deepEqual([r.ok, r.data.dislikes], [true, 522907], 'sin ajustes guardados debe funcionar');
  // 2) segunda vez: sale de la caché
  r = await b.pedir({ type: 'ryd:get', videoId: 'dQw4w9WgXcQ' });
  assert.equal(r.cached, true); assert.equal(b.llamadas(), 1);
  // 3) apagado por el usuario
  b = crear({ settings: { showDislikes: false }, permiso: true, api: apiOk });
  assert.equal((await b.pedir({ type: 'ryd:get', videoId: 'dQw4w9WgXcQ' })).error, 'disabled');
  assert.equal(b.llamadas(), 0, 'apagado: ninguna petición');
  // 4) interruptor general apagado
  b = crear({ settings: { enabled: false }, permiso: true, api: apiOk });
  assert.equal((await b.pedir({ type: 'ryd:get', videoId: 'dQw4w9WgXcQ' })).error, 'disabled');
  // 5) sin permiso
  b = crear({ settings: {}, permiso: false, api: apiOk });
  assert.equal((await b.pedir({ type: 'ryd:get', videoId: 'dQw4w9WgXcQ' })).error, 'permission');
  assert.equal(b.llamadas(), 0);
  // 6) id inválido y mensajes que no vienen de YouTube
  b = crear({ settings: {}, permiso: true, api: apiOk });
  assert.equal((await b.pedir({ type: 'ryd:get', videoId: '../etc' })).error, 'id');
  // 7) prueba de conexión del panel
  assert.equal((await b.pedir({ type: 'ryd:test' }, false)).ok, true);
  // 8) error HTTP del servicio
  b = crear({ settings: {}, permiso: true, api: async () => ({ ok: false, status: 503 }) });
  assert.equal((await b.pedir({ type: 'ryd:get', videoId: 'dQw4w9WgXcQ' })).error, 'http 503');
  console.log('background: 8 comprobaciones correctas');
})().catch((e) => { console.error(e); process.exit(1); });
