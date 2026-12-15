import { describe, expect, it } from 'vitest';
import { DISHES } from '../data/dishes';
import {
  calculateCartSummary,
  DELIVERY_FEE_COP,
  distributeMasonryColumns,
  filterDishes,
  formatCop,
  sortDishes,
} from '../utils/menu';
import { addDishToCart, changeCartQuantity } from '../hooks/useCart';
import { toggleFavoriteId } from '../hooks/useFavorites';

describe('menu utilities', () => {
  it('filters dishes by category, dietary tag, and free-text query', () => {
    const brasas = filterDishes(DISHES, {
      category: 'Brasas',
      tag: 'Todos',
      query: '',
    });
    expect(brasas).toHaveLength(3);
    expect(brasas.every((d) => d.category === 'Brasas')).toBe(true);

    const veg = filterDishes(DISHES, {
      category: 'Todos',
      tag: 'Vegetariano',
      query: '',
    });
    expect(veg.length).toBeGreaterThanOrEqual(3);
    expect(veg.every((d) => d.tags.includes('Vegetariano'))).toBe(true);

    const byIngredient = filterDishes(DISHES, {
      category: 'Todos',
      tag: 'Todos',
      query: 'trufa',
    });
    expect(byIngredient.map((d) => d.id)).toEqual(['risotto-hongos']);
  });

  it('distributes dishes across balanced masonry columns without losing items', () => {
    const cols = distributeMasonryColumns(DISHES, 3);
    expect(cols).toHaveLength(3);
    const totalPlaced = cols.reduce((sum, col) => sum + col.length, 0);
    expect(totalPlaced).toBe(DISHES.length);
  });

  it('calculates cart summary accurately for mesa vs domicilio', () => {
    const first = DISHES[0];
    const items = [{ dish: first, quantity: 2, note: '' }];

    const mesa = calculateCartSummary(items, 'mesa', 10);
    expect(mesa.totalItems).toBe(2);
    expect(mesa.subtotal).toBe(first.priceCop * 2);
    expect(mesa.deliveryFee).toBe(0);
    expect(mesa.tip).toBe(Math.round(first.priceCop * 2 * 0.1));
    expect(mesa.total).toBe(mesa.subtotal + mesa.tip);

    const domicilio = calculateCartSummary(items, 'domicilio', 0);
    expect(domicilio.deliveryFee).toBe(DELIVERY_FEE_COP);
    expect(domicilio.total).toBe(domicilio.subtotal + DELIVERY_FEE_COP);
  });

  it('formats Colombian pesos cleanly without decimals', () => {
    expect(formatCop(74000)).toContain('74.000');
  });

  it('sorts dishes by price and preparation time without mutating input', () => {
    const originalFirstId = DISHES[0].id;
    const asc = sortDishes(DISHES, 'price-asc');
    const desc = sortDishes(DISHES, 'price-desc');
    const fastest = sortDishes(DISHES, 'prep-asc');

    expect(asc[0].priceCop).toBeLessThanOrEqual(asc[asc.length - 1].priceCop);
    expect(desc[0].priceCop).toBeGreaterThanOrEqual(desc[desc.length - 1].priceCop);
    expect(fastest[0].prepMinutes).toBeLessThanOrEqual(
      fastest[fastest.length - 1].prepMinutes,
    );
    expect(DISHES[0].id).toBe(originalFirstId);
  });
});

describe('favorites state reducer', () => {
  it('toggles dish ids immutably', () => {
    const added = toggleFavoriteId([], 'picanha-brasa');
    expect(added).toEqual(['picanha-brasa']);
    const removed = toggleFavoriteId(added, 'picanha-brasa');
    expect(removed).toEqual([]);
  });
});

describe('cart state reducers', () => {
  it('adds dishes immutably and separates entries with distinct kitchen notes', () => {
    const picanha = DISHES[0];
    const s1 = addDishToCart([], picanha, '');
    const s2 = addDishToCart(s1, picanha, '');
    const s3 = addDishToCart(s2, picanha, 'término azul');

    expect(s1[0].quantity).toBe(1);
    expect(s2[0].quantity).toBe(2);
    expect(s3).toHaveLength(2);
    expect(s3[1].note).toBe('término azul');
  });

  it('removes item when quantity reaches zero', () => {
    const dish = DISHES[1];
    const s1 = addDishToCart([], dish, '');
    const s2 = changeCartQuantity(s1, dish.id, '', -1);
    expect(s2).toHaveLength(0);
  });
});
