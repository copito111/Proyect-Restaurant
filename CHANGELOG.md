# Changelog

Todos los cambios notables en **Proyect-Restaurant** se documentarán en este archivo.

El formato está basado en [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/) y este proyecto adhiere a [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html). Para las reglas de ramas, commits y trazabilidad, consulta [CONTRIBUTING.md](./CONTRIBUTING.md).

## [Unreleased]

### Added

- Sistema de logotipo vectorial SVG en `public/brand/` (`brasa-olivo-mark.svg`, `brasa-olivo-mark-mono-dark.svg`, `brasa-olivo-mark-mono-light.svg`, `brasa-olivo-logo-horizontal.svg`) y `public/favicon.svg` (`PR #55`).
- Manual de Marca completo en PDF apaisado (`docs/Manual-de-Marca-Brasa-y-Olivo.pdf`, 10 páginas) y documento rector `DESIGN.md` en la raíz del repositorio (`PR #55`).
- Hero interactivo ligado al scroll con 4 escenas y crossfade continuo + cuadrícula simétrica de 18 platos con fotografías originales, contadores por categoría, cupones (`BRASA10`/`CHEF15`) y sugerencias de maridaje en carrito (`#33`, PR `#34`; `#35`, PR `#36`).
- Sistema de autenticación y roles (`Visitante`, `Cliente`, `Admin`), menú lateral deslizable (`SideMenuDrawer`) y portal editorial split-panel (`AuthModal`, `AuthShowcasePanel`) con validaciones estándar y recuperación real de contraseña OTP de 6 dígitos (`#37`, PR `#38`; `#39`, PR `#40`; `#49`, PR `#50`).
- Consola Admin CRUD editorial split-panel con 5 módulos (**Pedidos**, **Reservas**, **Productos CRUD**, **Cuentas** y **Marca y Banners**), carga reutilizable de imágenes (`ImageUploadField` con compresión `<canvas>`) y logotipo oficial editable (`#41`, PR `#42`; `#43`, PR `#44`; `#47`, PR `#48`; `#54`, PR `#56`).
- Footer editorial con banner de reservas, 4 columnas y newsletter *Club de la Brasa* (`#45`, PR `#46`).
- Asistente Chatbot Concierge (`ConciergeChatbot`) sincronizado al cambio de sesión con recomendación de platos agregables directo al carrito (`#49`, PR `#50`; `#51`, PR `#53`).
- API REST modular con Express 5 + PostgreSQL (`database/schema.sql`, `server/routes/`, `api/index.js`, `docker-compose.yml`), hashes `scrypt`, tokens OTP en BD y pruebas automatizadas de frontend + backend (`#51`, PR `#53`; `#54`, PR `#56`).

### Changed

- Identidad por defecto (`DEFAULT_BRAND_SETTINGS.logoUrl`), selector de logos en `AdminMarketingTab`, seed de PostgreSQL y favicon de `index.html` actualizados para usar el sistema SVG oficial de Brasa & Olivo (`PR #55`).
- Auditoría integral de UX, accesibilidad, rendimiento y motion (`PR #52`):
  - **Accesibilidad y foco:** Focus trap y bloqueo de scroll en modales/drawers (`useEscapeKey`), `role="dialog"` en `CartDrawer`, disparador nativo de teclado en `DishCard`, skip link + `<main>`, contraste AA en textos secundarios y soporte completo de `prefers-reduced-motion` (`MotionConfig` y `FlyToCartLayer`).
  - **Flujos críticos:** Corrección de trampa de recibo en `CartDrawer`, validación inline de espacios en blanco y `<label>`/`autoComplete`, fecha en zona horaria `America/Bogota` con bloqueo de lunes/horarios pasados y persistencia en `ReservationModal`, deshacer al quitar ítems y selector de cantidad en `DishModal`.
  - **Mis pedidos (`OrdersModal`):** Línea de progreso en cocina en modo solo lectura para el cliente (`aria-current="step"`), barra GPU con `scaleX`, botón *Volver a pedir* y limpieza de historial con confirmación en dos clics.
  - **Rendimiento y copy:** Optimización progresiva de las 18 fotografías de platos (`12.22 MB → 2.37 MB`) y logo (`322 KB → 12.3 KB`), `public/favicon.svg`, `fetchPriority="high"` en hero, cabecera `Cache-Control` para `/assets/` en `vercel.json` y copy gastronómico libre de jerga técnica.

## [1.1.1] - 2026-12-15

### Changed

- Documentación en `README.md` ampliada con tabla de colaboradores (`@copito111` y `@TheCarlosS5`), enlace al tablero Kanban de GitHub Projects, Discussions Q&A y estado de GitHub Actions CI.

## [1.1.0] - 2026-12-15

### Added

- Workflow de integración continua en GitHub Actions (`.github/workflows/ci.yml`) ejecutando `typecheck`, `Vitest` y `build` en cada PR (`#18`, PR `#21`).
- Ampliación de la carta Masonry a **12 platos originales** con 4 nuevas fotografías culinarias de estudio en `public/dishes/` (`#19`, PR `#22`).
- Toasts animados al agregar (`CartToast`), barra flotante móvil (`MobileCartBar`), `vercel.json` y metadatos Open Graph (`#20`, PR `#23`).
- Botón de favoritos persistente en `localStorage`, filtro *Favoritos* y selector de ordenamiento (*Recomendados*, *Menor precio*, *Mayor precio*, *Más rápido*) en la carta Masonry (`#12`, PR `#24`).
- Cierre por tecla `Escape` y restauración de foco (`useEscapeKey`) en modales, estilos globales `:focus-visible`, atributos ARIA y pruebas de accesibilidad en `src/test/accessibility.test.tsx` (`#13`, PR `#26`).
- Historial de pedidos recientes (`SubmittedOrder[]`) persistido en `localStorage` (`useOrderHistory`) y vista interactiva *Mis pedidos* (`OrdersModal`) con seguimiento en cocina (*Recibido* → *En brasas* → *Listo*) y cierre con tecla `Escape` (`#14`, PR `#25`).

## [1.0.0] - 2026-12-15

### Added

- Arquitectura base con **React 19, Vite 6, TypeScript 5.8, Tailwind CSS v4, Framer Motion y Vitest** (`#3`, PR `#8`).
- **Catálogo gastronómico Brasa & Olivo** con 8 platos originales y fotografías culinarias de estudio en `public/dishes/`, filtros en vivo por categoría/etiqueta/búsqueda, **cuadrícula Masonry balanceada con reflow animado**, vista previa rica en hover y modal de detalle con notas para cocina (`#4`, PR `#9`).
- **Animación parabólica *Fly-to-Cart* con imagen real** (`FlyToCartLayer`), rebote *spring* en el carrito, estado inmutable persistente en `localStorage` (`useCart`) y panel interactivo de pedido (`CartDrawer`) con modalidad *En mesa* / *Domicilio*, propina y confirmación de orden `BO-XXXX` (`#5`, PR `#10`).
- **Módulo de reservas de mesa** (`ReservationModal`) con fecha, horario, comensales, ambiente y código `RES-XXXX`, sección editorial `ExperienceSection`, suite de 8 pruebas automatizadas en Vitest y `README.md` profesional (`#6`, PR `#11`).
- Milestone colaborativo `v1.1.0` con tareas asignadas a `@TheCarlosS5` para trabajo en equipo sobre `dev → qa → main`.

## [0.1.0] - 2026-12-11

### Added

- Estructura base de ramas de desarrollo y aseguramiento de calidad (`dev` y `qa` creadas a partir de `main`).
- Guía de contribución, flujo de promoción (`dev` → `qa` → `main`), estándar de Conventional Commits y reglas de trazabilidad en [CONTRIBUTING.md](./CONTRIBUTING.md).
- Inicialización del registro de cambios y plantilla de trazabilidad en [CHANGELOG.md](./CHANGELOG.md).

[Unreleased]: https://github.com/copito111/Proyect-Restaurant/compare/v1.1.1...dev
[1.1.1]: https://github.com/copito111/Proyect-Restaurant/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/copito111/Proyect-Restaurant/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/copito111/Proyect-Restaurant/compare/v0.1.0...v1.0.0
[0.1.0]: https://github.com/copito111/Proyect-Restaurant/releases/tag/v0.1.0
