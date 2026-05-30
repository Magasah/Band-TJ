import React from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, X } from 'lucide-react';
import { colors } from '../ui';

export default function DeleteClubConfirmModal({
  open,
  clubName,
  loading,
  onConfirm,
  onCancel,
}) {
  const { t } = useTranslation();
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div
        className={`w-full max-w-sm ${colors.cardBg} border border-red-300 dark:border-red-900/50 rounded-2xl p-5 shadow-2xl`}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-club-title"
      >
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-10 h-10 rounded-full bg-red-100 dark:bg-red-950/60 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400" />
            </div>
            <h3 id="delete-club-title" className={`text-sm font-extrabold ${colors.text}`}>
              {t('dangerZone.confirmTitle')}
            </h3>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className={`p-1 rounded-lg ${colors.textMuted} hover:text-red-500 disabled:opacity-40`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className={`text-xs leading-relaxed mb-2 ${colors.text}`}>
          {t('dangerZone.confirmMessage')}
        </p>
        {clubName && (
          <p className="text-xs font-bold text-red-600 dark:text-red-400 mb-5 truncate">
            «{clubName}»
          </p>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className={`py-3 rounded-xl border text-xs font-bold ${colors.cardBorder} ${colors.text} bg-gray-50 dark:bg-[#0B0B0C] hover:border-gray-400 dark:hover:border-[#3F3F46] transition disabled:opacity-50`}
          >
            {t('common.cancel')}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className="py-3 rounded-xl bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-600 text-white text-xs font-bold transition disabled:opacity-50"
          >
            {loading ? t('common.loading') : t('dangerZone.confirmDelete')}
          </button>
        </div>
      </div>
    </div>
  );
}
