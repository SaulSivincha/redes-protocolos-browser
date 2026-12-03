# SRTCP: diagrama de secuencia

Durante el vídeo, los extremos intercambian control RTCP protegido mediante SRTCP.

```mermaid
sequenceDiagram
    autonumber
    participant E as Ejecutor local
    participant A as Emisor WebRTC A en Chrome
    participant B as Receptor WebRTC B en Chrome
    participant V as TShark y validador
    E->>E: Iniciar captura y sesión de vídeo
    Note over A,B: ICE y DTLS-SRTP establecen transporte y claves
    A->>B: Vídeo protegido mediante SRTP
    B-->>A: Informes de recepción protegidos con SRTCP
    A->>B: Control RTCP protegido con SRTCP
    Note over A,B: Control y medios comparten el transporte UDP negociado
    A-->>E: remote-inbound-rtp y mediciones de ida y vuelta
    A-->>E: Perfil SRTP negociado
    E->>V: Estadísticas y captura de la sesión
    V->>V: Revisar tipo RTCP, índice SRTCP y bit E
    V-->>E: Informes remotos y estructura SRTCP compatibles con el perfil
```

**Qué comprueba la prueba:** Se exige el perfil con HMAC-SHA1 de 80 bits, estadísticas remote-inbound-rtp con mediciones de ida y vuelta y estructura SRTCP con bit E activo.

**Alcance:** Se inspeccionan tipos RTCP 200, 201, 205 o 206 y la posición del índice según el perfil negociado. No se descifra el informe ni se presenta una etiqueta RTCP como prueba suficiente.

[Ver SVG](svg/15-srtcp.svg) · [Volver al índice](README.md)
