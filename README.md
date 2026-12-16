# Brasa & Olivo — Proyect-Restaurant (`v1.2.0`)

[![CI — Calidad y Build](https://github.com/copito111/Proyect-Restaurant/actions/workflows/ci.yml/badge.svg)](https://github.com/copito111/Proyect-Restaurant/actions/workflows/ci.yml)

Plataforma gastronómica full-stack construida con **React 19, TypeScript, Tailwind CSS v4, Framer Motion, Express 5 y PostgreSQL**, diseñada con estética editorial de hospitalidad, gestión completa por roles, carga de imágenes, campañas de marketing, chatbot concierge y trazabilidad profesional en Git/GitHub.

---

## Características principales

- **Hero cinematográfico ligado al scroll:** 4 escenas gastronómicas (*Picanha → Pulpo → Costillas → Negroni ahumado*) con crossfade continuo sin cortes, movimiento reactivo al scroll (`useScroll` + `useTransform`) y paralaje al cursor.
- **Carta simétrica de 18 platos originales:** Fotografías culinarias de estudio en `public/dishes/`, contadores por categoría, filtros dietéticos, favoritos persistentes, ordenamiento dinámico, badge `N en pedido` y modal de detalle con maridaje y notas limpias para cocina.
- **Animación parabólica *Fly-to-Cart* y Checkout completo:** La fotografía del plato vuela al carrito con rebote *spring*, toasts animados, sugerencias de maridaje en 1 clic, cupones (`BRASA10`, `CHEF15`), modalidad *En mesa* / *Domicilio* y seguimiento en cocina (`BO-XXXX`).
- **Autenticación por roles y recuperación real de contraseña:** `Visitante`, `Cliente` y `Administrador` en portal editorial split-panel con validaciones estándar (política de contraseña segura con medidor/checklist, Bloq Mayús, bloqueo anti fuerza bruta 30s) y **recuperación OTP de 6 dígitos en 2 pasos**.
- **Consola Admin CRUD editorial (5 módulos):**
  1. **Pedidos:** aceptar/confirmar, rechazar, avanzar cocina, editar, eliminar y crear comandas manuales.
  2. **Reservas:** confirmar, cancelar o eliminar reservas de mesa (`RES-XXXX`).
  3. **Productos CRUD:** crear, editar, eliminar y restaurar platos subiendo fotos reales desde PC (`ImageUploadField` con compresión `<canvas>`), URL o galería visual.
  4. **Cuentas:** crear, editar foto de perfil/rol y eliminar cuentas de clientes.
  5. **Marca y Banners:** editar logotipo oficial (`public/brand/brasa-olivo-logo.jpg`), nombre/eslogan y publicar anuncios promocionales por secciones (`hero-below`, `menu-mid`, `pre-footer`).
- **Asistente Chatbot Concierge (`ConciergeChatbot`):** sincronizado en vivo con el rol activo, catálogo, cupones y pedidos; recomienda platos con botón **`+ Agregar` directo al carrito**.
- **API REST + PostgreSQL híbrida (Docker local y Vercel Serverless):** 7 tablas relacionales (`database/schema.sql`), hashes `scrypt`, tokens OTP `password_reset_tokens` en BD y respaldo automático en `localStorage` cuando la BD local no está levantada.

---

## Stack tecnológico

| Capa | Tecnología |
| --- | --- |
| Frontend | React 19 + TypeScript 5.8 + Vite 6 |
| Estilos | Tailwind CSS v4 + Tipografías `Fraunces` & `Plus Jakarta Sans` |
| Animaciones | Framer Motion (`LayoutGroup`, `AnimatePresence`, scroll choreography) |
| Backend API | Express 5 + Node.js 22/24 (`server/`, `api/index.js` Vercel Serverless) |
| Base de datos | PostgreSQL 16 (`pg`, `database/schema.sql`, `docker-compose.yml`) |
| Pruebas & CI | Vitest 3 + Testing Library (31 tests) + Node Test API (3 tests) + GitHub Actions |

---

## Instalación y ejecución local

### 1. Frontend (funciona inmediato con respaldo local)

```bash
npm install
npm run dev
```

### 2. Backend API + PostgreSQL local (opcional con Docker)

```bash
cp .env.example .env
# Define POSTGRES_PASSWORD y DATABASE_URL en .env
docker compose up -d postgres
npm run db:migrate
npm run db:seed
npm run dev:api
```

### Validación de calidad

```bash
npm run typecheck   # Verificación estricta de TypeScript
npm test            # Pruebas Frontend (Vitest)
npm run test:api    # Pruebas API REST PostgreSQL (Node Test)
npm run build       # Compilación de producción
```

---

## Flujo de trabajo y trazabilidad

Este repositorio sigue estrictamente [CONTRIBUTING.md](./CONTRIBUTING.md) y [CHANGELOG.md](./CHANGELOG.md):

- **Ramas permanentes:** `dev` (integración) → `qa` (aseguramiento de calidad) → `main` (producción etiquetada SemVer).
- **Tablero Kanban (GitHub Projects):** [Brasa y Olivo - Proyect-Restaurant](https://github.com/users/copito111/projects/1)
- **Integración continua:** GitHub Actions (`.github/workflows/ci.yml`) ejecutando `typecheck`, `31 pruebas Vitest`, `3 pruebas API` y `build` en cada PR.
- **Discussions Q&A:** [Decisiones técnicas y QA](https://github.com/copito111/Proyect-Restaurant/discussions)

---

## Equipo colaborador

| Integrante | GitHub | Aportes principales |
| --- | --- | --- |
| **Camilo Andrés Tamayo Durán** | [`@copito111`](https://github.com/copito111) | Arquitectura full-stack, 18 fotografías de estudio + logotipo oficial, Hero scroll-video, animación *Fly-to-Cart*, Auth con roles + OTP, Consola Admin CRUD, carga de imágenes, banners de marketing, Chatbot Concierge, API Express + PostgreSQL y CI/CD |
| **Carlos Stiven Gutiérrez Ramírez** | [`@TheCarlosS5`](https://github.com/TheCarlosS5) | Favoritos persistentes y ordenamiento (`PR #24`), historial de pedidos y seguimiento en cocina (`PR #25`), accesibilidad `Escape`/ARIA y pruebas QA (`PR #26`) |
