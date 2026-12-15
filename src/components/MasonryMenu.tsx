import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import type { DietaryTag, Dish, DishCategory } from '../types/restaurant';
import { DISH_CATEGORIES } from '../data/dishes';
import { distributeMasonryColumns, filterDishes } from '../utils/menu';
import { DishCard } from './DishCard';

interface MasonryMenuProps {
  readonly dishes: readonly Dish[];
  readonly onInspectDish: (dish: Dish) => void;
  readonly onAddToCart: (dish: Dish, sourceImageEl: HTMLImageElement | null) => void;
}

const DIETARY_FILTERS: readonly ('Todos' | DietaryTag)[] = [
  'Todos',
  'Chef',
  'Sin gluten',
  'Vegetariano',
  'Ahumado',
];

function useMasonryColumns(): number {
  const getColumns = () => {
    if (typeof window === 'undefined') return 3;
    if (window.innerWidth >= 1200) return 3;
    if (window.innerWidth >= 700) return 2;
    return 1;
  };

  const [cols, setCols] = useState<number>(getColumns);

  useEffect(() => {
    const onResize = () => setCols(getColumns());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return cols;
}

export function MasonryMenu({
  dishes,
  onInspectDish,
  onAddToCart,
}: MasonryMenuProps) {
  const [category, setCategory] = useState<'Todos' | DishCategory>('Todos');
  const [tag, setTag] = useState<'Todos' | DietaryTag>('Todos');
  const [query, setQuery] = useState('');
  const columnCount = useMasonryColumns();

  const filtered = useMemo(
    () => filterDishes(dishes, { category, tag, query }),
    [dishes, category, tag, query],
  );

  const columns = useMemo(
    () => distributeMasonryColumns(filtered, columnCount),
    [filtered, columnCount],
  );

  const hasFilters = category !== 'Todos' || tag !== 'Todos' || query.trim() !== '';

  return (
    <section id="carta" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="font-display text-3xl font-semibold tracking-tight text-[#141A16] sm:text-4xl">
            Nuestra carta de temporada
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-[#5C665E] sm:text-base">
            Pasa el cursor por encima de cada plato para ver sus ingredientes y
            pulsa <strong className="font-semibold text-[#141A16]">Agregar</strong> para
            enviarlo volando a tu pedido.
          </p>
        </div>

        {/* Search input */}
        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5C665E]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar plato o ingrediente..."
            aria-label="Buscar plato o ingrediente"
            className="w-full rounded-full border border-[#1B2620]/15 bg-white py-2.5 pl-10 pr-9 text-sm text-[#141A16] placeholder:text-[#7D877F] focus:border-[#C97A16] focus:outline-none focus:ring-2 focus:ring-[#C97A16]/20"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C665E] hover:text-[#141A16] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Category tabs with animated sliding indicator */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#1B2620]/10 pb-5">
        <div
          role="tablist"
          aria-label="Categorías del menú"
          className="flex flex-wrap items-center gap-2"
        >
          {DISH_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setCategory(cat)}
                className={`relative rounded-full px-4 py-2 text-sm font-medium transition-colors cursor-pointer ${
                  active ? 'text-[#FAF8F3]' : 'text-[#3F4A42] hover:bg-[#F2ECE0]'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="active-category-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-full bg-[#141A16]"
                  />
                )}
                <span className="relative z-10">{cat}</span>
              </button>
            );
          })}
        </div>

        {/* Dietary filter chips */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C665E]">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Filtro:
          </span>
          {DIETARY_FILTERS.map((diet) => {
            const active = tag === diet;
            return (
              <button
                key={diet}
                type="button"
                onClick={() => setTag(diet)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#C97A16] text-[#141A16] font-semibold'
                    : 'bg-[#F2ECE0] text-[#3F4A42] hover:bg-[#E7DEC9]'
                }`}
              >
                {diet}
              </button>
            );
          })}
        </div>
      </div>

      {/* Animated Masonry grid */}
      <div className="mt-8">
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#1B2620]/20 bg-[#F2ECE0]/60 px-6 py-14 text-center">
            <p className="font-display text-2xl text-[#141A16]">
              No encontramos platos con ese filtro
            </p>
            <p className="mt-2 text-sm text-[#5C665E]">
              Prueba otra categoría o limpia la búsqueda para ver toda la carta.
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setCategory('Todos');
                  setTag('Todos');
                  setQuery('');
                }}
                className="mt-5 rounded-full bg-[#141A16] px-5 py-2.5 text-sm font-semibold text-[#FAF8F3] hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
              >
                Ver todos los platos
              </button>
            )}
          </div>
        ) : (
          <LayoutGroup>
            <div
              data-testid="masonry-grid"
              className="grid items-start gap-6"
              style={{
                gridTemplateColumns: `repeat(${columnCount}, minmax(0, 1fr))`,
              }}
            >
              {columns.map((colDishes, colIdx) => (
                <div key={colIdx} className="flex flex-col gap-6">
                  <AnimatePresence mode="popLayout">
                    {colDishes.map((dish) => (
                      <DishCard
                        key={dish.id}
                        dish={dish}
                        onInspect={onInspectDish}
                        onAddToCart={onAddToCart}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </LayoutGroup>
        )}
      </div>
    </section>
  );
}
