import React from 'react';
import { useTranslation } from 'react-i18next';
import { Clock } from 'lucide-react';
import { colors } from '../ui';

export default function ModerationPendingBanner({ clubs }) {
  const { t } = useTranslation();
  const pending = (clubs || []).filter((c) => c.moderation_status === 'pending');
  if (pending.length === 0) return null;

  return (
    <div className="rounded-2xl border border-amber-200 dark:border-amber-800/50 bg-amber-50 dark:bg-amber-950/30 p-4 flex gap-3">
      <div className="w-10 h-10 rounded-full bg-amber-100 dark:bg-amber-900/40 flex items-center justify-center shrink-0">
        <Clock className="w-5 h-5 text-amber-600 dark:text-amber-400" />
      </div>
      <div>
        <p className="text-sm font-bold text-amber-800 dark:text-amber-300">{t('moderation.pendingBanner')}</p>
        <p className={`text-xs mt-1 ${colors.textMuted}`}>{t('moderation.pendingBannerHint')}</p>
        <ul className={`text-xs mt-2 space-y-0.5 ${colors.text}`}>
          {pending.map((c) => (
            <li key={c.id}>· {c.name}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
