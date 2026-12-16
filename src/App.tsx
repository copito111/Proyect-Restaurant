import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'framer-motion';
import type {
  CartItem,
  Dish,
  DishCategory,
  FlyingDish,
  PromoBanner,
} from './types/restaurant';
import { useAuth } from './hooks/useAuth';
import { useBrandSettings } from './hooks/useBrandSettings';
import { useBanners } from './hooks/useBanners';
import { useDishes } from './hooks/useDishes';
import { useCart } from './hooks/useCart';
import { useOrderHistory } from './hooks/useOrderHistory';
import { useReservations } from './hooks/useReservations';
import { useReviews } from './hooks/useReviews';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { PromoBannerStrip } from './components/PromoBannerStrip';
import { MasonryMenu } from './components/MasonryMenu';
import { ExperienceSection } from './components/ExperienceSection';
import { Footer } from './components/Footer';
import { DishModal } from './components/DishModal';
import { FlyToCartLayer } from './components/FlyToCartLayer';
import { CartDrawer } from './components/CartDrawer';
import { ReservationModal } from './components/ReservationModal';
import { OrdersModal } from './components/OrdersModal';
import { SideMenuDrawer } from './components/SideMenuDrawer';
import { AuthModal } from './components/AuthModal';
import { AdminDashboardModal } from './components/AdminDashboardModal';
import { ConciergeChatbot } from './components/ConciergeChatbot';
import { CartToast } from './components/CartToast';
import { MobileCartBar } from './components/MobileCartBar';
import type { ChatActionId } from './utils/chatbotEngine';

export default function App() {
  const {
    user,
    role,
    users,
    login,
    register,
    loginAsDemo,
    logout,
    createUser,
    updateUser,
    deleteUser,
    requestPasswordReset,
    confirmPasswordReset,
  } = useAuth();
  const { brand, updateBrand, resetBrand } = useBrandSettings();
  const {
    banners,
    createBanner,
    updateBanner,
    toggleBannerActive,
    deleteBanner,
    resetBanners,
  } = useBanners();
  const { dishes, createDish, updateDish, deleteDish, resetCatalog } = useDishes();
  const { items, addItem, updateQuantity, removeItem, clearCart } = useCart();
  const {
    orders,
    addOrder,
    confirmOrder,
    rejectOrder,
    updateOrder,
    deleteOrder,
    clearOrders,
  } = useOrderHistory();
  const {
    reservations,
    addReservation,
    updateReservationStatus,
    deleteReservation,
  } = useReservations();
  const { reviews, ratingsByDish, addReview } = useReviews();

  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  const [requestedCategory, setRequestedCategory] = useState<{
    readonly category: DishCategory;
    readonly tick: number;
  } | null>(null);
  const [sideMenuOpen, setSideMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'recovery'>('login');
  const [adminOpen, setAdminOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [reservationOpen, setReservationOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [flyingDishes, setFlyingDishes] = useState<FlyingDish[]>([]);
  const [impactTick, setImpactTick] = useState(0);
  const [toastDish, setToastDish] = useState<Dish | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const cartButtonRef = useRef<HTMLButtonElement | null>(null);

  const visibleOrders = useMemo(() => {
    if (role === 'cliente' && user) {
      return orders.filter(
        (order) => !order.customerEmail || order.customerEmail === user.email,
      );
    }
    return orders;
  }, [orders, role, user]);

  const pendingOrdersCount = useMemo(
    () =>
      orders.filter((order) => (order.adminDecision ?? 'pendiente') === 'pendiente')
        .length,
    [orders],
  );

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

  const openAuthModal = useCallback((mode: 'login' | 'register' | 'recovery') => {
    setAuthMode(mode);
    setAuthOpen(true);
  }, []);

  const handleChatAction = useCallback(
    (actionId: ChatActionId) => {
      switch (actionId) {
        case 'open-cart':
          setCartOpen(true);
          break;
        case 'open-orders':
          setOrdersOpen(true);
          break;
        case 'open-reservation':
          setReservationOpen(true);
          break;
        case 'open-login':
          openAuthModal('login');
          break;
        case 'open-register':
          openAuthModal('register');
          break;
        case 'open-recovery':
          openAuthModal('recovery');
          break;
        case 'open-admin':
          if (role === 'admin') setAdminOpen(true);
          break;
        case 'scroll-menu': {
          const target = document.querySelector('#carta');
          if (target) {
            const reduced =
              typeof window !== 'undefined' &&
              window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
            target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
          }
          break;
        }
      }
    },
    [openAuthModal, role],
  );

  const handleBannerAction = useCallback((banner: PromoBanner) => {
    if (banner.actionType === 'open-reservation') {
      setReservationOpen(true);
      return;
    }
    if (banner.actionType === 'open-cart') {
      setCartOpen(true);
      return;
    }
    if (banner.targetCategory) {
      setRequestedCategory({
        category: banner.targetCategory,
        tick: Date.now(),
      });
    }
    const target = document.querySelector('#carta');
    if (target) {
      const reduced =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' });
    }
  }, []);

  const launchToCart = useCallback(
    (
      dish: Dish,
      note: string,
      sourceImageEl: HTMLImageElement | null,
      quantity = 1,
    ) => {
      for (let i = 0; i < quantity; i++) {
        addItem(dish, note);
      }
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

  const handleReorder = useCallback(
    (orderItems: readonly CartItem[]) => {
      for (const entry of orderItems) {
        for (let i = 0; i < entry.quantity; i++) {
          addItem(entry.dish, entry.note);
        }
      }
      setCartOpen(true);
    },
    [addItem],
  );

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#FAF8F3] text-[#1B2620]">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-full focus:bg-[#C97A16] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[#141A16] focus:shadow-lg"
        >
          Saltar al contenido principal
        </a>
        <Navbar
          brand={brand}
          cartCount={totalItems}
          ordersCount={visibleOrders.length}
          pendingOrdersCount={pendingOrdersCount}
          user={user}
          role={role}
          cartImpactTick={impactTick}
          cartButtonRef={cartButtonRef}
          onOpenSideMenu={() => setSideMenuOpen(true)}
          onOpenAuth={() => openAuthModal('login')}
          onOpenAdmin={() => setAdminOpen(true)}
          onOpenCart={() => setCartOpen(true)}
          onOpenReservation={() => setReservationOpen(true)}
          onOpenOrders={() => setOrdersOpen(true)}
        />
        <main id="main-content">
          <Hero onOpenReservation={() => setReservationOpen(true)} />
          <PromoBannerStrip
            banners={banners}
            placement="hero-below"
            onAction={handleBannerAction}
          />
          <MasonryMenu
            dishes={dishes}
            cartQuantities={cartQuantities}
            ratingsByDish={ratingsByDish}
            requestedCategory={requestedCategory}
            midBanner={
              <PromoBannerStrip
                banners={banners}
                placement="menu-mid"
                onAction={handleBannerAction}
                compact
              />
            }
            onInspectDish={setSelectedDish}
            onAddToCart={(dish, img) => launchToCart(dish, '', img)}
          />
          <ExperienceSection onOpenReservation={() => setReservationOpen(true)} />
          <PromoBannerStrip
            banners={banners}
            placement="pre-footer"
            onAction={handleBannerAction}
          />
        </main>
      <Footer
        brand={brand}
        role={role}
        onOpenReservation={() => setReservationOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onOpenOrders={() => setOrdersOpen(true)}
        onOpenAuth={() => openAuthModal('login')}
        onOpenSideMenu={() => setSideMenuOpen(true)}
      />
      <DishModal
        dish={selectedDish}
        reviews={reviews}
        ratingSummary={selectedDish ? ratingsByDish[selectedDish.id] : undefined}
        defaultAuthorName={user?.name ?? ''}
        isVerifiedUser={role !== 'visitante'}
        onAddReview={addReview}
        onClose={() => setSelectedDish(null)}
        onAddWithNote={(dish, note, img, qty) => launchToCart(dish, note, img, qty)}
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
      <SideMenuDrawer
        open={sideMenuOpen}
        brand={brand}
        user={user}
        role={role}
        dishCount={dishes.length}
        cartCount={totalItems}
        ordersCount={visibleOrders.length}
        pendingOrdersCount={pendingOrdersCount}
        onClose={() => setSideMenuOpen(false)}
        onOpenAuth={openAuthModal}
        onLogout={() => {
          logout();
          setAdminOpen(false);
        }}
        onOpenAdmin={() => setAdminOpen(true)}
        onOpenOrders={() => setOrdersOpen(true)}
        onOpenCart={() => setCartOpen(true)}
        onOpenReservation={() => setReservationOpen(true)}
      />
      <AuthModal
        open={authOpen}
        brand={brand}
        initialMode={authMode}
        onClose={() => setAuthOpen(false)}
        onLogin={login}
        onRegister={register}
        onLoginDemo={loginAsDemo}
        onRequestPasswordReset={requestPasswordReset}
        onConfirmPasswordReset={confirmPasswordReset}
      />
      <AdminDashboardModal
        open={adminOpen && role === 'admin'}
        brand={brand}
        banners={banners}
        orders={orders}
        reservations={reservations}
        dishes={dishes}
        users={users}
        onClose={() => setAdminOpen(false)}
        onCreateOrder={addOrder}
        onConfirmOrder={confirmOrder}
        onRejectOrder={rejectOrder}
        onUpdateOrder={updateOrder}
        onDeleteOrder={deleteOrder}
        onUpdateReservationStatus={updateReservationStatus}
        onDeleteReservation={deleteReservation}
        onCreateDish={createDish}
        onUpdateDish={updateDish}
        onDeleteDish={deleteDish}
        onResetCatalog={resetCatalog}
        onCreateUser={createUser}
        onUpdateUser={updateUser}
        onDeleteUser={deleteUser}
        onUpdateBrand={updateBrand}
        onResetBrand={resetBrand}
        onCreateBanner={createBanner}
        onUpdateBanner={updateBanner}
        onToggleBannerActive={toggleBannerActive}
        onDeleteBanner={deleteBanner}
        onResetBanners={resetBanners}
      />
      <CartDrawer
        open={cartOpen}
        items={items}
        catalog={dishes}
        defaultCustomerName={user?.name ?? ''}
        customerEmail={user?.email}
        onClose={() => setCartOpen(false)}
        onQuickAdd={(dish, note = '') => addItem(dish, note)}
        onUpdateQuantity={updateQuantity}
        onRemoveItem={removeItem}
        onClearCart={clearCart}
        onOrderSubmitted={addOrder}
      />
      <ReservationModal
        open={reservationOpen}
        defaultGuestName={user?.name ?? ''}
        guestEmail={user?.email}
        onClose={() => setReservationOpen(false)}
        onReservationCreated={addReservation}
      />
      <OrdersModal
        open={ordersOpen}
        brandName={brand.name}
        orders={visibleOrders}
        onClose={() => setOrdersOpen(false)}
        onReorder={handleReorder}
        onClearHistory={clearOrders}
      />
      <ConciergeChatbot
        brand={brand}
        role={role}
        user={user}
        dishes={dishes}
        banners={banners}
        orders={visibleOrders}
        cartCount={totalItems}
        onQuickAddDish={(dish) => launchToCart(dish, '', null)}
        onAction={handleChatAction}
      />
    </div>
    </MotionConfig>
  );
}
