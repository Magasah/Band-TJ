import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin, Users, Calendar, Clock } from 'lucide-react';
import { apiFetch, parseApiError } from '../api';
import { colors, Card, GoldButton, PageTitle } from './ui';
import SkeletonCard from './skeleton/SkeletonCard';

export default function OpenMatchesView({ telegramId, profileName, profilePhone, lang, onToast }) {
  const { t } = useTranslation();
  const [matches, setMatches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [joiningId, setJoiningId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/bookings/open-matches');
      if (res.ok) setMatches(await res.json());
    } catch {
      onToast(t('common.offline'), 'error');
    } finally {
      setLoading(false);
    }
  }, [onToast, t]);

  useEffect(() => {
    load();
  }, [load]);

  const handleJoin = async (bookingId) => {
    if (!profileName?.trim()) {
      onToast(t('booking.name'), 'error');
      return;
    }
    setJoiningId(bookingId);
    try {
      const res = await apiFetch(`/bookings/${bookingId}/join`, {
        method: 'POST',
        body: JSON.stringify({
          telegram_id: telegramId,
          name: profileName,
          phone: profilePhone || null,
        }),
      });
      if (res.ok) {
        onToast(t('openMatch.joined'), 'success');
        await load();
      } else {
        const err = await res.json().catch(() => ({}));
        onToast(parseApiError(err.detail, lang), 'error');
      }
    } catch {
      onToast(t('common.offline'), 'error');
    } finally {
      setJoiningId(null);
    }
  };

  const fmtDate = (str) =>
    str
      ? new Date(str + 'T00:00:00').toLocaleDateString(lang === 'tg' ? 'tg-TJ' : 'ru-RU', {
          day: 'numeric',
          month: 'short',
        })
      : '';

  return (
    <div className="space-y-4">
      <PageTitle subtitle={t('openMatch.subtitle')}>{t('openMatch.title')}</PageTitle>

      {loading ? (
        <div className="space-y-3">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : matches.length === 0 ? (
        <Card className="p-8 text-center">
          <Users className="w-10 h-10 mx-auto text-[#D4AF37]/40 mb-2" />
          <p className={`text-sm font-semibold ${colors.text}`}>{t('openMatch.empty')}</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {matches.map((m) => {
            const start = m.start_time?.substring(0, 5);
            const end = m.end_time?.substring(0, 5);
            const perPlayer = m.price_per_player != null ? `${m.price_per_player} TJS` : '—';
            return (
              <Card key={m.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className={`text-sm font-extrabold ${colors.text}`}>{m.room?.club?.name}</p>
                    <p className={`text-xs ${colors.textMuted}`}>{m.room?.name}</p>
                  </div>
                  <span className="text-[10px] font-bold uppercase px-2 py-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400">
                    {m.spots_left} {t('openMatch.spots')}
                  </span>
                </div>

                <div className={`flex flex-wrap gap-3 text-xs ${colors.textMuted}`}>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {fmtDate(m.date)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {start} — {end}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {m.room?.club?.address}
                  </span>
                </div>

                <div className={`text-xs ${colors.text}`}>
                  <span className={colors.textMuted}>{t('openMatch.host')}: </span>
                  <span className="font-semibold">{m.user?.name || '—'}</span>
                  <span className={`ml-3 ${colors.textMuted}`}>{t('openMatch.perPlayer')}: </span>
                  <span className="font-bold text-[#D4AF37]">{perPlayer}</span>
                </div>

                <GoldButton
                  type="button"
                  disabled={joiningId === m.id}
                  onClick={() => handleJoin(m.id)}
                  className="!py-2.5 !text-xs"
                >
                  {joiningId === m.id ? t('common.loading') : t('openMatch.join')}
                </GoldButton>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
