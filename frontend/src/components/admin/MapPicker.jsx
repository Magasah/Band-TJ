import React, { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { colors } from '../ui';
import FieldTooltip from './FieldTooltip';
import InteractiveMap from '../map/InteractiveMap';

export default function MapPicker({ latitude, longitude, onChange, onToast }) {
  const { t } = useTranslation();
  const hasCoords = latitude != null && longitude != null;

  useEffect(() => {
    if (!hasCoords && onChange) {
      onChange(38.5598, 68.7870);
    }
  }, []);

  return (
    <div className="space-y-2">
      <div className="flex items-center">
        <span className={`text-[10px] font-bold uppercase ${colors.textMuted}`}>{t('admin.mapPick')}</span>
        <FieldTooltip text={t('admin.mapPickHint')} />
      </div>
      <InteractiveMap
        latitude={latitude}
        longitude={longitude}
        onChange={onChange}
        picking
        showGeolocate
        heightClass="h-52 sm:h-56"
        onGeoError={(msg) => onToast?.(msg, 'error')}
      />
      {hasCoords && (
        <p className={`text-[10px] ${colors.textMuted}`}>
          {t('admin.coords')}: {latitude.toFixed(5)}, {longitude.toFixed(5)}
        </p>
      )}
    </div>
  );
}
