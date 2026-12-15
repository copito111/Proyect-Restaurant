import type { RefObject } from 'react';
import { motion, useAnimationControls } from 'framer-motion';
import { Calendar, Flame, Receipt, ShoppingBag } from 'lucide-react';
import { useEffect } from 'react';

interface NavbarProps {
  readonly cartCount: number;
  readonly ordersCount?: number;
  readonly cartImpactTick: number;
  readonly cartButtonRef: RefObject<HTMLButtonElement | null>;
  readonly onOpenCart: () => void;
  readonly onOpenReservation: () => void;
  readonly onOpenOrders?: () => void;
}

export function Navbar({
  cartCount,
  ordersCount = 0,
  cartImpactTick,
  cartButtonRef,
  onOpenCart,
  onOpenReservation,
  onOpenOrders,
}: NavbarProps) {
  const cartControls = useAnimationControls();

  useEffect(() => {
    if (cartImpactTick === 0) return;
    void cartControls.start({
      scale: [1, 1.22, 0.94, 1.06, 1],
      rotate: [0, -8, 6, -3, 0],
      transition: { duration: 0.48, ease: 'easeOut' },
    });
  }, [cartImpactTick, cartControls]);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#141A16]/95 backdrop-blur-md text-[#FAF8F3]">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        <a
          href="#inicio"
          className="group flex items-center gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-[#C97A16]"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C97A16]/15 text-[#E5A243] ring-1 ring-[#C97A16]/40 transition-transform duration-300 group-hover:scale-105">
            <Flame className="h-5 w-5" />
          </span>
          <div>
            <span className="font-display block text-lg font-semibold leading-tight tracking-tight text-[#FAF8F3]">
              Brasa &amp; Olivo
            </span>
            <span className="block text-xs text-[#B6BEB8]">
              Cocina de fuego y autor
            </span>
          </div>
        </a>

        <nav className="hidden items-center gap-7 text-sm font-medium text-[#D6DDD8] md:flex">
          <a href="#carta" className="transition-colors hover:text-[#E5A243]">
            Carta
          </a>
          <a href="#experiencia" className="transition-colors hover:text-[#E5A243]">
            La brasa
          </a>
          {onOpenOrders && (
            <button
              type="button"
              onClick={onOpenOrders}
              data-testid="orders-button-desktop"
              className="inline-flex items-center gap-1.5 transition-colors hover:text-[#E5A243] cursor-pointer"
            >
              <Receipt className="h-4 w-4" />
              Mis pedidos
              {ordersCount > 0 && (
                <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#C97A16] px-1.5 py-0.5 text-[11px] font-bold text-[#141A16]">
                  {ordersCount}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenReservation}
            className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-sm text-[#FAF8F3] transition-colors hover:border-[#C97A16] hover:text-[#E5A243] cursor-pointer"
          >
            <Calendar className="h-4 w-4" />
            Reservar mesa
          </button>
        </nav>

        <div className="flex items-center gap-2.5">
          {onOpenOrders && (
            <button
              type="button"
              onClick={onOpenOrders}
              data-testid="orders-button-mobile"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-[#FAF8F3] transition-colors hover:border-[#C97A16] md:hidden cursor-pointer"
              aria-label={`Mis pedidos (${ordersCount})`}
            >
              <Receipt className="h-4 w-4" />
              {ordersCount > 0 && (
                <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C97A16] px-1 text-[10px] font-bold text-[#141A16]">
                  {ordersCount}
                </span>
              )}
            </button>
          )}
          <button
            type="button"
            onClick={onOpenReservation}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-[#FAF8F3] transition-colors hover:border-[#C97A16] md:hidden cursor-pointer"
            aria-label="Reservar mesa"
          >
            <Calendar className="h-4 w-4" />
          </button>

          <motion.button
            ref={cartButtonRef}
            animate={cartControls}
            type="button"
            onClick={onOpenCart}
            data-testid="cart-button"
            aria-label={`Abrir carrito (${cartCount} productos)`}
            className="relative inline-flex items-center gap-2.5 rounded-full bg-[#C97A16] px-4 py-2.5 text-sm font-semibold text-[#141A16] shadow-lg shadow-black/25 transition-colors hover:bg-[#DDA03A] cursor-pointer"
          >
            <ShoppingBag className="h-4 w-4" />
            <span className="hidden sm:inline">Tu pedido</span>
            <motion.span
              key={cartCount}
              initial={{ scale: 0.75 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 520, damping: 24 }}
              className="inline-flex min-w-6 items-center justify-center rounded-full bg-[#141A16] px-1.5 py-0.5 text-xs font-bold text-[#FAF8F3]"
            >
              {cartCount}
            </motion.span>
          </motion.button>
        </div>
      </div>
    </header>
  );
}
