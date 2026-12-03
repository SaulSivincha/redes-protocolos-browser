# DNS: diagrama de secuencia

Chrome resuelve un nombre nuevo de la zona reservada redes.test mediante DNS sobre HTTPS local.

```mermaid
sequenceDiagram
    autonumber
    participant E as Ejecutor local
    participant C as Resolvedor de Chrome temporal
    participant D as Resolvedor DoH local
    participant H as Servidor HTTP local
    participant V as TShark y validador
    E->>E: Iniciar captura del puerto HTTPS del resolvedor
    E->>C: Configurar DoH sólo en el perfil temporal
    E->>C: Navegar a http://redes-ID.redes.test:puerto/probe.html
    C->>D: Consulta DNS A dentro de HTTPS
    D-->>C: Respuesta DNS A con 127.0.0.1
    Note over C,D: Pueden existir consultas adicionales, por ejemplo AAAA
    C->>H: GET /probe.html usando la dirección resuelta
    H-->>C: HTTP 200
    C-->>E: URL y dirección remota observadas por CDP
    E->>V: Captura, resultado y claves TLS temporales
    V->>V: Descifrar DoH y buscar el nombre único
    V-->>E: Consulta y respuesta A coinciden con la navegación
```

**Qué comprueba la prueba:** El nombre consultado debe coincidir con el de la navegación, la respuesta A debe contener 127.0.0.1 y Chrome debe usar esa dirección.

**Alcance:** JavaScript no fabrica una consulta para simular la resolución. La realiza el resolvedor del Chrome temporal. No se modifica el DNS del sistema.

[Ver SVG](svg/02-dns.svg) · [Volver al índice](README.md)
