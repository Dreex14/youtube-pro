'use strict';
// Comprueba que el título pierde el «(N)» inicial y que no entra en bucle. Uso: python tools/build.py && node tests/title.test.js
const vm = require('node:vm'), fs = require('node:fs'), assert = require('node:assert/strict');
let cb = null; let escrituras = 0; let titulo = '(9) Vídeo de prueba - YouTube';
const el = {};
const doc = { readyState: 'complete', body: {}, addEventListener() {}, removeEventListener() {}, querySelector: (s) => (s === 'title' ? el : null), querySelectorAll: () => [],
  documentElement: { getAttribute() {}, setAttribute() {}, removeAttribute() {} }, createElement: () => ({}) };
Object.defineProperty(doc, 'title', { get: () => titulo, set: (v) => { titulo = v; escrituras++; } });
const ctx = vm.createContext({ console, setTimeout, clearTimeout, setInterval, clearInterval, Date, Object, Map, JSON, Math, Intl, URLSearchParams, URL, performance, navigator: {},
  location: { pathname: '/', search: '', hash: '', href: 'https://www.youtube.com/' }, history: { state: null, replaceState() {} }, Node: class {}, HTMLVideoElement: class {}, CustomEvent: class {},
  MutationObserver: class { constructor(f) { this.f = f; } observe(n) { if (n === el) cb = this.f; } disconnect() { if (cb === this.f) cb = null; } },
  document: doc, window: { addEventListener() {}, removeEventListener() {}, dispatchEvent() {} },
  chrome: { storage: { local: { get: (k, c) => c({}), set() {} }, onChanged: { addListener() {} } }, runtime: { sendMessage() {} } } });
ctx.globalThis = ctx;
vm.runInContext(fs.readFileSync('build/content.js', 'utf8'), ctx);
setTimeout(() => {
  assert.equal(titulo, 'Vídeo de prueba - YouTube', 'quita el (9) inicial');
  for (const [entrada, esperado] of [['(12) Otro - YouTube', 'Otro - YouTube'], ['(99+) Otro - YouTube', 'Otro - YouTube'], ['Sin contador - YouTube', 'Sin contador - YouTube'], ['Título (con paréntesis) - YouTube', 'Título (con paréntesis) - YouTube']]) {
    titulo = entrada; cb(); assert.equal(titulo, esperado, entrada);
  }
  const n = escrituras; titulo = 'Limpio - YouTube'; cb(); cb(); assert.equal(escrituras, n, 'sin prefijo no reescribe (no hay bucle)');
  console.log('title: 6 comprobaciones correctas'); process.exit(0);
}, 150);
