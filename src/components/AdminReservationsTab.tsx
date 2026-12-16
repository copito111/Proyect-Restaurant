import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import type { ReservationData, ReservationStatus } from '../types/restaurant';
import { buildReservationsCsv, downloadCsvFile } from '../utils/receiptExport';

interface AdminReservationsTabProps {
  readonly reservations: readonly ReservationData[];
  readonly onUpdateStatus: (code: string, status: ReservationStatus) => void;
  readonly onDeleteReservation: (code: string) => void;
}

export function AdminReservationsTab({
  reservations,
  onUpdateStatus,
  onDeleteReservation,
}: AdminReservationsTabProps) {
  if (reservations.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-[#1B2620]/18 bg-white px-6 py-14 text-center shadow-xs">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F4EFE4] text-[#C97A16]">
          <Calendar className="h-6 w-6" />
        </div>
        <p className="font-display mt-3.5 text-xl font-semibold text-[#141A16]">
          Aún no hay reservas registradas
        </p>
        <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#5C665E]">
          Cuando un visitante o cliente reserve mesa en Terraza Olivo, Barra de Fuego o Salón Principal, aparecerá aquí para confirmarla.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#1B2620]/8 bg-white/80 p-3 shadow-xs">
        <p className="text-xs text-[#5C665E]">
          {reservations.length}{' '}
          {reservations.length === 1
            ? 'reserva registrada'
            : 'reservas registradas'}
        </p>
        <button
          type="button"
          data-testid="admin-export-reservations-csv"
          onClick={() =>
            downloadCsvFile(
              `brasa-olivo-reservas-${new Date().toISOString().slice(0, 10)}.csv`,
              buildReservationsCsv(reservations),
            )
          }
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#1B2620]/15 bg-white px-3 text-xs font-semibold text-[#3C473F] transition-colors hover:border-[#C97A16] hover:text-[#141A16] cursor-pointer"
        >
          <Download className="h-3.5 w-3.5" />
          Exportar CSV
        </button>
      </div>
      <ul className="space-y-3">
      {reservations.map((res) => {
        const status: ReservationStatus = res.status ?? 'pendiente';
        return (
          <li
            key={res.code}
            data-testid={`admin-reservation-${res.code}`}
            className="rounded-2xl border border-[#1B2620]/10 bg-white p-4.5 shadow-[0_2px_12px_-6px_rgba(20,26,22,0.12)] transition-[border-color,box-shadow] duration-150 hover:border-[#C97A16]/40"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg font-semibold text-[#141A16]">
                    {res.code}
                  </span>
                  <span
                    data-testid={`admin-reservation-status-${res.code}`}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      status === 'confirmada'
                        ? 'bg-[#2F6B4F]/15 text-[#2F6B4F]'
                        : status === 'cancelada'
                          ? 'bg-red-100 text-red-700'
                          : 'bg-[#C97A16]/20 text-[#A55F0A]'
                    }`}
                  >
                    {status === 'confirmada'
                      ? 'Confirmada'
                      : status === 'cancelada'
                        ? 'Cancelada'
                        : 'Pendiente'}
                  </span>
                </div>
                <p className="mt-1 text-sm font-semibold text-[#141A16]">
                  {res.guestName}
                  {res.guestEmail && (
                    <span className="ml-1.5 text-xs font-normal text-[#5C665E]">
                      ({res.guestEmail})
                    </span>
                  )}
                </p>
                {res.occasion && (
                  <p className="mt-1 text-xs text-[#5C665E]">
                    Ocasión: <strong className="text-[#141A16]">{res.occasion}</strong>
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs text-[#4A554D]">
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF8F3] px-2.5 py-1 ring-1 ring-[#1B2620]/10 tabular-nums">
                  <Calendar className="h-3.5 w-3.5 text-[#C97A16]" />
                  {res.date}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF8F3] px-2.5 py-1 ring-1 ring-[#1B2620]/10 tabular-nums">
                  <Clock className="h-3.5 w-3.5 text-[#C97A16]" />
                  {res.time}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#FAF8F3] px-2.5 py-1 ring-1 ring-[#1B2620]/10 tabular-nums">
                  <Users className="h-3.5 w-3.5 text-[#C97A16]" />
                  {res.guests}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-[#F2ECE0] px-2.5 py-1 font-medium text-[#141A16]">
                  <MapPin className="h-3.5 w-3.5 text-[#A55F0A]" />
                  {res.zone}
                </span>
              </div>
            </div>

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#1B2620]/10 pt-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {status !== 'confirmada' && (
                  <button
                    type="button"
                    data-testid={`admin-confirm-reservation-${res.code}`}
                    onClick={() => onUpdateStatus(res.code, 'confirmada')}
                    className="inline-flex items-center gap-1 rounded-full bg-[#2F6B4F] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#24533D] cursor-pointer"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Confirmar mesa
                  </button>
                )}
                {status !== 'cancelada' && (
                  <button
                    type="button"
                    data-testid={`admin-cancel-reservation-${res.code}`}
                    onClick={() => onUpdateStatus(res.code, 'cancelada')}
                    className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100 cursor-pointer"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Cancelar
                  </button>
                )}
              </div>

              <button
                type="button"
                data-testid={`admin-delete-reservation-${res.code}`}
                onClick={() => onDeleteReservation(res.code)}
                aria-label={`Eliminar reserva ${res.code}`}
                className="inline-flex items-center gap-1 rounded-full border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Eliminar
              </button>
            </div>
          </li>
        );
      })}
      </ul>
    </div>
  );
}
