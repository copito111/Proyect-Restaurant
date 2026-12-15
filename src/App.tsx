import { useCallback, useEffect, useRef, useState } from 'react';
import { DISHES } from './data/dishes';
import type { Dish, FlyingDish } from './types/restaurant';
import { useCart } from './hooks/useCart';
import { useOrderHistory } from './hooks/useOrderHistory';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { MasonryMenu } from './components/MasonryMenu';
import { ExperienceSection } from './components/ExperienceSection';
import { DishModal } from './components/DishModal';
import { FlyToCartLayer } from './components/FlyToCartLayer';
import { CartDrawer } from './components/CartDrawer';
import { ReservationModal } from './components/ReservationModal';
import { OrdersModal } from './components/OrdersModal';
import { CartToast } from './components/CartToast';
import { MobileCartBar } from './components/MobileCartBar';

export default function App() {
  const { items, addItem, updateQuantity, removeItem, clearCart } = useCart();
  const { orders, addOrder, updateStatus } = useOrderHistory();
  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [reservationOpen, setReservationOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [flyingDishes, setFlyingDishes] = useState<FlyingDish[]>([]);
  const [impactTick, setImpactTick] = useState(0);
  const [toastDish, setToastDish] = useState<Dish | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const cartButtonRef = useRef<HTMLButtonElement | null>(null);

  const totalItems = items.reduce((sum, entry) => sum + entry.quantity, 0);
  const subtotal = items.reduce(
    (sum, entry) => sum + entry.dish.priceCop * entry.quantity,
    0,
  );
  const cartQuantities = items.reduce<Record<string, number>>((acc, entry) => {
    acc[entry.dish.id] = (acc[entry.dish.id] ?? 0) + entry.quantity;
    return acc;
  }, {});

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((dish: Dish) => {
    setToastDish(dish);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastDish(null);
    }, 2600);
  }, []);

  const launchToCart = useCallback(
    (dish: Dish, note: string, sourceImageEl: HTMLImageElement | null) => {
      addItem(dish, note);
      showToast(dish);

      const cartRect = cartButtonRef.current?.getBoundingClientRect();
      const sourceRect = sourceImageEl?.getBoundingClientRect();

      if (!cartRect || !sourceRect) {
        setImpactTick((prev) => prev + 1);
        return;
      }

      const flight: FlyingDish = {
        id: `${dish.id}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        image: dish.image,
        name: dish.name,
        startX: sourceRect.left,
        startY: sourceRect.top,
        startWidth: sourceRect.width,
        startHeight: sourceRect.height,
        endX: cartRect.left + cartRect.width / 2,
        endY: cartRect.top + cartRect.height / 2,
      };
      setFlyingDishes((prev) => [...prev, flight]);
    },
    [addItem, showToast],
  );

  const handleFlightComplete = useCallback((flightId: string) => {
    setFlyingDishes((prev) => prev.filter((item) => item.id !== flightId));
    setImpactTick((prev) => prev + 1);
  }, []);

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#1B2620]">
      <Navbar
        cartCount={totalItems}
        ordersCount={orders.length}
        cartImpactTick={impactTick}
        cartButtonRef={cartButtonRef}
        onOpenCart={() => setCartOpen(true)}
        onOpenReservation={() => setReservationOpen(true)}
        onOpenOrders={() => setOrdersOpen(true)}
      />
      <Hero onOpenReservation={() => setReservationOpen(true)} />
      <MasonryMenu
        dishes={DISHES}
        cartQuantities={cartQuantities}
        onInspectDish={setSelectedDish}
        onAddToCart={(dish, img) => launchToCart(dish, '', img)}
      />
      <ExperienceSection onOpenReservation={() => setReservationOpen(true)} />
      <DishModal
        dish={selectedDish}
        onClose={() => setSelectedDish(null)}
        onAddWithNote={(dish, note, img) => launchToCart(dish, note, img)}
      />
      <FlyToCartLayer
        flyingDishes={flyingDishes}
        onFlightComplete={handleFlightComplete}
      />
      <CartToast dish={toastDish} onOpenCart={() => setCartOpen(true)} />
      <MobileCartBar
        totalItems={totalItems}
        subtotal={subtotal}
        onOpenCart={() => setCartOpen(true)}
      />
      <CartDrawer
        open={cartOpen}
        items={items}
        catalog={DISHES}
        onClose={() => setCartOpen(false)}
        onQuickAdd={(dish) => addItem(dish, '')}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeItem}
        onClearCart={clearCart}
        onOrderSubmitted={addOrder}
      />
      <ReservationModal
        open={reservationOpen}
        onClose={() => setReservationOpen(false)}
      />
      <OrdersModal
        open={ordersOpen}
        orders={orders}
        onClose={() => setOrdersOpen(false)}
        onUpdateStatus={updateStatus}
      />
    </div>
  );
}
