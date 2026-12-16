import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import type { AccountRole, BrandSettings } from '../types/restaurant';
import { DEFAULT_BRAND_SETTINGS } from '../hooks/useBrandSettings';
import {
  DEMO_ACCOUNTS,
  type AuthActionResult,
  type PasswordResetRequestResult,
} from '../hooks/useAuth';
import { useEscapeKey } from '../hooks/useEscapeKey';
import { BrandLogo } from './BrandLogo';
import { PasswordRecoveryView } from './PasswordRecoveryView';
import {
  evaluatePasswordStrength,
  validateEmailField,
  validateLoginForm,
  validateNameField,
  validateRegisterForm,
} from '../utils/authValidation';

interface AuthModalProps {
  readonly open: boolean;
  readonly brand?: BrandSettings;
  readonly initialMode: 'login' | 'register' | 'recovery';
  readonly onClose: () => void;
  readonly onLogin: (
    email: string,
    password: string,
    rememberMe?: boolean,
  ) => AuthActionResult;
  readonly onRegister: (input: {
    name: string;
    email: string;
    password: string;
  }) => AuthActionResult;
  readonly onLoginDemo: (role: AccountRole) => AuthActionResult;
  readonly onRequestPasswordReset: (
    email: string,
  ) => PasswordResetRequestResult | Promise<PasswordResetRequestResult>;
  readonly onConfirmPasswordReset: (
    email: string,
    code: string,
    newPassword: string,
  ) => AuthActionResult | Promise<AuthActionResult>;
}

type FieldName = 'name' | 'email' | 'password' | 'confirmPassword' | 'acceptTerms';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 30;

const STRENGTH_BAR_COLORS: Record<'vacia' | 'debil' | 'media' | 'fuerte', string> = {
  vacia: 'bg-[#E5DEC9]',
  debil: 'bg-[#D92D20]',
  media: 'bg-[#C97A16]',
  fuerte: 'bg-[#2F6B4F]',
};

export function AuthModal({
  open,
  brand = DEFAULT_BRAND_SETTINGS,
  initialMode,
  onClose,
  onLogin,
  onRegister,
  onLoginDemo,
  onRequestPasswordReset,
  onConfirmPasswordReset,
}: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register' | 'recovery'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockSecondsLeft, setLockSecondsLeft] = useState(0);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEscapeKey(open, onClose, dialogRef);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setServerError(null);
      setSuccessNotice(null);
      setSubmitted(false);
      setTouched({});
    }
  }, [open, initialMode]);

  useEffect(() => {
    if (lockSecondsLeft <= 0) return;
    const timer = window.setInterval(() => {
      setLockSecondsLeft((prev) => {
        if (prev <= 1) {
          setFailedAttempts(0);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockSecondsLeft]);

  const strength = evaluatePasswordStrength(password);

  const loginErrors = validateLoginForm({ email, password });
  const registerErrors = validateRegisterForm({
    name,
    email,
    password,
    confirmPassword,
    acceptTerms,
  });

  const activeErrors = mode === 'login' ? loginErrors : registerErrors;

  const showError = (field: FieldName): string | undefined => {
    if (!submitted && !touched[field]) return undefined;
    return (activeErrors as Record<string, string | undefined>)[field];
  };

  const isFieldValid = (field: FieldName): boolean => {
    if (!touched[field] && !submitted) return false;
    if (field === 'name') return Boolean(name.trim()) && !validateNameField(name);
    if (field === 'email') return Boolean(email.trim()) && !validateEmailField(email);
    if (field === 'confirmPassword') {
      return Boolean(confirmPassword) && password === confirmPassword;
    }
    return false;
  };

  const markTouched = (field: FieldName) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleCapsLock = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (typeof event.getModifierState === 'function') {
      setCapsLockOn(event.getModifierState('CapsLock'));
    }
  };

  const resetAllFields = () => {
    setName('');
    setEmail('');
    setPassword('');
    setConfirmPassword('');
    setAcceptTerms(false);
    setTouched({});
    setSubmitted(false);
    setServerError(null);
    setSuccessNotice(null);
  };

  const switchMode = (nextMode: 'login' | 'register' | 'recovery') => {
    setMode(nextMode);
    setSubmitted(false);
    setTouched({});
    setServerError(null);
    if (nextMode !== 'login') setSuccessNotice(null);
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    setServerError(null);

    if (mode === 'login' && lockSecondsLeft > 0) {
      setServerError(
        `Demasiados intentos fallidos. Espera ${lockSecondsLeft}s antes de volver a intentar.`,
      );
      return;
    }

    if (Object.keys(activeErrors).length > 0) {
      return;
    }

    if (mode === 'login') {
      const result = onLogin(email, password, rememberMe);
      if (!result.ok) {
        const nextAttempts = failedAttempts + 1;
        setFailedAttempts(nextAttempts);
        if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
          setLockSecondsLeft(LOCKOUT_SECONDS);
          setServerError(
            `Cuenta bloqueada temporalmente por seguridad (${LOCKOUT_SECONDS}s) tras ${MAX_FAILED_ATTEMPTS} intentos fallidos.`,
          );
        } else {
          const remaining = MAX_FAILED_ATTEMPTS - nextAttempts;
          setServerError(
            nextAttempts >= 3
              ? `${result.error} Te quedan ${remaining} ${remaining === 1 ? 'intento' : 'intentos'}.`
              : result.error ?? 'Credenciales inválidas.',
          );
        }
        return;
      }
      setFailedAttempts(0);
      resetAllFields();
      onClose();
      return;
    }

    const result = onRegister({ name, email, password });
    if (!result.ok) {
      setServerError(result.error ?? 'No fue posible crear la cuenta.');
      return;
    }

    resetAllFields();
    onClose();
  };

  const handleDemoAccess = (target: AccountRole) => {
    const result = onLoginDemo(target);
    if (!result.ok) {
      setServerError(result.error ?? 'No fue posible acceder con la cuenta demo.');
      return;
    }
    setFailedAttempts(0);
    setLockSecondsLeft(0);
    resetAllFields();
    onClose();
  };

  const handlePasswordResetSuccess = (recoveredEmail: string) => {
    setEmail(recoveredEmail);
    setPassword('');
    setFailedAttempts(0);
    setLockSecondsLeft(0);
    setServerError(null);
    setSubmitted(false);
    setTouched({});
    setSuccessNotice(
      '¡Contraseña actualizada! Inicia sesión ahora con tu nueva clave.',
    );
    setMode('login');
  };

  const nameError = showError('name');
  const emailError = showError('email');
  const passwordError = showError('password');
  const confirmError = showError('confirmPassword');
  const termsError = showError('acceptTerms');
  const strengthSegments =
    strength.score === 0 ? 0 : strength.score <= 2 ? 1 : strength.score === 3 ? 2 : strength.score === 4 ? 3 : 4;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0D120F]/80 p-3 sm:p-5 backdrop-blur-md"
        >
          <motion.div
            ref={dialogRef}
            initial={{ opacity: 0, scale: 0.96, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 10 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={mode === 'login' ? 'Iniciar sesión' : 'Crear cuenta cliente'}
            tabIndex={-1}
            data-testid="auth-modal"
            className="relative grid max-h-[92vh] w-full max-w-[860px] grid-cols-1 overflow-hidden rounded-[28px] bg-[#FAF8F3] text-[#1B2620] shadow-[0_32px_90px_-20px_rgba(0,0,0,0.75)] ring-1 ring-white/15 lg:grid-cols-[0.92fr_1.08fr]"
          >
            {/* Left Editorial Showcase Panel (Desktop) */}
            <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#141A16] p-8 text-[#FAF8F3] lg:flex">
              <img
                src={
                  mode === 'login'
                    ? '/dishes/negroni-ahumado.jpg'
                    : '/dishes/picanha-brasa.jpg'
                }
                alt="Experiencia gastronómica Brasa y Olivo"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55 transition-opacity duration-500"
              />
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D120F] via-[#141A16]/80 to-[#141A16]/55" />

              {/* Top Brand Pill */}
              <div className="relative z-10 flex items-center gap-3">
                <BrandLogo brand={brand} size="md" />
                <div>
                  <p className="font-display text-lg font-semibold leading-tight tracking-tight text-[#FAF8F3]">
                    {brand.name}
                  </p>
                  <p className="text-[11px] uppercase tracking-[0.16em] text-[#C9D1CB]">
                    {brand.tagline}
                  </p>
                </div>
              </div>

              {/* Center Editorial Copy */}
              <div className="relative z-10 my-auto py-8">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5A243]/35 bg-[#141A16]/65 px-3 py-1 text-[11px] font-semibold text-[#F2BA68] backdrop-blur-sm">
                  <Sparkles className="h-3.5 w-3.5" />
                  {mode === 'login' ? 'Acceso a tu mesa' : 'Membresía sin costo'}
                </span>
                <h2 className="font-display mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-[#FAF8F3] [text-wrap:balance]">
                  {mode === 'login'
                    ? 'Tu mesa y tus pedidos, siempre sincronizados.'
                    : 'Crea tu cuenta y vive la carta sin fricción.'}
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-[#CBD3CD] [text-wrap:pretty]">
                  {mode === 'login'
                    ? 'Sigue cada comanda en tiempo real desde que la administración la confirma hasta que sale de la brasa.'
                    : 'Guarda tus platos favoritos, recibe confirmación inmediata de cocina y repite tus órdenes favoritas.'}
                </p>

                <ul className="mt-6 space-y-2.5 text-xs text-[#E4EAE5]">
                  <li className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2F6B4F]/40 text-[#98D9B6] ring-1 ring-[#2F6B4F]/70">
                      <Check className="h-3 w-3" />
                    </span>
                    Seguimiento en vivo de confirmación y cocina
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2F6B4F]/40 text-[#98D9B6] ring-1 ring-[#2F6B4F]/70">
                      <Check className="h-3 w-3" />
                    </span>
                    Checkout rápido con tus datos prellenados
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#2F6B4F]/40 text-[#98D9B6] ring-1 ring-[#2F6B4F]/70">
                      <Check className="h-3 w-3" />
                    </span>
                    Acceso por rol: Visitante, Cliente y Administrador
                  </li>
                </ul>
              </div>

              {/* Bottom Trust Footnote */}
              <div className="relative z-10 rounded-2xl border border-white/10 bg-black/35 px-4 py-3 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-xs font-medium text-[#E4EAE5]">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#E5A243]" />
                  <span>Validación de seguridad activa y control de sesiones</span>
                </div>
              </div>
            </aside>

            {/* Right Interactive Form Column */}
            <div className="flex max-h-[92vh] flex-col overflow-y-auto bg-[#FAF8F3] p-6 sm:p-8">
              {/* Top Mobile Brand + Close Button */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 lg:hidden">
                  <BrandLogo brand={brand} size="sm" />
                  <span className="font-display text-base font-semibold text-[#141A16]">
                    {brand.name}
                  </span>
                </div>

                <div className="hidden lg:block">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#8A6228]">
                    Portal de acceso
                  </p>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar ventana de acceso"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-[#1B2620]/10 bg-white text-[#4A554D] shadow-xs transition-[background-color,color,transform] duration-150 hover:bg-[#141A16] hover:text-[#FAF8F3] active:scale-95 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Segmented Switcher or Password Recovery View */}
              {mode === 'recovery' ? (
                <PasswordRecoveryView
                  initialEmail={email}
                  onRequestReset={onRequestPasswordReset}
                  onConfirmReset={onConfirmPasswordReset}
                  onBackToLogin={() => switchMode('login')}
                  onResetSuccess={handlePasswordResetSuccess}
                />
              ) : (
                <>
                  <div className="mt-4 grid grid-cols-2 rounded-2xl bg-[#EFE9DC] p-1.5 ring-1 ring-[#1B2620]/6">
                    <button
                      type="button"
                      data-testid="auth-tab-login"
                      onClick={() => switchMode('login')}
                      className={`relative z-10 rounded-xl py-2.5 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                        mode === 'login'
                          ? 'text-[#FAF8F3]'
                          : 'text-[#4C574F] hover:text-[#141A16]'
                      }`}
                    >
                      {mode === 'login' && (
                        <motion.span
                          layoutId="auth-mode-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 -z-10 rounded-xl bg-[#141A16] shadow-sm"
                        />
                      )}
                      Iniciar sesión
                    </button>
                    <button
                      type="button"
                      data-testid="auth-tab-register"
                      onClick={() => switchMode('register')}
                      className={`relative z-10 rounded-xl py-2.5 text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                        mode === 'register'
                          ? 'text-[#FAF8F3]'
                          : 'text-[#4C574F] hover:text-[#141A16]'
                      }`}
                    >
                      {mode === 'register' && (
                        <motion.span
                          layoutId="auth-mode-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 -z-10 rounded-xl bg-[#141A16] shadow-sm"
                        />
                      )}
                      Crear cuenta
                    </button>
                  </div>

                  {/* Heading */}
                  <div className="mt-5">
                    <h3 className="font-display text-2xl font-semibold tracking-tight text-[#141A16] [text-wrap:balance]">
                      {mode === 'login' ? 'Inicia sesión en tu cuenta' : 'Regístrate como cliente'}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[#5C665E]">
                      {mode === 'login'
                        ? 'Ingresa con tu correo registrado como Cliente o Administrador.'
                        : 'Completa tus datos con una contraseña segura para empezar.'}
                    </p>
                  </div>

                  {successNotice && (
                    <div
                      role="status"
                      data-testid="auth-success-notice"
                      className="mt-4 flex items-center gap-2 rounded-xl border border-[#2F6B4F]/30 bg-[#2F6B4F]/10 px-3.5 py-2.5 text-xs font-semibold text-[#2F6B4F]"
                    >
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>{successNotice}</span>
                    </div>
                  )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                {/* Full Name (Register only) */}
                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-semibold text-[#2A352E]"
                    >
                      Nombre completo
                    </label>
                    <div className="relative mt-1.5">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D877F]" />
                      <input
                        id="auth-name"
                        type="text"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        onBlur={() => markTouched('name')}
                        aria-invalid={Boolean(nameError)}
                        aria-describedby={nameError ? 'auth-name-error' : undefined}
                        placeholder="Ej: Valeria Cruz Gómez"
                        className={`h-11 w-full rounded-xl border bg-white pl-10 pr-10 text-sm text-[#141A16] placeholder:text-[#96A098] transition-[border-color,box-shadow] duration-150 focus:outline-none ${
                          nameError
                            ? 'border-[#D92D20] ring-3 ring-[#D92D20]/10'
                            : 'border-[#1B2620]/15 focus:border-[#C97A16] focus:ring-3 focus:ring-[#C97A16]/15'
                        }`}
                      />
                      {nameError && (
                        <AlertCircle className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D92D20]" />
                      )}
                      {!nameError && isFieldValid('name') && (
                        <CheckCircle2 className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2F6B4F]" />
                      )}
                    </div>
                    {nameError && (
                      <p
                        id="auth-name-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-[#B42318]"
                      >
                        {nameError}
                      </p>
                    )}
                  </div>
                )}

                {/* Email */}
                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-semibold text-[#2A352E]"
                  >
                    Correo electrónico
                  </label>
                  <div className="relative mt-1.5">
                    <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D877F]" />
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onBlur={() => markTouched('email')}
                      aria-invalid={Boolean(emailError)}
                      aria-describedby={emailError ? 'auth-email-error' : undefined}
                      placeholder="tu.correo@ejemplo.com"
                      className={`h-11 w-full rounded-xl border bg-white pl-10 pr-10 text-sm text-[#141A16] placeholder:text-[#96A098] transition-[border-color,box-shadow] duration-150 focus:outline-none ${
                        emailError
                          ? 'border-[#D92D20] ring-3 ring-[#D92D20]/10'
                          : 'border-[#1B2620]/15 focus:border-[#C97A16] focus:ring-3 focus:ring-[#C97A16]/15'
                      }`}
                    />
                    {emailError && (
                      <AlertCircle className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D92D20]" />
                    )}
                    {!emailError && isFieldValid('email') && (
                      <CheckCircle2 className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#2F6B4F]" />
                    )}
                  </div>
                  {emailError && (
                    <p
                      id="auth-email-error"
                      role="alert"
                      className="mt-1 text-xs font-medium text-[#B42318]"
                    >
                      {emailError}
                    </p>
                  )}
                </div>

                {/* Password */}
                <div>
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="auth-password"
                      className="block text-xs font-semibold text-[#2A352E]"
                    >
                      Contraseña
                    </label>
                    {capsLockOn && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#A55F0A]">
                        <ShieldAlert className="h-3 w-3" />
                        Bloq Mayús activo
                      </span>
                    )}
                  </div>
                  <div className="relative mt-1.5">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D877F]" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={
                        mode === 'login' ? 'current-password' : 'new-password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onBlur={() => markTouched('password')}
                      onKeyUp={handleCapsLock}
                      aria-invalid={Boolean(passwordError)}
                      aria-describedby={passwordError ? 'auth-password-error' : undefined}
                      placeholder={
                        mode === 'login'
                          ? 'Ingresa tu contraseña'
                          : 'Mín. 8 caracteres con símbolo y número'
                      }
                      className={`h-11 w-full rounded-xl border bg-white pl-10 pr-11 text-sm text-[#141A16] placeholder:text-[#96A098] transition-[border-color,box-shadow] duration-150 focus:outline-none ${
                        passwordError
                          ? 'border-[#D92D20] ring-3 ring-[#D92D20]/10'
                          : 'border-[#1B2620]/15 focus:border-[#C97A16] focus:ring-3 focus:ring-[#C97A16]/15'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                      className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#6F7A72] transition-colors hover:bg-[#F2ECE0] hover:text-[#141A16] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                  {passwordError && (
                    <p
                      id="auth-password-error"
                      role="alert"
                      className="mt-1 text-xs font-medium text-[#B42318]"
                    >
                      {passwordError}
                    </p>
                  )}

                  {/* Password Strength Meter & Live Rules (Register only) */}
                  {mode === 'register' && (
                    <div
                      data-testid="password-strength-meter"
                      className="mt-2.5 rounded-xl border border-[#1B2620]/8 bg-[#F4EFE4] p-3"
                    >
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span className="text-[#4A554D]">Seguridad de contraseña</span>
                        {strength.label && (
                          <span
                            className={
                              strength.level === 'fuerte'
                                ? 'text-[#2F6B4F]'
                                : strength.level === 'media'
                                  ? 'text-[#A55F0A]'
                                  : 'text-[#B42318]'
                            }
                          >
                            {strength.label}
                          </span>
                        )}
                      </div>
                      <div className="mt-2 grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((bar) => (
                          <span
                            key={bar}
                            className={`h-1.5 rounded-full transition-colors duration-200 ${
                              bar <= strengthSegments
                                ? STRENGTH_BAR_COLORS[strength.level]
                                : 'bg-[#DFD7C4]'
                            }`}
                          />
                        ))}
                      </div>
                      <ul className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                        {strength.rules.map((rule) => (
                          <li
                            key={rule.id}
                            className={`flex items-center gap-1.5 transition-colors ${
                              rule.met ? 'font-medium text-[#2F6B4F]' : 'text-[#667068]'
                            }`}
                          >
                            <span
                              className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full ${
                                rule.met
                                  ? 'bg-[#2F6B4F] text-white'
                                  : 'border border-[#BFC6C0] bg-white'
                              }`}
                            >
                              {rule.met && <Check className="h-2.5 w-2.5" />}
                            </span>
                            {rule.label}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>

                {/* Confirm Password (Register only) */}
                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="auth-confirm-password"
                      className="block text-xs font-semibold text-[#2A352E]"
                    >
                      Confirmar contraseña
                    </label>
                    <div className="relative mt-1.5">
                      <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D877F]" />
                      <input
                        id="auth-confirm-password"
                        type={showConfirm ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        onBlur={() => markTouched('confirmPassword')}
                        aria-invalid={Boolean(confirmError)}
                        aria-describedby={confirmError ? 'auth-confirm-error' : undefined}
                        placeholder="Repite exactamente tu contraseña"
                        className={`h-11 w-full rounded-xl border bg-white pl-10 pr-11 text-sm text-[#141A16] placeholder:text-[#96A098] transition-[border-color,box-shadow] duration-150 focus:outline-none ${
                          confirmError
                            ? 'border-[#D92D20] ring-3 ring-[#D92D20]/10'
                            : 'border-[#1B2620]/15 focus:border-[#C97A16] focus:ring-3 focus:ring-[#C97A16]/15'
                        }`}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((prev) => !prev)}
                        aria-label={
                          showConfirm
                            ? 'Ocultar confirmación de contraseña'
                            : 'Mostrar confirmación de contraseña'
                        }
                        className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#6F7A72] transition-colors hover:bg-[#F2ECE0] hover:text-[#141A16] cursor-pointer"
                      >
                        {showConfirm ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                    {confirmError ? (
                      <p
                        id="auth-confirm-error"
                        role="alert"
                        className="mt-1 text-xs font-medium text-[#B42318]"
                      >
                        {confirmError}
                      </p>
                    ) : (
                      isFieldValid('confirmPassword') && (
                        <p className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#2F6B4F]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Las contraseñas coinciden
                        </p>
                      )
                    )}
                  </div>
                )}

                {/* Login options: Remember me + Forgot password */}
                {mode === 'login' && (
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <label className="inline-flex items-center gap-2 font-medium text-[#3C473F] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded border-[#1B2620]/25 accent-[#141A16] cursor-pointer"
                      />
                      Recordar mi sesión
                    </label>
                    <button
                      type="button"
                      data-testid="forgot-password-button"
                      onClick={() => switchMode('recovery')}
                      className="font-semibold text-[#A55F0A] transition-colors hover:text-[#141A16] cursor-pointer"
                    >
                      ¿Olvidaste tu contraseña?
                    </button>
                  </div>
                )}

                {/* Terms Checkbox (Register only) */}
                {mode === 'register' && (
                  <div>
                    <label className="flex items-start gap-2.5 text-xs leading-relaxed text-[#4A554D] cursor-pointer">
                      <input
                        id="auth-terms"
                        type="checkbox"
                        checked={acceptTerms}
                        onChange={(e) => {
                          setAcceptTerms(e.target.checked);
                          markTouched('acceptTerms');
                        }}
                        aria-invalid={Boolean(termsError)}
                        className="mt-0.5 h-4 w-4 shrink-0 rounded border-[#1B2620]/25 accent-[#141A16] cursor-pointer"
                      />
                      <span>
                        Acepto los{' '}
                        <strong className="font-semibold text-[#141A16]">
                          términos de servicio
                        </strong>{' '}
                        y el tratamiento de datos de Brasa &amp; Olivo.
                      </span>
                    </label>
                    {termsError && (
                      <p role="alert" className="mt-1 text-xs font-medium text-[#B42318]">
                        {termsError}
                      </p>
                    )}
                  </div>
                )}

                {/* Server / Lockout Alert */}
                {serverError && (
                  <div
                    role="alert"
                    data-testid="auth-server-error"
                    className="flex items-start gap-2.5 rounded-xl border border-[#D92D20]/30 bg-[#FEF3F2] px-3.5 py-2.5 text-xs font-medium text-[#B42318]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D92D20]" />
                    <span className="tabular-nums">{serverError}</span>
                  </div>
                )}

                {/* Primary CTA */}
                <button
                  type="submit"
                  disabled={mode === 'login' && lockSecondsLeft > 0}
                  data-testid="auth-submit-button"
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#141A16] px-5 text-sm font-semibold text-[#FAF8F3] shadow-[0_10px_24px_-12px_rgba(20,26,22,0.85)] transition-[background-color,color,transform,box-shadow] duration-150 hover:bg-[#C97A16] hover:text-[#141A16] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 cursor-pointer"
                >
                  {mode === 'login' && lockSecondsLeft > 0 ? (
                    <span className="tabular-nums">
                      Reintentar en {lockSecondsLeft}s
                    </span>
                  ) : (
                    <>
                      <span>
                        {mode === 'login'
                          ? 'Iniciar sesión'
                          : 'Crear mi cuenta cliente'}
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              {/* Tasteful Divider + Quick Role Demo Buttons */}
              <div className="mt-5">
                <div className="relative flex items-center justify-center">
                  <div className="h-px flex-1 bg-[#1B2620]/10" />
                  <span className="px-3 text-[11px] font-medium text-[#707A72]">
                    Acceso rápido de demostración
                  </span>
                  <div className="h-px flex-1 bg-[#1B2620]/10" />
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    data-testid="demo-login-client"
                    onClick={() => handleDemoAccess('cliente')}
                    className="group flex items-center gap-2.5 rounded-xl border border-[#1B2620]/12 bg-white px-3 py-2.5 text-left transition-[border-color,box-shadow,transform] duration-150 hover:border-[#2F6B4F] hover:shadow-xs active:scale-[0.98] cursor-pointer"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#2F6B4F]/12 text-[#2F6B4F]">
                      <User className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#141A16]">Cliente</p>
                      <p className="truncate text-[10px] text-[#667068]">
                        {DEMO_ACCOUNTS.cliente.email}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    data-testid="demo-login-admin"
                    onClick={() => handleDemoAccess('admin')}
                    className="group flex items-center gap-2.5 rounded-xl border border-[#C97A16]/35 bg-[#141A16] px-3 py-2.5 text-left text-[#FAF8F3] transition-[background-color,border-color,transform] duration-150 hover:border-[#E5A243] hover:bg-[#1E2821] active:scale-[0.98] cursor-pointer"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#C97A16]/20 text-[#F2BA68]">
                      <ShieldCheck className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#FAF8F3]">Admin CRUD</p>
                      <p className="truncate text-[10px] text-[#B6BEB8]">
                        {DEMO_ACCOUNTS.admin.email}
                      </p>
                    </div>
                  </button>
                </div>
              </div>
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
