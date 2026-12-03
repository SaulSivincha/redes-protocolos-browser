# Laboratorio de protocolos en navegadores

Trabajo final de Redes y Comunicación de Datos, 2026B. Laboratorio local con TypeScript, Node.js, Playwright, Chrome y TShark/Wireshark. Caddy y coturn permiten generar QUIC y TURN desde el navegador.

## Estado actual

**15/15 protocolos verificados en una ejecución completa con Chrome 153.0.8010.36 y TShark 4.7.4.** Las pruebas generaron tráfico real y el validador contrastó los registros del navegador con sus paquetes. La interfaz y la exportación JSON también pasaron sus comprobaciones.

Ver [criterios, tramas y límites por protocolo](docs/VALIDACION.md). SCTP se demuestra mediante la API del navegador y su transporte DTLS; no se afirma haber descifrado su contenido en Wireshark. Los perfiles multimedia protegidos se verifican con sus campos visibles y el cifrado negociado.

![Interfaz del laboratorio con red conceptual y consola operativa](docs/assets/laboratorio.png)

## Preparación

Requisitos: Linux con loopback IPv6, Node.js 24, npm, Google Chrome, OpenSSL, Docker en ejecución y Wireshark/TShark/dumpcap. Para DNS se usa un nombre único de sslip.io, por lo que esa prueba requiere resolución DNS externa. Los demás servicios de prueba se ejecutan localmente.

```bash
npm ci
npm run doctor
npm run typecheck
```

En Arch Linux:

```bash
sudo pacman -S --needed wireshark-cli wireshark-qt
sudo usermod -aG wireshark "$(id -un)"
```

El segundo comando se ejecuta sólo si la cuenta no pertenece aún al grupo. El ejecutor detecta la nueva pertenencia mediante `newgrp wireshark -c`, sin ejecutar Node o Chrome como root. No se cambian permisos del navegador personal ni su almacén de certificados.

## Abrir la página

```bash
npm run dev
```

Abrir `http://127.0.0.1:4173`. La página incluye una animación conceptual de red, consola funcional y controles para HTTP, WebSocket y WebRTC. Los resultados aparecen también en DevTools y se pueden exportar a JSON.

La animación no representa paquetes capturados. Tiene pausa y variante de movimiento reducido. Fuentes y recursos son locales para no introducir tráfico de proveedores externos durante las pruebas.

## Ejecutar las pruebas de los 15 protocolos

```bash
npm run verify
```

Con Chrome visible:

```bash
npm run verify -- --headed
```

El ejecutor:

1. Inicia servidores HTTP, IPv6 y HTTPS/HTTP2 en puertos libres de loopback.
2. Inicia Caddy y coturn en contenedores temporales con imágenes fijadas por digest; los servicios se ligan a 127.0.0.1.
3. Inicia capturas de loopback y DNS si el usuario dispone del permiso requerido.
4. Abre un Chrome temporal y realiza las pruebas con mensajes y nombres únicos.
5. Cierra navegador, capturas y contenedores, guarda datos originales y genera la validación.

No abre sesiones personales, no usa cámara ni micrófono y no instala certificados en el sistema. El contexto temporal acepta el certificado autofirmado del laboratorio; para QUIC se limita la excepción SPKI a su clave pública.

## Evidencias y análisis

Cada ejecución crea `evidencias/verificacion-ID/`:

| Archivo | Contenido |
|---|---|
| `resultado.json` | Versión de Chrome, tiempos, observaciones CDP, datos y estadísticas reales |
| `trafico-local.pcapng` | Tráfico de las pruebas locales |
| `trafico-dns.pcapng` | Tráfico DNS durante el experimento; el validador selecciona el nombre único |
| `*.pcapng.tsv` | Campos extraídos por TShark |
| `manifest.json` | Hashes de los archivos originales |
| `validacion.json` / `VALIDACION.md` | Criterios, tramas, resultados y límites por protocolo |
| `navegador-*.png` | Capturas de las pruebas |
| `netlog.json` | Registro de red del Chrome temporal |

Las claves TLS y las evidencias crudas quedan fuera de Git. Se seleccionarán copias revisadas para la entrega. El manifiesto comprueba consistencia respecto de la ejecución; no es una firma de autoría.

Volver a analizar la última ejecución:

```bash
npm run validate
```

O una carpeta determinada:

```bash
npm run validate -- evidencias/verificacion-ID
```

Abrir los `.pcapng` en Wireshark para examinar las tramas indicadas en el informe. El tráfico multimedia protegido conserva su cifrado: el informe distingue evidencia de la API del navegador, negociación y campos visibles, sin afirmar descifrado cuando no se ha realizado.

## Verificación de la interfaz

Con `npm run dev` en ejecución:

```bash
npm run review:ui
npm run review:evidence
```

`review:ui` comprueba pruebas básicas, controles, exportación, animación, pausa, movimiento reducido y ausencia de desbordamiento horizontal en móvil/escritorio. Artefactos en `.local/ui-review/`. `review:evidence` parte de una ejecución 15/15 y comprueba que el validador rechaza una copia alterada de los resultados.

## Documentación

- [Plan de tres fases técnicas](docs/PLAN.md).
- [Explicación de cada componente](docs/COMO-FUNCIONA.md).
- [Matriz de protocolos y reglas de conteo](docs/MATRIZ-PROTOCOLOS.md).
- [Avance de viabilidad](docs/FASE-1.md).
- [Resultado de validación](docs/VALIDACION.md).
- [Índice del informe académico](docs/INDICE-INFORME.md).
- [Guía de colaboración y commits](CONTRIBUTING.md).
- [Sistema visual](DESIGN.md).
- [Skills aplicadas y revisión de diseño](docs/SKILLS.md).

El informe académico y la presentación se prepararán después, fuera de las tres fases técnicas solicitadas.
