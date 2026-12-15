import { Calendar, Flame, Leaf, Sparkles } from 'lucide-react';

interface ExperienceSectionProps {
  readonly onOpenReservation: () => void;
}

const PILLARS = [
  {
    icon: Flame,
    title: 'Brasa de roble vivo',
    description:
      'Cada corte y vegetal pasa por parrilla de altura regulable con brasas de roble curado para sellar jugos sin dominar el sabor natural.',
  },
  {
    icon: Leaf,
    title: 'Producto de origen huilense',
    description:
      'Trabajamos con cacao 70% del Huila, hierbas frescas de huerta, papa criolla seleccionada y pesca del día del Pacífico.',
  },
  {
    icon: Sparkles,
    title: 'Carta pensada en ritmo',
    description:
      'Desde entradas frescas hasta coctelería ahumada al momento: cada plato está diseñado para compartirse al centro de la mesa.',
  },
] as const;

export function ExperienceSection({ onOpenReservation }: ExperienceSectionProps) {
  return (
    <>
      <section
        id="experiencia"
        className="border-y border-[#1B2620]/10 bg-[#F2ECE0]/70 py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <h2 className="font-display text-3xl font-semibold tracking-tight text-[#141A16] sm:text-4xl">
                Una cocina donde el fuego marca el tiempo
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#4E5950] sm:text-base">
                En Brasa &amp; Olivo combinamos técnicas clásicas de parrilla con
                una experiencia digital fluida: pide directamente desde tu mesa o
                reserva un lugar frente a la barra de fuego.
              </p>
              <button
                type="button"
                onClick={onOpenReservation}
                className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#141A16] px-6 py-3 text-sm font-semibold text-[#FAF8F3] transition-colors hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
              >
                <Calendar className="h-4 w-4" />
                Reservar tu experiencia
              </button>
            </div>

            <div className="grid gap-5 sm:grid-cols-3 lg:col-span-7">
              {PILLARS.map(({ icon: Icon, title, description }) => (
                <div
                  key={title}
                  className="rounded-2xl border border-[#1B2620]/10 bg-[#FAF8F3] p-5 shadow-xs"
                >
                  <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#C97A16]/15 text-[#A55F0A]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="font-display mt-4 text-lg font-semibold text-[#141A16]">
                    {title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-[#5C665E]">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <footer className="bg-[#141A16] py-10 text-[#C6CFC8]">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div>
            <p className="font-display text-lg font-semibold text-[#FAF8F3]">
              Brasa &amp; Olivo
            </p>
            <p className="text-xs text-[#8F9B92]">
              Proyect-Restaurant v1.0.0 · Desarrollado por Camilo Andrés Tamayo Durán (@copito111)
            </p>
          </div>
          <p className="text-xs text-[#8F9B92]">
            Neiva, Colombia · Mar – Dom 12:00 m. – 11:00 p.m.
          </p>
        </div>
      </footer>
    </>
  );
}
