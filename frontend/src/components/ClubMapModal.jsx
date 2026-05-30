import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { X, ExternalLink } from 'lucide-react';
import { DEFAULT_MAP_CENTER } from '../constants/amenities';
import { colors, GoldButton } from './ui';
import InteractiveMap from './map/InteractiveMap';

export default function ClubMapModal({ open, club, onClose, onToast }) {
  const { t } = useTranslation();

  if (!open || !club) return null;

  const clubLat = club.latitude ?? DEFAULT_MAP_CENTER.lat;
  const clubLng = club.longitude ?? DEFAULT_MAP_CENTER.lng;
  const yandexUrl = `https://yandex.ru/maps/?pt=${clubLng},${clubLat}&z=18&l=map`;

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-sm">
      <div className={`w-full max-w-md ${colors.cardBg} rounded-t-2xl sm:rounded-2xl border ${colors.cardBorder} overflow-hidden shadow-2xl`}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#1F1F23]">
          <div className="min-w-0">
            <p className={`text-sm font-bold truncate ${colors.text}`}>{club.name}</p>
            <p className={`text-[10px] truncate ${colors.textMuted}`}>{club.address}</p>
          </div>
          <button type="button" onClick={onClose} className="p-2 rounded-lg hover:bg-white/5 shrink-0">
            <X className="w-5 h-5" />
          </button>
        </div>
        <InteractiveMap
          latitude={clubLat}
          longitude={clubLng}
          picking={false}
          showGeolocate
          heightClass="h-64 sm:h-72"
          zoom={16}
          onGeoError={(msg) => onToast?.(msg, 'error')}
        />
        <div className="p-4">
          <GoldButton type="button" onClick={() => window.open(yandexUrl, '_blank', 'noopener,noreferrer')}>
            <span className="inline-flex items-center justify-center gap-2">
              <ExternalLink className="w-4 h-4" />
              {t('club.openYandex')}
            </span>
          </GoldButton>
        </div>
      </div>
    </div>
  );
}
