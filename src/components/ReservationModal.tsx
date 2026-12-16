import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Phone,
  Users,
  X,
} from 'lucide-react';
import type { ReservationData } from '../types/restaurant';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface ReservationModalProps {
  readonly open: boolean;
  readonly defaultGuestName?: string;
  readonly guestEmail?: string;
  readonly onClose: () => void;
  readonly onReservationCreated?: (reservation: ReservationData) => void;
}

const RESERVATIONS_STORAGE_KEY = 'brasa-olivo.reservations.v1';
const TIME_SLOTS = ['12:30', '13:30', '19:00', '20:00', '21:00', '21:30'] as const;
const ZONES: readonly ReservationData['zone'][] = [
  'Barra de fuego',
  'Salón principal',
  'Terraza olivo',
];

function getBogotaTodayIso(): string {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
  } catch {
    return new Date().toISOString().split('T')[0];
  }
}

function getBogotaNowMinutes(): number {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'America/Bogota',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    }).formatToParts(new Date());
    const hh = Number(parts.find((p) => p.type === 'hour')?.value ?? '0');
    const mm = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
    return hh * 60 + mm;
  } catch {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  }
}

function isMondayIso(isoDate: string): boolean {
  if (!isoDate) return false;
  const parsed = new Date(`${isoDate}T12:00:00`);
  return !Number.isNaN(parsed.getTime()) && parsed.getDay() === 1;
}

function getNextOpenDateIso(startIso: string): string {
  const base = new Date(`${startIso}T12:00:00`);
  for (let i = 1; i <= 7; i++) {
    const candidate = new Date(base);
    candidate.setDate(base.getDate() + i);
    const iso = candidate.toISOString().split('T')[0];
    if (!isMondayIso(iso)) return iso;
  }
  return startIso;
}

function getInitialSchedule(): { date: string; time: string } {
  const todayIso = getBogotaTodayIso();
  const nowMinutes = getBogotaNowMinutes();
  if (!isMondayIso(todayIso)) {
    const nextSlot = TIME_SLOTS.find((slot) => {
      const [h, m] = slot.split(':').map(Number);
      return h * 60 + m > nowMinutes;
    });
    if (nextSlot) {
      return { date: todayIso, time: nextSlot };
    }
  }
  return { date: getNextOpenDateIso(todayIso), time: '20:00' };
}

function persistReservation(reservation: ReservationData): void {
  try {
    const raw = window.localStorage.getItem(RESERVATIONS_STORAGE_KEY);
    const prev = raw ? (JSON.parse(raw) as unknown) : [];
    const list = Array.isArray(prev) ? prev : [];
    window.localStorage.setItem(
      RESERVATIONS_STORAGE_KEY,
      JSON.stringify([reservation, ...list].slice(0, 15)),
    );
  } catch {
    // Ignore storage errors in restricted modes.
  }
}

export function ReservationModal({
  open,
  defaultGuestName = '',
  guestEmail,
  onClose,
  onReservationCreated,
}: ReservationModalProps) {
  const todayIso = getBogotaTodayIso();
  const initialSchedule = useMemo(() => getInitialSchedule(), []);
  const [guestName, setGuestName] = useState(defaultGuestName);
  const [phone, setPhone] = useState('');
  const [date, setDate] = useState(initialSchedule.date);
  const [time, setTime] = useState<string>(initialSchedule.time);
  const [guests, setGuests] = useState<number>(2);
  const [zone, setZone] = useState<ReservationData['zone']>('Terraza olivo');
  const [occasion, setOccasion] = useState('');
  const [errors, setErrors] = useState<{
    guestName?: string;
    phone?: string;
    date?: string;
    time?: string;
  }>({});
  const [confirmed, setConfirmed] = useState<ReservationData | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const isClosedMonday = useMemo(() => isMondayIso(date), [date]);

  const isSlotPast = useCallback(
    (slot: string) => {
      if (date !== todayIso) return false;
      const [h, m] = slot.split(':').map(Number);
      return h * 60 + m <= getBogotaNowMinutes();
    },
    [date, todayIso],
  );

  const handleClose = useCallback(() => {
    setConfirmed(null);
    setErrors({});
    onClose();
  }, [onClose]);

  useEscapeKey(open, handleClose, dialogRef);

  useEffect(() => {
    if (open && defaultGuestName && !guestName.trim()) {
      setGuestName(defaultGuestName);
    }
  }, [open, defaultGuestName, guestName]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = guestName.trim();
    const digitsPhone = phone.replace(/\D/g, '');
    const nextErrors: {
      guestName?: string;
      phone?: string;
      date?: string;
      time?: string;
    } = {};

    if (trimmedName.length < 2) {
      nextErrors.guestName = 'Ingresa tu nombre completo (mínimo 2 caracteres).';
    }
    if (phone.trim() && digitsPhone.length < 7) {
      nextErrors.phone = 'Ingresa un número válido (mínimo 7 dígitos).';
    }
    if (isClosedMonday) {
      nextErrors.date =
        'Los lunes descansamos para maduración en cava. Elige de martes a domingo.';
    }
    if (isSlotPast(time)) {
      nextErrors.time =
        'Ese horario ya pasó hoy. Selecciona un turno disponible o cambia la fecha.';
    }

    if (
      nextErrors.guestName ||
      nextErrors.phone ||
      nextErrors.date ||
      nextErrors.time
    ) {
      setErrors(nextErrors);
      return;
    }
    setErrors({});

    const reservation: ReservationData = {
      code: `RES-${Math.floor(1000 + Math.random() * 9000)}`,
      guestName: trimmedName,
      ...(guestEmail ? { guestEmail } : {}),
      date,
      time,
      guests,
      zone,
      occasion: occasion.trim(),
      status: 'pendiente',
    };
    if (onReservationCreated) {
      onReservationCreated(reservation);
    } else {
      persistReservation(reservation);
    }
    setConfirmed(reservation);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={handleClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141A16]/75 p-4 backdrop-blur-sm"
        >
          <motion.div
            ref={dialogRef}
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.24, ease: [0.23, 1, 0.32, 1] }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Reservar mesa en Brasa y Olivo"
            tabIndex={-1}
            className="relative max-h-[90dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-3xl bg-[#FAF8F3] text-[#1B2620] shadow-2xl"
          >
            <div className="flex items-center justify-between bg-[#141A16] px-6 py-4 text-[#FAF8F3]">
              <div className="flex items-center gap-2.5">
                <Calendar className="h-5 w-5 text-[#E5A243]" aria-hidden="true" />
                <h2 className="font-display text-xl font-semibold">
                  Reservar mesa
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Cerrar reservas"
                className="flex h-10 w-10 items-center justify-center rounded-full text-[#B8C2BA] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6">
              {confirmed ? (
                <div className="text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#2F6B4F]/15 text-[#2F6B4F]">
                    <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <p className="mt-3 text-xs font-semibold text-[#2F6B4F]">
                    Reserva confirmada
                  </p>
                  <h3 className="font-display mt-1 text-3xl font-semibold text-[#141A16] tabular-nums">
                    {confirmed.code}
                  </h3>
                  <p className="mt-3 text-sm text-[#4C564E]">
                    Te esperamos, <strong className="text-[#141A16]">{confirmed.guestName}</strong>, el{' '}
                    <strong className="text-[#141A16] tabular-nums">{confirmed.date}</strong> a las{' '}
                    <strong className="text-[#141A16] tabular-nums">{confirmed.time}</strong> para{' '}
                    <strong className="text-[#141A16]">
                      {confirmed.guests} {confirmed.guests === 1 ? 'persona' : 'personas'}
                    </strong>{' '}
                    en <strong className="text-[#141A16]">{confirmed.zone}</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-6 min-h-11 w-full rounded-full bg-[#141A16] py-3 text-sm font-semibold text-[#FAF8F3] hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
                  >
                    Listo, volver a la carta
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-4">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="res-name"
                        className="block text-xs font-semibold text-[#141A16]"
                      >
                        Nombre completo
                      </label>
                      <input
                        id="res-name"
                        name="guestName"
                        type="text"
                        required
                        autoComplete="name"
                        value={guestName}
                        onChange={(e) => {
                          setGuestName(e.target.value);
                          if (errors.guestName) {
                            setErrors((prev) => ({ ...prev, guestName: undefined }));
                          }
                        }}
                        aria-invalid={Boolean(errors.guestName)}
                        placeholder="Ej: Camilo Tamayo"
                        className="mt-1.5 min-h-11 w-full rounded-xl border border-[#1B2620]/15 bg-white px-3.5 py-2.5 text-sm placeholder:text-[#5C665E] focus:border-[#C97A16]"
                      />
                      {errors.guestName && (
                        <p
                          role="alert"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-red-700"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {errors.guestName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="res-phone"
                        className="flex items-center gap-1 text-xs font-semibold text-[#141A16]"
                      >
                        <Phone className="h-3.5 w-3.5 text-[#C97A16]" aria-hidden="true" />
                        WhatsApp o teléfono (opcional)
                      </label>
                      <input
                        id="res-phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (errors.phone) {
                            setErrors((prev) => ({ ...prev, phone: undefined }));
                          }
                        }}
                        aria-invalid={Boolean(errors.phone)}
                        placeholder="Ej: 315 555 0199"
                        className="mt-1.5 min-h-11 w-full rounded-xl border border-[#1B2620]/15 bg-white px-3.5 py-2.5 text-sm placeholder:text-[#5C665E] focus:border-[#C97A16]"
                      />
                      {errors.phone && (
                        <p
                          role="alert"
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-red-700"
                        >
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          {errors.phone}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="res-date"
                        className="block text-xs font-semibold text-[#141A16]"
                      >
                        Fecha (Mar – Dom)
                      </label>
                      <input
                        id="res-date"
                        name="date"
                        type="date"
                        required
                        min={todayIso}
                        value={date}
                        onChange={(e) => {
                          setDate(e.target.value);
                          setErrors((prev) => ({
                            ...prev,
                            date: undefined,
                            time: undefined,
                          }));
                        }}
                        aria-invalid={Boolean(errors.date || isClosedMonday)}
                        className="mt-1.5 min-h-11 w-full rounded-xl border border-[#1B2620]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#C97A16]"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="res-guests"
                        className="flex items-center gap-1 text-xs font-semibold text-[#141A16]"
                      >
                        <Users className="h-3.5 w-3.5 text-[#C97A16]" aria-hidden="true" />
                        Comensales
                      </label>
                      <select
                        id="res-guests"
                        name="guests"
                        value={guests}
                        onChange={(e) => setGuests(Number(e.target.value))}
                        className="mt-1.5 min-h-11 w-full rounded-xl border border-[#1B2620]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#C97A16]"
                      >
                        {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? 'persona' : 'personas'}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {(errors.date || isClosedMonday) && (
                    <p
                      role="alert"
                      className="flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-xs font-medium text-[#A55F0A]"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      {errors.date ??
                        'Los lunes descansamos para maduración en cava. Elige de martes a domingo.'}
                    </p>
                  )}

                  <div>
                    <span className="flex items-center gap-1 text-xs font-semibold text-[#141A16]">
                      <Clock className="h-3.5 w-3.5 text-[#C97A16]" aria-hidden="true" />
                      Horario disponible
                    </span>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {TIME_SLOTS.map((slot) => {
                        const disabled = isSlotPast(slot);
                        return (
                          <button
                            key={slot}
                            type="button"
                            disabled={disabled}
                            onClick={() => {
                              setTime(slot);
                              if (errors.time) {
                                setErrors((prev) => ({ ...prev, time: undefined }));
                              }
                            }}
                            aria-pressed={time === slot}
                            className={`min-h-10 rounded-xl py-2 text-xs font-semibold transition-colors tabular-nums ${
                              disabled
                                ? 'bg-[#F2ECE0]/50 text-[#5C665E]/50 cursor-not-allowed line-through'
                                : time === slot
                                  ? 'bg-[#141A16] text-[#FAF8F3] cursor-pointer'
                                  : 'bg-[#F2ECE0] text-[#3F4A42] hover:bg-[#E7DEC9] cursor-pointer'
                            }`}
                          >
                            {slot}
                          </button>
                        );
                      })}
                    </div>
                    {errors.time && (
                      <p
                        role="alert"
                        className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-red-700"
                      >
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        {errors.time}
                      </p>
                    )}
                  </div>

                  <div>
                    <span className="block text-xs font-semibold text-[#141A16]">
                      Ambiente preferido
                    </span>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {ZONES.map((z) => (
                        <button
                          key={z}
                          type="button"
                          onClick={() => setZone(z)}
                          aria-pressed={zone === z}
                          className={`min-h-10 rounded-xl px-2 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                            zone === z
                              ? 'bg-[#C97A16] text-[#141A16]'
                              : 'bg-[#F2ECE0] text-[#3F4A42] hover:bg-[#E7DEC9]'
                          }`}
                        >
                          {z}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="res-occasion"
                      className="block text-xs font-semibold text-[#141A16]"
                    >
                      Ocasión o comentario (opcional)
                    </label>
                    <input
                      id="res-occasion"
                      name="occasion"
                      type="text"
                      value={occasion}
                      onChange={(e) => setOccasion(e.target.value)}
                      placeholder="Ej: cumpleaños, mesa tranquila, alergias…"
                      className="mt-1.5 min-h-11 w-full rounded-xl border border-[#1B2620]/15 bg-white px-3.5 py-2.5 text-sm placeholder:text-[#5C665E] focus:border-[#C97A16]"
                    />
                  </div>

                  <button
                    type="submit"
                    className="min-h-11 w-full rounded-full bg-[#C97A16] py-3.5 text-sm font-semibold text-[#141A16] shadow-md transition-colors hover:bg-[#DDA03A] cursor-pointer"
                  >
                    Confirmar reserva
                  </button>
                </form>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
