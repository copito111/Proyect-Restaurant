import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'framer-motion';
import { ArrowUpDown, Heart, Search, SlidersHorizontal, X } from 'lucide-react';
import type {
  DietaryTag,
  Dish,
  DishCategory,
  MenuSortOption,
} from '../types/restaurant';
import { DISH_CATEGORIES } from '../data/dishes';
import { filterDishes, getCategoryCounts, sortDishes } from '../utils/menu';
import { useFavorites } from '../hooks/useFavorites';
import { DishCard } from './DishCard';

interface MasonryMenuProps {
  readonly dishes: readonly Dish[];
  readonly cartQuantities?: Readonly<Record<string, number>>;
  readonly requestedCategory?: { readonly category: DishCategory; readonly tick: number } | null;
  readonly midBanner?: ReactNode;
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

const SORT_OPTIONS: readonly { value: MenuSortOption; label: string }[] = [
  { value: 'recommended', label: 'Recomendados' },
  { value: 'price-asc', label: 'Menor precio' },
  { value: 'price-desc', label: 'Mayor precio' },
  { value: 'prep-asc', label: 'Más rápido' },
];

export function MasonryMenu({
  dishes,
  cartQuantities = {},
  requestedCategory = null,
  midBanner,
  onInspectDish,
  onAddToCart,
}: MasonryMenuProps) {
  const [category, setCategory] = useState<'Todos' | DishCategory>('Todos');
  const [tag, setTag] = useState<'Todos' | DietaryTag>('Todos');
  const [query, setQuery] = useState('');
  const [sortBy, setSortBy] = useState<MenuSortOption>('recommended');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const { favoriteIds, isFavorite, toggleFavorite } = useFavorites();

  useEffect(() => {
    if (requestedCategory) {
      setCategory(requestedCategory.category);
      setTag('Todos');
      setOnlyFavorites(false);
    }
  }, [requestedCategory]);

  const categoryCounts = useMemo(() => getCategoryCounts(dishes), [dishes]);

  const filtered = useMemo(() => {
    const base = filterDishes(dishes, { category, tag, query });
    const withFavs = onlyFavorites
      ? base.filter((dish) => favoriteIds.includes(dish.id))
      : base;
    return sortDishes(withFavs, sortBy);
  }, [dishes, category, tag, query, onlyFavorites, favoriteIds, sortBy]);

  const hasFilters =
    category !== 'Todos' ||
    tag !== 'Todos' ||
    query.trim() !== '' ||
    onlyFavorites;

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

        {/* Search and sort controls */}
        <div className="flex w-full flex-col gap-2.5 sm:flex-row md:w-auto">
          <div className="relative w-full sm:w-64 md:w-72">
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

          <div className="relative flex items-center">
            <ArrowUpDown className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#5C665E]" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as MenuSortOption)}
              aria-label="Ordenar platos"
              data-testid="menu-sort-select"
              className="w-full appearance-none rounded-full border border-[#1B2620]/15 bg-white py-2.5 pl-9 pr-8 text-sm font-medium text-[#141A16] focus:border-[#C97A16] focus:outline-none focus:ring-2 focus:ring-[#C97A16]/20 cursor-pointer sm:w-48"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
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
                aria-label={cat}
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
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {cat}
                  <span
                    aria-hidden="true"
                    className={`text-xs ${
                      active ? 'text-[#E8B15E]' : 'text-[#7D877F]'
                    }`}
                  >
                    {categoryCounts[cat]}
                  </span>
                </span>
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
          <button
            type="button"
            onClick={() => setOnlyFavorites((prev) => !prev)}
            aria-pressed={onlyFavorites}
            data-testid="filter-favorites-button"
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
              onlyFavorites
                ? 'bg-[#141A16] text-[#FAF8F3] font-semibold'
                : 'bg-[#F2ECE0] text-[#3F4A42] hover:bg-[#E7DEC9]'
            }`}
          >
            <Heart
              className={`h-3 w-3 ${
                onlyFavorites ? 'fill-[#C97A16] text-[#C97A16]' : ''
              }`}
            />
            Favoritos ({favoriteIds.length})
          </button>
        </div>
      </div>

      {/* Ordered animated editorial grid */}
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
                  setOnlyFavorites(false);
                }}
                className="mt-5 rounded-full bg-[#141A16] px-5 py-2.5 text-sm font-semibold text-[#FAF8F3] hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
              >
                Ver todos los platos
              </button>
            )}
          </div>
        ) : (
          <LayoutGroup>
            <div data-testid="masonry-grid">
              <motion.div
                layout
                className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3"
              >
                <AnimatePresence mode="popLayout">
                  {(midBanner && filtered.length > 6
                    ? filtered.slice(0, 6)
                    : filtered
                  ).map((dish) => (
                    <DishCard
                      key={dish.id}
                      dish={dish}
                      quantityInCart={cartQuantities[dish.id] ?? 0}
                      isFavorite={isFavorite(dish.id)}
                      onToggleFavorite={toggleFavorite}
                      onInspect={onInspectDish}
                      onAddToCart={onAddToCart}
                    />
                  ))}
                </AnimatePresence>
              </motion.div>

              {midBanner}

              {midBanner && filtered.length > 6 && (
                <motion.div
                  layout
                  className="grid grid-cols-1 items-stretch gap-6 sm:grid-cols-2 lg:grid-cols-3"
                >
                  <AnimatePresence mode="popLayout">
                    {filtered.slice(6).map((dish) => (
                      <DishCard
                        key={dish.id}
                        dish={dish}
                        quantityInCart={cartQuantities[dish.id] ?? 0}
                        isFavorite={isFavorite(dish.id)}
                        onToggleFavorite={toggleFavorite}
                        onInspect={onInspectDish}
                        onAddToCart={onAddToCart}
                      />
                    ))}
                  </AnimatePresence>
                </motion.div>
              )}
            </div>
          </LayoutGroup>
        )}
      </div>
    </section>
  );
}
