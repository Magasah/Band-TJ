import React from 'react';
import { useTranslation } from 'react-i18next';
import { colors } from './ui';

const FILTERS = [
  { id: 'all', key: 'home.filterAll' },
  { id: 'cyberclub', key: 'home.filterCyber' },
  { id: 'football', key: 'home.filterFootball' },
];

export default function CategoryFilters({ value, onChange }) {
  const { t } = useTranslation();

  return (
    <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
      {FILTERS.map((f) => {
        const active = value === f.id;
        return (
          <button
            key={f.id}
            type="button"
            onClick={() => onChange(f.id)}
            className={`shrink-0 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
              active
                ? 'gradient-gold border-transparent text-[#0B0B0C]'
                : `${colors.cardBg} ${colors.cardBorder} ${colors.textMuted} hover:border-[#D4AF37]`
            }`}
          >
            {t(f.key)}
          </button>
        );
      })}
    </div>
  );
}
