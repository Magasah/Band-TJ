import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { apiFetch, authHeaders, parseApiError } from '../../api';
import { colors, Card } from '../ui';
import DeleteClubConfirmModal from './DeleteClubConfirmModal';

export default function ClubDangerZone({ club, lang, onToast, onDeleted }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleDelete = async () => {
    setLoading(true);
    try {
      const res = await apiFetch(`/superadmin/clubs/${club.id}`, {
        method: 'DELETE',
        headers: authHeaders(false),
      });
      if (res.status === 204 || res.ok) {
        onToast(t('dangerZone.deleted'), 'success');
        setOpen(false);
        onDeleted?.(club.id);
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

  return (
    <>
      <Card className="p-4 border-red-300 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/25">
        <p className="text-[10px] font-bold uppercase tracking-widest text-red-600 dark:text-red-400 mb-1">
          {t('dangerZone.title')}
        </p>
        <p className={`text-xs mb-4 leading-relaxed ${colors.textMuted}`}>
          {t('dangerZone.hint')}
        </p>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-600 text-white text-sm font-bold transition disabled:opacity-50"
        >
          <Trash2 className="w-4 h-4 shrink-0" />
          {t('dangerZone.deleteButton')}
        </button>
      </Card>

      <DeleteClubConfirmModal
        open={open}
        clubName={club.name}
        loading={loading}
        onConfirm={handleDelete}
        onCancel={() => !loading && setOpen(false)}
      />
    </>
  );
}
