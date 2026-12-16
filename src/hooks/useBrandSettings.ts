import { useCallback, useEffect, useState } from 'react';
import type { BrandSettings } from '../types/restaurant';

const BRAND_STORAGE_KEY = 'brasa-olivo.brand.v1';

export const DEFAULT_BRAND_SETTINGS: BrandSettings = {
  name: 'Brasa & Olivo',
  tagline: 'Cocina de fuego y autor',
  logoUrl: '/brand/brasa-olivo-logo.jpg',
  logoShape: 'circle',
};

function readInitialBrand(): BrandSettings {
  if (typeof window === 'undefined') return DEFAULT_BRAND_SETTINGS;
  try {
    const raw = window.localStorage.getItem(BRAND_STORAGE_KEY);
    if (!raw) return DEFAULT_BRAND_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<BrandSettings>;
    return {
      name: parsed.name?.trim() || DEFAULT_BRAND_SETTINGS.name,
      tagline: parsed.tagline?.trim() || DEFAULT_BRAND_SETTINGS.tagline,
      logoUrl: parsed.logoUrl?.trim() || DEFAULT_BRAND_SETTINGS.logoUrl,
      logoShape: parsed.logoShape === 'rounded' ? 'rounded' : 'circle',
    };
  } catch {
    return DEFAULT_BRAND_SETTINGS;
  }
}

export function updateBrandEntry(
  current: BrandSettings,
  patch: Partial<BrandSettings>,
): BrandSettings {
  return {
    name: patch.name !== undefined ? patch.name.trim() || current.name : current.name,
    tagline:
      patch.tagline !== undefined
        ? patch.tagline.trim() || current.tagline
        : current.tagline,
    logoUrl:
      patch.logoUrl !== undefined
        ? patch.logoUrl.trim() || DEFAULT_BRAND_SETTINGS.logoUrl
        : current.logoUrl,
    logoShape: patch.logoShape ?? current.logoShape,
  };
}

export function useBrandSettings() {
  const [brand, setBrand] = useState<BrandSettings>(readInitialBrand);

  useEffect(() => {
    try {
      window.localStorage.setItem(BRAND_STORAGE_KEY, JSON.stringify(brand));
    } catch {
      // Ignore storage quota errors in private browsing modes.
    }
  }, [brand]);

  const updateBrand = useCallback((patch: Partial<BrandSettings>) => {
    setBrand((prev) => updateBrandEntry(prev, patch));
  }, []);

  const resetBrand = useCallback(() => {
    setBrand(DEFAULT_BRAND_SETTINGS);
  }, []);

  return {
    brand,
    updateBrand,
    resetBrand,
  };
}
