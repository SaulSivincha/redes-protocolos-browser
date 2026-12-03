# Índice del informe final

Título propuesto: **Verificación experimental de 15 protocolos de red en Google Chrome**.

## Secciones preliminares

- Carátula: universidad, escuela, curso, docente, título, nombres y códigos de los cinco integrantes, navegador utilizado y fecha de entrega.
- Índice general.
- Lista de figuras y tablas.

## 1. Introducción

1.1. Contexto y propósito del trabajo.
1.2. Alcance de la verificación en el navegador.

## 2. Objetivos

2.1. Objetivo general.
2.2. Objetivos específicos.

## 3. Fundamentos de redes aplicados

3.1. Arquitectura TCP/IP y encapsulación.
3.2. Función y ubicación de los protocolos seleccionados.
3.3. Comunicaciones web y WebRTC.

## 4. Metodología y entorno experimental

4.1. Navegador, versiones y equipo utilizado.
4.2. Herramientas de prueba y captura de tráfico.
4.3. Selección de los 15 protocolos.
4.4. Preparación de los servicios locales y escenarios.
4.5. Criterios de verificación y correlación de evidencias.
4.6. Alcance de las pruebas locales y del tráfico cifrado.

## 5. Diseño de la aplicación y explicación del código

5.1. Arquitectura y organización del repositorio.
5.2. Servidores HTTP, HTTPS y WebSocket.
5.3. Automatización del navegador con Playwright.
5.4. Pruebas WebRTC y servicios Caddy y coturn.
5.5. Captura con dumpcap y análisis con TShark.
5.6. Validador de resultados e integridad de los archivos.
5.7. Interfaz, consola de pruebas y exportación de resultados.

## 6. Verificación experimental de los protocolos

6.1. HTTP.
6.2. DNS.
6.3. TCP.
6.4. UDP.
6.5. IPv4.
6.6. IPv6.
6.7. TLS.
6.8. WebSocket.
6.9. QUIC.
6.10. STUN.
6.11. TURN.
6.12. DTLS.
6.13. SCTP.
6.14. SRTP.
6.15. SRTCP.

Cada apartado seguirá la misma estructura: función del protocolo, acción ejecutada en el navegador, procedimiento reproducible, evidencia del navegador y del tráfico, interpretación y límites del resultado. Las pruebas que comparten una sesión se referenciarán entre sí para evitar repetir el procedimiento y las figuras.

## 7. Resultados y análisis

7.1. Matriz consolidada de verificación de los 15 protocolos.
7.2. Relación entre las acciones del navegador y los paquetes observados.
7.3. Resultados de automatización y comprobación de integridad.
7.4. Limitaciones y condiciones de reproducción.

## 8. Importancia de los temas de Redes y Comunicación de Datos aplicados al trabajo

8.1. Encapsulación, direccionamiento y transporte.
8.2. Resolución de nombres y comunicaciones web.
8.3. Seguridad y comunicaciones en tiempo real.
8.4. Utilidad del análisis de tráfico para verificar y diagnosticar comunicaciones.

## 9. Conclusiones

## 10. Referencias bibliográficas

## 11. Anexos

11.1. Instrucciones de instalación y ejecución.
11.2. Filtros y evidencias complementarias de Wireshark.
11.3. Estructura de resultados, manifiesto e informe del validador.
11.4. Enlace al repositorio y versión del código utilizada.

La introducción, la explicación del código, la importancia de los temas aplicados y las conclusiones corresponden a apartados explícitos del enunciado. La metodología, las verificaciones y el análisis organizan las evidencias que sustentan el objetivo. La animación de la interfaz se describirá como representación conceptual; no se presentará como tráfico capturado.
