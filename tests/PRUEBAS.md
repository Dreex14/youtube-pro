# Pruebas

## Automáticas (hechas)

| Prueba | Resultado |
|---|---|
| `node tests/lang.test.js` — clasificación de idiomas (castellano/latino/genérico/inglés, automáticos, doblaje), orden de prioridad, `sanitize`, regex de canales | 9/9 correctas |
| `node tests/audio.test.js` — elección de pista de audio con las pistas reales de un vídeo con doblajes automáticos (original «Español (US)» + árabe, inglés y portugués doblados): vuelve al original si YouTube eligió un doblaje, no toca nada si ya es el original | 7/7 correctas |
| `node tests/bundle.test.js` — los bundles `build/*.js` arrancan sin errores, aplican los ajustes por defecto, respetan el interruptor general | 4/4 correctas |
| `node tests/background.test.js` — service worker con `chrome.*` simulado: sin ajustes guardados usa los de fábrica y consulta, caché, apagado por el usuario o por el interruptor general (sin peticiones), sin permiso, id inválido, prueba de conexión, error HTTP | 8/8 correctas |
| `node tests/multitab.test.js` — varias pestañas simuladas: solo suena la más antigua, el clic del usuario es orden expresa, una pestaña antigua en pausa sigue bloqueando, una terminada no | 4/4 escenarios |
| `node --check` sobre todos los `.js` y validación del JSON del manifest | Correcto |
| `tests/css-fixture.html` (DOM simulado de YouTube en el navegador): oculta Shorts, Jugables, comunidad, banner, mezcla, Shorts en búsqueda, estante, Shorts laterales, merch, micrófono, Crear y menú compacto; **mantiene** vídeos normales, notificaciones, y los Shorts de la pestaña de un canal | Correcto |
| `tests/popup-harness.html` (panel con `chrome.*` simulado): cambio a 6 por fila guardado en el almacenamiento, pestañas, aviso de dislikes | Correcto |

Para repetir las pruebas de navegador: `python -m http.server 8765` en la carpeta del proyecto y abrir `http://127.0.0.1:8765/tests/css-fixture.html` (la lista de resultados se muestra en la página).

## Manuales (pendientes en youtube.com — marca al probar)

Instala la extensión y, con la consola de la página abierta (sin errores rojos de `[YouTube Pro]`):

- [ ] **Inicio:** 4 por fila; sin Shorts, Jugables, publicaciones, banners; sin huecos. Cambiar a 3/5/6 en el panel sin recargar. Reducir ventana y hacer zoom (Ctrl +/−): no se rompe.
- [ ] **Menú:** sin iconos laterales; ☰ abre el menú completo con Shorts; cerrarlo devuelve el ancho a los vídeos.
- [ ] **Shorts voluntarios:** abrir `/shorts/<id>` y la sección desde ☰: funcionan.
- [ ] **Barra superior:** sin micrófono ni Crear; buscador, notificaciones y perfil siguen.
- [ ] **Canales:** `/@canal` → abre Vídeos; `/@canal/featured`, `/shorts`, `/streams` se respetan; pulsar Inicio no redirige; atrás desde Vídeos no entra en bucle; entrar desde el nombre del canal en un vídeo y desde la búsqueda.
- [ ] **Navegación SPA:** inicio → vídeo → canal → búsqueda → suscripciones → atrás/adelante: filtros correctos en cada página.
- [ ] **Suscripciones:** Shorts ocultos; «vistos» ocultos si se activa.
- [ ] **Búsqueda:** sin tarjetas de Shorts ni estantes si se activan.
- [ ] **Reproductor:** calidad/velocidad aplicadas una vez; cambiarlas a mano se respeta; autonav apagado; tarjetas finales/ambiente; modo cine recordado; rueda del ratón.
- [ ] **Idiomas:** abrir Ajustes › Subtítulos y Audio en un vídeo con muchas pistas: solo castellano/latino/inglés + «Mostrar todos»; subtítulos desactivados siguen desactivados; con subtítulos activos en inglés y castellano disponible, cambia a castellano; modo de doblaje en un vídeo con doblaje automático.
- [ ] **Fecha exacta** y botón **Enlace limpio**; copiar con «Compartir» sin `?si=`.
- [ ] **Dislikes:** activar pide permiso; ≈ visible; en pestaña Red solo hay una petición a la API por vídeo abierto, sin cookies; desactivar retira el permiso.
- [ ] **Desactivar la extensión** (interruptor general): YouTube vuelve exactamente a su aspecto original sin recargar.
- [ ] **Exportar/Importar/Restaurar.**
