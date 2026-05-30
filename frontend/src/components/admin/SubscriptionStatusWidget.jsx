import React from 'react';
import { useTranslation } from 'react-i18next';
import { ShieldCheck, AlertTriangle, XCircle } from 'lucide-react';
import {
  daysRemaining,
  formatSubscriptionEnd,
  subscriptionVisualState,
} from '../../utils/subscription';
import { colors, Card } from '../ui';

const STATE_STYLES = {
  active: {
    border: 'border-emerald-400/50 dark:border-emerald-600/40',
    bg: 'bg-emerald-50 dark:bg-emerald-950/30',
    icon: ShieldCheck,
    iconCls: 'text-emerald-600 dark:text-emerald-400',
    titleKey: 'billing.statusActive',
  },
  trial: {
    border: 'border-amber-400/50 dark:border-amber-600/40',
    bg: 'bg-amber-50 dark:bg-amber-950/30',
    icon: AlertTriangle,
    iconCls: 'text-amber-600 dark:text-amber-400',
    titleKey: 'billing.statusTrial',
  },
  expired: {
    border: 'border-red-400/50 dark:border-red-600/40',
    bg: 'bg-red-50 dark:bg-red-950/30',
    icon: XCircle,
    iconCls: 'text-red-600 dark:text-red-400',
    titleKey: 'billing.statusExpired',
  },
  disabled: {
    border: 'border-red-400/50 dark:border-red-600/40',
    bg: 'bg-red-50 dark:bg-red-950/30',
    icon: XCircle,
    iconCls: 'text-red-600 dark:text-red-400',
    titleKey: 'billing.statusExpired',
  },
};

export default function SubscriptionStatusWidget({ clubs, lang }) {
  const { t } = useTranslation();
  if (!clubs?.length) return null;

  return (
    <div className="space-y-3">
      {clubs.map((club) => {
        const state = subscriptionVisualState(club);
        const cfg = STATE_STYLES[state] || STATE_STYLES.expired;
        const Icon = cfg.icon;
        const days = daysRemaining(club.subscription_ends_at);

        return (
          <Card
            key={club.id}
            className={`p-4 border-2 ${cfg.border} ${cfg.bg}`}
          >
            <div className="flex items-start gap-3">
              <div className={`p-2.5 rounded-xl bg-white/80 dark:bg-black/30 ${cfg.iconCls}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div className="flex-1 min-w-0">
                <p className={`text-[10px] font-bold uppercase tracking-wide ${colors.textMuted}`}>
                  {t('billing.widgetTitle')}
                </p>
                <p className={`text-sm font-extrabold mt-0.5 ${colors.text}`}>{club.name}</p>
                <p className={`text-xs font-semibold mt-2 ${cfg.iconCls}`}>
                  {state === 'expired' || state === 'disabled'
                    ? t('billing.statusExpired')
                    : t(cfg.titleKey, { days })}
                </p>
                {state !== 'expired' && state !== 'disabled' && club.subscription_ends_at && (
                  <p className={`text-[10px] mt-1 ${colors.textMuted}`}>
                    {t('billing.until')} {formatSubscriptionEnd(club.subscription_ends_at, lang)}
                  </p>
                )}
                {(state === 'expired' || state === 'disabled') && (
                  <p className={`text-[10px] mt-2 ${colors.textMuted}`}>
                    {t('billing.hiddenHint')}
                  </p>
                )}
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
