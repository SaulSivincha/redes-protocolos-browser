# Plan de tres fases técnicas

## 1. Viabilidad — completada

Se eligieron y probaron 15 protocolos utilizados en comunicaciones del navegador: HTTP, DNS, TCP, UDP, IPv4, IPv6, TLS, WebSocket, QUIC, STUN, TURN, DTLS, SCTP, SRTP y SRTCP. Chrome, herramientas de captura y servicios locales se verificaron en el equipo.

## 2. Automatización — completada

`npm run verify` inicia servicios temporales y un Chrome aislado, ejecuta ocho experimentos que cubren los 15 protocolos, captura tráfico, cierra recursos y genera resultados. Mensajes y nombres únicos permiten relacionar las acciones con los paquetes. `npm run validate` repite el análisis sobre una ejecución guardada.

## 3. Validación — completada en el entorno probado

La ejecución final terminó en 15/15 con Chrome 153.0.8010.36 y TShark 4.7.4. El informe [VALIDACION.md](VALIDACION.md) especifica criterios, tramas y límites por protocolo. El validador rechazó una copia alterada de resultados. La interfaz también pasó pruebas funcionales, de movimiento reducido y de composición móvil/escritorio.

Estos resultados corresponden al entorno documentado; cada colaborador debe repetir las pruebas en su instalación.

## Trabajo posterior

El informe académico, las diapositivas y el guion de exposición se harán después. No forman parte de estas tres fases técnicas. El enunciado fija entrega escrita el 4 de diciembre de 2026 y exposiciones del 7 al 10 de diciembre.
