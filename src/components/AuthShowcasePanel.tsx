import { Check, ShieldCheck, Sparkles } from 'lucide-react';
import type { BrandSettings } from '../types/restaurant';
import { BrandLogo } from './BrandLogo';

interface AuthShowcasePanelProps {
  readonly brand: BrandSettings;
  readonly mode: 'login' | 'register' | 'recovery';
}

export function AuthShowcasePanel({ brand, mode }: AuthShowcasePanelProps) {
  const isRegister = mode === 'register';
  const isRecovery = mode === 'recovery';

  return (
    <aside className="relative hidden flex-col justify-between overflow-hidden bg-[#141A16] p-8 text-[#FAF8F3] lg:flex">
      <img
        src={
          isRegister
            ? '/dishes/picanha-brasa.jpg'
            : '/dishes/negroni-ahumado.jpg'
        }
        alt={`Experiencia gastronómica ${brand.name}`}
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
          {isRecovery
            ? 'Recuperación segura'
            : isRegister
              ? 'Membresía sin costo'
              : 'Acceso a tu mesa'}
        </span>
        <h2 className="font-display mt-4 text-3xl font-semibold leading-[1.12] tracking-tight text-[#FAF8F3] [text-wrap:balance]">
          {isRecovery
            ? 'Recupera tu acceso en menos de un minuto.'
            : isRegister
              ? 'Crea tu cuenta y vive la carta sin fricción.'
              : 'Tu mesa y tus pedidos, siempre sincronizados.'}
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#CBD3CD] [text-wrap:pretty]">
          {isRecovery
            ? 'Generamos un código temporal de 6 dígitos validado contra tu cuenta para definir una nueva contraseña segura.'
            : isRegister
              ? 'Guarda tus platos favoritos, recibe confirmación inmediata de cocina y repite tus órdenes favoritas.'
              : 'Sigue cada comanda en tiempo real desde que la administración la confirma hasta que sale de la brasa.'}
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
            Checkout y reservas rápidas con datos prellenados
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
  );
}
