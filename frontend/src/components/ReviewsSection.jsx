import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Star } from 'lucide-react';
import { apiFetch, parseApiError } from '../api';
import { colors, Card, GoldButton, SectionLabel } from './ui';

function Stars({ value, size = 'sm' }) {
  const cls = size === 'lg' ? 'w-5 h-5' : 'w-3.5 h-3.5';
  return (
    <span className="inline-flex gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${cls} ${n <= value ? 'text-[#D4AF37] fill-[#D4AF37]' : 'text-gray-300 dark:text-gray-600'}`}
        />
      ))}
    </span>
  );
}

export default function ReviewsSection({ clubId, telegramId, lang, onToast }) {
  const { t } = useTranslation();
  const [reviews, setReviews] = useState([]);
  const [eligibility, setEligibility] = useState({ can_review: false });
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [revRes, eligRes] = await Promise.all([
        apiFetch(`/clubs/${clubId}/reviews`),
        apiFetch(`/clubs/${clubId}/reviews/eligibility`),
      ]);
      if (revRes.ok) setReviews(await revRes.json());
      if (eligRes.ok) setEligibility(await eligRes.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (clubId && telegramId) load();
  }, [clubId, telegramId]);

  const submitReview = async (e) => {
    e.preventDefault();
    if (!eligibility.can_review || !eligibility.booking_id) return;
    setSubmitting(true);
    try {
      const res = await apiFetch('/reviews/', {
        method: 'POST',
        body: JSON.stringify({
          telegram_id: telegramId,
          club_id: clubId,
          booking_id: eligibility.booking_id,
          rating,
          comment: comment.trim() || null,
        }),
      });
      if (res.ok) {
        onToast?.(t('reviews.submitted'), 'success');
        setComment('');
        await load();
      } else {
        const err = await res.json().catch(() => ({}));
        onToast?.(parseApiError(err.detail, lang), 'error');
      }
    } catch {
      onToast?.(t('common.offline', 'Нет связи с сервером'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-3">
      <SectionLabel>{t('reviews.title')}</SectionLabel>

      {loading ? (
        <div className="space-y-2 animate-pulse">
          <div className="h-16 rounded-xl bg-gray-200 dark:bg-[#1A1A1E]" />
          <div className="h-16 rounded-xl bg-gray-200 dark:bg-[#1A1A1E]" />
        </div>
      ) : (
        <>
          {reviews.length === 0 ? (
            <p className={`text-xs ${colors.textMuted}`}>{t('reviews.empty')}</p>
          ) : (
            <div className="space-y-2">
              {reviews.map((r) => (
                <Card key={r.id} className="p-3">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className={`text-xs font-bold ${colors.text}`}>{r.user?.name || '—'}</span>
                    <Stars value={r.rating} />
                  </div>
                  {r.comment && (
                    <p className={`text-xs leading-relaxed ${colors.textMuted}`}>{r.comment}</p>
                  )}
                </Card>
              ))}
            </div>
          )}

          {eligibility.can_review ? (
            <Card className="p-4">
              <form onSubmit={submitReview} className="space-y-3">
                <p className={`text-xs font-semibold ${colors.text}`}>{t('reviews.formTitle')}</p>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="p-1"
                    >
                      <Star className={`w-6 h-6 ${n <= rating ? 'text-[#D4AF37] fill-[#D4AF37]' : 'text-gray-300 dark:text-gray-600'}`} />
                    </button>
                  ))}
                </div>
                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder={t('reviews.commentPlaceholder')}
                  rows={3}
                  className={`w-full rounded-xl py-2.5 px-3 text-sm ${colors.inputBg}`}
                />
                <GoldButton type="submit" disabled={submitting}>
                  {submitting ? t('common.loading') : t('reviews.submit')}
                </GoldButton>
              </form>
            </Card>
          ) : (
            <p className={`text-[10px] ${colors.textMuted}`}>{t('reviews.locked')}</p>
          )}
        </>
      )}
    </div>
  );
}
