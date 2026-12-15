import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Eye,
  EyeOff,
  Flame,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import type { AccountRole } from '../types/restaurant';
import { DEMO_ACCOUNTS, type AuthActionResult } from '../hooks/useAuth';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface AuthModalProps {
  readonly open: boolean;
  readonly initialMode: 'login' | 'register';
  readonly onClose: () => void;
  readonly onLogin: (email: string, password: string) => AuthActionResult;
  readonly onRegister: (input: {
    name: string;
    email: string;
    password: string;
  }) => AuthActionResult;
  readonly onLoginDemo: (role: AccountRole) => AuthActionResult;
}

export function AuthModal({
  open,
  initialMode,
  onClose,
  onLogin,
  onRegister,
  onLoginDemo,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEscapeKey(open, onClose);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setError(null);
    }
  }, [open, initialMode]);

  const resetFields = () => {
    setName('');
    setEmail('');
    setPassword('');
    setError(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const result =
      mode === 'login'
        ? onLogin(email, password)
        : onRegister({ name, email, password });

    if (!result.ok) {
      setError(result.error ?? 'No fue posible completar la acción.');
      return;
    }

    resetFields();
    onClose();
  };

  const handleDemoAccess = (target: AccountRole) => {
    const result = onLoginDemo(target);
    if (!result.ok) {
      setError(result.error ?? 'No fue posible acceder con la cuenta demo.');
      return;
    }
    resetFields();
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141A16]/80 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta cliente'}
            data-testid="auth-modal"
            className="relative w-full max-w-md overflow-hidden rounded-3xl bg-[#FAF8F3] text-[#1B2620] shadow-2xl"
          >
            {/* Header */}
            <div className="bg-[#141A16] px-6 py-5 text-[#FAF8F3]">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#C97A16]/20 text-[#E5A243]">
                    <Flame className="h-4 w-4" />
                  </span>
                  <div>
                    <h2 className="font-display text-xl font-semibold leading-none">
                      {mode === 'login' ? 'Bienvenido de vuelta' : 'Únete a Brasa & Olivo'}
                    </h2>
                    <p className="mt-1 text-xs text-[#A8B2AA]">
                      {mode === 'login'
                        ? 'Accede como Cliente o Administrador'
                        : 'Crea tu cuenta de cliente en segundos'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar ventana de acceso"
                  className="flex h-8 w-8 items-center justify-center rounded-full text-[#B8C2BA] hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Mode Switch */}
              <div className="mt-4 grid grid-cols-2 gap-1.5 rounded-xl bg-white/10 p-1">
                <button
                  type="button"
                  data-testid="auth-tab-login"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    mode === 'login'
                      ? 'bg-[#C97A16] text-[#141A16]'
                      : 'text-[#D6DDD8] hover:text-white'
                  }`}
                >
                  <LogIn className="h-3.5 w-3.5" />
                  Iniciar sesión
                </button>
                <button
                  type="button"
                  data-testid="auth-tab-register"
                  onClick={() => {
                    setMode('register');
                    setError(null);
                  }}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-colors cursor-pointer ${
                    mode === 'register'
                      ? 'bg-[#C97A16] text-[#141A16]'
                      : 'text-[#D6DDD8] hover:text-white'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Registrarse
                </button>
              </div>
            </div>

            {/* Form Body */}
            <div className="p-6">
              <form onSubmit={handleSubmit} className="space-y-3.5" noValidate>
                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-semibold text-[#3C473F]"
                    >
                      Nombre completo
                    </label>
                    <div className="relative mt-1">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D877F]" />
                      <input
                        id="auth-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Ej: Laura Mendoza"
                        className="w-full rounded-xl border border-[#1B2620]/15 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#141A16] placeholder:text-[#89928B] focus:border-[#C97A16] focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-semibold text-[#3C473F]"
                  >
                    Correo electrónico
                  </label>
                  <div className="relative mt-1">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D877F]" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="correo@ejemplo.com"
                      className="w-full rounded-xl border border-[#1B2620]/15 bg-white py-2.5 pl-10 pr-3.5 text-sm text-[#141A16] placeholder:text-[#89928B] focus:border-[#C97A16] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-xs font-semibold text-[#3C473F]"
                  >
                    Contraseña
                  </label>
                  <div className="relative mt-1">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D877F]" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full rounded-xl border border-[#1B2620]/15 bg-white py-2.5 pl-10 pr-10 text-sm text-[#141A16] placeholder:text-[#89928B] focus:border-[#C97A16] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#7D877F] hover:text-[#141A16] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-medium text-red-700"
                  >
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  data-testid="auth-submit-button"
                  className="w-full rounded-full bg-[#141A16] py-3 text-sm font-semibold text-[#FAF8F3] transition-colors hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
                >
                  {mode === 'login' ? 'Entrar a mi cuenta' : 'Crear cuenta de cliente'}
                </button>
              </form>

              {/* Quick Demo Access */}
              <div className="mt-5 rounded-2xl border border-[#C97A16]/25 bg-[#F2ECE0]/80 p-4">
                <p className="text-xs font-semibold text-[#141A16]">
                  Acceso rápido de prueba por rol
                </p>
                <p className="mt-0.5 text-[11px] text-[#5C665E]">
                  Prueba el flujo completo sin escribir credenciales:
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="demo-login-client"
                    onClick={() => handleDemoAccess('cliente')}
                    className="flex flex-col items-start rounded-xl border border-[#1B2620]/10 bg-white p-2.5 text-left transition-colors hover:border-[#2F6B4F] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#2F6B4F]">
                      <User className="h-3.5 w-3.5" />
                      Cliente
                    </span>
                    <span className="mt-0.5 truncate text-[10px] text-[#5C665E]">
                      {DEMO_ACCOUNTS.cliente.email}
                    </span>
                  </button>

                  <button
                    type="button"
                    data-testid="demo-login-admin"
                    onClick={() => handleDemoAccess('admin')}
                    className="flex flex-col items-start rounded-xl border border-[#C97A16]/35 bg-[#141A16] p-2.5 text-left text-[#FAF8F3] transition-colors hover:bg-[#1E2922] cursor-pointer"
                  >
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#E5A243]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Admin CRUD
                    </span>
                    <span className="mt-0.5 truncate text-[10px] text-[#B6BEB8]">
                      {DEMO_ACCOUNTS.admin.email}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
