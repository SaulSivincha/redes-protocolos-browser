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

## Consulta para el rediseño del laboratorio (2026-12-03)

Las skills solicitadas no estaban instaladas en `.agents/skills` ni en los directorios locales inspeccionados. Se descargaron para lectura en `/tmp/redes-emil-skills` y `/tmp/redes-gsap-skills`, sin instalación global ni nuevas dependencias del proyecto.

- Emil Kowalski, revisión `f2a50de0df80919bea4a498af1c7d2b38bce5ebf`: `emil-design-eng`, `animate`, `improve-animations`, `review-animations`, `find-animation-opportunities`, `remove-animations`, `choreograph`, `animation-performance`, `break-ui`, `fix-layout-shift`, `mobile-native`, `learn-taste`.
- GSAP, revisión `aed9cfd3277740755f6bfc1155c7aa645403b760`: `gsap-core`, `gsap-plugins`, `gsap-timeline`.

Se consultaron sus SKILL.md y referencias de estándares/auditoría, recetas y catálogos relevantes. Aplicación concreta: eliminar la esfera, no animar navegación frecuente, feedback de pulsación, conservar limpieza y controles GSAP, revisar interrupción y movimiento reducido, probar cadenas técnicas y tamaños pequeños, medir carga fría y reservar espacios. `learn-taste` se aplica al registro de preferencias expresas del encargo en DESIGN.md; no se atribuyen al usuario preferencias inferidas nuevas.

Los flujos completos de esas skills no se certifican como ejecutados: no se generaron vídeos comparativos de CLS ni se ensayó en un teléfono físico. Las comprobaciones efectivamente realizadas y sus límites figuran en REDISENO-REVISION.md. Se prioriza la autorización expresa de implementar y corregir del usuario sobre pausas de aprobación sugeridas por las skills de auditoría.

## Segunda iteración

Se reutilizaron las copias ya descargadas, sin reinstalar skills. Se aplicaron `improve-animations`, `review-animations`, `find-animation-opportunities`, `choreograph`, `animation-performance`, `break-ui`, `fix-layout-shift`, `emil-design-eng` y `learn-taste` sobre el resultado recibido. La guía del compañero se leyó completa y queda archivada en GUIA-ANIMACIONES-GSAP.md; la paleta vigente prevalece sobre su apartado cromático histórico.

Aplicación: integración de las timelines y plugins GSAP aprobados, eliminación del reproductor visual rechazado y del selector de velocidad, llegadas e historial deterministas, retroceso, reserva de espacios tras medir CLS, color contrastado en superficies y pruebas de 15 reproducciones completas. No se añadieron animaciones decorativas ni se reinstalaron bibliotecas. Las preferencias explícitas de la corrección se registran en DESIGN.md.

## Tercera iteración

Se reutilizaron las mismas skills y referencias, sin reinstalación. Aplicación concreta: una sola acción visible de ejecución, selección pasiva comprobada por solicitudes y tiempo de timeline, pausa persistente al cambiar de pestaña, mapa auxiliar inicialmente pausado y composición editorial con índice horizontal. Las quince historias GSAP se conservaron. Las precisiones expresas del usuario se registraron en DESIGN.md; resultados y límites en TERCERA-ITERACION.md.

## Refinamiento visual avanzado

Se reutilizaron los contenidos consultados, sin instalar nuevamente skills. Los resultados históricos anteriores no certifican las pruebas de este entorno; el informe vigente es [REFINAMIENTO-VISUAL.md](REFINAMIENTO-VISUAL.md).

| Skill consultada | Aplicación concreta |
| --- | --- |
| `emil-design-eng` | Jerarquía legible, menos etiquetas, superficies claras, reproductor integrado y resultados en dos columnas |
| `improve-animations`, `review-animations`, `choreograph` | Conservar tiempos educativos y estados al llegar; feedback breve en controles, sin entradas decorativas |
| `animation-performance` | Progreso por transform, evitar escrituras iguales por frame, ajuste SVG al redimensionar y cancelación de consultas obsoletas |
| `break-ui` | Errores reales largos, archivos ausentes, historia de otro protocolo, siete anchuras y mensajes móviles |
| `fix-layout-shift` | Medir carga fría, localizar el salto de la cabecera preview, reservar reloj/etiqueta y volver a medir |
| `learn-taste` | Registrar en DESIGN.md las decisiones aplicadas y precisiones explícitas del usuario |

Los principios de las skills GSAP ya consultadas se mantienen en limpieza de timelines, barra temporal y rutas. No se sustituye la lógica aprobada de TCP ni se reinstalan plugins. Se inspeccionaron capturas, no vídeo comparativo; no se afirma completar todos los procedimientos opcionales de las skills ni una prueba en teléfono físico.

La precisión tipográfica posterior se aplicó mediante tokens rem y roles compartidos: base 16 px, jerarquía de 44/26/19 px, controles 16 px, participantes 17 px, datos técnicos 14 px y etiquetas mínimas de 13 px. `review:type` inspecciona estilos computados, escala física SVG y zoom en 75 escenas, tres vistas y la muestra TCP; también inspecciona un resultado real cuando se proporciona o conserva su JSON. Se reorganizan los controles en móvil en lugar de reducir la letra.
