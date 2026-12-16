import { useCallback, useEffect, useState } from 'react';
import type { PromoBanner, PromoBannerInput } from '../types/restaurant';
import {
  apiCreateBanner,
  apiDeleteBanner,
  apiFetchBanners,
  apiUpdateBanner,
  checkPostgresApiReady,
  isPostgresApiActive,
} from '../services/apiClient';

const BANNERS_STORAGE_KEY = 'brasa-olivo.banners.v1';

export const DEFAULT_PROMO_BANNERS: readonly PromoBanner[] = [
  {
    id: 'banner-noche-brasas',
    eyebrow: 'Campaña de Brasas · Destacado',
    title: 'Noche de Fuego: 10% OFF en cortes madurados y parrilla',
    description:
      'Aplica el cupón en tu carrito y disfruta Picanha, Bife de chorizo o Costillas BBQ al café directo del roble vivo.',
    promoCode: 'BRASA10',
    ctaLabel: 'Ver cortes a la brasa',
    actionType: 'scroll-menu',
    targetCategory: 'Brasas',
    placement: 'hero-below',
    theme: 'ember',
    image: '/dishes/bife-chorizo.jpg',
    active: true,
  },
  {
    id: 'banner-combo-chef',
    eyebrow: 'Anuncio Gourmet · Mar & Cacao',
    title: '15% OFF en pedidos desde $100.000 para compartir',
    description:
      'Combina nuestras entradas de autor con Volcán de cacao del Huila o Negroni ahumado y ahorra con código del chef.',
    promoCode: 'CHEF15',
    ctaLabel: 'Explorar postres y maridaje',
    actionType: 'scroll-menu',
    targetCategory: 'Postres',
    placement: 'menu-mid',
    theme: 'basil',
    image: '/dishes/volcan-cacao.jpg',
    active: true,
  },
  {
    id: 'banner-barra-privada',
    eyebrow: 'Experiencia Privada · Terraza Olivo',
    title: 'Reserva la Barra de Fuego para cenas y celebraciones',
    description:
      'Menú degustación de 5 tiempos con sommelier dedicado, coctelería ahumada al momento y atención preferencial.',
    ctaLabel: 'Reservar experiencia',
    actionType: 'open-reservation',
    placement: 'pre-footer',
    theme: 'olive',
    image: '/dishes/negroni-ahumado.jpg',
    active: true,
  },
];

function readInitialBanners(): PromoBanner[] {
  if (typeof window === 'undefined') return [...DEFAULT_PROMO_BANNERS];
  try {
    const raw = window.localStorage.getItem(BANNERS_STORAGE_KEY);
    if (!raw) return [...DEFAULT_PROMO_BANNERS];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [...DEFAULT_PROMO_BANNERS];
    return parsed as PromoBanner[];
  } catch {
    return [...DEFAULT_PROMO_BANNERS];
  }
}

export function createBannerEntry(
  banners: readonly PromoBanner[],
  input: PromoBannerInput,
): { readonly banners: PromoBanner[]; readonly created: PromoBanner } {
  const created: PromoBanner = {
    ...input,
    id: `banner-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 5)}`,
    eyebrow: input.eyebrow.trim() || 'Anuncio destacado',
    title: input.title.trim(),
    description: input.description.trim(),
    promoCode: input.promoCode?.trim().toUpperCase() || undefined,
    ctaLabel: input.ctaLabel.trim() || 'Ver promoción',
    image: input.image.trim() || '/dishes/picanha-brasa.jpg',
  };
  return {
    banners: [created, ...banners],
    created,
  };
}

export function updateBannerEntry(
  banners: readonly PromoBanner[],
  bannerId: string,
  patch: Partial<PromoBannerInput>,
): PromoBanner[] {
  return banners.map((banner) => {
    if (banner.id !== bannerId) return banner;
    return {
      ...banner,
      ...patch,
      eyebrow:
        patch.eyebrow !== undefined
          ? patch.eyebrow.trim() || banner.eyebrow
          : banner.eyebrow,
      title:
        patch.title !== undefined
          ? patch.title.trim() || banner.title
          : banner.title,
      description:
        patch.description !== undefined
          ? patch.description.trim()
          : banner.description,
      promoCode:
        patch.promoCode !== undefined
          ? patch.promoCode.trim().toUpperCase() || undefined
          : banner.promoCode,
      ctaLabel:
        patch.ctaLabel !== undefined
          ? patch.ctaLabel.trim() || banner.ctaLabel
          : banner.ctaLabel,
      image:
        patch.image !== undefined
          ? patch.image.trim() || banner.image
          : banner.image,
    };
  });
}

export function deleteBannerEntry(
  banners: readonly PromoBanner[],
  bannerId: string,
): PromoBanner[] {
  return banners.filter((banner) => banner.id !== bannerId);
}

export function useBanners() {
  const [banners, setBanners] = useState<PromoBanner[]>(readInitialBanners);

  useEffect(() => {
    try {
      window.localStorage.setItem(BANNERS_STORAGE_KEY, JSON.stringify(banners));
    } catch {
      // Ignore storage quota errors in restricted browsing modes.
    }
  }, [banners]);

  useEffect(() => {
    let active = true;
    void checkPostgresApiReady().then(async (ready) => {
      if (!ready || !active) return;
      const res = await apiFetchBanners();
      if (active && res.ok && Array.isArray(res.data) && res.data.length > 0) {
        setBanners(res.data);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  const createBanner = useCallback((input: PromoBannerInput) => {
    setBanners((prev) => {
      const result = createBannerEntry(prev, input);
      if (isPostgresApiActive()) {
        void apiCreateBanner(result.created);
      }
      return result.banners;
    });
  }, []);

  const updateBanner = useCallback(
    (bannerId: string, patch: Partial<PromoBannerInput>) => {
      setBanners((prev) => updateBannerEntry(prev, bannerId, patch));
      if (isPostgresApiActive()) {
        void apiUpdateBanner(bannerId, patch);
      }
    },
    [],
  );

  const toggleBannerActive = useCallback((bannerId: string) => {
    setBanners((prev) =>
      prev.map((b) => {
        if (b.id !== bannerId) return b;
        const nextActive = !b.active;
        if (isPostgresApiActive()) {
          void apiUpdateBanner(bannerId, { active: nextActive });
        }
        return { ...b, active: nextActive };
      }),
    );
  }, []);

  const deleteBanner = useCallback((bannerId: string) => {
    setBanners((prev) => deleteBannerEntry(prev, bannerId));
    if (isPostgresApiActive()) {
      void apiDeleteBanner(bannerId);
    }
  }, []);

  const resetBanners = useCallback(() => {
    setBanners([...DEFAULT_PROMO_BANNERS]);
  }, []);

  return {
    banners,
    createBanner,
    updateBanner,
    toggleBannerActive,
    deleteBanner,
    resetBanners,
  };
}
