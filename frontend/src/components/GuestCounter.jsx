import React from 'react';
import { useTranslation } from 'react-i18next';
import { Minus, Plus, Users } from 'lucide-react';
import { colors } from './ui';

export default function GuestCounter({ value, max, onChange }) {
  const { t } = useTranslation();
  const cap = Math.max(1, max || 1);

  return (
    <div className={`rounded-2xl border ${colors.cardBorder} ${colors.cardBg} p-4`}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 rounded-xl bg-[#D4AF37]/15 flex items-center justify-center">
            <Users className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <div>
            <p className={`text-xs font-bold ${colors.text}`}>{t('booking.guests')}</p>
            <p className={`text-[10px] ${colors.textMuted}`}>
              {t('booking.guestsMax', { count: cap })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={value <= 1}
            onClick={() => onChange(value - 1)}
            className="w-10 h-10 rounded-xl border border-gray-200 dark:border-[#2A2A30] flex items-center justify-center text-[#D4AF37] disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#D4AF37]/10 transition"
          >
            <Minus className="w-4 h-4" />
          </button>
          <span className={`w-10 text-center text-lg font-extrabold tabular-nums ${colors.text}`}>
            {value}
          </span>
          <button
            type="button"
            disabled={value >= cap}
            onClick={() => onChange(value + 1)}
            className="w-10 h-10 rounded-xl border border-gray-200 dark:border-[#2A2A30] flex items-center justify-center text-[#D4AF37] disabled:opacity-30 disabled:cursor-not-allowed hover:bg-[#D4AF37]/10 transition"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
