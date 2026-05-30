/** Shared subscription state for admin UI (RU/TG labels via i18n keys). */

export function parseEndDate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function daysRemaining(subscriptionEndsAt) {
  const end = parseEndDate(subscriptionEndsAt);
  if (!end) return 0;
  const ms = end.getTime() - Date.now();
  if (ms <= 0) return 0;
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
}

/**
 * @returns {'active' | 'trial' | 'expired' | 'disabled'}
 */
export function subscriptionVisualState(club) {
  if (!club) return 'disabled';
  if (!club.is_active) return 'disabled';
  const end = parseEndDate(club.subscription_ends_at);
  if (!end || end < new Date()) return 'expired';
  if (club.is_trial) return 'trial';
  return 'active';
}

export function formatSubscriptionEnd(iso, lang = 'ru') {
  const d = parseEndDate(iso);
  if (!d) return '—';
  return d.toLocaleDateString(lang === 'tg' ? 'tg-TJ' : 'ru-RU', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}
