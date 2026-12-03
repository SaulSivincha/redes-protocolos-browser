# Matriz de viabilidad y validación

Objetivo: verificar protocolos en el navegador. Un resultado de un servidor externo no se atribuye al navegador. El soporte documentado orienta la selección, pero no sustituye una prueba ejecutada.

Los 15 extraídos inicialmente de los apuntes no constituían una selección validada. Esta matriz selecciona alternativas que participan en comunicaciones web y WebRTC. La validación completa concluyó en 15/15: véase [VALIDACION.md](VALIDACION.md) para criterios, tramas y límites. La tabla siguiente conserva los estados preliminares como registro de la etapa de selección, no como resultado vigente.

## Registro de selección inicial

| N.º | Protocolo | Acción concreta del navegador | Evidencia prevista | Estado inicial |
|---|---|---|---|---|
| 1 | HTTP | Solicitar una página local | Solicitud y respuesta correlacionadas por URL única; CDP y paquetes | Ejecutado en Chrome, falta captura |
| 2 | DNS | Abrir un dominio no almacenado en caché | Consulta/respuesta y registro de resolución del navegador; controlar DNS cifrado y caché | Nombre único resuelto y página abierta; falta captura |
| 3 | TCP | Abrir la conexión de una página HTTP | SYN, SYN/ACK, ACK, puertos y solicitud del laboratorio | Falta captura; tráfico HTTP real ejecutado |
| 4 | UDP | Establecer una sesión WebRTC | Par ICE seleccionado sobre UDP y datagramas en la captura | Candidatos UDP observados; falta correlacionar paquetes |
| 5 | IPv4 | Abrir servidor en 127.0.0.1 | Dirección remota en Chrome y cabecera IPv4 | Ejecutado en Chrome, falta captura |
| 6 | IPv6 | Abrir servidor en ::1 | Dirección remota en Chrome y cabecera IPv6 | Ejecutado en Chrome, falta captura |
| 7 | TLS | Abrir servidor HTTPS local | Versión/cifrado en Chrome y negociación TLS | TLS 1.3 observado; falta captura |
| 8 | WebSocket | Enviar una cadena única a un servidor eco | Cadena enviada/recibida y upgrade/tramas WebSocket | Eco correcto; falta captura |
| 9 | QUIC | Acceder a un origen HTTP/3 | QUIC en paquetes y h3 en Chrome | HTTP/3 negociado con Caddy local; falta captura |
| 10 | STUN | Establecer conectividad ICE de WebRTC | Mensajes Binding y respuestas, correlacionados con puertos/candidatos | Sesión ICE conectada; falta identificar mensajes |
| 11 | TURN | Forzar una sesión WebRTC con iceTransportPolicy=relay | Allocate/ChannelBind y par seleccionado con candidato relay | Datos entregados con relay seleccionado en ambos extremos; falta captura |
| 12 | DTLS | Establecer WebRTC | Estado conectado, versión y negociación DTLS en paquetes | Estado conectado observado; falta captura |
| 13 | SCTP | Intercambiar datos por RTCDataChannel | RTCSctpTransport conectado y mensaje único; descifrado de paquetes si es posible | Transporte conectado y entrega observados; falta contrastar captura |
| 14 | SRTP | Transmitir vídeo sintético de un canvas | Cifrado SRTP negociado, paquetes enviados/recibidos y flujo correspondiente | Cifrado y vídeo observados; falta captura |
| 15 | SRTCP | Mantener la sesión de vídeo y recibir informes | Informes remotos en estadísticas y evidencia del control protegido | Informes remotos observados; falta confirmar captura y denominación |

## Reglas de conteo

- HTTP/1.1 y HTTP/2 se prueban, pero en esta matriz cuentan como una sola familia HTTP. HTTP/3 será evidencia adicional al probar QUIC, sin inflar el total de HTTP.
- HTTPS es HTTP sobre TLS; no se añade como otro protocolo separado.
- RTP y RTCP no se añaden de nuevo además de SRTP y SRTCP. En WebRTC se usan sus perfiles protegidos.
- IPv4 e IPv6 se documentan con cabeceras y pruebas propias; no se confunden sus direcciones.
- WebRTC es el conjunto de APIs/tecnologías que usamos; no se añade como otro protocolo.
- ICE se usa como procedimiento de conectividad; no se suma sólo por aparecer en las estadísticas.
- Los filtros de Wireshark pueden llamar `rtp` o `rtcp` al tráfico de perfiles protegidos. La etiqueta del filtro sola no demuestra SRTP/SRTCP.
- SCTP y medios protegidos pueden necesitar evidencias de Chrome además de la captura: el cifrado puede impedir ver el contenido en Wireshark.
- Un candidato con evidencia insuficiente se mantiene pendiente o se sustituye. La ausencia en una captura aislada no demuestra falta de soporte.

## Registro de selección inicial de los apuntes apartados de la ruta principal

FTP, SMTP, POP, IMAP, Telnet y TFTP requieren verificar soporte específico del navegador. No se da por válido un cliente ejecutado en el servidor. DHCP/BOOTP pertenecen a configuración del equipo y no demuestran uso directo por una página. ICMP, HDLC y PPP tampoco se atribuyen directamente al navegador sin justificar su alcance.

No se usará un navegador antiguo sólo para añadir FTP sin valorar su pertinencia y reproducibilidad.

## Fuentes primarias

- [Chrome: eliminación del soporte FTP](https://developer.chrome.com/blog/chrome-88-deps-rems/).
- [RFC 8835: transportes de WebRTC — UDP/TCP, IP, STUN, TURN, DTLS y SCTP](https://www.rfc-editor.org/rfc/rfc8835.html).
- [RFC 8831: canales de datos y SCTP](https://www.rfc-editor.org/rfc/rfc8831.html).
- [RFC 8834: medios WebRTC, SRTP y SRTCP](https://www.rfc-editor.org/rfc/rfc8834.html).
- [RFC 8656: TURN](https://www.rfc-editor.org/rfc/rfc8656.html).
- [W3C: WebRTC](https://www.w3.org/TR/webrtc/).
- [W3C: estadísticas WebRTC](https://www.w3.org/TR/webrtc-stats/).
- [Chrome DevTools: registro de red](https://developer.chrome.com/docs/devtools/network/reference).
- [Wireshark: referencia de protocolos y filtros](https://www.wireshark.org/docs/dfref/).

## Resultado vigente

Los 15 protocolos de la tabla cuentan con pruebas ejecutadas y evidencia suficiente según sus criterios documentados. El archivo [VALIDACION.md](VALIDACION.md) sustituye los estados preliminares: contiene la versión de Chrome, las referencias de tramas y el alcance de la evidencia cifrada. No se usaron versiones de HTTP para inflar el total.
