import React from 'react';
import { Heart } from 'lucide-react';

export default function FavoriteButton({ active, onClick, className = '' }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        e.preventDefault();
        onClick?.(e);
      }}
      className={`w-9 h-9 rounded-full flex items-center justify-center backdrop-blur-md border transition-all ${
        active
          ? 'bg-[#D4AF37]/90 border-[#D4AF37] text-[#0B0B0C] scale-105'
          : 'bg-black/50 border-white/20 text-white hover:border-[#D4AF37] hover:text-[#D4AF37]'
      } ${className}`}
      aria-label={active ? 'Убрать из избранного' : 'В избранное'}
    >
      <Heart className={`w-4 h-4 ${active ? 'fill-current' : ''}`} />
    </button>
  );
}
