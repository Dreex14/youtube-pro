'use strict';
// Ejecuta los bundles reales (build/*.js) en un contexto limpio y comprueba que arrancan.
// Uso: python tools/build.py && node tests/bundle.test.js
const vm = require('node:vm'), fs = require('node:fs'), assert = require('node:assert/strict');
const attrs = {};
function contexto(storage) {
  const ctx = vm.createContext({
    console, setTimeout, clearTimeout, setInterval, clearInterval, performance, navigator: {},
    location: { pathname: '/', search: '', href: 'https://www.youtube.com/' },
    document: { addEventListener() {}, removeEventListener() {}, readyState: 'loading', body: null,
      documentElement: { getAttribute: (k) => attrs[k] ?? null, setAttribute: (k, v) => { attrs[k] = v; }, removeAttribute: (k) => { delete attrs[k]; } },
      querySelector: () => null, querySelectorAll: () => [], createElement: () => ({}) },
    window: { addEventListener() {}, removeEventListener() {}, dispatchEvent() {} },
    CustomEvent: class {}, MutationObserver: class { observe() {} disconnect() {} }, HTMLVideoElement: class {}, Node: class {},
    chrome: { storage: { local: { get: (k, cb) => cb(storage), set() {} }, onChanged: { addListener() {} } }, runtime: { sendMessage() {} } }
  });
  ctx.globalThis = ctx;
  return ctx;
}
let errores = 0;
const origError = console.error; console.error = (...a) => { errores++; origError(...a); };

// 1) mundo aislado, sin ajustes guardados -> valores por defecto
let ctx = contexto({});
vm.runInContext(fs.readFileSync('build/content.js', 'utf8'), ctx);
assert.equal(errores, 0, 'sin errores al arrancar');
assert.ok(attrs['data-ytpro'], 'pone data-ytpro en <html>');
for (const t of ['on', 'cols4', 'hideShorts', 'hideCategories', 'hideNotifications', 'hideMiniGuide', 'hideShare', 'hideAsk', 'hideMore']) assert.ok(attrs['data-ytpro'].split(' ').includes(t), 'token ' + t);

// 2) con ajustes antiguos guardados (hideChips obsoleto y valores del panel)
for (const k of Object.keys(attrs)) delete attrs[k];
ctx = contexto({ settings: { enabled: true, gridColumns: 6, hideShorts: false, hideChips: false } });
vm.runInContext(fs.readFileSync('build/content.js', 'utf8'), ctx);
const t2 = attrs['data-ytpro'].split(' ');
assert.ok(t2.includes('cols6') && !t2.includes('hideShorts') && t2.includes('hideCategories'));

// 3) interruptor general apagado -> sin atributo
for (const k of Object.keys(attrs)) delete attrs[k];
ctx = contexto({ settings: { enabled: false } });
vm.runInContext(fs.readFileSync('build/content.js', 'utf8'), ctx);
assert.ok(!attrs['data-ytpro']);

// 4) mundo MAIN
ctx = contexto({});
vm.runInContext(fs.readFileSync('build/main.js', 'utf8'), ctx);
assert.equal(errores, 0);
assert.ok(ctx.__ytproMainLoaded);
console.log('bundle: 4 comprobaciones correctas');
