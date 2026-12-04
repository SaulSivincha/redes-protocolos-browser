# Segunda iteración: identidad y recuperación del reproductor aprobado

Informe histórico. Las precisiones posteriores sobre selección pasiva, acción única y composición editorial están en [TERCERA-ITERACION.md](TERCERA-ITERACION.md).

Continuación de la primera intervención, en la misma rama `diego/redesign-ui-ux`. Se conservaron los cambios locales recibidos; no hubo reset, recuperación completa de archivos de main ni cambio de rama.

## Diagnóstico y referencia

Se leyó completa `/home/diego/Descargas/GUIA-ANIMACIONES-GSAP.md`. Una copia exacta se incorpora como [GUIA-ANIMACIONES-GSAP.md](GUIA-ANIMACIONES-GSAP.md). Se abrió y capturó la muestra `tcp-gsap.html` antes de intervenir.

La muestra aprobada estaba intacta: GSAP Timeline, MotionPathPlugin, DrawSVGPlugin, estados de llegada, capítulos, reproducción, reinicio, barra temporal y detalle técnico. No se encontraron otras 14 animaciones GSAP: su implementación seguía pendiente, como indica la guía. La primera iteración había conservado como reproductor principal el prototipo visual rechazado, y añadido un selector de velocidad expresamente descartado en la referencia. No se recuperó código borrado del compañero: se integró su modelo de interacción y se completaron los guiones pendientes.

## Comparación aplicada

| Estado recibido | Resultado corregido | Razón |
| --- | --- | --- |
| Paleta limitada principalmente a indicadores y selección | Cabecera, historia lateral y selección en azul; mensajes turquesa; negociación amarilla; recepción y confirmaciones verdes; incidencias rosadas | La identidad debía ser visible al abrir la aplicación |
| Punto genérico movido mediante WAAPI | Símbolos de mensajes etiquetados, dispositivos, enlaces y recorridos GSAP | La referencia aprobada es la comunicación entre equipos |
| TCP aprobado en una página separada | Reproductor compartido integrado para los quince protocolos | Dar protagonismo a la interacción aprobada |
| Explicación y numeración debajo del diagrama | Explicación lateral; campos, criterio e historial dentro del detalle plegable | Mantener una lectura principal breve y rigurosa |
| Selector de velocidad | Barra temporal, reproducción, pausa, reinicio, etapas y retroceso | La guía descarta ese selector y aprueba estos controles |
| Mapa conceptual genérico siempre visible | Mapa auxiliar conservado dentro de un desplegable | Evitar competencia con el reproductor específico sin eliminar la función |
| Selector de Wireshark independiente del contexto principal | Sincroniza la exploración en ambos sentidos cuando no hay una prueba en curso | Mantener la selección coherente sin cambiar el protocolo de una ejecución activa |
| Fundido de fondo en la selección frecuente | Cambio inmediato de selección | Evitar texto blanco sobre un fondo todavía claro durante la transición |

La nueva paleta pedida por el usuario prevalece sobre los cuatro colores históricos del documento. Los SVG de la muestra TCP también reciben el nuevo tratamiento cromático; no se cambian su geometría ni tiempos. El favicon deja de utilizar los colores antiguos. Canvas y el reproductor leen la identidad vigente; los recursos GSAP siguen siendo locales y no se modificaron.

## Implementación y comportamiento

`public/protocol-stories.js` contiene participantes, mensajes, sentido, estados iniciales y de llegada, textos, límites y criterio por protocolo. `public/protocol-flow.js` contiene el reproductor GSAP común e implementa el contrato `select/start/update/fail` que utiliza app.js.

Cada cambio de protocolo destruye la timeline anterior. El emisor y receptor están identificados, el nombre viaja con el mensaje y los estados se derivan de la posición temporal. El historial se incorpora al llegar y se retira al retroceder. El símbolo usa una caja invisible estable para MotionPath; no se dibuja como un rectángulo relleno. DrawSVG activa los enlaces sólo donde la historia justifica una conexión o transporte preparado. UDP e IP no reciben estados TCP inventados.

- TCP conserva 22 segundos ilustrativos y llegadas en 4,05 / 9,05 / 14,05 s para SYN, SYN + ACK y ACK.
- DNS incorpora resolvedor DoH y servidor HTTP; el recorrido de navegación pasa por encima del participante intermedio.
- TURN incorpora A, coturn y B, con dos reservas y retransmisión.
- UDP muestra datagramas sin handshake propio; STUN muestra comprobaciones entre los propios extremos.
- TLS y QUIC distinguen negociación y datos protegidos; QUIC opera sobre UDP con TLS integrado.
- SCTP muestra su relación con DTLS y conserva el límite de evidencia cifrada.
- SRTP utiliza un símbolo de medios; SRTCP un símbolo de informe y sentido de retorno, además de distinguir control de vídeo.

El modo reducido salta a etapas completas sin desplazamientos; la escena oculta se pausa. Los campos técnicos y mensajes anteriores están plegados al iniciar. Reproducir no hace POST ni verifica un protocolo. Los eventos del backend sólo identifican etapas generales: no se simulan llegadas reales ni se mezclan los tiempos ilustrativos con latencias medidas.

La primera iteración conserva búsqueda, grupos funcionales, teclado, selección, copia de comandos, limpieza, consola sin arrastre al final y responsive. La muestra TCP independiente conserva sus controles, IDs y campos. Se conservan las tres vistas, el evento `lab:protocol-selected`, tokens de sesión y contratos API.

## Validación real

Las revisiones de interfaz utilizan Brave/Chromium 157 mediante `LAB_REVIEW_BROWSER=/opt/brave.com/brave/brave`; no se sustituye el Chrome de las pruebas experimentales.

| Prueba | Resultado y alcance |
| --- | --- |
| `npm run typecheck` | Aprobado |
| `npm run review:flow` | Aprobado, salida 0: quince timelines GSAP reproducidas completas; etapas, retroceso, estados TCP al llegar, historial, pausa, visibilidad, teclado, reducción de movimiento, recorridos específicos, muestra TCP independiente y rechazo de ejecución sin evidencia |
| `npm run review:prepared` | Aprobado: quince PNG y hashes, procedencia, límites, sincronización, tres pestañas, apertura y cierre GSAP, interrupción, foco, movimiento reducido y uso sin API |
| `npm run review:lab` | Aprobado, salida 0: búsqueda, vacío, navegación por teclado, reinicio, barra temporal, historial seleccionable, copia exacta, consola sin scroll forzado y 21 combinaciones de anchura/vista |
| `npm run review:ui` | Ejecutado; falla al intentar HTTP real por dumpcap ausente o no accesible. El backend también devuelve el error secundario `Cannot read properties of null (reading 'trim')` |
| Verificaciones experimentales completas | No ejecutadas: siguen faltando herramientas y permisos del entorno de captura |
| `git diff --check` | Aprobado |

La prueba GSAP se adaptó al motor nuevo: ya no usa `getAnimations()` de WAAPI como prueba de pausa. Comprueba el transform SVG, pausa efectiva y estados. Para recorrer las quince timelines completas, acelera GSAP sólo desde el proceso de pruebas; no se añade un control de velocidad al producto. Se mantienen las comprobaciones previas y se agregan llegada, retroceso, limpieza y especificidad técnica.

En una ejecución concurrente, flow y lab completaron sus aserciones y escribieron sus JSON, pero recibieron SIGTERM durante el cierre del navegador. Se repitieron de forma aislada para comprobar el código de salida. No se atribuye ese cierre a una aserción aprobada ni se oculta la incidencia.

La prueba real fallida también se abrió en la consola y se capturó en `after-real-error.png`: muestra preparación, intento de captura, stderr, fallo y ausencia de paquetes. No se inventaron capturas, tramas ni estados verificados.

## Revisión visual y estabilidad

Se inspeccionaron capturas reales de la referencia TCP, estado recibido, nuevo TCP en vuelo, TURN y móvil a 390 y 320 px. Se corrigieron la selección pálida transitoria, el salto de navegación y la distribución de etapas en móvil. También se capturaron DNS, QUIC, SRTP, SRTCP, TCP establecido, consola y Wireshark.

Se comprobaron 1920, 1440, 1280, 1024, 768, 390 y 320 px en las tres vistas, sin desbordamiento horizontal de página. La barra de etapas y la navegación móvil desplazan sólo su propio contenido. Las etapas conservan el foco y la seleccionada permanece visible.

La carga fría detectó inicialmente una suma de desplazamientos de 0,3414 en escritorio y 0,01331 en móvil. El análisis de fuentes identificó la nota de navegación desplazándose 734 px al construirse los grupos y el cambio de altura del botón Limpiar. Se reservaron esos espacios y los del contenido temporal. La última pasada local registrada en `lab-review/review.json` observó 0 en ambos tamaños. Es una medición de una ventana concreta bajo latencia 150 ms y descarga 200000 bytes/s, no una garantía de CLS cero ni una medición de campo. No se generaron vídeos ni se afirma rendimiento de 60 FPS.

Contrastes calculados: blanco/azul 7,08:1; turquesa/azul 4,52:1; texto de consola sobre amarillo 10,93:1, verde 11,52:1, turquesa 11,47:1 y rosa 4,84:1. Los colores de estado llevan texto. No equivale a una auditoría completa WCAG o de lector de pantalla.

## Capturas y archivos locales

Todas están separadas de las evidencias experimentales, en `.local/iteration2/`, ignorado por Git:

- `before-desktop.png` / `after-desktop.png`: pantalla inicial, 1440 × 1000 de viewport.
- `before-tcp.png` / `after-tcp.png`: reproductor recibido y corregido; la captura corregida congela el mensaje durante el viaje.
- `before-mobile.png` / `after-390.png`: 390 px; el estado anterior está al final de la etapa y el posterior durante el viaje.
- `reference-tcp.png`: muestra aprobada antes de intervenir.
- `after-tcp-established.png`, `after-dns.png`, `after-turn.png`, `after-quic.png`, `after-srtp.png`, `after-srtcp.png`.
- `after-1920.png`, `after-1440.png`, `after-1280.png`, `after-1024.png`, `after-768.png`, `after-390.png`, `after-320.png`.
- `after-console.png`, `after-wireshark.png`, `after-real-error.png`.
- `received/` y `received.diff`: copia de referencia anterior a esta intervención, sin descartar el trabajo.
- `lab-review/review.json`, `review-before-reservations.json`, `cls-sources.json`.

Las pruebas existentes guardan sus verificaciones en `.local/flow-review/` y `.local/prepared-review/`.

## Skills y límites

Se reutilizaron las skills consultadas en la intervención anterior; no hubo reinstalación. `improve-animations` y `review-animations` guiaron el inventario y revisión; `find-animation-opportunities` y `choreograph`, la relación mensaje/llegada; `animation-performance`, la limpieza de timelines y actualización textual sólo por evento; `break-ui` y `fix-layout-shift`, las anchuras y reservas; `emil-design-eng` y `learn-taste`, la selección inmediata y el registro de las correcciones explícitas en DESIGN.md. GSAP core, plugins y timeline se aplicaron a la abstracción compartida.

Los módulos backend protegidos, puertos, escenarios y validadores permanecen intactos. Los PNG preparados, manifiesto y hashes no cambian. No se modifican las dependencias ni los recursos vendor. No se certifican quince protocolos reales verificados en esta sesión. Descarga de una captura nueva y apertura de Wireshark siguen pendientes del entorno experimental. La interacción móvil se comprobó por emulación, sin teléfono físico.

No hubo commits automáticos, push ni merge.
