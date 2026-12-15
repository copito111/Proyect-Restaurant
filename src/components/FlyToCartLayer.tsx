import { AnimatePresence, motion } from 'framer-motion';
import type { FlyingDish } from '../types/restaurant';

interface FlyToCartLayerProps {
  readonly flyingDishes: readonly FlyingDish[];
  readonly onFlightComplete: (flightId: string) => void;
}

/**
 * Renders cloned dish thumbnails launching along a parabolic arc from the
 * clicked dish card straight into the navbar cart button.
 */
export function FlyToCartLayer({
  flyingDishes,
  onFlightComplete,
}: FlyToCartLayerProps) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[70] overflow-hidden"
    >
      <AnimatePresence>
        {flyingDishes.map((flight) => {
          const thumbSize = Math.min(Math.max(flight.startWidth * 0.42, 76), 120);
          const originX = flight.startX + flight.startWidth / 2 - thumbSize / 2;
          const originY = flight.startY + flight.startHeight / 2 - thumbSize / 2;
          const targetX = flight.endX - thumbSize / 2;
          const targetY = flight.endY - thumbSize / 2;

          // Parabolic apex rises clearly above the higher endpoint for a playful jump.
          const midX = originX + (targetX - originX) * 0.48;
          const apexY = Math.min(originY, targetY) - 135;

          return (
            <motion.div
              key={flight.id}
              data-testid="flying-dish-particle"
              initial={{
                x: originX,
                y: originY,
                scale: 1,
                rotate: -6,
                opacity: 1,
                borderRadius: '18px',
              }}
              animate={{
                x: [originX, midX, targetX],
                y: [originY, apexY, targetY],
                scale: [1, 1.12, 0.26],
                rotate: [-6, 10, 22],
                opacity: [1, 1, 0.85],
                borderRadius: ['18px', '999px', '999px'],
              }}
              exit={{ opacity: 0, scale: 0.1 }}
              transition={{
                duration: 0.72,
                times: [0, 0.42, 1],
                ease: [0.22, 0.85, 0.36, 1],
              }}
              onAnimationComplete={() => onFlightComplete(flight.id)}
              style={{ width: thumbSize, height: thumbSize }}
              className="fixed left-0 top-0 overflow-hidden shadow-2xl shadow-[#C97A16]/40 ring-3 ring-[#C97A16]"
            >
              <img
                src={flight.image}
                alt={flight.name}
                className="h-full w-full object-cover"
              />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
