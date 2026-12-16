import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Flame,
  Pencil,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';
import type {
  Dish,
  KitchenStatus,
  OrderDecision,
  OrderMode,
  SubmittedOrder,
} from '../types/restaurant';
import type { OrderUpdatePatch } from '../hooks/useOrderHistory';
import { formatCop } from '../utils/menu';
import { buildOrdersCsv, downloadCsvFile } from '../utils/receiptExport';

interface AdminOrdersTabProps {
  readonly orders: readonly SubmittedOrder[];
  readonly dishes: readonly Dish[];
  readonly onCreateOrder: (order: SubmittedOrder) => void;
  readonly onConfirmOrder: (code: string, adminNote?: string) => void;
  readonly onRejectOrder: (code: string, adminNote?: string) => void;
  readonly onUpdateOrder: (code: string, patch: OrderUpdatePatch) => void;
  readonly onDeleteOrder: (code: string) => void;
}

const DECISION_FILTER_OPTIONS: readonly {
  readonly value: 'all' | OrderDecision;
  readonly label: string;
}[] = [
  { value: 'all', label: 'Todos' },
  { value: 'pendiente', label: 'Pendientes' },
  { value: 'confirmado', label: 'Confirmados' },
  { value: 'rechazado', label: 'Rechazados' },
];

export function AdminOrdersTab({
  orders,
  dishes,
  onCreateOrder,
  onConfirmOrder,
  onRejectOrder,
  onUpdateOrder,
  onDeleteOrder,
}: AdminOrdersTabProps) {
  const [filter, setFilter] = useState<'all' | OrderDecision>('all');
  const [creating, setCreating] = useState(false);
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [editCustomer, setEditCustomer] = useState('');
  const [editTable, setEditTable] = useState('');
  const [editNote, setEditNote] = useState('');

  // Quick manual counter order (Create CRUD)
  const [newCustomer, setNewCustomer] = useState('');
  const [newMode, setNewMode] = useState<OrderMode>('mesa');
  const [newTable, setNewTable] = useState('Mesa 05');
  const [newDishId, setNewDishId] = useState(dishes[0]?.id ?? '');
  const [newQty, setNewQty] = useState(1);

  const visibleOrders = orders.filter((order) => {
    const decision = order.adminDecision ?? 'pendiente';
    return filter === 'all' ? true : decision === filter;
  });

  const handleStartEdit = (order: SubmittedOrder) => {
    setEditingCode(order.code);
    setEditCustomer(order.customerName);
    setEditTable(order.tableOrAddress);
    setEditNote(order.adminNote ?? '');
  };

  const handleSaveEdit = (code: string) => {
    onUpdateOrder(code, {
      customerName: editCustomer,
      tableOrAddress: editTable,
      adminNote: editNote,
    });
    setEditingCode(null);
  };

  const handleCreateQuickOrder = (event: React.FormEvent) => {
    event.preventDefault();
    const chosenDish = dishes.find((d) => d.id === newDishId) ?? dishes[0];
    if (!chosenDish) return;

    const quantity = Math.max(1, Math.min(20, newQty));
    const subtotal = chosenDish.priceCop * quantity;
    const deliveryFee = newMode === 'domicilio' ? 6000 : 0;
    const order: SubmittedOrder = {
      code: `BO-${Math.floor(1000 + Math.random() * 9000)}`,
      mode: newMode,
      tableOrAddress: newTable.trim() || 'Mesa 05',
      customerName: newCustomer.trim() || 'Cliente en barra',
      items: [{ dish: chosenDish, quantity, note: 'Ingresado por Admin' }],
      subtotal,
      tip: 0,
      deliveryFee,
      total: subtotal + deliveryFee,
      createdAt: new Date().toLocaleTimeString('es-CO', {
        hour: '2-digit',
        minute: '2-digit',
      }),
      status: 'en_brasas',
      adminDecision: 'confirmado',
      adminNote: 'Comanda creada directamente desde caja.',
    };

    onCreateOrder(order);
    setNewCustomer('');
    setNewQty(1);
    setCreating(false);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1B2620]/8 bg-white/80 p-3 shadow-xs">
        <div className="flex flex-wrap gap-1.5">
          {DECISION_FILTER_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilter(opt.value)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition-[background-color,color] duration-150 cursor-pointer ${
                filter === opt.value
                  ? 'bg-[#141A16] text-[#FAF8F3] shadow-xs'
                  : 'bg-[#F2ECE0] text-[#3C473F] hover:bg-[#E7DEC9]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {orders.length > 0 && (
            <button
              type="button"
              data-testid="admin-export-orders-csv"
              onClick={() =>
                downloadCsvFile(
                  `brasa-olivo-pedidos-${new Date().toISOString().slice(0, 10)}.csv`,
                  buildOrdersCsv(visibleOrders),
                )
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#1B2620]/15 bg-white px-3 text-xs font-semibold text-[#3C473F] transition-colors hover:border-[#C97A16] hover:text-[#141A16] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Exportar CSV
            </button>
          )}
          <button
            type="button"
            data-testid="admin-new-order-toggle"
            onClick={() => setCreating((prev) => !prev)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#141A16] px-4 text-xs font-semibold text-[#FAF8F3] shadow-xs transition-[background-color,color,transform] duration-150 hover:bg-[#C97A16] hover:text-[#141A16] active:scale-[0.98] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            {creating ? 'Cancelar comanda' : 'Nueva comanda manual'}
          </button>
        </div>
      </div>

      {/* Create manual order form */}
      {creating && (
        <form
          onSubmit={handleCreateQuickOrder}
          className="rounded-2xl border border-[#C97A16]/30 bg-white p-4 shadow-xs"
        >
          <p className="font-display text-base font-semibold text-[#141A16]">
            Registrar pedido manual (Create)
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              required
              value={newCustomer}
              onChange={(e) => setNewCustomer(e.target.value)}
              placeholder="Nombre del cliente"
              aria-label="Nombre del cliente para comanda"
              className="rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
            />
            <select
              value={newMode}
              onChange={(e) => setNewMode(e.target.value as OrderMode)}
              aria-label="Modalidad de la comanda"
              className="rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
            >
              <option value="mesa">En mesa</option>
              <option value="domicilio">Domicilio</option>
            </select>
            <input
              type="text"
              required
              value={newTable}
              onChange={(e) => setNewTable(e.target.value)}
              placeholder={newMode === 'mesa' ? 'Mesa 05' : 'Dirección'}
              aria-label="Mesa o dirección de la comanda"
              className="rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
            />
            <div className="flex gap-2">
              <select
                value={newDishId}
                onChange={(e) => setNewDishId(e.target.value)}
                aria-label="Plato de la comanda"
                className="min-w-0 flex-1 rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-2.5 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
              >
                {dishes.map((dish) => (
                  <option key={dish.id} value={dish.id}>
                    {dish.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                min={1}
                max={20}
                value={newQty}
                onChange={(e) => setNewQty(Number(e.target.value) || 1)}
                aria-label="Cantidad"
                className="w-14 rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-2 py-2 text-center text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
              />
            </div>
          </div>
          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              className="rounded-full bg-[#141A16] px-4 py-2 text-xs font-semibold text-[#FAF8F3] hover:bg-[#2F6B4F] cursor-pointer"
            >
              Guardar y confirmar comanda
            </button>
          </div>
        </form>
      )}

      {/* Orders List */}
      {visibleOrders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#1B2620]/18 bg-white px-6 py-14 text-center shadow-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F4EFE4] text-[#C97A16]">
            <Clock className="h-6 w-6" />
          </div>
          <p className="font-display mt-3.5 text-xl font-semibold text-[#141A16]">
            No hay pedidos en esta vista
          </p>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#5C665E]">
            Cuando un visitante o cliente realice un pedido desde el carrito, aparecerá aquí para que lo aceptes y confirmes al instante.
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {visibleOrders.map((order) => {
            const decision: OrderDecision = order.adminDecision ?? 'pendiente';
            const isEditing = editingCode === order.code;

            return (
              <li
                key={order.code}
                data-testid={`admin-order-${order.code}`}
                className="rounded-2xl border border-[#1B2620]/10 bg-white p-4.5 shadow-[0_2px_12px_-6px_rgba(20,26,22,0.12)] transition-[border-color,box-shadow] duration-150 hover:border-[#C97A16]/40"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-lg font-semibold text-[#141A16]">
                        {order.code}
                      </span>
                      <span
                        data-testid={`admin-order-decision-${order.code}`}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          decision === 'confirmado'
                            ? 'bg-[#2F6B4F]/15 text-[#2F6B4F]'
                            : decision === 'rechazado'
                              ? 'bg-red-100 text-red-700'
                              : 'bg-[#C97A16]/20 text-[#A55F0A]'
                        }`}
                      >
                        {decision === 'confirmado'
                          ? 'Confirmado'
                          : decision === 'rechazado'
                            ? 'Rechazado'
                            : 'Pendiente de aprobación'}
                      </span>
                      <span className="rounded-full bg-[#F2ECE0] px-2.5 py-0.5 text-[11px] font-medium text-[#4A554D]">
                        {order.mode === 'mesa' ? 'Mesa' : 'Domicilio'} ·{' '}
                        {order.tableOrAddress}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#5C665E]">
                      {order.customerName}
                      {order.customerEmail ? ` (${order.customerEmail})` : ''} ·{' '}
                      {order.createdAt}
                    </p>
                  </div>

                  <div className="text-right">
                    <span className="text-base font-bold text-[#141A16]">
                      {formatCop(order.total)}
                    </span>
                    <p className="text-[11px] text-[#5C665E]">
                      Cocina:{' '}
                      <strong className="text-[#141A16]">
                        {order.status === 'recibido'
                          ? 'Recibido'
                          : order.status === 'en_brasas'
                            ? 'En brasas'
                            : 'Listo'}
                      </strong>
                    </p>
                  </div>
                </div>

                {/* Items summary */}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {order.items.map((item) => (
                    <span
                      key={`${order.code}-${item.dish.id}-${item.note}`}
                      className="rounded-lg bg-[#FAF8F3] px-2.5 py-1 text-xs text-[#3C473F] ring-1 ring-[#1B2620]/10"
                    >
                      {item.quantity}x {item.dish.name}
                    </span>
                  ))}
                </div>

                {order.adminNote && !isEditing && (
                  <p className="mt-2.5 rounded-lg bg-[#F2ECE0]/75 px-3 py-1.5 text-xs text-[#3C473F]">
                    <strong>Nota Admin:</strong> {order.adminNote}
                  </p>
                )}

                {/* Inline Edit Form (Update CRUD) */}
                {isEditing && (
                  <div className="mt-3 grid gap-2 rounded-xl border border-[#C97A16]/25 bg-[#FAF8F3] p-3 sm:grid-cols-3">
                    <input
                      type="text"
                      value={editCustomer}
                      onChange={(e) => setEditCustomer(e.target.value)}
                      placeholder="Nombre cliente"
                      aria-label="Editar nombre del cliente"
                      className="rounded-lg border border-[#1B2620]/15 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={editTable}
                      onChange={(e) => setEditTable(e.target.value)}
                      placeholder="Mesa o dirección"
                      aria-label="Editar mesa o dirección"
                      className="rounded-lg border border-[#1B2620]/15 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={editNote}
                      onChange={(e) => setEditNote(e.target.value)}
                      placeholder="Nota interna de cocina"
                      aria-label="Editar nota administrativa"
                      className="rounded-lg border border-[#1B2620]/15 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <div className="flex gap-2 sm:col-span-3 sm:justify-end">
                      <button
                        type="button"
                        onClick={() => setEditingCode(null)}
                        className="rounded-full border border-[#1B2620]/15 px-3 py-1 text-xs font-semibold text-[#4A554D] cursor-pointer"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSaveEdit(order.code)}
                        className="rounded-full bg-[#141A16] px-3.5 py-1 text-xs font-semibold text-[#FAF8F3] cursor-pointer"
                      >
                        Guardar cambios
                      </button>
                    </div>
                  </div>
                )}

                {/* Actions bar */}
                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1B2620]/10 pt-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {decision !== 'confirmado' && (
                      <button
                        type="button"
                        data-testid={`admin-confirm-order-${order.code}`}
                        onClick={() =>
                          onConfirmOrder(
                            order.code,
                            'Aceptado y confirmado por administración.',
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-full bg-[#2F6B4F] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#24533D] cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Aceptar y confirmar
                      </button>
                    )}

                    {decision === 'confirmado' && (
                      <div className="inline-flex items-center gap-1 rounded-full bg-[#F2ECE0] p-0.5">
                        {(
                          [
                            ['recibido', 'Recibido'],
                            ['en_brasas', 'En brasas'],
                            ['listo', 'Listo'],
                          ] as readonly [KitchenStatus, string][]
                        ).map(([statusKey, label]) => (
                          <button
                            key={statusKey}
                            type="button"
                            onClick={() =>
                              onUpdateOrder(order.code, { status: statusKey })
                            }
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                              order.status === statusKey
                                ? 'bg-[#C97A16] text-[#141A16]'
                                : 'text-[#4A554D] hover:text-[#141A16]'
                            }`}
                          >
                            {statusKey === 'en_brasas' && (
                              <Flame className="h-3 w-3" />
                            )}
                            {label}
                          </button>
                        ))}
                      </div>
                    )}

                    {decision !== 'rechazado' && (
                      <button
                        type="button"
                        data-testid={`admin-reject-order-${order.code}`}
                        onClick={() =>
                          onRejectOrder(
                            order.code,
                            'Rechazado por disponibilidad en cocina.',
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Rechazar
                      </button>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleStartEdit(order)}
                      aria-label={`Editar pedido ${order.code}`}
                      className="inline-flex items-center gap-1 rounded-full border border-[#1B2620]/15 px-2.5 py-1.5 text-xs font-medium text-[#3C473F] hover:border-[#C97A16] hover:text-[#A55F0A] cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </button>
                    <button
                      type="button"
                      data-testid={`admin-delete-order-${order.code}`}
                      onClick={() => onDeleteOrder(order.code)}
                      aria-label={`Eliminar pedido ${order.code}`}
                      className="inline-flex items-center gap-1 rounded-full border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
