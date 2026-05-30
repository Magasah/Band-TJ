import React from 'react';
import { useTranslation } from 'react-i18next';
import { BrandHero } from './BrandLogo';
import { colors } from './ui';

export default function BrandWelcome({ userName }) {
  const { t } = useTranslation();
  const greeting = userName?.trim() || t('brand.guest');

  return (
    <div className="space-y-3">
      <BrandHero />
      <div className={`rounded-2xl border ${colors.cardBorder} ${colors.cardBg} px-4 py-3`}>
        <p className={`text-sm font-bold ${colors.text}`}>
          {t('brand.greeting', { name: greeting })}
        </p>
        <p className={`text-xs mt-1 leading-relaxed ${colors.textMuted}`}>
          {t('brand.welcomeHint')}
        </p>
      </div>
    </div>
  );
}
