import React from 'react';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react';
import { colors } from './ui';

export default function LegalModal({ open, type, onClose }) {
  const { t, i18n } = useTranslation();
  if (!open) return null;

  const isPrivacy = type === 'privacy';
  const title = isPrivacy ? t('legal.privacyTitle') : t('legal.termsTitle');
  const body = isPrivacy ? t('legal.privacyBody') : t('legal.termsBody');

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div
        className={`w-full max-w-md max-h-[85vh] flex flex-col ${colors.cardBg} ${colors.cardBorder} border rounded-2xl shadow-2xl`}
        role="dialog"
        aria-modal="true"
      >
        <div className={`flex items-center justify-between p-4 border-b ${colors.divider}`}>
          <h3 className={`text-sm font-extrabold ${colors.text}`}>{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className={`p-1 rounded-lg ${colors.textMuted} hover:text-[#D4AF37]`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className={`p-4 overflow-y-auto text-xs leading-relaxed whitespace-pre-line ${colors.textMuted}`}>
          {body}
        </div>
        <div className={`p-4 border-t ${colors.divider}`}>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-3 rounded-xl gradient-gold text-[#0B0B0C] text-sm font-bold"
          >
            {t('legal.close')}
          </button>
        </div>
      </div>
    </div>
  );
}
