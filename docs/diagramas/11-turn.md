# TURN: diagrama de secuencia

El escenario fuerza relay para que ambos extremos usen coturn como retransmisor.

```mermaid
sequenceDiagram
    autonumber
    participant E as Ejecutor local
    participant A as Extremo WebRTC A en Chrome
    participant T as coturn local
    participant B as Extremo WebRTC B en Chrome
    participant V as TShark y validador
    E->>T: Iniciar servicio con credenciales temporales
    E->>E: Iniciar captura
    E->>A: Crear conexión con iceTransportPolicy relay
    E->>B: Crear conexión con iceTransportPolicy relay
    A->>T: Allocate y autenticación TURN
    T-->>A: Allocate Success y dirección relay
    B->>T: Allocate y autenticación TURN
    T-->>B: Allocate Success y dirección relay
    Note over A,B: JavaScript intercambia SDP y candidatos relay
    A->>T: Tráfico de la sesión hacia el relay remoto
    T->>B: Retransmitir tráfico
    B-->>T: Respuestas de la sesión
    T-->>A: Retransmitir respuestas
    A-->>E: Mensaje entregado y par seleccionado
    E->>V: Captura y candidatos seleccionados
    V-->>E: Allocate Request y Success, con relay en ambos extremos
```

**Qué comprueba la prueba:** Se exige entrega del mensaje, candidatos seleccionados relay en ambos extremos y mensajes Allocate Request y Success en la captura.

**Alcance:** La autenticación y la retransmisión están resumidas. Una etiqueta STUN sola no prueba TURN: Allocate usa el formato de mensajes STUN.

[Ver SVG](svg/11-turn.svg) · [Volver al índice](README.md)
