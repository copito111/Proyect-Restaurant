import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Calendar, CheckCircle2, Clock, Users, X } from 'lucide-react';
import type { ReservationData } from '../types/restaurant';
import { useEscapeKey } from '../hooks/useEscapeKey';

interface ReservationModalProps {
  readonly open: boolean;
  readonly defaultGuestName?: string;
  readonly guestEmail?: string;
  readonly onClose: () => void;
  readonly onReservationCreated?: (reservation: ReservationData) => void;
}

const TIME_SLOTS = ['12:30', '13:30', '19:00', '20:00', '21:00', '21:30'] as const;
const ZONES: readonly ReservationData['zone'][] = [
  'Barra de fuego',
  'Salón principal',
  'Terraza olivo',
];

function getTodayIso(): string {
  return new Date().toISOString().split('T')[0];
}

export function ReservationModal({
  open,
  defaultGuestName = '',
  guestEmail,
  onClose,
  onReservationCreated,
}: ReservationModalProps) {
  const [guestName, setGuestName] = useState(defaultGuestName);
  const [date, setDate] = useState(getTodayIso);
  const [time, setTime] = useState<string>('20:00');
  const [guests, setGuests] = useState<number>(2);
  const [zone, setZone] = useState<ReservationData['zone']>('Terraza olivo');
  const [occasion, setOccasion] = useState('');
  const [confirmed, setConfirmed] = useState<ReservationData | null>(null);

  useEffect(() => {
    if (open && defaultGuestName && !guestName.trim()) {
      setGuestName(defaultGuestName);
    }
  }, [open, defaultGuestName, guestName]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const reservation: ReservationData = {
      code: `RES-${Math.floor(1000 + Math.random() * 9000)}`,
      guestName: guestName.trim() || defaultGuestName || 'Invitado',
      ...(guestEmail ? { guestEmail } : {}),
      date,
      time,
      guests,
      zone,
      occasion: occasion.trim(),
      status: 'pendiente',
    };
    setConfirmed(reservation);
    onReservationCreated?.(reservation);
  };

  const handleClose = useCallback(() => {
    setConfirmed(null);
    onClose();
  }, [onClose]);

  useEscapeKey(open, handleClose);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={handleClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141A16]/75 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Reservar mesa en Brasa y Olivo"
            className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-[#FAF8F3] text-[#1B2620] shadow-2xl"
          >
            <div className="flex items-center justify-between bg-[#141A16] px-6 py-4 text-[#FAF8F3]">
              <div className="flex items-center gap-2.5">
                <Calendar className="h-5 w-5 text-[#E5A243]" />
                <h2 className="font-display text-xl font-semibold">
                  Reservar mesa
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                aria-label="Cerrar reservas"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#B8C2BA] hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-6">
              {confirmed ? (
                <div className="text-center">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#2F6B4F]/15 text-[#2F6B4F]">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <p className="mt-3 text-xs font-semibold text-[#2F6B4F]">
                    Reserva confirmada
                  </p>
                  <h3 className="font-display mt-1 text-3xl font-semibold text-[#141A16]">
                    {confirmed.code}
                  </h3>
                  <p className="mt-3 text-sm text-[#4C564E]">
                    Te esperamos, <strong className="text-[#141A16]">{confirmed.guestName}</strong>, el{' '}
                    <strong className="text-[#141A16]">{confirmed.date}</strong> a las{' '}
                    <strong className="text-[#141A16]">{confirmed.time}</strong> para{' '}
                    <strong className="text-[#141A16]">
                      {confirmed.guests} {confirmed.guests === 1 ? 'persona' : 'personas'}
                    </strong>{' '}
                    en <strong className="text-[#141A16]">{confirmed.zone}</strong>.
                  </p>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="mt-6 w-full rounded-full bg-[#141A16] py-3 text-sm font-semibold text-[#FAF8F3] hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
                  >
                    Listo, volver a la carta
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label
                      htmlFor="res-name"
                      className="block text-xs font-semibold text-[#141A16]"
                    >
                      Nombre completo
                    </label>
                    <input
                      id="res-name"
                      type="text"
                      required
                      value={guestName}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Ej: Camilo Tamayo"
                      className="mt-1.5 w-full rounded-xl border border-[#1B2620]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#C97A16] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="res-date"
                        className="block text-xs font-semibold text-[#141A16]"
                      >
                        Fecha
                      </label>
                      <input
                        id="res-date"
                        type="date"
                        required
                        min={getTodayIso()}
                        value={date}
                        onChange={(e) => setDate(e.target.value)}
                        className="mt-1.5 w-full rounded-xl border border-[#1B2620]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#C97A16] focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="res-guests"
                        className="flex items-center gap-1 text-xs font-semibold text-[#141A16]"
                      >
                        <Users className="h-3.5 w-3.5 text-[#C97A16]" />
                        Comensales
                      </label>
                      <select
                        id="res-guests"
                        value={guests}
                        onChange={(e) => setGuests(Number(e.target.value))}
                        className="mt-1.5 w-full rounded-xl border border-[#1B2620]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#C97A16] focus:outline-none"
                      >
                        {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                          <option key={n} value={n}>
                            {n} {n === 1 ? 'persona' : 'personas'}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <span className="flex items-center gap-1 text-xs font-semibold text-[#141A16]">
                      <Clock className="h-3.5 w-3.5 text-[#C97A16]" />
                      Horario disponible
                    </span>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {TIME_SLOTS.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setTime(slot)}
                          aria-pressed={time === slot}
                          className={`rounded-xl py-2 text-xs font-semibold transition-colors cursor-pointer ${
                            time === slot
                              ? 'bg-[#141A16] text-[#FAF8F3]'
                              : 'bg-[#F2ECE0] text-[#3F4A42] hover:bg-[#E7DEC9]'
                          }`}
                        >
                          {slot}
                        </button>
                      ))}
                    </div>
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
                          className={`rounded-xl px-2 py-2 text-xs font-semibold transition-colors cursor-pointer ${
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
                      type="text"
                      value={occasion}
                      onChange={(e) => setOccasion(e.target.value)}
                      placeholder="Ej: cumpleaños, mesa tranquila, alergias..."
                      className="mt-1.5 w-full rounded-xl border border-[#1B2620]/15 bg-white px-3.5 py-2.5 text-sm focus:border-[#C97A16] focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="w-full rounded-full bg-[#C97A16] py-3.5 text-sm font-semibold text-[#141A16] shadow-md transition-colors hover:bg-[#DDA03A] cursor-pointer"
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
