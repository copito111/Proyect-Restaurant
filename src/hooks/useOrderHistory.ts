import { useCallback, useEffect, useState } from 'react';
import type {
  KitchenStatus,
  OrderDecision,
  SubmittedOrder,
} from '../types/restaurant';
import {
  apiCreateOrder,
  apiDeleteOrder,
  apiFetchOrders,
  apiUpdateOrder,
  checkPostgresApiReady,
  isPostgresApiActive,
} from '../services/apiClient';

const ORDERS_STORAGE_KEY = 'brasa-olivo.orders.v1';

const STATUS_SEQUENCE: readonly KitchenStatus[] = [
  'recibido',
  'en_brasas',
  'listo',
];

function isValidOrderEntry(entry: unknown): entry is SubmittedOrder {
  if (!entry || typeof entry !== 'object') return false;
  const candidate = entry as Partial<SubmittedOrder>;
  return (
    typeof candidate.code === 'string' &&
    typeof candidate.customerName === 'string' &&
    typeof candidate.total === 'number' &&
    Number.isFinite(candidate.total) &&
    Array.isArray(candidate.items)
  );
}

function readInitialOrders(): SubmittedOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidOrderEntry).map((order) => ({
      ...order,
      status: order.status ?? 'recibido',
      adminDecision: order.adminDecision ?? 'pendiente',
    }));
  } catch {
    return [];
  }
}

export function addSubmittedOrder(
  orders: readonly SubmittedOrder[],
  order: SubmittedOrder,
): SubmittedOrder[] {
  const normalized: SubmittedOrder = {
    ...order,
    adminDecision: order.adminDecision ?? 'pendiente',
  };
  return [normalized, ...orders].slice(0, 30);
}

export function setOrderStatus(
  orders: readonly SubmittedOrder[],
  code: string,
  status: KitchenStatus,
): SubmittedOrder[] {
  return orders.map((order) =>
    order.code === code ? { ...order, status } : order,
  );
}

export function advanceOrderStatus(
  orders: readonly SubmittedOrder[],
  code: string,
): SubmittedOrder[] {
  return orders.map((order) => {
    if (order.code !== code) return order;
    const currentIdx = STATUS_SEQUENCE.indexOf(order.status);
    const nextIdx = Math.min(STATUS_SEQUENCE.length - 1, currentIdx + 1);
    return { ...order, status: STATUS_SEQUENCE[nextIdx] };
  });
}

export function confirmOrderEntry(
  orders: readonly SubmittedOrder[],
  code: string,
  adminNote?: string,
): SubmittedOrder[] {
  return orders.map((order) => {
    if (order.code !== code) return order;
    const nextStatus: KitchenStatus =
      order.status === 'recibido' ? 'en_brasas' : order.status;
    return {
      ...order,
      adminDecision: 'confirmado',
      status: nextStatus,
      adminNote: adminNote !== undefined ? adminNote.trim() : order.adminNote,
    };
  });
}

export function rejectOrderEntry(
  orders: readonly SubmittedOrder[],
  code: string,
  adminNote?: string,
): SubmittedOrder[] {
  return orders.map((order) =>
    order.code === code
      ? {
          ...order,
          adminDecision: 'rechazado',
          adminNote: adminNote !== undefined ? adminNote.trim() : order.adminNote,
        }
      : order,
  );
}

export interface OrderUpdatePatch {
  readonly customerName?: string;
  readonly tableOrAddress?: string;
  readonly adminNote?: string;
  readonly status?: KitchenStatus;
  readonly adminDecision?: OrderDecision;
}

export function updateOrderEntry(
  orders: readonly SubmittedOrder[],
  code: string,
  patch: OrderUpdatePatch,
): SubmittedOrder[] {
  return orders.map((order) =>
    order.code === code
      ? {
          ...order,
          customerName: patch.customerName?.trim() || order.customerName,
          tableOrAddress: patch.tableOrAddress?.trim() || order.tableOrAddress,
          adminNote:
            patch.adminNote !== undefined ? patch.adminNote.trim() : order.adminNote,
          status: patch.status ?? order.status,
          adminDecision: patch.adminDecision ?? order.adminDecision,
        }
      : order,
  );
}

export function deleteOrderEntry(
  orders: readonly SubmittedOrder[],
  code: string,
): SubmittedOrder[] {
  return orders.filter((order) => order.code !== code);
}

export function useOrderHistory() {
  const [orders, setOrders] = useState<SubmittedOrder[]>(readInitialOrders);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors in private browsing modes.
    }
  }, [orders]);

  useEffect(() => {
    let active = true;
    void checkPostgresApiReady().then(async (ready) => {
      if (!ready || !active) return;
      const res = await apiFetchOrders();
      if (active && res.ok && Array.isArray(res.data)) {
        setOrders(res.data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const addOrder = useCallback((order: SubmittedOrder) => {
    setOrders((prev) => addSubmittedOrder(prev, order));
    if (isPostgresApiActive()) {
      void apiCreateOrder(order);
    }
  }, []);

  const updateStatus = useCallback((code: string, status: KitchenStatus) => {
    setOrders((prev) => setOrderStatus(prev, code, status));
    if (isPostgresApiActive()) {
      void apiUpdateOrder(code, { status });
    }
  }, []);

  const advanceStatus = useCallback((code: string) => {
    setOrders((prev) => advanceOrderStatus(prev, code));
  }, []);

  const confirmOrder = useCallback((code: string, adminNote?: string) => {
    setOrders((prev) => confirmOrderEntry(prev, code, adminNote));
    if (isPostgresApiActive()) {
      void apiUpdateOrder(code, {
        adminDecision: 'confirmado',
        status: 'en_brasas',
        ...(adminNote !== undefined ? { adminNote } : {}),
      });
    }
  }, []);

  const rejectOrder = useCallback((code: string, adminNote?: string) => {
    setOrders((prev) => rejectOrderEntry(prev, code, adminNote));
    if (isPostgresApiActive()) {
      void apiUpdateOrder(code, {
        adminDecision: 'rechazado',
        ...(adminNote !== undefined ? { adminNote } : {}),
      });
    }
  }, []);

  const updateOrder = useCallback((code: string, patch: OrderUpdatePatch) => {
    setOrders((prev) => updateOrderEntry(prev, code, patch));
    if (isPostgresApiActive()) {
      void apiUpdateOrder(code, patch as Record<string, unknown>);
    }
  }, []);

  const deleteOrder = useCallback((code: string) => {
    setOrders((prev) => deleteOrderEntry(prev, code));
    if (isPostgresApiActive()) {
      void apiDeleteOrder(code);
    }
  }, []);

  const clearOrders = useCallback(() => {
    setOrders([]);
  }, []);

  return {
    orders,
    addOrder,
    updateStatus,
    advanceStatus,
    confirmOrder,
    rejectOrder,
    updateOrder,
    deleteOrder,
    clearOrders,
  };
}
