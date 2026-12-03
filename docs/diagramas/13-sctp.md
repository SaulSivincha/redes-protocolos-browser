# SCTP: diagrama de secuencia

El canal de datos WebRTC entrega un mensaje mediante SCTP encapsulado en DTLS.

```mermaid
sequenceDiagram
    autonumber
    participant E as Ejecutor local
    participant A as RTCDataChannel A en Chrome
    participant B as RTCDataChannel B en Chrome
    participant V as TShark y validador
    E->>E: Iniciar captura y crear extremos WebRTC
    Note over A,B: Crear canal e intercambiar SDP con a=sctp-port
    Note over A,B: ICE y DTLS establecen el transporte inferior
    A->>B: Establecer asociación SCTP dentro de DTLS
    Note over A,B: Apertura del canal de datos
    A->>B: Mensaje redes-identificador sobre SCTP y DTLS
    B-->>E: JavaScript registra el mensaje recibido
    A-->>E: sctp.state conectado, mensaje enviado y SDP
    E->>V: Resultado de las APIs y captura DTLS
    V-->>E: SCTP conectado, entrega exacta y transporte DTLS capturado
```

**Qué comprueba la prueba:** Se exige sctpState conectado, mensaje enviado igual al recibido, a=sctp-port en SDP y tráfico DTLS correlacionado.

**Alcance:** La captura muestra el transporte DTLS cifrado. La presencia de SCTP se demuestra mediante la API y la entrega real; no se afirma descifrar sus mensajes en Wireshark.

[Ver SVG](svg/13-sctp.svg) · [Volver al índice](README.md)
