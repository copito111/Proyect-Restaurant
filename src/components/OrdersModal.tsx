import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  Flame,
  Printer,
  Receipt,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import type { CartItem, KitchenStatus, SubmittedOrder } from '../types/restaurant';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { formatCop } from '../utils/menu';
import {
  buildOrderShareSummary,
  printOrderReceipt,
} from '../utils/receiptExport';

interface OrdersModalProps {
  readonly open: boolean;
  readonly brandName?: string;
  readonly orders: readonly SubmittedOrder[];
  readonly onClose: () => void;
  readonly onReorder?: (items: readonly CartItem[]) => void;
  readonly onClearHistory?: () => void;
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
  brandName = 'Brasa & Olivo',
  orders,
  onClose,
  onReorder,
  onClearHistory,
}: OrdersModalProps) {
  const [confirmClear, setConfirmClear] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const handleCopySummary = (order: SubmittedOrder) => {
    const summary = buildOrderShareSummary(order, brandName);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(summary).catch(() => {});
    }
    setCopiedCode(order.code);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedCode((prev) => (prev === order.code ? null : prev));
    }, 2000);
  };

  const handleClose = () => {
    setConfirmClear(false);
    onClose();
  };

  useEscapeKey(open, handleClose, dialogRef);

  const handleClearClick = () => {
    if (!onClearHistory) return;
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    onClearHistory();
    setConfirmClear(false);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={handleClose}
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
            aria-label="Mis pedidos recientes"
            tabIndex={-1}
            className="relative flex max-h-[88dvh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl bg-[#FAF8F3] text-[#1B2620] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 bg-[#141A16] px-6 py-4 text-[#FAF8F3]">
              <div className="flex items-center gap-2.5">
                <Receipt className="h-5 w-5 text-[#E5A243]" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-xl font-semibold leading-none">
                    Mis pedidos
                  </h2>
                  <p className="mt-1 text-xs text-[#B8C2BA] tabular-nums">
                    {orders.length}{' '}
                    {orders.length === 1
                      ? 'pedido registrado'
                      : 'pedidos registrados'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {onClearHistory && orders.length > 0 && (
                  <button
                    type="button"
                    onClick={handleClearClick}
                    onBlur={() => setConfirmClear(false)}
                    data-testid="clear-orders-history-button"
                    className={`inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      confirmClear
                        ? 'bg-red-600 text-white hover:bg-red-700'
                        : 'border border-white/15 bg-white/5 text-[#D6DDD8] hover:border-[#C97A16] hover:text-[#E5A243]'
                    }`}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    {confirmClear ? 'Confirmar limpieza' : 'Limpiar historial'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Cerrar mis pedidos"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-[#B8C2BA] hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
              {orders.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-[#1B2620]/20 bg-[#F2ECE0]/60 px-6 py-12 text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-white text-[#C97A16] shadow-xs">
                    <ClipboardList className="h-6 w-6" aria-hidden="true" />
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
                    const progressRatio =
                      activeStepIdx / (KITCHEN_STEPS.length - 1);

                    return (
                      <li
                        key={order.code}
                        data-testid={`order-card-${order.code}`}
                        className="rounded-2xl border border-[#1B2620]/10 bg-white p-5 shadow-xs"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#1B2620]/10 pb-3">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display text-xl font-semibold text-[#141A16] tabular-nums">
                                {order.code}
                              </span>
                              <span className="max-w-full truncate rounded-full bg-[#F2ECE0] px-2.5 py-0.5 text-xs font-medium text-[#3C473F]">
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
                                  ? 'Confirmado por cocina'
                                  : order.adminDecision === 'rechazado'
                                    ? 'Rechazado'
                                    : 'Pendiente de confirmación'}
                              </span>
                            </div>
                            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-[#5C665E] tabular-nums">
                              <Clock className="h-3.5 w-3.5 text-[#C97A16]" aria-hidden="true" />
                              {order.createdAt} · {order.customerName}
                            </p>
                            {order.adminNote && (
                              <p className="mt-1 text-xs font-medium text-[#2F6B4F] break-words">
                                Nota de cocina: {order.adminNote}
                              </p>
                            )}
                          </div>

                          <div className="text-right">
                            <span className="block text-xs text-[#5C665E]">
                              Total
                            </span>
                            <span className="text-lg font-bold text-[#141A16] tabular-nums">
                              {formatCop(order.total)}
                            </span>
                          </div>
                        </div>

                        {/* Items */}
                        <ul className="mt-3 space-y-1.5 text-sm">
                          {order.items.map((item) => (
                            <li
                              key={`${order.code}-${item.dish.id}-${item.note}`}
                              className="flex items-start justify-between gap-2 text-[#3C473F]"
                            >
                              <div className="min-w-0">
                                <span>
                                  {item.quantity}x {item.dish.name}
                                </span>
                                {item.note && (
                                  <p className="text-xs text-[#A55F0A] break-words">
                                    Nota: {item.note}
                                  </p>
                                )}
                              </div>
                              <span className="shrink-0 font-medium text-[#141A16] tabular-nums">
                                {formatCop(item.dish.priceCop * item.quantity)}
                              </span>
                            </li>
                          ))}
                        </ul>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#1B2620]/8 pt-2.5 text-xs text-[#5C665E] tabular-nums">
                          <span>
                            Subtotal: {formatCop(order.subtotal)} · Propina:{' '}
                            {formatCop(order.tip)}
                            {order.deliveryFee > 0
                              ? ` · Domicilio: ${formatCop(order.deliveryFee)}`
                              : ''}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              data-testid={`order-receipt-${order.code}`}
                              onClick={() => printOrderReceipt(order, brandName)}
                              className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[#1B2620]/15 bg-white px-2.5 py-1 font-semibold text-[#141A16] transition-colors hover:border-[#C97A16] cursor-pointer"
                            >
                              <Printer className="h-3 w-3" aria-hidden="true" />
                              Comprobante
                            </button>
                            <button
                              type="button"
                              data-testid={`order-share-${order.code}`}
                              onClick={() => handleCopySummary(order)}
                              className="inline-flex min-h-9 items-center gap-1 rounded-full border border-[#1B2620]/15 bg-white px-2.5 py-1 font-semibold text-[#141A16] transition-colors hover:border-[#C97A16] cursor-pointer"
                            >
                              {copiedCode === order.code ? (
                                <>
                                  <Check className="h-3 w-3 text-[#2F6B4F]" aria-hidden="true" />
                                  Copiado
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3 w-3" aria-hidden="true" />
                                  Resumen
                                </>
                              )}
                            </button>
                            {onReorder && (
                              <button
                                type="button"
                                onClick={() => {
                                  onReorder(order.items);
                                  handleClose();
                                }}
                                className="inline-flex min-h-9 items-center gap-1 rounded-full bg-[#F2ECE0] px-3 py-1 font-semibold text-[#141A16] transition-colors hover:bg-[#C97A16] cursor-pointer"
                              >
                                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                                Volver a pedir
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Read-only Kitchen Progress Timeline */}
                        <div className="mt-4 rounded-xl bg-[#FAF8F3] p-3.5">
                          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[#141A16]">
                            <span>Seguimiento en cocina</span>
                            <span className="text-[#A55F0A]">
                              {KITCHEN_STEPS[activeStepIdx].description}
                            </span>
                          </div>

                          <div className="relative mt-3">
                            <div className="absolute left-6 right-6 top-3.5 h-1 rounded-full bg-[#E5DEC9]" />
                            <div className="absolute left-6 right-6 top-3.5 h-1 overflow-hidden rounded-full">
                              <motion.div
                                initial={false}
                                animate={{ scaleX: progressRatio }}
                                transition={{
                                  duration: 0.35,
                                  ease: [0.23, 1, 0.32, 1],
                                }}
                                style={{ transformOrigin: 'left' }}
                                className="h-full w-full rounded-full bg-[#C97A16]"
                              />
                            </div>

                            <ol
                              aria-label={`Progreso de la orden ${order.code}`}
                              className="relative grid grid-cols-3 gap-2"
                            >
                              {KITCHEN_STEPS.map((step, idx) => {
                                const reached = idx <= activeStepIdx;
                                const isCurrent = idx === activeStepIdx;
                                return (
                                  <li
                                    key={step.status}
                                    aria-current={isCurrent ? 'step' : undefined}
                                    data-testid={`order-${order.code}-step-${step.status}`}
                                    className="flex flex-col items-center gap-1.5 text-center"
                                  >
                                    <span
                                      className={`flex h-7 w-7 items-center justify-center rounded-full border text-xs font-bold transition-colors ${
                                        reached
                                          ? 'border-[#C97A16] bg-[#C97A16] text-[#141A16]'
                                          : 'border-[#D6CEB8] bg-white text-[#5C665E]'
                                      }`}
                                    >
                                      {step.status === 'listo' ? (
                                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                      ) : step.status === 'en_brasas' ? (
                                        <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                                      ) : (
                                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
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
                                  </li>
                                );
                              })}
                            </ol>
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
