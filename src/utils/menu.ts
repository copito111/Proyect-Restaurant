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
  readonly discount: number;
  readonly discountLabel: string | null;
  readonly tip: number;
  readonly deliveryFee: number;
  readonly total: number;
}

export interface PromoEvaluation {
  readonly valid: boolean;
  readonly code: string;
  readonly percent: number;
  readonly label: string | null;
  readonly message: string;
}

export const DELIVERY_FEE_COP = 8000;

export function evaluatePromoCode(
  rawCode: string,
  subtotal: number,
): PromoEvaluation {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { valid: false, code: '', percent: 0, label: null, message: '' };
  }
  if (code === 'BRASA10') {
    return {
      valid: true,
      code,
      percent: 10,
      label: 'Cupón BRASA10 (-10%)',
      message: '10% de descuento aplicado sobre tu pedido.',
    };
  }
  if (code === 'CHEF15') {
    if (subtotal < 100000) {
      return {
        valid: false,
        code,
        percent: 0,
        label: null,
        message: 'CHEF15 aplica en pedidos desde $100.000.',
      };
    }
    return {
      valid: true,
      code,
      percent: 15,
      label: 'Cupón CHEF15 (-15%)',
      message: '15% de descuento aplicado por compra superior a $100.000.',
    };
  }
  return {
    valid: false,
    code,
    percent: 0,
    label: null,
    message: 'Código no válido. Prueba BRASA10 o CHEF15.',
  };
}

export function calculateCartSummary(
  items: readonly CartItem[],
  mode: OrderMode,
  tipPercent: number,
  promoCode = '',
): CartSummary {
  const totalItems = items.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = items.reduce(
    (acc, item) => acc + item.dish.priceCop * item.quantity,
    0,
  );
  const promo = evaluatePromoCode(promoCode, subtotal);
  const discount = promo.valid ? Math.round((subtotal * promo.percent) / 100) : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const safeTipPercent = Math.max(0, Math.min(30, tipPercent));
  const tip = Math.round((discountedSubtotal * safeTipPercent) / 100);
  const deliveryFee = mode === 'domicilio' && subtotal > 0 ? DELIVERY_FEE_COP : 0;

  return {
    totalItems,
    subtotal,
    discount,
    discountLabel: promo.label,
    tip,
    deliveryFee,
    total: discountedSubtotal + tip + deliveryFee,
  };
}

export function getCategoryCounts(
  dishes: readonly Dish[],
): Record<'Todos' | DishCategory, number> {
  const counts: Record<'Todos' | DishCategory, number> = {
    Todos: dishes.length,
    Brasas: 0,
    Entradas: 0,
    Fuertes: 0,
    Postres: 0,
    Coctelería: 0,
  };
  for (const dish of dishes) {
    counts[dish.category] += 1;
  }
  return counts;
}

export function getPairingSuggestions(
  dishes: readonly Dish[],
  cartItems: readonly CartItem[],
): Dish[] {
  if (cartItems.length === 0) return [];
  const inCartIds = new Set(cartItems.map((entry) => entry.dish.id));
  const hasDrink = cartItems.some((e) => e.dish.category === 'Coctelería');
  const hasDessert = cartItems.some((e) => e.dish.category === 'Postres');

  const suggestions: Dish[] = [];
  if (!hasDrink) {
    const drink = dishes.find(
      (d) => d.category === 'Coctelería' && !inCartIds.has(d.id),
    );
    if (drink) suggestions.push(drink);
  }
  if (!hasDessert) {
    const dessert = dishes.find(
      (d) => d.category === 'Postres' && !inCartIds.has(d.id),
    );
    if (dessert) suggestions.push(dessert);
  }
  return suggestions.slice(0, 2);
}
