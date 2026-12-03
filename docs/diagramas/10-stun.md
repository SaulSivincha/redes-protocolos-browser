# STUN: diagrama de secuencia

En el escenario WebRTC directo, STUN comprueba conectividad entre los dos extremos.

```mermaid
sequenceDiagram
    autonumber
    participant E as Ejecutor local
    participant A as Extremo WebRTC A en Chrome
    participant B as Extremo WebRTC B en Chrome
    participant V as TShark y validador
    E->>E: Iniciar captura
    E->>A: Crear extremo A con iceServers vacío
    E->>B: Crear extremo B con iceServers vacío
    Note over A,B: JavaScript intercambia oferta, respuesta y candidatos ICE
    A->>B: STUN Binding Request sobre UDP
    B-->>A: STUN Binding Success Response
    Note over A,B: Se realizan comprobaciones ICE en ambos sentidos
    A-->>E: connectionState conectado y estadísticas de candidatos
    E->>V: Estadísticas, tiempos y captura
    V-->>E: Binding Request y Success Response en los puertos de la sesión
```

**Qué comprueba la prueba:** Se exige WebRTC conectado y tipos STUN Binding Request y Binding Success Response en el tráfico de la sesión.

**Alcance:** Aquí STUN no requiere un servidor público: los propios extremos usan mensajes STUN durante ICE. El dibujo destaca un intercambio representativo.

[Ver SVG](svg/10-stun.svg) · [Volver al índice](README.md)
