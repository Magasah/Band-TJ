import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Gift, CreditCard, Ban } from 'lucide-react';
import { apiFetch, authHeaders, parseApiError } from '../../api';
import {
  daysRemaining,
  formatSubscriptionEnd,
  subscriptionVisualState,
} from '../../utils/subscription';
import { colors } from '../ui';

export default function ClubSubscriptionPanel({ club, lang, onToast, onUpdated }) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);
  const state = subscriptionVisualState(club);
  const days = daysRemaining(club.subscription_ends_at);

  const run = async (fn) => {
    setLoading(true);
    try {
      await fn();
    } finally {
      setLoading(false);
    }
  };

  const startTrial = () =>
    run(async () => {
      const res = await apiFetch(`/admin/clubs/${club.id}/subscription/trial`, {
        method: 'POST',
        headers: authHeaders(),
      });
      if (res.ok) {
        onToast(t('billing.trialStarted'), 'success');
        onUpdated?.(await res.json());
      } else {
        const err = await res.json().catch(() => ({}));
        onToast(parseApiError(err.detail, lang), 'error');
      }
    });

  const payMonth = () =>
    run(async () => {
      const res = await apiFetch(`/admin/clubs/${club.id}/subscription/pay`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ months: 1 }),
      });
      if (res.ok) {
        onToast(t('billing.paidMonth'), 'success');
        onUpdated?.(await res.json());
      } else {
        const err = await res.json().catch(() => ({}));
        onToast(parseApiError(err.detail, lang), 'error');
      }
    });

  const deactivate = () =>
    run(async () => {
      const res = await apiFetch(`/admin/clubs/${club.id}/subscription/deactivate`, {
        method: 'POST',
        headers: authHeaders(false),
      });
      if (res.ok) {
        onToast(t('subscription.deactivated'), 'success');
        onUpdated?.(await res.json());
      } else {
        const err = await res.json().catch(() => ({}));
        onToast(parseApiError(err.detail, lang), 'error');
      }
    });

  const statusLine = () => {
    if (state === 'trial') return t('billing.statusTrial', { days });
    if (state === 'active') return t('billing.statusActive', { days });
    if (state === 'expired') return t('billing.statusExpired');
    return t('subscription.disabled');
  };

  const badgeCls =
    state === 'active'
      ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 border-emerald-300 dark:border-emerald-700'
      : state === 'trial'
      ? 'bg-amber-100 dark:bg-amber-950/50 text-amber-900 dark:text-amber-300 border-amber-300 dark:border-amber-700'
      : 'bg-red-100 dark:bg-red-950/50 text-red-800 dark:text-red-300 border-red-300 dark:border-red-700';

  return (
    <div className={`mt-3 p-4 rounded-xl border space-y-3 ${colors.cardBorder} ${colors.cardBg}`}>
      <div>
        <span className={`text-[10px] font-bold uppercase ${colors.textMuted}`}>
          {t('billing.superTitle')}
        </span>
        <p className={`text-xs font-bold mt-2 px-3 py-2 rounded-lg border ${badgeCls}`}>
          {statusLine()}
        </p>
        {club.subscription_ends_at && state !== 'expired' && state !== 'disabled' && (
          <p className={`text-[10px] mt-2 ${colors.textMuted}`}>
            {t('billing.until')} {formatSubscriptionEnd(club.subscription_ends_at, lang)}
            {club.is_trial && (
              <span className="ml-1 text-amber-600 dark:text-amber-400 font-semibold">
                · {t('billing.trialBadge')}
              </span>
            )}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <button
          type="button"
          disabled={loading}
          onClick={startTrial}
          className="flex items-center justify-center gap-2 py-3 px-2 rounded-xl text-xs font-bold border border-amber-400/60 dark:border-amber-500/50 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 hover:border-amber-500 disabled:opacity-50 transition"
        >
          <Gift className="w-4 h-4 shrink-0" />
          {t('billing.trial7')}
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={payMonth}
          className="flex items-center justify-center gap-2 py-3 px-2 rounded-xl text-xs font-bold border border-emerald-400/60 dark:border-emerald-500/50 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200 hover:border-emerald-500 disabled:opacity-50 transition"
        >
          <CreditCard className="w-4 h-4 shrink-0" />
          {t('billing.paid1Month')}
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={deactivate}
          className="flex items-center justify-center gap-2 py-3 px-2 rounded-xl text-xs font-bold border border-red-400/60 dark:border-red-500/50 bg-red-50 dark:bg-red-950/40 text-red-900 dark:text-red-200 hover:border-red-500 disabled:opacity-50 transition"
        >
          <Ban className="w-4 h-4 shrink-0" />
          {t('billing.disable')}
        </button>
      </div>
    </div>
  );
}
