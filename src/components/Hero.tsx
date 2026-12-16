import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import {
  ArrowDown,
  Calendar,
  Clock,
  Flame,
  MapPin,
  Pause,
  Play,
} from 'lucide-react';
import { formatCop } from '../utils/menu';

interface HeroProps {
  readonly onOpenReservation: () => void;
}

interface HeroReelScene {
  readonly id: string;
  readonly tag: string;
  readonly title: string;
  readonly caption: string;
  readonly priceCop: number;
  readonly image: string;
}

const REEL_SCENES: readonly HeroReelScene[] = [
  {
    id: 'picanha',
    tag: 'Brasa viva · 28 días',
    title: 'Picanha madurada al roble',
    caption: 'Costra dorada, chimichurri fresco y sal en escamas',
    priceCop: 74000,
    image: '/dishes/picanha-brasa.jpg',
  },
  {
    id: 'pulpo',
    tag: 'Parrilla de mar',
    title: 'Pulpo glaseado & criolla',
    caption: 'Pimentón ahumado sobre puré sedoso de papa criolla',
    priceCop: 68000,
    image: '/dishes/pulpo-parrilla.jpg',
  },
  {
    id: 'costillas',
    tag: 'Origen huilense',
    title: 'Costillas BBQ al café',
    caption: 'Reducción de espresso del Huila, panela y humo lento',
    priceCop: 62000,
    image: '/dishes/costillas-cafe.jpg',
  },
  {
    id: 'negroni',
    tag: 'Coctelería de autor',
    title: 'Negroni en madera de cafeto',
    caption: 'Ginebra botánica, vermut rojo y humo aromático en mesa',
    priceCop: 38000,
    image: '/dishes/negroni-ahumado.jpg',
  },
];

export function Hero({ onOpenReservation }: HeroProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const [activeScene, setActiveScene] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [scrollDriven, setScrollDriven] = useState(false);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const prefersReducedMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 24,
    restDelta: 0.001,
  });

  // Scroll-choreographed plate motion ("al deslizar hacia abajo se mueve el alimento")
  const dishY = useTransform(smoothProgress, [0, 0.5, 1], [0, -28, 34]);
  const dishX = useTransform(smoothProgress, [0, 0.5, 1], [0, 26, -20]);
  const dishScale = useTransform(smoothProgress, [0, 0.5, 1], [1, 1.11, 1.03]);
  const dishRotate = useTransform(smoothProgress, [0, 0.5, 1], [-2.5, 3.2, -1.8]);
  const backdropScale = useTransform(smoothProgress, [0, 1], [1.06, 1.2]);
  const progressBarScaleX = useTransform(smoothProgress, [0, 1], [0.12, 1]);

  useMotionValueEvent(scrollYProgress, 'change', (latest) => {
    if (latest > 0.04) {
      setScrollDriven(true);
      const nextIdx =
        latest < 0.27 ? 0 : latest < 0.52 ? 1 : latest < 0.77 ? 2 : 3;
      setActiveScene((prev) => (prev === nextIdx ? prev : nextIdx));
    } else {
      setScrollDriven(false);
    }
  });

  // Ambient video-like reel cycling while at the top of the page
  useEffect(() => {
    if (!autoPlay || scrollDriven || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveScene((prev) => (prev + 1) % REEL_SCENES.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [autoPlay, scrollDriven, prefersReducedMotion]);

  const current = REEL_SCENES[activeScene];

  const handleMouseMove = (event: React.MouseEvent<HTMLElement>) => {
    if (prefersReducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const nx = (event.clientX - rect.left) / rect.width - 0.5;
    const ny = (event.clientY - rect.top) / rect.height - 0.5;
    setPointerOffset({ x: nx * 18, y: ny * 14 });
  };

  return (
    <section
      ref={sectionRef}
      id="inicio"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setPointerOffset({ x: 0, y: 0 })}
      className="relative scroll-mt-20 overflow-x-clip bg-[#141A16] text-[#FAF8F3] lg:min-h-[155vh]"
    >
      <div className="relative flex items-center overflow-hidden py-8 sm:py-12 lg:sticky lg:top-[68px] lg:min-h-[calc(100vh-68px)] lg:py-0">
        {/* Ambient moving video-style food backdrop */}
        <motion.div
          aria-hidden="true"
          style={{ scale: backdropScale }}
          className="pointer-events-none absolute inset-0"
        >
          <AnimatePresence mode="sync">
            <motion.img
              key={current.id}
              src={current.image}
              alt=""
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.24 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.9, ease: 'easeInOut' }}
              className="hero-ken-burns absolute inset-0 h-full w-full object-cover blur-[2px]"
            />
          </AnimatePresence>
          <div className="absolute inset-0 bg-gradient-to-r from-[#141A16] via-[#141A16]/88 to-[#141A16]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#141A16] via-transparent to-[#141A16]/50" />
        </motion.div>

        <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-8 px-4 sm:gap-10 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-10 2xl:max-w-[1520px] 2xl:gap-14">
          {/* Left editorial column */}
          <div className="lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2.5">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#C97A16]/40 bg-[#C97A16]/15 px-3.5 py-1 text-xs font-medium text-[#E8B15E] backdrop-blur-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" />
                Cocina abierta hoy · Mesa y domicilio
              </p>
              <button
                type="button"
                onClick={() => setAutoPlay((prev) => !prev)}
                aria-label={autoPlay ? 'Pausar reel ambiental' : 'Reproducir reel ambiental'}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-[#D6DDD8] transition-colors hover:border-[#C97A16] hover:text-[#E8B15E] cursor-pointer"
              >
                {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {autoPlay ? 'Reel activo' : 'Reel en pausa'}
              </button>
            </div>

            <h1 className="font-display mt-4 text-3xl font-semibold leading-[1.06] tracking-tight text-[#FAF8F3] sm:mt-5 sm:text-5xl lg:text-6xl 2xl:text-7xl [text-wrap:balance]">
              Fuego lento, producto local y platos pensados para compartir.
            </h1>

            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[#C6CFC8] sm:text-lg 2xl:max-w-2xl 2xl:text-xl">
              Cortes madurados al roble, sabores del Huila y coctelería ahumada
              en mesa. Ordena para tu mesa, pide a domicilio o reserva frente a la brasa.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3.5">
              <a
                href="#carta"
                className="inline-flex min-h-11 items-center gap-2.5 rounded-full bg-[#C97A16] px-6 py-3.5 text-sm font-semibold text-[#141A16] shadow-lg shadow-black/30 transition-colors hover:bg-[#DDA03A]"
              >
                Explorar la carta
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
              <button
                type="button"
                onClick={onOpenReservation}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-[#FAF8F3] backdrop-blur-sm transition-colors hover:border-[#E5A243] hover:text-[#E5A243] cursor-pointer"
              >
                <Calendar className="h-4 w-4" aria-hidden="true" />
                Reservar mesa
              </button>
            </div>

            <div className="mt-8 grid max-w-lg grid-cols-2 gap-6 border-t border-white/10 pt-5 text-sm text-[#B8C2BA]">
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
          </div>

          {/* Right scroll-choreographed cinematic food stage */}
          <div className="relative lg:col-span-6">
            <motion.div
              style={
                prefersReducedMotion
                  ? undefined
                  : {
                      x: dishX,
                      y: dishY,
                      scale: dishScale,
                      rotate: dishRotate,
                    }
              }
              animate={
                prefersReducedMotion
                  ? undefined
                  : {
                      translateX: pointerOffset.x,
                      translateY: pointerOffset.y,
                    }
              }
              transition={{ type: 'spring', stiffness: 120, damping: 20 }}
              data-testid="hero-motion-stage"
              className="relative mx-auto max-w-lg 2xl:max-w-2xl"
            >
              {/* Warm ember aura behind the dish */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 rounded-[2.25rem] bg-radial from-[#C97A16]/30 via-[#C97A16]/10 to-transparent blur-2xl"
              />

              <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-[#1D2520] shadow-2xl shadow-black/60">
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  <AnimatePresence initial={false} mode="sync">
                    <motion.img
                      key={current.id}
                      src={current.image}
                      alt={current.title}
                      width={800}
                      height={600}
                      fetchPriority="high"
                      decoding="async"
                      initial={{ opacity: 0, scale: 1.06 }}
                      animate={{ opacity: 1, scale: 1.01 }}
                      exit={{ opacity: 0, scale: 0.99 }}
                      transition={{ duration: 0.45, ease: [0.23, 1, 0.32, 1] }}
                      className="hero-ken-burns absolute inset-0 h-full w-full object-cover"
                    />
                  </AnimatePresence>

                  {/* Top scene tag */}
                  <div className="absolute left-4 right-4 top-4 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#141A16]/80 px-3 py-1 text-xs font-semibold text-[#E8B15E] backdrop-blur-md">
                      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                      {current.tag}
                    </span>
                    <span className="rounded-full bg-[#141A16]/80 px-2.5 py-1 text-xs font-semibold text-[#D6DDD8] backdrop-blur-md tabular-nums">
                      0{activeScene + 1} / 0{REEL_SCENES.length}
                    </span>
                  </div>

                  {/* Bottom dish caption */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#141A16] via-[#141A16]/80 to-transparent p-5 sm:p-6">
                    <div className="flex items-baseline justify-between gap-4">
                      <div>
                        <p className="font-display text-2xl font-medium text-[#FAF8F3]">
                          {current.title}
                        </p>
                        <p className="mt-1 text-xs text-[#C6CFC8]">
                          {current.caption}
                        </p>
                      </div>
                      <span className="shrink-0 text-base font-bold text-[#E8B15E] tabular-nums">
                        {formatCop(current.priceCop)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Interactive scene selector + scroll progress bar */}
              <div className="mt-4 flex items-center justify-between gap-4 px-1">
                <div className="flex items-center gap-2">
                  {REEL_SCENES.map((scene, idx) => (
                    <button
                      key={scene.id}
                      type="button"
                      onClick={() => {
                        setAutoPlay(false);
                        setActiveScene(idx);
                      }}
                      aria-label={`Ver plato destacado: ${scene.title}`}
                      className={`h-2.5 rounded-full transition-[width,background-color] duration-200 cursor-pointer ${
                        idx === activeScene
                          ? 'w-8 bg-[#C97A16]'
                          : 'w-2.5 bg-white/25 hover:bg-white/50'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs text-[#9AA69D]">
                  Especialidades de temporada
                </span>
              </div>

              <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-white/10">
                <motion.div
                  style={{ scaleX: progressBarScaleX, transformOrigin: 'left' }}
                  className="h-full w-full bg-gradient-to-r from-[#C97A16] to-[#E8B15E]"
                />
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
