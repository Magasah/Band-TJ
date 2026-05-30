import React from 'react';
import { useTranslation } from 'react-i18next';
import { colors, Card, SectionLabel } from './ui';

export default function BookingExtras({
  clubCategory,
  addons,
  selectedAddonIds,
  onToggleAddon,
  isOpenMatch,
  onOpenMatchChange,
  missingPlayers,
  onMissingPlayersChange,
  pricePerPlayer,
  onPricePerPlayerChange,
  tariffTotal,
}) {
  const { t } = useTranslation();
  const isFootball = clubCategory === 'football';

  const addonsTotal = (addons || [])
    .filter((a) => selectedAddonIds.includes(a.id))
    .reduce((sum, a) => sum + (a.price || 0), 0);

  const grandTotal = (tariffTotal || 0) + addonsTotal;

  return (
    <div className="space-y-4">
      <SectionLabel>✨ {t('addons.title')}</SectionLabel>

      {addons?.length ? (
        <div className="space-y-2">
          {addons.map((addon) => {
            const checked = selectedAddonIds.includes(addon.id);
            const free = !addon.price;
            return (
              <label
                key={addon.id}
                className={`flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer transition ${
                  checked
                    ? 'border-[#D4AF37] bg-amber-50 dark:bg-amber-950/20'
                    : `${colors.cardBg} ${colors.cardBorder} hover:border-[#D4AF37]/50`
                }`}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleAddon(addon.id)}
                    className="rounded border-gray-300 dark:border-gray-600 text-[#D4AF37] focus:ring-[#D4AF37]"
                  />
                  <span className={`text-sm font-semibold ${colors.text}`}>{addon.name}</span>
                </div>
                <span className={`text-xs font-bold ${free ? 'text-emerald-600 dark:text-emerald-400' : 'text-[#D4AF37]'}`}>
                  {free ? t('addons.free') : `${addon.price} TJS`}
                </span>
              </label>
            );
          })}
        </div>
      ) : (
        <Card className="p-3">
          <p className={`text-xs ${colors.textMuted}`}>{t('addons.empty')}</p>
        </Card>
      )}

      {isFootball && (
        <Card className={`p-4 space-y-3 ${colors.cardBg} border ${colors.cardBorder}`}>
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <span className={`text-sm font-semibold ${colors.text}`}>{t('openMatch.needPlayers')}</span>
            <button
              type="button"
              role="switch"
              aria-checked={isOpenMatch}
              onClick={() => onOpenMatchChange(!isOpenMatch)}
              className={`relative w-11 h-6 rounded-full transition ${
                isOpenMatch ? 'bg-[#D4AF37]' : 'bg-gray-300 dark:bg-gray-600'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                  isOpenMatch ? 'translate-x-5' : ''
                }`}
              />
            </button>
          </label>

          {isOpenMatch && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <div>
                <label className={`text-[10px] font-bold uppercase ${colors.textMuted}`}>
                  {t('openMatch.howMany')}
                </label>
                <input
                  type="number"
                  min={1}
                  max={22}
                  value={missingPlayers}
                  onChange={(e) => onMissingPlayersChange(Number(e.target.value) || 1)}
                  className={`w-full mt-1 rounded-xl py-2.5 px-3 text-sm ${colors.inputBg}`}
                />
              </div>
              <div>
                <label className={`text-[10px] font-bold uppercase ${colors.textMuted}`}>
                  {t('openMatch.perPlayer')}
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={pricePerPlayer}
                  onChange={(e) => onPricePerPlayerChange(e.target.value)}
                  placeholder="0"
                  className={`w-full mt-1 rounded-xl py-2.5 px-3 text-sm ${colors.inputBg}`}
                />
              </div>
            </div>
          )}
        </Card>
      )}

      <div className={`flex justify-between items-center p-3 rounded-xl border ${colors.cardBorder} ${colors.cardBg}`}>
        <span className={`text-xs ${colors.textMuted}`}>{t('tariff.total')}</span>
        <span className="text-lg font-extrabold text-[#D4AF37]">{grandTotal} TJS</span>
      </div>
    </div>
  );
}
