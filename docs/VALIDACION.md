# Validación de protocolos

Resultado: **15/15**. Integridad de los archivos: **correcta**.

Navegador: Google Chrome 153.0.8010.36.

| Protocolo | Resultado | Criterio | Evidencia |
|---|---|---|---|
| HTTP | Verificado | GET con nonce y respuesta 200 en el mismo flujo TCP | cases.http4; trafico-local.pcapng; tramas 46, 30, 40, 44, 47 |
| DNS | Verificado | Consulta y respuesta A del nombre único solicitado por Chrome | cases.dns; trafico-dns.pcapng; tramas 116, 117, 122, 123, 124, 125 |
| TCP | Verificado | SYN y SYN/ACK del flujo HTTP correlacionado | cases.http4; trafico-local.pcapng; tramas 11, 12 |
| UDP | Verificado | Candidatos WebRTC sobre UDP y datagramas en sus puertos | cases.webrtc.value.statsA; trafico-local.pcapng; tramas 63, 64, 65, 66, 67, 68 |
| IPv4 | Verificado | Dirección del navegador/servidor y cabecera IPv4 de la solicitud | cases.http4; trafico-local.pcapng; tramas 46 |
| IPv6 | Verificado | Navegación a ::1 y cabecera IPv6 de esa solicitud | cases.ipv6; trafico-local.pcapng; tramas 903, 905 |
| TLS | Verificado | Negociación TLS observada por Chrome y ClientHello en su puerto | cases.tls; observations; trafico-local.pcapng; tramas 938, 940, 942, 945 |
| WebSocket | Verificado | Eco exacto de mensaje único y tramas WebSocket del servidor local | cases.websocket; trafico-local.pcapng; tramas 55, 56, 57, 58 |
| QUIC | Verificado | Chrome negocia h3; captura contiene QUIC en el puerto de Caddy | cases.quic; observations; trafico-local.pcapng; tramas 981, 982, 983, 984, 985, 986 |
| STUN | Verificado | Binding Request y Success Response en la sesión ICE del navegador | cases.webrtc.value.statsA; trafico-local.pcapng; tramas 63, 64, 65, 66, 98, 99 |
| TURN | Verificado | Asignación TURN y transporte seleccionado con relay en ambos extremos | cases.turn.value.statsA; trafico-local.pcapng; tramas 253, 254, 255, 256, 257, 258 |
| DTLS | Verificado | DTLS conectado en Chrome y mensajes de negociación en sus puertos | cases.webrtc.value; trafico-local.pcapng; tramas 67, 68, 69 |
| SCTP | Verificado | RTCSctpTransport conectado y mensaje entregado sobre el transporte DTLS capturado | cases.webrtc.value.sctpState/sent/received/localSdp; trafico-local.pcapng; tramas 67, 68, 69, 70, 71, 72 |
| SRTP | Verificado | Cifrado SRTP negociado, recepción de vídeo y SSRC coincidente en cabecera RTP visible | cases.webrtc.value.statsA/statsB; trafico-local.pcapng; tramas 88, 111, 119, 129, 131, 135 |
| SRTCP | Verificado | Informes RTCP recibidos y paquetes de control con índice SRTCP y bit E activo | cases.webrtc.value.statsA; trafico-local.pcapng; tramas 92, 108, 114, 120, 130, 132 |

## Límites de la evidencia

- **DNS:** La resolución usa la pila DNS del navegador/sistema. Se documenta su asociación con la navegación, no una API DNS de JavaScript.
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

Ejecución: `verificacion-1796277083204`. Los originales `.pcapng`, registros y claves permanecen en el equipo del proyecto y están excluidos de Git. Este documento publica los criterios y referencias de tramas; cada colaborador puede regenerarlos con `npm run verify`. No se publica una firma de autoría ni se afirma que los medios cifrados hayan sido descifrados.

El validador también rechazó una copia de `resultado.json` alterada, manteniendo intactos los archivos originales.
