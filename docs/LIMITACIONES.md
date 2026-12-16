# Limitaciones conocidas

1. **No verificado en vivo.** Desde el entorno de desarrollo no se pudo cargar la extensión contra youtube.com. Verificado: reglas CSS sobre un DOM simulado, clasificador de idiomas, validación de ajustes y panel. Pendiente de comprobar a mano: todo lo demás (ver `tests/PRUEBAS.md`).
2. **YouTube cambia su DOM.** Hay selectores basados en etiquetas `ytd-*` y atributos, no en clases generadas, pero pueden romperse. Cada función está aislada en su regla CSS o módulo para repararla sin tocar el resto.
3. **Cuadrícula:** depende de la variable CSS `--ytd-rich-grid-items-per-row`. Si YouTube vuelve a un diseño con filas (`ytd-rich-grid-row`), ocultar elementos puede dejar filas incompletas. Con otros experimentos de interfaz el número de columnas podría no respetarse.
4. **Botón Crear:** se identifica por `id` o por la etiqueta «Crear»/«Create». Con la interfaz en otro idioma puede no ocultarse (ampliar el selector en `youtube.css`).
5. **API del reproductor no documentada** (`getAvailableAudioTracks`, `setAudioTrack`, `getOption('captions', …)`): el formato de las pistas no es público. Se clasifica por todas las cadenas del objeto de forma defensiva; si falla, no se cambia nada y los menús siguen funcionando. El doblaje automático depende de que YouTube exponga las pistas con marcas legibles (`dubbed-auto`, «doblado automáticamente»).
6. **Traducción automática de subtítulos a español:** `setOption` con `translationLanguage` es el mecanismo que usa el propio reproductor, pero no está garantizado; es el punto más frágil del módulo de subtítulos.
7. **Subtítulos:** solo se cambia de pista si ya están activados. Si los activas más tarde, no se reajustan hasta el siguiente vídeo.
8. **Menú de idiomas:** se filtra reconociendo etiquetas por palabra completa; una etiqueta de español con un nombre inesperado podría quedar oculta. «Mostrar todos los idiomas» siempre la recupera.
9. **Vídeos vistos:** usa el umbral fijo del 90 % y depende de que YouTube muestre la barra de progreso (requiere historial activado en la cuenta).
10. **Reproducción automática:** solo desactiva «Siguiente automáticamente»; no pausa el vídeo al abrirse.
11. **Fecha exacta:** en directos o estrenos futuros puede no haber `publishDate`.
12. **Dislikes:** dependen de un servicio externo, son estimaciones y exponen tu IP al servicio (ver PRIVACIDAD.md). No hay contador en Shorts.
13. **Publicidad:** los «huecos promocionales» se ocultan solo por estética; YouTube Pro no bloquea publicidad en vídeo.
14. **Solo `www.youtube.com`:** no cubre `m.youtube.com`, YouTube Music, Studio ni vídeos incrustados.
15. **Chromium ≥ 111** (necesario para `world: "MAIN"` en content scripts y `:has()`). No probado en Firefox (que además trata el MV3 de otra forma).
16. **Posible parpadeo mínimo:** el atributo se aplica en `document_start`, pero el primer pintado puede ocurrir antes de que `chrome.storage` responda en equipos muy lentos.
17. **Una sola pestaña:** solo entre pestañas de `www.youtube.com` del mismo perfil (no entre perfiles ni incógnito). Manda la pestaña de vídeo más antigua aunque esté en pausa: los vídeos nuevos en otras pestañas necesitan un clic en play. Una pestaña cerrada de golpe puede seguir bloqueando hasta ~2,5 min. Probado con pestañas simuladas; pendiente de ver en el navegador real.
