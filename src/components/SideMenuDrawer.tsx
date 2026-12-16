import { useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  Compass,
  Flame,
  LogIn,
  LogOut,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
  UserPlus,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { BrandSettings, PublicUser, UserRole } from '../types/restaurant';
import { DEFAULT_BRAND_SETTINGS } from '../hooks/useBrandSettings';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { BrandLogo } from './BrandLogo';

interface SideMenuDrawerProps {
  readonly open: boolean;
  readonly brand?: BrandSettings;
  readonly user: PublicUser | null;
  readonly role: UserRole;
  readonly dishCount: number;
  readonly cartCount: number;
  readonly ordersCount: number;
  readonly pendingOrdersCount: number;
  readonly onClose: () => void;
  readonly onOpenAuth: (mode: 'login' | 'register') => void;
  readonly onLogout: () => void;
  readonly onOpenAdmin: () => void;
  readonly onOpenOrders: () => void;
  readonly onOpenCart: () => void;
  readonly onOpenReservation: () => void;
}

const ROLE_META: Record<
  UserRole,
  { readonly label: string; readonly badgeClass: string; readonly helper: string }
> = {
  visitante: {
    label: 'Visitante',
    badgeClass: 'bg-white/10 text-[#D6DDD8] ring-1 ring-white/20',
    helper: 'Explora la carta libremente o inicia sesión para gestionar tus pedidos.',
  },
  cliente: {
    label: 'Cliente',
    badgeClass: 'bg-[#2F6B4F]/25 text-[#A5E0C2] ring-1 ring-[#2F6B4F]/60',
    helper: 'Tus pedidos quedan asociados a tu cuenta y verás cuando Admin los confirme.',
  },
  admin: {
    label: 'Administrador',
    badgeClass: 'bg-[#C97A16]/25 text-[#F2BA68] ring-1 ring-[#C97A16]/60',
    helper: 'Acceso total: confirma pedidos, gestiona la carta y administra cuentas.',
  },
};

export function SideMenuDrawer({
  open,
  brand = DEFAULT_BRAND_SETTINGS,
  user,
  role,
  dishCount,
  cartCount,
  ordersCount,
  pendingOrdersCount,
  onClose,
  onOpenAuth,
  onLogout,
  onOpenAdmin,
  onOpenOrders,
  onOpenCart,
  onOpenReservation,
}: SideMenuDrawerProps) {
  const drawerRef = useRef<HTMLElement | null>(null);
  useEscapeKey(open, onClose, drawerRef);
  const meta = ROLE_META[role];

  const handleNavigateSection = (hash: string) => {
    onClose();
    const target = document.querySelector(hash);
    if (target) {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex justify-start bg-[#141A16]/75 backdrop-blur-sm"
        >
          <motion.aside
            ref={drawerRef}
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Menú lateral de navegación"
            data-testid="side-menu-drawer"
            tabIndex={-1}
            className="flex h-dvh w-full max-w-sm flex-col overscroll-contain bg-[#FAF8F3] text-[#1B2620] shadow-2xl"
          >
            {/* Brand + Close Header */}
            <div className="bg-[#141A16] px-6 py-5 text-[#FAF8F3]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <BrandLogo brand={brand} size="md" />
                  <div>
                    <h2 className="font-display text-lg font-semibold leading-tight">
                      {brand.name}
                    </h2>
                    <p className="text-xs text-[#A8B2AA]">Menú de acceso y gestión</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar menú lateral"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#C6CFC8] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Active Session / Role Card */}
              <div
                data-testid="side-menu-role-card"
                className="mt-5 rounded-2xl border border-white/10 bg-[#1B241E] p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    {user?.avatar ? (
                      <img
                        src={user.avatar}
                        alt={user.name}
                        className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-[#C97A16]/50"
                      />
                    ) : (
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#C97A16]/15 text-[#E5A243]">
                        {role === 'admin' ? (
                          <ShieldCheck className="h-5 w-5" />
                        ) : (
                          <User className="h-5 w-5" />
                        )}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#FAF8F3]">
                        {user ? user.name : 'Modo visitante'}
                      </p>
                      <p className="truncate text-xs text-[#9FA9A1]">
                        {user ? user.email : 'Sin sesión iniciada'}
                      </p>
                    </div>
                  </div>
                  <span
                    data-testid="active-role-badge"
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                  >
                    {meta.label}
                  </span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#B6BEB8]">
                  {meta.helper}
                </p>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5 space-y-5">
              {/* Admin CRUD CTA */}
              {role === 'admin' && (
                <div className="rounded-2xl border border-[#C97A16]/35 bg-gradient-to-br from-[#141A16] to-[#1F2A22] p-4 text-[#FAF8F3] shadow-md">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E5A243]">
                      <Sparkles className="h-3.5 w-3.5" />
                      Consola Administrativa
                    </span>
                    {pendingOrdersCount > 0 && (
                      <span className="rounded-full bg-[#C97A16] px-2 py-0.5 text-[11px] font-bold text-[#141A16]">
                        {pendingOrdersCount} por confirmar
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-[#C8D0CA]">
                    Acepta o rechaza pedidos en tiempo real y administra el CRUD de productos y usuarios.
                  </p>
                  <button
                    type="button"
                    data-testid="open-admin-panel-button"
                    onClick={() => {
                      onClose();
                      onOpenAdmin();
                    }}
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#C97A16] px-4 py-2.5 text-xs font-semibold text-[#141A16] transition-colors hover:bg-[#DDA03A] cursor-pointer"
                  >
                    <ShieldCheck className="h-4 w-4" />
                    Abrir Panel Admin (CRUD)
                  </button>
                </div>
              )}

              {/* Navigation Links */}
              <div>
                <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[#6D776F]">
                  Explorar restaurante
                </p>
                <nav className="mt-2 space-y-1">
                  <button
                    type="button"
                    onClick={() => handleNavigateSection('#inicio')}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#1B2620] transition-colors hover:bg-[#F2ECE0] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-3">
                      <Compass className="h-4 w-4 text-[#C97A16]" />
                      Inicio
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateSection('#carta')}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#1B2620] transition-colors hover:bg-[#F2ECE0] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-3">
                      <UtensilsCrossed className="h-4 w-4 text-[#C97A16]" />
                      Carta de autor
                    </span>
                    <span className="rounded-full bg-[#F2ECE0] px-2 py-0.5 text-xs font-semibold text-[#4B564E]">
                      {dishCount}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleNavigateSection('#experiencia')}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#1B2620] transition-colors hover:bg-[#F2ECE0] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-3">
                      <Flame className="h-4 w-4 text-[#C97A16]" />
                      La brasa y el horno
                    </span>
                  </button>
                </nav>
              </div>

              {/* Quick Actions */}
              <div>
                <p className="px-2 text-[11px] font-semibold uppercase tracking-wider text-[#6D776F]">
                  Tu actividad
                </p>
                <div className="mt-2 space-y-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCart();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#1B2620] transition-colors hover:bg-[#F2ECE0] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-3">
                      <ShoppingBag className="h-4 w-4 text-[#C97A16]" />
                      Tu pedido actual
                    </span>
                    <span className="rounded-full bg-[#C97A16]/15 px-2 py-0.5 text-xs font-bold text-[#A55F0A]">
                      {cartCount}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenOrders();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#1B2620] transition-colors hover:bg-[#F2ECE0] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-3">
                      <Receipt className="h-4 w-4 text-[#C97A16]" />
                      {role === 'admin' ? 'Seguimiento de pedidos' : 'Mis pedidos'}
                    </span>
                    <span className="rounded-full bg-[#F2ECE0] px-2 py-0.5 text-xs font-semibold text-[#4B564E]">
                      {ordersCount}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenReservation();
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#1B2620] transition-colors hover:bg-[#F2ECE0] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-3">
                      <Calendar className="h-4 w-4 text-[#C97A16]" />
                      Reservar mesa
                    </span>
                  </button>
                </div>
              </div>
            </div>

            {/* Footer Auth Controls */}
            <div className="border-t border-[#1B2620]/10 bg-white px-5 py-4">
              {role === 'visitante' ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    data-testid="sidebar-login-button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('login');
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#141A16] px-4 py-2.5 text-sm font-semibold text-[#FAF8F3] transition-colors hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
                  >
                    <LogIn className="h-4 w-4" />
                    Iniciar sesión
                  </button>
                  <button
                    type="button"
                    data-testid="sidebar-register-button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('register');
                    }}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#1B2620]/20 bg-[#FAF8F3] px-4 py-2.5 text-sm font-semibold text-[#1B2620] transition-colors hover:border-[#C97A16] hover:text-[#A55F0A] cursor-pointer"
                  >
                    <UserPlus className="h-4 w-4" />
                    Registrarse como cliente
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAuth('login');
                    }}
                    className="flex-1 rounded-full border border-[#1B2620]/15 px-3 py-2.5 text-xs font-semibold text-[#1B2620] transition-colors hover:border-[#C97A16] hover:text-[#A55F0A] cursor-pointer"
                  >
                    Cambiar cuenta
                  </button>
                  <button
                    type="button"
                    data-testid="sidebar-logout-button"
                    onClick={() => {
                      onLogout();
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#141A16] px-3 py-2.5 text-xs font-semibold text-[#FAF8F3] transition-colors hover:bg-red-700 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Cerrar sesión
                  </button>
                </div>
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
