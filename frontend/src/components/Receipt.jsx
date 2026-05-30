import React from 'react';
import { useTranslation } from 'react-i18next';
import { QRCodeSVG } from 'qrcode.react';
import { CheckCircle2, Calendar, Clock, CreditCard, Banknote, MapPin, Tag } from 'lucide-react';
import { colors, Card } from './ui';
import { brand } from '../config/brand';

export default function Receipt({ booking, room, club }) {
  const { t, i18n } = useTranslation();
  if (!booking) return null;

  const paymentIcon = booking.payment_method === 'card'
    ? <CreditCard className="w-4 h-4 text-sky-500" />
    : <Banknote className="w-4 h-4 text-emerald-500" />;
  const paymentLabel = booking.payment_method === 'card'
    ? t('booking.paymentCard')
    : t('booking.paymentCash');

  const startStr = booking.start_time?.substring(0, 5);
  const endStr = booking.end_time?.substring(0, 5);
  const total = booking.total_price ?? 0;
  const tariffName = booking.tariff?.name || '—';
  const addonItems = booking.addons || [];
  const guests = booking.guests_count || 1;

  const locale = i18n.language === 'tg' ? 'tg-TJ' : 'ru-RU';
  const dateStr = booking.date
    ? new Date(booking.date + 'T00:00:00').toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  const qrPayload = [
    `Чек: ${booking.receipt_id}`,
    `Заведение: ${club?.name || ''}`,
    `Адрес: ${club?.address || ''}`,
    `Гостей: ${guests}`,
    `Оплачено: ${total} TJS`,
  ].join(' | ');

  return (
    <div className="space-y-4">
      <div className="bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-700/30 rounded-2xl p-4 flex items-center gap-3">
        <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-900/50 rounded-full flex items-center justify-center shrink-0">
          <CheckCircle2 className="w-6 h-6 text-emerald-500" />
        </div>
        <div>
          <div className="font-bold text-emerald-700 dark:text-emerald-400 text-sm">{t('booking.confirmed')}</div>
          <div className={`text-xs mt-0.5 ${colors.textMuted}`}>{t('booking.receiptHint')}</div>
        </div>
      </div>

      <Card className="overflow-hidden">
        <div className="gradient-gold p-5 text-center">
          <div className="text-[#0B0B0C]/60 text-[10px] font-bold uppercase tracking-widest mb-1">{t('booking.receiptTitle')}</div>
          <div className="text-[#0B0B0C] text-5xl font-extrabold tracking-widest font-mono">
            {booking.receipt_id}
          </div>
          <div className="text-[#0B0B0C]/60 text-xs mt-2 font-medium">{brand.name}</div>
        </div>

        <div className="flex justify-center py-5 border-b border-dashed border-gray-200 dark:border-[#1F1F23]">
          <div className="flex flex-col items-center gap-2">
            <div className="p-3 bg-white dark:bg-gray-100 rounded-xl border border-gray-200 dark:border-gray-300 shadow-sm">
              <QRCodeSVG value={qrPayload} size={128} level="M" includeMargin={false} />
            </div>
            <span className={`text-[10px] ${colors.textMuted}`}>{t('booking.scanQr')}</span>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <div className={`flex items-center gap-2.5 pb-3 border-b ${colors.divider}`}>
            <MapPin className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <div>
              <div className={`text-[10px] ${colors.textMuted}`}>{club?.name}</div>
              <div className={`text-sm font-bold ${colors.text}`}>{room?.name}</div>
            </div>
          </div>

          <div className={`flex items-start gap-2 p-3 rounded-xl bg-gray-50 dark:bg-[#0B0B0C] border border-gray-100 dark:border-[#1F1F23]`}>
            <Tag className="w-4 h-4 text-[#D4AF37] mt-0.5 shrink-0" />
            <div>
              <div className={`text-[10px] ${colors.textMuted}`}>{t('tariff.label')}</div>
              <div className={`text-xs font-bold ${colors.text}`}>{tariffName}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className={`flex items-start gap-2 p-3 rounded-xl bg-gray-50 dark:bg-[#0B0B0C] border border-gray-100 dark:border-[#1F1F23]`}>
              <Calendar className="w-4 h-4 text-[#D4AF37] mt-0.5 shrink-0" />
              <div>
                <div className={`text-[10px] ${colors.textMuted}`}>{t('booking.date')}</div>
                <div className={`text-xs font-bold ${colors.text}`}>{dateStr}</div>
              </div>
            </div>
            <div className={`flex items-start gap-2 p-3 rounded-xl bg-gray-50 dark:bg-[#0B0B0C] border border-gray-100 dark:border-[#1F1F23]`}>
              <Clock className="w-4 h-4 text-[#D4AF37] mt-0.5 shrink-0" />
              <div>
                <div className={`text-[10px] ${colors.textMuted}`}>{t('booking.time')}</div>
                <div className={`text-xs font-bold ${colors.text}`}>{startStr} — {endStr}</div>
              </div>
            </div>
          </div>

          {addonItems.length > 0 && (
            <div className={`p-3 rounded-xl bg-gray-50 dark:bg-[#0B0B0C] border border-gray-100 dark:border-[#1F1F23] space-y-1.5`}>
              <div className={`text-[10px] font-bold uppercase ${colors.textMuted}`}>{t('addons.title')}</div>
              {addonItems.map((addon) => (
                <div key={addon.id} className="flex justify-between text-xs">
                  <span className={colors.text}>{addon.name}</span>
                  <span className="font-semibold text-[#D4AF37]">
                    {!addon.price ? t('addons.free') : `${addon.price} TJS`}
                  </span>
                </div>
              ))}
            </div>
          )}

          {booking.is_open_match && (
            <div className={`p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-xs ${colors.text}`}>
              {t('openMatch.title')} · {booking.missing_players} {t('openMatch.spots')}
              {booking.price_per_player != null && (
                <span className="ml-2 text-[#D4AF37] font-bold">
                  {booking.price_per_player} TJS / {t('openMatch.perPlayer')}
                </span>
              )}
            </div>
          )}

          <div className={`flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-[#0B0B0C] border border-gray-100 dark:border-[#1F1F23]`}>
            <div className="flex items-center gap-2">
              {paymentIcon}
              <span className={`text-xs ${colors.textMuted}`}>{paymentLabel}</span>
            </div>
            <div className="text-right">
              <div className={`text-[10px] ${colors.textMuted}`}>{t('tariff.total')}</div>
              <span className={`text-base font-extrabold text-[#D4AF37]`}>{total} TJS</span>
            </div>
          </div>
        </div>
      </Card>

      <p className={`text-center text-xs font-semibold px-4 ${colors.textMuted}`}>
        {t('booking.receiptHint')}
      </p>
    </div>
  );
}
