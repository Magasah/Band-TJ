import WebApp from '@twa-dev/sdk';

const hasInitData = () =>
  Boolean(typeof window !== 'undefined' && window.Telegram?.WebApp?.initData);

export function isTelegramWebApp() {
  return hasInitData();
}

export const initTelegram = () => {
  try {
    const wa = window.Telegram?.WebApp;
    if (!wa) return;
    wa.ready();
    wa.expand();
    wa.enableClosingConfirmation();
    if (wa.disableVerticalSwipes) wa.disableVerticalSwipes();
  } catch {
    /* SDK optional during load */
  }
};

/** Sync Telegram chrome with app light/dark theme. */
export function applyTelegramTheme(theme = 'dark') {
  try {
    const wa = window.Telegram?.WebApp;
    if (!wa) return;
    const isDark = theme === 'dark';
    const bg = isDark ? '#0B0B0C' : '#F4F5F7';
    const header = isDark ? '#121214' : '#FFFFFF';
    if (wa.setHeaderColor) wa.setHeaderColor(header);
    if (wa.setBackgroundColor) wa.setBackgroundColor(bg);
    if (wa.setBottomBarColor) wa.setBottomBarColor(bg);
  } catch {
    /* optional */
  }
}

export const getTelegramUser = () => {
  const u = window.Telegram?.WebApp?.initDataUnsafe?.user;
  if (!u?.id) return null;
  return {
    telegram_id: u.id,
    first_name: u.first_name || '',
    last_name: u.last_name || '',
    name: [u.first_name, u.last_name].filter(Boolean).join(' ') || `User_${u.id}`,
    language_code: u.language_code || 'ru',
    username: u.username || null,
    photo_url: u.photo_url || null,
  };
};

export function openTelegramLink(url) {
  const wa = window.Telegram?.WebApp;
  if (wa?.openTelegramLink) {
    wa.openTelegramLink(url);
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}

export function openSupportChat() {
  const text = encodeURIComponent('Мне нужна помошь я из Band TJ');
  openTelegramLink(`https://t.me/vvewrix?text=${text}`);
}

export function showTelegramAlert(message) {
  WebApp.showAlert(message);
}

export function closeTelegramApp() {
  WebApp.close();
}

export function sendTelegramData(payload) {
  const data = typeof payload === 'string' ? payload : JSON.stringify(payload);
  WebApp.sendData(data);
}

export function hapticFeedback(type = 'light') {
  try {
    if (type === 'success') WebApp.HapticFeedback?.notificationOccurred('success');
    else WebApp.HapticFeedback?.impactOccurred(type);
  } catch {
    /* optional */
  }
}
