import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { colors, Card, GoldButton } from './ui';
import LegalModal from './LegalModal';

const STORAGE_KEY = 'band_tj_terms_v1';

export function termsAccepted() {
  return localStorage.getItem(STORAGE_KEY) === '1';
}

export function acceptTerms() {
  localStorage.setItem(STORAGE_KEY, '1');
}

export default function TermsAcceptGate({ onAccepted }) {
  const { t } = useTranslation();
  const [checked, setChecked] = useState(false);
  const [legal, setLegal] = useState(null);

  const confirm = () => {
    if (!checked) return;
    acceptTerms();
    onAccepted();
  };

  return (
    <>
      <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
        <Card className="p-5 max-w-sm w-full space-y-4">
          <h2 className={`text-base font-extrabold ${colors.text}`}>{t('legal.welcome')}</h2>
          <p className={`text-xs leading-relaxed ${colors.textMuted}`}>{t('legal.acceptHint')}</p>
          <label className={`flex items-start gap-2 text-xs cursor-pointer ${colors.text}`}>
            <input
              type="checkbox"
              checked={checked}
              onChange={(e) => setChecked(e.target.checked)}
              className="mt-0.5 rounded border-gray-300 dark:border-gray-600 text-[#D4AF37]"
            />
            <span>
              {t('legal.agreePrefix')}{' '}
              <button type="button" className="text-[#D4AF37] underline" onClick={() => setLegal('terms')}>
                {t('legal.termsLink')}
              </button>{' '}
              {t('legal.and')}{' '}
              <button type="button" className="text-[#D4AF37] underline" onClick={() => setLegal('privacy')}>
                {t('legal.privacyLink')}
              </button>
            </span>
          </label>
          <GoldButton onClick={confirm} disabled={!checked}>
            {t('legal.continue')}
          </GoldButton>
        </Card>
      </div>
      <LegalModal open={!!legal} type={legal} onClose={() => setLegal(null)} />
    </>
  );
}
