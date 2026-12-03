# Validación de protocolos

Resultado: **15/15**. Integridad de los archivos: **correcta**.

Navegador: Google Chrome 153.0.8010.36.

| Protocolo | Resultado | Criterio | Evidencia |
|---|---|---|---|
| HTTP | Verificado | GET con nonce y respuesta 200 en el mismo flujo TCP | cases.http4; trafico-local.pcapng; tramas 28, 29 |
| DNS | Verificado | Consulta y respuesta A del nombre único solicitado por Chrome | cases.dns; trafico-dns.pcapng; tramas 165, 171 |
| TCP | Verificado | SYN y SYN/ACK del flujo HTTP correlacionado | cases.http4; trafico-local.pcapng; tramas 1, 2 |
| UDP | Verificado | Candidatos WebRTC sobre UDP y datagramas en sus puertos | cases.webrtc.value.statsA; trafico-local.pcapng; tramas 46, 47, 48, 49, 50, 51 |
| IPv4 | Verificado | Dirección del navegador/servidor y cabecera IPv4 de la solicitud | cases.http4; trafico-local.pcapng; tramas 28 |
| IPv6 | Verificado | Navegación a ::1 y cabecera IPv6 de esa solicitud | cases.ipv6; trafico-local.pcapng; tramas 870, 872 |
| TLS | Verificado | Negociación TLS observada por Chrome y ClientHello en su puerto | cases.tls; observations; trafico-local.pcapng; tramas 897, 899, 901, 904, 980, 985 |
| WebSocket | Verificado | Eco exacto de mensaje único y tramas WebSocket del servidor local | cases.websocket; trafico-local.pcapng; tramas 38, 39, 40, 41 |
| QUIC | Verificado | Chrome negocia h3; captura contiene QUIC en el puerto de Caddy | cases.quic; observations; trafico-local.pcapng; tramas 940, 941, 942, 943, 944, 945 |
| STUN | Verificado | Binding Request y Success Response en la sesión ICE del navegador | cases.webrtc.value.statsA; trafico-local.pcapng; tramas 46, 47, 48, 49, 79, 80 |
| TURN | Verificado | Asignación TURN y transporte seleccionado con relay en ambos extremos | cases.turn.value.statsA; trafico-local.pcapng; tramas 227, 228, 229, 230, 231, 232 |
| DTLS | Verificado | DTLS conectado en Chrome y mensajes de negociación en sus puertos | cases.webrtc.value; trafico-local.pcapng; tramas 50, 51, 52 |
| SCTP | Verificado | RTCSctpTransport conectado y mensaje entregado sobre el transporte DTLS capturado | cases.webrtc.value.sctpState/sent/received/localSdp; trafico-local.pcapng; tramas 50, 51, 52, 53, 54, 55 |
| SRTP | Verificado | Cifrado SRTP negociado, recepción de vídeo y SSRC coincidente en cabecera RTP visible | cases.webrtc.value.statsA/statsB; trafico-local.pcapng; tramas 71, 91, 93, 96, 102, 106 |
| SRTCP | Verificado | Informes RTCP recibidos y paquetes de control con índice SRTCP y bit E activo | cases.webrtc.value.statsA; trafico-local.pcapng; tramas 73, 86, 92, 94, 101, 103 |

## Límites de la evidencia

- **DNS:** DNS viaja por HTTPS hacia el resolvedor local; TShark usa únicamente las claves del perfil temporal para leer la consulta.
- **IPv6:** Prueba sobre loopback IPv6; no demuestra acceso IPv6 a Internet.
- **TLS:** Certificado autofirmado aceptado sólo por el Chrome temporal del laboratorio.
- **QUIC:** HTTP/3 complementa la evidencia de QUIC; no se suma como otro HTTP al conteo de 15.
- **TURN:** TURN usa formato STUN para Allocate; una etiqueta STUN sola no se cuenta como TURN.
- **SCTP:** La presencia de SCTP se verifica en la API del navegador y la entrega real; no se afirma haber descifrado SCTP en Wireshark.
- **SRTP:** El contenido multimedia permanece cifrado; no se confunde el perfil SRTP con un segundo protocolo RTP.
- **SRTCP:** Se valida la estructura protegida con etiqueta HMAC-SHA1 de 80 bits del perfil negociado; no se descifra el informe.

## Incidencias


La validación exige evidencias del navegador y del tráfico. Las tramas se refieren al archivo indicado en cada fila. Los hashes detectan cambios respecto del manifiesto de esta ejecución; no son una firma de autoría.

## Reproducción y alcance público

Ejecución: `verificacion-1796321447755`, 3 de diciembre de 2026. Los originales, capturas y claves permanecen excluidos de Git. Cada colaborador puede regenerarlos con `npm run verify`. La comprobación de integridad también rechazó una copia alterada sin modificar los originales.
