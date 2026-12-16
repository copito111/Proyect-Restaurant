import { useState } from 'react';
import {
  AlertCircle,
  ArrowUp,
  Calendar,
  CheckCircle2,
  Clock,
  Github,
  Instagram,
  Mail,
  MapPin,
  Phone,
  Send,
  ShieldCheck,
  Sparkles,
  Truck,
  UtensilsCrossed,
} from 'lucide-react';
import type { BrandSettings, UserRole } from '../types/restaurant';
import { DEFAULT_BRAND_SETTINGS } from '../hooks/useBrandSettings';
import { validateEmailField } from '../utils/authValidation';
import { BrandLogo } from './BrandLogo';

interface FooterProps {
  readonly brand?: BrandSettings;
  readonly role: UserRole;
  readonly onOpenReservation: () => void;
  readonly onOpenCart: () => void;
  readonly onOpenOrders: () => void;
  readonly onOpenAuth: () => void;
  readonly onOpenSideMenu: () => void;
}

const SCHEDULE: readonly {
  readonly days: string;
  readonly hours: string;
  readonly muted?: boolean;
}[] = [
  { days: 'Mar – Jue', hours: '12:00 m. – 10:30 p.m.' },
  { days: 'Vie – Sáb', hours: '12:00 m. – 11:30 p.m.' },
  { days: 'Domingos', hours: '12:00 m. – 9:30 p.m.' },
  { days: 'Lunes', hours: 'Descanso y maduración', muted: true },
];

export function Footer({
  brand = DEFAULT_BRAND_SETTINGS,
  role,
  onOpenReservation,
  onOpenCart,
  onOpenOrders,
  onOpenAuth,
  onOpenSideMenu,
}: FooterProps) {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterError, setNewsletterError] = useState<string | null>(null);
  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null);

  const handleSubscribe = (event: React.FormEvent) => {
    event.preventDefault();
    const error = validateEmailField(newsletterEmail);
    if (error) {
      setNewsletterError(error);
      return;
    }
    setNewsletterError(null);
    setSubscribedEmail(newsletterEmail.trim().toLowerCase());
    setNewsletterEmail('');
  };

  const handleScrollTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer
      data-testid="site-footer"
      className="relative overflow-hidden bg-[#101612] text-[#CBD3CD]"
    >
      {/* Subtle top ambient ember line */}
      <div
        aria-hidden="true"
        className="pointer-events-none h-px w-full bg-gradient-to-r from-transparent via-[#C97A16]/60 to-transparent"
      />

      <div className="mx-auto max-w-7xl px-4 pt-14 pb-24 sm:px-6 sm:pb-8 lg:px-8 2xl:max-w-[1520px]">
        {/* Top Editorial Reservation Banner */}
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#19221C] via-[#141A16] to-[#1C211A] p-6 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.85)] sm:p-8 lg:p-10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#C97A16]/14 blur-3xl"
          />
          <div className="relative z-10 flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5A243]/30 bg-[#C97A16]/12 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F2BA68]">
                <Sparkles className="h-3.5 w-3.5" />
                Experiencia en Terraza Olivo · Neiva
              </span>
              <h2 className="font-display mt-3 text-2xl font-semibold tracking-tight text-[#FAF8F3] sm:text-3xl [text-wrap:balance]">
                ¿Listo para sentarte frente a la brasa?
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#B2BCB4] [text-wrap:pretty]">
                Asegura tu mesa en la barra de fuego o en el salón principal sin costo de reserva, o realiza tu pedido directo a domicilio.
              </p>
            </div>

            <div className="flex w-full flex-wrap items-center gap-3 sm:w-auto">
              <button
                type="button"
                onClick={onOpenReservation}
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-[#C97A16] px-6 text-sm font-semibold text-[#141A16] shadow-lg shadow-black/25 transition-[background-color,transform] duration-150 hover:bg-[#DDA03A] active:scale-[0.98] sm:flex-initial cursor-pointer"
              >
                <Calendar className="h-4 w-4" />
                Reservar mesa
              </button>
              <a
                href="#carta"
                className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-white/15 bg-white/5 px-6 text-sm font-semibold text-[#FAF8F3] transition-[border-color,background-color] duration-150 hover:border-[#C97A16] hover:bg-white/10 sm:flex-initial"
              >
                <UtensilsCrossed className="h-4 w-4 text-[#E5A243]" />
                Explorar la carta
              </a>
            </div>
          </div>
        </div>

        {/* Main 4-Column Footer Grid */}
        <div className="grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-12">
          {/* Column 1: Brand & Essence */}
          <div className="lg:col-span-4">
            <a href="#inicio" className="inline-flex items-center gap-3">
              <BrandLogo brand={brand} size="lg" />
              <div>
                <span className="font-display block text-xl font-semibold leading-tight text-[#FAF8F3]">
                  {brand.name}
                </span>
                <span className="block text-[11px] uppercase tracking-[0.15em] text-[#98A49B]">
                  {brand.tagline}
                </span>
              </div>
            </a>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-[#A7B2AA] [text-wrap:pretty]">
              Parrilla de roble vivo, producto local del Huila y coctelería ahumada al momento. Una experiencia gastronómica contemporánea diseñada con precisión de principio a fin.
            </p>

            <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-[#2F6B4F]/45 bg-[#2F6B4F]/15 px-3 py-1.5 text-xs font-medium text-[#A5E0C2]">
              <span className="h-2 w-2 rounded-full bg-[#4ADE80]" />
              Servicio en mesa y domicilio activo
            </div>

            <div className="mt-6 flex items-center gap-2.5">
              <a
                href="https://github.com/copito111/Proyect-Restaurant"
                target="_blank"
                rel="noreferrer"
                aria-label="Repositorio GitHub de Proyect-Restaurant"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/5 text-[#D6DDD8] transition-[border-color,color,background-color] duration-150 hover:border-[#C97A16] hover:bg-[#C97A16]/15 hover:text-[#F2BA68]"
              >
                <Github className="h-4 w-4" />
              </a>
              <a
                href="#carta"
                aria-label="Galería gastronómica Brasa y Olivo"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/5 text-[#D6DDD8] transition-[border-color,color,background-color] duration-150 hover:border-[#C97A16] hover:bg-[#C97A16]/15 hover:text-[#F2BA68]"
              >
                <Instagram className="h-4 w-4" />
              </a>
              <a
                href="mailto:reservas@brasaolivo.co"
                aria-label="Correo de reservas Brasa y Olivo"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-white/12 bg-white/5 text-[#D6DDD8] transition-[border-color,color,background-color] duration-150 hover:border-[#C97A16] hover:bg-[#C97A16]/15 hover:text-[#F2BA68]"
              >
                <Mail className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="lg:col-span-2">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E5A243]">
              Navegación
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <a
                  href="#inicio"
                  className="text-[#B8C2BA] transition-colors hover:text-[#FAF8F3]"
                >
                  Inicio
                </a>
              </li>
              <li>
                <a
                  href="#carta"
                  className="text-[#B8C2BA] transition-colors hover:text-[#FAF8F3]"
                >
                  Carta de temporada
                </a>
              </li>
              <li>
                <a
                  href="#experiencia"
                  className="text-[#B8C2BA] transition-colors hover:text-[#FAF8F3]"
                >
                  La brasa y origen
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenCart}
                  className="text-[#B8C2BA] transition-colors hover:text-[#FAF8F3] cursor-pointer"
                >
                  Tu pedido actual
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenOrders}
                  className="text-[#B8C2BA] transition-colors hover:text-[#FAF8F3] cursor-pointer"
                >
                  Seguimiento de pedidos
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={role === 'visitante' ? onOpenAuth : onOpenSideMenu}
                  className="text-[#E5A243] transition-colors hover:text-[#FAF8F3] cursor-pointer"
                >
                  {role === 'visitante' ? 'Iniciar sesión / Registro' : 'Mi cuenta y menú'}
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Location & Hours */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E5A243]">
              Ubicación y horarios
            </h3>

            <div className="mt-4 space-y-2.5 text-sm text-[#B8C2BA]">
              <p className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C97A16]" />
                <span>
                  Carrera 7 # 18–42, Terraza Olivo
                  <span className="block text-xs text-[#8D9890]">
                    Zona Rosa · Neiva, Huila, Colombia
                  </span>
                </span>
              </p>
              <p className="flex items-center gap-2.5 text-xs">
                <Phone className="h-3.5 w-3.5 shrink-0 text-[#C97A16]" />
                <span className="tabular-nums">+57 (608) 874-2026</span>
              </p>
              <p className="flex items-center gap-2.5 text-xs">
                <Mail className="h-3.5 w-3.5 shrink-0 text-[#C97A16]" />
                <span>reservas@brasaolivo.co</span>
              </p>
            </div>

            <div className="mt-4 rounded-2xl border border-white/8 bg-white/[0.03] p-3.5">
              <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#FAF8F3]">
                <Clock className="h-3.5 w-3.5 text-[#E5A243]" />
                Horarios de cocina
              </p>
              <dl className="mt-2.5 space-y-1.5 text-xs">
                {SCHEDULE.map((row) => (
                  <div
                    key={row.days}
                    className="flex items-center justify-between gap-2"
                  >
                    <dt className="text-[#9AA59D]">{row.days}</dt>
                    <dd
                      className={`tabular-nums ${
                        row.muted ? 'text-[#77827A]' : 'font-medium text-[#E4EAE5]'
                      }`}
                    >
                      {row.hours}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          {/* Column 4: Club de la Brasa Newsletter */}
          <div className="lg:col-span-3">
            <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#E5A243]">
              Club de la Brasa
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-[#A7B2AA] [text-wrap:pretty]">
              Recibe invitaciones a cenas de maridaje, cortes madurados de edición limitada y beneficios exclusivos.
            </p>

            {subscribedEmail ? (
              <div
                data-testid="footer-newsletter-success"
                className="mt-4 rounded-2xl border border-[#2F6B4F]/50 bg-[#2F6B4F]/15 p-4 text-xs text-[#BCEAD2]"
              >
                <p className="flex items-center gap-2 font-semibold text-[#FAF8F3]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#4ADE80]" />
                  ¡Suscripción confirmada!
                </p>
                <p className="mt-1.5 leading-relaxed">
                  Registramos <strong>{subscribedEmail}</strong>. Usa el cupón{' '}
                  <span className="rounded bg-[#141A16] px-1.5 py-0.5 font-bold text-[#F2BA68]">
                    BRASA10
                  </span>{' '}
                  en tu carrito.
                </p>
              </div>
            ) : (
              <form
                onSubmit={handleSubscribe}
                className="mt-4 space-y-2.5"
                noValidate
              >
                <label htmlFor="footer-newsletter-email" className="sr-only">
                  Correo para el Club de la Brasa
                </label>
                <div className="flex gap-2">
                  <input
                    id="footer-newsletter-email"
                    data-testid="footer-newsletter-input"
                    type="email"
                    value={newsletterEmail}
                    onChange={(e) => {
                      setNewsletterEmail(e.target.value);
                      if (newsletterError) setNewsletterError(null);
                    }}
                    placeholder="tu.correo@ejemplo.com"
                    aria-invalid={Boolean(newsletterError)}
                    className="h-11 min-w-0 flex-1 rounded-xl border border-white/15 bg-white/5 px-3.5 text-xs text-[#FAF8F3] placeholder:text-[#869189] transition-[border-color,background-color] duration-150 focus:border-[#C97A16] focus:bg-white/10 focus:outline-none"
                  />
                  <button
                    type="submit"
                    data-testid="footer-newsletter-submit"
                    aria-label="Suscribirse al Club de la Brasa"
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#C97A16] text-[#141A16] transition-[background-color,transform] duration-150 hover:bg-[#DDA03A] active:scale-95 cursor-pointer"
                  >
                    <Send className="h-4 w-4" />
                  </button>
                </div>
                {newsletterError && (
                  <p
                    role="alert"
                    data-testid="footer-newsletter-error"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#FCA5A5]"
                  >
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    {newsletterError}
                  </p>
                )}
                <p className="text-[11px] text-[#7D8880]">
                  Cero spam. Puedes darte de baja en cualquier momento.
                </p>
              </form>
            )}

            {/* Service Badges */}
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-[#C6CFC8]">
                <Truck className="h-3 w-3 text-[#E5A243]" />
                Domicilio Neiva
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-[#C6CFC8]">
                <ShieldCheck className="h-3 w-3 text-[#98D9B6]" />
                Reserva sin costo
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Legal, Credits & Back-to-Top Bar */}
        <div className="flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-6 text-xs text-[#8C9890] sm:flex-row sm:items-center">
          <div className="space-y-1">
            <p className="text-[#CBD3CD]">
              © {new Date().getFullYear()} Brasa &amp; Olivo · Cocina de Fuego y Autor. Todos los derechos reservados.
            </p>
            <p>
              Proyect-Restaurant v1.2 · Desarrollado por{' '}
              <a
                href="https://github.com/copito111"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-[#E5A243] transition-colors hover:text-[#FAF8F3]"
              >
                Camilo Andrés Tamayo Durán (@copito111)
              </a>
            </p>
          </div>

          <button
            type="button"
            onClick={handleScrollTop}
            aria-label="Volver al inicio de la página"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 text-xs font-semibold text-[#E4EAE5] transition-[border-color,color,transform] duration-150 hover:border-[#C97A16] hover:text-[#F2BA68] active:scale-95 cursor-pointer"
          >
            <ArrowUp className="h-3.5 w-3.5" />
            Volver arriba
          </button>
        </div>
      </div>
    </footer>
  );
}
