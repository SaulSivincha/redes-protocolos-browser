# QUIC: diagrama de secuencia

Chrome accede a Caddy local mediante HTTP/3 transportado sobre QUIC.

```mermaid
sequenceDiagram
    autonumber
    participant E as Ejecutor local
    participant C as Chrome temporal
    participant S as Caddy local
    participant V as TShark y validador
    E->>S: Iniciar contenedor temporal con HTTP/3
    E->>E: Iniciar captura de loopback
    E->>C: Configurar origen QUIC y pin de la clave del servidor
    C->>S: Paquetes QUIC Initial sobre UDP
    S-->>C: Respuesta QUIC y negociación criptográfica
    Note over C,S: Intercambio QUIC resumido, con TLS 1.3 integrado
    C->>S: GET con nonce mediante HTTP/3
    S-->>C: Respuesta HTTP/3 con identificador de ejecución
    C-->>E: CDP informa protocolo h3 y contenido recibido
    E->>V: Resultado y captura del puerto de Caddy
    V-->>E: h3 observado y QUIC con versión en la captura
```

**Qué comprueba la prueba:** Chrome debe negociar h3, recibir el identificador esperado y producir paquetes QUIC con versión reconocida en el puerto de Caddy.

**Alcance:** HTTP/3 aporta evidencia de QUIC. No se cuenta como un segundo protocolo HTTP independiente.

[Ver SVG](svg/09-quic.svg) · [Volver al índice](README.md)
