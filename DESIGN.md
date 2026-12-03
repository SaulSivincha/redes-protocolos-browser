# Diseño del laboratorio

Pantalla operativa de un trabajo académico. El usuario ejecuta comunicaciones reales en el navegador, lee los resultados en una consola y después los contrasta con una captura de paquetes.

## Paleta de cuatro colores

| Color | Hex | Función |
|---|---|---|
| Blanco frío | `#F5F6F8` | Fondo del laboratorio y texto sobre acciones azules |
| Grafito | `#202938` | Texto principal y geometría de la red |
| Azul tinta | `#3459A6` | Acción principal, mensajes y resultados correctos |
| Cobre | `#9C552D` | Errores o situaciones que requieren revisión |

Paneles, divisores y texto secundario se derivan mediante `color-mix` de estos cuatro colores. No hay una quinta base cromática. La paleta vive en `public/tokens.css`.

## Tipografía y composición

Space Grotesk 400/500 para la interfaz; IBM Plex Mono 400 exclusivamente para comandos y datos. Fuentes WOFF2 locales con sus licencias, sin peticiones a proveedores de fuentes durante las capturas del laboratorio.

Cabecera con dos destinos, título breve y acción principal. Área de trabajo de dos columnas: escena abstracta de conexiones a la izquierda y panel con pestañas Animación/Consola a la derecha. La pestaña Animación abre por defecto y explica los intercambios del protocolo seleccionado mediante participantes etiquetados, una flecha curva y un mensaje en movimiento. En móvil se apilan, conservando controles y comandos. Una cuadrícula de 15 controles permite ejecutar cada protocolo y exportar los resultados. Cada control muestra el estado de su prueba. Debajo aparece la evidencia de la última ejecución: resultado de Chrome, tramas seleccionables, criterio, límites y apertura en Wireshark.

## Movimiento

Una esfera geométrica de nodos gira lentamente; mensajes recorren algunos enlaces. Es una representación conceptual, no una visualización de tráfico capturado. No se añaden contadores de paquetes ficticios.

La animación se pausa con control visible, hover, foco, salida de pantalla y pestaña oculta. Con `prefers-reduced-motion: reduce` se conserva una escena estática completa. El dibujo se limita al canvas y la densidad de píxeles se limita a 2.

El movimiento explicativo utiliza SVG y Web Animations API, sin dependencias adicionales. Cada mensaje recorre una curva en 1000 ms con desaceleración; cada paso permanece 3 segundos antes de avanzar. Es una secuencia finita, con pausa y avance manual. Se detiene fuera de pantalla, en una pestaña oculta del panel o del navegador. Con movimiento reducido el mensaje se conserva en destino y la flecha permanece visible; las ejecuciones reales no inician reproducción automática en ese modo.

La selección de protocolo permite explorar antes de ejecutar. Al ejecutar, los pasos se habilitan según los eventos de preparación, acción y análisis del servidor. La temporización interna de los mensajes es ilustrativa. El texto aclara que no representa paquetes capturados ni tiempos de red. El veredicto y las referencias de tramas sólo aparecen a partir de una respuesta real del ejecutor; un fallo conserva su estado de incidencia.

## Estados y datos

Los controles muestran ejecución, éxito y error. Los comandos permitidos se ejecutan mediante funciones explícitas, sin `eval`. El resultado aparece en pantalla y en la consola real de DevTools. La exportación JSON contiene los resultados de la sesión. Una prueba del navegador correcta no se presenta como una captura Wireshark verificada.

## Skills aplicadas

Hallmark: pantalla de aplicación, tokens, legibilidad, foco, estados y revisión en Chrome. Impeccable: movimiento, reducción de movimiento y revisión visual independiente. Se conservan los ganchos `runWebSocket`, `runRtc`, `#media` y `#result` del piloto.

## Referencia aprobada para las próximas animaciones

La muestra `public/tcp-gsap.html` establece la dirección aprobada: dos equipos unidos por un enlace, símbolos de mensaje etiquetados que viajan por él y estados que cambian al recibirlos. La explicación lateral es breve; campos, números e historial quedan en «Ver detalle técnico», cerrado por defecto. Sin selector de velocidad ni rectángulo relleno como mensaje.

La implementación está en `tcp-gsap.html`, `tcp-gsap.css` y `tcp-gsap.js`, con GSAP, MotionPathPlugin y DrawSVGPlugin locales. Es una muestra independiente para TCP. La primera animación de la página principal, descrita arriba, conserva su integración funcional pero su propuesta visual fue descartada como referencia. Los siguientes protocolos deben seguir la muestra GSAP adaptando sus participantes y eventos reales.

## Evidencia preparada de Wireshark

El panel principal incorpora una tercera pestaña Wireshark. Presenta una captura auténtica a pantalla completa por protocolo, con selección, ampliación, fecha y detalle de procedencia plegable. La advertencia de evidencia preparada permanece visible; las imágenes no representan las nuevas ejecuciones de la sesión. El visor funciona sin la API del ejecutor y conserva los límites de evidencia cifrada junto a la imagen.

El visor sitúa el control de ampliación en la esquina superior derecha de la captura. La apertura del modal crece desde la miniatura mediante GSAP, con desplazamiento y escala uniformes y fondo gradual; el cierre es más rápido. El modo de movimiento reducido presenta el modal sin transición espacial y se conserva el retorno de foco.
