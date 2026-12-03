# Validación de las 15 pruebas individuales

Revisión ejecutada el 3 de diciembre de 2026 con Chrome 153.0.8010.36. Resultado: **15/15 botones verificados** mediante comunicaciones y capturas nuevas.

Cada fila corresponde a una ejecución independiente iniciada desde la página, con resultado del navegador, captura, integridad y tramas contrastados. Las tramas se refieren exclusivamente al archivo de su ejecución.

| Protocolo | Ejecución | Tramas |
|---|---|---|
| HTTP | `individual-1796321256610-1101bbbdf2` | 36, 37 |
| DNS | `individual-1796321258972-1554c2234d` | 219, 224 |
| TCP | `individual-1796321260201-7d54be4713` | 32, 33 |
| UDP | `individual-1796321261369-b598f67d2d` | 1, 2, 3, 4, 5, 6 |
| IPv4 | `individual-1796321269159-44241f6282` | 33 |
| IPv6 | `individual-1796321271055-d1a38ce84c` | 4, 6 |
| TLS | `individual-1796321272822-7e6f4900d9` | 4, 6, 15, 17, 19, 20 |
| WebSocket | `individual-1796321274757-77d5024e60` | 46, 47, 48, 49 |
| QUIC | `individual-1796321276574-c3afd1208a` | 1, 2, 3, 4, 5, 6 |
| STUN | `individual-1796321279850-196c05913d` | 1, 2, 3, 4, 35, 36 |
| TURN | `individual-1796321287677-6e906907dd` | 37, 38, 39, 40, 41, 42 |
| DTLS | `individual-1796321297007-9aae9bbc69` | 5, 6, 7 |
| SCTP | `individual-1796321304839-0699ca591a` | 5, 6, 7, 8, 9, 10 |
| SRTP | `individual-1796321313255-460177be65` | 26, 46, 48, 51, 59, 61 |
| SRTCP | `individual-1796321321186-f0aa80e068` | 29, 41, 47, 49, 56, 57 |

La revisión también comprobó: catálogo de 15; tramas y navegador correlacionados por protocolo; descarga pcapng; detalle de trama; rechazo de acciones sin sesión; rechazo de protocolo inválido; exclusión de capturas concurrentes; animación, pausa y movimiento reducido; exportación JSON; sin errores JavaScript. No hubo desbordamiento horizontal a 320, 390 y 1920 px. Se abrió la captura HTTP desde el botón Wireshark. Una prueba adicional de DNS confirmó el modo Chrome visible y la solicitud de apertura de su captura.

SCTP se demuestra mediante el transporte conectado y la entrega real en Chrome, correlacionados con DTLS capturado. SRTP y SRTCP conservan el contenido cifrado; sus criterios utilizan el perfil negociado, estadísticas y estructuras visibles. DNS utiliza un resolvedor DoH local y claves del perfil temporal. Véanse los [criterios y límites](VALIDACION.md).

Reproducir con `npm run dev` y, en otra terminal, `npm run review:individual -- --open-wireshark`. Los artefactos originales están en `evidencias/individual-ID/`; el registro de revisión y las imágenes están en `.local/individual-review/`. Estos directorios quedan fuera de Git.
