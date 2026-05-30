import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';
import { apiFetch, parseApiError } from '../../api';
import { colors, GoldButton, Card } from '../ui';

const EMPTY = {
  name: '',
  price: '',
  duration_hours: 1,
  tariff_type: 'hourly',
  pass_start_time: '09:00',
  pass_end_time: '17:00',
  ends_next_day: false,
};

export default function RoomTariffManager({ room, adminHeaders, onToast, lang }) {
  const { t } = useTranslation();
  const [tariffs, setTariffs] = useState([]);
  const [draft, setDraft] = useState(EMPTY);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    const res = await apiFetch(`/rooms/${room.id}/tariffs`);
    if (res.ok) setTariffs(await res.json());
  }, [room.id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!draft.name.trim() || !draft.price) {
      onToast(t('tariff.fillRequired'), 'error');
      return;
    }
    setLoading(true);
    try {
      const body = {
        name: draft.name.trim(),
        price: Number(draft.price),
        duration_hours: Number(draft.duration_hours) || 1,
        tariff_type: draft.tariff_type,
      };
      if (draft.tariff_type === 'fixed_pass') {
        body.pass_start_time = `${draft.pass_start_time}:00`;
        body.pass_end_time = `${draft.pass_end_time}:00`;
        body.ends_next_day = draft.ends_next_day;
      }
      const res = await apiFetch(`/admin/rooms/${room.id}/tariffs`, {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify(body),
      });
      if (res.ok) {
        onToast(t('tariff.saved'), 'success');
        setDraft(EMPTY);
        await load();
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

  const handleDelete = async (tariffId) => {
    const res = await apiFetch(`/admin/tariffs/${tariffId}`, {
      method: 'DELETE',
      headers: adminHeaders(false),
    });
    if (res.ok) {
      onToast(t('tariff.deleted'), 'success');
      await load();
    }
  };

  return (
    <div className={`mt-3 pt-3 border-t border-dashed ${colors.divider} space-y-3`}>
      <p className={`text-xs font-bold ${colors.text}`}>
        {t('tariff.manage')} — {room.name}
      </p>

      {tariffs.map((tariff) => (
        <div
          key={tariff.id}
          className={`flex items-center justify-between gap-2 p-2 rounded-lg ${colors.cardBg} border ${colors.cardBorder}`}
        >
          <div>
            <p className={`text-xs font-semibold ${colors.text}`}>{tariff.name}</p>
            <p className={`text-[10px] ${colors.textMuted}`}>
              {tariff.price} TJS · {tariff.tariff_type}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleDelete(tariff.id)}
            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}

      <Card className="p-3 space-y-2">
        <form onSubmit={handleAdd} className="space-y-2">
          <input
            type="text"
            placeholder={t('tariff.namePlaceholder')}
            value={draft.name}
            onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
            className={`w-full rounded-xl py-2 px-3 text-sm ${colors.inputBg}`}
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              min="1"
              placeholder="TJS"
              value={draft.price}
              onChange={(e) => setDraft((d) => ({ ...d, price: e.target.value }))}
              className={`rounded-xl py-2 px-3 text-sm ${colors.inputBg}`}
            />
            <select
              value={draft.tariff_type}
              onChange={(e) => setDraft((d) => ({ ...d, tariff_type: e.target.value }))}
              className={`rounded-xl py-2 px-3 text-sm ${colors.inputBg}`}
            >
              <option value="hourly">{t('tariff.typeHourly')}</option>
              <option value="fixed_pass">{t('tariff.typePass')}</option>
            </select>
          </div>
          {draft.tariff_type === 'fixed_pass' && (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="time"
                value={draft.pass_start_time}
                onChange={(e) => setDraft((d) => ({ ...d, pass_start_time: e.target.value }))}
                className={`rounded-xl py-2 px-2 text-sm ${colors.inputBg}`}
              />
              <input
                type="time"
                value={draft.pass_end_time}
                onChange={(e) => setDraft((d) => ({ ...d, pass_end_time: e.target.value }))}
                className={`rounded-xl py-2 px-2 text-sm ${colors.inputBg}`}
              />
              <label className={`col-span-2 flex items-center gap-2 text-xs ${colors.text}`}>
                <input
                  type="checkbox"
                  checked={draft.ends_next_day}
                  onChange={(e) => setDraft((d) => ({ ...d, ends_next_day: e.target.checked }))}
                  className="rounded"
                />
                {t('tariff.endsNextDay')}
              </label>
            </div>
          )}
          <GoldButton type="submit" disabled={loading} className="!py-2 !text-xs">
            <Plus className="w-4 h-4 inline mr-1" />
            {t('tariff.add')}
          </GoldButton>
        </form>
      </Card>
    </div>
  );
}
