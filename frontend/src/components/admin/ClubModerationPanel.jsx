import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, MapPin, Phone, User, XCircle } from 'lucide-react';
import { apiFetch, authHeaders, parseApiError } from '../../api';
import { resolveMediaUrl } from '../../utils/clubMedia';
import { colors, Card, GoldButton, OutlineButton, SectionLabel } from '../ui';

export default function ClubModerationPanel({ lang, onToast, onModerated }) {
  const { t } = useTranslation();
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/superadmin/clubs/moderation', { headers: authHeaders(false) });
      if (res.ok) setClubs(await res.json());
      else onToast(t('moderation.loadError'), 'error');
    } catch {
      onToast(t('common.offline'), 'error');
    } finally {
      setLoading(false);
    }
  }, [onToast, t]);

  useEffect(() => {
    load();
  }, [load]);

  const moderate = async (clubId, status) => {
    setActionId(clubId);
    try {
      const res = await apiFetch(`/superadmin/clubs/${clubId}/moderation`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setClubs((prev) => prev.filter((c) => c.id !== clubId));
        onToast(status === 'approved' ? t('moderation.approved') : t('moderation.rejected'), 'success');
        onModerated?.();
      } else {
        const err = await res.json().catch(() => ({}));
        onToast(parseApiError(err.detail, lang), 'error');
      }
    } catch {
      onToast(t('common.offline'), 'error');
    } finally {
      setActionId(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2].map((i) => (
          <div key={i} className={`h-48 rounded-2xl animate-pulse ${colors.cardBg} border ${colors.cardBorder}`} />
        ))}
      </div>
    );
  }

  if (clubs.length === 0) {
    return (
      <Card className="p-8 text-center space-y-2">
        <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
        <p className={`font-bold ${colors.text}`}>{t('moderation.emptyTitle')}</p>
        <p className={`text-xs ${colors.textMuted}`}>{t('moderation.emptyHint')}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <SectionLabel>{t('moderation.title')}</SectionLabel>
      <p className={`text-xs ${colors.textMuted}`}>{t('moderation.subtitle')}</p>

      {clubs.map((club) => {
        const cover = club.photo || club.photos?.[0];
        const busy = actionId === club.id;
        return (
          <Card key={club.id} className="overflow-hidden">
            {cover && (
              <div className="h-36 bg-gray-100 dark:bg-[#1A1A1E]">
                <img src={resolveMediaUrl(cover)} alt="" className="w-full h-full object-cover" />
              </div>
            )}
            <div className="p-4 space-y-3">
              <div>
                <p className={`text-[10px] uppercase font-bold text-[#D4AF37]`}>
                  {club.category === 'football' ? '⚽' : '🕹'} {club.category}
                </p>
                <h3 className={`text-lg font-extrabold ${colors.text}`}>{club.name}</h3>
                <p className={`text-xs flex items-center gap-1 mt-1 ${colors.textMuted}`}>
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  {club.address}
                </p>
              </div>

              {club.description && (
                <p className={`text-xs leading-relaxed ${colors.textMuted}`}>{club.description}</p>
              )}

              <div className={`rounded-xl p-3 border ${colors.cardBorder} ${colors.cardBg} space-y-1.5 text-xs`}>
                <p className={`font-bold ${colors.text}`}>{t('moderation.ownerContact')}</p>
                <p className={`flex items-center gap-2 ${colors.textMuted}`}>
                  <User className="w-3.5 h-3.5" />
                  {club.owner_name || '—'}
                  {club.owner_username && ` · @${club.owner_username}`}
                </p>
                {club.owner_phone && (
                  <p className={`flex items-center gap-2 ${colors.textMuted}`}>
                    <Phone className="w-3.5 h-3.5" />
                    {club.owner_phone}
                  </p>
                )}
              </div>

              {club.rooms?.length > 0 && (
                <div className={`text-xs ${colors.textMuted}`}>
                  {t('moderation.rooms')}: {club.rooms.map((r) => r.name).join(', ')}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 pt-1">
                <GoldButton
                  type="button"
                  disabled={busy}
                  className="flex items-center justify-center gap-1.5 text-xs"
                  onClick={() => moderate(club.id, 'approved')}
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {t('moderation.approve')}
                </GoldButton>
                <OutlineButton
                  type="button"
                  disabled={busy}
                  className="flex items-center justify-center gap-1.5 text-xs border-red-300 dark:border-red-800 text-red-600 dark:text-red-400"
                  onClick={() => moderate(club.id, 'rejected')}
                >
                  <XCircle className="w-4 h-4" />
                  {t('moderation.reject')}
                </OutlineButton>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
