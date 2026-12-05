# Revisión del rediseño del laboratorio

Informe histórico de la primera iteración. La corrección posterior y el reproductor GSAP integrado están descritos en [SEGUNDA-ITERACION.md](SEGUNDA-ITERACION.md).

Fecha: 3 de diciembre de 2026. Rama de trabajo: `diego/redesign-ui-ux`. El árbol estaba limpio al comenzar. No se crearon commits ni se realizó push o merge.

## Auditoría inicial

Se revisaron README.md, DESIGN.md, docs/SKILLS.md, HTML, estilos, tokens, app.js, protocol-flow.js, network.js, prepared-wireshark.js, muestra TCP y los tres scripts de revisión existentes. Capturas iniciales reales: `.local/redesign/before-desktop.png` y `before-mobile.png`.

| Antes | Después | Motivo |
| --- | --- | --- |
| Esfera abstracta ocupa casi media pantalla | Diagrama de protocolo en la superficie principal, mapa auxiliar compacto | La explicación técnica requiere prioridad |
| Título «La comunicación, a la vista» y navegación separada de la selección | Nombre, función y categoría del protocolo junto a la ejecución | Identificar el contexto sin buscarlo debajo del panel |
| Quince botones sin agrupación funcional | Navegación con seis grupos, búsqueda y teclado | Facilitar exploración sin iniciar pruebas |
| Misma tonalidad azul para acciones y éxitos | Tokens semánticos con cinco colores y variantes de texto contrastadas | Distinguir identidad de resultado |
| Consola arrastra siempre al final | Autoseguimiento sólo al estar cerca del final | No interrumpir la lectura de registros |
| La navegación aparece después de cargar JS | Reserva de espacio móvil para navegación y participantes | Reducir desplazamientos en carga fría |
| Avance salta de fila a 320 px y etiquetas pisan nodos | Transporte de tres columnas y etiquetas bajo el mapa | Mantener controles y datos legibles |

## Contratos conservados

Se mantienen todos los IDs previos de integración, los 15 botones `[data-test]` y sus estados, `#media`, `#result`, `runWebSocket`, `runRtc`, el catálogo cerrado y la exclusión de pruebas simultáneas. El estado `#console-state` pasa a la cabecera, conservando su ID y alimentación real.

`lab:protocol-selected` conserva un identificador de protocolo como `detail`; `lab:preview` sigue solicitando una selección sin ejecutar tráfico. La búsqueda y el nuevo panel de navegación utilizan botones independientes de ejecución. No cambian `/api/session`, `/api/runs`, tokens, puertos ni mecanismos de captura. Los ocho módulos experimentales protegidos permanecen intactos.

Las tres pestañas siguen operativas y accesibles por teclado. Las imágenes, manifiesto, hashes y archivos originales de Wireshark permanecen sin cambios. La ampliación conserva GSAP, Escape, botón, fondo, interrupción durante apertura, reducción de movimiento y restauración de foco. La visualización sin API fue comprobada por la prueba existente.

## Archivos

Modificados: DESIGN.md, docs/SKILLS.md, package.json, public/index.html, public/tokens.css, public/app.js, public/network.js, public/protocol-flow.js, src/review-ui.ts, src/review-flow.ts y src/review-prepared.ts.

Creados: public/lab.css, public/lab-ui.js, src/review-lab.ts y este informe. Los originales public/styles.css, public/base.css, prepared-wireshark.js y los tres archivos de la muestra TCP conservan su contenido; los estilos compartidos reciben la nueva paleta mediante tokens.

Los scripts de revisión admiten `LAB_REVIEW_BROWSER` para elegir un ejecutable de navegador de revisión. Si se omite, siguen utilizando Chrome. No se cambia el navegador experimental. Las aserciones existentes se conservan. En review:ui se desplaza el mapa al área visible antes de comprobar su reproducción, porque ahora está debajo de la mesa y su IntersectionObserver pausa correctamente fuera de pantalla.

## Skills consultadas y aplicación

No estaban instaladas en los directorios inspeccionados. Se descargaron las fuentes para leerlas en `/tmp`, sin instalar dependencias del proyecto. Las revisiones y procedencia están registradas en docs/SKILLS.md.

| Skills | Aplicación concreta |
| --- | --- |
| emil-design-eng, animate | Respuesta breve de pulsación, foco inmediato y tokens de duración |
| improve-animations, review-animations | Inventario WAAPI/GSAP/canvas, propósito, interrupción y revisión final |
| find-animation-opportunities, remove-animations | Retirar esfera; no introducir entradas de secciones ni transiciones de navegación |
| choreograph | Mantener mensajes secuenciales; no animar todos los participantes simultáneamente |
| animation-performance | Eliminar geometría esférica y lectura de estilos por frame; conservar cancelación y pausas |
| break-ui | Anchuras pequeñas, estados vacíos de búsqueda, textos técnicos reales y revisión visual |
| fix-layout-shift | Medir carga fría, identificar construcción tardía y reservar el espacio final |
| mobile-native | Botones táctiles, inputs de 16 px en puntero grueso, banda interna y viewport adaptable |
| learn-taste | Documentar las restricciones visuales expresas del usuario en DESIGN.md |
| gsap-core, gsap-plugins, gsap-timeline | Revisar los tweens interrumpibles del modal, registro de plugins y timeline TCP existente; conservarlos |

No se afirma completar todos los procedimientos opcionales de cada skill: no hay filmación comparativa de CLS, ensayo físico de teléfono ni perfil de GPU/60 FPS. La selección de protocolo no reconstruye las secuencias desde cero: se conservan sus comportamientos específicos y se añade control de velocidad, reinicio y una secuencia textual navegable.

## Pruebas ejecutadas

El servidor se inició con `npm run dev` y sigue disponible en `http://127.0.0.1:4173`. El sandbox impedía IPC de tsx y abrir el navegador; esas operaciones se ejecutaron con la aprobación de escalación correspondiente.

| Comando | Resultado real |
| --- | --- |
| npm run typecheck | Aprobado, también tras las modificaciones finales |
| npm run doctor | Falló: faltan Chrome estable, TShark, dumpcap y Wireshark |
| npm run dev | Servidor iniciado correctamente |
| npm run review:flow | Aprobado en Brave/Chromium: 15 secuencias, pasos, pausa, ocultación, teclado, movimiento reducido y error del ejecutor |
| npm run review:prepared | Aprobado en Brave/Chromium: 15 PNG auténticos, hashes, procedencia, limitaciones, selección sincronizada, modal, Escape durante apertura, foco, vistas pequeñas y uso sin API |
| npm run review:lab | Aprobado en Brave/Chromium: 15 selecciones, búsqueda, vacío, Home/End/Enter, 2×, reinicio, mensajes seleccionables, copia exacta, errores de comando, limpieza y scroll de consola |
| npm run review:ui | Ejecutado: llega al intento HTTP real y falla por dumpcap no disponible; el backend también devuelve `Cannot read properties of null (reading 'trim')` en esa ruta de fallo |
| npm run review:individual / npm run verify | No ejecutados: no se cumplen las dependencias y permisos requeridos |
| git diff --check | Aprobado |

Para repetir las revisiones en este entorno:

```bash
LAB_REVIEW_BROWSER=/opt/brave.com/brave/brave npm run review:flow
LAB_REVIEW_BROWSER=/opt/brave.com/brave/brave npm run review:prepared
LAB_REVIEW_BROWSER=/opt/brave.com/brave/brave npm run review:lab
```

No se certifican 15 protocolos verificados en una ejecución experimental nueva. Las 15 secuencias y los 15 archivos preparados son comprobaciones distintas de una prueba de captura real.

## Revisión visual, accesibilidad y estabilidad

Se abrieron y examinaron las capturas de escritorio, 390 px, 320 px y Wireshark, con una segunda corrección de composición y controles. Las tres pestañas se comprobaron a 1920, 1440, 1280, 1024, 768, 390 y 320 px: 21 combinaciones sin desbordamiento horizontal de página. Se mantienen scroll interno para tablas y lectura completa de hashes. No se detectaron errores JavaScript en las revisiones aprobadas.

Los contrastes calculados de pares de tokens de texto superan 4,5:1: texto/superficie 17,59; secundario/fondo 5,08; blanco/azul 7,08; éxito oscuro/blanco 7,16; advertencia oscura/blanco 6,44; error oscuro/blanco 6,66; error/consola 4,84; turquesa/consola 11,47. Es una comprobación de estos pares, no una auditoría automatizada completa WCAG.

Carga fría con caché deshabilitada, latencia 150 ms y descarga 200000 bytes/s. Suma observada de entradas Layout Instability sin entrada reciente durante la ventana medida:

| Anchura | Primera pasada | Tras reservar espacio |
| --- | --- | --- |
| 1440 px | 0,030277 | 0,011576 |
| 390 px | 0,127758 | 0,000230 |

Estos datos son observaciones de una ejecución, no métricas de campo ni garantía de CLS cero. JSON en `.local/redesign/review-first-pass.json` y `review.json`.

## Capturas comparativas y artefactos

Fuera de las evidencias experimentales, en `.local/redesign/` (ignorado por Git):

- `before-desktop.png` / `after-desktop.png`: pantalla inicial de 1440 px.
- `before-mobile.png` / `after-mobile.png`: pantalla inicial de 390 px.
- `after-1920.png`, `after-1440.png`, `after-1280.png`, `after-1024.png`, `after-768.png`, `after-390.png`, `after-320.png`: TCP con selección de SYN + ACK y secuencia expandida.
- `after-wireshark.png`: visor preparado con sus metadatos y advertencia.
- `cold-1440.png`, `cold-390.png`, `review.json`, `review-first-pass.json`, `contrast.json`.

Las pruebas existentes guardan además `.local/flow-review/verificacion.json` y `.local/prepared-review/verificacion.json`, con sus capturas del modal y movimiento reducido.

## Límites pendientes

La descarga pcapng y apertura de Wireshark de una ejecución nueva no pudieron validarse aquí. Sus enlaces y handlers se conservan. No se corrige el error secundario del backend en la ruta de fallo de dumpcap, para evitar ampliar el alcance a los módulos experimentales. Se requiere el entorno de captura del README para ejecutar review:ui completo, review:individual y verify. La revisión móvil utiliza emulación; queda pendiente la comprobación táctil en dispositivo físico. No se generaron vídeos comparativos ni una auditoría exhaustiva de lector de pantalla.
