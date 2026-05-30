import React from 'react';
import { useTranslation } from 'react-i18next';
import { colors } from '../ui';
import FieldTooltip from './FieldTooltip';
import PhotoDropzone from './PhotoDropzone';
import MapPicker from './MapPicker';
import AmenitiesPicker from './AmenitiesPicker';

export default function ClubFormFields({
  form,
  setForm,
  adminHeaders,
  onToast,
  lang,
  showRoomFields = false,
}) {
  const { t } = useTranslation();
  const isFootball = form.category === 'football';

  const setPhotos = (photos) => setForm((f) => ({ ...f, photos }));

  return (
    <div className="space-y-3">
      <div>
        <label className={`text-[10px] font-bold uppercase ${colors.textMuted} flex items-center`}>
          {t('admin.fieldName')}
          <FieldTooltip text={t('admin.nameHint')} />
        </label>
        <input
          type="text"
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          placeholder={t('admin.fieldName')}
          className={`w-full mt-1 rounded-xl py-2.5 px-3 text-sm ${colors.inputBg}`}
          required
        />
      </div>

      <div>
        <label className={`text-[10px] font-bold uppercase ${colors.textMuted} flex items-center`}>
          {t('admin.fieldAddress')}
          <FieldTooltip text={t('admin.addressHint')} />
        </label>
        <input
          type="text"
          value={form.address}
          onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))}
          placeholder={t('admin.fieldAddress')}
          className={`w-full mt-1 rounded-xl py-2.5 px-3 text-sm ${colors.inputBg}`}
          required
        />
      </div>

      <div>
        <label className={`text-[10px] font-bold uppercase ${colors.textMuted} flex items-center`}>
          {t('admin.category')}
          <FieldTooltip text={t('admin.categoryHint')} />
        </label>
        <select
          value={form.category}
          onChange={(e) => setForm((f) => ({
            ...f,
            category: e.target.value,
            room_amenities: [],
          }))}
          className={`w-full mt-1 rounded-xl py-2.5 px-3 text-sm ${colors.inputBg}`}
        >
          <option value="cyberclub">{t('home.filterCyber')}</option>
          <option value="football">{t('home.filterFootball')}</option>
        </select>
      </div>

      <div>
        <label className={`text-[10px] font-bold uppercase ${colors.textMuted} flex items-center`}>
          {t('admin.fieldDescription')}
          <FieldTooltip text={t('admin.descriptionHint')} />
        </label>
        <textarea
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          placeholder={t('admin.fieldDescription')}
          rows={2}
          className={`w-full mt-1 rounded-xl py-2.5 px-3 text-sm ${colors.inputBg}`}
        />
      </div>

      <div>
        <label className={`text-[10px] font-bold uppercase ${colors.textMuted} flex items-center`}>
          {t('admin.fieldInstagram')}
          <FieldTooltip text={t('admin.instagramHint')} />
        </label>
        <input
          type="url"
          value={form.instagram_url}
          onChange={(e) => setForm((f) => ({ ...f, instagram_url: e.target.value }))}
          placeholder="@club или https://instagram.com/..."
          className={`w-full mt-1 rounded-xl py-2.5 px-3 text-sm ${colors.inputBg}`}
        />
      </div>

      <PhotoDropzone
        photos={form.photos}
        onChange={setPhotos}
        adminHeaders={adminHeaders}
        onToast={onToast}
        lang={lang}
      />

      <MapPicker
        latitude={form.latitude}
        longitude={form.longitude}
        onChange={(lat, lng) => setForm((f) => ({ ...f, latitude: lat, longitude: lng }))}
        onToast={onToast}
      />

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className={`text-[10px] font-bold uppercase ${colors.textMuted}`}>{t('admin.open')}</label>
          <input
            type="time"
            value={form.open_time}
            onChange={(e) => setForm((f) => ({ ...f, open_time: e.target.value }))}
            className={`w-full mt-1 rounded-xl py-2.5 px-3 text-sm ${colors.inputBg}`}
          />
        </div>
        <div>
          <label className={`text-[10px] font-bold uppercase ${colors.textMuted}`}>{t('admin.close')}</label>
          <input
            type="time"
            value={form.close_time}
            onChange={(e) => setForm((f) => ({ ...f, close_time: e.target.value }))}
            className={`w-full mt-1 rounded-xl py-2.5 px-3 text-sm ${colors.inputBg}`}
          />
        </div>
      </div>

      {showRoomFields && (
        <>
          <div className={`pt-2 border-t border-dashed ${colors.divider}`}>
            <p className={`text-xs font-bold ${colors.text} mb-2`}>
              {isFootball ? t('admin.defaultField') : t('admin.defaultRoom')}
            </p>
            <div>
              <label className={`text-[10px] font-bold uppercase ${colors.textMuted} flex items-center`}>
                {isFootball ? t('admin.fieldName') : t('admin.roomName')}
                <FieldTooltip text={t('admin.roomNameHint')} />
              </label>
              <input
                type="text"
                value={form.default_room_name}
                onChange={(e) => setForm((f) => ({ ...f, default_room_name: e.target.value }))}
                className={`w-full mt-1 rounded-xl py-2.5 px-3 text-sm ${colors.inputBg}`}
              />
            </div>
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
                value={form.price_per_hour}
                onChange={(e) => setForm((f) => ({ ...f, price_per_hour: e.target.value }))}
                className={`w-full mt-1 rounded-xl py-2.5 px-3 text-sm ${colors.inputBg}`}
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
              />
            </div>
          </div>

          <AmenitiesPicker
            category={form.category}
            value={form.room_amenities || []}
            onChange={(room_amenities) => setForm((f) => ({ ...f, room_amenities }))}
          />
        </>
      )}
    </div>
  );
}
