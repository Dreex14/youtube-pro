'use strict';
// Prueba la elección de pista de audio con las pistas reales que devuelve YouTube (vídeo con doblajes automáticos).
// Uso: python tools/build.py && node tests/audio.test.js
const vm = require('node:vm'), fs = require('node:fs'), assert = require('node:assert/strict');

const captionTracks = { 0: { languageName: 'Español (generados automáticamente)' }, 1: { languageName: 'Inglés (generados automáticamente)' } };
const pista = (name, id, isDefault, isAutoDubbed) => ({ id: 'xtags-' + id, Tb: { name, id, isDefault, isAutoDubbed }, captionTracks });
const PISTAS = [
  pista('Árabe', 'ar.10', false, true),
  pista('Español (US) original', 'es-US.4', true, false),
  pista('Inglés (US)', 'en-US.10', false, true),
  pista('Portugués (BR)', 'pt-BR.10', false, true)
];

async function ejecutar(modo, actual, pistas = PISTAS) {
  let elegida = null;
  const listeners = {};
  const player = { getVideoData: () => ({ video_id: 'abc' }), getAvailableAudioTracks: () => pistas, getAudioTrack: () => actual, setAudioTrack: (t) => { elegida = t; } };
  const ctx = vm.createContext({
    console, setTimeout, clearTimeout, setInterval, clearInterval, performance, URLSearchParams, Node: class {}, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail; } },
    location: { pathname: '/watch', search: '?v=abc' },
    document: { getElementById: () => player, addEventListener() {}, querySelector: () => null },
    window: { addEventListener: (t, f) => { listeners[t] = f; }, dispatchEvent() {} }
  });
  ctx.globalThis = ctx;
  vm.runInContext(fs.readFileSync('build/main.js', 'utf8'), ctx);
  const ajustes = Object.assign({}, ctx.YTPro.DEFAULTS, { audioMode: modo });
  listeners['ytpro:to-main']({ detail: JSON.stringify({ type: 'settings', payload: ajustes }) });
  await new Promise((r) => setTimeout(r, 1300));
  return elegida && elegida.Tb.id;
}

(async () => {
  const [arabe, original, ingles] = [PISTAS[0], PISTAS[1], PISTAS[2]];
  // YouTube había puesto un doblaje automático (árabe): debe volver al original en español
  assert.equal(await ejecutar('human', arabe), 'es-US.4', 'human: de doblaje automático al original');
  assert.equal(await ejecutar('original', arabe), 'es-US.4', 'original: idem');
  // El caso del usuario: original en español y YouTube eligió el doblaje inglés
  assert.equal(await ejecutar('human', ingles), 'es-US.4', 'no debe quedarse en inglés');
  // Ya en el original: no se toca nada
  assert.equal(await ejecutar('human', original), null, 'si ya es el original, no cambia');
  assert.equal(await ejecutar('original', original), null);
  // Modo "no tocar"
  assert.equal(await ejecutar('off', arabe), null);
  // Modo "cualquier": entre original en español (latino) y doblajes, gana el español
  assert.equal(await ejecutar('any', ingles), 'es-US.4');
  console.log('audio: 7 comprobaciones correctas');
})().catch((e) => { console.error(e); process.exit(1); });
