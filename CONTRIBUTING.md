# Guía de Contribución (`CONTRIBUTING.md`)

Esta guía define los estándares de trabajo, gestión de ramas, formato de commits y trazabilidad para **Proyect-Restaurant**. Todo cambio en el repositorio debe seguir estas reglas para mantener un historial limpio, auditable y consistente junto con [CHANGELOG.md](./CHANGELOG.md).

---

## 1. Estrategia de Ramas

El proyecto utiliza un flujo de promoción en tres entornos principales: **`dev` → `qa` → `main`**.

```text
main (producción — solo versiones etiquetadas vX.Y.Z)
  ▲
  │ PR + validación QA + release SemVer
qa (aseguramiento de calidad / staging)
  ▲
  │ PR + code review + pruebas en verde
dev (integración activa de desarrollo)
  ▲
  │ PR desde rama de trabajo
feat/* | fix/* | docs/* | refactor/* | test/* | chore/*
```

### Ramas permanentes

| Rama | Propósito | Reglas |
| --- | --- | --- |
| `main` | Código estable listo para producción | Prohibido hacer commits directos. Solo recibe merges aprobados desde `qa` o `hotfix/*`. Cada release lleva una etiqueta SemVer (`vX.Y.Z`). |
| `qa` | Entorno de pruebas integrales y validación QA | No se desarrolla directamente aquí. Recibe promociones desde `dev` (o `hotfix/*`) para verificación previa a producción. |
| `dev` | Rama base de desarrollo e integración diaria | Toda nueva funcionalidad o corrección nace desde `dev` y vuelve a `dev` mediante Pull Request. |

### Ramas temporales de trabajo

Crea siempre una rama corta desde `dev` (excepto `hotfix/*`, que nace desde `main`):

| Prefijo | Uso | Ejemplo |
| --- | --- | --- |
| `feat/` | Nueva funcionalidad | `feat/12-gestion-mesas` |
| `fix/` | Corrección de errores en desarrollo/QA | `fix/45-calculo-propina` |
| `docs/` | Documentación y guías | `docs/api-endpoints` |
| `refactor/` | Refactorización sin cambio funcional | `refactor/servicio-pedidos` |
| `test/` | Incorporación o mejora de pruebas | `test/e2e-reservas` |
| `chore/` | Tareas de mantenimiento, tooling o dependencias | `chore/configurar-linter` |
| `hotfix/` | Corrección urgente sobre producción (sale de `main`) | `hotfix/error-cobro-iva` |

> **Hotfixes:** Un `hotfix/*` parte de `main`, se integra a `main` (con incremento de versión `PATCH` en `CHANGELOG.md` y nuevo tag) y luego se sincroniza hacia `qa` y `dev`.

---

## 2. Estándar de Commits (Conventional Commits 1.0.0)

Todos los mensajes de commit deben seguir [Conventional Commits 1.0.0](https://www.conventionalcommits.org/es/v1.0.0/):

```text
<tipo>(<alcance opcional>): <descripción breve en imperativo>

[cuerpo opcional: explica el por qué y el contexto del cambio]

[pie opcional: referencias a issues o cambios incompatibles]
```

### Tipos permitidos

| Tipo | Descripción | Impacto en SemVer |
| --- | --- | --- |
| `feat` | Nueva funcionalidad visible para el usuario o API | `MINOR` |
| `fix` | Corrección de un defecto | `PATCH` |
| `docs` | Cambios exclusivos de documentación | — |
| `style` | Formato, espacios o estilo sin alterar lógica | — |
| `refactor` | Mejora interna sin agregar funcionalidad ni corregir bugs | — |
| `perf` | Mejora de rendimiento | `PATCH` |
| `test` | Adición o ajuste de pruebas | — |
| `build` | Cambios en build o dependencias externas | — |
| `ci` | Cambios en pipelines de CI/CD | — |
| `chore` | Mantenimiento general que no modifica código fuente ni tests | — |
| `revert` | Reversión de un commit anterior | Según commit revertido |

### Reglas de redacción

- Usar modo imperativo en minúscula y sin punto final en el asunto (máx. 72 caracteres).
- Incluir alcance (`scope`) cuando aporte claridad: `feat(menu): ...`, `fix(orders): ...`, `docs(traceability): ...`.
- Indicar cambios incompatibles con `!` después del tipo/alcance (`feat(api)!: ...`) y/o un bloque `BREAKING CHANGE:` en el pie (incremento `MAJOR`).
- Referenciar issues o tickets en el pie: `Refs #12` o `Closes #12`.

### Ejemplos

```text
# Correcto
feat(menu): add dish availability toggle
fix(orders): prevent duplicate order submission on retry
docs(governance): initialize CONTRIBUTING.md and CHANGELOG.md

# Incorrecto
update
cambios varios
fix bug.
```

---

## 3. Trazabilidad y `CHANGELOG.md`

La trazabilidad completa de cualquier cambio sigue esta cadena:

```text
Issue / Requerimiento
  → Rama (<tipo>/<id-descripcion>)
    → Commits (Conventional Commits)
      → Pull Request hacia dev
        → Entrada en CHANGELOG.md bajo [Unreleased]
          → Promoción y validación en qa
            → Release en main (versión [X.Y.Z] + tag vX.Y.Z)
```

### Reglas para `CHANGELOG.md`

El archivo [CHANGELOG.md](./CHANGELOG.md) sigue [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/) y [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).

1. **En cada cambio relevante hacia `dev`:** agrega una línea clara y concisa bajo `## [Unreleased]` en la categoría correspondiente:
   - `Added` — nuevas funcionalidades.
   - `Changed` — cambios en funcionalidades existentes.
   - `Deprecated` — funcionalidades próximas a eliminarse.
   - `Removed` — funcionalidades eliminadas.
   - `Fixed` — correcciones de errores.
   - `Security` — parches o mejoras de seguridad.
2. **Al promover `qa` → `main` (Release):**
   - Mueve los ítems de `## [Unreleased]` a una nueva sección `## [X.Y.Z] - YYYY-MM-DD`.
   - Deja `## [Unreleased]` vacía y lista para el siguiente ciclo.
   - Actualiza los enlaces de comparación al final de `CHANGELOG.md`.
   - Crea la etiqueta anotada en `main`: `git tag -a vX.Y.Z -m "Release vX.Y.Z"`.
   - Sincroniza la confirmación de release hacia `qa` y `dev` para mantener trazabilidad exacta entre ramas.

---

## 4. Flujo de Trabajo Diario

### Crear una contribución sobre `dev`

```bash
# 1. Sincronizar dev
git checkout dev
git pull origin dev

# 2. Crear rama de trabajo
git checkout -b feat/mi-funcionalidad

# 3. Implementar cambios, añadir pruebas y actualizar CHANGELOG.md ([Unreleased])
git add <archivos>
git commit -m "feat(modulo): describir el cambio en imperativo"

# 4. Publicar rama y abrir Pull Request hacia dev
git push -u origin feat/mi-funcionalidad
```

### Promoción de entornos

1. **`feat/*` → `dev`:** Pull Request con revisión de código, pruebas en verde y actualización de `CHANGELOG.md`.
2. **`dev` → `qa`:** Pull Request de integración para pruebas funcionales, regresión y validación QA.
3. **`qa` → `main`:** Pull Request de release una vez aprobado por QA, cerrando la versión en `CHANGELOG.md` y creando el tag `vX.Y.Z`.

---

## 5. Checklist de Pull Request

Antes de solicitar revisión en un PR hacia `dev`:

- [ ] La rama parte de `dev` actualizado y no tiene conflictos.
- [ ] Todos los commits cumplen con **Conventional Commits**.
- [ ] El cambio incluye o actualiza las pruebas correspondientes y todas pasan.
- [ ] No se incluyen credenciales, secretos, archivos `.env` ni trazas de depuración.
- [ ] Se registró el cambio en `CHANGELOG.md` bajo `## [Unreleased]`.
- [ ] La descripción del PR explica el **qué**, el **por qué** y referencia el issue relacionado (`Closes #...` / `Refs #...`).
