/**
 * Panel de YouTube Pro. Se genera a partir de un esquema declarativo; cada
 * cambio se guarda al instante en chrome.storage.local y los scripts de
 * contenido lo aplican sin recargar YouTube.
 */
'use strict';

const YT = globalThis.YTPro;
const RYD_ORIGIN = 'https://returnyoutubedislikeapi.com/*';
let settings = YT.sanitize(null);

const SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].map((v) => [v, v === 1 ? 'Sin cambios (1×)' : v + '×']);
const QUALITIES = [
  ['auto', 'Automática (YouTube)'], ['hd2160', '2160p (4K)'], ['hd1440', '1440p'], ['hd1080', '1080p'],
  ['hd720', '720p'], ['large', '480p'], ['medium', '360p'], ['small', '240p'], ['tiny', '144p']
];

/** type: 'toggle' | 'seg' | 'select' | 'note' | 'button' */
const SCHEMA = [
  { id: 'appearance', title: 'Apariencia', items: [
    { type: 'seg', key: 'gridColumns', label: 'Vídeos por fila', hint: 'Se adapta solo si la ventana es estrecha', options: [3, 4, 5, 6] },
    { type: 'toggle', key: 'hideMiniGuide', label: 'Quitar el menú lateral compacto', hint: 'Solo aparece al pulsar ☰' },
    { type: 'toggle', key: 'hideVoice', label: 'Ocultar búsqueda por voz' },
    { type: 'toggle', key: 'hideCreate', label: 'Ocultar el botón Crear' },
    { type: 'toggle', key: 'hideNotifications', label: 'Ocultar la campana de notificaciones' },
    { type: 'toggle', key: 'cleanTitle', label: 'Quitar el «(9)» del título de la pestaña', hint: 'El contador de notificaciones junto al nombre de la pestaña' },
    { type: 'toggle', key: 'hideCategories', label: 'Ocultar la barra de categorías' },
    { type: 'toggle', key: 'hideComments', label: 'Ocultar comentarios' },
    { type: 'toggle', key: 'hideRelated', label: 'Ocultar vídeos relacionados' },
    { type: 'toggle', key: 'hideLiveChat', label: 'Ocultar el chat en directo' },
    { type: 'toggle', key: 'hideJoin', label: 'Ocultar el botón «Unirse»' },
    { type: 'toggle', key: 'hideShare', label: 'Ocultar el botón Compartir' },
    { type: 'toggle', key: 'hideAsk', label: 'Ocultar el botón Preguntar (Gemini)' },
    { type: 'toggle', key: 'hideMore', label: 'Ocultar «Más acciones» (⋯)', hint: 'Oculta también clip, descargar y denunciar' }
  ]},
  { id: 'home', title: 'Inicio', items: [
    { type: 'toggle', key: 'hideShorts', label: 'Ocultar Shorts', hint: 'En inicio y suscripciones; la sección Shorts sigue accesible' },
    { type: 'toggle', key: 'hidePlayables', label: 'Ocultar Jugables' },
    { type: 'toggle', key: 'hideCommunity', label: 'Ocultar publicaciones y encuestas' },
    { type: 'toggle', key: 'hidePromos', label: 'Ocultar banners promocionales' },
    { type: 'toggle', key: 'hideMixes', label: 'Ocultar mezclas automáticas' },
    { type: 'toggle', key: 'hideShelves', label: 'Ocultar secciones repetitivas', hint: 'Estantes de inicio y de búsqueda' },
    { type: 'toggle', key: 'hideWatched', label: 'Ocultar vídeos ya vistos', hint: 'Los que llevan ≥ 90 % de progreso' },
    { type: 'toggle', key: 'hideProducts', label: 'Ocultar productos y compras' },
    { type: 'toggle', key: 'hideShortsSearch', label: 'Sin Shorts en la búsqueda' },
    { type: 'toggle', key: 'hideShortsWatch', label: 'Sin Shorts junto al reproductor' }
  ]},
  { id: 'nav', title: 'Navegación', items: [
    { type: 'toggle', key: 'channelVideos', label: 'Abrir la pestaña «Vídeos» en los canales', hint: 'Respeta cualquier otra pestaña que elijas' },
    { type: 'toggle', key: 'cleanLinks', label: 'Quitar rastreo de los enlaces', hint: 'Parámetros si, pp, feature, utm_… al copiar o abrir' },
    { type: 'toggle', key: 'copyCleanLink', label: 'Botón «Enlace limpio» bajo el vídeo' },
    { type: 'toggle', key: 'exactDate', label: 'Mostrar la fecha exacta de publicación' }
  ]},
  { id: 'player', title: 'Reproductor', items: [
    { type: 'select', key: 'quality', label: 'Calidad preferida', options: QUALITIES, hint: 'Se usa la más cercana disponible' },
    { type: 'select', key: 'speed', label: 'Velocidad predeterminada', options: SPEEDS },
    { type: 'toggle', key: 'singlePlayback', label: 'Solo reproducir una pestaña a la vez', hint: 'Las demás se pausan al abrirse salvo que pulses play' },
    { type: 'toggle', key: 'disableAutonav', label: 'Desactivar reproducción automática', hint: 'Del siguiente vídeo' },
    { type: 'toggle', key: 'hideEndCards', label: 'Ocultar tarjetas finales' },
    { type: 'toggle', key: 'hideCards', label: 'Ocultar tarjetas informativas' },
    { type: 'toggle', key: 'disableAmbient', label: 'Desactivar iluminación ambiental' },
    { type: 'toggle', key: 'hideTopBarTheater', label: 'Ocultar la barra superior en modo cine', hint: 'Reaparece al poner el ratón en el borde de arriba' },
    { type: 'toggle', key: 'rememberTheater', label: 'Recordar el modo cine' },
    { type: 'toggle', key: 'wheelVolume', label: 'Volumen con la rueda del ratón', hint: 'Sobre el reproductor, de 5 en 5' }
  ]},
  { id: 'lang', title: 'Idiomas', items: [
    { type: 'note', html: '<h4>Orden de preferencia</h4>1. Español de España · 2. Español latinoamericano · 3. Inglés' },
    { type: 'toggle', key: 'simplifyLanguages', label: 'Simplificar menús de audio y subtítulos', hint: 'Solo se ven tus idiomas' },
    { type: 'toggle', key: 'showAllLanguages', label: 'Mostrar siempre todos los idiomas', hint: 'Si no, aparece «Mostrar todos» al final del menú' },
    { type: 'select', key: 'audioMode', label: 'Audio y doblaje', options: [
      ['off', 'No tocar (decide YouTube)'],
      ['original', 'Siempre el audio original'],
      ['human', 'Mi idioma si hay doblaje real'],
      ['any', 'Mi idioma, incluso doblaje automático']
    ] },
    { type: 'toggle', key: 'subsAdjust', label: 'Elegir la mejor pista si ya hay subtítulos', hint: 'Nunca activa subtítulos por ti' },
    { type: 'note', html: 'La API de pistas de YouTube no está documentada: si cambia, se mantienen los menús y el audio originales. Ver README.' }
  ]},
  { id: 'dislikes', title: 'Dislikes', items: [
    { type: 'dislikes' }
  ]},
  { id: 'privacy', title: 'Privacidad', items: [
    { type: 'note', html: '<h4>Sin telemetría ni cuentas</h4><ul><li>Ajustes solo en <code>chrome.storage.local</code> de este navegador.</li><li>Sin servidores propios, analítica, registro ni código remoto.</li><li>Acceso únicamente a <code>www.youtube.com</code>.</li><li>No lee cookies, contraseñas ni datos de tu cuenta.</li></ul>' },
    { type: 'note', warn: true, html: '<h4>Conexiones externas</h4>Solo una: el contador de dislikes (pestaña Dislikes), activado por defecto. Apágalo ahí y la extensión no hará ninguna petición salvo las de YouTube.' },
    { type: 'button', label: 'Borrar la caché de dislikes', action: 'clearCache' }
  ]}
];

let activeTab = 'appearance';
const $ = (s) => document.querySelector(s);
const el = (tag, props, ...kids) => {
  const n = Object.assign(document.createElement(tag), props || {});
  kids.forEach((k) => n.append(k));
  return n;
};

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  clearTimeout(toast.id);
  toast.id = setTimeout(() => { t.textContent = ''; }, 2600);
}

async function save(patch) {
  settings = YT.sanitize(Object.assign({}, settings, patch));
  await chrome.storage.local.set({ settings });
}

/* ------------------------------- dislikes ------------------------------- */

function dislikesView() {
  const wrap = el('div');
  wrap.append(el('div', { className: 'row' },
    el('div', { className: 'label' }, el('b', { textContent: 'Mostrar el contador de dislikes' }),
      el('small', { textContent: 'Activado por defecto · consulta un servicio externo' })),
    switchFor('showDislikes')));
  const note = el('div', { className: 'note warn' });
  note.innerHTML =
    '<h4>Qué se envía mientras está activado</h4><ul>' +
    '<li>Una petición <code>GET</code> a <code>returnyoutubedislikeapi.com</code> <b>solo al abrir un vídeo</b> (nunca por las miniaturas de inicio), con su identificador público.</li>' +
    '<li>Sin cookies, sin cuenta, sin Referer y sin tus votos.</li>' +
    '<li>El servidor ve inevitablemente tu <b>dirección IP</b>, tu navegador (User-Agent) y el vídeo consultado; está tras Cloudflare. No puedo garantizar su política de registros.</li>' +
    '<li>Caché local de 12 h para repetir menos.</li></ul>' +
    '<h4 style="margin-top:8px">Qué significa la cifra</h4>' +
    'YouTube ya no publica los dislikes. El número es una <b>estimación</b> del servicio a partir de votos de usuarios de su extensión y datos archivados; nunca es la cifra oficial.';
  wrap.append(note);
  const probar = el('button', { type: 'button', className: 'btn', textContent: 'Probar conexión' });
  probar.addEventListener('click', async () => {
    probar.disabled = true;
    try {
      // Si el navegador tiene retenido el permiso, se pide aquí (necesita un clic del usuario).
      if (!(await chrome.permissions.contains({ origins: [RYD_ORIGIN] }))) {
        const ok = await chrome.permissions.request({ origins: [RYD_ORIGIN] });
        if (!ok) { toast('Sin permiso: concédelo en Detalles › Acceso al sitio'); return; }
      }
      const r = await chrome.runtime.sendMessage({ type: 'ryd:test' });
      toast(r && r.ok ? 'Conexión correcta' : 'Falló: ' + (r && r.error || 'sin respuesta'));
    } catch (e) {
      toast('Falló: ' + (e && e.message || e));
    } finally { probar.disabled = false; }
  });
  wrap.append(probar);
  return wrap;
}

/* ------------------------------ componentes ----------------------------- */

function switchFor(key, handler) {
  const input = el('input', { type: 'checkbox', checked: !!settings[key], id: 'sw-' + key });
  input.addEventListener('change', async () => {
    if (handler) await handler(input.checked, input);
    else await save({ [key]: input.checked });
  });
  return el('label', { className: 'switch' }, input, el('span', { className: 'slider' }));
}

function rowFor(item) {
  const label = el('div', { className: 'label' }, el('b', { textContent: item.label }));
  if (item.hint) label.append(el('small', { textContent: item.hint }));
  let control;
  if (item.type === 'toggle') control = switchFor(item.key);
  else if (item.type === 'seg') {
    control = el('div', { className: 'seg', role: 'group', ariaLabel: item.label });
    item.options.forEach((o) => {
      const b = el('button', { type: 'button', textContent: String(o) });
      b.setAttribute('aria-pressed', String(settings[item.key] === o));
      b.addEventListener('click', async () => {
        await save({ [item.key]: o });
        control.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      });
      control.append(b);
    });
  } else if (item.type === 'select') {
    control = el('select', { ariaLabel: item.label });
    item.options.forEach(([v, t]) => control.append(el('option', { value: String(v), textContent: t })));
    control.value = String(settings[item.key]);
    control.addEventListener('change', () => save({ [item.key]: control.value }));
  }
  return el('div', { className: 'row' }, label, control);
}

function render() {
  const tabs = $('#tabs');
  tabs.replaceChildren();
  SCHEMA.forEach((cat) => {
    const b = el('button', { type: 'button', role: 'tab', textContent: cat.title });
    b.setAttribute('aria-selected', String(cat.id === activeTab));
    b.addEventListener('click', () => { activeTab = cat.id; render(); });
    tabs.append(b);
  });

  const panel = $('#panel');
  panel.replaceChildren();
  panel.classList.toggle('off', !settings.enabled);
  const cat = SCHEMA.find((c) => c.id === activeTab);
  cat.items.forEach((item) => {
    if (item.type === 'note') {
      const n = el('div', { className: 'note' + (item.warn ? ' warn' : '') });
      n.innerHTML = item.html; // contenido estático definido arriba, sin datos externos
      panel.append(n);
    } else if (item.type === 'dislikes') panel.append(dislikesView());
    else if (item.type === 'button') {
      const b = el('button', { type: 'button', className: 'btn', textContent: item.label });
      b.addEventListener('click', async () => {
        await chrome.runtime.sendMessage({ type: 'ryd:clear-cache' }).catch(() => {});
        toast('Caché borrada');
      });
      panel.append(b);
    } else panel.append(rowFor(item));
  });
  $('#master').checked = settings.enabled;
}

/* --------------------------- exportar / importar ------------------------ */

function exportSettings() {
  const blob = new Blob([JSON.stringify({ app: 'youtube-pro', version: chrome.runtime.getManifest().version, settings }, null, 2)], { type: 'application/json' });
  const a = el('a', { href: URL.createObjectURL(blob), download: 'youtube-pro-ajustes.json' });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  toast('Ajustes exportados');
}

async function importSettings(file) {
  try {
    const data = JSON.parse(await file.text());
    const incoming = data && data.app === 'youtube-pro' ? data.settings : data;
    if (!incoming || typeof incoming !== 'object') throw new Error('formato');
    const clean = YT.sanitize(incoming);
    settings = clean;
    await chrome.storage.local.set({ settings });
    render();
    toast('Ajustes importados');
  } catch (_) {
    toast('Archivo no válido');
  }
}

/* --------------------------------- inicio ------------------------------- */

async function init() {
  $('#version').textContent = 'Versión ' + chrome.runtime.getManifest().version;
  const { settings: stored } = await chrome.storage.local.get('settings');
  settings = YT.sanitize(stored);
  render();

  $('#master').addEventListener('change', async (e) => { await save({ enabled: e.target.checked }); render(); });
  $('#reset').addEventListener('click', async () => {
    if (!confirm('¿Restaurar todos los ajustes predeterminados?')) return;
    settings = YT.sanitize(null);
    await chrome.storage.local.set({ settings });
    render();
    toast('Ajustes restaurados');
  });
  $('#export').addEventListener('click', exportSettings);
  $('#import').addEventListener('click', () => $('#file').click());
  $('#file').addEventListener('change', (e) => { if (e.target.files[0]) importSettings(e.target.files[0]); e.target.value = ''; });
}

init();
