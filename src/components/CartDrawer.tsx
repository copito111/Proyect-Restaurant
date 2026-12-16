import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  CheckCircle2,
  Flame,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Tag,
  Trash2,
  Truck,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import type { CartItem, Dish, OrderMode, SubmittedOrder } from '../types/restaurant';
import {
  calculateCartSummary,
  evaluatePromoCode,
  formatCop,
  getPairingSuggestions,
} from '../utils/menu';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface CartDrawerProps {
  readonly open: boolean;
  readonly items: readonly CartItem[];
  readonly catalog?: readonly Dish[];
  readonly defaultCustomerName?: string;
  readonly customerEmail?: string;
  readonly onClose: () => void;
  readonly onQuickAdd?: (dish: Dish, note?: string) => void;
  readonly onUpdateQuantity: (dishId: string, note: string, delta: number) => void;
  readonly onRemoveItem: (dishId: string, note: string) => void;
  readonly onClearCart: () => void;
  readonly onOrderSubmitted?: (order: SubmittedOrder) => void;
}

const TIP_OPTIONS = [0, 5, 10, 15] as const;

export function CartDrawer({
  open,
  items,
  catalog = [],
  defaultCustomerName = '',
  customerEmail,
  onClose,
  onQuickAdd,
  onUpdateQuantity,
  onRemoveItem,
  onClearCart,
  onOrderSubmitted,
}: CartDrawerProps) {
  const [mode, setMode] = useState<OrderMode>('mesa');
  const [tipPercent, setTipPercent] = useState<number>(10);
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState('');
  const [customerName, setCustomerName] = useState(defaultCustomerName);
  const [tableOrAddress, setTableOrAddress] = useState('');
  const [formErrors, setFormErrors] = useState<{
    name?: string;
    destination?: string;
  }>({});
  const [lastRemoved, setLastRemoved] = useState<CartItem | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<SubmittedOrder | null>(null);
  const drawerRef = useRef<HTMLElement | null>(null);

  const handleClose = useCallback(() => {
    if (submittedOrder) {
      setSubmittedOrder(null);
      setTableOrAddress('');
      setPromoInput('');
      setAppliedPromo('');
    }
    setFormErrors({});
    setLastRemoved(null);
    onClose();
  }, [onClose, submittedOrder]);

  useEscapeKey(open, handleClose, drawerRef);

  useEffect(() => {
    if (open && defaultCustomerName && !customerName.trim()) {
      setCustomerName(defaultCustomerName);
    }
  }, [open, defaultCustomerName, customerName]);

  useEffect(() => {
    if (items.length > 0 && submittedOrder) {
      setSubmittedOrder(null);
    }
  }, [items.length, submittedOrder]);

  const summary = calculateCartSummary(items, mode, tipPercent, appliedPromo);
  const promoFeedback = appliedPromo
    ? evaluatePromoCode(appliedPromo, summary.subtotal)
    : null;
  const pairingSuggestions = getPairingSuggestions(catalog, items);

  const handleApplyPromo = (codeOverride?: string) => {
    const candidate = (codeOverride ?? promoInput).trim().toUpperCase();
    setPromoInput(candidate);
    setAppliedPromo(candidate);
  };

  const handleRemoveWithUndo = (item: CartItem) => {
    setLastRemoved(item);
    onRemoveItem(item.dish.id, item.note);
  };

  const handleUndoRemove = () => {
    if (!lastRemoved) return;
    if (onQuickAdd) {
      for (let i = 0; i < lastRemoved.quantity; i++) {
        onQuickAdd(lastRemoved.dish, lastRemoved.note);
      }
    }
    setLastRemoved(null);
  };

  const handleCheckout = (event: React.FormEvent) => {
    event.preventDefault();
    if (items.length === 0) return;

    const trimmedName = customerName.trim();
    const trimmedDest = tableOrAddress.trim();
    const nextErrors: { name?: string; destination?: string } = {};

    if (trimmedName.length < 2) {
      nextErrors.name = 'Ingresa tu nombre completo (mínimo 2 caracteres).';
    }
    if (trimmedDest.length < 2) {
      nextErrors.destination =
        mode === 'mesa'
          ? 'Indica el número o nombre de tu mesa.'
          : 'Ingresa una dirección de entrega válida en Neiva.';
    }

    if (nextErrors.name || nextErrors.destination) {
      setFormErrors(nextErrors);
      return;
    }
    setFormErrors({});

    const code = `BO-${Math.floor(1000 + Math.random() * 9000)}`;
    const order: SubmittedOrder = {
      code,
      mode,
      tableOrAddress: trimmedDest,
      customerName: trimmedName,
      customerEmail,
      items: [...items],
      subtotal: summary.subtotal,
      tip: summary.tip,
      deliveryFee: summary.deliveryFee,
      total: summary.total,
      createdAt: new Date().toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      status: 'recibido',
      adminDecision: 'pendiente',
    };
    setSubmittedOrder(order);
    setLastRemoved(null);
    onOrderSubmitted?.(order);
    onClearCart();
  };

  const handleResetAfterOrder = () => {
    setSubmittedOrder(null);
    setCustomerName(defaultCustomerName);
    setTableOrAddress('');
    setPromoInput('');
    setAppliedPromo('');
    setFormErrors({});
    onClose();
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
          className="fixed inset-0 z-50 flex justify-end bg-[#141A16]/70 backdrop-blur-sm"
        >
          <motion.aside
            ref={drawerRef}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ duration: 0.32, ease: [0.32, 0.72, 0, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-label="Panel del carrito"
            aria-modal="true"
            tabIndex={-1}
            className="flex h-full w-full max-w-md flex-col bg-[#FAF8F3] text-[#1B2620] shadow-2xl"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-[#1B2620]/10 bg-[#141A16] px-6 py-4 text-[#FAF8F3]">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="h-5 w-5 text-[#E5A243]" aria-hidden="true" />
                <div>
                  <h2 className="font-display text-lg font-semibold leading-none">
                    Tu pedido
                  </h2>
                  <p className="mt-1 text-xs text-[#B8C2BA] tabular-nums">
                    {summary.totalItems}{' '}
                    {summary.totalItems === 1 ? 'plato seleccionado' : 'platos seleccionados'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Cerrar carrito"
                className="flex h-10 w-10 items-center justify-center rounded-full text-[#C6CFC8] transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto overscroll-contain px-6 py-5">
              {submittedOrder ? (
                <div className="rounded-2xl border border-[#2F6B4F]/25 bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-3 text-[#2F6B4F]">
                    <CheckCircle2 className="h-7 w-7 shrink-0" aria-hidden="true" />
                    <div>
                      <p className="text-xs font-semibold">Comanda registrada</p>
                      <h3 className="font-display text-2xl font-semibold text-[#141A16]">
                        Orden {submittedOrder.code}
                      </h3>
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-[#4C564E] break-words">
                    Gracias, <strong className="text-[#141A16]">{submittedOrder.customerName}</strong>.
                    Tu orden ({submittedOrder.mode === 'mesa' ? `Mesa: ${submittedOrder.tableOrAddress}` : `Domicilio: ${submittedOrder.tableOrAddress}`})
                    entró a las {submittedOrder.createdAt}.
                  </p>

                  <div className="mt-4 flex items-center gap-2 rounded-xl bg-[#F2ECE0] px-3.5 py-2.5 text-xs font-medium text-[#141A16]">
                    <Flame className="h-4 w-4 shrink-0 text-[#C97A16]" aria-hidden="true" />
                    Estado actual: Recibido · Pendiente de confirmación en cocina
                  </div>

                  <ul className="mt-4 space-y-2 border-t border-[#1B2620]/10 pt-3 text-sm">
                    {submittedOrder.items.map((item) => (
                      <li
                        key={`${item.dish.id}-${item.note}`}
                        className="flex items-start justify-between gap-2"
                      >
                        <div className="min-w-0 text-[#3C473F]">
                          <span>
                            {item.quantity}x {item.dish.name}
                          </span>
                          {item.note && (
                            <p className="text-xs text-[#A55F0A] break-words">
                              Nota: {item.note}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 font-semibold text-[#141A16] tabular-nums">
                          {formatCop(item.dish.priceCop * item.quantity)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <dl className="mt-4 space-y-1 border-t border-[#1B2620]/10 pt-3 text-xs text-[#5C665E]">
                    <div className="flex justify-between">
                      <dt>Subtotal</dt>
                      <dd className="tabular-nums">{formatCop(submittedOrder.subtotal)}</dd>
                    </div>
                    {submittedOrder.deliveryFee > 0 && (
                      <div className="flex justify-between">
                        <dt>Domicilio</dt>
                        <dd className="tabular-nums">{formatCop(submittedOrder.deliveryFee)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <dt>Propina</dt>
                      <dd className="tabular-nums">{formatCop(submittedOrder.tip)}</dd>
                    </div>
                    <div className="flex justify-between pt-1.5 text-base font-bold text-[#141A16]">
                      <dt>Total confirmado</dt>
                      <dd className="tabular-nums">{formatCop(submittedOrder.total)}</dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={handleResetAfterOrder}
                    className="mt-5 min-h-11 w-full rounded-full bg-[#141A16] py-3 text-sm font-semibold text-[#FAF8F3] transition-colors hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
                  >
                    Volver a la carta
                  </button>
                </div>
              ) : items.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#F2ECE0] text-[#C97A16]">
                    <ShoppingBag className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <p className="font-display mt-4 text-2xl font-medium text-[#141A16]">
                    Tu pedido está vacío
                  </p>
                  <p className="mt-2 max-w-xs text-sm text-[#5C665E]">
                    Elige cualquier plato de nuestra carta al fuego de roble para empezar tu orden.
                  </p>
                  {lastRemoved && onQuickAdd && (
                    <button
                      type="button"
                      onClick={handleUndoRemove}
                      className="mt-4 inline-flex min-h-10 items-center gap-1.5 rounded-full border border-[#1B2620]/15 bg-white px-4 py-2 text-xs font-semibold text-[#141A16] hover:border-[#C97A16] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Deshacer ({lastRemoved.dish.name})
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Undo removed item banner */}
                  {lastRemoved && onQuickAdd && (
                    <div
                      role="status"
                      className="flex items-center justify-between gap-2 rounded-xl border border-[#C97A16]/30 bg-[#F2ECE0] px-3.5 py-2.5 text-xs text-[#141A16]"
                    >
                      <span className="truncate">
                        Quitaste <strong>{lastRemoved.dish.name}</strong>
                      </span>
                      <button
                        type="button"
                        onClick={handleUndoRemove}
                        className="inline-flex shrink-0 items-center gap-1 font-semibold text-[#A55F0A] hover:underline cursor-pointer"
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        Deshacer
                      </button>
                    </div>
                  )}

                  {/* Mode toggle */}
                  <div className="grid grid-cols-2 gap-2 rounded-xl bg-[#F2ECE0] p-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('mesa');
                        setFormErrors((prev) => ({ ...prev, destination: undefined }));
                      }}
                      aria-pressed={mode === 'mesa'}
                      className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        mode === 'mesa'
                          ? 'bg-[#141A16] text-[#FAF8F3] shadow-sm'
                          : 'text-[#4A554D] hover:text-[#141A16]'
                      }`}
                    >
                      <UtensilsCrossed className="h-3.5 w-3.5" aria-hidden="true" />
                      En mesa
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('domicilio');
                        setFormErrors((prev) => ({ ...prev, destination: undefined }));
                      }}
                      aria-pressed={mode === 'domicilio'}
                      className={`inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        mode === 'domicilio'
                          ? 'bg-[#141A16] text-[#FAF8F3] shadow-sm'
                          : 'text-[#4A554D] hover:text-[#141A16]'
                      }`}
                    >
                      <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                      Domicilio
                    </button>
                  </div>

                  {mode === 'domicilio' && (
                    <p className="rounded-xl bg-[#F2ECE0]/70 px-3 py-2 text-xs text-[#4C564E]">
                      Cobertura en zona urbana de Neiva · Entrega estimada 35–45 min.
                    </p>
                  )}

                  {/* Items list */}
                  <ul className="space-y-3">
                    {items.map((item) => (
                      <li
                        key={`${item.dish.id}-${item.note}`}
                        className="flex gap-3 rounded-2xl border border-[#1B2620]/10 bg-white p-3 shadow-xs"
                      >
                        <img
                          src={item.dish.image}
                          alt={item.dish.name}
                          width={72}
                          height={72}
                          decoding="async"
                          className="h-18 w-18 shrink-0 rounded-xl object-cover"
                        />
                        <div className="flex min-w-0 flex-1 flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-display text-base font-semibold leading-tight text-[#141A16] break-words">
                                {item.dish.name}
                              </p>
                              {item.note && (
                                <p className="mt-0.5 text-xs text-[#A55F0A] break-words">
                                  Nota: {item.note}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveWithUndo(item)}
                              aria-label={`Quitar ${item.dish.name}`}
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#5C665E] transition-colors hover:bg-red-50 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="mt-2 flex items-center justify-between">
                            <span className="text-sm font-bold text-[#141A16] tabular-nums">
                              {formatCop(item.dish.priceCop * item.quantity)}
                            </span>

                            <div className="inline-flex items-center gap-1 rounded-full bg-[#F2ECE0] p-1">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQuantity(item.dish.id, item.note, -1)
                                }
                                aria-label={`Disminuir cantidad de ${item.dish.name}`}
                                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#141A16] shadow-xs hover:bg-[#141A16] hover:text-white cursor-pointer"
                              >
                                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <span className="min-w-6 text-center text-xs font-bold tabular-nums">
                                {item.quantity}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateQuantity(item.dish.id, item.note, 1)
                                }
                                aria-label={`Aumentar cantidad de ${item.dish.name}`}
                                className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#141A16] shadow-xs hover:bg-[#141A16] hover:text-white cursor-pointer"
                              >
                                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </div>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {/* Smart pairing upsells */}
                  {onQuickAdd && pairingSuggestions.length > 0 && (
                    <div className="rounded-2xl border border-[#C97A16]/25 bg-[#F2ECE0]/70 p-3.5">
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141A16]">
                        <Sparkles className="h-3.5 w-3.5 text-[#C97A16]" aria-hidden="true" />
                        Completa tu experiencia
                      </p>
                      <div className="mt-2.5 space-y-2">
                        {pairingSuggestions.map((dish) => (
                          <div
                            key={dish.id}
                            className="flex items-center justify-between gap-2.5 rounded-xl bg-white p-2 shadow-xs"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <img
                                src={dish.image}
                                alt={dish.name}
                                width={40}
                                height={40}
                                decoding="async"
                                className="h-10 w-10 shrink-0 rounded-lg object-cover"
                              />
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-[#141A16]">
                                  {dish.name}
                                </p>
                                <p className="text-[11px] text-[#5C665E] tabular-nums">
                                  {formatCop(dish.priceCop)}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => onQuickAdd(dish)}
                              className="min-h-9 shrink-0 rounded-full bg-[#141A16] px-3 py-1.5 text-[11px] font-semibold text-[#FAF8F3] hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
                            >
                              + Agregar
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Promo code */}
                  <div className="rounded-2xl border border-[#1B2620]/10 bg-white p-4">
                    <label
                      htmlFor="cart-promo-input"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141A16]"
                    >
                      <Tag className="h-3.5 w-3.5 text-[#C97A16]" aria-hidden="true" />
                      Código promocional
                    </label>
                    <div className="mt-2 flex gap-2">
                      <input
                        id="cart-promo-input"
                        type="text"
                        value={promoInput}
                        onChange={(e) => setPromoInput(e.target.value)}
                        placeholder="Ej: BRASA10 o CHEF15"
                        className="min-h-10 flex-1 rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 py-2 text-xs uppercase tracking-wide text-[#141A16] placeholder:normal-case placeholder:text-[#5C665E] focus:border-[#C97A16]"
                      />
                      <button
                        type="button"
                        onClick={() => handleApplyPromo()}
                        className="min-h-10 rounded-xl bg-[#141A16] px-3.5 py-2 text-xs font-semibold text-[#FAF8F3] hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
                      >
                        Aplicar
                      </button>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleApplyPromo('BRASA10')}
                        className="min-h-8 rounded-full bg-[#F2ECE0] px-2.5 py-1 text-[11px] font-medium text-[#3C473F] hover:bg-[#E7DEC9] cursor-pointer"
                      >
                        BRASA10 (-10%)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleApplyPromo('CHEF15')}
                        className="min-h-8 rounded-full bg-[#F2ECE0] px-2.5 py-1 text-[11px] font-medium text-[#3C473F] hover:bg-[#E7DEC9] cursor-pointer"
                      >
                        CHEF15 (-15% desde $100k)
                      </button>
                    </div>
                    {promoFeedback && promoFeedback.message && (
                      <p
                        role="status"
                        className={`mt-2 text-xs font-medium ${
                          promoFeedback.valid ? 'text-[#2F6B4F]' : 'text-[#A55F0A]'
                        }`}
                      >
                        {promoFeedback.message}
                      </p>
                    )}
                  </div>

                  {/* Tip selector */}
                  <div className="rounded-2xl border border-[#1B2620]/10 bg-white p-4">
                    <p className="text-xs font-semibold text-[#141A16]">
                      Propina voluntaria para el equipo
                    </p>
                    <div className="mt-2.5 grid grid-cols-4 gap-2">
                      {TIP_OPTIONS.map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setTipPercent(pct)}
                          aria-pressed={tipPercent === pct}
                          className={`min-h-10 rounded-lg py-1.5 text-xs font-semibold transition-colors tabular-nums cursor-pointer ${
                            tipPercent === pct
                              ? 'bg-[#C97A16] text-[#141A16]'
                              : 'bg-[#F2ECE0] text-[#3F4A42] hover:bg-[#E7DEC9]'
                          }`}
                        >
                          {pct}%
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Checkout form */}
                  <form id="checkout-form" onSubmit={handleCheckout} noValidate className="space-y-3">
                    <div>
                      <label
                        htmlFor="checkout-name"
                        className="block text-xs font-semibold text-[#141A16]"
                      >
                        Tu nombre
                      </label>
                      <input
                        id="checkout-name"
                        name="customerName"
                        type="text"
                        required
                        autoComplete="name"
                        value={customerName}
                        onChange={(e) => {
                          setCustomerName(e.target.value);
                          if (formErrors.name) {
                            setFormErrors((prev) => ({ ...prev, name: undefined }));
                          }
                        }}
                        aria-invalid={Boolean(formErrors.name)}
                        placeholder="Ej: Laura Gómez"
                        className="mt-1 min-h-11 w-full rounded-xl border border-[#1B2620]/15 bg-white px-3.5 py-2.5 text-sm text-[#141A16] placeholder:text-[#5C665E] focus:border-[#C97A16]"
                      />
                      {formErrors.name && (
                        <p
                          role="alert"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-red-700"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {formErrors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="checkout-destination"
                        className="block text-xs font-semibold text-[#141A16]"
                      >
                        {mode === 'mesa' ? 'Número de mesa' : 'Dirección de entrega'}
                      </label>
                      <input
                        id="checkout-destination"
                        name="tableOrAddress"
                        type="text"
                        required
                        autoComplete={mode === 'domicilio' ? 'street-address' : 'off'}
                        value={tableOrAddress}
                        onChange={(e) => {
                          setTableOrAddress(e.target.value);
                          if (formErrors.destination) {
                            setFormErrors((prev) => ({ ...prev, destination: undefined }));
                          }
                        }}
                        aria-invalid={Boolean(formErrors.destination)}
                        placeholder={
                          mode === 'mesa'
                            ? 'Número de mesa (ej: Mesa 7)'
                            : 'Dirección de entrega en Neiva'
                        }
                        className="mt-1 min-h-11 w-full rounded-xl border border-[#1B2620]/15 bg-white px-3.5 py-2.5 text-sm text-[#141A16] placeholder:text-[#5C665E] focus:border-[#C97A16]"
                      />
                      {formErrors.destination && (
                        <p
                          role="alert"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-red-700"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {formErrors.destination}
                        </p>
                      )}
                    </div>
                  </form>
                </div>
              )}
            </div>

            {/* Footer totals */}
            {!submittedOrder && items.length > 0 && (
              <div className="border-t border-[#1B2620]/10 bg-white px-6 py-4">
                <dl className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-[#5C665E]">
                    <dt>Subtotal</dt>
                    <dd className="tabular-nums">{formatCop(summary.subtotal)}</dd>
                  </div>
                  {summary.discount > 0 && (
                    <div className="flex justify-between font-medium text-[#2F6B4F]">
                      <dt>{summary.discountLabel ?? 'Descuento'}</dt>
                      <dd className="tabular-nums">- {formatCop(summary.discount)}</dd>
                    </div>
                  )}
                  {summary.deliveryFee > 0 && (
                    <div className="flex justify-between text-[#5C665E]">
                      <dt>Domicilio</dt>
                      <dd className="tabular-nums">{formatCop(summary.deliveryFee)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between text-[#5C665E]">
                    <dt>Propina ({tipPercent}%)</dt>
                    <dd className="tabular-nums">{formatCop(summary.tip)}</dd>
                  </div>
                  <div className="flex justify-between border-t border-[#1B2620]/10 pt-2 text-base font-bold text-[#141A16]">
                    <dt>Total</dt>
                    <dd className="tabular-nums">{formatCop(summary.total)}</dd>
                  </div>
                </dl>

                <button
                  type="submit"
                  form="checkout-form"
                  className="mt-4 min-h-11 w-full rounded-full bg-[#C97A16] py-3.5 text-sm font-semibold text-[#141A16] shadow-md transition-colors hover:bg-[#DDA03A] tabular-nums cursor-pointer"
                >
                  Confirmar pedido · {formatCop(summary.total)}
                </button>
              </div>
            )}
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
