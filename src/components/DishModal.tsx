import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock, Flame, MessageSquarePlus, Minus, Plus, Star, Wine, X } from 'lucide-react';
import type { Dish } from '../types/restaurant';
import type { DishRatingSummary, DishReview } from '../hooks/useReviews';
import { formatCop } from '../utils/menu';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface DishModalProps {
  readonly dish: Dish | null;
  readonly reviews?: readonly DishReview[];
  readonly ratingSummary?: DishRatingSummary;
  readonly defaultAuthorName?: string;
  readonly isVerifiedUser?: boolean;
  readonly onAddReview?: (input: {
    dishId: string;
    authorName: string;
    rating: number;
    comment: string;
    verified?: boolean;
  }) => void;
  readonly onClose: () => void;
  readonly onAddWithNote: (
    dish: Dish,
    note: string,
    sourceImageEl: HTMLImageElement | null,
    quantity?: number,
  ) => void;
}

export function DishModal({
  dish,
  reviews = [],
  ratingSummary,
  defaultAuthorName = '',
  isVerifiedUser = false,
  onAddReview,
  onClose,
  onAddWithNote,
}: DishModalProps) {
  const [note, setNote] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewAuthor, setReviewAuthor] = useState(defaultAuthorName);
  const [reviewComment, setReviewComment] = useState('');
  const imgRef = useRef<HTMLImageElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEscapeKey(Boolean(dish), onClose, dialogRef);

  useEffect(() => {
    setNote('');
    setQuantity(1);
    setReviewFormOpen(false);
    setReviewRating(5);
    setReviewComment('');
    if (defaultAuthorName) setReviewAuthor(defaultAuthorName);
  }, [dish?.id, defaultAuthorName]);

  const dishReviews = dish
    ? reviews.filter((item) => item.dishId === dish.id)
    : [];

  const handleReviewSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!dish || !onAddReview || reviewComment.trim().length < 4) return;
    onAddReview({
      dishId: dish.id,
      authorName: reviewAuthor.trim() || defaultAuthorName || 'Comensal invitado',
      rating: reviewRating,
      comment: reviewComment.trim(),
      verified: isVerifiedUser,
    });
    setReviewComment('');
    setReviewFormOpen(false);
  };

  const handleSubmit = () => {
    if (!dish) return;
    onAddWithNote(dish, note.trim(), imgRef.current, quantity);
    setNote('');
    setQuantity(1);
    onClose();
  };

  return (
    <AnimatePresence>
      {dish && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141A16]/75 p-4 backdrop-blur-sm"
        >
          <motion.div
            ref={dialogRef}
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="dish-modal-title"
            tabIndex={-1}
            className="relative grid max-h-[90dvh] w-full max-w-3xl overflow-y-auto overscroll-contain rounded-3xl bg-[#FAF8F3] shadow-2xl md:grid-cols-12"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar detalle del plato"
              className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#141A16]/80 text-[#FAF8F3] backdrop-blur-sm transition-colors hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="bg-[#1D2520] md:col-span-5">
              <img
                ref={imgRef}
                src={dish.image}
                alt={dish.name}
                width={600}
                height={600}
                decoding="async"
                className="h-72 w-full object-cover md:h-full"
              />
            </div>

            <div className="flex flex-col justify-between p-6 md:col-span-7 md:p-7">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#5C665E]">
                  <span className="rounded-full bg-[#F2ECE0] px-3 py-1 text-[#141A16]">
                    {dish.category}
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="h-3.5 w-3.5 text-[#C97A16]" aria-hidden="true" />
                    {dish.prepMinutes} min
                  </span>
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Flame className="h-3.5 w-3.5 text-[#C97A16]" aria-hidden="true" />
                    {dish.calories} kcal
                  </span>
                  {ratingSummary && ratingSummary.count > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#C97A16]/15 px-2.5 py-0.5 font-semibold text-[#141A16] tabular-nums">
                      <Star
                        className="h-3.5 w-3.5 fill-[#C97A16] text-[#C97A16]"
                        aria-hidden="true"
                      />
                      {ratingSummary.average.toFixed(1)} ({ratingSummary.count})
                    </span>
                  )}
                </div>

                <h3
                  id="dish-modal-title"
                  className="font-display mt-3 text-3xl font-semibold text-[#141A16] [text-wrap:balance]"
                >
                  {dish.name}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#4C564E]">
                  {dish.description}
                </p>

                <div className="mt-5">
                  <p className="text-xs font-semibold text-[#141A16]">
                    Ingredientes principales
                  </p>
                  <ul className="mt-2 flex flex-wrap gap-1.5">
                    {dish.ingredients.map((item) => (
                      <li
                        key={item}
                        className="rounded-full border border-[#1B2620]/10 bg-white px-3 py-1 text-xs text-[#364038]"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 flex items-start gap-2 rounded-xl bg-[#F2ECE0] p-3 text-xs text-[#3C473F]">
                  <Wine className="mt-0.5 h-4 w-4 shrink-0 text-[#C97A16]" aria-hidden="true" />
                  <span>
                    <strong className="text-[#141A16]">Maridaje sugerido:</strong>{' '}
                    {dish.pairing}
                  </span>
                </div>

                <div className="mt-5">
                  <label
                    htmlFor="dish-kitchen-note"
                    className="block text-xs font-semibold text-[#141A16]"
                  >
                    Nota para cocina (opcional)
                  </label>
                  <input
                    id="dish-kitchen-note"
                    name="kitchenNote"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ej: término tres cuartos, sin cebolla, salsa aparte…"
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[#1B2620]/15 bg-white px-3.5 py-2.5 text-sm text-[#141A16] placeholder:text-[#5C665E] focus:border-[#C97A16]"
                  />
                </div>

                {/* Dish Reviews & Rating Section */}
                {onAddReview && (
                  <div className="mt-5 rounded-2xl border border-[#1B2620]/10 bg-white p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-[#141A16]">
                        Opiniones de comensales ({dishReviews.length})
                      </p>
                      <button
                        type="button"
                        data-testid="toggle-review-form"
                        onClick={() => setReviewFormOpen((prev) => !prev)}
                        className="inline-flex items-center gap-1 rounded-full bg-[#F2ECE0] px-2.5 py-1 text-[11px] font-semibold text-[#141A16] hover:bg-[#C97A16] cursor-pointer"
                      >
                        <MessageSquarePlus className="h-3 w-3" aria-hidden="true" />
                        {reviewFormOpen ? 'Cancelar' : 'Calificar plato'}
                      </button>
                    </div>

                    {reviewFormOpen && (
                      <form
                        onSubmit={handleReviewSubmit}
                        data-testid="dish-review-form"
                        className="mt-3 space-y-2.5 border-t border-[#1B2620]/10 pt-3"
                      >
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => setReviewRating(star)}
                              aria-label={`Calificar con ${star} estrellas`}
                              className="p-0.5 cursor-pointer"
                            >
                              <Star
                                className={`h-5 w-5 ${
                                  star <= reviewRating
                                    ? 'fill-[#C97A16] text-[#C97A16]'
                                    : 'text-[#C6BEB0]'
                                }`}
                              />
                            </button>
                          ))}
                          <span className="ml-1.5 text-xs font-semibold text-[#4A554D] tabular-nums">
                            {reviewRating}.0 / 5
                          </span>
                        </div>
                        <input
                          type="text"
                          value={reviewAuthor}
                          onChange={(e) => setReviewAuthor(e.target.value)}
                          placeholder="Tu nombre"
                          aria-label="Tu nombre para la reseña"
                          className="h-9 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
                        />
                        <textarea
                          rows={2}
                          required
                          minLength={4}
                          value={reviewComment}
                          onChange={(e) => setReviewComment(e.target.value)}
                          placeholder="Cuéntanos qué te pareció este plato..."
                          aria-label="Comentario de reseña"
                          data-testid="dish-review-comment"
                          className="w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
                        />
                        <button
                          type="submit"
                          data-testid="dish-review-submit"
                          className="rounded-full bg-[#141A16] px-4 py-1.5 text-xs font-semibold text-[#FAF8F3] hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
                        >
                          Publicar reseña
                        </button>
                      </form>
                    )}

                    {dishReviews.length > 0 && (
                      <ul className="mt-2.5 max-h-32 space-y-2 overflow-y-auto border-t border-[#1B2620]/8 pt-2.5">
                        {dishReviews.slice(0, 4).map((rev) => (
                          <li key={rev.id} className="text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-[#141A16]">
                                {rev.authorName}
                                {rev.verified && (
                                  <span className="ml-1.5 rounded-full bg-[#2F6B4F]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[#2F6B4F]">
                                    Verificado
                                  </span>
                                )}
                              </span>
                              <span className="inline-flex items-center gap-0.5 font-semibold text-[#A55F0A] tabular-nums">
                                <Star className="h-3 w-3 fill-[#C97A16] text-[#C97A16]" />
                                {rev.rating}.0
                              </span>
                            </div>
                            <p className="mt-0.5 text-[#4C564E]">{rev.comment}</p>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#1B2620]/10 pt-4">
                <div>
                  <span className="block text-xs text-[#5C665E]">Total</span>
                  <span className="text-2xl font-bold text-[#141A16] tabular-nums">
                    {formatCop(dish.priceCop * quantity)}
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="inline-flex items-center gap-1 rounded-full bg-[#F2ECE0] p-1">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      aria-label="Disminuir cantidad"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#141A16] shadow-xs hover:bg-[#141A16] hover:text-white cursor-pointer"
                    >
                      <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <span className="min-w-6 text-center text-xs font-bold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                      aria-label="Aumentar cantidad"
                      className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#141A16] shadow-xs hover:bg-[#141A16] hover:text-white cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full bg-[#C97A16] px-6 py-3 text-sm font-semibold text-[#141A16] shadow-md transition-colors hover:bg-[#DDA03A] cursor-pointer"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Agregar al pedido
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
