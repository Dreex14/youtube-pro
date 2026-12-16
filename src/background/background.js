/**
 * YouTube Pro — service worker.
 *
 * Única función: consultar el contador de «no me gusta» a la API de
 * Return YouTube Dislike mientras la opción esté activada (lo está por defecto). Solo se envía el identificador público del vídeo que se está
 * viendo: GET sin cookies (credentials: 'omit'), sin Referer, sin cuerpo.
 *
 * Caché local en chrome.storage.local ('ryd_cache'), 12 h por vídeo, máx. 300.
 */
'use strict';

const API = 'https://returnyoutubedislikeapi.com/votes?videoId=';
const ORIGIN = 'https://returnyoutubedislikeapi.com/*';
const TTL = 12 * 60 * 60 * 1000;
const MAX_ENTRIES = 300;
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

// importScripts solo se permite de forma síncrona al arrancar el service worker (nunca dentro de
// un manejador asíncrono). Aporta YTPro.sanitize para leer los ajustes con sus valores por defecto.
importScripts('../shared/defaults.js');

/** Ajustes guardados completados con los valores por defecto (si no hay nada guardado, los de fábrica). */
async function readSettings() {
  const { settings } = await chrome.storage.local.get('settings');
  return globalThis.YTPro.sanitize(settings);
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  // Solo aceptamos mensajes de los scripts de contenido de esta extensión en YouTube
  // o del propio panel.
  const fromYouTube = sender.tab && sender.url && new URL(sender.url).origin === 'https://www.youtube.com';
  if (sender.id !== chrome.runtime.id) return false;

  if (msg && msg.type === 'ryd:get' && fromYouTube) {
    getDislikes(String(msg.videoId)).then(sendResponse, (e) => sendResponse({ ok: false, error: String(e && e.message || e) }));
    return true; // respuesta asíncrona
  }
  if (msg && msg.type === 'ryd:test') {
    testConnection().then(sendResponse, (e) => sendResponse({ ok: false, error: String(e && e.message || e) }));
    return true;
  }
  if (msg && msg.type === 'ryd:clear-cache') {
    chrome.storage.local.remove('ryd_cache').then(() => sendResponse({ ok: true }));
    return true;
  }
  return false;
});

/** Pide el contador de un vídeo público de ejemplo para comprobar permiso y conexión. */
async function testConnection() {
  if (!(await chrome.permissions.contains({ origins: [ORIGIN] }))) return { ok: false, error: 'permission' };
  const res = await fetch(API + 'dQw4w9WgXcQ', { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' });
  if (!res.ok) return { ok: false, error: 'http ' + res.status };
  const j = await res.json();
  return Number.isFinite(j.dislikes) ? { ok: true, n: j.dislikes } : { ok: false, error: 'formato' };
}

async function getDislikes(videoId) {
  if (!VIDEO_ID.test(videoId)) return { ok: false, error: 'id' };

  const settings = await readSettings();
  if (!settings.enabled || !settings.showDislikes) return { ok: false, error: 'disabled' };
  if (!(await chrome.permissions.contains({ origins: [ORIGIN] }))) return { ok: false, error: 'permission' };

  const { ryd_cache: cache = {} } = await chrome.storage.local.get('ryd_cache');
  const hit = cache[videoId];
  if (hit && Date.now() - hit.t < TTL) return { ok: true, data: hit.d, cached: true };

  const res = await fetch(API + encodeURIComponent(videoId), {
    method: 'GET',
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    cache: 'no-store',
    headers: { Accept: 'application/json' }
  });
  if (!res.ok) return { ok: false, error: 'http ' + res.status };
  const j = await res.json();
  // Solo guardamos los campos que usamos.
  const data = {
    dislikes: Number.isFinite(j.dislikes) ? j.dislikes : null,
    likes: Number.isFinite(j.likes) ? j.likes : null,
    deleted: !!j.deleted
  };
  if (data.dislikes === null) return { ok: false, error: 'formato' };

  cache[videoId] = { t: Date.now(), d: data };
  const keys = Object.keys(cache);
  if (keys.length > MAX_ENTRIES) {
    keys.sort((a, b) => cache[a].t - cache[b].t).slice(0, keys.length - MAX_ENTRIES).forEach((k) => delete cache[k]);
  }
  await chrome.storage.local.set({ ryd_cache: cache });
  return { ok: true, data };
}
