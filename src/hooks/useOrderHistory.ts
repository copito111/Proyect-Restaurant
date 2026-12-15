import { useCallback, useEffect, useState } from 'react';
import type { KitchenStatus, SubmittedOrder } from '../types/restaurant';

const ORDERS_STORAGE_KEY = 'brasa-olivo.orders.v1';

const STATUS_SEQUENCE: readonly KitchenStatus[] = [
  'recibido',
  'en_brasas',
  'listo',
];

function readInitialOrders(): SubmittedOrder[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ORDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return (parsed as SubmittedOrder[]).map((order) => ({
      ...order,
      status: order.status ?? 'recibido',
    }));
  } catch {
    return [];
  }
}

export function addSubmittedOrder(
  orders: readonly SubmittedOrder[],
  order: SubmittedOrder,
): SubmittedOrder[] {
  return [order, ...orders].slice(0, 20);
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

export function useOrderHistory() {
  const [orders, setOrders] = useState<SubmittedOrder[]>(readInitialOrders);

  useEffect(() => {
    try {
      window.localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // Ignore storage quota errors in private browsing modes.
    }
  }, [orders]);

  const addOrder = useCallback((order: SubmittedOrder) => {
    setOrders((prev) => addSubmittedOrder(prev, order));
  }, []);

  const updateStatus = useCallback((code: string, status: KitchenStatus) => {
    setOrders((prev) => setOrderStatus(prev, code, status));
  }, []);

  const advanceStatus = useCallback((code: string) => {
    setOrders((prev) => advanceOrderStatus(prev, code));
  }, []);

  return {
    orders,
    addOrder,
    updateStatus,
    advanceStatus,
  };
}
