import React from 'react';
import { useTranslation } from 'react-i18next';
import { amenitiesForCategory } from '../../constants/amenities';
import { colors } from '../ui';

export default function AmenitiesPicker({ category, value = [], onChange }) {
  const { t } = useTranslation();
  const options = amenitiesForCategory(category);

  const toggle = (id) => {
    if (value.includes(id)) {
      onChange(value.filter((x) => x !== id));
    } else {
      onChange([...value, id]);
    }
  };

  return (
    <div className="space-y-2">
      <span className={`text-[10px] font-bold uppercase ${colors.textMuted}`}>{t('amenities.title')}</span>
      <div className="flex flex-wrap gap-2">
        {options.map((opt) => {
          const active = value.includes(opt.id);
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => toggle(opt.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                active
                  ? 'gradient-gold border-transparent text-[#0B0B0C]'
                  : `${colors.cardBg} ${colors.cardBorder} ${colors.text} hover:border-[#D4AF37]/50`
              }`}
            >
              {t(opt.labelKey)}
            </button>
          );
        })}
      </div>
    </div>
  );
}
