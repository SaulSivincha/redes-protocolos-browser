# Capturas preparadas de Wireshark

La pestaña Wireshark de la página principal muestra 15 capturas de pantalla auténticas, una por protocolo, tomadas de archivos de tráfico de las ejecuciones individuales verificadas. No es una galería externa ni una tabla que imita la interfaz de Wireshark.

## Qué se preparó

Se utilizaron los registros de `.local/individual-review/verificacion.json`, correspondientes a la revisión de los 15 botones del 3 de diciembre de 2026. Para cada protocolo:

1. Se verificaron los hashes de los originales del manifiesto de su ejecución.
2. Se seleccionaron sus tramas mediante un filtro comprobado con TShark.
3. Se abrió ese archivo original en la aplicación gráfica Wireshark, con las reglas de decodificación y las claves TLS temporales cuando correspondían.
4. Wireshark ocupó la pantalla completa, como única ventana del escritorio `redes-evidencias`.
5. `grim` registró la región exacta de esa ventana, a 1920×1080, sin redibujar la interfaz ni modificar los píxeles capturados.
6. Se registraron su fecha, procedencia, criterio, tramas y hashes en el manifiesto público.

En TCP se agregó el ACK posterior al SYN/SYN+ACK de la validación, localizándolo en el mismo flujo y dirección del cliente. La imagen permite ver los tres segmentos del establecimiento. No se cambió el criterio del validador.

## Qué significa la imagen

La imagen corresponde a la ejecución identificada debajo de ella, no a las pruebas nuevas que se ejecutan desde los botones. Se conserva esa advertencia en la pestaña y al ampliar.

DNS viaja sobre HTTPS hacia el resolvedor local del perfil temporal. La imagen muestra la consulta y respuesta DoH leídas con las claves de esa sesión temporal. Las claves no se incluyen en los recursos públicos.

La imagen SCTP muestra DTLS cifrado. La presencia de SCTP se confirma también con el estado del transporte y la entrega del mensaje en Chrome. SRTP y SRTCP aparecen en el transporte UDP cifrado; se contrastan con perfil negociado, estadísticas y estructura de los paquetes. No se fuerza una decodificación que produzca campos falsos ni se afirma descifrar los medios o el informe de control. Las limitaciones aparecen siempre junto a la imagen.

El manifiesto registra la evidencia complementaria de Chrome, consultable en «Ver procedencia y comprobación». Sus hashes comprueban consistencia con los archivos de origen; no constituyen una firma de autoría.

## Ampliación de la imagen

El botón de la esquina superior derecha abre la captura en un modal. GSAP anima su escala y posición desde la miniatura durante 460 ms y desvanece el fondo; el cierre dura 240 ms. Se puede cerrar con el botón, Escape o el fondo. El foco vuelve al control que abrió la imagen, incluso si se interrumpe la apertura. Con movimiento reducido la apertura y el cierre son inmediatos.

## Archivos y mantenimiento

- `public/evidence/wireshark/*.png`: imágenes originales de la aplicación, preparadas para verse desde cualquier navegador.
- `public/evidence/wireshark/manifest.json`: metadatos, tramas y hashes, sin claves ni credenciales.
- `src/prepare-wireshark.ts`: generación para Linux, Hyprland con dispatchers Lua, Wireshark y grim. Usa perfil propio para no cambiar preferencias personales.
- `public/prepared-wireshark.js`: selector, imagen, procedencia y ampliación; funciona aunque la API del ejecutor no esté disponible.
- `src/review-prepared.ts`: comprobación de archivos e interfaz.

El generador requiere los originales locales. La cuenta que sólo clona el repositorio puede ver las imágenes sin tener esos originales ni instalar Wireshark. Para regenerar todo en una instalación preparada:

```bash
npm run dev
# En otra terminal, con los requisitos de pruebas y captura del README:
npm run review:individual
npm run prepare:wireshark
npm run review:prepared
```

Opciones del generador: `--index ruta/al/registro.json` para otro registro de revisión y `--only tcp` para preparar una sola imagen y `--output .local/captura-prueba` para guardar una preparación de revisión sin modificar las imágenes públicas. La opción individual guarda metadatos de diagnóstico en `.local/`; al publicar el conjunto completo se debe regenerar y comprobar su manifiesto. No editar imágenes o hashes a mano para disimular una ejecución incompleta.

## Integración de futuras animaciones

Las tres pestañas comparten navegación por teclado. El visor de imágenes escucha el evento DOM `lab:protocol-selected`, cuyo `detail` es un identificador del catálogo (`http`, `dns`, `tcp`, etc.). `public/app.js` lo emite al seleccionar una prueba. Si se sustituye el primer reproductor de animaciones por GSAP, conservar ese evento y la pestaña `#wireshark-view`; no hace falta modificar las imágenes.

Fuentes de herramientas: [opciones de Wireshark](https://www.wireshark.org/docs/man-pages/wireshark.html), [dispatchers de Hyprland](https://wiki.hypr.land/configuring/core/dispatchers/). La procedencia de cada prueba se documenta en el manifiesto y en los criterios del proyecto.
