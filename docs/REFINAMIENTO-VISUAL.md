# Refinamiento visual y escala tipográfica

Trabajo continuado sobre `diego/redesign-ui-ux`, iniciado el 3 de diciembre de 2026. Se preservaron los cambios locales anteriores. No se creó otra rama, no hubo reset, commits, push ni merge. Alcance: frontend, documentación y pruebas de interfaz.

## Comparación aplicada

| Problema recibido | Corrección |
| --- | --- |
| Grandes superficies azules y encabezados repetidos | Cabecera blanca, explicación pálida, identidad azul concentrada en selección y acciones; rótulos redundantes retirados |
| Tipografía pequeña y dispersa | Base 16 px, variables rem en tokens.css y roles comunes en typography.css |
| Índice poco legible y errores históricos dominantes | Protocolos de 16 px, grupos alineados, selección con borde/fondo y estados discretos con descripción accesible |
| Selector redundante en Animación | Oculto visualmente conservando IDs y contrato; el índice sigue seleccionando sin ejecutar |
| Reproductor con controles separados y barra nativa | Reproducción, reinicio, reloj, barra propia, etapas y flechas integrados; range y teclado conservados |
| Mensajes SVG que se empequeñecían con el diagrama | Compensación de escala para 14 px físicos tanto en los quince guiones como en la muestra TCP |
| Evidencias inferiores lineales y descargas dispersas | Resumen real, dos columnas, detalle plegable, descargas agrupadas y disponibilidad comprobada |
| Evidencia de HTTP mientras se exploraba DNS | Contexto explícito de la última prueba y el protocolo actualmente seleccionado |
| Error técnico extenso sobre la interfaz | Resumen comprensible del problema de captura; mensaje exacto en detalle desplegable |
| Saltos al inicializar preview y reloj | Estado inicial declarado en HTML, ancho de reloj y altura de etiqueta reservados |

Escena y explicación conservan proporción aproximada 65/35 en escritorio; se apilan en móvil. Turquesa para transferencia/posición, amarillo para negociación o evidencia pendiente, verde para confirmaciones identificadas y rosa para incidencias. No se inventan estados para añadir color.

## Escala vigente

| Rol | Tamaño a base de 16 px |
| --- | --- |
| Título principal | 44 px escritorio / 40 px móvil |
| Sección | 26 px |
| Subtítulo | 19 px |
| Texto general, botones, pestañas y protocolos | 16 px |
| Participantes | 17 px |
| Tablas y resultados | 15 px |
| Consola, comandos, JSON y mensajes SVG | 14 px |
| Etiquetas secundarias | 13 px |
| Advertencias | 14 px |

Los tamaños se definen en rem, con interlineado general 1,6. Se reorganizaron controles y navegación en vez de reducir letras en móvil. No se detectaron textos visibles inferiores a 13 px en la auditoría ejecutada. Los indicadores gráficos de estado conservan descripción accesible; no se cuentan como texto visible. La tipografía dentro de los PNG originales de Wireshark no se altera; el visor permite ampliarlos.

La revisión visual adicional encontró estados demasiado próximos en DNS a 320 px: a ese ancho, tres participantes pasan a una leyenda de filas numeradas, vinculadas a los números de los equipos del diagrama. Se mantienen nombres de 17 px y estados de 14 px, sin cortar palabras para forzar el encaje. En anchos mayores se mantienen columnas con separación explícita. La muestra TCP separa su estado de conexión del mensaje en movimiento. La auditoría comprueba también la ausencia de solapamiento entre los bloques de participantes.

## Capturas reales

Artefactos locales en `.local/iteration4/`, separados de `evidencias/`. Se abrieron e inspeccionaron para corregir composición, legibilidad, nombres partidos, mensajes pequeños y saltos de carga.

| Vista | Antes | Después |
| --- | --- | --- |
| Inicial, viewport 1440 × 1000 | [before-initial.png](../.local/iteration4/before-initial.png) | [after-initial.png](../.local/iteration4/after-initial.png) |
| TCP, segundo 8 ilustrativo, 1440 × 1000 | [before-player.png](../.local/iteration4/before-player.png) | [after-player.png](../.local/iteration4/after-player.png) |
| Evidencia real fallida de HTTP | [before-evidence.png](../.local/iteration4/before-evidence.png) | [after-evidence.png](../.local/iteration4/after-evidence.png) |
| Historia HTTP al explorar DNS | [before-history.png](../.local/iteration4/before-history.png) | [after-history.png](../.local/iteration4/after-history.png) |
| Consola | [before-console.png](../.local/iteration4/before-console.png) | [after-console.png](../.local/iteration4/after-console.png) |
| Wireshark | [before-wireshark.png](../.local/iteration4/before-wireshark.png) | [after-wireshark.png](../.local/iteration4/after-wireshark.png) |
| Móvil 390 × 1000 | [before-mobile.png](../.local/iteration4/before-mobile.png) | [after-390.png](../.local/iteration4/after-390.png) |
| Tipografía, 1920 × 1080 | [before-type-1920.png](../.local/iteration4/before-type-1920.png) | [after-type-1920.png](../.local/iteration4/after-type-1920.png) |
| Tipografía, 1440 × 900 | [before-type-1440.png](../.local/iteration4/before-type-1440.png) | [after-type-1440.png](../.local/iteration4/after-type-1440.png) |
| Tipografía, 1366 × 768 | [before-type-1366.png](../.local/iteration4/before-type-1366.png) | [after-type-1366.png](../.local/iteration4/after-type-1366.png) |

Las comparativas tipográficas usan zoom 100 %, misma resolución y momento TCP. También se guardan detalles técnicos, error completo, siete anchuras y mensajes móviles TCP/DNS/QUIC/SRTCP. `received/` y `received.diff` preservan la referencia anterior a esta intervención. El alto de las capturas de página completa varía con el contenido.

## Interacciones conservadas

Quince historias específicas GSAP; muestra TCP aprobada; MotionPathPlugin y DrawSVGPlugin; estados al llegar; pausa/reinicio; búsqueda temporal; etapas; avance/retroceso; detalle técnico. No se modificaron las operaciones ni tiempos educativos. Los ajustes JavaScript de esta precisión tipográfica sólo compensan la escala visual de SVG/Canvas.

Selección pasiva sin POST/autoplay, tres pestañas, sincronización `lab:protocol-selected`, consola/comandos, copia, exportación, tokens, API y exclusión de pruebas simultáneas. El visor preparado conserva sus quince PNG originales, procedencia, filtros, tramas, hashes, limitaciones, funcionamiento sin API y modal GSAP interrumpible con Escape y retorno del foco.

El módulo de evidencias representa exclusivamente resultados recibidos. Comprueba los archivos por GET antes de habilitarlos y la firma inicial de PNG/PCAPNG; la ruta por sí sola no demuestra que existan. Cancela consultas anteriores y evita que respuestas tardías habiliten archivos de otra ejecución. Conserva todos los campos originales y la salida técnica exacta.

## Pruebas ejecutadas

Servidor `npm run dev` activo en 4173. Revisiones con Brave/Chromium 157 instalado mediante `LAB_REVIEW_BROWSER=/opt/brave.com/brave/brave`; no se modifica el navegador de los experimentos.

| Comprobación | Resultado real |
| --- | --- |
| `npm run typecheck` | Aprobada |
| `npm run review:flow` | Aprobada: quince timelines completas, llegadas TCP, retroceso, pausa, teclado y movimiento reducido |
| `npm run review:prepared` | Aprobada: quince PNG/hashes, procedencia, sincronización, teclado, modal, interrupción y uso sin API |
| `npm run review:selection` | Aprobada: 30 selecciones visibles y 15 por contrato oculto sin POST/autoplay; un único botón y pestañas persistentes |
| `npm run review:lab` | Aprobada: navegación, copia, consola sin scroll forzado, reproductor y siete anchuras × tres pestañas |
| `npm run review:results` | Aprobada sobre HTTP realmente fallido: estados exactos, error plegado, archivos, descarga del JSON original y contexto histórico |
| `npm run review:type` | Aprobada: estilos computados y SVG en 75 escenas; tres vistas, detalles, resultado real y muestra TCP; zoom 100 % |
| `npm run review:ui` | Ejecutada y fallida en la captura HTTP por dumpcap no disponible/accesible y error secundario `Cannot read properties of null (reading 'trim')` |
| `git diff --check` | Aprobada |

Anchuras funcionales: 1920, 1440, 1280, 1024, 768, 390 y 320 px. La auditoría tipográfica añade 1366 × 768 y utiliza los viewports expresos 1920 × 1080 y 1440 × 900. Sin errores JavaScript ni desbordamiento horizontal de página en las revisiones aprobadas. CLS observado tras corregir la carga: aproximadamente 0,00075 en 1440 y 0 en 390 durante la ventana local; no es métrica de campo ni garantía de cero saltos.

Se midió contraste en quince textos de animación y etiquetas móviles con escala efectiva. Los valores exactos están en `contrast.json` y `labels.json`; no se presenta como auditoría completa WCAG ni benchmark de FPS. Se respeta movimiento reducido y se conserva alternativa por etapas.

Informes: `.local/flow-review/verificacion.json`, `.local/prepared-review/verificacion.json`, `.local/iteration3/selection-review/verification.json`, `.local/iteration4/lab-review/review.json`, `results-review/verification.json`, `typography-review/verification.json`, `contrast.json`, `labels.json` y `capture-errors.json`. Las pruebas de errores usan un rechazo explícito o el mismo resultado real; no generan evidencia positiva ficticia.

## Archivos y alcance

Modificados en esta iteración: `public/index.html`, `lab.css`, `lab-ui.js`, `app.js`, `protocol-flow.js`, `styles.css`, `tokens.css`, `network.js`, `tcp-gsap.css`, `tcp-gsap.html`, `tcp-gsap.js`, `package.json`, `DESIGN.md` y `docs/SKILLS.md`.

Creados: `public/evidence-view.js`, `public/evidence.css`, `public/typography.css`, `src/review-results.ts`, `src/review-type.ts` y este informe. Se adaptaron las pruebas frontend existentes al selector oculto sin retirar sus exigencias. El diff acumulado incluye archivos de iteraciones anteriores que permanecen conservados.

Se comprobó mediante Git que siguen intactos `src/individual.ts`, `validate.ts`, `analyze.ts`, `capture.ts`, `services.ts`, `dns.ts`, `protocols.ts`, `suite.ts`, `run-manager.ts`, `lab-server.ts` y `public/scenarios.js`. Las imágenes preparadas, manifiesto, hashes y vendor no se modifican. Skills consultadas y su aplicación concreta: [SKILLS.md](SKILLS.md).

Estado final: rama `diego/redesign-ui-ux`, cambios locales sin commit. `git diff --stat`: **17 archivos seguidos, 632 inserciones y 500 eliminaciones**, acumulado de las iteraciones. El comando no incluye los archivos nuevos sin seguimiento, que siguen disponibles y se enumeran en `git-status.txt`. Salida completa en `.local/iteration4/git-diff-stat.txt`; comprobación de componentes protegidos vacía en `protected-diff.txt`.

## Limitaciones pendientes

El entorno carece de dumpcap, TShark, Wireshark y Chrome estable para la captura experimental. El backend añade un error al tratar una salida nula; queda documentado como incidencia independiente, sin intervenir sobre él.

No se pudo revisar un resultado nuevo verificado ni abrir un PCAPNG nuevo en Wireshark. Sí se probó un fallo real y la descarga de su JSON realmente generado. La selección de tramas se mantiene y su comprobación depende de que la ejecución devuelva paquetes; este intento no los produjo. No se declaran 15/15 protocolos experimentales, ni se ejecutaron nuevamente `verify` o `review:individual`. Móvil se revisó mediante emulación, sin teléfono físico.
