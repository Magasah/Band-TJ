import React, { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Trash2 } from 'lucide-react';
import { apiFetch, parseApiError } from '../../api';
import { colors, GoldButton, Card } from '../ui';

const EMPTY = { name: '', price: '' };

export default function ClubAddonManager({ clubId, adminHeaders, onToast, lang }) {
  const { t } = useTranslation();
  const [addons, setAddons] = useState([]);
  const [draft, setDraft] = useState(EMPTY);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    const res = await apiFetch(`/admin/clubs/${clubId}/addons`, { headers: adminHeaders(false) });
    if (res.ok) setAddons(await res.json());
  }, [clubId, adminHeaders]);

  useEffect(() => {
    load();
  }, [load]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!draft.name.trim()) {
      onToast(t('addons.fillRequired'), 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch(`/admin/clubs/${clubId}/addons`, {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({
          name: draft.name.trim(),
          price: Number(draft.price) || 0,
        }),
      });
      if (res.ok) {
        onToast(t('addons.saved'), 'success');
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

  const handleDelete = async (addonId) => {
    const res = await apiFetch(`/admin/addons/${addonId}`, {
      method: 'DELETE',
      headers: adminHeaders(false),
    });
    if (res.ok) {
      onToast(t('addons.deleted'), 'success');
      await load();
    }
  };

  const active = addons.filter((a) => a.is_active !== false);

  return (
    <div className={`mt-3 pt-3 border-t border-dashed ${colors.divider} space-y-3`}>
      <p className={`text-xs font-bold ${colors.text}`}>{t('addons.manage')}</p>

      {active.map((addon) => (
        <div
          key={addon.id}
          className={`flex items-center justify-between gap-2 p-2 rounded-lg ${colors.cardBg} border ${colors.cardBorder}`}
        >
          <div>
            <p className={`text-xs font-semibold ${colors.text}`}>{addon.name}</p>
            <p className={`text-[10px] ${colors.textMuted}`}>
              {!addon.price ? t('addons.free') : `${addon.price} TJS`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleDelete(addon.id)}
            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ))}

      <Card className="p-3">
        <form onSubmit={handleAdd} className="space-y-2">
          <input
            type="text"
            placeholder={t('addons.namePlaceholder')}
            value={draft.name}
            onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
            className={`w-full rounded-xl py-2 px-3 text-sm ${colors.inputBg}`}
          />
          <input
            type="number"
            min="0"
            step="1"
            placeholder={t('addons.pricePlaceholder')}
            value={draft.price}
            onChange={(e) => setDraft((d) => ({ ...d, price: e.target.value }))}
            className={`w-full rounded-xl py-2 px-3 text-sm ${colors.inputBg}`}
          />
          <p className={`text-[10px] ${colors.textMuted}`}>{t('addons.freeHint')}</p>
          <GoldButton type="submit" disabled={loading} className="!py-2 !text-xs">
            <Plus className="w-4 h-4 inline mr-1" />
            {t('addons.add')}
          </GoldButton>
        </form>
      </Card>
    </div>
  );
}
