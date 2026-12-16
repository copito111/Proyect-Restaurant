import { useEffect, useState } from 'react';
import { Flame } from 'lucide-react';
import type { BrandSettings } from '../types/restaurant';
import { DEFAULT_BRAND_SETTINGS } from '../hooks/useBrandSettings';

interface BrandLogoProps {
  readonly brand: BrandSettings;
  readonly size?: 'sm' | 'md' | 'lg';
  readonly className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-9 w-9',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
};

export function BrandLogo({ brand, size = 'md', className = '' }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [brand.logoUrl]);

  const shapeClass = brand.logoShape === 'rounded' ? 'rounded-xl' : 'rounded-full';
  const isDefaultSeal = brand.logoUrl === DEFAULT_BRAND_SETTINGS.logoUrl;

  return (
    <span
      data-testid="brand-logo"
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-[#141A16] ring-1 ring-[#C97A16]/55 shadow-xs ${SIZE_CLASSES[size]} ${shapeClass} ${className}`}
    >
      {!failed && brand.logoUrl ? (
        <img
          src={brand.logoUrl}
          alt={`Logotipo de ${brand.name}`}
          onError={() => setFailed(true)}
          className={`h-full w-full object-cover ${isDefaultSeal ? 'scale-[1.35]' : ''}`}
        />
      ) : (
        <Flame className="h-5 w-5 text-[#E5A243]" />
      )}
    </span>
  );
}
