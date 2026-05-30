import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import { apiFetch } from '../../api';
import { colors, Card, SectionLabel } from '../ui';

function KpiCard({ label, value, suffix = '' }) {
  return (
    <Card className="p-3">
      <p className={`text-[10px] uppercase font-bold ${colors.textMuted}`}>{label}</p>
      <p className={`text-lg font-extrabold mt-1 text-[#D4AF37]`}>
        {value}
        {suffix}
      </p>
    </Card>
  );
}

export default function AdminAnalytics({ clubs, adminHeaders, lang }) {
  const { t } = useTranslation();
  const [clubId, setClubId] = useState(clubs[0]?.id || null);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (clubs.length && !clubId) setClubId(clubs[0].id);
  }, [clubs, clubId]);

  useEffect(() => {
    if (!clubId) return undefined;
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const res = await apiFetch(`/admin/stats/${clubId}`, { headers: adminHeaders(false) });
        if (!cancelled && res.ok) setData(await res.json());
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [clubId, adminHeaders]);

  if (!clubs.length) {
    return (
      <Card className="p-6 text-center">
        <p className={`text-sm ${colors.textMuted}`}>{t('admin.noClubs')}</p>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <SectionLabel>{t('analytics.venue')}</SectionLabel>
        <select
          value={clubId || ''}
          onChange={(e) => setClubId(Number(e.target.value))}
          className={`w-full mt-2 rounded-xl py-2.5 px-3 text-sm ${colors.inputBg}`}
        >
          {clubs.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </div>

      {loading || !data ? (
        <div className="grid grid-cols-2 gap-2 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-16 rounded-xl bg-gray-200 dark:bg-[#1A1A1E]" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <KpiCard label={t('analytics.revenueToday')} value={data.revenue_today} suffix=" сом." />
            <KpiCard label={t('analytics.revenueWeek')} value={data.revenue_week} suffix=" сом." />
            <KpiCard label={t('analytics.revenueMonth')} value={data.revenue_month} suffix=" сом." />
            <KpiCard label={t('analytics.noShowRate')} value={data.no_show_rate} suffix="%" />
            <KpiCard label={t('analytics.bookingsMonth')} value={data.bookings_month} />
            <KpiCard label={t('analytics.cancellations')} value={data.cancellations} />
          </div>

          <Card className="p-4">
            <SectionLabel>{t('analytics.revenueChart')}</SectionLabel>
            <div className="h-52 mt-3 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.daily_revenue}>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-20" />
                  <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke="currentColor" className="text-gray-500" />
                  <YAxis tick={{ fontSize: 10 }} stroke="currentColor" className="text-gray-500" />
                  <Tooltip
                    contentStyle={{
                      background: 'var(--tooltip-bg, #121214)',
                      border: '1px solid #D4AF37',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                    formatter={(v) => [`${v} сом.`, t('analytics.revenue')]}
                  />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    stroke="#D4AF37"
                    strokeWidth={2}
                    dot={{ fill: '#D4AF37', r: 3 }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
