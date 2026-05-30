import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { BarChart3, Inbox, Settings2, ShieldCheck, Users } from 'lucide-react';
import { colors } from '../ui';

export default function AdminTabBar({ tab, onChange, isSuperadmin, pendingCount = 0 }) {
  const { t } = useTranslation();

  const items = useMemo(() => {
    const list = [
      { id: 'pending', label: t('admin.tabPending'), icon: Inbox, badge: pendingCount },
      { id: 'all', label: t('admin.tabAll') },
      { id: 'settings', label: t('admin.tabClubs'), icon: Settings2 },
      { id: 'analytics', label: t('admin.tabAnalytics'), icon: BarChart3 },
    ];
    if (isSuperadmin) {
      list.push({ id: 'moderation', label: t('admin.tabModerationShort'), icon: ShieldCheck });
      list.push({ id: 'users', label: t('admin.tabUsersShort'), icon: Users });
    }
    return list;
  }, [isSuperadmin, pendingCount, t]);

  const cols = isSuperadmin ? 'grid-cols-3' : 'grid-cols-4';

  return (
    <div className={`grid ${cols} gap-1.5 p-1.5 rounded-xl border ${colors.cardBorder} ${colors.cardBg}`}>
      {items.map(({ id, label, icon: Icon, badge }) => {
        const active = tab === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            className={`relative flex flex-col items-center justify-center gap-1 min-h-[52px] px-1 py-2 rounded-lg text-[10px] sm:text-[11px] font-bold leading-tight text-center transition-all ${
              active
                ? 'bg-[#D4AF37]/15 text-[#D4AF37] ring-1 ring-[#D4AF37]/35'
                : `${colors.textMuted} hover:text-[#D4AF37]`
            }`}
          >
            {Icon && <Icon className="w-4 h-4 shrink-0" />}
            <span className="block w-full truncate px-0.5">{label}</span>
            {badge > 0 && id === 'pending' && (
              <span className="absolute top-1 right-1 min-w-[16px] h-4 px-1 rounded-full bg-[#D4AF37] text-[#0B0B0C] text-[8px] font-extrabold flex items-center justify-center">
                {badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
