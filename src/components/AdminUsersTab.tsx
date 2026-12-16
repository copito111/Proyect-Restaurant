import { useState } from 'react';
import { Pencil, Plus, ShieldCheck, Trash2, User } from 'lucide-react';
import type { AccountRole, PublicUser } from '../types/restaurant';
import {
  ROOT_ADMIN_ID,
  type AuthActionResult,
  type UserUpdatePatch,
} from '../hooks/useAuth';
import { ImageUploadField } from './ImageUploadField';

interface AdminUsersTabProps {
  readonly users: readonly PublicUser[];
  readonly onCreateUser: (input: {
    name: string;
    email: string;
    password: string;
    role?: AccountRole;
    avatar?: string;
  }) => AuthActionResult;
  readonly onUpdateUser: (userId: string, patch: UserUpdatePatch) => AuthActionResult;
  readonly onDeleteUser: (userId: string) => AuthActionResult;
}

const EMPTY_USER_FORM = {
  name: '',
  email: '',
  password: '',
  role: 'cliente' as AccountRole,
  avatar: '',
};

export function AdminUsersTab({
  users,
  onCreateUser,
  onUpdateUser,
  onDeleteUser,
}: AdminUsersTabProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_USER_FORM);
  const [feedback, setFeedback] = useState<{
    readonly ok: boolean;
    readonly text: string;
  } | null>(null);

  const handleOpenCreate = () => {
    setEditingId(null);
    setForm(EMPTY_USER_FORM);
    setFeedback(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (account: PublicUser) => {
    setEditingId(account.id);
    setForm({
      name: account.name,
      email: account.email,
      password: '',
      role: account.role,
      avatar: account.avatar ?? '',
    });
    setFeedback(null);
    setFormOpen(true);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setFeedback(null);

    if (editingId) {
      const res = onUpdateUser(editingId, {
        name: form.name,
        role: form.role,
        avatar: form.avatar,
      });
      if (!res.ok) {
        setFeedback({ ok: false, text: res.error ?? 'No se pudo actualizar.' });
        return;
      }
      setFeedback({ ok: true, text: 'Cuenta actualizada correctamente.' });
      setFormOpen(false);
      setEditingId(null);
      setForm(EMPTY_USER_FORM);
      return;
    }

    const res = onCreateUser({
      name: form.name,
      email: form.email,
      password: form.password,
      role: form.role,
      avatar: form.avatar,
    });
    if (!res.ok) {
      setFeedback({ ok: false, text: res.error ?? 'No se pudo crear la cuenta.' });
      return;
    }
    setFeedback({ ok: true, text: 'Cuenta creada correctamente.' });
    setFormOpen(false);
    setForm(EMPTY_USER_FORM);
  };

  const handleRemoveUser = (userId: string) => {
    const res = onDeleteUser(userId);
    setFeedback({
      ok: res.ok,
      text: res.ok
        ? 'Cuenta eliminada correctamente.'
        : res.error ?? 'No fue posible eliminar la cuenta.',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1B2620]/8 bg-white/80 p-3 shadow-xs">
        <p className="text-xs text-[#5C665E]">
          Crea cuentas nuevas, sube fotos de perfil y administra roles de acceso.
        </p>
        <button
          type="button"
          data-testid="admin-create-user-button"
          onClick={handleOpenCreate}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#141A16] px-4 text-xs font-semibold text-[#FAF8F3] shadow-xs transition-[background-color,color,transform] duration-150 hover:bg-[#C97A16] hover:text-[#141A16] active:scale-[0.98] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          Nueva cuenta
        </button>
      </div>

      {feedback && (
        <p
          role="alert"
          className={`rounded-xl border px-4 py-2 text-xs font-medium ${
            feedback.ok
              ? 'border-[#2F6B4F]/25 bg-[#2F6B4F]/10 text-[#2F6B4F]'
              : 'border-red-200 bg-red-50 text-red-700'
          }`}
        >
          {feedback.text}
        </p>
      )}

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          data-testid="admin-user-form"
          className="rounded-2xl border border-[#C97A16]/35 bg-white p-5 shadow-xs"
        >
          <div className="flex items-center justify-between border-b border-[#1B2620]/10 pb-3">
            <h3 className="font-display text-lg font-semibold text-[#141A16]">
              {editingId ? 'Editar cuenta y foto (Update)' : 'Crear nueva cuenta (Create)'}
            </h3>
            <button
              type="button"
              onClick={() => {
                setFormOpen(false);
                setEditingId(null);
              }}
              className="text-xs font-semibold text-[#5C665E] hover:text-[#141A16] cursor-pointer"
            >
              Cancelar
            </button>
          </div>

          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="user-name" className="block text-xs font-semibold text-[#3C473F]">
                Nombre completo
              </label>
              <input
                id="user-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ej: Andrés Rojas"
                className="mt-1 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="user-role" className="block text-xs font-semibold text-[#3C473F]">
                Rol
              </label>
              <select
                id="user-role"
                disabled={editingId === ROOT_ADMIN_ID}
                value={form.role}
                onChange={(e) =>
                  setForm({ ...form, role: e.target.value as AccountRole })
                }
                className="mt-1 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none disabled:opacity-60"
              >
                <option value="cliente">Cliente</option>
                <option value="admin">Administrador</option>
              </select>
            </div>

            {!editingId && (
              <>
                <div>
                  <label htmlFor="user-email" className="block text-xs font-semibold text-[#3C473F]">
                    Correo electrónico
                  </label>
                  <input
                    id="user-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="usuario@brasaolivo.co"
                    className="mt-1 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="user-password" className="block text-xs font-semibold text-[#3C473F]">
                    Contraseña segura
                  </label>
                  <input
                    id="user-password"
                    type="password"
                    required
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                    placeholder="Mín. 8 chars, Mayús, número y símbolo"
                    className="mt-1 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
                  />
                </div>
              </>
            )}

            <div className="sm:col-span-2">
              <ImageUploadField
                label="Foto de perfil (opcional)"
                value={form.avatar}
                onChange={(nextAvatar) => setForm({ ...form, avatar: nextAvatar })}
                aspect="avatar"
                allowClear
                helperText="Sube un avatar JPG/PNG/WebP desde tu equipo o pega una URL."
                testIdPrefix="user-avatar-upload"
              />
            </div>
          </div>

          <div className="mt-4 flex justify-end">
            <button
              type="submit"
              data-testid="admin-save-user-button"
              className="rounded-full bg-[#141A16] px-5 py-2.5 text-xs font-semibold text-[#FAF8F3] transition-colors hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
            >
              {editingId ? 'Guardar cambios de cuenta' : 'Crear cuenta'}
            </button>
          </div>
        </form>
      )}

      <ul className="grid gap-3 sm:grid-cols-2">
        {users.map((account) => (
          <li
            key={account.id}
            data-testid={`admin-user-${account.id}`}
            className="flex items-center justify-between gap-3 rounded-2xl border border-[#1B2620]/10 bg-white p-4 shadow-[0_2px_12px_-6px_rgba(20,26,22,0.12)] transition-[border-color,box-shadow] duration-150 hover:border-[#C97A16]/45"
          >
            <div className="flex min-w-0 items-center gap-3">
              {account.avatar ? (
                <img
                  src={account.avatar}
                  alt={account.name}
                  className="h-11 w-11 shrink-0 rounded-full object-cover ring-1 ring-[#1B2620]/15"
                />
              ) : (
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#F2ECE0] text-[#141A16]">
                  {account.role === 'admin' ? (
                    <ShieldCheck className="h-5 w-5 text-[#C97A16]" />
                  ) : (
                    <User className="h-5 w-5 text-[#2F6B4F]" />
                  )}
                </span>
              )}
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
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                data-testid={`admin-edit-user-${account.id}`}
                onClick={() => handleOpenEdit(account)}
                aria-label={`Editar cuenta ${account.email}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#1B2620]/15 text-[#3C473F] hover:border-[#C97A16] hover:text-[#A55F0A] cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
              {account.role !== 'admin' && (
                <button
                  type="button"
                  onClick={() => handleRemoveUser(account.id)}
                  aria-label={`Eliminar cuenta ${account.email}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
