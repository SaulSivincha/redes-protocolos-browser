# Qué hace el proyecto

## La página

`public/index.html` es la pantalla. `styles.css` y `tokens.css` definen el diseño; `network.js` dibuja la animación conceptual. `app.js` conecta los 15 botones con el ejecutor local y muestra progreso, comandos y evidencia. `scenarios.js` contiene las acciones web que Chrome ejecuta en `probe.html`. El comando `await lab.probar('HTTP')` también puede iniciarse desde DevTools.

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
| Resolución | DNS | Abrir un nombre único de redes.test mediante el resolvedor DoH local del perfil temporal |
| Comunicación en tiempo real | UDP, STUN, DTLS, SCTP, SRTP, SRTCP | Conectar WebRTC, entregar datos y transmitir vídeo sintético |
| Retransmisión | TURN | Repetir WebRTC forzando relay y comprobar el par seleccionado |

HTTP/1.1, HTTP/2 y HTTP/3 no inflan el conteo como tres HTTP. HTTPS no se añade encima de HTTP y TLS. RTP/RTCP no se vuelven a contar además de sus perfiles SRTP/SRTCP. WebRTC e ICE no se suman como protocolos extra.

## De un botón a la captura

`src/run-manager.ts` admite sólo los protocolos del catálogo y una ejecución activa. `src/individual.ts` prepara el escenario, inicia dumpcap antes de Chrome, guarda su resultado e imagen, cierra la captura y llama al validador con un único protocolo. El panel recibe eventos y tramas de esa ejecución. El botón Wireshark abre ese mismo archivo con sus claves TLS temporales y filtros cuando corresponden.

DNS se resuelve realmente en Chrome mediante DNS sobre HTTPS. El laboratorio responde a consultas binarias del dominio reservado `redes.test`; no se cambia el DNS del sistema ni el perfil personal. TShark descifra únicamente esa conexión con las claves del navegador temporal.

## Qué significa verificar

Una navegación correcta o una captura aislada no bastan por sí solas. El validador exige criterios por protocolo. Los resultados se guardan incluso cuando una comprobación falla; el proceso devuelve un código de error y no declara 15/15.

SCTP va cifrado dentro de DTLS: su evidencia principal es el transporte SCTP conectado y la entrega del mensaje observados en Chrome, relacionados con el transporte capturado. No se afirma que Wireshark haya descifrado SCTP. SRTP/SRTCP se contrastan con el cifrado negociado y las cabeceras/estructuras visibles del transporte multimedia protegido.

## Comandos

```bash
npm run dev           # Abrir la página con sus 15 pruebas individuales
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
