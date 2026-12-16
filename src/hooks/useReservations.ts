import { useCallback, useEffect, useState } from 'react';
import type { ReservationData, ReservationStatus } from '../types/restaurant';
import {
  apiCreateReservation,
  apiDeleteReservation,
  apiFetchReservations,
  apiUpdateReservation,
  checkPostgresApiReady,
  isPostgresApiActive,
} from '../services/apiClient';

const RESERVATIONS_STORAGE_KEY = 'brasa-olivo.reservations.v1';

function readInitialReservations(): ReservationData[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(RESERVATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return (parsed as ReservationData[]).map((item) => ({
      ...item,
      status: item.status ?? 'pendiente',
    }));
  } catch {
    return [];
  }
}

export function addReservationEntry(
  list: readonly ReservationData[],
  entry: ReservationData,
): ReservationData[] {
  const normalized: ReservationData = {
    ...entry,
    status: entry.status ?? 'pendiente',
  };
  return [normalized, ...list].slice(0, 40);
}

export function setReservationStatusEntry(
  list: readonly ReservationData[],
  code: string,
  status: ReservationStatus,
): ReservationData[] {
  return list.map((item) => (item.code === code ? { ...item, status } : item));
}

export function deleteReservationEntry(
  list: readonly ReservationData[],
  code: string,
): ReservationData[] {
  return list.filter((item) => item.code !== code);
}

export function useReservations() {
  const [reservations, setReservations] = useState<ReservationData[]>(
    readInitialReservations,
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(
        RESERVATIONS_STORAGE_KEY,
        JSON.stringify(reservations),
      );
    } catch {
      // Ignore storage quota errors in restricted browsing modes.
    }
  }, [reservations]);

  useEffect(() => {
    let active = true;
    void checkPostgresApiReady().then(async (ready) => {
      if (!ready || !active) return;
      const res = await apiFetchReservations();
      if (active && res.ok && Array.isArray(res.data)) {
        setReservations(res.data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const addReservation = useCallback((entry: ReservationData) => {
    const normalized: ReservationData = {
      ...entry,
      status: entry.status ?? 'pendiente',
    };
    setReservations((prev) => addReservationEntry(prev, normalized));
    if (isPostgresApiActive()) {
      void apiCreateReservation(normalized);
    }
  }, []);

  const updateReservationStatus = useCallback(
    (code: string, status: ReservationStatus) => {
      setReservations((prev) => setReservationStatusEntry(prev, code, status));
      if (isPostgresApiActive()) {
        void apiUpdateReservation(code, { status });
      }
    },
    [],
  );

  const deleteReservation = useCallback((code: string) => {
    setReservations((prev) => deleteReservationEntry(prev, code));
    if (isPostgresApiActive()) {
      void apiDeleteReservation(code);
    }
  }, []);

  return {
    reservations,
    addReservation,
    updateReservationStatus,
    deleteReservation,
  };
}
