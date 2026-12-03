# HTTP: diagrama de secuencia

La prueba envía una solicitud HTTP con un identificador único y comprueba su respuesta.

```mermaid
sequenceDiagram
    autonumber
    participant P as Página del laboratorio
    participant E as Ejecutor local
    participant C as Chrome temporal
    participant S as Servidor HTTP local
    participant V as TShark y validador
    P->>E: Demostrar HTTP
    E->>E: Iniciar dumpcap antes de Chrome
    E->>C: Abrir probe.html y ejecutar lab.http()
    C->>S: GET /api/echo?nonce=identificador
    S-->>C: HTTP 200 y JSON con el mismo nonce
    C-->>E: Estado, nonce, dirección y versión HTTP
    E->>E: Cerrar Chrome y guardar captura
    E->>V: Analizar captura y resultado de Chrome
    V-->>P: GET y su respuesta 200 correlacionados por trama
```

**Qué comprueba la prueba:** El validador exige HTTP 200 en Chrome y la respuesta de esa solicitud exacta mediante http.request_in, dentro del mismo flujo TCP.

**Alcance:** El nonce permite distinguir la prueba de otras solicitudes de la página.

[Ver SVG](svg/01-http.svg) · [Volver al índice](README.md)
