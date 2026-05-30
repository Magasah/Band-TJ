import { useCallback, useEffect, useRef, useState } from 'react';
import { apiFetch, parseApiError, setAccessToken } from '../api';
import { getTelegramUser } from '../telegram';

export function useTelegramAuth({ lang = 'ru', onUser } = {}) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(null);
  const onUserRef = useRef(onUser);
  onUserRef.current = onUser;

  const authenticate = useCallback(async () => {
    setError(null);
    try {
      const initData = window.Telegram?.WebApp?.initData;
      if (!initData) {
        throw new Error(lang === 'tg' ? 'Telegram ворид нашуд' : 'Откройте приложение в Telegram');
      }

      const res = await apiFetch('/auth/telegram', {
        method: 'POST',
        body: JSON.stringify({ init_data: initData }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(parseApiError(err.detail, lang));
      }
      const data = await res.json();
      setAccessToken(data.access_token);
      const tg = getTelegramUser();
      onUserRef.current?.(data.user, tg);
      setReady(true);
      return data.user;
    } catch (e) {
      setError(e.message || 'Auth failed');
      setReady(true);
      return null;
    }
  }, [lang]);

  useEffect(() => {
    authenticate();
  }, [authenticate]);

  return { ready, error, retry: authenticate };
}
