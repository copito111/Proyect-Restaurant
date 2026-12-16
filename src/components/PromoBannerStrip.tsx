import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  Megaphone,
  Sparkles,
  Tag,
} from 'lucide-react';
import type {
  BannerPlacement,
  BannerTheme,
  DishCategory,
  PromoBanner,
} from '../types/restaurant';

interface PromoBannerStripProps {
  readonly banners: readonly PromoBanner[];
  readonly placement: BannerPlacement;
  readonly onAction: (banner: PromoBanner) => void;
  readonly compact?: boolean;
}

const THEME_STYLES: Record<
  BannerTheme,
  {
    readonly container: string;
    readonly eyebrow: string;
    readonly title: string;
    readonly description: string;
    readonly promoPill: string;
    readonly cta: string;
  }
> = {
  ember: {
    container:
      'border-[#C97A16]/35 bg-gradient-to-br from-[#161E18] via-[#141A16] to-[#231B11] text-[#FAF8F3]',
    eyebrow: 'border-[#E5A243]/35 bg-[#C97A16]/15 text-[#F2BA68]',
    title: 'text-[#FAF8F3]',
    description: 'text-[#C6CFC8]',
    promoPill:
      'border-[#E5A243]/40 bg-[#141A16]/80 text-[#F2BA68] hover:border-[#F2BA68]',
    cta: 'bg-[#C97A16] text-[#141A16] hover:bg-[#DDA03A]',
  },
  basil: {
    container:
      'border-[#2F6B4F]/45 bg-gradient-to-br from-[#12221B] via-[#152820] to-[#1C352A] text-[#FAF8F3]',
    eyebrow: 'border-[#86EFAC]/30 bg-[#2F6B4F]/35 text-[#A5E0C2]',
    title: 'text-[#FAF8F3]',
    description: 'text-[#C5D8CD]',
    promoPill:
      'border-[#98D9B6]/35 bg-[#0E1A14]/75 text-[#A5E0C2] hover:border-[#A5E0C2]',
    cta: 'bg-[#FAF8F3] text-[#141A16] hover:bg-[#E5A243]',
  },
  olive: {
    container:
      'border-[#1B2620]/12 bg-gradient-to-br from-[#F4EFE4] via-[#FAF8F3] to-[#EFE7D6] text-[#141A16]',
    eyebrow: 'border-[#C97A16]/30 bg-[#C97A16]/12 text-[#A55F0A]',
    title: 'text-[#141A16]',
    description: 'text-[#4D5850]',
    promoPill:
      'border-[#1B2620]/15 bg-white text-[#141A16] hover:border-[#C97A16]',
    cta: 'bg-[#141A16] text-[#FAF8F3] hover:bg-[#C97A16] hover:text-[#141A16]',
  },
};

export function PromoBannerStrip({
  banners,
  placement,
  onAction,
  compact = false,
}: PromoBannerStripProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    };
  }, []);

  const visible = banners.filter((b) => b.active && b.placement === placement);
  if (visible.length === 0) return null;

  const handleCopyCode = (banner: PromoBanner) => {
    if (!banner.promoCode) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(banner.promoCode).catch(() => {});
    }
    setCopiedId(banner.id);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedId((prev) => (prev === banner.id ? null : prev));
    }, 2200);
  };

  return (
    <section
      aria-label={`Anuncios promocionales (${placement})`}
      data-testid={`promo-strip-${placement}`}
      className={
        compact
          ? 'my-8'
          : 'mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 2xl:max-w-[1520px]'
      }
    >
      <div
        className={`grid gap-5 ${
          visible.length > 1 ? 'lg:grid-cols-2' : 'grid-cols-1'
        }`}
      >
        {visible.map((banner) => {
          const style = THEME_STYLES[banner.theme];
          const isSingle = visible.length === 1;

          return (
            <article
              key={banner.id}
              data-testid={`promo-banner-${banner.id}`}
              className={`group relative overflow-hidden rounded-3xl border shadow-[0_18px_45px_-28px_rgba(20,26,22,0.55)] transition-[border-color,transform] duration-200 hover:-translate-y-0.5 ${style.container}`}
            >
              <div
                className={`grid h-full items-stretch ${
                  isSingle ? 'md:grid-cols-[1.35fr_0.85fr]' : 'sm:grid-cols-[1.25fr_0.75fr]'
                }`}
              >
                {/* Copy & Actions */}
                <div className="relative z-10 flex flex-col justify-between p-6 sm:p-7">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold tracking-wide ${style.eyebrow}`}
                      >
                        {banner.promoCode ? (
                          <Sparkles className="h-3 w-3" />
                        ) : (
                          <Megaphone className="h-3 w-3" />
                        )}
                        {banner.eyebrow}
                      </span>
                      {banner.targetCategory && (
                        <span className="rounded-full bg-black/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-current opacity-80">
                          {banner.targetCategory as DishCategory}
                        </span>
                      )}
                    </div>

                    <h3
                      className={`font-display mt-3 font-semibold leading-tight tracking-tight [text-wrap:balance] ${
                        isSingle ? 'text-2xl sm:text-[28px]' : 'text-xl sm:text-2xl'
                      } ${style.title}`}
                    >
                      {banner.title}
                    </h3>

                    <p
                      className={`mt-2 max-w-xl text-xs leading-relaxed sm:text-sm [text-wrap:pretty] ${style.description}`}
                    >
                      {banner.description}
                    </p>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onAction(banner)}
                      className={`inline-flex h-10 items-center gap-2 rounded-full px-5 text-xs font-semibold shadow-sm transition-[background-color,color,transform] duration-150 active:scale-[0.98] cursor-pointer ${style.cta}`}
                    >
                      <span>{banner.ctaLabel}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>

                    {banner.promoCode && (
                      <button
                        type="button"
                        onClick={() => handleCopyCode(banner)}
                        aria-label={`Copiar cupón ${banner.promoCode}`}
                        className={`inline-flex h-10 items-center gap-1.5 rounded-full border px-3.5 text-xs font-bold tracking-wider transition-colors cursor-pointer ${style.promoPill}`}
                      >
                        {copiedId === banner.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#4ADE80]" />
                            ¡Copiado!
                          </>
                        ) : (
                          <>
                            <Tag className="h-3.5 w-3.5" />
                            {banner.promoCode}
                            <Copy className="h-3 w-3 opacity-65" />
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>

                {/* Editorial Food Photograph */}
                <div className="relative min-h-[190px] overflow-hidden md:min-h-[220px]">
                  <img
                    src={banner.image}
                    alt={banner.title}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent md:bg-gradient-to-r md:from-black/30 md:via-transparent md:to-transparent"
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
