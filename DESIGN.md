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

Cabecera con dos destinos, título breve y acción principal. Área de trabajo de dos columnas: escena abstracta de conexiones a la izquierda y consola operativa a la derecha. En móvil se apilan, conservando controles y comandos. Una cuadrícula de 15 controles permite ejecutar cada protocolo y exportar los resultados. Cada control muestra el estado de su prueba. Debajo aparece la evidencia de la última ejecución: resultado de Chrome, tramas seleccionables, criterio, límites y apertura en Wireshark.

## Movimiento

Una esfera geométrica de nodos gira lentamente; mensajes recorren algunos enlaces. Es una representación conceptual, no una visualización de tráfico capturado. No se añaden contadores de paquetes ficticios.

La animación se pausa con control visible, hover, foco, salida de pantalla y pestaña oculta. Con `prefers-reduced-motion: reduce` se conserva una escena estática completa. El dibujo se limita al canvas y la densidad de píxeles se limita a 2.

## Estados y datos

Los controles muestran ejecución, éxito y error. Los comandos permitidos se ejecutan mediante funciones explícitas, sin `eval`. El resultado aparece en pantalla y en la consola real de DevTools. La exportación JSON contiene los resultados de la sesión. Una prueba del navegador correcta no se presenta como una captura Wireshark verificada.

## Skills aplicadas

Hallmark: pantalla de aplicación, tokens, legibilidad, foco, estados y revisión en Chrome. Impeccable: movimiento, reducción de movimiento y revisión visual independiente. Se conservan los ganchos `runWebSocket`, `runRtc`, `#media` y `#result` del piloto.
