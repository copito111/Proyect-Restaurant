import { useCallback, useEffect, useMemo, useState } from 'react';

export interface DishReview {
  readonly id: string;
  readonly dishId: string;
  readonly authorName: string;
  readonly rating: number; // 1..5
  readonly comment: string;
  readonly createdAt: string;
  readonly verified?: boolean;
}

export interface DishRatingSummary {
  readonly average: number;
  readonly count: number;
}

const REVIEWS_STORAGE_KEY = 'brasa-olivo.reviews.v1';

const SEED_REVIEWS: readonly DishReview[] = [
  {
    id: 'rev-picanha-1',
    dishId: 'picanha-brasa',
    authorName: 'María Fernanda R.',
    rating: 5,
    comment: 'Término perfecto y el chimichurri fresco resalta increíble el ahumado de roble.',
    createdAt: '12 dic 2026',
    verified: true,
  },
  {
    id: 'rev-picanha-2',
    dishId: 'picanha-brasa',
    authorName: 'Sebastián Ortiz',
    rating: 5,
    comment: 'El mejor corte madurado en Neiva. Llega jugoso y con costra dorada impecable.',
    createdAt: '14 dic 2026',
    verified: true,
  },
  {
    id: 'rev-pulpo-1',
    dishId: 'pulpo-parrilla',
    authorName: 'Andrea Quintero',
    rating: 5,
    comment: 'Suave por dentro, crocante afuera y el puré de papa criolla es espectacular.',
    createdAt: '13 dic 2026',
    verified: true,
  },
  {
    id: 'rev-volcan-1',
    dishId: 'volcan-cacao',
    authorName: 'Daniela Vargas',
    rating: 5,
    comment: 'El centro fundido de cacao del Huila 70% con helado de vainilla es obligatorio.',
    createdAt: '14 dic 2026',
    verified: true,
  },
  {
    id: 'rev-costillas-1',
    dishId: 'costillas-cafe',
    authorName: 'Julián Pastrana',
    rating: 5,
    comment: 'El glaseado de café huilense y panela se deshace solo del hueso.',
    createdAt: '11 dic 2026',
    verified: true,
  },
  {
    id: 'rev-negroni-1',
    dishId: 'negroni-ahumado',
    authorName: 'Camila Trujillo',
    rating: 5,
    comment: 'Presentación teatral en mesa con madera de cafeto, balanceado y aromático.',
    createdAt: '14 dic 2026',
    verified: true,
  },
  {
    id: 'rev-risotto-1',
    dishId: 'risotto-hongos',
    authorName: 'Luis Eduardo M.',
    rating: 4,
    comment: 'Muy cremoso y el aroma de trufa negra es sutil y elegante.',
    createdAt: '10 dic 2026',
    verified: true,
  },
  {
    id: 'rev-tacos-1',
    dishId: 'tacos-costilla',
    authorName: 'Valentina Silva',
    rating: 5,
    comment: 'Ideales para compartir como entrada, el encurtido equilibra perfecto la brasa.',
    createdAt: '12 dic 2026',
    verified: true,
  },
];

function readInitialReviews(): DishReview[] {
  if (typeof window === 'undefined') return [...SEED_REVIEWS];
  try {
    const raw = window.localStorage.getItem(REVIEWS_STORAGE_KEY);
    if (!raw) return [...SEED_REVIEWS];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed) || parsed.length === 0) return [...SEED_REVIEWS];
    return parsed as DishReview[];
  } catch {
    return [...SEED_REVIEWS];
  }
}

export function addDishReviewEntry(
  reviews: readonly DishReview[],
  input: {
    readonly dishId: string;
    readonly authorName: string;
    readonly rating: number;
    readonly comment: string;
    readonly verified?: boolean;
  },
): DishReview[] {
  const safeRating = Math.max(1, Math.min(5, Math.round(input.rating)));
  const entry: DishReview = {
    id: `rev-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    dishId: input.dishId,
    authorName: input.authorName.trim() || 'Comensal verificado',
    rating: safeRating,
    comment: input.comment.trim(),
    createdAt: new Date().toLocaleDateString('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
    verified: Boolean(input.verified),
  };
  return [entry, ...reviews].slice(0, 120);
}

export function computeRatingSummaries(
  reviews: readonly DishReview[],
): Record<string, DishRatingSummary> {
  const buckets = new Map<string, { sum: number; count: number }>();
  for (const rev of reviews) {
    const prev = buckets.get(rev.dishId) ?? { sum: 0, count: 0 };
    buckets.set(rev.dishId, { sum: prev.sum + rev.rating, count: prev.count + 1 });
  }
  const result: Record<string, DishRatingSummary> = {};
  for (const [dishId, { sum, count }] of buckets.entries()) {
    result[dishId] = {
      average: Math.round((sum / count) * 10) / 10,
      count,
    };
  }
  return result;
}

export function useReviews() {
  const [reviews, setReviews] = useState<DishReview[]>(readInitialReviews);

  useEffect(() => {
    try {
      window.localStorage.setItem(REVIEWS_STORAGE_KEY, JSON.stringify(reviews));
    } catch {
      // Ignore storage quota errors in restricted browsing modes.
    }
  }, [reviews]);

  const ratingsByDish = useMemo(
    () => computeRatingSummaries(reviews),
    [reviews],
  );

  const addReview = useCallback(
    (input: {
      dishId: string;
      authorName: string;
      rating: number;
      comment: string;
      verified?: boolean;
    }) => {
      setReviews((prev) => addDishReviewEntry(prev, input));
    },
    [],
  );

  return {
    reviews,
    ratingsByDish,
    addReview,
  };
}
