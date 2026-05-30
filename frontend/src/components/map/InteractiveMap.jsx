import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTranslation } from 'react-i18next';
import { LocateFixed } from 'lucide-react';
import { DEFAULT_MAP_CENTER } from '../../constants/amenities';

import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

function FlyTo({ lat, lng, zoom = 16 }) {
  const map = useMap();
  useEffect(() => {
    if (lat == null || lng == null) return;
    map.flyTo([lat, lng], zoom, { duration: 1.2 });
  }, [lat, lng, zoom, map]);
  return null;
}

function ClickHandler({ onPick, enabled }) {
  useMapEvents({
    click(e) {
      if (enabled && onPick) onPick(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

function GeolocateButton({ onLocated, onError, picking }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);

  const locate = () => {
    if (busy) return;
    if (!navigator.geolocation) {
      onError?.(t('geo.unsupported'));
      return;
    }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setBusy(false);
        onLocated(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => {
        setBusy(false);
        if (err.code === err.PERMISSION_DENIED) {
          onError?.(t('geo.denied'));
        } else if (err.code === err.TIMEOUT) {
          onError?.(t('geo.timeout'));
        } else {
          onError?.(t('geo.failed'));
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  };

  return (
    <button
      type="button"
      onClick={locate}
      disabled={busy}
      title={t('geo.myLocation')}
      aria-label={t('geo.myLocation')}
      className="absolute top-3 right-3 z-[1000] flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold shadow-lg border border-[#D4AF37]/40 bg-[#121214]/95 text-[#F3F4F6] hover:bg-[#1A1A1E] disabled:opacity-60 transition backdrop-blur-sm"
    >
      <LocateFixed className={`w-4 h-4 text-[#D4AF37] ${busy ? 'animate-pulse' : ''}`} />
      <span className="hidden sm:inline">{t('geo.myLocation')}</span>
    </button>
  );
}

export default function InteractiveMap({
  latitude,
  longitude,
  onChange,
  picking = false,
  showGeolocate = true,
  heightClass = 'h-52',
  zoom = 14,
  onGeoError,
}) {
  const hasCoords = latitude != null && longitude != null;
  const center = hasCoords
    ? [latitude, longitude]
    : [DEFAULT_MAP_CENTER.lat, DEFAULT_MAP_CENTER.lng];

  const [flyTarget, setFlyTarget] = useState(null);

  const handleLocated = (lat, lng) => {
    setFlyTarget({ lat, lng, key: Date.now() });
    if (picking && onChange) onChange(lat, lng);
  };

  return (
    <div className={`relative rounded-2xl overflow-hidden border border-[#D4AF37]/30 ${heightClass} z-0`}>
      {showGeolocate && (
        <GeolocateButton
          onLocated={handleLocated}
          onError={onGeoError}
          picking={picking}
        />
      )}
      <MapContainer center={center} zoom={zoom} scrollWheelZoom className="h-full w-full">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <ClickHandler onPick={onChange} enabled={picking} />
        {flyTarget && (
          <FlyTo lat={flyTarget.lat} lng={flyTarget.lng} zoom={Math.max(zoom, 16)} />
        )}
        {hasCoords && <Marker position={[latitude, longitude]} />}
      </MapContainer>
    </div>
  );
}
