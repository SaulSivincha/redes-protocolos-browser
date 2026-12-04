# Diseño del laboratorio

## Dirección vigente

Herramienta técnica en español, con participantes, mensajes y evidencias como contenido principal. Este refinamiento continúa las tres iteraciones anteriores. Las reglas actuales sustituyen la composición histórica de cabecera y explicación azules; los informes anteriores conservan el historial.

- **Superficies claras y color funcional.** El usuario precisó «Actualmente existe demasiado azul sólido». Cabecera blanca y explicación pálida; azul para identidad, selección y ejecución; turquesa para recorridos y posición; amarillo para negociación o evidencia pendiente; verde para confirmaciones identificadas; rosa para incidencias. Los cinco colores y sus derivados se definen en `public/tokens.css`.
- **La escena sigue siendo protagonista.** Aproximadamente 65 % para la escena y 35 % para la explicación en escritorio; composición apilada en móvil. Se conservan equipos, símbolos, mensajes, direcciones y etapas.
- **Menos rótulos, mejor lectura.** Se retiran «Cuaderno de comunicaciones», «Mesa de trabajo», «Simulador de intercambios» y «Lectura del intercambio». Las advertencias sobre ilustración y evidencia permanecen visibles.
- **Procedencia explícita.** «Última prueba realizada: HTTP. Ahora estás explorando DNS» identifica la diferencia entre selección y evidencia histórica. Un fallo previo de HTTP no se atribuye a DNS.

Estas reglas recogen precisiones expresas del usuario; no se registran como preferencias inferidas.

## Composición y tipografía

Cabecera compacta con marca y enlaces internos. El estado real de `/api/session` aparece junto al control de ejecución; que responda no certifica las dependencias de captura. El índice ofrece búsqueda y seis grupos funcionales, sin presentarlos como clasificación OSI. Los estados históricos usan indicadores discretos con descripción accesible; el protocolo activo conserva borde y fondo propios. En móvil, sólo el índice se desplaza horizontalmente.

Categoría, nombre, denominación completa y descripción se agrupan junto a una sola acción de ejecución y la opción de mostrar Chrome. Las pestañas **Animación, Consola y Wireshark** aparecen directamente debajo. El selector interno de animación permanece oculto como contrato de compatibilidad; el índice es la fuente visible de selección.

La interfaz usa la fuente del sistema. IBM Plex Mono local se reserva para comandos, registros, campos, hashes y mensajes técnicos. La precisión posterior del usuario exige base de 16 px y escala centralizada en rem: título 44 px en escritorio y 40 px en móvil; secciones 26 px; subtítulos 19 px; texto general y controles 16 px; protocolos 16 px; participantes 17 px; tablas/resultados 15 px; consola y datos técnicos 14 px; etiquetas secundarias 13 px; advertencias 14 px. Los textos generales usan interlineado 1,6. Las variables viven en tokens.css y typography.css asigna los roles compartidos, sin reducirlos en móvil para forzar el encaje.

Las etiquetas SVG compensan el viewBox para conservar 14 px físicos a zoom 100 %, en el reproductor de quince protocolos y en la muestra TCP. Canvas hereda el tamaño técnico y la fuente local. Los nombres envuelven por palabras sin partir «Navegador». Los controles se reorganizan y los espacios se compactan, conservando el tamaño legible.

Espacios de 4, 8, 12, 16, 24 y 32 px, divisores discretos y superficies neutras agrupan contenidos. Radios de 4–8 px, sin sombras decorativas. `lab.css` contiene la composición de aplicación; `evidence.css` separa los resultados y `typography.css` aplica la escala común. Se mantiene la base compartida con la muestra TCP.

## Reproductor y microinteracciones

Los quince guiones específicos permanecen en `protocol-stories.js`. El motor utiliza GSAP Timeline, MotionPathPlugin y DrawSVGPlugin locales. La lógica aprobada de TCP, sus tiempos y sus estados al llegar se conservan. No se agrega el selector de velocidad descartado por la [guía del compañero](docs/GUIA-ANIMACIONES-GSAP.md).

Reproducción/pausa, reinicio, posición, reloj, etapas y avance/retroceso forman un reproductor único. La barra tiene apariencia propia y conserva un range accesible mediante teclado. El progreso usa transform; las etiquetas se ajustan al construir o redimensionar, sin medir layout en cada frame. Se evitan escrituras de textos y atributos que no han cambiado.

Hover y pulsación duran 120 ms; escala 0,98 sólo al presionar, sin desplazar el foco. No se animan tablas, cifras ni entradas de secciones. Movimiento reducido elimina la transformación; la explicación sigue disponible por etapas estáticas. El diálogo Wireshark conserva ampliación GSAP interrumpible, Escape, cierre por fondo/botón y retorno del foco.

## Selección, explicación y prueba

- Seleccionar, incluso el protocolo activo o desde Wireshark, prepara y pausa: no inicia animación, POST, captura ni servicios.
- Un único botón visible inicia pruebas reales. La consola conserva comandos expertos con Enter y `lab.probar()`; copiar no ejecuta.
- Cambiar de pestaña conserva posición y datos sin reanudar la animación.
- Las etapas del backend no controlan el reloj GSAP. Los estados running, verified, incomplete y failed siguen perteneciendo al ejecutor.
- El mapa auxiliar empieza pausado, vuelve a pausa al seleccionar y permanece disponible en un desplegable.

Se conservan `lab:protocol-selected` con el identificador en detail, API, tokens de sesión y exclusión de pruebas simultáneas.

## Resultados y errores

Resultados muestra contexto del protocolo y tres comprobaciones con datos reales de navegador, paquetes e integridad. Dos columnas agrupan navegador y tramas TShark; se apilan en móvil. JSON, campos de trama y error completo quedan en desplegables. Los paquetes conservan sus campos originales y selección accesible.

Un error que menciona dumpcap se presenta como problema del entorno de captura, con explicación breve y mensaje exacto plegado. No se presenta como fallo demostrado del protocolo. La consola conserva toda la salida.

`evidence-view.js` sólo presenta datos recibidos. Antes de habilitar archivos comprueba su acceso por GET —el servidor no admite HEAD— y firma inicial de PNG/PCAPNG cuando corresponde. Una ruta declarada no basta para anunciar disponibilidad. Las consultas anteriores se cancelan y sus respuestas tardías no habilitan archivos de otra ejecución. Descargas y apertura de Wireshark se agrupan; las ausentes se marcan y deshabilitan.

No se modifican capturas preparadas, píxeles, manifiesto, hashes, criterios ni backend. No se inventan resultados ni métricas.

## Accesibilidad, estabilidad y revisión

HTML semántico, foco visible, controles principales de 44 px, pestañas con teclado y selección con descripción accesible. El estado no depende sólo del color. Cadenas extensas se envuelven o desplazan dentro del panel.

Se reserva geometría de imagen, participantes y navegación. Scrollbar-gutter estable evita cambios de ancho. El estado preview se declara desde HTML: se corrigió un salto inicial de 36,8 px al ocultar tardíamente su cabecera auxiliar. El reloj reserva ancho y su etiqueta móvil, altura. Las cifras CLS son observaciones locales, no métricas de campo ni garantía de cero saltos.

Se abren y examinan capturas reales de escritorio, móvil, mensajes en viaje, detalles, consola, Wireshark y una ejecución fallida real. No se certifica 60 FPS ni una auditoría completa WCAG. Informe vigente: [refinamiento visual](docs/REFINAMIENTO-VISUAL.md). Historial: [primera revisión](docs/REDISENO-REVISION.md), [segunda](docs/SEGUNDA-ITERACION.md) y [tercera](docs/TERCERA-ITERACION.md). Capturas actuales en `.local/iteration4/`, separadas de evidencias experimentales.
