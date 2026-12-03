# Diagramas de secuencia del laboratorio

Los 15 diagramas describen el comportamiento implementado en el proyecto. Se escribieron con Mermaid: GitHub muestra los bloques como diagramas y el texto sigue siendo editable. Cada página incluye también su SVG para el informe.

## Cómo leerlos

Las flechas representan mensajes o llamadas entre participantes; el orden se lee de arriba hacia abajo. Los diagramas resumen el intercambio relevante, no enumeran todos los paquetes. Los extremos A y B de WebRTC son dos RTCPeerConnection dentro de un mismo Chrome temporal. No representan dos equipos físicos.

En todos los botones, el ejecutor inicia dumpcap antes de Chrome, realiza la prueba, guarda y cierra la captura, ejecuta TShark y contrasta paquetes con datos del navegador. La página muestra el criterio y sus tramas. El botón Wireshark abre esa misma captura; no genera una comunicación nueva.

Los diagramas explican el procedimiento. Las evidencias de ejecución y sus límites están en [validación individual](../VALIDACION-INDIVIDUAL.md) y [criterios de validación](../VALIDACION.md).

| Protocolo | Diagrama editable | SVG |
|---|---|---|
| HTTP | [Secuencia](01-http.md) | [SVG](svg/01-http.svg) |
| DNS | [Secuencia](02-dns.md) | [SVG](svg/02-dns.svg) |
| TCP | [Secuencia](03-tcp.md) | [SVG](svg/03-tcp.svg) |
| UDP | [Secuencia](04-udp.md) | [SVG](svg/04-udp.svg) |
| IPv4 | [Secuencia](05-ipv4.md) | [SVG](svg/05-ipv4.svg) |
| IPv6 | [Secuencia](06-ipv6.md) | [SVG](svg/06-ipv6.svg) |
| TLS | [Secuencia](07-tls.md) | [SVG](svg/07-tls.svg) |
| WebSocket | [Secuencia](08-websocket.md) | [SVG](svg/08-websocket.svg) |
| QUIC | [Secuencia](09-quic.md) | [SVG](svg/09-quic.svg) |
| STUN | [Secuencia](10-stun.md) | [SVG](svg/10-stun.svg) |
| TURN | [Secuencia](11-turn.md) | [SVG](svg/11-turn.svg) |
| DTLS | [Secuencia](12-dtls.md) | [SVG](svg/12-dtls.svg) |
| SCTP | [Secuencia](13-sctp.md) | [SVG](svg/13-sctp.svg) |
| SRTP | [Secuencia](14-srtp.md) | [SVG](svg/14-srtp.svg) |
| SRTCP | [Secuencia](15-srtcp.md) | [SVG](svg/15-srtcp.svg) |

## Correspondencia con el código

- [Catálogo y escenarios](../../src/protocols.ts).
- [Preparación y ejecución individual](../../src/individual.ts).
- [Acciones del navegador](../../public/scenarios.js).
- [Criterios que realmente verifica el validador](../../src/validate.ts).
- [Resolvedor DNS local](../../src/dns.ts).

Los pasos habituales de negociación que se incluyen para explicar el contexto se distinguen del criterio concreto que verifica el programa. Los puertos y los identificadores cambian en cada ejecución.
