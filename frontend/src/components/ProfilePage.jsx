import React from 'react';
import { useTranslation } from 'react-i18next';
import { colors, Card, PageTitle } from './ui';

export default function ProfilePage({
  user, tgUser, profileName, onNameChange, profilePhone, onPhoneChange, onSave, saving,
}) {
  const { t } = useTranslation();
  const avatar = user?.avatar_url || tgUser?.photo_url;
  const displayName = user?.name || tgUser?.name || '—';
  const username = user?.username || tgUser?.username;

  return (
    <div className="space-y-4">
      <PageTitle>{t('profile.title')}</PageTitle>

      <Card className="p-6 flex flex-col items-center text-center">
        <div className="relative">
          {avatar ? (
            <img
              src={avatar}
              alt={displayName}
              className="w-24 h-24 rounded-full object-cover border-4 border-[#D4AF37] shadow-lg"
            />
          ) : (
            <div className="w-24 h-24 rounded-full gradient-gold flex items-center justify-center text-3xl font-extrabold text-[#0B0B0C] border-4 border-[#D4AF37]/30">
              {displayName.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
        <h2 className={`mt-4 text-lg font-extrabold ${colors.text}`}>{displayName}</h2>
        {username && (
          <p className={`text-sm ${colors.textMuted}`}>@{username}</p>
        )}
        <p className={`text-[10px] mt-1 ${colors.textMuted}`}>
          ID: {user?.telegram_id || tgUser?.telegram_id}
        </p>
        {user?.role && user.role !== 'client' && (
          <span className="mt-2 text-[10px] font-bold uppercase tracking-widest text-[#D4AF37] border border-[#D4AF37]/40 px-2 py-1 rounded-full">
            {user.role}
          </span>
        )}
      </Card>

      <Card className="p-4 space-y-3">
        <label className={`text-[10px] font-bold uppercase ${colors.textMuted}`}>
          {t('booking.name')}
        </label>
        <input
          type="text"
          value={profileName}
          onChange={(e) => onNameChange(e.target.value)}
          className={`w-full rounded-xl py-3 px-4 text-sm ${colors.inputBg}`}
        />
        <label className={`text-[10px] font-bold uppercase ${colors.textMuted}`}>
          {t('booking.phone')}
        </label>
        <input
          type="tel"
          value={profilePhone}
          onChange={(e) => onPhoneChange(e.target.value)}
          placeholder="+992 900 000 000"
          className={`w-full rounded-xl py-3 px-4 text-sm ${colors.inputBg}`}
        />
        <button
          type="button"
          onClick={onSave}
          disabled={saving}
          className="w-full py-3 rounded-xl gradient-gold text-[#0B0B0C] text-sm font-extrabold disabled:opacity-50"
        >
          {saving ? t('common.loading') : t('common.save')}
        </button>
      </Card>
    </div>
  );
}
