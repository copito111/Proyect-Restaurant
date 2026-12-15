import { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Clock, Eye, Heart, Plus, Sparkles } from 'lucide-react';
import type { Dish } from '../types/restaurant';
import { formatCop } from '../utils/menu';

interface DishCardProps {
  readonly dish: Dish;
  readonly quantityInCart?: number;
  readonly isFavorite?: boolean;
  readonly onToggleFavorite?: (dishId: string) => void;
  readonly onInspect: (dish: Dish) => void;
  readonly onAddToCart: (dish: Dish, sourceImageEl: HTMLImageElement | null) => void;
}

export function DishCard({
  dish,
  quantityInCart = 0,
  isFavorite = false,
  onToggleFavorite,
  onInspect,
  onAddToCart,
}: DishCardProps) {
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [hovered, setHovered] = useState(false);

  const handleQuickAdd = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onAddToCart(dish, imgRef.current);
  };

  const handleFavoriteClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onToggleFavorite?.(dish.id);
  };

  return (
    <motion.article
      layout="position"
      initial={{ opacity: 0, y: 18, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94, transition: { duration: 0.2 } }}
      transition={{
        layout: { type: 'spring', stiffness: 320, damping: 30 },
        opacity: { duration: 0.26 },
      }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={() => onInspect(dish)}
      className="group relative flex h-full cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#1B2620]/10 bg-white shadow-sm transition-shadow duration-300 hover:shadow-xl hover:shadow-[#141A16]/12"
    >
      <div className="relative aspect-[4/3] overflow-hidden bg-[#1D2520]">
        <motion.img
          ref={imgRef}
          src={dish.image}
          alt={dish.name}
          loading="lazy"
          animate={{ scale: hovered ? 1.07 : 1 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="h-full w-full object-cover will-change-transform"
        />

        {/* Subtle permanent bottom contrast */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#141A16]/80 via-[#141A16]/10 to-transparent opacity-70 transition-opacity duration-300 group-hover:opacity-95" />

        {/* Top badges */}
        <div className="absolute left-3 right-3 top-3 flex items-center justify-between gap-2">
          <span className="rounded-full bg-[#141A16]/75 px-3 py-1 text-xs font-medium text-[#FAF8F3] backdrop-blur-md">
            {dish.category}
          </span>
          <div className="flex items-center gap-1.5">
            {dish.tags.includes('Chef') && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#C97A16] px-2.5 py-1 text-xs font-semibold text-[#141A16] shadow-sm">
                <Sparkles className="h-3 w-3" />
                Chef
              </span>
            )}
            {onToggleFavorite && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.85 }}
                onClick={handleFavoriteClick}
                aria-label={
                  isFavorite
                    ? `Quitar ${dish.name} de favoritos`
                    : `Guardar ${dish.name} en favoritos`
                }
                aria-pressed={isFavorite}
                data-testid={`favorite-dish-${dish.id}`}
                className={`flex h-8 w-8 items-center justify-center rounded-full backdrop-blur-md transition-colors cursor-pointer ${
                  isFavorite
                    ? 'bg-[#C97A16] text-[#141A16] shadow-sm'
                    : 'bg-[#141A16]/70 text-[#FAF8F3] hover:bg-[#141A16] hover:text-[#E5A243]'
                }`}
              >
                <Heart
                  className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`}
                />
              </motion.button>
            )}
          </div>
        </div>

        {/* Rich interactive hover preview panel */}
        <motion.div
          initial={false}
          animate={{
            opacity: hovered ? 1 : 0,
            y: hovered ? 0 : 12,
          }}
          transition={{ duration: 0.24, ease: 'easeOut' }}
          className="pointer-events-none absolute inset-x-3 bottom-3 rounded-xl border border-white/15 bg-[#141A16]/85 p-3.5 text-[#FAF8F3] backdrop-blur-md"
        >
          <div className="flex items-center justify-between text-xs text-[#E8B15E]">
            <span className="inline-flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {dish.prepMinutes} min
            </span>
            <span className="inline-flex items-center gap-1 text-[#D6DDD8]">
              <Eye className="h-3.5 w-3.5" />
              Ver detalle
            </span>
          </div>
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#E3E8E4]">
            {dish.ingredients.join(' · ')}
          </p>
        </motion.div>
      </div>

      {/* Card body — uniform height & aligned footer */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-semibold leading-snug text-[#141A16] transition-colors group-hover:text-[#A55F0A]">
              {dish.name}
            </h3>
            <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[#5C665E]">
              {dish.subtitle}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {dish.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full bg-[#F2ECE0] px-2.5 py-0.5 text-xs font-medium text-[#3C473F]"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-[#1B2620]/8 pt-3.5">
          <div className="flex items-center gap-2">
            <span className="text-lg font-bold tracking-tight text-[#141A16]">
              {formatCop(dish.priceCop)}
            </span>
            {quantityInCart > 0 && (
              <span className="rounded-full bg-[#C97A16]/15 px-2 py-0.5 text-[11px] font-semibold text-[#A55F0A]">
                {quantityInCart} en pedido
              </span>
            )}
          </div>

          <motion.button
            type="button"
            whileTap={{ scale: 0.92 }}
            onClick={handleQuickAdd}
            data-testid={`add-dish-${dish.id}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#141A16] px-4 py-2 text-xs font-semibold text-[#FAF8F3] transition-colors hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Agregar
          </motion.button>
        </div>
      </div>
    </motion.article>
  );
}
