# TLS: diagrama de secuencia

La navegación HTTPS local negocia TLS con un certificado autofirmado del laboratorio.

```mermaid
sequenceDiagram
    autonumber
    participant E as Ejecutor local
    participant C as Chrome temporal
    participant S as Servidor HTTPS local
    participant V as TShark y validador
    E->>E: Preparar certificado e iniciar captura
    E->>C: Navegar a la página HTTPS del laboratorio
    C->>S: ClientHello
    S-->>C: ServerHello y mensajes de negociación TLS
    C->>S: Completar negociación TLS
    Note over C,S: Diagrama resumido, no enumera todos los mensajes TLS
    C->>S: Solicitud HTTP protegida por TLS
    S-->>C: Página dentro del canal TLS
    C-->>E: CDP informa versión TLS y detalles de seguridad
    E->>V: Resultado y captura del puerto HTTPS
    V-->>E: TLS observado por Chrome y ClientHello capturado
```

**Qué comprueba la prueba:** Se requiere una navegación HTTPS correcta, detalles TLS en CDP y un ClientHello en el puerto del servicio.

**Alcance:** El certificado se acepta sólo en el contexto temporal del laboratorio. No se modifica el almacén de confianza personal.

[Ver SVG](svg/07-tls.svg) · [Volver al índice](README.md)
