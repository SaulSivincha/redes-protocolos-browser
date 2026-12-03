# DTLS: diagrama de secuencia

Los extremos WebRTC negocian DTLS sobre el transporte UDP seleccionado por ICE.

```mermaid
sequenceDiagram
    autonumber
    participant E as Ejecutor local
    participant A as Extremo WebRTC A en Chrome
    participant B as Extremo WebRTC B en Chrome
    participant V as TShark y validador
    E->>E: Iniciar captura y crear extremos WebRTC
    Note over A,B: Intercambiar SDP y seleccionar conectividad ICE
    A->>B: Mensajes de negociación DTLS sobre UDP
    B-->>A: Mensajes de respuesta DTLS sobre UDP
    Note over A,B: El rol cliente depende de la negociación, no del nombre A o B
    A->>A: Estado del transporte DTLS pasa a connected
    A->>B: Comunicación protegida del escenario
    A-->>E: sctp.transport.state y estadísticas
    E->>V: Resultado de Chrome y captura
    V-->>E: Estado DTLS conectado y mensajes de handshake capturados
```

**Qué comprueba la prueba:** El estado DTLS de Chrome debe ser connected y la captura debe contener mensajes de negociación DTLS en los puertos de la sesión.

**Alcance:** El diagrama no fija qué extremo inicia el handshake ni una versión DTLS concreta. Esos detalles se consultan en la captura real.

[Ver SVG](svg/12-dtls.svg) · [Volver al índice](README.md)
