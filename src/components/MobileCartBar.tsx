import { AnimatePresence, motion } from 'framer-motion';
import { ShoppingBag } from 'lucide-react';
import { formatCop } from '../utils/menu';

interface MobileCartBarProps {
  readonly totalItems: number;
  readonly subtotal: number;
  readonly onOpenCart: () => void;
}

export function MobileCartBar({
  totalItems,
  subtotal,
  onOpenCart,
}: MobileCartBarProps) {
  return (
    <AnimatePresence>
      {totalItems > 0 && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ duration: 0.28, ease: [0.23, 1, 0.32, 1] }}
          className="fixed inset-x-4 bottom-4 z-40 pb-[env(safe-area-inset-bottom)] sm:hidden"
        >
          <button
            type="button"
            onClick={onOpenCart}
            className="flex min-h-12 w-full items-center justify-between rounded-2xl bg-[#141A16] px-4 py-3 text-[#FAF8F3] shadow-2xl shadow-black/40 ring-1 ring-[#C97A16]/50 cursor-pointer"
          >
            <span className="inline-flex items-center gap-2.5 text-sm font-semibold">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#C97A16] text-xs font-bold text-[#141A16] tabular-nums">
                {totalItems}
              </span>
              Ver tu pedido
            </span>
            <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#E8B15E] tabular-nums">
              {formatCop(subtotal)}
              <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            </span>
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
