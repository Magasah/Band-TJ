import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { apiFetch, parseApiError } from '../../api';
import { colors, GoldButton, SectionLabel } from '../ui';
import FieldTooltip from './FieldTooltip';
import AmenitiesPicker from './AmenitiesPicker';

export default function RoomEditor({ room, clubCategory, adminHeaders, onToast, lang, onSaved }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    name: '',
    price_per_hour: '',
    max_capacity: 1,
    amenities: [],
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!room) return;
    setForm({
      name: room.name || '',
      price_per_hour: room.price_per_hour ?? '',
      max_capacity: room.max_capacity || 1,
      amenities: room.amenities || [],
    });
  }, [room]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.price_per_hour) {
      onToast(t('admin.roomRequired'), 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await apiFetch(`/rooms/${room.id}`, {
        method: 'PUT',
        headers: adminHeaders(),
        body: JSON.stringify({
          name: form.name.trim(),
          price_per_hour: Number(form.price_per_hour),
          max_capacity: Number(form.max_capacity) || 1,
          amenities: form.amenities,
        }),
      });
      if (res.ok) {
        onToast(t('admin.roomSaved'), 'success');
        onSaved?.(await res.json());
      } else {
        const err = await res.json().catch(() => ({}));
        onToast(parseApiError(err.detail, lang), 'error');
      }
    } catch {
      onToast(t('common.offline'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const category = clubCategory || 'cyberclub';
  const isFootball = category === 'football';

  return (
    <form onSubmit={handleSubmit} className={`mt-3 pt-3 border-t border-dashed ${colors.divider} space-y-3`}>
      <SectionLabel>{t('admin.roomSettings')}: {room.name}</SectionLabel>

      <div>
        <label className={`text-[10px] font-bold uppercase ${colors.textMuted} flex items-center`}>
          {isFootball ? t('admin.fieldName') : t('admin.roomName')}
          <FieldTooltip text={t('admin.roomNameHint')} />
        </label>
        <input
          type="text"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          className={`w-full mt-1 rounded-xl py-2.5 px-3 text-sm ${colors.inputBg}`}
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={`text-[10px] font-bold uppercase ${colors.textMuted} flex items-center`}>
            {t('club.pricePerHour')}
            <FieldTooltip text={t('admin.pricePerHourHint')} />
          </label>
          <input
            type="number"
            min="1"
            step="1"
            value={form.price_per_hour}
            onChange={(e) => setForm((f) => ({ ...f, price_per_hour: e.target.value }))}
            className={`w-full mt-1 rounded-xl py-2.5 px-3 text-sm ${colors.inputBg}`}
            required
          />
        </div>
        <div>
          <label className={`text-[10px] font-bold uppercase ${colors.textMuted} flex items-center`}>
            {t('booking.guests')}
            <FieldTooltip text={t('admin.maxCapacityHint')} />
          </label>
          <input
            type="number"
            min="1"
            max="100"
            value={form.max_capacity}
            onChange={(e) => setForm((f) => ({ ...f, max_capacity: e.target.value }))}
            className={`w-full mt-1 rounded-xl py-2.5 px-3 text-sm ${colors.inputBg}`}
            required
          />
        </div>
      </div>

      <AmenitiesPicker
        category={category}
        value={form.amenities}
        onChange={(amenities) => setForm((f) => ({ ...f, amenities }))}
      />

      <GoldButton type="submit" disabled={saving} className="!py-2 !text-xs">
        {saving ? t('common.loading') : t('admin.saveRoom')}
      </GoldButton>
    </form>
  );
}
