import React from 'react';
import { useTranslation } from 'react-i18next';
import { Clock, Moon, Sun } from 'lucide-react';
import { colors, Card, OutlineButton } from './ui';

function tariffIcon(type, name) {
  if (type === 'fixed_pass') {
    const n = (name || '').toLowerCase();
    if (n.includes('ноч') || n.includes('шаб')) return <Moon className="w-5 h-5" />;
    if (n.includes('день') || n.includes('рӯз')) return <Sun className="w-5 h-5" />;
  }
  return <Clock className="w-5 h-5" />;
}

function formatPassWindow(tariff) {
  const s = tariff.pass_start_time?.substring(0, 5) || '—';
  const e = tariff.pass_end_time?.substring(0, 5) || '—';
  return tariff.ends_next_day ? `${s} → ${e} (+1)` : `${s} — ${e}`;
}

export default function TariffPicker({
  tariffs,
  selected,
  onSelect,
  hourlyUnits,
  onHourlyUnitsChange,
}) {
  const { t } = useTranslation();
  const list = (tariffs || []).filter((x) => x.is_active !== false);

  if (!list.length) {
    return (
      <Card className="p-4">
        <p className={`text-xs ${colors.textMuted}`}>{t('tariff.empty')}</p>
      </Card>
    );
  }

  const isHourly = selected?.tariff_type === 'hourly';
  const previewTotal = selected
    ? selected.tariff_type === 'hourly'
      ? selected.price * Math.max(1, hourlyUnits)
      : selected.price
    : 0;

  return (
    <div className="space-y-3">
      <span className={`text-[10px] uppercase font-bold tracking-widest ${colors.textMuted}`}>
        {t('tariff.title')}
      </span>
      <div className="space-y-2">
        {list.map((tariff) => {
          const active = selected?.id === tariff.id;
          return (
            <button
              key={tariff.id}
              type="button"
              onClick={() => onSelect(tariff)}
              className={`w-full text-left p-4 rounded-2xl border transition-all ${
                active
                  ? 'gradient-gold border-transparent text-[#0B0B0C] shadow-md'
                  : `${colors.cardBg} ${colors.cardBorder} ${colors.text} hover:border-[#D4AF37]`
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div
                    className={`p-2 rounded-xl ${
                      active ? 'bg-[#0B0B0C]/10' : 'bg-gray-100 dark:bg-[#0B0B0C]'
                    }`}
                  >
                    {tariffIcon(tariff.tariff_type, tariff.name)}
                  </div>
                  <div>
                    <p className="font-bold text-sm">{tariff.name}</p>
                    <p className={`text-[10px] mt-0.5 ${active ? 'text-[#0B0B0C]/70' : colors.textMuted}`}>
                      {tariff.tariff_type === 'hourly'
                        ? t('tariff.hourlyHint')
                        : formatPassWindow(tariff)}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="font-extrabold text-sm">{tariff.price} TJS</p>
                  {tariff.tariff_type === 'hourly' && (
                    <p className={`text-[9px] ${active ? 'text-[#0B0B0C]/60' : colors.textMuted}`}>
                      / {t('tariff.perHourShort')}
                    </p>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {isHourly && selected && (
        <Card className="p-4 space-y-3">
          <p className={`text-xs font-semibold ${colors.text}`}>{t('tariff.hoursCount')}</p>
          <div className="grid grid-cols-4 gap-2">
            {[1, 2, 3, 4].map((h) => (
              <OutlineButton
                key={h}
                active={hourlyUnits === h}
                onClick={() => onHourlyUnitsChange(h)}
              >
                {h} {t('tariff.hourShort')}
              </OutlineButton>
            ))}
          </div>
        </Card>
      )}

      {selected && (
        <div className={`flex justify-between items-center p-3 rounded-xl border ${colors.cardBorder} ${colors.cardBg}`}>
          <span className={`text-xs ${colors.textMuted}`}>{t('tariff.total')}</span>
          <span className="text-lg font-extrabold text-[#D4AF37]">{previewTotal} TJS</span>
        </div>
      )}
    </div>
  );
}
