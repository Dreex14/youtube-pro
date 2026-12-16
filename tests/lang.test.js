'use strict';
// Ejecutar: node tests/lang.test.js
const assert = require('node:assert/strict');
require('../src/shared/defaults.js');
const L = require('../src/shared/lang.js');
const { sanitize, DEFAULTS } = globalThis.YTPro;

let n = 0;
const t = (name, fn) => { fn(); n++; console.log('  ok -', name); };

const c = (s) => L.classify(s);

t('castellano en distintas denominaciones', () => {
  for (const s of ['Español (España)', 'Spanish (Spain)', 'es-ES', 'Castellano', 'español de europa', ['es-ES.4', 'Español']]) {
    const r = c(s);
    assert.equal(r.lang, 'es', s); assert.equal(r.variant, 'castilian', s);
  }
});
t('latinoamericano', () => {
  for (const s of ['Español (Latinoamérica)', 'Spanish (Latin America)', 'es-419', 'es-MX', 'Español (México)', 'Español (Estados Unidos)', 'acont=dubbed-auto:lang=es-US']) {
    const r = c(s);
    assert.equal(r.lang, 'es', s); assert.equal(r.variant, 'latam', s);
  }
});
t('español genérico', () => {
  assert.equal(c('Español').variant, 'generic');
  assert.equal(c('Spanish').variant, 'generic');
  assert.equal(c('es').variant, 'generic');
});
t('inglés y otros idiomas', () => {
  assert.equal(c('English').lang, 'en');
  assert.equal(c('Inglés (Estados Unidos)').lang, 'en');
  assert.equal(c('en-US').lang, 'en');
  assert.equal(c('Français').lang, 'other');
  assert.equal(c('Deutsch').lang, 'other');
  assert.equal(c('Esperanto').lang, 'other');
});
t('automáticos y doblaje', () => {
  assert.equal(c('Español (generados automáticamente)').auto, true);
  assert.equal(c('Spanish (auto-generated)').auto, true);
  assert.equal(c('Español (Latinoamérica) doblado automáticamente').dubbed, true);
  assert.equal(c('Spanish (United States) auto-dubbed').dubbed, true);
  assert.equal(c('acont=dubbed-auto:lang=es-US').dubbed, true);
  assert.equal(c('English original').original, true);
  assert.equal(c('Español (España)').dubbed, false);
});
t('orden de subtítulos', () => {
  const r = (s) => L.rankSubtitle(c(s));
  assert.ok(r('Español (España)') < r('Español (Latinoamérica)'));
  assert.ok(r('Español (Latinoamérica)') < r('Español (generados automáticamente)'));
  assert.ok(r('Español (generados automáticamente)') < r('English'));
  assert.equal(r('Français'), null);
});
t('orden de audio y penalización del doblaje automático', () => {
  const r = (s) => L.rankAudio(c(s));
  assert.ok(r('Spanish (Spain)') < r('Spanish (Latin America)'));
  assert.ok(r('Spanish (Latin America)') < r('English original'));
  assert.ok(r('Spanish (Latin America)') < r('Spanish (Latin America) auto-dubbed'));
  assert.equal(r('Deutsch'), null);
});
t('ajustes: sanitize valida y completa', () => {
  assert.deepEqual(sanitize(null), DEFAULTS);
  const s = sanitize({ gridColumns: '5', hideShorts: 'sí', quality: 'hackeado', speed: 1.5, extra: 1, audioMode: 'any' });
  assert.equal(s.gridColumns, 5); assert.equal(s.hideShorts, true);
  assert.equal(s.quality, 'auto'); assert.equal(s.speed, 1.5); assert.equal(s.audioMode, 'any');
  assert.equal('extra' in s, false);
  assert.equal(DEFAULTS.showDislikes, true); // activado por defecto a petición del usuario
});
t('canales: solo la raíz se redirige', () => {
  const ROOT = /^\/(@[^/]+|channel\/[^/]+|c\/[^/]+|user\/[^/]+)\/?$/;
  for (const p of ['/@Fulano', '/@Fulano/', '/channel/UCabc123', '/c/Nombre', '/user/viejo']) assert.ok(ROOT.test(p), p);
  for (const p of ['/@Fulano/videos', '/@Fulano/shorts', '/@Fulano/streams', '/@Fulano/featured', '/channel/UCabc/playlists', '/watch', '/']) assert.ok(!ROOT.test(p), p);
});
console.log(n + ' pruebas correctas');
