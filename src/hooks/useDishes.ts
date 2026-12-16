import { useCallback, useEffect, useState } from 'react';
import { DISHES } from '../data/dishes';
import type { Dish, DishInput } from '../types/restaurant';
import {
  apiCreateDish,
  apiDeleteDish,
  apiFetchDishes,
  apiUpdateDish,
  checkPostgresApiReady,
  isPostgresApiActive,
} from '../services/apiClient';

const DISHES_STORAGE_KEY = 'brasa-olivo.dishes.v1';

function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 32);
}

function readInitialDishes(): Dish[] {
  if (typeof window === 'undefined') return [...DISHES];
  try {
    const raw = window.localStorage.getItem(DISHES_STORAGE_KEY);
    if (!raw) return [...DISHES];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return [...DISHES];
    return parsed as Dish[];
  } catch {
    return [...DISHES];
  }
}

export function createDishEntry(
  dishes: readonly Dish[],
  input: DishInput,
): { readonly dishes: Dish[]; readonly created: Dish } {
  const baseSlug = slugify(input.name) || 'plato';
  const id = `${baseSlug}-${Date.now().toString(36)}`;
  const created: Dish = {
    id,
    name: input.name.trim(),
    subtitle: input.subtitle.trim(),
    description: input.description.trim(),
    category: input.category,
    priceCop: Math.max(1000, Math.round(input.priceCop)),
    prepMinutes: Math.max(1, Math.round(input.prepMinutes)),
    calories: Math.max(10, Math.round(input.calories)),
    image: input.image.trim() || '/dishes/picanha-brasa.jpg',
    aspect: 'square',
    tags: [...input.tags],
    ingredients: input.ingredients.map((item) => item.trim()).filter(Boolean),
    pairing: input.pairing.trim() || 'Recomendación del sommelier de la casa',
    featured: Boolean(input.featured),
  };

  return {
    dishes: [created, ...dishes],
    created,
  };
}

export function updateDishEntry(
  dishes: readonly Dish[],
  dishId: string,
  input: DishInput,
): Dish[] {
  return dishes.map((dish) =>
    dish.id === dishId
      ? {
          ...dish,
          name: input.name.trim(),
          subtitle: input.subtitle.trim(),
          description: input.description.trim(),
          category: input.category,
          priceCop: Math.max(1000, Math.round(input.priceCop)),
          prepMinutes: Math.max(1, Math.round(input.prepMinutes)),
          calories: Math.max(10, Math.round(input.calories)),
          image: input.image.trim() || dish.image,
          tags: [...input.tags],
          ingredients: input.ingredients.map((item) => item.trim()).filter(Boolean),
          pairing: input.pairing.trim() || dish.pairing,
          featured: Boolean(input.featured),
        }
      : dish,
  );
}

export function deleteDishEntry(
  dishes: readonly Dish[],
  dishId: string,
): Dish[] {
  return dishes.filter((dish) => dish.id !== dishId);
}

export function useDishes() {
  const [dishes, setDishes] = useState<Dish[]>(readInitialDishes);

  useEffect(() => {
    try {
      window.localStorage.setItem(DISHES_STORAGE_KEY, JSON.stringify(dishes));
    } catch {
      // Ignore storage quota errors in restricted browsing modes.
    }
  }, [dishes]);

  useEffect(() => {
    let active = true;
    void checkPostgresApiReady().then(async (ready) => {
      if (!ready || !active) return;
      const res = await apiFetchDishes();
      if (active && res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setDishes(res.data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const createDish = useCallback((input: DishInput): Dish => {
    let createdDish: Dish | null = null;
    setDishes((prev) => {
      const result = createDishEntry(prev, input);
      createdDish = result.created;
      return result.dishes;
    });
    if (createdDish && isPostgresApiActive()) {
      void apiCreateDish(createdDish);
    }
    return createdDish!;
  }, []);

  const updateDish = useCallback((dishId: string, input: DishInput) => {
    setDishes((prev) => updateDishEntry(prev, dishId, input));
    if (isPostgresApiActive()) {
      void apiUpdateDish(dishId, input);
    }
  }, []);

  const deleteDish = useCallback((dishId: string) => {
    setDishes((prev) => deleteDishEntry(prev, dishId));
    if (isPostgresApiActive()) {
      void apiDeleteDish(dishId);
    }
  }, []);

  const resetCatalog = useCallback(() => {
    setDishes([...DISHES]);
  }, []);

  return {
    dishes,
    createDish,
    updateDish,
    deleteDish,
    resetCatalog,
  };
}
