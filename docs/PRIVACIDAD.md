# Privacidad y permisos

## Principios

- Sin telemetría, analítica ni informes de errores.
- Sin servidores propios, registro ni inicio de sesión.
- Sin código remoto: todo el JavaScript está en el paquete (CSP `script-src 'self'`).
- Sin dependencias de terceros (ni npm ni bibliotecas incluidas).
- No se leen cookies, contraseñas, credenciales ni datos de la cuenta de Google.
- No se accede a ninguna otra página web.
- No se sincronizan ajustes: solo `chrome.storage.local` (no `storage.sync`).

## Permisos del manifest

| Permiso | Para qué |
|---|---|
| `storage` | Guardar ajustes (`settings`), el estado del modo cine (`theater`) y la caché de dislikes (`ryd_cache`) en este navegador. |
| `host_permissions: https://www.youtube.com/*` | Inyectar CSS y scripts en YouTube. No incluye `m.`, `music.`, `studio.`, ni incrustados (`/embed`) ni el chat en directo. |
| `host_permissions: https://returnyoutubedislikeapi.com/*` | Consultar el contador de dislikes (activado por defecto). Es una conexión externa: ver la sección siguiente. Al apagar el interruptor de Dislikes en el panel deja de hacerse cualquier petición, aunque el permiso siga concedido en el navegador. |

No se solicitan `tabs`, `cookies`, `webRequest`, `history`, `downloads` ni `<all_urls>`.

## Qué hace en el sitio de YouTube

- Pone el atributo `data-ytpro` en `<html>` y algunos `data-ytpro-*` en elementos. YouTube podría, en teoría, detectar que esos atributos existen; es inherente a modificar la interfaz con CSS.
- Parcha en la página `Clipboard.writeText` para limpiar enlaces de YouTube copiados desde «Compartir» (solo quita `si`, `pp`, `feature`, `utm_*`, `fbclid`, `gclid`, `igshid`). No lee ni envía lo copiado.
- Dentro de `history.replaceState` quita esos mismos parámetros de la URL actual.
- La comunicación entre el script de la página (MAIN) y la extensión usa eventos DOM con JSON; la página de YouTube puede observar esos eventos (contienen tus ajustes, nada más).

## Contador de dislikes (activado por defecto)

Por decisión del usuario del proyecto, esta función viene **activada**, y por eso el permiso al servicio es fijo en el manifest. Se apaga en el panel › Dislikes.

Investigado en [Return YouTube Dislike](https://github.com/Anarios/return-youtube-dislike) (GPL-3.0) y probando su API pública:

```
GET https://returnyoutubedislikeapi.com/votes?videoId=<id de 11 caracteres>
→ {"id","dateCreated","likes","rawDislikes","rawLikes","dislikes","rating","viewCount","deleted"}
```

Qué envía YouTube Pro: la petición anterior, con `credentials: 'omit'` (sin cookies), `referrerPolicy: 'no-referrer'`, sin cuerpo, sin cabeceras de identidad y **solo para el vídeo que estás viendo** (nunca para las miniaturas del inicio). Caché local de 12 h, máx. 300 vídeos.

Qué recibe inevitablemente el servicio: tu **dirección IP**, la cabecera `User-Agent` y el vídeo consultado. La respuesta pasa por Cloudflare (cabecera `Server: cloudflare`, verificada), que también ve esos datos. **No puedo afirmar que sea una API completamente privada**: desconozco su política de registros más allá de lo que declare su proyecto. Si no aceptas que ese servicio sepa qué vídeos abres, déjalo desactivado.

Qué NO hace: no envía tus votos, no instala el sistema de votos de la extensión original, no genera identificadores de usuario ni pide acceso a tu cuenta.

La cifra mostrada es **siempre una estimación** (se indica en el texto emergente al pasar el ratón; no lleva símbolo delante) (YouTube retiró el dato real; el servicio la calcula con votos de usuarios de su extensión y datos archivados). La respuesta incluye `rawDislikes` (votos reales de esos usuarios) y `dislikes` (estimación); se usa `dislikes`.

## Datos en tu navegador

| Clave | Contenido | Borrar |
|---|---|---|
| `settings` | Tus ajustes | «Restaurar» o desinstalar |
| `theater` | Modo cine sí/no | Desinstalar |
| `ryd_cache` | `{id vídeo: {fecha, dislikes, likes}}` | Panel › Privacidad › Borrar caché |

Exportar ajustes crea un JSON local que descargas tú; nada sale del equipo.

## Coordinación entre pestañas

Para «Solo reproducir una pestaña a la vez», las pestañas de YouTube intercambian por `BroadcastChannel('ytpro-playback')` mensajes con un identificador aleatorio de pestaña, su hora de apertura y si suenan o terminaron (sin vídeo, sin usuario). Es un canal del origen youtube.com: un script de la propia página de YouTube podría leerlo, pero no contiene datos personales.
