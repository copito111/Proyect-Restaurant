import type {
  CartItem,
  Dish,
  DishAspect,
  DishCategory,
  DietaryTag,
  MenuSortOption,
  OrderMode,
} from '../types/restaurant';

export function formatCop(amount: number): string {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(amount);
}

export interface MenuFilterCriteria {
  readonly category: 'Todos' | DishCategory;
  readonly tag: 'Todos' | DietaryTag;
  readonly query: string;
}

export function filterDishes(
  dishes: readonly Dish[],
  criteria: MenuFilterCriteria,
): Dish[] {
  const normalizedQuery = criteria.query.trim().toLowerCase();

  return dishes.filter((dish) => {
    if (criteria.category !== 'Todos' && dish.category !== criteria.category) {
      return false;
    }
    if (criteria.tag !== 'Todos' && !dish.tags.includes(criteria.tag)) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const searchable = [
      dish.name,
      dish.subtitle,
      dish.description,
      dish.category,
      ...dish.ingredients,
      ...dish.tags,
    ]
      .join(' ')
      .toLowerCase();
    return searchable.includes(normalizedQuery);
  });
}

export function sortDishes(
  dishes: readonly Dish[],
  sortBy: MenuSortOption,
): Dish[] {
  const copy = [...dishes];
  switch (sortBy) {
    case 'price-asc':
      return copy.sort((a, b) => a.priceCop - b.priceCop);
    case 'price-desc':
      return copy.sort((a, b) => b.priceCop - a.priceCop);
    case 'prep-asc':
      return copy.sort((a, b) => a.prepMinutes - b.prepMinutes);
    case 'recommended':
    default:
      return copy;
  }
}

const ASPECT_WEIGHT: Record<DishAspect, number> = {
  tall: 1.42,
  square: 1.05,
  wide: 0.85,
};

/**
 * Distributes dishes into balanced masonry columns using estimated card heights
 * so left-to-right reading order stays natural and Framer Motion layout springs
 * animate cleanly without CSS multi-column tearing.
 */
export function distributeMasonryColumns(
  dishes: readonly Dish[],
  columnCount: number,
): Dish[][] {
  const safeCols = Math.max(1, Math.floor(columnCount));
  const columns: Dish[][] = Array.from({ length: safeCols }, () => []);
  const heights = new Array<number>(safeCols).fill(0);

  for (const dish of dishes) {
    let shortestIdx = 0;
    for (let i = 1; i < safeCols; i++) {
      if (heights[i] < heights[shortestIdx]) {
        shortestIdx = i;
      }
    }
    columns[shortestIdx].push(dish);
    heights[shortestIdx] += ASPECT_WEIGHT[dish.aspect] + 0.55;
  }

  return columns;
}

export interface CartSummary {
  readonly totalItems: number;
  readonly subtotal: number;
  readonly tip: number;
  readonly deliveryFee: number;
  readonly total: number;
}

export const DELIVERY_FEE_COP = 8000;

export function calculateCartSummary(
  items: readonly CartItem[],
  mode: OrderMode,
  tipPercent: number,
): CartSummary {
  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = items.reduce(
    (acc, item) => acc + item.dish.priceCop * item.quantity,
    0,
  );
  const safeTipPercent = Math.max(0, Math.min(30, tipPercent));
  const tip = Math.round((subtotal * safeTipPercent) / 100);
  const deliveryFee = mode === 'domicilio' && subtotal > 0 ? DELIVERY_FEE_COP : 0;

  return {
    totalItems,
    subtotal,
    tip,
    deliveryFee,
    total: subtotal + tip + deliveryFee,
  };
}
