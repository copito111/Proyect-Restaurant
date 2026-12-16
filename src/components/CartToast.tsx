import { AnimatePresence, motion } from 'framer-motion';
import { Check, ShoppingBag } from 'lucide-react';
import type { Dish } from '../types/restaurant';

interface CartToastProps {
  readonly dish: Dish | null;
  readonly onOpenCart: () => void;
}

export function CartToast({ dish, onOpenCart }: CartToastProps) {
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 top-[76px] z-40 flex justify-center sm:inset-x-auto sm:right-6 sm:top-20 sm:justify-end"
    >
      <AnimatePresence mode="wait">
        {dish && (
          <motion.div
            key={dish.id}
            data-testid="cart-toast"
            initial={{ opacity: 0, y: -14, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.96 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-white/15 bg-[#141A16]/95 p-2.5 pr-4 text-[#FAF8F3] shadow-2xl shadow-black/35 backdrop-blur-md sm:w-auto"
          >
            <img
              src={dish.image}
              alt={dish.name}
              width={44}
              height={44}
              decoding="async"
              className="h-11 w-11 shrink-0 rounded-xl object-cover ring-1 ring-[#C97A16]/60"
            />
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4ADE80]">
                <Check className="h-3 w-3" aria-hidden="true" />
                Agregado al pedido
              </p>
              <p className="max-w-44 truncate text-xs font-medium text-[#FAF8F3]">
                {dish.name}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCart}
              className="ml-1 inline-flex min-h-10 items-center gap-1 rounded-full bg-[#C97A16] px-3.5 py-1.5 text-xs font-semibold text-[#141A16] transition-colors hover:bg-[#DDA03A] cursor-pointer"
            >
              <ShoppingBag className="h-3 w-3" aria-hidden="true" />
              Ver
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
