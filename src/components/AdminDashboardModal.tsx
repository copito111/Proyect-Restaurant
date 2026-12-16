import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  ClipboardList,
  Clock,
  Database,
  Megaphone,
  ShieldCheck,
  TrendingUp,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type {
  AccountRole,
  BrandSettings,
  Dish,
  DishInput,
  PromoBanner,
  PromoBannerInput,
  PublicUser,
  ReservationData,
  ReservationStatus,
  SubmittedOrder,
} from '../types/restaurant';
import type { OrderUpdatePatch } from '../hooks/useOrderHistory';
import type { AuthActionResult, UserUpdatePatch } from '../hooks/useAuth';
import { DEFAULT_BRAND_SETTINGS } from '../hooks/useBrandSettings';
import { checkPostgresApiReady } from '../services/apiClient';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { formatCop } from '../utils/menu';
import { BrandLogo } from './BrandLogo';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminDishesTab } from './AdminDishesTab';
import { AdminUsersTab } from './AdminUsersTab';
import { AdminMarketingTab } from './AdminMarketingTab';
import { AdminReservationsTab } from './AdminReservationsTab';

interface AdminDashboardModalProps {
  readonly open: boolean;
  readonly brand?: BrandSettings;
  readonly banners: readonly PromoBanner[];
  readonly orders: readonly SubmittedOrder[];
  readonly reservations: readonly ReservationData[];
  readonly dishes: readonly Dish[];
  readonly users: readonly PublicUser[];
  readonly onClose: () => void;
  readonly onCreateOrder: (order: SubmittedOrder) => void;
  readonly onConfirmOrder: (code: string, adminNote?: string) => void;
  readonly onRejectOrder: (code: string, adminNote?: string) => void;
  readonly onUpdateOrder: (code: string, patch: OrderUpdatePatch) => void;
  readonly onDeleteOrder: (code: string) => void;
  readonly onUpdateReservationStatus: (
    code: string,
    status: ReservationStatus,
  ) => void;
  readonly onDeleteReservation: (code: string) => void;
  readonly onCreateDish: (input: DishInput) => void;
  readonly onUpdateDish: (dishId: string, input: DishInput) => void;
  readonly onDeleteDish: (dishId: string) => void;
  readonly onResetCatalog: () => void;
  readonly onCreateUser: (input: {
    name: string;
    email: string;
    password: string;
    role?: AccountRole;
    avatar?: string;
  }) => AuthActionResult;
  readonly onUpdateUser: (userId: string, patch: UserUpdatePatch) => AuthActionResult;
  readonly onDeleteUser: (userId: string) => AuthActionResult;
  readonly onUpdateBrand: (patch: Partial<BrandSettings>) => void;
  readonly onResetBrand: () => void;
  readonly onCreateBanner: (input: PromoBannerInput) => void;
  readonly onUpdateBanner: (
    bannerId: string,
    patch: Partial<PromoBannerInput>,
  ) => void;
  readonly onToggleBannerActive: (bannerId: string) => void;
  readonly onDeleteBanner: (bannerId: string) => void;
  readonly onResetBanners: () => void;
}

type AdminTab = 'orders' | 'reservations' | 'dishes' | 'users' | 'marketing';

const SECTION_META: Record<
  AdminTab,
  { readonly eyebrow: string; readonly title: string; readonly subtitle: string }
> = {
  orders: {
    eyebrow: 'Operaciones en vivo',
    title: 'Pedidos y confirmaciones',
    subtitle:
      'Acepta comandas entrantes, actualiza el avance en cocina o registra pedidos directos de barra.',
  },
  reservations: {
    eyebrow: 'Salón y terraza',
    title: 'Reservas de mesa',
    subtitle:
      'Confirma, cancela o elimina reservas registradas en Terraza Olivo, Barra de Fuego y Salón Principal.',
  },
  dishes: {
    eyebrow: 'Catálogo de autor',
    title: 'Productos de la carta (CRUD)',
    subtitle:
      'Crea platos nuevos con fotografía propia, edita precios e ingredientes o restaura la carta base.',
  },
  users: {
    eyebrow: 'Control de accesos',
    title: 'Cuentas y roles',
    subtitle:
      'Administra cuentas de clientes y administradores, actualiza avatares y mantén la seguridad activa.',
  },
  marketing: {
    eyebrow: 'Marca y campañas',
    title: 'Logotipo y banners de marketing',
    subtitle:
      'Edita el logo oficial del restaurante y publica anuncios promocionales en cada sección.',
  },
};

export function AdminDashboardModal({
  open,
  brand = DEFAULT_BRAND_SETTINGS,
  banners,
  orders,
  reservations,
  dishes,
  users,
  onClose,
  onCreateOrder,
  onConfirmOrder,
  onRejectOrder,
  onUpdateOrder,
  onDeleteOrder,
  onUpdateReservationStatus,
  onDeleteReservation,
  onCreateDish,
  onUpdateDish,
  onDeleteDish,
  onResetCatalog,
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
  onUpdateBrand,
  onResetBrand,
  onCreateBanner,
  onUpdateBanner,
  onToggleBannerActive,
  onDeleteBanner,
  onResetBanners,
}: AdminDashboardModalProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [pgConnected, setPgConnected] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEscapeKey(open, onClose, dialogRef);

  useEffect(() => {
    if (!open) return;
    let active = true;
    void checkPostgresApiReady().then((ready) => {
      if (active) setPgConnected(ready);
    });
    return () => {
      active = false;
    };
  }, [open]);

  const pendingCount = orders.filter(
    (o) => (o.adminDecision ?? 'pendiente') === 'pendiente',
  ).length;
  const confirmedCount = orders.filter(
    (o) => o.adminDecision === 'confirmado',
  ).length;
  const confirmedRevenue = orders
    .filter((o) => o.adminDecision !== 'rechazado')
    .reduce((sum, o) => sum + o.total, 0);

  const navItems: readonly {
    readonly id: AdminTab;
    readonly label: string;
    readonly caption: string;
    readonly count: number;
    readonly alertCount?: number;
    readonly icon: typeof ClipboardList;
  }[] = [
    {
      id: 'orders',
      label: 'Pedidos',
      caption: 'Confirmar y cocina',
      count: orders.length,
      alertCount: pendingCount,
      icon: ClipboardList,
    },
    {
      id: 'reservations',
      label: 'Reservas',
      caption: 'Mesas y zonas',
      count: reservations.length,
      alertCount: reservations.filter((r) => (r.status ?? 'pendiente') === 'pendiente').length,
      icon: Calendar,
    },
    {
      id: 'dishes',
      label: 'Productos CRUD',
      caption: 'Carta e imágenes',
      count: dishes.length,
      icon: UtensilsCrossed,
    },
    {
      id: 'users',
      label: 'Cuentas',
      caption: 'Roles y perfiles',
      count: users.length,
      icon: Users,
    },
    {
      id: 'marketing',
      label: 'Marca y Banners',
      caption: 'Logo y anuncios',
      count: banners.filter((b) => b.active).length,
      icon: Megaphone,
    },
  ];

  const activeMeta = SECTION_META[activeTab];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D120F]/82 p-2.5 sm:p-5 backdrop-blur-md"
        >
          <motion.div
            ref={dialogRef}
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Panel administrativo CRUD"
            data-testid="admin-dashboard-modal"
            tabIndex={-1}
            className="grid h-[92dvh] w-full max-w-[1140px] grid-cols-1 overflow-hidden rounded-[24px] bg-[#FAF8F3] text-[#1B2620] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/15 sm:rounded-[28px] lg:grid-cols-[270px_1fr] 2xl:max-w-[1320px]"
          >
            {/* Left Dark Editorial Command Sidebar (Desktop) */}
            <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#141A16] p-6 text-[#FAF8F3] lg:flex">
              <img
                src="/dishes/picanha-brasa.jpg"
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-18"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#141A16]/95 via-[#141A16]/90 to-[#0C100E]" />

              <div className="relative z-10">
                {/* Brand Lockup */}
                <div className="flex items-center gap-3">
                  <BrandLogo brand={brand} size="md" />
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-semibold leading-tight tracking-tight text-[#FAF8F3]">
                      {brand.name}
                    </p>
                    <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#E5A243]">
                      Consola Admin
                    </p>
                  </div>
                </div>

                {/* Vertical Navigation */}
                <p className="mt-7 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8E9991]">
                  Módulos CRUD
                </p>
                <nav className="mt-2.5 space-y-1.5" aria-label="Navegación administrativa">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`admin-tab-${item.id}`}
                        onClick={() => setActiveTab(item.id)}
                        className={`relative z-10 flex w-full items-center justify-between gap-2 rounded-2xl px-3.5 py-3 text-left transition-colors duration-150 cursor-pointer ${
                          active
                            ? 'text-[#141A16]'
                            : 'text-[#CBD3CD] hover:bg-white/6 hover:text-[#FAF8F3]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="admin-sidebar-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                            className="absolute inset-0 -z-10 rounded-2xl bg-[#E5A243] shadow-[0_8px_20px_-8px_rgba(229,162,67,0.75)]"
                          />
                        )}
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                              active
                                ? 'bg-[#141A16]/12 text-[#141A16]'
                                : 'bg-white/8 text-[#E5A243]'
                            }`}
                          >
                            <Icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold leading-tight">
                              {item.label}
                            </p>
                            <p
                              className={`truncate text-[10px] ${
                                active ? 'text-[#141A16]/75' : 'text-[#97A29A]'
                              }`}
                            >
                              {item.caption}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                            active
                              ? 'bg-[#141A16] text-[#FAF8F3]'
                              : item.alertCount && item.alertCount > 0
                                ? 'bg-[#C97A16] text-[#141A16]'
                                : 'bg-white/10 text-[#D6DDD8]'
                          }`}
                        >
                          {item.count}
                        </span>
                      </button>
                    );
                  })}
                </nav>
              </div>

              {/* Bottom Live Operations Card */}
              <div className="relative z-10 space-y-3">
                <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm">
                  <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#E5A243]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Resumen de turno
                  </p>
                  <dl className="mt-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <dt className="text-[#A8B2AA]">Por confirmar</dt>
                      <dd className="font-bold text-[#F2BA68] tabular-nums">
                        {pendingCount}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between">
                      <dt className="text-[#A8B2AA]">Confirmados</dt>
                      <dd className="font-bold text-[#98D9B6] tabular-nums">
                        {confirmedCount}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between border-t border-white/10 pt-2">
                      <dt className="text-[#A8B2AA]">Ventas activas</dt>
                      <dd className="font-bold text-[#FAF8F3] tabular-nums">
                        {formatCop(confirmedRevenue)}
                      </dd>
                    </div>
                  </dl>
                  <div
                    data-testid="admin-db-status"
                    className="mt-3 flex items-center gap-2 rounded-xl border border-white/10 bg-black/25 px-2.5 py-1.5 text-[10px] font-semibold"
                  >
                    <Database
                      className={`h-3 w-3 shrink-0 ${
                        pgConnected ? 'text-[#4ADE80]' : 'text-[#E5A243]'
                      }`}
                    />
                    <span className={pgConnected ? 'text-[#A5E0C2]' : 'text-[#D6DDD8]'}>
                      {pgConnected
                        ? 'PostgreSQL conectado'
                        : 'Modo local · API lista'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/5 text-xs font-semibold text-[#D6DDD8] transition-[background-color,color] duration-150 hover:bg-white/12 hover:text-white cursor-pointer"
                >
                  Volver al restaurante
                </button>
              </div>
            </aside>

            {/* Right Warm Linen Workspace */}
            <div className="flex min-h-0 flex-col bg-[#FAF8F3]">
              {/* Top Workspace Header */}
              <div className="shrink-0 border-b border-[#1B2620]/10 bg-white/85 px-4 py-3 backdrop-blur-sm sm:px-7 sm:py-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.15em] text-[#A55F0A] sm:text-[11px]">
                      {activeMeta.eyebrow}
                    </p>
                    <h2 className="font-display mt-0.5 text-xl font-semibold tracking-tight text-[#141A16] sm:text-2xl [text-wrap:balance]">
                      {activeMeta.title}
                    </h2>
                    <p className="mt-0.5 hidden text-xs text-[#5C665E] sm:block [text-wrap:pretty]">
                      {activeMeta.subtitle}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Cerrar panel administrativo"
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#1B2620]/12 bg-[#FAF8F3] text-[#4A554D] transition-[background-color,color,transform] duration-150 hover:bg-[#141A16] hover:text-[#FAF8F3] active:scale-95 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Mobile & Tablet Single-Row Scrollable Tab Rail */}
                <div className="no-scrollbar mt-3 flex gap-1.5 overflow-x-auto rounded-2xl bg-[#EFE9DC] p-1 lg:hidden">
                  {navItems.map((item) => {
                    const active = activeTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`admin-tab-mobile-${item.id}`}
                        onClick={() => setActiveTab(item.id)}
                        className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#141A16] text-[#FAF8F3] shadow-xs'
                            : 'text-[#4A554D] hover:text-[#141A16]'
                        }`}
                      >
                        {item.label} ({item.count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Scrollable CRUD Canvas (includes KPI strip so mobile retains generous vertical scroll room) */}
              <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-7 sm:py-5">
                {/* Compact Executive KPI Strip */}
                <div className="mb-4 grid grid-cols-2 gap-2 sm:mb-5 sm:grid-cols-4 sm:gap-2.5">
                  <div className="flex items-center gap-2.5 rounded-2xl border border-[#1B2620]/8 bg-white px-3 py-2.5 sm:gap-3 sm:px-3.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#C97A16]/15 text-[#A55F0A]">
                      <Clock className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-medium text-[#5C665E]">Por confirmar</p>
                      <p className="font-display text-lg font-semibold leading-tight text-[#141A16] tabular-nums">
                        {pendingCount}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-2xl border border-[#1B2620]/8 bg-white px-3 py-2.5 sm:gap-3 sm:px-3.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#2F6B4F]/15 text-[#2F6B4F]">
                      <CheckCircle2 className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-medium text-[#5C665E]">Confirmados</p>
                      <p className="font-display text-lg font-semibold leading-tight text-[#141A16] tabular-nums">
                        {confirmedCount}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-2xl border border-[#1B2620]/8 bg-white px-3 py-2.5 sm:gap-3 sm:px-3.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#141A16]/8 text-[#141A16]">
                      <UtensilsCrossed className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-medium text-[#5C665E]">Platos activos</p>
                      <p className="font-display text-lg font-semibold leading-tight text-[#141A16] tabular-nums">
                        {dishes.length}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 rounded-2xl border border-[#1B2620]/8 bg-white px-3 py-2.5 sm:gap-3 sm:px-3.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#2F6B4F]/12 text-[#2F6B4F]">
                      <TrendingUp className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-medium text-[#5C665E]">Ventas activas</p>
                      <p className="truncate font-display text-base font-semibold leading-tight text-[#141A16] tabular-nums">
                        {formatCop(confirmedRevenue)}
                      </p>
                    </div>
                  </div>
                </div>
                {activeTab === 'orders' && (
                  <AdminOrdersTab
                    orders={orders}
                    dishes={dishes}
                    onCreateOrder={onCreateOrder}
                    onConfirmOrder={onConfirmOrder}
                    onRejectOrder={onRejectOrder}
                    onUpdateOrder={onUpdateOrder}
                    onDeleteOrder={onDeleteOrder}
                  />
                )}

                {activeTab === 'reservations' && (
                  <AdminReservationsTab
                    reservations={reservations}
                    onUpdateStatus={onUpdateReservationStatus}
                    onDeleteReservation={onDeleteReservation}
                  />
                )}

                {activeTab === 'dishes' && (
                  <AdminDishesTab
                    dishes={dishes}
                    onCreateDish={onCreateDish}
                    onUpdateDish={onUpdateDish}
                    onDeleteDish={onDeleteDish}
                    onResetCatalog={onResetCatalog}
                  />
                )}

                {activeTab === 'users' && (
                  <AdminUsersTab
                    users={users}
                    onCreateUser={onCreateUser}
                    onUpdateUser={onUpdateUser}
                    onDeleteUser={onDeleteUser}
                  />
                )}

                {activeTab === 'marketing' && (
                  <AdminMarketingTab
                    brand={brand}
                    banners={banners}
                    onUpdateBrand={onUpdateBrand}
                    onResetBrand={onResetBrand}
                    onCreateBanner={onCreateBanner}
                    onUpdateBanner={onUpdateBanner}
                    onToggleBannerActive={onToggleBannerActive}
                    onDeleteBanner={onDeleteBanner}
                    onResetBanners={onResetBanners}
                  />
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
