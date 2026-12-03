# Qué hace el proyecto

## La página

`public/index.html` es la pantalla. `styles.css` y `tokens.css` definen el diseño; `network.js` dibuja la animación conceptual. `app.js` ejecuta las funciones de prueba y muestra sus respuestas tanto en la página como en la consola real de DevTools.

No se usa la esfera para afirmar que existe tráfico: es una representación abstracta. Las pruebas generan comunicaciones reales y guardan resultados separados.

## Quién hace cada cosa

1. El servidor TypeScript ofrece páginas, un endpoint HTTP y un servidor eco WebSocket en loopback.
2. Chrome visita los servicios y ejecuta las APIs web. Playwright controla ese Chrome con un perfil temporal, sin abrir sesiones personales.
3. WebRTC conecta dos extremos dentro del navegador: intercambia un mensaje por canal de datos y transmite vídeo creado con canvas. No usa cámara ni micrófono.
4. Caddy ofrece HTTP/3 sobre QUIC. coturn ofrece TURN. Son contenedores temporales con imágenes fijadas por digest y servicios ligados a 127.0.0.1.
5. dumpcap registra los paquetes. TShark los analiza sin interfaz gráfica. Wireshark abre esos mismos archivos para examinarlos durante la demostración.
6. El validador relaciona solicitudes únicas, puertos, tiempos, estados y cabeceras con lo observado en Chrome.

## Los 15 protocolos

| Grupo | Protocolos | Acción |
|---|---|---|
| Página | HTTP, TCP, IPv4 | Solicitar una página y un recurso con nonce único |
| Direccionamiento | IPv6 | Abrir el mismo laboratorio mediante ::1 |
| Seguridad | TLS | Abrir HTTPS y registrar la negociación |
| Mensajes | WebSocket | Enviar un mensaje y comprobar el eco exacto |
| Transporte web moderno | QUIC | Abrir Caddy y comprobar h3 junto con QUIC en la captura |
| Resolución | DNS | Abrir un nombre único de sslip.io que resuelve al servidor de loopback |
| Comunicación en tiempo real | UDP, STUN, DTLS, SCTP, SRTP, SRTCP | Conectar WebRTC, entregar datos y transmitir vídeo sintético |
| Retransmisión | TURN | Repetir WebRTC forzando relay y comprobar el par seleccionado |

HTTP/1.1, HTTP/2 y HTTP/3 no inflan el conteo como tres HTTP. HTTPS no se añade encima de HTTP y TLS. RTP/RTCP no se vuelven a contar además de sus perfiles SRTP/SRTCP. WebRTC e ICE no se suman como protocolos extra.

## Qué significa verificar

Una navegación correcta o una captura aislada no bastan por sí solas. El validador exige criterios por protocolo. Los resultados se guardan incluso cuando una comprobación falla; el proceso devuelve un código de error y no declara 15/15.

SCTP va cifrado dentro de DTLS: su evidencia principal es el transporte SCTP conectado y la entrega del mensaje observados en Chrome, relacionados con el transporte capturado. No se afirma que Wireshark haya descifrado SCTP. SRTP/SRTCP se contrastan con el cifrado negociado y las cabeceras/estructuras visibles del transporte multimedia protegido.

## Comandos

```bash
npm run dev           # Abrir la página y sus pruebas básicas
npm run verify        # Ejecutar el laboratorio completo y validar evidencias
npm run validate      # Volver a analizar la última ejecución guardada
npm run typecheck     # Comprobar el código TypeScript
npm run review:ui     # Revisar controles y vistas; requiere npm run dev
```

`npm run verify -- --headed` permite ver el navegador durante la ejecución. Cada ejecución completa crea su propia carpeta `evidencias/verificacion-ID/` con versiones, capturas, registros, datos y un informe de validación.

## Permiso de captura

El paquete de Arch limita dumpcap al grupo `wireshark`. Si el usuario no está en él:

```bash
sudo usermod -aG wireshark "$(id -un)"
```

El ejecutor puede usar `newgrp wireshark -c` una vez que la cuenta figura en el grupo, sin ejecutar Chrome o Node como root ni modificar la confianza del navegador personal.
