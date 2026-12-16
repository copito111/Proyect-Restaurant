import type { RefObject } from 'react';
import { motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import {
  Calendar,
  LogIn,
  Menu,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  User,
} from 'lucide-react';
import { useEffect } from 'react';
import type { BrandSettings, PublicUser, UserRole } from '../types/restaurant';
import { DEFAULT_BRAND_SETTINGS } from '../hooks/useBrandSettings';
import { BrandLogo } from './BrandLogo';

interface NavbarProps {
  readonly brand?: BrandSettings;
  readonly cartCount: number;
  readonly ordersCount?: number;
  readonly pendingOrdersCount?: number;
  readonly user?: PublicUser | null;
  readonly role?: UserRole;
  readonly cartImpactTick: number;
  readonly cartButtonRef: RefObject<HTMLButtonElement | null>;
  readonly onOpenSideMenu?: () => void;
  readonly onOpenAuth?: () => void;
  readonly onOpenAdmin?: () => void;
  readonly onOpenCart: () => void;
  readonly onOpenReservation: () => void;
  readonly onOpenOrders?: () => void;
}

export function Navbar({
  brand = DEFAULT_BRAND_SETTINGS,
  cartCount,
  ordersCount = 0,
  pendingOrdersCount = 0,
  user = null,
  role = 'visitante',
  cartImpactTick,
  cartButtonRef,
  onOpenSideMenu,
  onOpenAuth,
  onOpenAdmin,
  onOpenCart,
  onOpenReservation,
  onOpenOrders,
}: NavbarProps) {
  const cartControls = useAnimationControls();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (cartImpactTick === 0 || prefersReducedMotion) return;
    void cartControls.start({
      scale: [1, 1.16, 0.96, 1.04, 1],
      transition: { duration: 0.32, ease: [0.23, 1, 0.32, 1] },
    });
  }, [cartImpactTick, cartControls, prefersReducedMotion]);

  const firstName = user ? user.name.split(' ')[0] : '';

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#141A16]/95 backdrop-blur-md text-[#FAF8F3]">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-3 py-3 sm:px-6 sm:py-3.5 lg:px-8 2xl:max-w-[1520px]">
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          {onOpenSideMenu && (
            <button
              type="button"
              onClick={onOpenSideMenu}
              data-testid="side-menu-button"
              aria-label="Abrir menú lateral"
              className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/5 text-[#FAF8F3] transition-colors hover:border-[#C97A16] hover:text-[#E5A243] cursor-pointer"
            >
              <Menu className="h-5 w-5" />
              {role === 'admin' && pendingOrdersCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#C97A16] px-1 text-[10px] font-bold text-[#141A16]">
                  {pendingOrdersCount}
                </span>
              )}
            </button>
          )}

          <a
            href="#inicio"
            className="group flex min-w-0 items-center gap-2 sm:gap-3 rounded-xl focus-visible:outline-2 focus-visible:outline-[#C97A16]"
          >
            <BrandLogo
              brand={brand}
              size="md"
              className="shrink-0 transition-transform duration-300 group-hover:scale-105"
            />
            <div className="min-w-0">
              <span
                translate="no"
                className="font-display block truncate whitespace-nowrap text-base font-semibold leading-tight tracking-tight text-[#FAF8F3] sm:text-lg 2xl:text-xl"
              >
                {brand.name}
              </span>
              <span className="hidden truncate text-xs text-[#B6BEB8] sm:block">
                {brand.tagline}
              </span>
            </div>
          </a>
        </div>

        <nav className="hidden items-center gap-6 text-sm font-medium text-[#D6DDD8] lg:flex">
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
          {role === 'admin' && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              data-testid="navbar-admin-button"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#C97A16]/50 bg-[#C97A16]/15 px-3.5 py-1.5 text-xs font-semibold text-[#F2BA68] transition-colors hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              Panel Admin
              {pendingOrdersCount > 0 && (
                <span className="rounded-full bg-[#141A16] px-1.5 py-0.5 text-[10px] font-bold text-[#E5A243]">
                  {pendingOrdersCount}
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

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {onOpenAuth && role === 'visitante' && (
            <button
              type="button"
              onClick={onOpenAuth}
              data-testid="navbar-auth-button"
              aria-label="Iniciar sesión o registrarse"
              className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 text-xs font-semibold text-[#FAF8F3] transition-colors hover:border-[#C97A16] hover:text-[#E5A243] sm:px-3.5 cursor-pointer"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Ingresar</span>
            </button>
          )}

          {onOpenSideMenu && role !== 'visitante' && (
            <button
              type="button"
              onClick={onOpenSideMenu}
              data-testid="navbar-user-chip"
              className="hidden items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-[#FAF8F3] transition-colors hover:border-[#C97A16] sm:inline-flex cursor-pointer"
            >
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="h-5 w-5 rounded-full object-cover ring-1 ring-white/25"
                />
              ) : role === 'admin' ? (
                <ShieldCheck className="h-3.5 w-3.5 text-[#E5A243]" />
              ) : (
                <User className="h-3.5 w-3.5 text-[#98D9B6]" />
              )}
              <span>{firstName}</span>
            </button>
          )}

          {onOpenOrders && (
            <button
              type="button"
              onClick={onOpenOrders}
              data-testid="orders-button-mobile"
              className="relative hidden h-10 w-10 items-center justify-center rounded-full border border-white/15 text-[#FAF8F3] transition-colors hover:border-[#C97A16] sm:inline-flex lg:hidden cursor-pointer"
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
            className="hidden h-10 w-10 items-center justify-center rounded-full border border-white/15 text-[#FAF8F3] transition-colors hover:border-[#C97A16] sm:inline-flex lg:hidden cursor-pointer"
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
            className="relative inline-flex h-10 items-center gap-1.5 rounded-full bg-[#C97A16] px-3 text-sm font-semibold text-[#141A16] shadow-lg shadow-black/25 transition-colors hover:bg-[#DDA03A] sm:h-auto sm:gap-2.5 sm:px-4 sm:py-2.5 cursor-pointer"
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
