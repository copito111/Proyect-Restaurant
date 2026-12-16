import type {
  AccountRole,
  BrandSettings,
  Dish,
  DishInput,
  PromoBanner,
  PromoBannerInput,
  PublicUser,
  ReservationData,
  SubmittedOrder,
} from '../types/restaurant';

export interface ApiEnvelope<T> {
  readonly ok: boolean;
  readonly data?: T;
  readonly error?: string;
  readonly offline?: boolean;
}

const API_BASE =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_URL) || '';

let cachedBackendOnline: boolean | null = null;
let healthPromise: Promise<boolean> | null = null;

function isTestRuntime(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    navigator.userAgent.toLowerCase().includes('jsdom')
  );
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiEnvelope<T>> {
  if (isTestRuntime()) {
    return { ok: false, offline: true, error: 'Offline en entorno de test' };
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 3500);

  try {
    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {}),
      },
    });
    window.clearTimeout(timeoutId);

    const payload = (await response.json().catch(() => null)) as {
      ok?: boolean;
      data?: T;
      error?: string;
    } | null;

    if (!response.ok || !payload?.ok) {
      return {
        ok: false,
        offline: response.status === 503,
        error: payload?.error || `Error HTTP ${response.status}`,
      };
    }

    return { ok: true, data: payload.data };
  } catch {
    window.clearTimeout(timeoutId);
    return { ok: false, offline: true, error: 'API no disponible en este momento.' };
  }
}

export async function checkPostgresApiReady(): Promise<boolean> {
  if (isTestRuntime()) return false;
  if (cachedBackendOnline !== null) return cachedBackendOnline;
  if (!healthPromise) {
    healthPromise = apiRequest<{ status: string; database: string }>(
      '/api/health',
    ).then((res) => {
      cachedBackendOnline = Boolean(res.ok && res.data?.database === 'connected');
      return cachedBackendOnline;
    });
  }
  return healthPromise;
}

export function isPostgresApiActive(): boolean {
  return cachedBackendOnline === true;
}

// --- Auth & Password Recovery ---
export function apiRegister(input: {
  name: string;
  email: string;
  password: string;
}) {
  return apiRequest<{ user: PublicUser }>('/api/auth/register', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function apiLogin(email: string, password: string) {
  return apiRequest<{ user: PublicUser }>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
}

export function apiRequestPasswordReset(email: string) {
  return apiRequest<{ email: string; expiresInMinutes: number; code?: string }>(
    '/api/auth/password-reset/request',
    { method: 'POST', body: JSON.stringify({ email }) },
  );
}

export function apiConfirmPasswordReset(
  email: string,
  code: string,
  newPassword: string,
) {
  return apiRequest<{ updated: boolean }>('/api/auth/password-reset/confirm', {
    method: 'POST',
    body: JSON.stringify({ email, code, newPassword }),
  });
}

// --- Users ---
export function apiFetchUsers() {
  return apiRequest<PublicUser[]>('/api/users');
}

export function apiCreateUser(input: {
  name: string;
  email: string;
  password: string;
  role?: AccountRole;
  avatar?: string;
}) {
  return apiRequest<PublicUser>('/api/users', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function apiUpdateUser(
  id: string,
  patch: { name?: string; role?: AccountRole; avatar?: string },
) {
  return apiRequest<PublicUser>(`/api/users/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function apiDeleteUser(id: string) {
  return apiRequest<{ id: string }>(`/api/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// --- Dishes ---
export function apiFetchDishes() {
  return apiRequest<Dish[]>('/api/dishes');
}

export function apiCreateDish(dish: Dish) {
  return apiRequest<Dish>('/api/dishes', {
    method: 'POST',
    body: JSON.stringify(dish),
  });
}

export function apiUpdateDish(id: string, input: DishInput) {
  return apiRequest<Dish>(`/api/dishes/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(input),
  });
}

export function apiDeleteDish(id: string) {
  return apiRequest<{ id: string }>(`/api/dishes/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// --- Orders ---
export function apiFetchOrders() {
  return apiRequest<SubmittedOrder[]>('/api/orders');
}

export function apiCreateOrder(order: SubmittedOrder) {
  return apiRequest<SubmittedOrder>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(order),
  });
}

export function apiUpdateOrder(code: string, patch: Record<string, unknown>) {
  return apiRequest<SubmittedOrder>(`/api/orders/${encodeURIComponent(code)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function apiDeleteOrder(code: string) {
  return apiRequest<{ code: string }>(`/api/orders/${encodeURIComponent(code)}`, {
    method: 'DELETE',
  });
}

// --- Reservations ---
export function apiFetchReservations() {
  return apiRequest<ReservationData[]>('/api/reservations');
}

export function apiCreateReservation(reservation: ReservationData) {
  return apiRequest<ReservationData>('/api/reservations', {
    method: 'POST',
    body: JSON.stringify(reservation),
  });
}

export function apiUpdateReservation(
  code: string,
  patch: { status?: ReservationData['status']; occasion?: string },
) {
  return apiRequest<ReservationData>(
    `/api/reservations/${encodeURIComponent(code)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(patch),
    },
  );
}

export function apiDeleteReservation(code: string) {
  return apiRequest<{ code: string }>(
    `/api/reservations/${encodeURIComponent(code)}`,
    { method: 'DELETE' },
  );
}

// --- Brand & Banners ---
export function apiFetchBrand() {
  return apiRequest<BrandSettings | null>('/api/brand');
}

export function apiSaveBrand(brand: BrandSettings) {
  return apiRequest<BrandSettings>('/api/brand', {
    method: 'PUT',
    body: JSON.stringify(brand),
  });
}

export function apiFetchBanners() {
  return apiRequest<PromoBanner[]>('/api/banners');
}

export function apiCreateBanner(banner: PromoBanner) {
  return apiRequest<PromoBanner>('/api/banners', {
    method: 'POST',
    body: JSON.stringify(banner),
  });
}

export function apiUpdateBanner(
  id: string,
  patch: Partial<PromoBannerInput>,
) {
  return apiRequest<PromoBanner>(`/api/banners/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: JSON.stringify(patch),
  });
}

export function apiDeleteBanner(id: string) {
  return apiRequest<{ id: string }>(`/api/banners/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}
