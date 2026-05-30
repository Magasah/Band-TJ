import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Shield, ShieldOff, User as UserIcon, X } from 'lucide-react';
import { apiFetch, authHeaders, parseApiError } from '../../api';
import { colors, Card, GoldButton, OutlineButton, SectionLabel } from '../ui';

function RoleBadge({ role }) {
  const { t } = useTranslation();
  const map = {
    superadmin: 'bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300',
    admin: 'bg-amber-100 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300',
    client: `${colors.cardBg} ${colors.textMuted}`,
  };
  const labels = {
    superadmin: t('users.roleSuperadmin'),
    admin: t('users.roleAdmin'),
    client: t('users.roleClient'),
  };
  return (
    <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${map[role] || map.client}`}>
      {labels[role] || role}
    </span>
  );
}

function UserRoleModal({ user, onClose, onUpdated, lang, onToast }) {
  const { t } = useTranslation();
  const [loading, setLoading] = useState(false);

  if (!user) return null;

  const isSuperadmin = user.role === 'superadmin';
  const isAdmin = user.role === 'admin';
  const canGrant = user.role === 'client';
  const canRevoke = user.role === 'admin';

  const applyRole = async (role) => {
    setLoading(true);
    try {
      const res = await apiFetch(`/superadmin/users/${user.id}/role`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ role }),
      });
      if (res.ok) {
        const updated = await res.json();
        onUpdated(updated);
        onToast(role === 'admin' ? t('users.granted') : t('users.revoked'), 'success');
        onClose();
      } else {
        const err = await res.json().catch(() => ({}));
        onToast(parseApiError(err.detail, lang), 'error');
      }
    } catch {
      onToast(t('common.offline'), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <Card className="w-full max-w-sm p-5 space-y-4 animate-in fade-in slide-in-from-bottom-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-full bg-[#D4AF37]/15 flex items-center justify-center shrink-0">
              <UserIcon className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <div className="min-w-0">
              <p className={`font-bold truncate ${colors.text}`}>{user.name}</p>
              <p className={`text-xs truncate ${colors.textMuted}`}>
                {user.username ? `@${user.username}` : `ID ${user.telegram_id}`}
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} className={`p-1 rounded-lg ${colors.textMuted} hover:text-[#D4AF37]`}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-2">
          <SectionLabel>{t('users.currentRole')}</SectionLabel>
          <RoleBadge role={user.role} />
        </div>

        {isSuperadmin ? (
          <p className={`text-xs ${colors.textMuted}`}>{t('users.superadminLocked')}</p>
        ) : (
          <div className="space-y-2">
            {canGrant && (
              <GoldButton
                type="button"
                className="w-full flex items-center justify-center gap-2"
                disabled={loading}
                onClick={() => applyRole('admin')}
              >
                <Shield className="w-4 h-4" />
                {t('users.grantAdmin')}
              </GoldButton>
            )}
            {canRevoke && (
              <OutlineButton
                type="button"
                className="w-full flex items-center justify-center gap-2 border-red-300 dark:border-red-800 text-red-600 dark:text-red-400"
                disabled={loading}
                onClick={() => applyRole('client')}
              >
                <ShieldOff className="w-4 h-4" />
                {t('users.revokeAdmin')}
              </OutlineButton>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}

export default function SuperadminUsersPanel({ lang, onToast }) {
  const { t } = useTranslation();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('/superadmin/users', { headers: authHeaders(false) });
      if (res.ok) setUsers(await res.json());
      else onToast(t('users.loadError'), 'error');
    } catch {
      onToast(t('common.offline'), 'error');
    } finally {
      setLoading(false);
    }
  }, [onToast, t]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpdated = (updated) => {
    setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
  };

  return (
    <div className="space-y-3">
      <SectionLabel>{t('users.title')}</SectionLabel>
      <p className={`text-xs ${colors.textMuted}`}>{t('users.subtitle')}</p>

      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className={`h-16 rounded-xl animate-pulse ${colors.cardBg} border ${colors.cardBorder}`} />
          ))}
        </div>
      ) : users.length === 0 ? (
        <Card className="p-6 text-center">
          <p className={`text-sm ${colors.textMuted}`}>{t('users.empty')}</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {users.map((user) => (
            <button
              key={user.id}
              type="button"
              onClick={() => setSelected(user)}
              className={`w-full text-left p-4 rounded-xl border ${colors.cardBorder} ${colors.cardBg} hover:border-[#D4AF37]/40 transition`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className={`font-bold text-sm truncate ${colors.text}`}>{user.name}</p>
                  <p className={`text-xs truncate ${colors.textMuted}`}>
                    {user.username ? `@${user.username}` : `TG ${user.telegram_id}`}
                  </p>
                </div>
                <RoleBadge role={user.role} />
              </div>
            </button>
          ))}
        </div>
      )}

      {selected && (
        <UserRoleModal
          user={selected}
          onClose={() => setSelected(null)}
          onUpdated={handleUpdated}
          lang={lang}
          onToast={onToast}
        />
      )}
    </div>
  );
}
