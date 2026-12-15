import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  Flame,
  Receipt,
  X,
} from 'lucide-react';
import type { KitchenStatus, SubmittedOrder } from '../types/restaurant';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { formatCop } from '../utils/menu';

interface OrdersModalProps {
  readonly open: boolean;
  readonly orders: readonly SubmittedOrder[];
  readonly onClose: () => void;
  readonly onUpdateStatus: (code: string, status: KitchenStatus) => void;
}

const KITCHEN_STEPS: readonly {
  status: KitchenStatus;
  label: string;
  description: string;
}[] = [
  {
    status: 'recibido',
    label: 'Recibido',
    description: 'Comanda ingresada en cocina',
  },
  {
    status: 'en_brasas',
    label: 'En brasas',
    description: 'Preparando al fuego vivo',
  },
  {
    status: 'listo',
    label: 'Listo',
    description: 'Listo para servir o despachar',
  },
];

export function OrdersModal({
  open,
  orders,
  onClose,
  onUpdateStatus,
}: OrdersModalProps) {
  useEscapeKey(open, onClose);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141A16]/75 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Mis pedidos recientes"
            className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-[#FAF8F3] text-[#1B2620] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between bg-[#141A16] px-6 py-4 text-[#FAF8F3]">
              <div className="flex items-center gap-2.5">
                <Receipt className="h-5 w-5 text-[#E5A243]" />
                <div>
                  <h2 className="font-display text-xl font-semibold leading-none">
                    Mis pedidos
                  </h2>
                  <p className="mt-1 text-xs text-[#A8B2AA]">
                    {orders.length}{' '}
                    {orders.length === 1
                      ? 'pedido registrado'
                      : 'pedidos registrados'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar mis pedidos"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#B8C2BA] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">
              {orders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#1B2620]/20 bg-[#F2ECE0]/60 px-6 py-12 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#C97A16] shadow-xs">
                    <ClipboardList className="h-6 w-6" />
                  </div>
                  <p className="font-display mt-4 text-2xl font-medium text-[#141A16]">
                    Aún no tienes pedidos confirmados
                  </p>
                  <p className="mt-2 text-sm text-[#5C665E]">
                    Cuando confirmes una orden en tu carrito, podrás seguir su
                    estado en cocina desde aquí.
                  </p>
                </div>
              ) : (
                <ul className="space-y-4">
                  {orders.map((order) => {
                    const activeStepIdx = Math.max(
                      0,
                      KITCHEN_STEPS.findIndex((s) => s.status === order.status),
                    );
                    const progressPct =
                      (activeStepIdx / (KITCHEN_STEPS.length - 1)) * 100;

                    return (
                      <li
                        key={order.code}
                        data-testid={`order-card-${order.code}`}
                        className="rounded-2xl border border-[#1B2620]/10 bg-white p-5 shadow-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#1B2620]/10 pb-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-xl font-semibold text-[#141A16]">
                                {order.code}
                              </span>
                              <span className="rounded-full bg-[#F2ECE0] px-2.5 py-0.5 text-xs font-medium text-[#3C473F]">
                                {order.mode === 'mesa'
                                  ? `En mesa · ${order.tableOrAddress}`
                                  : `Domicilio · ${order.tableOrAddress}`}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                                  order.adminDecision === 'confirmado'
                                    ? 'bg-[#2F6B4F]/15 text-[#2F6B4F]'
                                    : order.adminDecision === 'rechazado'
                                      ? 'bg-red-100 text-red-700'
                                      : 'bg-[#C97A16]/15 text-[#A55F0A]'
                                }`}
                              >
                                {order.adminDecision === 'confirmado'
                                  ? 'Confirmado por Admin'
                                  : order.adminDecision === 'rechazado'
                                    ? 'Rechazado'
                                    : 'Pendiente de confirmación'}
                              </span>
                            </div>
                            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#5C665E]">
                              <Clock className="h-3.5 w-3.5 text-[#C97A16]" />
                              {order.createdAt} · {order.customerName}
                            </p>
                            {order.adminNote && (
                              <p className="mt-1 text-xs font-medium text-[#2F6B4F]">
                                Nota: {order.adminNote}
                              </p>
                            )}
                          </div>

                          <div className="text-right">
                            <span className="block text-xs text-[#5C665E]">
                              Total
                            </span>
                            <span className="text-lg font-bold text-[#141A16]">
                              {formatCop(order.total)}
                            </span>
                          </div>
                        </div>

                        {/* Items */}
                        <ul className="mt-3 space-y-1.5 text-sm">
                          {order.items.map((item) => (
                            <li
                              key={`${order.code}-${item.dish.id}-${item.note}`}
                              className="flex items-center justify-between text-[#3C473F]"
                            >
                              <span>
                                {item.quantity}x {item.dish.name}
                              </span>
                              <span className="font-medium text-[#141A16]">
                                {formatCop(item.dish.priceCop * item.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>

                        {/* Interactive Kitchen Progress Timeline */}
                        <div className="mt-4 rounded-xl bg-[#FAF8F3] p-3.5">
                          <div className="flex items-center justify-between text-xs font-semibold text-[#141A16]">
                            <span>Seguimiento en cocina</span>
                            <span className="text-[#A55F0A]">
                              {KITCHEN_STEPS[activeStepIdx].description}
                            </span>
                          </div>

                          <div className="relative mt-3">
                            <div className="absolute left-4 right-4 top-3.5 h-1 rounded-full bg-[#E5DEC9]" />
                            <motion.div
                              initial={false}
                              animate={{ width: `calc(${progressPct}% - 0px)` }}
                              transition={{
                                type: 'spring',
                                stiffness: 320,
                                damping: 28,
                              }}
                              className="absolute left-4 top-3.5 h-1 max-w-[calc(100%-2rem)] rounded-full bg-[#C97A16]"
                            />

                            <div className="relative grid grid-cols-3 gap-2">
                              {KITCHEN_STEPS.map((step, idx) => {
                                const reached = idx <= activeStepIdx;
                                const isCurrent = idx === activeStepIdx;
                                return (
                                  <button
                                    key={step.status}
                                    type="button"
                                    onClick={() =>
                                      onUpdateStatus(order.code, step.status)
                                    }
                                    aria-pressed={isCurrent}
                                    data-testid={`order-${order.code}-step-${step.status}`}
                                    className="flex flex-col items-center gap-1.5 text-center cursor-pointer"
                                  >
                                    <span
                                      className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold transition-colors ${
                                        reached
                                          ? 'border-[#C97A16] bg-[#C97A16] text-[#141A16]'
                                          : 'border-[#D6CEB8] bg-white text-[#7D877F]'
                                      }`}
                                    >
                                      {step.status === 'listo' ? (
                                        <CheckCircle2 className="h-3.5 w-3.5" />
                                      ) : step.status === 'en_brasas' ? (
                                        <Flame className="h-3.5 w-3.5" />
                                      ) : (
                                        <Clock className="h-3.5 w-3.5" />
                                      )}
                                    </span>
                                    <span
                                      className={`text-xs font-medium ${
                                        isCurrent
                                          ? 'font-semibold text-[#141A16]'
                                          : 'text-[#5C665E]'
                                      }`}
                                    >
                                      {step.label}
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
