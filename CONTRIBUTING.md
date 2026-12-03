# Colaboración

## Preparación

Leer `README.md`, instalar dependencias con `npm ci` y comprobar el código con `npm run typecheck`. Las pruebas completas requieren los servicios y permisos indicados en el README.

## Ramas

Trabajar en una rama por cambio:

- `feat/nombre-del-cambio` para funcionalidad.
- `fix/nombre-del-problema` para correcciones.
- `docs/nombre-del-documento` para documentación.

Abrir un pull request a `main` que explique el cambio y cómo se verificó. Mantener cada cambio centrado en una tarea.

## Mensajes de commit

Usar [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/):

```text
tipo(alcance): descripción breve
```

Tipos habituales: `feat`, `fix`, `docs`, `test`, `refactor` y `chore`. El alcance es opcional; por ejemplo:

```text
feat(protocols): add DNS verification
fix(capture): close capture processes on failure
docs(setup): explain Wireshark permissions
```

## Evidencias

No subir claves, certificados privados, registros de sesiones personales ni capturas crudas sin revisar. Los archivos locales de evidencias, las dependencias y las skills descargadas están excluidos de Git.

Una prueba que sólo haya funcionado en el navegador no se presenta como validación de paquetes. Documentar los resultados incompletos y sus limitaciones.
