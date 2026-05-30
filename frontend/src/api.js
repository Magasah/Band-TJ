const NGROK_HEADER = { 'ngrok-skip-browser-warning': 'true' };
const TOKEN_KEY = 'band_tj_token';

let accessToken = typeof localStorage !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;

export function getAccessToken() {
  return accessToken;
}

export function setAccessToken(token) {
  accessToken = token;
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export function clearAccessToken() {
  setAccessToken(null);
}

export function parseApiError(detail, lang = 'ru') {
  if (!detail) return lang === 'tg' ? 'Хатогӣ' : 'Ошибка';
  if (typeof detail === 'string') {
    if (detail.toLowerCase().includes('rate limit')) {
      return lang === 'tg' ? 'Зиёд дархост. Баъд кӯшиш кунед.' : 'Слишком много запросов. Попробуйте позже.';
    }
    return detail;
  }
  if (detail.code === 'booking_overlap' && detail.message && typeof detail.message === 'object') {
    return detail.message[lang] || detail.message.ru || detail.message.tg;
  }
  if (detail.message && typeof detail.message === 'object') {
    return detail.message[lang] || detail.message.ru || detail.message.tg || detail.code;
  }
  return detail.code || (lang === 'tg' ? 'Хатогӣ' : 'Ошибка');
}

export async function apiFetch(path, options = {}) {
  const headers = {
    ...NGROK_HEADER,
    ...(options.headers || {}),
  };
  if (accessToken && !headers.Authorization) {
    headers.Authorization = `Bearer ${accessToken}`;
  }
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  return fetch(`/api${path}`, { ...options, headers });
}

export function authHeaders(json = true) {
  const h = { ...NGROK_HEADER };
  if (accessToken) h.Authorization = `Bearer ${accessToken}`;
  if (json) h['Content-Type'] = 'application/json';
  return h;
}

export async function uploadFiles(files, headerFn = authHeaders) {
  const form = new FormData();
  files.forEach((file) => form.append('files', file));
  const baseHeaders = headerFn(false);
  const res = await fetch('/api/upload', {
    method: 'POST',
    headers: baseHeaders,
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(parseApiError(err.detail));
  }
  return res.json();
}
