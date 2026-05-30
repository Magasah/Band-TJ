import React from 'react';
import { useTranslation } from 'react-i18next';
import { Heart, LayoutGrid } from 'lucide-react';
import { colors } from './ui';

export default function HomeModeToggle({ value, onChange, favoritesCount = 0 }) {
  const { t } = useTranslation();

  const btn = (mode, icon, label, count) => {
    const active = value === mode;
    return (
      <button
        type="button"
        onClick={() => onChange(mode)}
        className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-lg text-xs font-bold transition-all ${
          active
            ? 'bg-[#D4AF37]/15 text-[#D4AF37] ring-1 ring-[#D4AF37]/35'
            : `${colors.textMuted} hover:text-[#D4AF37]`
        }`}
      >
        {icon}
        <span className="truncate">{label}</span>
        {count > 0 && (
          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#D4AF37] text-[#0B0B0C] text-[9px] font-extrabold flex items-center justify-center">
            {count}
          </span>
        )}
      </button>
    );
  };

  return (
    <div className={`flex gap-1.5 p-1.5 rounded-xl border ${colors.cardBorder} ${colors.cardBg}`}>
      {btn('all', <LayoutGrid className="w-4 h-4 shrink-0" />, t('home.tabAll'))}
      {btn('favorites', <Heart className="w-4 h-4 shrink-0" />, t('home.tabFavorites'), favoritesCount)}
    </div>
  );
}
