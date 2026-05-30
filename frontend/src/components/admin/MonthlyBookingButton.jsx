import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarPlus } from 'lucide-react';
import { apiFetch, parseApiError } from '../../api';
import { colors, GoldButton } from '../ui';

export default function MonthlyBookingButton({
  room,
  club,
  adminHeaders,
  telegramId,
  profileName,
  profilePhone,
  onToast,
  lang,
}) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    date: new Date().toISOString().split('T')[0],
    start_time: '18:00',
    tariff_id: '',
    weeks: 4,
  });

  const tariffs = (room.tariffs || []).filter((x) => x.is_active !== false);

  const submit = async (e) => {
    e.preventDefault();
    if (!form.tariff_id) {
      onToast(t('tariff.select'), 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch('/admin/bookings/recurring', {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({
          telegram_id: telegramId,
          name: profileName || 'Admin booking',
          phone: profilePhone || '+992000000000',
          room_id: room.id,
          tariff_id: Number(form.tariff_id),
          date: form.date,
          start_time: form.start_time,
          hourly_units: 1,
          payment_method: 'cash',
          guests_count: room.max_capacity || 10,
          addon_ids: [],
          weeks: Number(form.weeks) || 4,
        }),
      });
      if (res.ok) {
        const list = await res.json();
        onToast(`${t('admin.monthlyCreated')} (${list.length})`, 'success');
        setOpen(false);
      } else {
        const err = await res.json().catch(() => ({}));
        onToast(parseApiError(err.detail, lang), 'error');
      }
    } catch {
      onToast(t('common.offline'), 'error');
    } finally {
      setLoading(false);
    }
  };

  if (club?.category !== 'football') return null;

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`w-full flex items-center justify-center gap-2 py-2 rounded-xl border text-xs font-semibold ${colors.cardBorder} ${colors.text} hover:border-[#D4AF37]`}
      >
        <CalendarPlus className="w-4 h-4 text-[#D4AF37]" />
        {t('admin.monthlyBook')}
      </button>

      {open && (
        <form onSubmit={submit} className={`mt-2 p-3 rounded-xl border space-y-2 ${colors.cardBorder} ${colors.cardBg}`}>
          <input
            type="date"
            value={form.date}
            onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
            className={`w-full rounded-xl py-2 px-3 text-sm ${colors.inputBg}`}
          />
          <input
            type="time"
            value={form.start_time}
            onChange={(e) => setForm((f) => ({ ...f, start_time: e.target.value }))}
            className={`w-full rounded-xl py-2 px-3 text-sm ${colors.inputBg}`}
          />
          <select
            value={form.tariff_id}
            onChange={(e) => setForm((f) => ({ ...f, tariff_id: e.target.value }))}
            className={`w-full rounded-xl py-2 px-3 text-sm ${colors.inputBg}`}
          >
            <option value="">{t('tariff.select')}</option>
            {tariffs.map((tar) => (
              <option key={tar.id} value={tar.id}>
                {tar.name} — {tar.price} TJS
              </option>
            ))}
          </select>
          <GoldButton type="submit" disabled={loading} className="!py-2 !text-xs">
            {loading ? t('common.loading') : t('admin.monthlyConfirm')}
          </GoldButton>
        </form>
      )}
    </div>
  );
}
