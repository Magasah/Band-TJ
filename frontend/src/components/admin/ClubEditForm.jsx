import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { apiFetch, parseApiError } from '../../api';
import { clubPhotos } from '../../utils/clubMedia';
import { colors, GoldButton } from '../ui';
import ClubFormFields from './ClubFormFields';

const EMPTY = {
  name: '',
  address: '',
  description: '',
  instagram_url: '',
  category: 'cyberclub',
  open_time: '09:00',
  close_time: '22:00',
  photos: ['', '', '', ''],
  latitude: null,
  longitude: null,
};

export default function ClubEditForm({ club, adminHeaders, onSaved, onCancel, onToast, lang }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!club) return;
    const existing = clubPhotos(club);
    const slots = ['', '', '', ''];
    existing.forEach((url, i) => { slots[i] = url; });
    setForm({
      name: club.name || '',
      address: club.address || '',
      description: club.description || '',
      instagram_url: club.instagram_url || '',
      category: club.category || 'cyberclub',
      open_time: club.open_time?.substring(0, 5) || '09:00',
      close_time: club.close_time?.substring(0, 5) || '22:00',
      photos: slots,
      latitude: club.latitude ?? null,
      longitude: club.longitude ?? null,
    });
  }, [club]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.address.trim()) {
      onToast(t('admin.clubRequired'), 'error');
      return;
    }
    if (form.open_time >= form.close_time) {
      onToast(t('admin.hoursInvalid'), 'error');
      return;
    }

    setSaving(true);
    try {
      const photos = form.photos.map((p) => p.trim()).filter(Boolean).slice(0, 4);
      const res = await apiFetch(`/clubs/${club.id}`, {
        method: 'PUT',
        headers: adminHeaders(),
        body: JSON.stringify({
          name: form.name.trim(),
          address: form.address.trim(),
          description: form.description.trim() || null,
          instagram_url: form.instagram_url.trim() || null,
          category: form.category,
          photos,
          latitude: form.latitude,
          longitude: form.longitude,
          open_time: `${form.open_time}:00`,
          close_time: `${form.close_time}:00`,
        }),
      });
      if (res.ok) {
        onToast(t('admin.clubSaved'), 'success');
        onSaved?.(await res.json());
      } else {
        const err = await res.json().catch(() => ({}));
        onToast(parseApiError(err.detail, lang), 'error');
      }
    } catch {
      onToast(t('common.offline', 'Нет связи'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className={`space-y-3 pt-3 mt-3 border-t border-dashed ${colors.divider}`}>
      <ClubFormFields
        form={form}
        setForm={setForm}
        adminHeaders={adminHeaders}
        onToast={onToast}
        lang={lang}
      />
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onCancel}
          className={`py-2.5 rounded-xl border text-xs font-bold ${colors.cardBorder} ${colors.text}`}
        >
          {t('common.cancel')}
        </button>
        <GoldButton type="submit" disabled={saving} className="!py-2.5 !text-xs">
          {saving ? t('common.loading') : t('common.save')}
        </GoldButton>
      </div>
    </form>
  );
}
