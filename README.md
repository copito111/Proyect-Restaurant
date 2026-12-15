# Brasa & Olivo — Proyect-Restaurant (`v1.1.0`)

[![CI — Calidad y Build](https://github.com/copito111/Proyect-Restaurant/actions/workflows/ci.yml/badge.svg)](https://github.com/copito111/Proyect-Restaurant/actions/workflows/ci.yml)

Aplicación web gastronómica interactiva diseñada y construida con enfoque en **experiencia visual editorial, animaciones fluidas, arquitectura limpia y trazabilidad profesional en Git/GitHub**.

---

## Características principales

- **Cuadrícula Masonry animada y responsiva:** Distribución balanceada por relación de aspecto (`tall`, `square`, `wide`) con transiciones *spring* al filtrar por categoría (*Brasas*, *Entradas*, *Fuertes*, *Postres*, *Coctelería*), etiquetas dietéticas, **favoritos persistentes**, **ordenamiento dinámico** (*Recomendados*, *Menor/Mayor precio*, *Más rápido*) o búsqueda instantánea.
- **Fotografía gastronómica original por plato:** **12 platos** con imágenes de estudio locales en `public/dishes/` y vista previa interactiva al pasar el cursor (zoom suave, ingredientes, tiempo de preparación y modal de detalle con maridaje y notas para cocina).
- **Animación parabólica *Fly-to-Cart* con imagen real:** Al agregar cualquier alimento, su fotografía despega desde la tarjeta en trayectoria curva hasta el botón del carrito con rebote táctil, toast animado y barra flotante móvil.
- **Carrito persistente, Checkout e Historial en cocina:** Estado inmutable en `localStorage`, modalidad *En mesa* / *Domicilio*, propina voluntaria, confirmación de orden (`BO-XXXX`) y vista interactiva **Mis pedidos** con progreso (*Recibido → En brasas → Listo*).
- **Módulo de reservas y accesibilidad QA:** Selección de fecha, horario, comensales y ambiente (`RES-XXXX`), cierre con tecla `Escape`, restauración de foco (`useEscapeKey`), roles ARIA y **16 pruebas automatizadas** con Vitest + GitHub Actions CI.

---

## Stack tecnológico

| Capa | Tecnología |
| --- | --- |
| Frontend | React 19 + TypeScript 5.8 + Vite 6 |
| Estilos | Tailwind CSS v4 + Tipografías `Fraunces` & `Plus Jakarta Sans` |
| Animaciones | Framer Motion (`LayoutGroup`, `AnimatePresence`, trayectorias parabólicas) |
| Iconografía | Lucide React |
| Pruebas | Vitest 3 + Testing Library + jsdom |

---

## Estructura del proyecto

```text
Proyect-Restaurant/
├── public/dishes/             # 8 fotografías culinarias originales
├── src/
│   ├── components/
│   │   ├── Navbar.tsx         # Encabezado editorial y carrito con rebote spring
│   │   ├── Hero.tsx           # Portada asimétrica del restaurante
│   │   ├── MasonryMenu.tsx    # Filtros, búsqueda y columnas Masonry animadas
│   │   ├── DishCard.tsx       # Tarjeta con hover interactivo y vista previa
│   │   ├── DishModal.tsx      # Detalle completo del plato + nota de cocina
│   │   ├── FlyToCartLayer.tsx # Animación parabólica de imagen hacia el carrito
│   │   ├── CartDrawer.tsx     # Panel de pedido, propina y confirmación
│   │   ├── ExperienceSection.tsx
│   │   └── ReservationModal.tsx
│   ├── data/dishes.ts         # Catálogo gastronómico estructurado
│   ├── hooks/useCart.ts       # Estado inmutable del carrito + localStorage
│   ├── types/restaurant.ts    # Tipos estrictos de dominio
│   ├── utils/menu.ts          # Filtros, balanceo Masonry y cálculos COP
│   └── test/                  # Pruebas unitarias y de integración (Vitest)
├── CHANGELOG.md               # Historial SemVer (Keep a Changelog 1.1.0)
└── CONTRIBUTING.md            # Flujo Git (dev → qa → main) y Conventional Commits
```

---

## Instalación y ejecución local

```bash
npm install
npm run dev
```

### Validación de calidad

```bash
npm run typecheck   # Verificación estricta de TypeScript
npm test            # Pruebas unitarias e integración (Vitest)
npm run build       # Compilación de producción
```

---

## Flujo de trabajo y trazabilidad

Este repositorio sigue estrictamente [CONTRIBUTING.md](./CONTRIBUTING.md) y [CHANGELOG.md](./CHANGELOG.md):

- **Ramas permanentes:** `dev` (integración) → `qa` (aseguramiento de calidad) → `main` (producción etiquetada SemVer).
- **Ramas de trabajo:** `feat/*`, `fix/*`, `docs/*`, `test/*`, `chore/*` integradas mediante Pull Requests vinculados a Issues (`Closes #N`).
- **Commits:** Conventional Commits 1.0.0.
