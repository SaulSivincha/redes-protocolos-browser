# Skills de diseño aplicadas

Consultadas el 3 de diciembre de 2026. Descargadas localmente en `.agents/skills/`; no se modificó la configuración global de Claude Code ni de Codex.

- [Anthropic frontend-design](https://github.com/anthropics/skills/tree/main/skills/frontend-design): dirección visual, tipografía, jerarquía y composición.
- [Hallmark de Nutlope](https://github.com/Nutlope/hallmark/tree/main/skills/hallmark): diseño de pantalla operativa y revisión `sloplint --scope app --render`.
- [Impeccable de pbakaus](https://github.com/pbakaus/impeccable/tree/main/.agents/skills/impeccable): guía `animate`, craft floor y captura normal/reducida de movimiento.

La comparación de animación utilizó estrellas del repositorio, no de una skill individual: Impeccable 121064, Emil Kowalski/skills 62253, GSAP/gsap-skills 19460. Impeccable fue el mayor de esos repositorios especializados comparados; no se afirma un máximo absoluto de todo GitHub. Frontend-design de Anthropic pertenece a una colección general de 203728 estrellas.

## Verificación del diseño

- Hallmark: revisión estática y renderizada de HTML, estilos y tokens, tanto desde archivo como desde la URL local. Última ejecución: 0 FAIL, 0 REFLEX, 0 WARN.
- Playwright: los 15 botones individuales con captura real, tabla y detalle de tramas, descarga pcapng, permisos de sesión y exclusión de capturas simultáneas. También pausa, movimiento reducido, exportación y ausencia de desbordamiento horizontal en móvil/escritorio.
- Impeccable: filmstrips normal/reducido y reportes en `.local/motion/`. El medidor advierte que canvas y temporizadores requieren inspección visual; no se presenta como un benchmark de rendimiento.
- Revisor independiente autorizado por las instrucciones de las skills: disposición `ship`, sin arreglos materiales. Evidencia revisada: escritorio, móvil y ambos filmstrips.
- El detector de Impeccable señaló Space Grotesk como una fuente frecuente. Se conservó como elección geométrica para esta pantalla; no es un defecto de legibilidad ni una afirmación de exclusividad.

Las capturas de revisión son artefactos locales de desarrollo, no evidencia final de los 15 protocolos.

La ampliación de controles conserva el sistema visual existente. Su revisión Hallmark renderizada terminó sin fallos, advertencias ni reflexes; las evidencias técnicas individuales se documentan por separado en [VALIDACION-INDIVIDUAL.md](VALIDACION-INDIVIDUAL.md).
