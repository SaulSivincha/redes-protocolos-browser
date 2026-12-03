# Fase 1 — avance y condiciones de cierre

## Entorno verificado

Primera ejecución: 2 de diciembre de 2026, hora de Lima (3 de diciembre en los nombres UTC de los archivos).

- Arch Linux.
- Node.js v24.16.0, npm 11.13.0 y Git 2.56.1.
- Google Chrome 153.0.8010.36.
- OpenSSL 4.1.0.
- Dependencias TypeScript/Playwright instaladas y archivo de bloqueo generado.
- `npm run typecheck` correcto.
- TShark, dumpcap y Wireshark no estaban instalados durante el primer piloto. La instalación necesita autenticación local del usuario.

## Primera prueba real

Carpeta local: `evidencias/piloto-2026-12-03T04-58-22-818Z/`.

- Chrome recibió HTTP/1.1 con estado 200 en 127.0.0.1 y ::1; el servidor registró las mismas solicitudes.
- WebSocket devolvió exactamente la cadena única enviada.
- Chrome recibió HTTP/2 y reportó TLS 1.3 en el servidor HTTPS local.
- WebRTC conectó, entregó el mensaje del canal de datos y reportó SCTP/DTLS conectados.
- Las estadísticas mostraron candidatos UDP, vídeo enviado, cifrado `SRTP_AES128_CM_HMAC_SHA1_80` e informes remotos.
- Se guardaron tres imágenes, NetLog y resultado estructurado.
- La ejecución devolvió error por ausencia de dumpcap. No existe captura de paquetes en ese primer resultado y no se declara verificación completa.

## Trabajo pendiente para cerrar esta fase

1. Instalar las herramientas y comprobar acceso a loopback sin ejecutar Chrome como root.
2. Repetir el piloto y verificar/correlacionar sus paquetes.
3. Ejecutar las pruebas de DNS, QUIC y TURN.
4. Resolver la evidencia de SCTP y medios protegidos: no confundir estados del navegador o SDP con paquetes descifrados.
5. Cerrar 15 entradas con evidencia suficiente o sustituir candidatos. No se contará HTTP varias veces sólo por sus versiones.

Hasta cumplir esos puntos, la fase permanece en curso y no se promete una selección definitiva de 15 protocolos.

## Avance del 3 de diciembre

Wireshark y TShark 4.7.4 quedaron instalados. El ejecutable dumpcap está restringido por el paquete al grupo `wireshark`; la cuenta aún no figuraba en ese grupo durante la última ejecución.

Se añadieron Caddy y coturn, fijados por digest. Chrome negoció **h3** con Caddy y completó una sesión TURN con candidatos **relay** seleccionados en ambos extremos. También abrió un nombre nuevo `redes-ID.127.0.0.1.sslip.io` resuelto a loopback.

El ejecutor `npm run verify` completó sus ocho casos: http4, websocket, webrtc, turn, ipv6, tls, quic y dns. Las condiciones de navegador de los 15 candidatos se cumplieron. La validación global siguió en **0/15** porque faltaban ambas capturas: es un rechazo deliberado de evidencias incompletas, no un resultado que se oculte o transforme en éxito.

La interfaz fue rediseñada con Hallmark e Impeccable: cuatro colores, recursos locales, red conceptual animada y consola real. Pasó la revisión funcional y la revisión Hallmark renderizada. La fase permanece abierta hasta contrastar las comunicaciones capturadas.

## Cierre de viabilidad y validación

El usuario habilitó el grupo `wireshark`. El ejecutor usa `newgrp wireshark -c` en Arch para reconocer el grupo nuevo sin reiniciar la sesión. Tras adaptar los booleanos `True/False` emitidos por TShark 4.7.4, se reanalizaron las primeras capturas válidas y se repitió el flujo completo desde cero. Ambas validaciones terminaron en **15/15**, sin errores de ejecución y con integridad de originales correcta.

Ejecución final: `verificacion-1796277083204`. Los criterios y límites están publicados en [VALIDACION.md](VALIDACION.md). Las capturas y claves originales se conservan localmente, excluidas de Git. Una comprobación negativa confirmó que alterar una copia de los resultados provoca rechazo del validador. La fase de viabilidad queda cerrada para este entorno y esta selección.
