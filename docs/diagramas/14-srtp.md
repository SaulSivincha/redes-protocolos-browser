# SRTP: diagrama de secuencia

Un canvas genera vídeo sintético que WebRTC transmite con el perfil SRTP negociado.

```mermaid
sequenceDiagram
    autonumber
    participant E as Ejecutor local
    participant A as Emisor WebRTC A en Chrome
    participant B as Receptor WebRTC B en Chrome
    participant V as TShark y validador
    E->>E: Iniciar captura
    E->>A: Añadir vídeo de canvas.captureStream()
    Note over A,B: Intercambiar SDP y establecer ICE y DTLS
    Note over A,B: DTLS-SRTP deriva claves para proteger los medios
    loop Durante la transmisión de vídeo sintético
        A->>B: Paquetes SRTP sobre UDP
    end
    A-->>E: srtpCipher, SSRC y packetsSent
    B-->>E: SSRC y packetsReceived
    E->>V: Estadísticas y captura de los puertos WebRTC
    V-->>E: Perfil SRTP, recepción real y SSRC visible coincidentes
```

**Qué comprueba la prueba:** Se exige SRTP_AES128_CM_HMAC_SHA1_80, vídeo recibido y cabeceras RTP visibles con el SSRC del flujo enviado.

**Alcance:** Los medios no viajan como carga dentro de DTLS: DTLS-SRTP establece claves y SRTP protege los paquetes multimedia. El contenido del vídeo sigue cifrado.

[Ver SVG](svg/14-srtp.svg) · [Volver al índice](README.md)
