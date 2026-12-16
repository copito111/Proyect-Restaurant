---
name: Brasa & Olivo
description: Sistema de diseño y manual de marca editorial para cocina de fuego vivo y producto huilense en Neiva.
colors:
  olive-deep: "#141A16"
  forest-ink: "#1B2620"
  linen: "#FAF8F3"
  linen-warm: "#F2ECE0"
  ember: "#C97A16"
  ember-light: "#E5A243"
  ember-dark: "#A55F0A"
  basil: "#2F6B4F"
  stone-muted: "#5C665E"
typography:
  display:
    fontFamily: "Fraunces, Georgia, serif"
    fontSize: "3.75rem"
    fontWeight: 600
    lineHeight: 1.05
    letterSpacing: "-0.025em"
  body:
    fontFamily: "Plus Jakarta Sans, system-ui, -apple-system, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
rounded:
  sm: "12px"
  md: "16px"
  lg: "24px"
  full: "9999px"
spacing:
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "56px"
components:
  button-primary:
    backgroundColor: "{colors.ember}"
    textColor: "{colors.olive-deep}"
    rounded: "{rounded.full}"
    padding: "12px 24px"
  button-secondary:
    backgroundColor: "{colors.olive-deep}"
    textColor: "{colors.linen}"
    rounded: "{rounded.full}"
    padding: "12px 24px"
---

# Design System: Brasa & Olivo

## Overview

**Creative North Star: "La Mesa junto a la Brasa"**

Brasa & Olivo combina la sobriedad editorial de la mesa de autor con el calor orgánico de la parrilla de roble en Neiva (Huila). El sistema evita la estridencia típica de aplicaciones de comida rápida y prioriza materiales cálidos, alto contraste para lectura en sala con iluminación tenue, fotografía culinaria protagonista y un emblema vectorial único que une la llama viva con la rama de olivo.

El manual completo en formato PDF horizontal se encuentra en [docs/Manual-de-Marca-Brasa-y-Olivo.pdf](./docs/Manual-de-Marca-Brasa-y-Olivo.pdf).

**Key Characteristics:**
- Paleta anclada en verde olivo carbonizado (`#141A16`), lino tibio (`#FAF8F3`) y ámbar de brasa (`#C97A16`).
- Pareja tipográfica editorial: **Fraunces** para títulos y **Plus Jakarta Sans** para interfaz, ingredientes y precios `tabular-nums`.
- Sistema de logotipo 100% vectorial en SVG (`public/brand/brasa-olivo-mark.svg`, `brasa-olivo-logo-horizontal.svg`, y variantes monocromas).

## Colors

Paleta cálida, natural y de alto contraste pensada tanto para pantallas web como para carta impresa.

### Primary & Accent
- **Verde Olivo Profundo** (`#141A16`): Superficies oscuras, encabezados de modales, footer y botones secundarios.
- **Ámbar Brasa** (`#C97A16`): Llamados a la acción principales (`Confirmar`, `Reservar`), foco `:focus-visible` y acentos de calor.
- **Ámbar Dorado** (`#E5A243`): Destacados sobre fondos oscuros (`#141A16`), etiquetas e íconos luminosos.
- **Ámbar Tostado** (`#A55F0A`): Texto de acento accesible sobre fondos claros (`#FAF8F3` y `#FFFFFF`).
- **Albahaca Huilense** (`#2F6B4F`): Confirmaciones de reserva/pedido, hoja botánica y estado positivo.

### Neutral
- **Lino Tibio** (`#FAF8F3`): Fondo principal de página y tarjetas modales.
- **Pergamino** (`#F2ECE0`): Superficies secundarias, chips dietéticos, notas de maridaje y bloques editoriales.
- **Tinta Bosque** (`#1B2620`): Texto principal sobre lino.
- **Piedra Olivo** (`#5C665E`): Texto secundario y placeholders con contraste ≥4.5:1 sobre blanco y lino.

**The Warmth Before Saturation Rule.** Ningún texto secundario sobre lino o blanco usa gris frío puro; toda escala neutra conserva subtono olivo (`#5C665E`, `#3C473F`, `#1B2620`).

## Typography

**Display / Body Fonts:** `Fraunces` (serif variable de carácter editorial) + `Plus Jakarta Sans` (sans geométrica humanista de alta legibilidad).

### Hierarchy
- **Display Hero (`h1`)** (600, `2.25rem–3.75rem`, line-height `1.05`, tracking `-0.025em`): Titulares de portada y declaraciones culinarias.
- **Section Heading (`h2`)** (600, `1.875rem–2.25rem`, line-height `1.15`): Secciones de carta y experiencia.
- **Card / Modal Title (`h3`)** (600, `1.25rem–1.875rem`, line-height `1.25`): Nombres de platos y códigos `BO-XXXX` / `RES-XXXX`.
- **Body** (400/500, `0.875rem–1rem`, line-height `1.6`): Descripciones gastronómicas y formularios.
- **Label & Price** (600/700, `0.75rem–1.125rem`, `tabular-nums`): Precios en COP, tiempos de preparación y etiquetas.

## Layout

Contenedor centrado de `1280px` (`max-w-7xl`) con rejilla responsiva de 1 columna en móvil, 2 en tablet (`640px+`) y 3 columnas en escritorio (`1024px+`) con separación uniforme de `24px` (`gap-6`).

## Elevation & Depth

Elevación contenida mediante bordes sutiles (`1px solid rgba(27, 38, 32, 0.10)`) combinados con sombras ambientales cálidas (`0 20px 40px -15px rgba(20, 26, 22, 0.12)`) en tarjetas activas y `backdrop-blur-md` en overlays.

## Shapes

- Tarjetas editoriales: `16px` (`rounded-2xl`)
- Modales y contenedores destacados: `24px` (`rounded-3xl`)
- Campos de formulario y sub-paneles: `12px` (`rounded-xl`)
- Botones CTA, pestañas y chips: cápsula completa (`9999px` / `rounded-full`)

## Components

- **BrandLogo (`public/brand/brasa-olivo-mark.svg`)**: Sello circular (`120×120` viewBox) con retícula de 8 módulos, anillo ámbar, llama orgánica tricolora y doble hoja de olivo.
- **Botón Primario**: Fondo `#C97A16`, texto `#141A16`, cápsula completa, altura mínima táctil `44px` (`min-h-11`).
- **Botón Secundario**: Fondo `#141A16`, texto `#FAF8F3`, transición a `#C97A16` en hover.
- **Tarjeta de Plato (`DishCard`)**: Fotografía `4:3`, insignias superiores, tiempo de preparación + ingredientes visibles y pie alineado con precio COP `tabular-nums`.

## Do's and Don'ts

### Do:
- **Do** usar siempre los archivos SVG oficiales (`brasa-olivo-mark.svg`, `brasa-olivo-logo-horizontal.svg`, variantes monocromas) sin rasterizar.
- **Do** respetar la zona de resguardo mínima de `1X` alrededor del isotipo (equivalente a `15` unidades en la retícula de `120×120`) y tamaños mínimos de `24 px` digital / `12 mm` impreso (isotipo) y `140 px` / `38 mm` (imagotipo horizontal).
- **Do** mantener contraste ≥4.5:1 en textos y ≥3:1 en controles UI, respetando `prefers-reduced-motion`.

### Don't:
- **Don't** estirar, deformar, rotar ni aplicar sombras paralelas, brillos neón o contornos no autorizados al logotipo.
- **Don't** cambiar los colores de la llama o de las hojas de olivo fuera de las variantes aprobadas, ni colocar el imagotipo oscuro directamente sobre fotografía sin velo `#141A16/80`.
- **Don't** usar jerga de desarrollo o interfaz (*"Masonry"*, *"CRUD"*, *"cursor"*) en textos orientados al comensal.
