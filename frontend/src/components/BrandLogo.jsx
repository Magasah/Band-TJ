import React from 'react';
import { brand } from '../config/brand';

const SIZE_CLASS = {
  xs: 'h-8 w-8 rounded-lg',
  sm: 'h-9 w-9 rounded-xl',
  md: 'h-14 w-14 rounded-2xl',
  lg: 'h-20 w-20 rounded-2xl',
};

/**
 * App icon — PNG scales cleanly in header & compact UI.
 */
export function BrandLogo({ size = 'sm', className = '' }) {
  const dim = SIZE_CLASS[size] || SIZE_CLASS.sm;
  return (
    <img
      src={brand.icon192}
      alt={brand.name}
      width={size === 'lg' ? 80 : size === 'md' ? 56 : 36}
      height={size === 'lg' ? 80 : size === 'md' ? 56 : 36}
      className={`${dim} object-cover shrink-0 ring-1 ring-[#D4AF37]/35 shadow-sm bg-[#121214] dark:bg-[#0B0B0C] ${className}`}
      loading="eager"
      decoding="async"
    />
  );
}

/**
 * Hero banner — main brand photo, adaptive width, safe in light/dark.
 */
export function BrandHero({ className = '' }) {
  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-gray-200 dark:border-[#1F1F23] bg-gray-100 dark:bg-[#121214] ${className}`}
    >
      <img
        src={brand.hero}
        alt={brand.name}
        className="w-full h-auto max-h-44 sm:max-h-52 object-cover object-center block"
        loading="eager"
        decoding="async"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent dark:from-[#0B0B0C]/80 dark:via-transparent"
        aria-hidden
      />
      <div className="absolute bottom-0 left-0 right-0 p-4">
        <p className="text-white text-lg font-extrabold tracking-tight drop-shadow-sm">{brand.name}</p>
        <p className="text-[#D4AF37] text-[10px] uppercase tracking-widest font-bold mt-0.5 drop-shadow-sm">
          Booking · PS5 · Football
        </p>
      </div>
    </div>
  );
}
