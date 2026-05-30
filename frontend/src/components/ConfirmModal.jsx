import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, X } from 'lucide-react';
import { colors, GoldButton } from './ui';

export default function ConfirmModal({ open, title, message, confirmLabel, cancelLabel, onConfirm, onCancel, loading }) {
  const { t } = useTranslation();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
      <div
        className={`w-full max-w-sm ${colors.cardBg} ${colors.cardBorder} border rounded-2xl p-5 shadow-2xl`}
        role="dialog"
        aria-modal="true"
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-full bg-amber-100 dark:bg-amber-950/50 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400" />
            </div>
            <h3 className={`text-sm font-extrabold ${colors.text}`}>{title}</h3>
          </div>
          <button type="button" onClick={onCancel} className={`p-1 rounded-lg ${colors.textMuted} hover:text-[#D4AF37]`}>
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className={`text-xs leading-relaxed mb-5 ${colors.textMuted}`}>{message}</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className={`py-3 rounded-xl border text-xs font-bold ${colors.cardBorder} ${colors.text} hover:border-[#D4AF37] transition disabled:opacity-50`}
          >
            {cancelLabel || t('common.cancel')}
          </button>
          <GoldButton type="button" onClick={onConfirm} disabled={loading} className="!py-3 !text-xs">
            {loading ? t('common.loading') : (confirmLabel || t('booking.confirmYes'))}
          </GoldButton>
        </div>
      </div>
    </div>
  );
}
