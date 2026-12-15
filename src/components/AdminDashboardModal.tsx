import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ClipboardList,
  ShieldCheck,
  Trash2,
  Users,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type {
  Dish,
  DishInput,
  PublicUser,
  SubmittedOrder,
} from '../types/restaurant';
import type { OrderUpdatePatch } from '../hooks/useOrderHistory';
import type { AuthActionResult } from '../hooks/useAuth';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { formatCop } from '../utils/menu';
import { AdminOrdersTab } from './AdminOrdersTab';
import { AdminDishesTab } from './AdminDishesTab';

interface AdminDashboardModalProps {
  readonly open: boolean;
  readonly orders: readonly SubmittedOrder[];
  readonly dishes: readonly Dish[];
  readonly users: readonly PublicUser[];
  readonly onClose: () => void;
  readonly onCreateOrder: (order: SubmittedOrder) => void;
  readonly onConfirmOrder: (code: string, adminNote?: string) => void;
  readonly onRejectOrder: (code: string, adminNote?: string) => void;
  readonly onUpdateOrder: (code: string, patch: OrderUpdatePatch) => void;
  readonly onDeleteOrder: (code: string) => void;
  readonly onCreateDish: (input: DishInput) => void;
  readonly onUpdateDish: (dishId: string, input: DishInput) => void;
  readonly onDeleteDish: (dishId: string) => void;
  readonly onResetCatalog: () => void;
  readonly onDeleteUser: (userId: string) => AuthActionResult;
}

type AdminTab = 'orders' | 'dishes' | 'users';

export function AdminDashboardModal({
  open,
  orders,
  dishes,
  users,
  onClose,
  onCreateOrder,
  onConfirmOrder,
  onRejectOrder,
  onUpdateOrder,
  onDeleteOrder,
  onCreateDish,
  onUpdateDish,
  onDeleteDish,
  onResetCatalog,
  onDeleteUser,
}: AdminDashboardModalProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [userNotice, setUserNotice] = useState<string | null>(null);

  useEscapeKey(open, onClose);

  const pendingCount = orders.filter(
    (o) => (o.adminDecision ?? 'pendiente') === 'pendiente',
  ).length;
  const confirmedCount = orders.filter(
    (o) => o.adminDecision === 'confirmado',
  ).length;
  const confirmedRevenue = orders
    .filter((o) => o.adminDecision !== 'rechazado')
    .reduce((sum, o) => sum + o.total, 0);

  const handleRemoveUser = (userId: string) => {
    const res = onDeleteUser(userId);
    setUserNotice(res.ok ? 'Cuenta eliminada correctamente.' : res.error ?? null);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141A16]/80 p-3 sm:p-5 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ type: 'spring', stiffness: 360, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Panel administrativo CRUD"
            data-testid="admin-dashboard-modal"
            className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl bg-[#FAF8F3] text-[#1B2620] shadow-2xl"
          >
            {/* Header */}
            <div className="bg-[#141A16] px-6 py-5 text-[#FAF8F3]">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#C97A16]/20 text-[#E5A243] ring-1 ring-[#C97A16]/50">
                    <ShieldCheck className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-display text-2xl font-semibold leading-none">
                      Panel Admin · Gestión CRUD
                    </h2>
                    <p className="mt-1 text-xs text-[#A8B2AA]">
                      Acepta y confirma pedidos, administra la carta y gestiona cuentas
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar panel administrativo"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#B8C2BA] hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* KPI Strip */}
              <div className="mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                  <p className="text-[11px] text-[#A8B2AA]">Por confirmar</p>
                  <p className="font-display mt-0.5 text-2xl font-semibold text-[#E5A243]">
                    {pendingCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                  <p className="text-[11px] text-[#A8B2AA]">Confirmados</p>
                  <p className="font-display mt-0.5 text-2xl font-semibold text-[#98D9B6]">
                    {confirmedCount}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                  <p className="text-[11px] text-[#A8B2AA]">Platos activos</p>
                  <p className="font-display mt-0.5 text-2xl font-semibold text-[#FAF8F3]">
                    {dishes.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 px-3.5 py-2.5">
                  <p className="text-[11px] text-[#A8B2AA]">Ventas activas</p>
                  <p className="font-display mt-0.5 text-xl font-semibold text-[#FAF8F3]">
                    {formatCop(confirmedRevenue)}
                  </p>
                </div>
              </div>

              {/* Tabs */}
              <div className="mt-4 flex flex-wrap gap-2">
                <button
                  type="button"
                  data-testid="admin-tab-orders"
                  onClick={() => setActiveTab('orders')}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === 'orders'
                      ? 'bg-[#C97A16] text-[#141A16]'
                      : 'bg-white/10 text-[#D6DDD8] hover:bg-white/15'
                  }`}
                >
                  <ClipboardList className="h-3.5 w-3.5" />
                  Pedidos ({orders.length})
                </button>
                <button
                  type="button"
                  data-testid="admin-tab-dishes"
                  onClick={() => setActiveTab('dishes')}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === 'dishes'
                      ? 'bg-[#C97A16] text-[#141A16]'
                      : 'bg-white/10 text-[#D6DDD8] hover:bg-white/15'
                  }`}
                >
                  <UtensilsCrossed className="h-3.5 w-3.5" />
                  Productos CRUD ({dishes.length})
                </button>
                <button
                  type="button"
                  data-testid="admin-tab-users"
                  onClick={() => setActiveTab('users')}
                  className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    activeTab === 'users'
                      ? 'bg-[#C97A16] text-[#141A16]'
                      : 'bg-white/10 text-[#D6DDD8] hover:bg-white/15'
                  }`}
                >
                  <Users className="h-3.5 w-3.5" />
                  Cuentas ({users.length})
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-5 sm:p-6">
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
                <div className="space-y-3">
                  {userNotice && (
                    <p className="rounded-xl border border-[#2F6B4F]/25 bg-[#2F6B4F]/10 px-4 py-2 text-xs font-medium text-[#2F6B4F]">
                      {userNotice}
                    </p>
                  )}
                  <ul className="grid gap-3 sm:grid-cols-2">
                    {users.map((account) => (
                      <li
                        key={account.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-[#1B2620]/10 bg-white p-4 shadow-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate font-semibold text-sm text-[#141A16]">
                              {account.name}
                            </p>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                                account.role === 'admin'
                                  ? 'bg-[#141A16] text-[#E5A243]'
                                  : 'bg-[#2F6B4F]/15 text-[#2F6B4F]'
                              }`}
                            >
                              {account.role === 'admin' ? 'Admin' : 'Cliente'}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate text-xs text-[#5C665E]">
                            {account.email}
                          </p>
                          <p className="mt-0.5 text-[11px] text-[#89928B]">
                            Alta: {account.createdAt}
                          </p>
                        </div>
                        {account.role !== 'admin' && (
                          <button
                            type="button"
                            onClick={() => handleRemoveUser(account.id)}
                            aria-label={`Eliminar cuenta ${account.email}`}
                            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
