# TCP: diagrama de secuencia

La solicitud HTTP del experimento identifica el flujo TCP cuya apertura se comprueba.

```mermaid
sequenceDiagram
    autonumber
    participant E as Ejecutor local
    participant C as Pila TCP de Chrome y del sistema
    participant S as Pila TCP del servidor local
    participant V as TShark y validador
    E->>E: Iniciar captura antes de abrir Chrome
    E->>C: Abrir página y solicitar recurso con nonce
    C->>S: SYN
    S-->>C: SYN + ACK
    C->>S: ACK
    C->>S: GET /api/echo?nonce=identificador
    S-->>C: HTTP 200
    C-->>E: Resultado de la solicitud
    E->>V: Resultado y captura cerrada
    V->>V: Localizar GET y su tcp.stream
    V-->>E: SYN y SYN/ACK presentes en ese flujo
```

**Qué comprueba la prueba:** El validador localiza la solicitud única y exige SYN y SYN/ACK en su flujo TCP.

**Alcance:** El ACK se representa como parte del establecimiento normal. El criterio actual comprueba específicamente SYN y SYN/ACK; no es una auditoría completa de TCP.

[Ver SVG](svg/03-tcp.svg) · [Volver al índice](README.md)
