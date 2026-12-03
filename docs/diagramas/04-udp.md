# UDP: diagrama de secuencia

WebRTC genera datagramas UDP entre dos extremos de una misma instancia de Chrome.

```mermaid
sequenceDiagram
    autonumber
    participant E as Ejecutor local
    participant A as Extremo WebRTC A en Chrome
    participant B as Extremo WebRTC B en Chrome
    participant V as TShark y validador
    E->>E: Iniciar dumpcap en loopback
    E->>A: Crear RTCPeerConnection y vídeo sintético
    E->>B: Crear segundo RTCPeerConnection
    Note over A,B: Oferta, respuesta y candidatos se intercambian en JavaScript
    A->>B: Datagramas UDP de conectividad y transporte
    B-->>A: Datagramas UDP de respuesta y control
    A-->>E: getStats() con candidatos y puertos UDP
    E->>E: Cerrar conexión y guardar captura
    E->>V: Estadísticas, tiempos y datagramas
    V-->>E: UDP observado en los puertos de esta sesión
```

**Qué comprueba la prueba:** Se exigen candidatos UDP en Chrome y paquetes UDP correlacionados por puertos y tiempo con el experimento.

**Alcance:** UDP no establece una conexión propia ni envía acuses de recibo. Las respuestas del dibujo pertenecen a los protocolos transportados sobre UDP.

[Ver SVG](svg/04-udp.svg) · [Volver al índice](README.md)
