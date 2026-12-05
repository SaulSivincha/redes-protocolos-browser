# Guía para continuar las animaciones de protocolos con GSAP

Este documento entrega el contexto que no aparece en el historial de Git. El código está en [SaulSivincha/redes-protocolos-browser](https://github.com/SaulSivincha/redes-protocolos-browser). La referencia visual aprobada es la **muestra TCP minimalista con dos equipos conectados por un enlace**, disponible en `http://127.0.0.1:4173/tcp-gsap.html` al ejecutar el proyecto.

El encargo es implementar las animaciones de los **otros 14 protocolos** manteniendo esa dirección visual y adaptando la historia a lo que realmente hace cada prueba. No es necesario reconstruir los servidores ni los experimentos de red.

## 1. Qué se aprobó y qué se descartó

La intención es un punto medio entre una explicación comprensible para alguien sin conocimientos de redes y una demostración con rigor técnico para el docente.

Se aprobó:

- Participantes visibles y etiquetados: navegador, servidor y otros servicios cuando corresponda.
- Un enlace entre los participantes y mensajes que viajan sobre él.
- Un símbolo de mensaje con su nombre: por ejemplo, un pequeño sobre junto a `SYN`. Es una convención visual para representar un segmento, no una forma física del paquete ni un correo electrónico.
- Estados del protocolo que cambian cuando ocurre el evento correspondiente.
- Una explicación lateral con título concreto y un párrafo breve que aclara la función del mensaje.
- Reproducir/pausar, reiniciar, recorrer la línea temporal y seleccionar etapas.
- Números, campos y mensajes anteriores dentro de **«Ver detalle técnico»**, cerrado inicialmente.
- Fuentes locales, paleta clara y movimiento limitado a la comunicación que se explica.

Se descartó:

- La composición de un diagrama de secuencia con líneas verticales y flechas apiladas.
- Mostrar simplemente una imagen del Mermaid o animar un punto genérico con la misma explicación para todos los protocolos.
- Un rectángulo grande y relleno como representación del mensaje.
- El selector de velocidad y la exposición permanente de contadores, números de secuencia, tablas y metadatos duplicados.

La representación debe ser específica de cada protocolo. No copiar el handshake TCP para UDP, IP o protocolos multimedia.

## 2. Archivos que debes leer

Las rutas de esta guía son relativas a la raíz del repositorio.

| Archivo | Para qué sirve |
|---|---|
| [`public/tcp-gsap.html`](https://github.com/SaulSivincha/redes-protocolos-browser/blob/main/public/tcp-gsap.html) | Estructura aprobada: controles, equipos, enlace SVG, mensaje, explicación y detalle plegable. |
| [`public/tcp-gsap.css`](https://github.com/SaulSivincha/redes-protocolos-browser/blob/main/public/tcp-gsap.css) | Estilo de la muestra, adaptación móvil y aspecto del símbolo de mensaje. Los últimos bloques contienen los ajustes minimalistas. |
| [`public/tcp-gsap.js`](https://github.com/SaulSivincha/redes-protocolos-browser/blob/main/public/tcp-gsap.js) | Timeline GSAP, estados, mensajes, reproducción, pausa, búsqueda y reducción de movimiento. |
| `public/tokens.css` y `public/styles.css` | Paleta, fuentes locales y estilos compartidos que importa la muestra. |
| `public/vendor/gsap/` | GSAP, DrawSVGPlugin y MotionPathPlugin servidos localmente; incluye NOTICE. |
| `src/protocols.ts` | Catálogo real: identificadores, nombres y escenario que ejecuta cada botón. |
| `src/individual.ts` | Preparación de una prueba, apertura de Chrome, acción real, captura y validación. |
| `public/scenarios.js` | Solicitudes HTTP, eco WebSocket y construcción de los dos extremos WebRTC. |
| `src/validate.ts` | Criterios concretos que permite afirmar cada evidencia. Es la referencia para el veredicto técnico. |
| `docs/diagramas/` | Un diagrama Mermaid y un SVG por protocolo. Usar su contenido como guion, no su disposición visual. |
| `docs/VALIDACION.md` y `docs/VALIDACION-INDIVIDUAL.md` | Resultados documentados y límites de las evidencias. |

### Hay dos implementaciones visuales en el repositorio

`public/index.html`, `public/app.js` y `public/protocol-flow.js` contienen una primera integración de pestañas Animación/Consola con explicaciones de los 15 protocolos. **Esa primera propuesta visual fue rechazada**. Puede servir para entender la comunicación con el ejecutor, pero no como referencia estética.

`public/tcp-gsap.html` es una muestra independiente y es la referencia aprobada. Su reproducción **no ejecuta una prueba de red**, no llama a la API de capturas y no está conectada todavía a los botones de ejecución de la página principal. La ampliación a GSAP de los otros protocolos sigue pendiente.

## 3. Cómo abrir la muestra

```bash
git clone https://github.com/SaulSivincha/redes-protocolos-browser.git
cd redes-protocolos-browser
npm ci
npm run dev
```

Abrir `http://127.0.0.1:4173/tcp-gsap.html`. El servidor muestra su dirección en terminal. Si ese puerto ya está ocupado, puede ejecutarse `npm run dev -- --port 4174` y cambiar la dirección del navegador.

Para **ver la muestra** se necesita el entorno Node del proyecto y OpenSSL, utilizado por el servidor al preparar HTTPS. Las pruebas reales requieren además Chrome, permisos de captura y los servicios indicados en el README; no hace falta ejecutar Docker ni capturar tráfico para revisar únicamente esta animación.

No abrir el HTML directamente como `file://`: trabajar con el servidor local y los recursos del proyecto.

## 4. Cómo funciona la muestra TCP

### Estructura y recursos

La muestra usa HTML, CSS, SVG y JavaScript sin React. Los scripts cargan, en este orden:

1. `vendor/gsap/gsap.min.js`.
2. `vendor/gsap/DrawSVGPlugin.min.js`.
3. `vendor/gsap/MotionPathPlugin.min.js`.
4. `tcp-gsap.js`.

Los plugins se registran con `gsap.registerPlugin(DrawSVGPlugin, MotionPathPlugin)`. La dependencia está declarada en `package.json` y fijada en `package-lock.json`. No agregar una CDN: los recursos deben seguir disponibles localmente y no generar peticiones externas durante el laboratorio. Conservar las cabeceras y el NOTICE de la biblioteca.

### Escena SVG

- `#tcp-diagram`: escena de dos equipos, sin eje vertical de tiempo.
- `#tcp-path-1` a `#tcp-path-4`: recorridos invisibles que utiliza MotionPath; el segundo tiene el sentido inverso.
- `#tcp-packet`: grupo que contiene el símbolo de mensaje y `#tcp-packet-name`.
- `.tcp-packet-bounds`: rectángulo invisible que mantiene una caja de alineación estable; **no es la representación visual rechazada**. Eliminarlo sin reajustar MotionPath puede desplazar el mensaje.
- `#tcp-link-active`: trazo que se activa al establecerse la conexión.
- `#tcp-client-halo` y `#tcp-server-halo`: énfasis breve sobre quien recibe un mensaje.

El SVG usa `viewBox="0 0 900 300"`. CSS adapta el tamaño a la columna disponible. Las coordenadas son unidades del SVG, no píxeles fijos de la ventana.

### Tiempo y estados

La timeline maestra está inicialmente pausada y dura 22 segundos. Las etapas comienzan en `[0, 1, 6, 11, 16]`; las posiciones estables para saltar de etapa son `[0, 5.5, 10.5, 15.5, 22]`.

Cada mensaje empieza a viajar 0,35 s después de comenzar su etapa, tarda 2,7 s y llega en `inicio + 3.05`. El historial se revela al llegar, no al salir. MotionPath mueve el mensaje y DrawSVG activa el enlace tras el tercer intercambio.

| Momento ilustrativo | Cliente | Servidor | Evento |
|---|---|---|---|
| Inicio | CLOSED | LISTEN | Todavía no hay conexión. |
| Desde 1 s | SYN-SENT | LISTEN | El cliente envía SYN. |
| Desde 4,05 s | SYN-SENT | SYN-RECEIVED | El servidor recibe SYN. |
| Desde 9,05 s | ESTABLISHED | SYN-RECEIVED | El cliente recibe SYN + ACK. |
| Desde 14,05 s | ESTABLISHED | ESTABLISHED | El servidor recibe ACK. |
| Desde 16 s | ESTABLISHED | ESTABLISHED | Comienza el envío HTTP ilustrativo. |

`SEQ 100` y `SEQ 500` son valores de ejemplo. Los reconocimientos son `ACK 101` y `ACK 501`; SYN consume una posición en su secuencia. El GET posterior no es un cuarto mensaje del handshake.

**Estos tiempos sirven para explicar y leer. No son latencias medidas.**

### Renderizado y controles

`render()` calcula el estado a partir de `timeline.time()`: etapa, estados de los extremos, título, explicación, mensaje y número de intercambios completados. Esto permite avanzar y retroceder sin dejar datos de una etapa posterior.

`narratives` contiene seis valores por etapa: sección interna, título, explicación, campo del cliente, campo del servidor y observación técnica. Parte de esos datos está plegada u oculta, pero conserva sus identificadores porque JavaScript los actualiza.

No borrar nodos como `#tcp-field-a`, `#tcp-field-b`, `#tcp-insight`, `#tcp-wire-detail` o `#tcp-history-count` sólo porque no se ven inicialmente. Si se cambia la estructura, actualizar todas sus referencias.

Al construir varias animaciones sobre el mismo mensaje, las siguientes llamadas `fromTo` usan `immediateRender: false` para que una etapa futura no coloque el mensaje antes de tiempo. No reemplazar la timeline por cadenas de `setTimeout`.

## 5. Cómo construir las otras animaciones

1. Leer el diagrama del protocolo, el escenario ejecutado y el criterio en `src/validate.ts`.
2. Escribir el guion: participantes, mensajes, sentido, evento de llegada, estados y qué se verificará. Separar acciones de la aplicación y mensajes del protocolo.
3. Componer una escena con los participantes necesarios. Dos equipos bastan para muchos casos; DNS y TURN necesitan servicios intermedios. En WebRTC, A y B son dos extremos dentro del mismo Chrome temporal.
4. Preparar los recorridos y un mensaje etiquetado. Conservar la composición minimalista y la explicación visible de una o dos frases por etapa.
5. Crear la timeline con etiquetas y puntos de llegada. Actualizar estados e historial según los eventos que se explican.
6. Mantener navegación temporal, pausa, reinicio y detalle técnico plegable. El modo de movimiento reducido muestra etapas completas sin desplazamientos.
7. Verificar reproducción completa, saltos hacia atrás, reinicio y móvil antes de integrar en la página principal.

Para un primer prototipo se puede copiar la estructura de la muestra a archivos propios. Al integrar varios protocolos, conviene extraer el reproductor y el estilo compartidos, y dejar participantes, mensajes, recorridos, textos y estados en datos por protocolo. Esa abstracción **todavía no existe** en la muestra actual. No basta con cambiar el texto `TCP` por otro nombre: sus tiempos y estados están escritos específicamente para TCP.

## 6. Guion mínimo por protocolo pendiente

Los criterios detallados permanecen en `src/validate.ts`. Esta tabla orienta la escena que debe explicar la prueba existente.

| Protocolo / id | Participantes y representación | Intercambios o pasos esenciales | Límite que debe respetarse |
|---|---|---|---|
| HTTP / `http` | Chrome y servidor local | GET con nonce; respuesta 200 con ese nonce; comparación. | Correlacionar la respuesta de esa solicitud, no cualquier 200. |
| DNS / `dns` | Chrome, resolvedor DoH local y servidor HTTP | Consulta A de un nombre nuevo de `redes.test`; respuesta 127.0.0.1; navegación a esa dirección. | DNS está dentro de HTTPS. Se descifra sólo con claves del perfil temporal; no es una consulta DNS inventada por JavaScript. |
| UDP / `udp` | Extremos WebRTC A y B | Compartir candidatos; intercambiar datagramas en sus puertos; observar estadísticas. | UDP no tiene handshake ni ACK de entrega propios. Las respuestas pertenecen a los protocolos que transporta. |
| IPv4 / `ipv4` | Chrome, pila del sistema y servidor 127.0.0.1 | Encapsular la solicitud TCP/HTTP en IPv4; entregar y devolver respuesta local. | No dibujar un router o Internet como parte obligatoria: se usa loopback. |
| IPv6 / `ipv6` | Chrome y servidor ::1 | Navegar mediante ::1; solicitud y respuesta encapsuladas en IPv6. | No afirmar conectividad IPv6 a Internet. |
| TLS / `tls` | Chrome y servidor HTTPS | ClientHello; negociación resumida; HTTP cifrado. | Certificado local aceptado sólo en el contexto temporal; distinguir negociación y datos protegidos. |
| WebSocket / `websocket` | Chrome y servidor eco | Upgrade HTTP; 101; mensaje único; eco del mismo texto. | Mantener el canal bidireccional y no dibujar cada mensaje como una nueva solicitud HTTP. |
| QUIC / `quic` | Chrome y Caddy | QUIC Initial sobre UDP; negociación integrada; solicitud y respuesta HTTP/3. | Mostrar h3 como aplicación sobre QUIC; no establecer TCP para este intercambio. |
| STUN / `stun` | Extremos WebRTC A y B | Comprobaciones ICE con Binding Request y Binding Success Response. | En este escenario no se usa un servidor STUN público; los extremos intercambian STUN entre sí. |
| TURN / `turn` | A, coturn y B | Allocate y autenticación; direcciones relay; tráfico retransmitido. | El par seleccionado debe ser relay en ambos extremos. Una etiqueta STUN sola no demuestra TURN. |
| DTLS / `dtls` | Extremos WebRTC A y B | Preparar conectividad ICE; negociar DTLS sobre UDP; estado connected. | No fijar el rol cliente DTLS por el nombre A o B sin comprobarlo. |
| SCTP / `sctp` | Extremos RTCDataChannel A y B | SDP con sctp-port; asociación sobre DTLS; entrega del mensaje único. | SCTP queda cifrado en DTLS. La evidencia usa API, SDP y entrega real; no afirmar descifrado en Wireshark. |
| SRTP / `srtp` | Emisor y receptor de vídeo WebRTC | Canvas genera vídeo; DTLS-SRTP prepara claves; SRTP transporta vídeo; recepción y SSRC. | Los medios no viajan como carga de DTLS. El contenido sigue cifrado. |
| SRTCP / `srtcp` | Emisor y receptor multimedia | Vídeo protegido; informes de control protegidos; estadísticas remotas. | Se valida estructura SRTCP y perfil negociado; no se descifra el informe. |

Los estados específicos deben proceder del código o de las referencias del protocolo. No reutilizar `ESTABLISHED` para todos. La narración puede describir una operación sin inventarle un estado de máquina.

## 7. Integración posterior con el laboratorio

La página principal ya permite ejecutar individualmente los 15 protocolos y alternar vistas. `public/app.js` conserva la consola y llama a la interfaz del primer prototipo visual: `select(id)`, `start(id)`, `update(job)` y `fail(message)` de `window.protocolFlow`.

Se puede adaptar o sustituir ese contrato al integrar el reproductor GSAP. La muestra TCP independiente no implementa ese contrato: no asumir que ya recibe eventos del servidor.

- **Explorar o reproducir una explicación:** no debe iniciar capturas ni contenedores.
- **Ejecutar una prueba:** conservar la llamada real del laboratorio y sus evidencias.
- **Cambiar a Consola:** conservar las salidas del ejecutor y pausar el movimiento oculto.
- **Verificado:** sólo puede proceder de la validación real; llegar al final de la animación no verifica un protocolo.
- **Sincronización:** los eventos actuales informan etapas generales de preparación, acción y análisis. No informan la llegada en vivo de cada paquete. Las posiciones de los mensajes ilustrados no deben presentarse como mediciones.

No modificar los criterios de `src/validate.ts` para hacer coincidir una animación. La explicación debe ajustarse a la prueba y no al revés.

## 8. Estilo y accesibilidad que debes conservar

- Cuatro colores base en `public/tokens.css`: papel `#F5F6F8`, grafito `#202938`, azul `#3459A6` y cobre `#9C552D`.
- Space Grotesk para interfaz y explicación; IBM Plex Mono para campos y datos técnicos. Fuentes locales existentes.
- Explicación principal breve; ampliar siglas cuando aparecen. Ejemplo: «SYN significa sincronización». Los detalles de números y cabeceras se consultan al desplegar.
- El icono de mensaje es una convención visual. El nombre técnico identifica qué se transporta.
- Los cambios deben poder entenderse mediante texto y etiquetas, sin depender sólo del color.
- Foco visible, botones utilizables con teclado, significado de controles y estados accesible.
- Respetar `prefers-reduced-motion`: avanzar de forma estática. Pausar cuando la escena o la pestaña se oculta.
- Revisar 320 y 390 px, además de escritorio. Evitar textos cortados, desbordamiento horizontal y datos técnicos pegados al borde.
- Ninguna animación modifica el certificado del navegador personal ni utiliza cámara o micrófono reales; WebRTC usa vídeo sintético del laboratorio.

## 9. Cómo comprobar la entrega

```bash
npm run typecheck
npm run review:ui
npm run review:individual
```

Los dos últimos requieren `npm run dev` y ejecutan pruebas reales; tienen los requisitos de Chrome/captura/servicios del README. `review:individual` recorre los 15 botones. `review:flow` comprueba el primer prototipo visual rechazado: no certifica una implementación nueva en GSAP y habrá que adaptarlo o sustituirlo al integrarla.

Para cada animación nueva, comprobar además en navegador:

- Que la etiqueta viaja del emisor al receptor correcto.
- Que estados e historial cambian al llegar, no al iniciar el movimiento.
- Que el enlace sólo se representa establecido cuando el protocolo lo justifica.
- Que los mensajes anteriores se conservan en el detalle técnico.
- Que pausa, reinicio, pasos y barra temporal funcionan también después de retroceder.
- Que el modo reducido conserva la explicación sin desplazamientos.
- Que la reproducción explicativa no genera solicitudes POST de ejecución al laboratorio.
- Que no hay errores JavaScript ni pérdida de la consola o de las evidencias reales.

Las capturas de revisión `.local/` y los archivos crudos `evidencias/` son locales e ignorados por Git. No depender de que el compañero tenga esos archivos ni publicar claves TLS.

## 10. Skills y documentación

Las skills no son necesarias para ejecutar la muestra. Para trabajar con un agente, se utilizaron las oficiales de GreenSock: `gsap-core`, `gsap-timeline` y `gsap-plugins`.

```bash
npx skills add https://github.com/greensock/gsap-skills --skill gsap-core gsap-timeline gsap-plugins --agent codex -y
```

Cambiar el agente si se utiliza otra herramienta. El repositorio conserva `skills-lock.json`; las skills descargadas en `.agents/skills/` no se versionan. Las skills orientan el uso de GSAP, pero el criterio de producto es la muestra TCP aprobada y lo explicado en esta guía.

Referencias: [skills oficiales](https://github.com/greensock/gsap-skills), [Timeline](https://gsap.com/docs/v3/GSAP/Timeline/), [MotionPath](https://gsap.com/docs/v3/Plugins/MotionPathPlugin/), [DrawSVG](https://gsap.com/docs/v3/Plugins/DrawSVGPlugin/), [TCP / RFC 9293 §3.5](https://www.rfc-editor.org/rfc/rfc9293.html#section-3.5). Para cada protocolo, consultar también las referencias de `docs/MATRIZ-PROTOCOLOS.md`.

## Resultado esperado

Catorce animaciones coherentes con la muestra TCP minimalista, cada una con su propia historia técnica. Deben ayudar a entender el experimento y permitir profundizar cuando se despliega el detalle. La consola y la evidencia real permanecen disponibles al integrarlas en el laboratorio.
