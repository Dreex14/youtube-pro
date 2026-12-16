'use strict';
// Simula varias pestañas (cada una es un contexto vm con su propio reproductor) unidas por un canal compartido.
// Uso: python tools/build.py && node tests/multitab.test.js
const vm = require('node:vm'), fs = require('node:fs'), assert = require('node:assert/strict');
const codigo = fs.readFileSync('build/content.js', 'utf8');
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const canales = new Set();      // todos los BroadcastChannel abiertos (todas las "pestañas")
class VideoFalso {              // lo mínimo de HTMLVideoElement
  constructor() { this.paused = true; this.oyentes = {}; this.cierre = null; }
  closest(sel) { return sel.includes('#movie_player') && !sel.includes('ytd-video-preview, #inline') ? {} : (sel.includes('ytd-video-preview') ? null : {}); }
  pause() { this.paused = true; this.emitir('pause'); }
  emitir(t) { (this.docOyentes[t] || []).forEach((f) => f({ target: this })); }
}

function pestana({ nacida, gesto = false }) {
  const docOyentes = {};
  const video = new VideoFalso(); video.docOyentes = docOyentes;
  class BC { constructor() { this.cerrado = false; canales.add(this); } postMessage(d) { canales.forEach((c) => { if (c !== this && !c.cerrado && c.onmessage) setTimeout(() => c.onmessage({ data: JSON.parse(JSON.stringify(d)) }), 0); }); } close() { this.cerrado = true; canales.delete(this); } }
  const ctx = vm.createContext({
    console, setTimeout, clearTimeout, setInterval, clearInterval, Date, Object, Map, JSON, Math, Intl, URLSearchParams, URL, history: { state: null, replaceState() {} },
    performance: { timeOrigin: nacida }, navigator: { userActivation: { get isActive() { return ctx.__gesto; } } },
    location: { pathname: '/watch', search: '?v=abc', hash: '', href: 'https://www.youtube.com/watch?v=abc' }, HTMLVideoElement: VideoFalso, Node: class {}, BroadcastChannel: BC, CustomEvent: class {},
    MutationObserver: class { observe() {} disconnect() {} },
    document: { readyState: 'complete', body: {}, addEventListener: (t, f) => { (docOyentes[t] = docOyentes[t] || []).push(f); }, removeEventListener: (t, f) => { docOyentes[t] = (docOyentes[t] || []).filter((x) => x !== f); },
      documentElement: { getAttribute() {}, setAttribute() {}, removeAttribute() {} }, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({}) },
    window: { addEventListener() {}, removeEventListener() {}, dispatchEvent() {}, BroadcastChannel: BC },
    chrome: { storage: { local: { get: (k, cb) => cb({}), set() {} }, onChanged: { addListener() {} } }, runtime: { sendMessage() {} } }
  });
  ctx.globalThis = ctx; ctx.__gesto = gesto;
  vm.runInContext(codigo, ctx);
  // YouTube intenta reproducir solo: play + playing
  const autoplay = async () => { video.paused = false; video.emitir('play'); await espera(2); if (!video.paused) video.emitir('playing'); await espera(15); };
  const play = async (conGesto) => { ctx.__gesto = conGesto; await autoplay(); ctx.__gesto = false; };
  return { video, autoplay, play };
}

(async () => {
  const t0 = Date.now() - 100000;

  // Escenario 1: restaurar 4 pestañas fijadas. Solo suena la primera (la más antigua).
  const p1 = pestana({ nacida: t0 }), p2 = pestana({ nacida: t0 + 1000 }), p3 = pestana({ nacida: t0 + 2000 });
  await espera(30);
  await p1.autoplay();   assert.equal(p1.video.paused, false, 'la más antigua reproduce');
  await p2.autoplay();   assert.equal(p2.video.paused, true, 'la segunda se pausa');
  await p3.autoplay();   assert.equal(p3.video.paused, true, 'la tercera se pausa');

  // Escenario 2: orden expresa. Pulsar play en la segunda la deja sonar.
  await p2.play(true);   assert.equal(p2.video.paused, false, 'con gesto del usuario suena');
  await p3.autoplay();   assert.equal(p3.video.paused, true, 'la tercera sigue pausada');

  // Escenario 3: aunque la más antigua esté en pausa (pendiente), las demás no arrancan solas.
  p1.video.pause(); p2.video.pause(); await espera(30);
  await p3.autoplay();   assert.equal(p3.video.paused, true, 'hay una más antigua abierta: se pausa');

  // Escenario 4: la más antigua terminó -> ya no bloquea.
  p1.video.paused = false; p1.video.emitir('ended'); p1.video.paused = true; await espera(30);
  p2.video.pause(); await espera(30);
  await p2.autoplay();   // p2 es ahora la más antigua con vídeo vivo
  assert.equal(p2.video.paused, false, 'si las más antiguas terminaron, esta puede reproducir');

  console.log('multitab: 4 escenarios correctos');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
