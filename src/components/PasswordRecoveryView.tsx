import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import type {
  AuthActionResult,
  PasswordResetRequestResult,
} from '../hooks/useAuth';
import {
  evaluatePasswordStrength,
  validateEmailField,
} from '../utils/authValidation';

interface PasswordRecoveryViewProps {
  readonly initialEmail?: string;
  readonly onRequestReset: (
    email: string,
  ) => PasswordResetRequestResult | Promise<PasswordResetRequestResult>;
  readonly onConfirmReset: (
    email: string,
    code: string,
    newPassword: string,
  ) => AuthActionResult | Promise<AuthActionResult>;
  readonly onBackToLogin: () => void;
  readonly onResetSuccess: (email: string) => void;
}

const STRENGTH_BAR_COLORS: Record<'vacia' | 'debil' | 'media' | 'fuerte', string> = {
  vacia: 'bg-[#E5DEC9]',
  debil: 'bg-[#D92D20]',
  media: 'bg-[#C97A16]',
  fuerte: 'bg-[#2F6B4F]',
};

export function PasswordRecoveryView({
  initialEmail = '',
  onRequestReset,
  onConfirmReset,
  onBackToLogin,
  onResetSuccess,
}: PasswordRecoveryViewProps) {
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState(initialEmail);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = evaluatePasswordStrength(newPassword);
  const strengthSegments =
    strength.score === 0
      ? 0
      : strength.score <= 2
        ? 1
        : strength.score === 3
          ? 2
          : strength.score === 4
            ? 3
            : 4;

  const handleRequestCode = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const emailErr = validateEmailField(email);
    if (emailErr) {
      setError(emailErr);
      return;
    }

    const result = await onRequestReset(email);
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setEmail(result.email);
    setGeneratedCode(result.code || null);
    setStep('reset');
  };

  const handleConfirmReset = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    if (codeInput.trim().length !== 6) {
      setError('Ingresa el código de verificación de 6 dígitos.');
      return;
    }
    if (!strength.isValid) {
      setError(
        'La nueva contraseña debe cumplir todos los requisitos de seguridad.',
      );
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Las contraseñas nuevas no coinciden.');
      return;
    }

    const result = await onConfirmReset(email, codeInput, newPassword);
    if (!result.ok) {
      setError(result.error ?? 'No fue posible actualizar la contraseña.');
      return;
    }

    onResetSuccess(email);
  };

  return (
    <div data-testid="password-recovery-view" className="mt-5 space-y-4">
      <button
        type="button"
        onClick={onBackToLogin}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C665E] transition-colors hover:text-[#141A16] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Volver a iniciar sesión
      </button>

      <div>
        <h3 className="font-display text-2xl font-semibold tracking-tight text-[#141A16]">
          Recuperar contraseña
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-[#5C665E]">
          {step === 'email'
            ? 'Ingresa tu correo registrado para generar un código de verificación de 6 dígitos.'
            : `Ingresa el código enviado a ${email} y define tu nueva contraseña segura.`}
        </p>
      </div>

      {/* Stepper Pill */}
      <div className="grid grid-cols-2 gap-2 text-[11px] font-semibold">
        <div
          className={`flex items-center gap-2 rounded-xl px-3 py-2 ${
            step === 'email'
              ? 'bg-[#141A16] text-[#FAF8F3]'
              : 'bg-[#2F6B4F]/15 text-[#2F6B4F]'
          }`}
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15 text-[10px]">
            {step === 'reset' ? <Check className="h-3 w-3" /> : '1'}
          </span>
          Verificar correo
        </div>
        <div
          className={`flex items-center gap-2 rounded-xl px-3 py-2 ${
            step === 'reset'
              ? 'bg-[#141A16] text-[#FAF8F3]'
              : 'bg-[#EFE9DC] text-[#6A746C]'
          }`}
        >
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/15 text-[10px]">
            2
          </span>
          Nueva contraseña
        </div>
      </div>

      {step === 'email' ? (
        <form onSubmit={handleRequestCode} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="recovery-email"
              className="block text-xs font-semibold text-[#2A352E]"
            >
              Correo de tu cuenta
            </label>
            <div className="relative mt-1.5">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D877F]" />
              <input
                id="recovery-email"
                data-testid="recovery-email-input"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
                placeholder="cliente@brasaolivo.co"
                className="h-11 w-full rounded-xl border border-[#1B2620]/15 bg-white pl-10 pr-4 text-sm text-[#141A16] placeholder:text-[#96A098] focus:border-[#C97A16] focus:ring-3 focus:ring-[#C97A16]/15 focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              data-testid="recovery-error"
              className="flex items-start gap-2 rounded-xl border border-[#D92D20]/30 bg-[#FEF3F2] px-3.5 py-2.5 text-xs font-medium text-[#B42318]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D92D20]" />
              <span>{error}</span>
            </p>
          )}

          <button
            type="submit"
            data-testid="recovery-request-button"
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#141A16] px-5 text-sm font-semibold text-[#FAF8F3] transition-[background-color,color,transform] duration-150 hover:bg-[#C97A16] hover:text-[#141A16] active:scale-[0.98] cursor-pointer"
          >
            <span>Generar código de verificación</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>
      ) : (
        <form onSubmit={handleConfirmReset} className="space-y-3.5" noValidate>
          {/* Generated local verification code box */}
          {generatedCode && (
            <div
              data-testid="recovery-demo-code"
              className="rounded-2xl border border-[#C97A16]/35 bg-[#F4EFE4] p-3.5 text-xs text-[#141A16]"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 shrink-0 text-[#A55F0A]" />
                  <span>
                    Código temporal:{' '}
                    <strong className="font-mono text-sm tracking-[0.2em] text-[#141A16] tabular-nums">
                      {generatedCode}
                    </strong>
                  </span>
                </div>
                <button
                  type="button"
                  data-testid="recovery-autofill-code"
                  onClick={() => {
                    setCodeInput(generatedCode);
                    setError(null);
                  }}
                  className="rounded-full bg-[#141A16] px-3 py-1 text-[11px] font-semibold text-[#FAF8F3] hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
                >
                  Usar código
                </button>
              </div>
              <p className="mt-1 text-[11px] text-[#5C665E]">
                Simulación local segura (válido por 10 minutos) para probar el cambio real de clave.
              </p>
            </div>
          )}

          {/* 6-digit code */}
          <div>
            <label
              htmlFor="recovery-code"
              className="block text-xs font-semibold text-[#2A352E]"
            >
              Código de verificación (6 dígitos)
            </label>
            <div className="relative mt-1">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D877F]" />
              <input
                id="recovery-code"
                data-testid="recovery-code-input"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value.replace(/\D/g, '').slice(0, 6));
                  setError(null);
                }}
                placeholder="000000"
                className="h-11 w-full rounded-xl border border-[#1B2620]/15 bg-white pl-10 pr-4 font-mono text-sm tracking-[0.25em] text-[#141A16] tabular-nums focus:border-[#C97A16] focus:ring-3 focus:ring-[#C97A16]/15 focus:outline-none"
              />
            </div>
          </div>

          {/* New strong password */}
          <div>
            <label
              htmlFor="recovery-new-password"
              className="block text-xs font-semibold text-[#2A352E]"
            >
              Nueva contraseña segura
            </label>
            <div className="relative mt-1">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D877F]" />
              <input
                id="recovery-new-password"
                data-testid="recovery-new-password-input"
                type={showNewPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => {
                  setNewPassword(e.target.value);
                  setError(null);
                }}
                placeholder="Mín. 8 caracteres, Mayús, número y símbolo"
                className="h-11 w-full rounded-xl border border-[#1B2620]/15 bg-white pl-10 pr-11 text-sm text-[#141A16] focus:border-[#C97A16] focus:ring-3 focus:ring-[#C97A16]/15 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                aria-label={showNewPassword ? 'Ocultar nueva contraseña' : 'Mostrar nueva contraseña'}
                className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#6F7A72] hover:bg-[#F2ECE0] cursor-pointer"
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>

            <div className="mt-2 rounded-xl border border-[#1B2620]/8 bg-[#F4EFE4] p-2.5">
              <div className="grid grid-cols-4 gap-1.5">
                {[1, 2, 3, 4].map((bar) => (
                  <span
                    key={bar}
                    className={`h-1.5 rounded-full transition-colors ${
                      bar <= strengthSegments
                        ? STRENGTH_BAR_COLORS[strength.level]
                        : 'bg-[#DFD7C4]'
                    }`}
                  />
                ))}
              </div>
              <ul className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 text-[10px]">
                {strength.rules.map((rule) => (
                  <li
                    key={rule.id}
                    className={`flex items-center gap-1 ${
                      rule.met ? 'font-semibold text-[#2F6B4F]' : 'text-[#667068]'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3 shrink-0" />
                    {rule.label}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Confirm new password */}
          <div>
            <label
              htmlFor="recovery-confirm-password"
              className="block text-xs font-semibold text-[#2A352E]"
            >
              Confirmar nueva contraseña
            </label>
            <div className="relative mt-1">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7D877F]" />
              <input
                id="recovery-confirm-password"
                data-testid="recovery-confirm-password-input"
                type={showConfirm ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => {
                  setConfirmPassword(e.target.value);
                  setError(null);
                }}
                placeholder="Repite tu nueva contraseña"
                className="h-11 w-full rounded-xl border border-[#1B2620]/15 bg-white pl-10 pr-11 text-sm text-[#141A16] focus:border-[#C97A16] focus:ring-3 focus:ring-[#C97A16]/15 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((prev) => !prev)}
                aria-label={showConfirm ? 'Ocultar confirmación' : 'Mostrar confirmación'}
                className="absolute right-1.5 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#6F7A72] hover:bg-[#F2ECE0] cursor-pointer"
              >
                {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {error && (
            <p
              role="alert"
              data-testid="recovery-error"
              className="flex items-start gap-2 rounded-xl border border-[#D92D20]/30 bg-[#FEF3F2] px-3.5 py-2.5 text-xs font-medium text-[#B42318]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D92D20]" />
              <span>{error}</span>
            </p>
          )}

          <button
            type="submit"
            data-testid="recovery-confirm-button"
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#141A16] px-5 text-sm font-semibold text-[#FAF8F3] transition-[background-color,color,transform] duration-150 hover:bg-[#2F6B4F] active:scale-[0.98] cursor-pointer"
          >
            <span>Guardar nueva contraseña</span>
            <Check className="h-4 w-4" />
          </button>
        </form>
      )}
    </div>
  );
}
