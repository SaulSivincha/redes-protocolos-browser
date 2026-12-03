# Laboratorio de protocolos en navegadores

Trabajo final de Redes y Comunicación de Datos, 2026B. Laboratorio local con TypeScript, Node.js, Playwright, Chrome y TShark/Wireshark. Caddy y coturn permiten generar QUIC y TURN desde el navegador.

## Estado actual

**15/15 protocolos verificados en una ejecución completa con Chrome 153.0.8010.36 y TShark 4.7.4.** Las pruebas generaron tráfico real y el validador contrastó los registros del navegador con sus paquetes. Los 15 botones individuales también pasaron una revisión completa: cada uno generó su propia ejecución, correlacionó navegador y paquetes y mostró sus tramas en la interfaz. Ver [validación individual](docs/VALIDACION-INDIVIDUAL.md).

Ver [criterios, tramas y límites por protocolo](docs/VALIDACION.md). SCTP se demuestra mediante la API del navegador y su transporte DTLS; no se afirma haber descifrado su contenido en Wireshark. Los perfiles multimedia protegidos se verifican con sus campos visibles y el cifrado negociado.

![Interfaz del laboratorio con red conceptual y consola operativa](docs/assets/laboratorio.png)

## Preparación

Requisitos: Linux con loopback IPv6, Node.js 24, npm, Google Chrome, OpenSSL, Docker en ejecución y Wireshark/TShark/dumpcap. DNS usa un nombre único de la zona reservada `redes.test` y un resolvedor DNS sobre HTTPS local configurado sólo en el perfil temporal de Chrome. Las pruebas no dependen de un resolvedor externo. Docker necesita tener disponibles las imágenes de Caddy y coturn; la primera descarga requiere Internet.

```bash
npm ci
npm run doctor
npm run typecheck
```

En Arch Linux:

```bash
sudo pacman -S --needed wireshark-cli wireshark-qt
sudo usermod -aG wireshark "$(id -un)"
```

El segundo comando se ejecuta sólo si la cuenta no pertenece aún al grupo. El ejecutor detecta la nueva pertenencia mediante `newgrp wireshark -c`, sin ejecutar Node o Chrome como root. No se cambian permisos del navegador personal ni su almacén de certificados.

## Abrir la página

```bash
npm run dev
```

Abrir `http://127.0.0.1:4173`. Hay un botón para cada protocolo: HTTP, DNS, TCP, UDP, IPv4, IPv6, TLS, WebSocket, QUIC, STUN, TURN, DTLS, SCTP, SRTP y SRTCP.

1. Elegir un protocolo. El panel ofrece **Animación**, **Consola** y **Wireshark**. La animación presenta los participantes, mensajes y explicaciones de cada paso; la consola conserva los comandos y salidas reales. «Mostrar Chrome de prueba» permite ver el navegador temporal que ejecuta la comunicación.
2. El servidor inicia dumpcap, prepara el escenario y controla Chrome con Playwright. La consola de la página muestra los comandos reales y sus salidas.
3. Al terminar, TShark analiza la captura y el validador contrasta el resultado de Chrome con las tramas. Sólo se verifica el protocolo elegido, aunque su escenario utilice otros.
4. El panel muestra el criterio, resultado del navegador, tramas y límites. Pulsar un número de trama muestra sus campos.
5. «Abrir en Wireshark» abre esa misma captura con el filtro de sus tramas y la configuración de descifrado disponible. También se pueden descargar la captura, los campos TSV y la validación JSON.

La vista Animación permite explorar los 15 protocolos sin iniciar comunicaciones, reproducir o pausar la secuencia y avanzar por pasos. Durante una prueba sus etapas siguen los eventos del ejecutor; el veredicto y las tramas proceden de la validación real. Los mensajes dibujados son una explicación sin escala temporal, no paquetes capturados en vivo. Cambiar a Consola conserva el progreso y detiene el movimiento de la vista oculta. El modo de movimiento reducido conserva los pasos con flechas estáticas.

La consola admite `await lab.probar('DNS')`; también funciona desde DevTools. Se ejecuta una prueba por vez. La página llama a una API local con catálogo cerrado y token de sesión, sin aceptar comandos de terminal arbitrarios. El panel y el Chrome temporal son ventanas distintas: el primero controla y presenta; el segundo genera el tráfico.

Cada botón crea `evidencias/individual-ID/` con datos, captura, claves temporales, imagen del navegador, manifiesto, validación y `comandos.json`. Los resultados de la sesión se pueden exportar a JSON. El historial de la API permanece en memoria hasta reiniciar el servidor; las evidencias quedan guardadas en disco.

También se puede ejecutar un protocolo desde terminal:

```bash
npm run demonstrate -- dns --headed
```

La animación no representa paquetes capturados. Tiene pausa y variante de movimiento reducido. Fuentes y recursos son locales para no introducir tráfico de proveedores externos durante las pruebas.

## Capturas preparadas de Wireshark

La tercera pestaña, **Wireshark**, muestra una imagen real por cada uno de los 15 protocolos. Se tomaron a 1920×1080, con Wireshark a pantalla completa y solo en un escritorio de evidencias. Se puede seleccionar el protocolo, ampliar la imagen o abrir su tamaño original.

Son imágenes de ejecuciones guardadas, no de la prueba actual. Cada una conserva fecha, identificador de ejecución, tramas, filtro, criterio, evidencia del navegador y hashes de imagen/captura en `public/evidence/wireshark/manifest.json`. No se publican claves TLS ni capturas crudas. Para SCTP, SRTP y SRTCP se explica el alcance del transporte cifrado visible y la evidencia adicional de Chrome.

Ver las imágenes no requiere Wireshark, permisos de captura ni acceso al ejecutor. Para regenerarlas en este entorno Linux con Hyprland, Wireshark y grim: `npm run prepare:wireshark`. El comando utiliza las ejecuciones de `.local/individual-review/verificacion.json`, comprueba sus originales y abre una ventana a la vez en el escritorio exclusivo `redes-evidencias`; aborta si puede capturar otra aplicación. Ese escritorio debe estar vacío. Para crear los originales en otra instalación, ejecutar primero `npm run review:individual` con el laboratorio iniciado y los requisitos de captura disponibles.

Comprobar imágenes, hashes y pestaña: `npm run review:prepared` con `npm run dev` activo. Más detalles en [evidencias preparadas](docs/CAPTURAS-WIRESHARK.md).

## Muestra visual TCP con GSAP

Abrir `http://127.0.0.1:4173/tcp-gsap.html` con el servidor iniciado. La muestra aprobada presenta navegador y servidor unidos por un enlace, mensajes que viajan entre ellos, estados TCP y una explicación breve. El historial y los números se consultan en «Ver detalle técnico». Incluye reproducción, pausa, reinicio, navegación por etapas y movimiento reducido; usa GSAP y plugins servidos localmente.

Es una explicación independiente: no ejecuta pruebas ni muestra tráfico capturado. Actualmente sólo TCP tiene esta muestra GSAP. La vista Animación de la página principal conserva una primera propuesta distinta; su estilo no es la referencia para ampliar las animaciones.

## Ejecutar las pruebas de los 15 protocolos

```bash
npm run verify
```

Con Chrome visible:

```bash
npm run verify -- --headed
```

El ejecutor:

1. Inicia servidores HTTP, IPv6 y HTTPS/HTTP2 en puertos libres de loopback.
2. Inicia Caddy y coturn en contenedores temporales con imágenes fijadas por digest; los servicios se ligan a 127.0.0.1.
3. Inicia capturas de loopback, incluida la comunicación con el resolvedor DNS local, si el usuario dispone del permiso requerido.
4. Abre un Chrome temporal y realiza las pruebas con mensajes y nombres únicos.
5. Cierra navegador, capturas y contenedores, guarda datos originales y genera la validación.

No abre sesiones personales, no usa cámara ni micrófono y no instala certificados en el sistema. El contexto temporal acepta el certificado autofirmado del laboratorio; para QUIC se limita la excepción SPKI a su clave pública.

## Evidencias y análisis

Cada ejecución crea `evidencias/verificacion-ID/`:

| Archivo | Contenido |
|---|---|
| `resultado.json` | Versión de Chrome, tiempos, observaciones CDP, datos y estadísticas reales |
| `trafico-local.pcapng` | Tráfico de las pruebas locales |
| `trafico-dns.pcapng` | DNS sobre HTTPS local; TShark lee la consulta usando las claves TLS del perfil temporal |
| `*.pcapng.tsv` | Campos extraídos por TShark |
| `manifest.json` | Hashes de los archivos originales |
| `validacion.json` / `VALIDACION.md` | Criterios, tramas, resultados y límites por protocolo |
| `navegador-*.png` | Capturas de las pruebas |
| `netlog.json` | Registro de red del Chrome temporal |

Las claves TLS y las evidencias crudas quedan fuera de Git. Se seleccionarán copias revisadas para la entrega. El manifiesto comprueba consistencia respecto de la ejecución; no es una firma de autoría.

Volver a analizar la última ejecución:

```bash
npm run validate
```

O una carpeta determinada:

```bash
npm run validate -- evidencias/verificacion-ID
```

Abrir los `.pcapng` en Wireshark para examinar las tramas indicadas en el informe. El tráfico multimedia protegido conserva su cifrado: el informe distingue evidencia de la API del navegador, negociación y campos visibles, sin afirmar descifrado cuando no se ha realizado.

## Verificación de la interfaz

Con `npm run dev` en ejecución:

```bash
npm run review:ui
npm run review:individual
npm run review:flow
npm run review:evidence
```

`review:flow` recorre las 15 explicaciones y comprueba selección, reproducción, pausa, navegación por teclado, movimiento reducido, móvil y errores del ejecutor; guarda artefactos en `.local/flow-review/`.

`review:ui` ejecuta HTTP, WebSocket y SRTP desde sus botones. `review:individual` ejecuta los 15 y comprueba evidencia, tabla de tramas, detalle, descarga pcapng, exclusión de capturas simultáneas, permisos de sesión, exportación, animación, pausa, movimiento reducido y vistas de 320/390/1920 px. Artefactos en `.local/ui-review/` o `.local/individual-review/`. Añadir `-- --open-wireshark` prueba también su apertura desde el botón. `review:evidence` parte de una ejecución 15/15 y comprueba que el validador rechaza una copia alterada de los resultados.

## Documentación

- [Plan de tres fases técnicas](docs/PLAN.md).
- [Explicación de cada componente](docs/COMO-FUNCIONA.md).
- [Matriz de protocolos y reglas de conteo](docs/MATRIZ-PROTOCOLOS.md).
- [15 diagramas de secuencia en Mermaid y SVG](docs/diagramas/README.md).
- [Avance de viabilidad](docs/FASE-1.md).
- [Resultado de validación](docs/VALIDACION.md).
- [Índice del informe académico](docs/INDICE-INFORME.md).
- [Guía de colaboración y commits](CONTRIBUTING.md).
- [Sistema visual](DESIGN.md).
- [Skills aplicadas y revisión de diseño](docs/SKILLS.md).

El informe académico y la presentación se prepararán después, fuera de las tres fases técnicas solicitadas.
