# WebSocket: diagrama de secuencia

Chrome envía una cadena única al servidor eco y comprueba que regresa sin cambios.

```mermaid
sequenceDiagram
    autonumber
    participant E as Ejecutor local
    participant C as WebSocket de Chrome
    participant S as Servidor eco WebSocket
    participant V as TShark y validador
    E->>E: Iniciar captura y abrir Chrome
    E->>C: Ejecutar lab.websocket()
    C->>S: HTTP Upgrade a websocket
    S-->>C: 101 Switching Protocols
    C->>S: Trama de texto con ws-identificador
    S-->>C: Trama de texto con el mismo mensaje
    C->>C: Comparar texto enviado y recibido
    C->>S: Iniciar cierre de WebSocket
    C-->>E: Valores sent y received
    E->>V: Resultado y captura
    V-->>E: Eco exacto en Chrome y tramas WebSocket en el puerto local
```

**Qué comprueba la prueba:** El navegador debe recibir exactamente lo enviado y TShark debe reconocer tramas WebSocket del servidor local.

**Alcance:** El Upgrade contextualiza el intercambio. El criterio actual usa el eco y las tramas WebSocket; no audita todos los detalles del cierre.

[Ver SVG](svg/08-websocket.svg) · [Volver al índice](README.md)
