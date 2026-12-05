# Tercera iteración: seleccionar, explicar y ejecutar

Trabajo continuado sobre los cambios locales anteriores, en `diego/redesign-ui-ux`. No se creó otra rama, no se descartaron archivos y no hubo commits, pull, push ni merge.

## Integración con origin/main

Se ejecutó `git fetch origin`. El sandbox bloqueó la primera llamada porque `.git/FETCH_HEAD` era de sólo lectura; se repitió con escalación y terminó con salida 0.

- HEAD: `eadbe167821249772f3d96132d4f207338f11817`.
- origin/main tras fetch: `eadbe167821249772f3d96132d4f207338f11817`.
- `git rev-list --left-right --count HEAD...origin/main`: `0 0`.
- `git log HEAD..origin/main` y `git diff HEAD..origin/main`: vacíos.

La configuración de fetch incluye todas las ramas de origin. No hay actualizaciones posteriores pendientes de integrar. Los cambios del compañero sobre tres pestañas y Wireshark ya forman parte de la base. No se hizo un pull indiscriminado.

## Auditoría de acciones

| Acción recibida | Problema | Corrección |
| --- | --- | --- |
| Botón principal Demostrar | Iniciaba la misma prueba que otros controles visibles | Único botón visible de ejecución, ahora Ejecutar + protocolo |
| Quince botones inferiores `[data-test]` | Cada uno ejecutaba directamente una prueba | Cuadrícula retirada; el índice sólo selecciona y conserva los estados por protocolo |
| Botón de envío del formulario de consola | Segunda vía mediante botón para iniciar la misma prueba | Retirado; la consola conserva la ejecución experta mediante Enter y `lab.probar()` |
| Reproducción de GSAP | Podía comenzar al llegar un evento de acción del backend | Sólo los controles de explicación arrancan el movimiento |
| Seleccionar el mismo protocolo durante reproducción | La selección podía dejar la timeline reproduciéndose | Restablece la escena inicial, pausada |
| Volver desde otra pestaña | Podía reanudar automáticamente la animación | Conserva posición y mantiene la pausa |
| Mapa auxiliar | Podía reproducirse al aparecer en pantalla | Empieza pausado y vuelve a pausa con cada selección |

Los comandos manuales de consola se conservan para no eliminar la interfaz técnica anterior; no existe un segundo botón de ejecución. Copiar no ejecuta. Reproducir no hace POST. Abrir Wireshark tiene una función distinta y conserva su mecanismo original.

Los IDs `state-http` a `state-srtcp` se mantienen en el índice generado. `[data-test]` identifica ahora los selectores; sus listeners ya no llaman a `run()`. La revisión de pruebas reales se actualizó para seleccionar primero y pulsar después el botón principal, conservando las comprobaciones de capturas, tramas, permisos y concurrencia.

## Composición gráfica

El índice horizontal por función sustituye la barra lateral. La búsqueda permanece disponible; móvil utiliza desplazamiento interno. El nombre del protocolo, su función, la opción de mostrar Chrome y las etapas reales del ejecutor forman un bloque editorial único. La mesa ocupa el ancho de trabajo y conserva las tres vistas con sus nombres explícitos: **Animación, Consola, Wireshark**.

Se retiró el bloque inferior de quince acciones duplicadas. Los estados de ejecución están asociados al protocolo en el índice y la exportación queda como utilidad de sesión. El botón real mantiene el azul; la reproducción utiliza un contorno turquesa para distinguir sus funciones. Se compactaron los recorridos y la geometría de dispositivos sin modificar los tiempos TCP ni su lógica de llegada.

Se mantienen mensajes etiquetados, amarillo para negociación, verde para confirmaciones y rosa para incidencias. La consola y las evidencias reales no se presentan como parte de la ilustración. La composición cambia, pero el reproductor GSAP, su detalle y sus controles permanecen.

## Animaciones existentes

Se comprobaron las quince historias integradas de `public/protocol-stories.js`: HTTP, DNS, TCP, UDP, IPv4, IPv6, TLS, WebSocket, QUIC, STUN, TURN, DTLS, SCTP, SRTP y SRTCP. No hay protocolos pendientes ni se crearon duplicados.

La revisión reproduce cada timeline completa y comprueba etapas, retroceso, historial, estados al llegar, pausa, movimiento reducido, rutas específicas y limpieza. La muestra TCP independiente permanece disponible y su lógica sigue cubierta. La cuenta de quince animaciones es distinta de quince protocolos verificados con tráfico nuevo.

## Pruebas ejecutadas

Revisiones de navegador con Brave/Chromium 157 mediante `LAB_REVIEW_BROWSER=/opt/brave.com/brave/brave`. Se conserva Chrome como predeterminado de los scripts y como navegador de los experimentos.

| Comprobación | Resultado real |
| --- | --- |
| `npm run typecheck` | Aprobado |
| `npm run review:selection` | Aprobado: 45 selecciones pasivas, una sola acción principal, pausa al volver y exploración sin API |
| `npm run review:flow` | Aprobado: las quince timelines completas y sus controles, estados, historial y accesibilidad |
| `npm run review:prepared` | Aprobado: quince imágenes y hashes, procedencia, selección sincronizada, modal y uso sin API |
| `npm run review:lab` | Aprobado: búsqueda, teclado, copia, consola, reproducción, reinicio, línea temporal y 21 combinaciones responsive |
| `npm run review:ui` | Ejecutado: selecciona HTTP y pulsa el único botón. Falla por dumpcap ausente o no accesible, con el error secundario de backend `Cannot read properties of null (reading 'trim')` |
| `git diff --check` | Aprobado |

`review:selection` observa todos los POST y comprueba el tiempo y pausa de la timeline tras cada selección por catálogo, selector de animación y selector preparado. Comprueba también volver a seleccionar TCP mientras se reproduce. Para verificar que el botón principal emite exactamente un POST, responde con un 503 de prueba, sin generar evidencia ni simular una verificación positiva. Después aborta la API y comprueba exploración e imágenes sin ejecutor.

Las siete anchuras son 1920, 1440, 1280, 1024, 768, 390 y 320 px. Las tres pestañas no provocan desbordamiento horizontal de página. No se detectaron errores JavaScript en las revisiones aprobadas. La pasada de carga fría de review:lab registró una suma de desplazamientos de 0 en 1440 y 390 px en su ventana medida; no es una garantía de CLS cero ni un dato de campo.

## Capturas comparativas

Artefactos locales separados de `evidencias/`, dentro de `.local/iteration3/`:

- `before-desktop.png` / `after-desktop.png`: misma resolución de viewport, 1440 × 1000.
- `before-mobile.png` / `after-390.png`: estado recibido y composición nueva a 390 px; la captura posterior incluye TCP durante el viaje.
- `after-tcp.png`: SYN + ACK en movimiento, congelado a 8 segundos ilustrativos.
- `after-1920.png`, `after-1440.png`, `after-1280.png`, `after-1024.png`, `after-768.png`, `after-390.png`, `after-320.png`.
- `after-console.png`, `after-wireshark.png`.
- `selection-review/verification.json` y `lab-review/review.json`.
- `received/` y `received.diff`: referencia preservada antes de intervenir.

Las capturas se abrieron para inspeccionar composición, controles, legibilidad, flujo gráfico y móvil. La captura automatizada de comparación observó cero POST y cero errores JavaScript.

## Conservación y límites

Se conservan búsqueda, navegación por teclado, selección sincronizada, consola, comandos, exportación, resultados, descargas, ampliación GSAP de evidencias, Escape, foco y movimiento reducido. No se alteran los módulos backend protegidos, servicios, puertos, criterios, vendor, PNG preparados, manifiesto ni hashes. `lab:protocol-selected` mantiene su identificador como detail.

No se pudo validar una captura nueva ni abrirla en Wireshark por las dependencias y permisos ausentes. No se declara 15/15 experimental. No se ejecutaron de nuevo verify ni review:individual. La revisión móvil usa emulación, sin prueba física de teléfono.

Se reutilizaron las skills de Emil ya consultadas; no se reinstalaron. `emil-design-eng` y `learn-taste` guiaron la distinción de acciones y documentación de las precisiones expresas; `review-animations`, `choreograph` y `animation-performance`, las pausas e independencia del reproductor; `break-ui` y `fix-layout-shift`, los tamaños y reservas de espacio. No se eliminaron controles de explicación para simplificar el diseño.
