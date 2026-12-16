# YouTube Pro

<img src="docs/icon-512.png" alt="Icono de YouTube Pro" width="96" align="right">

**Menos ruido, más contenido, mayor control y máxima privacidad.**

Extensión de navegador (Manifest V3) para Chrome, Brave y otros navegadores Chromium que modifica la propia interfaz de YouTube: la página principal queda centrada en vídeos convencionales, con cuatro por fila, sin menú compacto, sin Shorts ni relleno. No es una página alternativa ni usa servidores propios.

Hecho por **Dreex**. Licencia [MIT](LICENSE).

<p align="center"><img src="docs/captura-panel.png" alt="Panel de configuración de YouTube Pro" width="320"></p>

> **Estado:** uso diario en Brave. Las reglas visuales, la elección de pistas de audio, el contador de dislikes y la redirección a «Vídeos» se han comprobado sobre YouTube real; los menús de idioma, los subtítulos automáticos y algunas opciones del reproductor dependen de la API interna de YouTube, que no es pública y cambia a menudo (ver [Limitaciones](docs/LIMITACIONES.md) y [pruebas](tests/PRUEBAS.md)).

## Instalación (Chrome, Brave, Edge…)

1. Descarga o clona el repositorio: `git clone https://github.com/Dreex14/youtube-pro.git`
2. Abre `chrome://extensions` (en Brave: `brave://extensions`).
3. Activa el **Modo de desarrollador**.
4. Pulsa **Cargar descomprimida** y elige la carpeta del repositorio (la que contiene `manifest.json`).
5. Fija el icono desde el menú de extensiones y ábrelo para configurar. Los cambios se aplican al instante, sin recargar YouTube.

Si al actualizar el navegador conserva una copia antigua, quita la extensión y vuelve a cargar la carpeta.

## Qué hace

| Categoría | Funciones (todas configurables) |
|---|---|
| **Apariencia** | 3, 4 (por defecto), 5 o 6 vídeos por fila, adaptable al ancho y al zoom · quitar el menú lateral compacto (solo aparece con ☰) · ocultar micrófono, botón Crear y campana de notificaciones · quitar el «(9)» del título de la pestaña · barra de categorías, comentarios, relacionados, chat en directo y «Unirse» · botones Compartir, Preguntar (Gemini) y «Más acciones» bajo el vídeo |
| **Inicio** | Ocultar Shorts, Jugables, publicaciones y encuestas, banners, mezclas, estantes repetitivos, vídeos vistos (≥ 90 %), productos, Shorts en búsqueda y junto al reproductor |
| **Navegación** | Abrir la pestaña Vídeos al entrar en un canal · quitar rastreo de los enlaces · botón «Enlace limpio» (opcional) · fecha exacta de publicación |
| **Reproductor** | Solo reproduce la pestaña de vídeo más antigua salvo que pulses play en otra · calidad y velocidad predeterminadas · sin autorreproducción del siguiente vídeo · ocultar tarjetas finales e informativas · sin iluminación ambiental · recordar modo cine · barra superior oculta en modo cine (reaparece al acercar el ratón) · volumen con la rueda |
| **Idiomas** | Menús de audio y subtítulos reducidos a castellano → latino → inglés con «Mostrar todos los idiomas» · política de doblaje: original / mi idioma si es doblaje real / incluso doblaje automático · nunca enciende subtítulos |
| **Dislikes** | Contador estimado de «no me gusta», activado por defecto y apagable en el panel; consulta un servicio externo (ver [Privacidad](docs/PRIVACIDAD.md)) |
| **Privacidad** | Resumen de permisos y conexiones · borrar caché |

El panel incluye interruptor general, **Restaurar** valores, **Exportar/Importar** ajustes (JSON local) y la versión. Detalle de cada función en [docs/FUNCIONES.md](docs/FUNCIONES.md).

Los Shorts **no se eliminan** de YouTube: la sección Shorts y cualquier enlace `/shorts/…` siguen funcionando; solo se quitan de las recomendaciones.

## Privacidad en una línea

Sin telemetría, sin cuentas, sin servidores propios, sin código remoto; ajustes en `chrome.storage.local`; acceso solo a `www.youtube.com`. La única conexión externa es el contador de dislikes (activado por defecto, apagable en el panel): envía el identificador del vídeo que ves, y el servicio ve tu IP. Detalles y permisos: [docs/PRIVACIDAD.md](docs/PRIVACIDAD.md).

## Estructura

```
manifest.json
popup/                 Panel (HTML, CSS, JS) generado desde un esquema
src/shared/            defaults.js (ajustes y validación) · lang.js (clasificador de idiomas, puro y probado)
src/content/
  youtube.css          Todas las reglas visuales, condicionadas por <html data-ytpro="…">
  core.js              Ajustes, navegación SPA, puente MAIN, utilidades
  features/            Un módulo por función: watched, channel, links, dates, theater, multitab, title, langmenu, dislikes
  index.js             Arranque
build/                 Bundles que carga el navegador (generados desde src/ con tools/build.py)
src/main/player.js     Mundo MAIN: API del reproductor (calidad, velocidad, audio, subtítulos, volumen, portapapeles)
src/background/        Service worker: única petición externa (dislikes)
icons/  tools/  tests/  docs/
```

Arquitectura: el CSS hace casi todo (rápido y sin parpadeos, porque el atributo se pone en `document_start`); JavaScript solo donde CSS no llega (progreso de vídeos, pestaña de canal, API del reproductor). Cada módulo implementa `apply(ajustes)` idempotente y `nav()`, y limpia lo que añade al desactivarse. Los `MutationObserver` son temporales o con *debounce* y se desconectan al salir de la página que los necesita.

## Desarrollo y pruebas

El navegador carga `build/content.js` y `build/main.js`, que se generan desde los módulos de `src/` (un solo archivo por entorno evita problemas de orden de carga). Tras cambiar algo en `src/`:

```powershell
python tools/build.py
node tests/lang.test.js
node tests/audio.test.js
node tests/bundle.test.js
node tests/background.test.js
node tests/multitab.test.js
node tests/title.test.js
```

Después, recarga la extensión en `chrome://extensions`. Los iconos se generan con `python tools/generar_iconos.py`.

## Créditos y referencias

Ver [docs/REFERENCIAS.md](docs/REFERENCIAS.md). No se ha copiado código de otros proyectos y no hay dependencias externas.

## Aviso

YouTube Pro es un proyecto independiente, sin relación con YouTube ni con Google. «YouTube» es una marca de Google LLC. El autor no se hace responsable del uso de la extensión ni del contenido al que se acceda con ella. El contador de dislikes procede de un servicio de terceros ([Return YouTube Dislike](https://returnyoutubedislike.com)), cuya disponibilidad y política no controla este proyecto.
