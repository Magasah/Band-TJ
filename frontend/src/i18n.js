import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import translationRU from './locales/ru.json';
import translationTG from './locales/tg.json';

const resources = {
  ru: {
    translation: translationRU,
  },
  tg: {
    translation: translationTG,
  },
};

// Retrieve language from localStorage or default to Telegram WebApp user language or 'ru'
const savedLanguage = localStorage.getItem('booking_lang') || 'ru';

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: savedLanguage,
    fallbackLng: 'ru',
    interpolation: {
      escapeValue: false, // react already safes from xss
    },
  });

export default i18n;
