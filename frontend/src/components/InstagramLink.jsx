import React from 'react';
import { useTranslation } from 'react-i18next';
import { ExternalLink } from 'lucide-react';
import { colors } from './ui';

export default function InstagramLink({ url }) {
  const { t } = useTranslation();
  if (!url?.trim()) return null;

  const href = url.startsWith('http') ? url : `https://instagram.com/${url.replace('@', '')}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex items-center justify-center gap-2 w-full py-3 rounded-xl border text-sm font-semibold transition ${colors.cardBg} border-pink-300 dark:border-pink-500/40 text-pink-600 dark:text-pink-400 hover:bg-pink-50 dark:hover:bg-pink-950/30`}
    >
      <ExternalLink className="w-4 h-4" />
      {t('club.instagram')}
    </a>
  );
}
