import { useCallback, useEffect, useState } from 'react';

const FAVORITES_STORAGE_KEY = 'brasa-olivo.favorites.v1';

function readInitialFavorites(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === 'string')
      : [];
  } catch {
    return [];
  }
}

export function toggleFavoriteId(
  favoriteIds: readonly string[],
  dishId: string,
): string[] {
  return favoriteIds.includes(dishId)
    ? favoriteIds.filter((id) => id !== dishId)
    : [...favoriteIds, dishId];
}

export function useFavorites() {
  const [favoriteIds, setFavoriteIds] = useState<string[]>(readInitialFavorites);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        FAVORITES_STORAGE_KEY,
        JSON.stringify(favoriteIds),
      );
    } catch {
      // Ignore storage quota errors in private browsing modes.
    }
  }, [favoriteIds]);

  const toggleFavorite = useCallback((dishId: string) => {
    setFavoriteIds((prev) => toggleFavoriteId(prev, dishId));
  }, []);

  const isFavorite = useCallback(
    (dishId: string) => favoriteIds.includes(dishId),
    [favoriteIds],
  );

  return {
    favoriteIds,
    isFavorite,
    toggleFavorite,
  };
}
