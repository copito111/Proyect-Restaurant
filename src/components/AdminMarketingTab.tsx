import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Megaphone,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type {
  BannerActionType,
  BannerPlacement,
  BannerTheme,
  BrandSettings,
  DishCategory,
  PromoBanner,
  PromoBannerInput,
} from '../types/restaurant';
import { DISH_CATEGORIES } from '../data/dishes';
import { DEFAULT_BRAND_SETTINGS } from '../hooks/useBrandSettings';
import { BrandLogo } from './BrandLogo';
import { ImageUploadField, type ImagePresetOption } from './ImageUploadField';

interface AdminMarketingTabProps {
  readonly brand: BrandSettings;
  readonly banners: readonly PromoBanner[];
  readonly onUpdateBrand: (patch: Partial<BrandSettings>) => void;
  readonly onResetBrand: () => void;
  readonly onCreateBanner: (input: PromoBannerInput) => void;
  readonly onUpdateBanner: (
    bannerId: string,
    patch: Partial<PromoBannerInput>,
  ) => void;
  readonly onToggleBannerActive: (bannerId: string) => void;
  readonly onDeleteBanner: (bannerId: string) => void;
  readonly onResetBanners: () => void;
}

const PLACEMENT_LABELS: Record<BannerPlacement, string> = {
  'hero-below': 'Debajo del Hero (inicio)',
  'menu-mid': 'Dentro de la Carta (secciones)',
  'pre-footer': 'Antes del Footer (cierre)',
};

const THEME_LABELS: Record<BannerTheme, string> = {
  ember: 'Brasa Ámbar (oscuro)',
  basil: 'Bosque Albahaca (verde)',
  olive: 'Editorial Lino (claro)',
};

const BANNER_IMAGE_PRESETS: readonly ImagePresetOption[] = [
  { label: 'Bife de chorizo', path: '/dishes/bife-chorizo.jpg' },
  { label: 'Picanha a la brasa', path: '/dishes/picanha-brasa.jpg' },
  { label: 'Costillas BBQ café', path: '/dishes/costillas-cafe.jpg' },
  { label: 'Pulpo a la parrilla', path: '/dishes/pulpo-parrilla.jpg' },
  { label: 'Volcán de cacao', path: '/dishes/volcan-cacao.jpg' },
  { label: 'Negroni ahumado', path: '/dishes/negroni-ahumado.jpg' },
  { label: 'Cóctel de maracuyá', path: '/dishes/coctel-maracuya.jpg' },
  { label: 'Cheesecake vasco', path: '/dishes/cheesecake-vasco.jpg' },
];

const LOGO_PRESETS: readonly ImagePresetOption[] = [
  { label: 'Sello SVG Brasa & Olivo', path: DEFAULT_BRAND_SETTINGS.logoUrl },
  { label: 'Sello Monocromo Oscuro', path: '/brand/brasa-olivo-mark-mono-dark.svg' },
  { label: 'Sello Monocromo Claro', path: '/brand/brasa-olivo-mark-mono-light.svg' },
  { label: 'Sello Fotográfico Clásico', path: '/brand/brasa-olivo-logo.jpg' },
];

const EMPTY_BANNER: PromoBannerInput = {
  eyebrow: 'Anuncio Especial · Tiempo Limitado',
  title: '',
  description: '',
  promoCode: 'BRASA10',
  ctaLabel: 'Aprovechar oferta',
  actionType: 'scroll-menu',
  targetCategory: 'Brasas',
  placement: 'hero-below',
  theme: 'ember',
  image: '/dishes/picanha-brasa.jpg',
  active: true,
};

export function AdminMarketingTab({
  brand,
  banners,
  onUpdateBrand,
  onResetBrand,
  onCreateBanner,
  onUpdateBanner,
  onToggleBannerActive,
  onDeleteBanner,
  onResetBanners,
}: AdminMarketingTabProps) {
  const [brandDraft, setBrandDraft] = useState<BrandSettings>(brand);
  const [brandSaved, setBrandSaved] = useState(false);
  const savedTimerRef = useRef<number | null>(null);

  const [bannerFormOpen, setBannerFormOpen] = useState(false);
  const [editingBannerId, setEditingBannerId] = useState<string | null>(null);
  const [bannerForm, setBannerForm] = useState<PromoBannerInput>(EMPTY_BANNER);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    };
  }, []);

  const flashBrandSaved = () => {
    setBrandSaved(true);
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setBrandSaved(false), 2400);
  };

  const handleSaveBrand = (event: React.FormEvent) => {
    event.preventDefault();
    onUpdateBrand(brandDraft);
    flashBrandSaved();
  };

  const handleResetBrandIdentity = () => {
    onResetBrand();
    setBrandDraft(DEFAULT_BRAND_SETTINGS);
    flashBrandSaved();
  };

  const handleOpenCreateBanner = () => {
    setEditingBannerId(null);
    setBannerForm(EMPTY_BANNER);
    setBannerFormOpen(true);
  };

  const handleOpenEditBanner = (banner: PromoBanner) => {
    setEditingBannerId(banner.id);
    setBannerForm({
      eyebrow: banner.eyebrow,
      title: banner.title,
      description: banner.description,
      promoCode: banner.promoCode ?? '',
      ctaLabel: banner.ctaLabel,
      actionType: banner.actionType,
      targetCategory: banner.targetCategory,
      placement: banner.placement,
      theme: banner.theme,
      image: banner.image,
      active: banner.active,
    });
    setBannerFormOpen(true);
  };

  const handleSaveBanner = (event: React.FormEvent) => {
    event.preventDefault();
    if (!bannerForm.title.trim()) return;

    if (editingBannerId) {
      onUpdateBanner(editingBannerId, bannerForm);
    } else {
      onCreateBanner(bannerForm);
    }
    setBannerFormOpen(false);
    setEditingBannerId(null);
    setBannerForm(EMPTY_BANNER);
  };

  return (
    <div className="space-y-6">
      {/* SECTION 1: Brand Identity & Logo CRUD */}
      <form
        onSubmit={handleSaveBrand}
        data-testid="admin-brand-form"
        className="rounded-2xl border border-[#1B2620]/10 bg-white p-5 shadow-[0_2px_12px_-6px_rgba(20,26,22,0.12)]"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1B2620]/10 pb-3.5">
          <div className="flex items-center gap-3">
            <BrandLogo brand={brandDraft} size="md" />
            <div>
              <h3 className="font-display text-lg font-semibold text-[#141A16]">
                Logotipo e identidad de marca (CRUD)
              </h3>
              <p className="text-xs text-[#5C665E]">
                Sube un logo propio o personaliza el nombre y eslogan en tiempo real.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetBrandIdentity}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 text-xs font-semibold text-[#4A554D] hover:border-[#C97A16] hover:text-[#141A16] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restaurar logo oficial
          </button>
        </div>

        <div className="mt-4 grid gap-3.5 sm:grid-cols-3">
          <div>
            <label
              htmlFor="brand-name"
              className="block text-xs font-semibold text-[#3C473F]"
            >
              Nombre del restaurante
            </label>
            <input
              id="brand-name"
              type="text"
              required
              value={brandDraft.name}
              onChange={(e) =>
                setBrandDraft({ ...brandDraft, name: e.target.value })
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 text-xs text-[#141A16] focus:border-[#C97A16] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="brand-tagline"
              className="block text-xs font-semibold text-[#3C473F]"
            >
              Eslogan
            </label>
            <input
              id="brand-tagline"
              type="text"
              value={brandDraft.tagline}
              onChange={(e) =>
                setBrandDraft({ ...brandDraft, tagline: e.target.value })
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 text-xs text-[#141A16] focus:border-[#C97A16] focus:bg-white focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="brand-shape"
              className="block text-xs font-semibold text-[#3C473F]"
            >
              Marco del logotipo
            </label>
            <select
              id="brand-shape"
              value={brandDraft.logoShape}
              onChange={(e) =>
                setBrandDraft({
                  ...brandDraft,
                  logoShape: e.target.value as 'circle' | 'rounded',
                })
              }
              className="mt-1 h-10 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 text-xs text-[#141A16] focus:border-[#C97A16] focus:bg-white focus:outline-none"
            >
              <option value="circle">Sello circular</option>
              <option value="rounded">Emblema cuadrado redondeado</option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <ImageUploadField
              label="Archivo del logotipo"
              value={brandDraft.logoUrl}
              onChange={(nextLogo) =>
                setBrandDraft({ ...brandDraft, logoUrl: nextLogo })
              }
              presets={LOGO_PRESETS}
              aspect="avatar"
              helperText="Sube tu logo en PNG/JPG/WebP. Se actualizará en Navbar, Menú, Login y Footer."
              testIdPrefix="brand-logo-upload"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          {brandSaved ? (
            <span
              data-testid="brand-saved-notice"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2F6B4F]"
            >
              <CheckCircle2 className="h-4 w-4" />
              Identidad y logo actualizados en toda la app
            </span>
          ) : (
            <span className="text-[11px] text-[#6D776F]">
              Los cambios se guardan localmente y se reflejan de inmediato.
            </span>
          )}

          <button
            type="submit"
            data-testid="admin-save-brand-button"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#141A16] px-5 text-xs font-semibold text-[#FAF8F3] transition-[background-color,color,transform] duration-150 hover:bg-[#C97A16] hover:text-[#141A16] active:scale-[0.98] cursor-pointer"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Guardar logotipo y marca
          </button>
        </div>
      </form>

      {/* SECTION 2: Marketing & Section Promo Banners CRUD */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1B2620]/8 bg-white/80 p-3.5 shadow-xs">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C97A16]/15 text-[#A55F0A]">
              <Megaphone className="h-4 w-4" />
            </span>
            <div>
              <h3 className="font-display text-base font-semibold text-[#141A16]">
                Banners y anuncios por secciones ({banners.length})
              </h3>
              <p className="text-[11px] text-[#5C665E]">
                Crea campañas gastronómicas y ubícalas entre el Hero, la Carta y el Footer.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onResetBanners}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#1B2620]/15 bg-white px-3 text-xs font-semibold text-[#4A554D] hover:border-[#C97A16] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restaurar campañas
            </button>
            <button
              type="button"
              data-testid="admin-create-banner-button"
              onClick={handleOpenCreateBanner}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-[#141A16] px-4 text-xs font-semibold text-[#FAF8F3] transition-[background-color,color,transform] duration-150 hover:bg-[#C97A16] hover:text-[#141A16] active:scale-[0.98] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Nuevo anuncio
            </button>
          </div>
        </div>

        {/* Create / Edit Banner Form */}
        {bannerFormOpen && (
          <form
            onSubmit={handleSaveBanner}
            data-testid="admin-banner-form"
            className="rounded-2xl border border-[#C97A16]/35 bg-white p-5 shadow-xs"
          >
            <div className="flex items-center justify-between border-b border-[#1B2620]/10 pb-3">
              <h4 className="font-display text-lg font-semibold text-[#141A16]">
                {editingBannerId
                  ? 'Editar anuncio promocional (Update)'
                  : 'Crear anuncio promocional (Create)'}
              </h4>
              <button
                type="button"
                onClick={() => {
                  setBannerFormOpen(false);
                  setEditingBannerId(null);
                }}
                className="text-xs font-semibold text-[#5C665E] hover:text-[#141A16] cursor-pointer"
              >
                Cancelar
              </button>
            </div>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="banner-title"
                  className="block text-xs font-semibold text-[#3C473F]"
                >
                  Titular del anuncio
                </label>
                <input
                  id="banner-title"
                  type="text"
                  required
                  value={bannerForm.title}
                  onChange={(e) =>
                    setBannerForm({ ...bannerForm, title: e.target.value })
                  }
                  placeholder="Ej: 2x1 en Coctelería Ahumada los viernes"
                  className="mt-1 h-10 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 text-xs text-[#141A16] focus:border-[#C97A16] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="banner-eyebrow"
                  className="block text-xs font-semibold text-[#3C473F]"
                >
                  Etiqueta / Campaña
                </label>
                <input
                  id="banner-eyebrow"
                  type="text"
                  value={bannerForm.eyebrow}
                  onChange={(e) =>
                    setBannerForm({ ...bannerForm, eyebrow: e.target.value })
                  }
                  placeholder="Ej: Promo Viernes de Brasa"
                  className="mt-1 h-10 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 text-xs text-[#141A16] focus:border-[#C97A16] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="banner-description"
                  className="block text-xs font-semibold text-[#3C473F]"
                >
                  Mensaje promocional
                </label>
                <textarea
                  id="banner-description"
                  rows={2}
                  value={bannerForm.description}
                  onChange={(e) =>
                    setBannerForm({
                      ...bannerForm,
                      description: e.target.value,
                    })
                  }
                  placeholder="Explica el beneficio o el plato estrella que promocionas..."
                  className="mt-1 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 py-2 text-xs text-[#141A16] focus:border-[#C97A16] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="banner-placement"
                  className="block text-xs font-semibold text-[#3C473F]"
                >
                  Sección donde aparece
                </label>
                <select
                  id="banner-placement"
                  value={bannerForm.placement}
                  onChange={(e) =>
                    setBannerForm({
                      ...bannerForm,
                      placement: e.target.value as BannerPlacement,
                    })
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
                >
                  {(Object.keys(PLACEMENT_LABELS) as BannerPlacement[]).map(
                    (key) => (
                      <option key={key} value={key}>
                        {PLACEMENT_LABELS[key]}
                      </option>
                    ),
                  )}
                </select>
              </div>

              <div>
                <label
                  htmlFor="banner-theme"
                  className="block text-xs font-semibold text-[#3C473F]"
                >
                  Estilo visual
                </label>
                <select
                  id="banner-theme"
                  value={bannerForm.theme}
                  onChange={(e) =>
                    setBannerForm({
                      ...bannerForm,
                      theme: e.target.value as BannerTheme,
                    })
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
                >
                  {(Object.keys(THEME_LABELS) as BannerTheme[]).map((key) => (
                    <option key={key} value={key}>
                      {THEME_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="banner-promo"
                  className="block text-xs font-semibold text-[#3C473F]"
                >
                  Código de cupón (opcional)
                </label>
                <input
                  id="banner-promo"
                  type="text"
                  value={bannerForm.promoCode ?? ''}
                  onChange={(e) =>
                    setBannerForm({ ...bannerForm, promoCode: e.target.value })
                  }
                  placeholder="Ej: BRASA10 o CHEF15"
                  className="mt-1 h-10 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 text-xs uppercase text-[#141A16] focus:border-[#C97A16] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="banner-cta"
                  className="block text-xs font-semibold text-[#3C473F]"
                >
                  Texto del botón (CTA)
                </label>
                <input
                  id="banner-cta"
                  type="text"
                  value={bannerForm.ctaLabel}
                  onChange={(e) =>
                    setBannerForm({ ...bannerForm, ctaLabel: e.target.value })
                  }
                  placeholder="Ej: Ver platos en promoción"
                  className="mt-1 h-10 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="banner-action"
                  className="block text-xs font-semibold text-[#3C473F]"
                >
                  Acción del botón
                </label>
                <select
                  id="banner-action"
                  value={bannerForm.actionType}
                  onChange={(e) =>
                    setBannerForm({
                      ...bannerForm,
                      actionType: e.target.value as BannerActionType,
                    })
                  }
                  className="mt-1 h-10 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
                >
                  <option value="scroll-menu">Ir a sección de la Carta</option>
                  <option value="open-reservation">Abrir modal de Reserva</option>
                  <option value="open-cart">Abrir Carrito</option>
                </select>
              </div>

              {bannerForm.actionType === 'scroll-menu' && (
                <div>
                  <label
                    htmlFor="banner-category"
                    className="block text-xs font-semibold text-[#3C473F]"
                  >
                    Categoría destacada
                  </label>
                  <select
                    id="banner-category"
                    value={bannerForm.targetCategory ?? 'Brasas'}
                    onChange={(e) =>
                      setBannerForm({
                        ...bannerForm,
                        targetCategory: e.target.value as DishCategory,
                      })
                    }
                    className="mt-1 h-10 w-full rounded-xl border border-[#1B2620]/15 bg-[#FAF8F3] px-3 text-xs text-[#141A16] focus:border-[#C97A16] focus:outline-none"
                  >
                    {DISH_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="sm:col-span-2">
                <ImageUploadField
                  label="Imagen del anuncio promocional"
                  value={bannerForm.image}
                  onChange={(nextImg) =>
                    setBannerForm({ ...bannerForm, image: nextImg })
                  }
                  presets={BANNER_IMAGE_PRESETS}
                  aspect="dish"
                  testIdPrefix="banner-image-upload"
                />
              </div>
            </div>

            <div className="mt-4 flex justify-end">
              <button
                type="submit"
                data-testid="admin-save-banner-button"
                className="rounded-xl bg-[#141A16] px-5 py-2.5 text-xs font-semibold text-[#FAF8F3] transition-colors hover:bg-[#C97A16] hover:text-[#141A16] cursor-pointer"
              >
                {editingBannerId ? 'Guardar cambios del anuncio' : 'Publicar anuncio'}
              </button>
            </div>
          </form>
        )}

        {/* Active & Paused Banners List */}
        <ul className="space-y-2.5">
          {banners.map((banner) => (
            <li
              key={banner.id}
              data-testid={`admin-banner-${banner.id}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#1B2620]/10 bg-white p-3.5 shadow-[0_2px_12px_-6px_rgba(20,26,22,0.12)]"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <img
                  src={banner.image}
                  alt={banner.title}
                  className="h-14 w-20 shrink-0 rounded-xl object-cover ring-1 ring-black/10"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        banner.active
                          ? 'bg-[#2F6B4F]/15 text-[#2F6B4F]'
                          : 'bg-[#E5DEC9] text-[#5C665E]'
                      }`}
                    >
                      {banner.active ? 'Activo' : 'Pausado'}
                    </span>
                    <span className="rounded-full bg-[#F2ECE0] px-2 py-0.5 text-[10px] font-semibold text-[#4A554D]">
                      {PLACEMENT_LABELS[banner.placement]}
                    </span>
                    {banner.promoCode && (
                      <span className="rounded-full bg-[#C97A16]/15 px-2 py-0.5 text-[10px] font-bold text-[#A55F0A]">
                        {banner.promoCode}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 truncate font-display text-sm font-semibold text-[#141A16]">
                    {banner.title}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onToggleBannerActive(banner.id)}
                  aria-label={
                    banner.active
                      ? `Pausar anuncio ${banner.title}`
                      : `Activar anuncio ${banner.title}`
                  }
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#1B2620]/15 text-[#3C473F] hover:border-[#C97A16] hover:text-[#A55F0A] cursor-pointer"
                >
                  {banner.active ? (
                    <Eye className="h-3.5 w-3.5" />
                  ) : (
                    <EyeOff className="h-3.5 w-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenEditBanner(banner)}
                  aria-label={`Editar anuncio ${banner.title}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#1B2620]/15 text-[#3C473F] hover:border-[#C97A16] hover:text-[#A55F0A] cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  data-testid={`admin-delete-banner-${banner.id}`}
                  onClick={() => onDeleteBanner(banner.id)}
                  aria-label={`Eliminar anuncio ${banner.title}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
