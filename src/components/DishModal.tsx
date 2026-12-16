import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock, Flame, Plus, Wine, X } from 'lucide-react';
import type { Dish } from '../types/restaurant';
import { formatCop } from '../utils/menu';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface DishModalProps {
  readonly dish: Dish | null;
  readonly onClose: () => void;
  readonly onAddWithNote: (
    dish: Dish,
    note: string,
    sourceImageEl: HTMLImageElement | null,
  ) => void;
}

export function DishModal({ dish, onClose, onAddWithNote }: DishModalProps) {
  const [note, setNote] = useState('');
  const imgRef = useRef<HTMLImageElement | null>(null);

  useEscapeKey(Boolean(dish), onClose);

  useEffect(() => {
    setNote('');
  }, [dish?.id]);

  const handleSubmit = () => {
    if (!dish) return;
    onAddWithNote(dish, note.trim(), imgRef.current);
    setNote('');
    onClose();
  };

  return (
    <AnimatePresence>
      {dish && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141A16]/75 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="dish-modal-title"
            className="relative grid max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-[#FAF8F3] shadow-2xl md:grid-cols-12"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar detalle del plato"
              className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-[#141A16]/80 text-[#FAF8F3] backdrop-blur-sm transition-colors hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="bg-[#1D2520] md:col-span-5">
              <img
                ref={imgRef}
                src={dish.image}
                alt={dish.name}
                className="h-72 w-full object-cover md:h-full"
              />
            </div>

            <div className="flex flex-col justify-between p-6 md:col-span-7 md:p-7">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#5C665E]">
                  <span className="rounded-full bg-[#F2ECE0] px-3 py-1 text-[#141A16]">
                    {dish.category}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[#C97A16]" />
                    {dish.prepMinutes} min
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Flame className="h-3.5 w-3.5 text-[#C97A16]" />
                    {dish.calories} kcal
                  </span>
                </div>

                <h3
                  id="dish-modal-title"
                  className="font-display mt-3 text-3xl font-semibold text-[#141A16]"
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
                  <Wine className="mt-0.5 h-4 w-4 shrink-0 text-[#C97A16]" />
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
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Ej: término tres cuartos, sin cebolla, salsa aparte..."
                    className="mt-1.5 w-full rounded-xl border border-[#1B2620]/15 bg-white px-3.5 py-2.5 text-sm text-[#141A16] placeholder:text-[#89928B] focus:border-[#C97A16] focus:outline-none focus:ring-2 focus:ring-[#C97A16]/20"
                  />
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-[#1B2620]/10 pt-4">
                <div>
                  <span className="block text-xs text-[#5C665E]">Precio</span>
                  <span className="text-2xl font-bold text-[#141A16]">
                    {formatCop(dish.priceCop)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="inline-flex items-center gap-2 rounded-full bg-[#C97A16] px-6 py-3 text-sm font-semibold text-[#141A16] shadow-md transition-colors hover:bg-[#DDA03A] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Agregar al pedido
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
