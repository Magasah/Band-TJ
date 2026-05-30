import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2, XCircle, RefreshCw, Settings2, Inbox, Plus, BarChart3, Pencil, UserCheck, UserX,
} from 'lucide-react';
import { apiFetch, authHeaders, parseApiError } from '../api';
import { colors, Card, PageTitle, StatusBadge, GoldButton, SectionLabel } from './ui';
import SkeletonBookingRow from './skeleton/SkeletonBookingRow';
import ClubEditForm from './admin/ClubEditForm';
import AdminAnalytics from './admin/AdminAnalytics';
import RoomTariffManager from './admin/RoomTariffManager';
import ClubAddonManager from './admin/ClubAddonManager';
import MonthlyBookingButton from './admin/MonthlyBookingButton';
import ClubSubscriptionPanel from './admin/ClubSubscriptionPanel';
import ClubFormFields from './admin/ClubFormFields';
import RoomEditor from './admin/RoomEditor';
import SubscriptionStatusWidget from './admin/SubscriptionStatusWidget';
import SuperadminUsersPanel from './admin/SuperadminUsersPanel';
import ClubModerationPanel from './admin/ClubModerationPanel';
import ModerationPendingBanner from './admin/ModerationPendingBanner';
import AdminTabBar from './admin/AdminTabBar';
import ClubDangerZone from './admin/ClubDangerZone';

function bookingAmount(booking) {
  if (booking.total_price != null && booking.total_price > 0) {
    return booking.total_price;
  }
  const price = booking.room?.price_per_hour;
  if (!price) return null;
  const sh = parseInt(booking.start_time?.split(':')[0] || '0', 10);
  const eh = parseInt(booking.end_time?.split(':')[0] || '0', 10);
  return price * Math.max(0, eh - sh);
}

function fmtDate(str) {
  if (!str) return '';
  return new Date(str + 'T00:00:00').toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export default function AdminDashboard({ telegramId, userRole, onShowToast, onClubsUpdated, lang }) {
  const { t } = useTranslation();
  const isSuperadmin = userRole === 'superadmin';

  const [tab, setTab] = useState('pending');
  const [bookings, setBookings] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);
  const [editClubId, setEditClubId] = useState(null);
  const [showAddClub, setShowAddClub] = useState(false);
  const [createLoading, setCreateLoading] = useState(false);
  const [newClub, setNewClub] = useState({
    name: '',
    address: '',
    description: '',
    instagram_url: '',
    category: 'cyberclub',
    default_room_name: 'Зал 1',
    price_per_hour: 50,
    max_capacity: 4,
    room_amenities: [],
    open_time: '09:00',
    close_time: '22:00',
    photos: ['', '', '', ''],
    latitude: null,
    longitude: null,
  });

  const adminHeaders = useCallback((json = true) => authHeaders(json), []);

  const fetchStats = useCallback(async () => {
    try {
      const res = await apiFetch('/admin/stats', { headers: adminHeaders(false) });
      if (res.ok) setStats(await res.json());
    } catch {
      /* non-blocking */
    }
  }, [adminHeaders]);

  const fetchBookings = useCallback(async (mode) => {
    setLoading(true);
    try {
      const path = mode === 'pending' ? '/bookings/?status=pending' : '/bookings/';
      const res = await apiFetch(path, { headers: adminHeaders(false) });
      if (res.status === 403) {
        onShowToast(t('admin.accessDenied'), 'error');
        return;
      }
      if (res.ok) setBookings(await res.json());
    } catch {
      onShowToast(t('admin.loadBookingsError'), 'error');
    } finally {
      setLoading(false);
    }
  }, [adminHeaders, onShowToast, t]);

  const fetchClubs = useCallback(async () => {
    try {
      const res = await apiFetch('/admin/clubs/', { headers: adminHeaders(false) });
      if (res.ok) setClubs(await res.json());
    } catch {
      onShowToast(t('admin.loadClubsError'), 'error');
    }
  }, [adminHeaders, onShowToast, t]);

  useEffect(() => {
    fetchStats();
    fetchClubs();
  }, [fetchStats, fetchClubs]);

  useEffect(() => {
    if (tab === 'pending' || tab === 'all') fetchBookings(tab);
    if (tab === 'settings' || tab === 'analytics') fetchClubs();
  }, [tab, fetchBookings, fetchClubs]);

  useEffect(() => {
    if (tab !== 'pending') return undefined;
    const id = setInterval(() => fetchBookings('pending'), 30000);
    return () => clearInterval(id);
  }, [tab, fetchBookings]);

  const pendingCount = useMemo(
    () => (tab === 'pending' ? bookings.length : null),
    [tab, bookings.length],
  );

  const handleAttendance = async (bookingId, attendanceStatus) => {
    setActionLoading(bookingId);
    try {
      const res = await apiFetch(`/bookings/${bookingId}/attendance`, {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify({ attendance_status: attendanceStatus }),
      });
      if (res.ok) {
        onShowToast(
          attendanceStatus === 'attended' ? t('admin.attended') : t('admin.noShow'),
          attendanceStatus === 'attended' ? 'success' : 'error',
        );
        fetchBookings(tab);
        fetchStats();
      } else {
        const err = await res.json().catch(() => ({}));
        onShowToast(parseApiError(err.detail, lang), 'error');
      }
    } catch {
      onShowToast(t('common.offline'), 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleStatus = async (bookingId, status) => {
    setActionLoading(bookingId);
    try {
      const res = await apiFetch(`/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: adminHeaders(),
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        const msg =
          status === 'confirmed'
            ? t('admin.bookingConfirmed')
            : status === 'completed'
            ? t('admin.bookingCompleted')
            : t('admin.bookingRejected');
        onShowToast(msg, status === 'cancelled' ? 'error' : 'success');
        fetchBookings(tab);
        fetchStats();
      } else {
        const err = await res.json().catch(() => ({}));
        onShowToast(parseApiError(err.detail, lang), 'error');
      }
    } catch {
      onShowToast(t('common.offline', 'Нет связи'), 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCreateClub = async (e) => {
    e.preventDefault();
    if (!newClub.name.trim() || !newClub.address.trim()) {
      onShowToast(t('admin.clubRequired'), 'error');
      return;
    }
    if (newClub.open_time >= newClub.close_time) {
      onShowToast(t('admin.hoursInvalid'), 'error');
      return;
    }

    setCreateLoading(true);
    try {
      const photos = newClub.photos.map((p) => p.trim()).filter(Boolean).slice(0, 4);
      const res = await apiFetch('/admin/clubs/', {
        method: 'POST',
        headers: adminHeaders(),
        body: JSON.stringify({
          name: newClub.name.trim(),
          address: newClub.address.trim(),
          description: newClub.description.trim() || null,
          instagram_url: newClub.instagram_url.trim() || null,
          category: newClub.category,
          photos,
          latitude: newClub.latitude,
          longitude: newClub.longitude,
          default_room_name: newClub.default_room_name.trim() || 'Зал 1',
          price_per_hour: Number(newClub.price_per_hour) || 50,
          max_capacity: Number(newClub.max_capacity) || 4,
          room_amenities: newClub.room_amenities || [],
          open_time: `${newClub.open_time}:00`,
          close_time: `${newClub.close_time}:00`,
        }),
      });
      if (res.ok) {
        onShowToast(
          isSuperadmin ? t('admin.clubCreated') : t('moderation.submitted'),
          'success',
        );
        setShowAddClub(false);
        setNewClub({
          name: '',
          address: '',
          description: '',
          instagram_url: '',
          category: 'cyberclub',
          default_room_name: 'Зал 1',
          price_per_hour: 50,
          max_capacity: 4,
          room_amenities: [],
          open_time: '09:00',
          close_time: '22:00',
          photos: ['', '', '', ''],
          latitude: null,
          longitude: null,
        });
        await fetchClubs();
        fetchStats();
        onClubsUpdated?.();
      } else {
        const err = await res.json().catch(() => ({}));
        onShowToast(parseApiError(err.detail, lang), 'error');
      }
    } catch {
      onShowToast(t('common.offline'), 'error');
    } finally {
      setCreateLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <PageTitle subtitle={isSuperadmin ? t('admin.subtitleSuper') : t('admin.subtitleClub')}>
          {t('admin.title')}
        </PageTitle>
        <button
          type="button"
          onClick={() => {
            fetchStats();
            tab === 'settings' ? fetchClubs() : fetchBookings(tab);
          }}
          className={`p-2 rounded-lg ${colors.cardBg} border ${colors.cardBorder} ${colors.textMuted} hover:text-[#D4AF37] transition`}
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {!isSuperadmin && clubs.length > 0 && (
        <>
          <ModerationPendingBanner clubs={clubs} />
          <SubscriptionStatusWidget clubs={clubs} lang={lang} />
        </>
      )}

      {stats && (
        <div className="grid grid-cols-2 gap-2">
          {[
            { label: t('admin.statClubs'), value: stats.clubs_count, icon: BarChart3 },
            { label: t('admin.statPending'), value: stats.pending_bookings, icon: Inbox },
            { label: t('admin.statCompleted'), value: stats.completed_bookings, icon: CheckCircle2 },
            { label: t('admin.statReviews'), value: stats.total_reviews, icon: Settings2 },
          ].map(({ label, value, icon: Icon }) => (
            <Card key={label} className="p-3">
              <div className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-[#D4AF37]" />
                <span className={`text-[10px] uppercase font-bold ${colors.textMuted}`}>{label}</span>
              </div>
              <p className={`text-xl font-extrabold mt-1 ${colors.text}`}>{value}</p>
            </Card>
          ))}
        </div>
      )}

      <AdminTabBar
        tab={tab}
        onChange={setTab}
        isSuperadmin={isSuperadmin}
        pendingCount={tab === 'pending' ? pendingCount : 0}
      />

      {(tab === 'pending' || tab === 'all') && (
        loading ? (
          <div className="space-y-3">
            <SkeletonBookingRow />
            <SkeletonBookingRow />
            <SkeletonBookingRow />
          </div>
        ) : bookings.length === 0 ? (
          <Card className="p-8 text-center">
            <Inbox className="w-10 h-10 mx-auto text-[#D4AF37]/30 mb-2" />
            <p className={`text-sm font-semibold ${colors.text}`}>
              {tab === 'pending' ? t('admin.noPending') : t('admin.noBookings')}
            </p>
          </Card>
        ) : (
          <div className="space-y-3">
            {bookings.map((b) => {
              const start = b.start_time?.substring(0, 5);
              const end = b.end_time?.substring(0, 5);
              const amount = bookingAmount(b);
              const busy = actionLoading === b.id;

              return (
                <Card key={b.id} className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <span className="text-[#D4AF37] font-extrabold font-mono text-sm">{b.receipt_id}</span>
                      <p className={`text-sm font-bold mt-0.5 ${colors.text}`}>{b.room?.name}</p>
                      <p className={`text-[10px] ${colors.textMuted}`}>{b.room?.club?.name}</p>
                    </div>
                    <StatusBadge status={b.status} />
                  </div>

                  <div className={`grid grid-cols-2 gap-2 text-xs pb-3 mb-3 border-b ${colors.divider}`}>
                    <div>
                      <span className={colors.textMuted}>{t('admin.client')}</span>
                      <p className={`font-semibold ${colors.text}`}>{b.user?.name || '—'}</p>
                      <p className={colors.textMuted}>{b.user?.phone || '—'}</p>
                    </div>
                    <div className="text-right">
                      <span className={colors.textMuted}>{t('admin.session')}</span>
                      <p className={`font-semibold ${colors.text}`}>{fmtDate(b.date)}</p>
                      <p className={colors.textMuted}>{start} — {end}</p>
                      {b.tariff?.name && (
                        <p className={`text-[10px] mt-0.5 ${colors.text}`}>{t('tariff.label')}: {b.tariff.name}</p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    {amount != null && (
                      <span className="text-xs font-bold text-[#D4AF37]">{amount} TJS</span>
                    )}
                    <div className="flex gap-2 flex-wrap ml-auto">
                      {b.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleStatus(b.id, 'cancelled')}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-red-300 dark:border-red-800/40 text-red-600 dark:text-red-400 disabled:opacity-50"
                          >
                            <XCircle className="w-3 h-3 inline mr-1" />
                            {t('admin.reject')}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleStatus(b.id, 'confirmed')}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-emerald-300 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-400 disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3 h-3 inline mr-1" />
                            {t('admin.approve')}
                          </button>
                        </>
                      )}
                      {(b.status === 'confirmed' || b.status === 'completed') && b.attendance_status === 'pending' && (
                        <>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleAttendance(b.id, 'attended')}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-emerald-300 dark:border-emerald-800/40 text-emerald-700 dark:text-emerald-400 disabled:opacity-50"
                          >
                            <UserCheck className="w-3 h-3 inline mr-1" />
                            {t('admin.attended')}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleAttendance(b.id, 'no_show')}
                            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-red-300 dark:border-red-800/40 text-red-600 dark:text-red-400 disabled:opacity-50"
                          >
                            <UserX className="w-3 h-3 inline mr-1" />
                            {t('admin.noShow')}
                          </button>
                        </>
                      )}
                      {b.status === 'confirmed' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleStatus(b.id, 'completed')}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-[#D4AF37]/40 text-[#D4AF37] disabled:opacity-50"
                        >
                          {t('admin.markCompleted')}
                        </button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )
      )}

      {tab === 'analytics' && (
        <AdminAnalytics clubs={clubs} adminHeaders={adminHeaders} lang={lang} />
      )}

      {tab === 'moderation' && isSuperadmin && (
        <ClubModerationPanel lang={lang} onToast={onShowToast} onModerated={fetchClubs} />
      )}

      {tab === 'users' && isSuperadmin && (
        <SuperadminUsersPanel lang={lang} onToast={onShowToast} />
      )}

      {tab === 'settings' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <SectionLabel>{t('admin.venues')}</SectionLabel>
            <button
              type="button"
              onClick={() => setShowAddClub((v) => !v)}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D4AF37]/50 text-[#D4AF37] text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" />
              {showAddClub ? t('admin.hide') : t('admin.add')}
            </button>
          </div>

          {showAddClub && (
            <Card className="p-4">
              <form onSubmit={handleCreateClub} className="space-y-3">
                <p className={`text-xs font-semibold ${colors.text}`}>{t('admin.newVenue')}</p>
                <ClubFormFields
                  form={newClub}
                  setForm={setNewClub}
                  adminHeaders={adminHeaders}
                  onToast={onShowToast}
                  lang={lang}
                  showRoomFields
                />
                <GoldButton type="submit" disabled={createLoading}>
                  {createLoading ? t('common.loading') : t('admin.createVenue')}
                </GoldButton>
              </form>
            </Card>
          )}

          {clubs.length === 0 ? (
            <Card className="p-6 text-center">
              <p className={`text-sm ${colors.textMuted}`}>{t('admin.noClubs')}</p>
            </Card>
          ) : (
            clubs.map((club) => {
              const editing = editClubId === club.id;
              return (
                <Card key={club.id} className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className={`font-bold text-sm ${colors.text}`}>{club.name}</p>
                      <p className={`text-xs ${colors.textMuted}`}>
                        ★ {club.avg_rating?.toFixed(1) || '0.0'} · {club.review_count || 0} {t('reviews.countShort')}
                      </p>
                      {club.moderation_status && club.moderation_status !== 'approved' && (
                        <p className={`text-[10px] mt-1 font-bold ${
                          club.moderation_status === 'pending'
                            ? 'text-amber-600 dark:text-amber-400'
                            : 'text-red-500'
                        }`}>
                          {club.moderation_status === 'pending'
                            ? t('moderation.statusPending')
                            : t('moderation.statusRejected')}
                        </p>
                      )}
                      {isSuperadmin && (
                        <p className={`text-[10px] mt-1 font-semibold ${
                          club.is_active && club.subscription_ends_at
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-red-500'
                        }`}>
                          {club.is_active && club.subscription_ends_at
                            ? `${t('subscription.activeUntil')} ${new Date(club.subscription_ends_at).toLocaleDateString(lang === 'tg' ? 'tg-TJ' : 'ru-RU')}`
                            : t('subscription.disabled')}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setEditClubId(editing ? null : club.id)}
                      className={`p-2 rounded-lg border ${colors.cardBorder} text-[#D4AF37]`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                  {editing && (
                    <>
                      <ClubEditForm
                        club={club}
                        adminHeaders={adminHeaders}
                        lang={lang}
                        onToast={onShowToast}
                        onCancel={() => setEditClubId(null)}
                        onSaved={() => {
                          setEditClubId(null);
                          fetchClubs();
                          onClubsUpdated?.();
                        }}
                      />
                      {isSuperadmin && (
                        <ClubSubscriptionPanel
                          club={club}
                          lang={lang}
                          onToast={onShowToast}
                          onUpdated={(updated) => {
                            setClubs((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
                          }}
                        />
                      )}
                      <ClubAddonManager
                        clubId={club.id}
                        adminHeaders={adminHeaders}
                        onToast={onShowToast}
                        lang={lang}
                      />
                      {club.rooms?.map((room) => (
                        <div key={room.id}>
                          <RoomEditor
                            room={room}
                            clubCategory={club.category}
                            adminHeaders={adminHeaders}
                            onToast={onShowToast}
                            lang={lang}
                            onSaved={() => fetchClubs()}
                          />
                          <RoomTariffManager
                            room={room}
                            adminHeaders={adminHeaders}
                            onToast={onShowToast}
                            lang={lang}
                          />
                          <MonthlyBookingButton
                            room={room}
                            club={club}
                            adminHeaders={adminHeaders}
                            telegramId={telegramId}
                            profileName="Admin"
                            profilePhone=""
                            onToast={onShowToast}
                            lang={lang}
                          />
                        </div>
                      ))}
                      {isSuperadmin && (
                        <ClubDangerZone
                          club={club}
                          lang={lang}
                          onToast={onShowToast}
                          onDeleted={(clubId) => {
                            setEditClubId(null);
                            setClubs((prev) => prev.filter((c) => c.id !== clubId));
                            fetchStats();
                            onClubsUpdated?.();
                          }}
                        />
                      )}
                    </>
                  )}
                </Card>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
