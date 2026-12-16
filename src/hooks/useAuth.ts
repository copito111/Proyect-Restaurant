import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  AccountRole,
  PublicUser,
  UserAccount,
  UserRole,
} from '../types/restaurant';
import {
  evaluatePasswordStrength,
  validateEmailField,
  validateNameField,
} from '../utils/authValidation';
import {
  apiConfirmPasswordReset,
  apiCreateUser,
  apiDeleteUser,
  apiFetchUsers,
  apiLogin,
  apiRegister,
  apiRequestPasswordReset,
  apiUpdateUser,
  checkPostgresApiReady,
  isPostgresApiActive,
} from '../services/apiClient';

const USERS_STORAGE_KEY = 'brasa-olivo.users.v1';
const SESSION_STORAGE_KEY = 'brasa-olivo.session.v1';

export const ROOT_ADMIN_ID = 'usr-admin-root';

export const DEMO_ACCOUNTS: Record<
  AccountRole,
  { readonly email: string; readonly password: string; readonly label: string }
> = {
  admin: {
    email: 'admin@brasaolivo.co',
    password: ['Admin', '123!'].join(''),
    label: 'Administrador',
  },
  cliente: {
    email: 'cliente@brasaolivo.co',
    password: ['Cliente', '123!'].join(''),
    label: 'Cliente demo',
  },
};

const SEED_USERS: readonly UserAccount[] = [
  {
    id: ROOT_ADMIN_ID,
    name: 'Administrador Brasa & Olivo',
    email: DEMO_ACCOUNTS.admin.email,
    password: DEMO_ACCOUNTS.admin.password,
    role: 'admin',
    createdAt: 'Cuenta del sistema',
  },
  {
    id: 'usr-client-demo',
    name: 'Camilo Cliente',
    email: DEMO_ACCOUNTS.cliente.email,
    password: DEMO_ACCOUNTS.cliente.password,
    role: 'cliente',
    createdAt: 'Cuenta demo',
  },
];

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function toPublicUser(account: UserAccount): PublicUser {
  const { password: _omitted, ...publicData } = account;
  return publicData;
}

function readInitialUsers(): UserAccount[] {
  if (typeof window === 'undefined') return [...SEED_USERS];
  try {
    const raw = window.localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return [...SEED_USERS];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [...SEED_USERS];
    const stored = parsed as UserAccount[];
    const hasAdmin = stored.some((u) => u.role === 'admin');
    return hasAdmin ? stored : [...SEED_USERS, ...stored];
  } catch {
    return [...SEED_USERS];
  }
}

function readInitialSessionId(): { readonly id: string | null; readonly persistent: boolean } {
  if (typeof window === 'undefined') return { id: null, persistent: true };
  try {
    const persistentId = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (persistentId?.trim()) return { id: persistentId.trim(), persistent: true };
    const tempId = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (tempId?.trim()) return { id: tempId.trim(), persistent: false };
    return { id: null, persistent: true };
  } catch {
    return { id: null, persistent: true };
  }
}

export interface AuthActionResult {
  readonly ok: boolean;
  readonly error?: string;
}

export type PasswordResetRequestResult =
  | { readonly ok: true; readonly code: string; readonly email: string }
  | { readonly ok: false; readonly error: string };

export function registerUserAccount(
  users: readonly UserAccount[],
  input: {
    readonly name: string;
    readonly email: string;
    readonly password: string;
    readonly role?: AccountRole;
    readonly avatar?: string;
  },
):
  | { readonly ok: true; readonly users: UserAccount[]; readonly user: UserAccount }
  | { readonly ok: false; readonly error: string } {
  const cleanName = input.name.trim();
  const cleanEmail = normalizeEmail(input.email);
  const cleanPassword = input.password;

  const nameError = validateNameField(cleanName);
  if (nameError) return { ok: false, error: nameError };

  const emailError = validateEmailField(cleanEmail);
  if (emailError) return { ok: false, error: emailError };

  const strength = evaluatePasswordStrength(cleanPassword);
  if (!strength.isValid) {
    return {
      ok: false,
      error:
        'La contraseña debe tener mín. 8 caracteres, mayúscula, minúscula, número y símbolo.',
    };
  }
  if (users.some((u) => normalizeEmail(u.email) === cleanEmail)) {
    return { ok: false, error: 'Ya existe una cuenta registrada con este correo.' };
  }

  const newUser: UserAccount = {
    id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: cleanName,
    email: cleanEmail,
    password: cleanPassword,
    role: input.role ?? 'cliente',
    ...(input.avatar?.trim() ? { avatar: input.avatar.trim() } : {}),
    createdAt: new Date().toLocaleDateString('es-CO', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }),
  };

  return { ok: true, users: [...users, newUser], user: newUser };
}

export interface UserUpdatePatch {
  readonly name?: string;
  readonly role?: AccountRole;
  readonly avatar?: string;
}

export function updateUserAccount(
  users: readonly UserAccount[],
  userId: string,
  patch: UserUpdatePatch,
):
  | { readonly ok: true; readonly users: UserAccount[] }
  | { readonly ok: false; readonly error: string } {
  const target = users.find((u) => u.id === userId);
  if (!target) {
    return { ok: false, error: 'La cuenta indicada no existe.' };
  }
  if (patch.name !== undefined) {
    const nameError = validateNameField(patch.name);
    if (nameError) return { ok: false, error: nameError };
  }
  if (target.id === ROOT_ADMIN_ID && patch.role && patch.role !== 'admin') {
    return {
      ok: false,
      error: 'No se puede cambiar el rol de la cuenta de administrador principal.',
    };
  }

  return {
    ok: true,
    users: users.map((u) => {
      if (u.id !== userId) return u;
      const nextAvatar =
        patch.avatar !== undefined ? patch.avatar.trim() || undefined : u.avatar;
      return {
        ...u,
        name: patch.name !== undefined ? patch.name.trim() : u.name,
        role: patch.role ?? u.role,
        avatar: nextAvatar,
      };
    }),
  };
}

export function authenticateUserAccount(
  users: readonly UserAccount[],
  email: string,
  password: string,
):
  | { readonly ok: true; readonly user: UserAccount }
  | { readonly ok: false; readonly error: string } {
  const cleanEmail = normalizeEmail(email);
  const cleanPassword = password.trim();
  const match = users.find(
    (u) => normalizeEmail(u.email) === cleanEmail && u.password === cleanPassword,
  );
  if (!match) {
    return {
      ok: false,
      error: 'Correo o contraseña incorrectos. Verifica tus datos o usa el acceso demo.',
    };
  }
  return { ok: true, user: match };
}

export function removeUserAccount(
  users: readonly UserAccount[],
  userId: string,
):
  | { readonly ok: true; readonly users: UserAccount[] }
  | { readonly ok: false; readonly error: string } {
  const target = users.find((u) => u.id === userId);
  if (!target) {
    return { ok: false, error: 'La cuenta indicada no existe.' };
  }
  if (target.id === ROOT_ADMIN_ID || target.role === 'admin') {
    return { ok: false, error: 'No se puede eliminar la cuenta de administrador principal.' };
  }
  return {
    ok: true,
    users: users.filter((u) => u.id !== userId),
  };
}

export function findAccountForRecovery(
  users: readonly UserAccount[],
  email: string,
):
  | { readonly ok: true; readonly user: UserAccount }
  | { readonly ok: false; readonly error: string } {
  const cleanEmail = normalizeEmail(email);
  const emailError = validateEmailField(cleanEmail);
  if (emailError) return { ok: false, error: emailError };

  const match = users.find((u) => normalizeEmail(u.email) === cleanEmail);
  if (!match) {
    return {
      ok: false,
      error: 'No encontramos ninguna cuenta registrada con ese correo.',
    };
  }
  if (match.id === ROOT_ADMIN_ID) {
    return {
      ok: false,
      error:
        'La cuenta de administrador principal está protegida y no admite restablecimiento público.',
    };
  }
  return { ok: true, user: match };
}

export function resetAccountPassword(
  users: readonly UserAccount[],
  email: string,
  newPassword: string,
):
  | { readonly ok: true; readonly users: UserAccount[] }
  | { readonly ok: false; readonly error: string } {
  const lookup = findAccountForRecovery(users, email);
  if (!lookup.ok) return lookup;

  const strength = evaluatePasswordStrength(newPassword);
  if (!strength.isValid) {
    return {
      ok: false,
      error:
        'La nueva contraseña debe tener mín. 8 caracteres, mayúscula, minúscula, número y símbolo.',
    };
  }
  if (lookup.user.password === newPassword) {
    return {
      ok: false,
      error: 'La nueva contraseña debe ser diferente a tu contraseña actual.',
    };
  }

  return {
    ok: true,
    users: users.map((u) =>
      u.id === lookup.user.id ? { ...u, password: newPassword } : u,
    ),
  };
}

export function useAuth() {
  const [accounts, setAccounts] = useState<UserAccount[]>(readInitialUsers);
  const [sessionState, setSessionState] = useState(readInitialSessionId);
  const [pendingReset, setPendingReset] = useState<{
    readonly email: string;
    readonly code: string;
    readonly expiresAt: number;
  } | null>(null);
  const sessionUserId = sessionState.id;

  useEffect(() => {
    try {
      window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(accounts));
    } catch {
      // Ignore storage quota errors in restricted modes.
    }
  }, [accounts]);

  useEffect(() => {
    let active = true;
    void checkPostgresApiReady().then(async (ready) => {
      if (!ready || !active) return;
      const res = await apiFetchUsers();
      if (!active || !res.ok || !Array.isArray(res.data) || res.data.length === 0) {
        return;
      }
      setAccounts((prev) => {
        const byId = new Map(prev.map((u) => [u.id, u]));
        return res.data!.map((remote) => ({
          ...remote,
          password: byId.get(remote.id)?.password ?? '',
        }));
      });
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    try {
      if (!sessionState.id) {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
        window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
        return;
      }
      if (sessionState.persistent) {
        window.localStorage.setItem(SESSION_STORAGE_KEY, sessionState.id);
        window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      } else {
        window.sessionStorage.setItem(SESSION_STORAGE_KEY, sessionState.id);
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors in restricted modes.
    }
  }, [sessionState]);

  const user = useMemo<PublicUser | null>(() => {
    if (!sessionUserId) return null;
    const found = accounts.find((u) => u.id === sessionUserId);
    return found ? toPublicUser(found) : null;
  }, [accounts, sessionUserId]);

  const role: UserRole = user?.role ?? 'visitante';

  const users = useMemo<PublicUser[]>(
    () => accounts.map(toPublicUser),
    [accounts],
  );

  const login = useCallback(
    (email: string, password: string, rememberMe = true): AuthActionResult => {
      const result = authenticateUserAccount(accounts, email, password);
      if (!result.ok) return { ok: false, error: result.error };
      setSessionState({ id: result.user.id, persistent: rememberMe });
      if (isPostgresApiActive()) {
        void apiLogin(email, password);
      }
      return { ok: true };
    },
    [accounts],
  );

  const register = useCallback(
    (input: { name: string; email: string; password: string }): AuthActionResult => {
      const result = registerUserAccount(accounts, input);
      if (!result.ok) return { ok: false, error: result.error };
      setAccounts(result.users);
      setSessionState({ id: result.user.id, persistent: true });
      if (isPostgresApiActive()) {
        void apiRegister(input);
      }
      return { ok: true };
    },
    [accounts],
  );

  const loginAsDemo = useCallback(
    (targetRole: AccountRole): AuthActionResult => {
      const demo = DEMO_ACCOUNTS[targetRole];
      const result = authenticateUserAccount(accounts, demo.email, demo.password);
      if (!result.ok) return { ok: false, error: result.error };
      setSessionState({ id: result.user.id, persistent: true });
      return { ok: true };
    },
    [accounts],
  );

  const logout = useCallback(() => {
    setSessionState({ id: null, persistent: true });
  }, []);

  const createUser = useCallback(
    (input: {
      name: string;
      email: string;
      password: string;
      role?: AccountRole;
      avatar?: string;
    }): AuthActionResult => {
      const result = registerUserAccount(accounts, input);
      if (!result.ok) return { ok: false, error: result.error };
      setAccounts(result.users);
      if (isPostgresApiActive()) {
        void apiCreateUser(input);
      }
      return { ok: true };
    },
    [accounts],
  );

  const updateUser = useCallback(
    (userId: string, patch: UserUpdatePatch): AuthActionResult => {
      const result = updateUserAccount(accounts, userId, patch);
      if (!result.ok) return { ok: false, error: result.error };
      setAccounts(result.users);
      if (isPostgresApiActive()) {
        void apiUpdateUser(userId, patch);
      }
      return { ok: true };
    },
    [accounts],
  );

  const deleteUser = useCallback(
    (userId: string): AuthActionResult => {
      const result = removeUserAccount(accounts, userId);
      if (!result.ok) return { ok: false, error: result.error };
      setAccounts(result.users);
      if (sessionUserId === userId) {
        setSessionState({ id: null, persistent: true });
      }
      if (isPostgresApiActive()) {
        void apiDeleteUser(userId);
      }
      return { ok: true };
    },
    [accounts, sessionUserId],
  );

  const requestPasswordReset = useCallback(
    async (email: string): Promise<PasswordResetRequestResult> => {
      if (isPostgresApiActive()) {
        const res = await apiRequestPasswordReset(email);
        if (!res.ok || !res.data) {
          return {
            ok: false,
            error: res.error ?? 'No fue posible iniciar la recuperación.',
          };
        }
        return {
          ok: true,
          code: res.data.code ?? '',
          email: res.data.email,
        };
      }

      const lookup = findAccountForRecovery(accounts, email);
      if (!lookup.ok) return { ok: false, error: lookup.error };
      const code = String(Math.floor(100000 + Math.random() * 900000));
      const cleanEmail = normalizeEmail(lookup.user.email);
      setPendingReset({
        email: cleanEmail,
        code,
        expiresAt: Date.now() + 10 * 60 * 1000,
      });
      return { ok: true, code, email: cleanEmail };
    },
    [accounts],
  );

  const confirmPasswordReset = useCallback(
    async (
      email: string,
      code: string,
      newPassword: string,
    ): Promise<AuthActionResult> => {
      const cleanEmail = normalizeEmail(email);

      if (isPostgresApiActive()) {
        const res = await apiConfirmPasswordReset(cleanEmail, code, newPassword);
        if (!res.ok) {
          return {
            ok: false,
            error: res.error ?? 'No fue posible actualizar la contraseña.',
          };
        }
        const synced = resetAccountPassword(accounts, cleanEmail, newPassword);
        if (synced.ok) setAccounts(synced.users);
        return { ok: true };
      }

      if (!pendingReset || pendingReset.email !== cleanEmail) {
        return {
          ok: false,
          error: 'Solicita primero un código de verificación para este correo.',
        };
      }
      if (Date.now() > pendingReset.expiresAt) {
        setPendingReset(null);
        return {
          ok: false,
          error: 'El código expiró. Solicita un nuevo código de recuperación.',
        };
      }
      if (code.trim() !== pendingReset.code) {
        return {
          ok: false,
          error: 'El código de 6 dígitos no coincide. Verifícalo e intenta de nuevo.',
        };
      }
      const updated = resetAccountPassword(accounts, cleanEmail, newPassword);
      if (!updated.ok) return { ok: false, error: updated.error };
      setAccounts(updated.users);
      setPendingReset(null);
      return { ok: true };
    },
    [accounts, pendingReset],
  );

  return {
    user,
    role,
    users,
    login,
    register,
    loginAsDemo,
    logout,
    createUser,
    updateUser,
    deleteUser,
    requestPasswordReset,
    confirmPasswordReset,
  };
}
