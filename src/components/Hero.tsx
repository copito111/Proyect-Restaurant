import { motion } from 'framer-motion';
import { ArrowDown, Calendar, Clock, MapPin } from 'lucide-react';

interface HeroProps {
  readonly onOpenReservation: () => void;
}

export function Hero({ onOpenReservation }: HeroProps) {
  return (
    <section
      id="inicio"
      className="relative overflow-hidden bg-[#141A16] text-[#FAF8F3]"
    >
      <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-12 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
          className="lg:col-span-7"
        >
          <p className="inline-flex items-center gap-2 rounded-full border border-[#C97A16]/35 bg-[#C97A16]/10 px-3.5 py-1 text-xs font-medium text-[#E8B15E]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" />
            Cocina abierta hoy · Servicio en mesa y domicilio
          </p>

          <h1 className="font-display mt-6 text-4xl font-semibold leading-[1.06] tracking-tight text-[#FAF8F3] sm:text-5xl lg:text-6xl">
            Fuego lento, producto local y platos pensados para compartir.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#C6CFC8] sm:text-lg">
            Explora nuestra carta interactiva: pasa el cursor sobre cada plato para
            descubrir su preparación y envíalo directo a tu pedido con un clic.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <a
              href="#carta"
              className="inline-flex items-center gap-2.5 rounded-full bg-[#C97A16] px-6 py-3.5 text-sm font-semibold text-[#141A16] shadow-lg shadow-black/30 transition-all hover:bg-[#DDA03A]"
            >
              Explorar la carta
              <ArrowDown className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={onOpenReservation}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-6 py-3.5 text-sm font-semibold text-[#FAF8F3] transition-colors hover:border-[#E5A243] hover:text-[#E5A243] cursor-pointer"
            >
              <Calendar className="h-4 w-4" />
              Reservar mesa
            </button>
          </div>

          <div className="mt-10 grid max-w-lg grid-cols-2 gap-6 border-t border-white/10 pt-6 text-sm text-[#B8C2BA]">
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#E5A243]" />
              <div>
                <p className="font-semibold text-[#FAF8F3]">Neiva · Zona Rosa</p>
                <p className="text-xs text-[#9AA69D]">Carrera 7 # 18-42, Terraza Olivo</p>
              </div>
            </div>
            <div className="flex items-start gap-2.5">
              <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#E5A243]" />
              <div>
                <p className="font-semibold text-[#FAF8F3]">Mar – Dom</p>
                <p className="text-xs text-[#9AA69D]">12:00 m. – 11:00 p.m.</p>
              </div>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, ease: 'easeOut', delay: 0.1 }}
          className="relative lg:col-span-5"
        >
          <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#1D2520] shadow-2xl shadow-black/50">
            <img
              src="/dishes/picanha-brasa.jpg"
              alt="Picanha madurada a la brasa con chimichurri de hierbas"
              className="aspect-[4/5] w-full object-cover"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#141A16] via-[#141A16]/75 to-transparent p-6">
              <p className="text-xs font-medium text-[#E8B15E]">
                Recomendación del chef esta noche
              </p>
              <div className="mt-1 flex items-baseline justify-between gap-4">
                <p className="font-display text-2xl font-medium text-[#FAF8F3]">
                  Picanha madurada 28 días
                </p>
                <span className="text-base font-semibold text-[#E8B15E]">
                  $74.000
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
