import { useRef, useState } from 'react';
import { DISHES } from './data/dishes';
import type { Dish } from './types/restaurant';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { MasonryMenu } from './components/MasonryMenu';
import { DishModal } from './components/DishModal';

export default function App() {
  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  const [count, setCount] = useState(0);
  const [impactTick, setImpactTick] = useState(0);
  const cartButtonRef = useRef<HTMLButtonElement | null>(null);

  const handleAdd = (_dish: Dish, _img: HTMLImageElement | null) => {
    setCount((prev) => prev + 1);
    setImpactTick((prev) => prev + 1);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#1B2620]">
      <Navbar
        cartCount={count}
        cartImpactTick={impactTick}
        cartButtonRef={cartButtonRef}
        onOpenCart={() => undefined}
        onOpenReservation={() => undefined}
      />
      <Hero onOpenReservation={() => undefined} />
      <MasonryMenu
        dishes={DISHES}
        onInspectDish={setSelectedDish}
        onAddToCart={handleAdd}
      />
      <DishModal
        dish={selectedDish}
        onClose={() => setSelectedDish(null)}
        onAddWithNote={(dish, _note, img) => handleAdd(dish, img)}
      />
    </div>
  );
}
