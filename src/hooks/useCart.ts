import { useCallback, useEffect, useState } from 'react';
import type { CartItem, Dish } from '../types/restaurant';

const STORAGE_KEY = 'brasa-olivo.cart.v1';

function isValidCartItem(entry: unknown): entry is CartItem {
  if (!entry || typeof entry !== 'object') return false;
  const candidate = entry as Partial<CartItem>;
  return (
    Boolean(candidate.dish) &&
    typeof candidate.dish?.id === 'string' &&
    typeof candidate.dish?.name === 'string' &&
    typeof candidate.dish?.priceCop === 'number' &&
    Number.isFinite(candidate.dish.priceCop) &&
    typeof candidate.quantity === 'number' &&
    candidate.quantity > 0 &&
    typeof candidate.note === 'string'
  );
}

function readInitialCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter(isValidCartItem) : [];
  } catch {
    return [];
  }
}

export function addDishToCart(
  items: readonly CartItem[],
  dish: Dish,
  note = '',
): CartItem[] {
  const normalizedNote = note.trim();
  const idx = items.findIndex(
    (entry) => entry.dish.id === dish.id && entry.note === normalizedNote,
  );
  if (idx === -1) {
    return [...items, { dish, quantity: 1, note: normalizedNote }];
  }
  return items.map((entry, i) =>
    i === idx ? { ...entry, quantity: entry.quantity + 1 } : entry,
  );
}

export function changeCartQuantity(
  items: readonly CartItem[],
  dishId: string,
  note: string,
  delta: number,
): CartItem[] {
  return items
    .map((entry) =>
      entry.dish.id === dishId && entry.note === note
        ? { ...entry, quantity: entry.quantity + delta }
        : entry,
    )
    .filter((entry) => entry.quantity > 0);
}

export function useCart() {
  const [items, setItems] = useState<CartItem[]>(readInitialCart);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors in private browsing modes.
    }
  }, [items]);

  const addItem = useCallback((dish: Dish, note = '') => {
    setItems((prev) => addDishToCart(prev, dish, note));
  }, []);

  const updateQuantity = useCallback(
    (dishId: string, note: string, delta: number) => {
      setItems((prev) => changeCartQuantity(prev, dishId, note, delta));
    },
    [],
  );

  const removeItem = useCallback((dishId: string, note: string) => {
    setItems((prev) =>
      prev.filter((entry) => !(entry.dish.id === dishId && entry.note === note)),
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  return {
    items,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
  };
}
