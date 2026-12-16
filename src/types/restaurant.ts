export type DishCategory =
  | 'Brasas'
  | 'Entradas'
  | 'Fuertes'
  | 'Postres'
  | 'Coctelería';

export type DietaryTag = 'Chef' | 'Sin gluten' | 'Vegetariano' | 'Ahumado';

export type DishAspect = 'tall' | 'square' | 'wide';

export type MenuSortOption =
  | 'recommended'
  | 'price-asc'
  | 'price-desc'
  | 'prep-asc';

export interface Dish {
  readonly id: string;
  readonly name: string;
  readonly subtitle: string;
  readonly description: string;
  readonly category: DishCategory;
  readonly priceCop: number;
  readonly prepMinutes: number;
  readonly calories: number;
  readonly image: string;
  readonly aspect: DishAspect;
  readonly tags: readonly DietaryTag[];
  readonly ingredients: readonly string[];
  readonly pairing: string;
  readonly featured?: boolean;
}

export interface CartItem {
  readonly dish: Dish;
  readonly quantity: number;
  readonly note: string;
}

export interface FlyingDish {
  readonly id: string;
  readonly image: string;
  readonly name: string;
  readonly startX: number;
  readonly startY: number;
  readonly startWidth: number;
  readonly startHeight: number;
  readonly endX: number;
  readonly endY: number;
}

export type OrderMode = 'mesa' | 'domicilio';

export type KitchenStatus = 'recibido' | 'en_brasas' | 'listo';

export type OrderDecision = 'pendiente' | 'confirmado' | 'rechazado';

export type AccountRole = 'cliente' | 'admin';

export type UserRole = 'visitante' | AccountRole;

export interface UserAccount {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly password: string;
  readonly role: AccountRole;
  readonly avatar?: string;
  readonly createdAt: string;
}

export type PublicUser = Omit<UserAccount, 'password'>;

export interface DishInput {
  readonly name: string;
  readonly subtitle: string;
  readonly description: string;
  readonly category: DishCategory;
  readonly priceCop: number;
  readonly prepMinutes: number;
  readonly calories: number;
  readonly image: string;
  readonly tags: readonly DietaryTag[];
  readonly ingredients: readonly string[];
  readonly pairing: string;
  readonly featured?: boolean;
}

export interface SubmittedOrder {
  readonly code: string;
  readonly mode: OrderMode;
  readonly tableOrAddress: string;
  readonly customerName: string;
  readonly customerEmail?: string;
  readonly items: readonly CartItem[];
  readonly subtotal: number;
  readonly tip: number;
  readonly deliveryFee: number;
  readonly total: number;
  readonly createdAt: string;
  readonly status: KitchenStatus;
  readonly adminDecision?: OrderDecision;
  readonly adminNote?: string;
}

export type ReservationStatus = 'pendiente' | 'confirmada' | 'cancelada';

export interface ReservationData {
  readonly code: string;
  readonly guestName: string;
  readonly guestEmail?: string;
  readonly date: string;
  readonly time: string;
  readonly guests: number;
  readonly zone: 'Barra de fuego' | 'Salón principal' | 'Terraza olivo';
  readonly occasion: string;
  readonly status?: ReservationStatus;
}

export interface BrandSettings {
  readonly name: string;
  readonly tagline: string;
  readonly logoUrl: string;
  readonly logoShape: 'circle' | 'rounded';
}

export type BannerPlacement = 'hero-below' | 'menu-mid' | 'pre-footer';

export type BannerActionType = 'scroll-menu' | 'open-reservation' | 'open-cart';

export type BannerTheme = 'ember' | 'olive' | 'basil';

export interface PromoBanner {
  readonly id: string;
  readonly eyebrow: string;
  readonly title: string;
  readonly description: string;
  readonly promoCode?: string;
  readonly ctaLabel: string;
  readonly actionType: BannerActionType;
  readonly targetCategory?: DishCategory;
  readonly placement: BannerPlacement;
  readonly theme: BannerTheme;
  readonly image: string;
  readonly active: boolean;
}

export type PromoBannerInput = Omit<PromoBanner, 'id'>;
