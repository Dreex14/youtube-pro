# Funciones

Todas se activan o desactivan desde el panel y se aplican al instante. Con el interruptor general apagado se retira cualquier atributo, clase o elemento añadido.

## Apariencia

- **Contador en la pestaña:** quita el «(9)» que YouTube antepone al título de la pestaña del navegador (opción propia, activada).

- **Vídeos por fila (3–6, defecto 4):** `--ytd-rich-grid-items-per-row` en `ytd-rich-grid-renderer`. Se reduce solo con el ancho (en px CSS, por tanto también con el zoom): 6→5 bajo 1500 px; 6/5/4→3 bajo 1150 px; →2 bajo 820 px; →1 bajo 520 px. Las miniaturas conservan la proporción 16:9 de YouTube.
- **Menú lateral compacto:** se oculta `ytd-mini-guide-renderer` y se anula el margen que reservaba. El menú desplegable (☰) funciona igual que siempre y contiene todas las secciones, incluido Shorts.
- **Barra superior:** micrófono y Crear (este último por `id`, o por el `aria-label` «Crear»/«Create»).
- **Elementos sueltos:** categorías, comentarios, relacionados, chat en directo, botón «Unirse».

## Inicio

Los filtros de Shorts, Jugables y comunidad se limitan a inicio y suscripciones, así que la pestaña Shorts de un canal, las listas o el historial no se ven afectados.

- Los estantes promocionales de YouTube en el inicio («Reproduce contenido en segundo plano con YouTube Premium», «Destacado de YouTube») se ocultan con la opción de banners promocionales; también las secciones de canales recomendados para suscribirse (esta regla es aproximada).
- Shorts (estantes y tarjetas sueltas), Jugables, publicaciones/encuestas, banners y huecos promocionales (solo estético: **no es un bloqueador de anuncios**).
- **Mezclas:** tarjetas cuyo enlace lleva `start_radio=1` y los renderizadores `radio`. No se ocultan los vídeos de una lista Mix que ya estés reproduciendo.
- **Secciones repetitivas:** todos los estantes de inicio, y «Otras personas vieron», «Para ti», etc. en la búsqueda.
- **Vídeos vistos:** el módulo `watched.js` lee la barra de progreso y marca los de ≥ 90 % (inicio, suscripciones, búsqueda y relacionados; nunca historial, listas ni canales).
- **Productos y compras**, **Shorts en la búsqueda**, **Shorts junto al reproductor**.

## Navegación

- **Pestaña Vídeos en canales:** solo actúa sobre la raíz (`/@x`, `/channel/UC…`, `/c/x`, `/user/x`), pulsando la pestaña de YouTube (sin recargar). Respeta enlaces a otras pestañas (incluido `/featured`), tus clics en pestañas, los botones atrás/adelante, y no repite la redirección para el mismo canal. Canales sin pestaña Vídeos no se tocan.
- **Enlaces limpios:** quita `si`, `pp`, `feature`, `utm_*`, `fbclid`, `gclid`, `igshid` de la URL actual y de lo copiado con «Compartir»; el botón «Enlace limpio» copia `https://www.youtube.com/watch?v=<id>`. No se reescriben los `href` de las miniaturas (arriesgado y poco útil).
- **Fecha exacta:** `microformat.publishDate` de la respuesta del reproductor, ya descargada por YouTube; se añade tras «hace X meses».

## Reproductor

Cada ajuste se aplica **una vez por vídeo**, así que lo que cambies a mano después se respeta.

- Calidad preferida (la más cercana disponible por debajo), velocidad (1× = no tocar).
- Reproducción automática: desactiva el interruptor de «Siguiente automáticamente». No impide que un vídeo empiece al abrirlo.
- Tarjetas finales (`.ytp-ce-element`) e informativas (`.ytp-cards-*`), iluminación ambiental (`#cinematics`).
- **Modo cine recordado** (solo con ventana ≥ 1000 px de ancho).
- **Volumen con la rueda:** 5 % por paso, sobre el reproductor, sin teclas modificadoras (Ctrl+rueda sigue haciendo zoom).

## Idiomas

Orden: castellano → latino → inglés (y, en subtítulos, automáticos entre medias; ver abajo).

**Menús simplificados.** Se reconocen etiquetas y códigos (`Español (España)`, `Spanish (Spain)`, `es-ES`, `es-419`, `es-MX`, «Estados Unidos»…, `lang=es-US`). Solo se ocultan opciones de otros idiomas; se conservan siempre la opción activa, «Desactivados» y «Traducir automáticamente». Se reordenan por prioridad y se añade «Mostrar todos los idiomas». Si un panel no se reconoce como de idiomas (calidad, velocidad), no se toca.

**Subtítulos (prioridad):** castellano nativo → latino nativo → español automático → traducción automática a español → inglés. Si **ya hay subtítulos activados**, elige la mejor pista disponible con `setOption('captions','track', …)`. Nunca los activa.

**Doblaje (`Audio y doblaje`):**

| Modo | Comportamiento |
|---|---|
| No tocar | Decide YouTube |
| Siempre el original | Si YouTube eligió un doblaje (p. ej. automático), vuelve a la pista original |
| Mi idioma si hay doblaje real (defecto) | Elige por tu orden entre pistas **no** dobladas automáticamente; si la actual es un doblaje automático y nada encaja, vuelve al original |
| Mi idioma, incluso doblaje automático | Igual, permitiendo doblajes automáticos (con una ligera penalización frente a pistas humanas) |

No se inventan pistas: solo se eligen de `getAvailableAudioTracks()`.

## Dislikes

Ver [PRIVACIDAD.md](PRIVACIDAD.md). Se muestra como «1,2 M» (estimación, indicado al pasar el ratón) dentro del botón de «No me gusta» de la página de reproducción (no en Shorts).

## Botones bajo el vídeo

Por defecto se ocultan **Compartir**, **Preguntar (Gemini)** y **Más acciones (⋯)**; quedan Me gusta / No me gusta (con el contador de dislikes) y Guardar. Cada uno se activa o desactiva en el panel (Apariencia). Ocultar «Más acciones» también quita clip, descargar y denunciar. Se localizan por su etiqueta accesible («Compartir»/«Share», «Preguntar»/«Ask»); en otro idioma de la interfaz podrían no ocultarse. El botón «Enlace limpio» queda desactivado por defecto (Navegación). Las categorías de la barra lateral («Todos», «Relacionados», «Para ti»…) se ocultan con la opción de ocultar la barra de categorías.

## Una sola pestaña reproduciendo (Reproductor › «Solo reproducir una pestaña a la vez», activado)

Si abres varios vídeos para verlos después, o restauras pestañas fijadas al abrir el navegador, solo reproduce **la pestaña o ventana de vídeo más antigua**: en las demás, cualquier vídeo que arranque solo se pausa, aunque entres en su pestaña. Una pestaña que esté sonando también tiene prioridad. Pulsar play (o usar el teclado) en una pestaña es la orden expresa: puede sonar a la vez. Las pestañas cuyo vídeo terminó, o que se cerraron, no bloquean. Funciona entre pestañas y ventanas del mismo perfil del navegador. Se coordinan con `BroadcastChannel` (mensajes con un identificador aleatorio de pestaña, sin datos del vídeo ni del usuario).

## Barra superior en modo cine

Con el modo cine activo, la barra superior de YouTube (menú, buscador, perfil) se esconde y el vídeo se estira hacia arriba y ocupa el espacio que dejaba la barra (la altura del reproductor pasa de «100vh − 169 px» a «100vh − 101 px», de modo que debajo solo se ven el título, el canal y los botones y no asoma la descripción; esta sigue ahí, al hacer scroll). Al poner el ratón en el borde superior reaparece sobre el vídeo. Fuera del modo cine, o en cualquier otra página, la barra no cambia. Se apaga en el panel › Reproductor, «Ocultar la barra superior en modo cine».
