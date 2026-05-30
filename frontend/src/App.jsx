import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Home, CalendarRange, Settings as SettingsIcon,
  MapPin, ChevronLeft, Star, Heart,
  Sun, Moon, Shield, CreditCard, Banknote,
  Gamepad2, Trophy, Users, User as UserIcon, LifeBuoy, FileText, ShieldCheck,
} from 'lucide-react';
import { initTelegram, getTelegramUser, openSupportChat, applyTelegramTheme } from './telegram';
import { apiFetch, parseApiError } from './api';
import { useTelegramAuth } from './hooks/useTelegramAuth';
import ProfilePage from './components/ProfilePage';
import TermsAcceptGate, { termsAccepted } from './components/TermsAcceptGate';
import LegalModal from './components/LegalModal';
import { colors, Card, GoldButton, OutlineButton, PageTitle, StatusBadge, SectionLabel, Toast } from './components/ui';
import Receipt from './components/Receipt';
import AdminDashboard from './components/AdminDashboard';
import ProtectedRoute from './components/ProtectedRoute';
import CategoryFilters from './components/CategoryFilters';
import ConfirmModal from './components/ConfirmModal';
import ClubGallery from './components/ClubGallery';
import ReviewsSection from './components/ReviewsSection';
import SkeletonCard from './components/skeleton/SkeletonCard';
import SkeletonSlotGrid from './components/skeleton/SkeletonSlotGrid';
import SkeletonBookingRow from './components/skeleton/SkeletonBookingRow';
import { clubCover } from './utils/clubMedia';
import GuestCounter from './components/GuestCounter';
import FavoriteButton from './components/FavoriteButton';
import TariffPicker from './components/TariffPicker';
import InstagramLink from './components/InstagramLink';
import BookingExtras from './components/BookingExtras';
import OpenMatchesView from './components/OpenMatchesView';
import ClubMapModal from './components/ClubMapModal';
import HomeModeToggle from './components/HomeModeToggle';
import BrandWelcome from './components/BrandWelcome';
import { BrandLogo } from './components/BrandLogo';
import { brand } from './config/brand';

export default function App() {
  const { t, i18n } = useTranslation();

  // ── Navigation ──────────────────────────────
  const [currentTab, setCurrentTab] = useState('home'); // home | bookings | settings | admin
  const [activeClub, setActiveClub] = useState(null);
  const [activeRoom, setActiveRoom] = useState(null);
  const [receiptBooking, setReceiptBooking] = useState(null); // show receipt for this booking

  // ── Theme / Lang ────────────────────────────
  const [theme, setTheme] = useState(() => localStorage.getItem('booking_theme') || 'dark');
  const [lang, setLang] = useState(() => localStorage.getItem('booking_lang') || 'ru');

  // ── Data ────────────────────────────────────
  const [clubs, setClubs] = useState([]);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [loadingClubs, setLoadingClubs] = useState(false);
  const [confirmBookingOpen, setConfirmBookingOpen] = useState(false);
  const [submittingBooking, setSubmittingBooking] = useState(false);
  const [userBookings, setUserBookings] = useState([]);
  const [loadingBookings, setLoadingBookings] = useState(false);
  const [existingBookings, setExistingBookings] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);

  // ── User / Profile ───────────────────────────
  const [tgUser, setTgUser] = useState({ telegram_id: 0, name: '', phone: '', role: 'client', avatar_url: null });
  const [apiUser, setApiUser] = useState(null);
  const [termsOk, setTermsOk] = useState(() => termsAccepted());
  const [legalModal, setLegalModal] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [clubsError, setClubsError] = useState(null);
  const [profileName, setProfileName] = useState('');
  const [profilePhone, setProfilePhone] = useState('');

  // ── Booking Form ─────────────────────────────
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [selectedTime, setSelectedTime] = useState('');
  const [selectedTariff, setSelectedTariff] = useState(null);
  const [roomTariffs, setRoomTariffs] = useState([]);
  const [hourlyUnits, setHourlyUnits] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [guestsCount, setGuestsCount] = useState(1);
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [favoriteClubs, setFavoriteClubs] = useState([]);
  const [homeMode, setHomeMode] = useState('all');
  const [loadingFavorites, setLoadingFavorites] = useState(false);
  const [bookingsTab, setBookingsTab] = useState('active');
  const [clubAddons, setClubAddons] = useState([]);
  const [selectedAddonIds, setSelectedAddonIds] = useState([]);
  const [isOpenMatch, setIsOpenMatch] = useState(false);
  const [missingPlayers, setMissingPlayers] = useState(2);
  const [pricePerPlayer, setPricePerPlayer] = useState('');
  const [mapModalClub, setMapModalClub] = useState(null);

  // ── Club working hours ─────────────────────
  const [clubOpen, setClubOpen] = useState(9);
  const [clubClose, setClubClose] = useState(22);

  // ── Toast ─────────────────────────────────
  const [toast, setToast] = useState(null);
  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
  };

  // ── Init ────────────────────────────────────
  useEffect(() => {
    initTelegram();
    const u = getTelegramUser();
    const tgLang = u?.language_code === 'tg' ? 'tg' : 'ru';
    const saved = localStorage.getItem('booking_lang');
    const initialLang = saved || tgLang;
    setLang(initialLang);
    i18n.changeLanguage(initialLang);
  }, []);

  useEffect(() => {
    applyTelegramTheme(theme);
  }, [theme]);

  useEffect(() => {
    if (theme === 'dark') document.documentElement.classList.add('dark');
    else document.documentElement.classList.remove('dark');
    localStorage.setItem('booking_theme', theme);
  }, [theme]);

  const changeLang = (l) => {
    setLang(l);
    i18n.changeLanguage(l);
    localStorage.setItem('booking_lang', l);
  };

  // ── API helpers ──────────────────────────────
  const applyUser = (data, tg) => {
    const merged = {
      telegram_id: data.telegram_id ?? tg?.telegram_id,
      name: data.name ?? tg?.name,
      username: data.username ?? tg?.username,
      phone: data.phone || '',
      role: data.role || 'client',
      avatar_url: data.avatar_url ?? tg?.photo_url ?? null,
      cash_allowed: data.cash_allowed !== false,
    };
    setApiUser(data);
    setTgUser(merged);
    setProfileName(merged.name);
    setProfilePhone(merged.phone || '');
    if (merged.cash_allowed === false && paymentMethod === 'cash') {
      setPaymentMethod('card');
    }
  };

  const loadFavoriteIds = async (telegramId) => {
    try {
      const res = await apiFetch(`/users/${telegramId}/favorite-ids`);
      if (res.ok) setFavoriteIds(await res.json());
    } catch {
      setFavoriteIds([]);
    }
  };

  const loadFavoriteClubs = async (telegramId) => {
    if (!telegramId) return;
    setLoadingFavorites(true);
    try {
      const res = await apiFetch(`/users/${telegramId}/favorites`);
      if (res.ok) setFavoriteClubs(await res.json());
      else setFavoriteClubs([]);
    } catch {
      setFavoriteClubs([]);
    } finally {
      setLoadingFavorites(false);
    }
  };

  const { ready: userReady, error: authError, retry: retryAuth } = useTelegramAuth({
    lang,
    onUser: (user, tg) => {
      if (user) {
        applyUser(user, tg);
        if (user.telegram_id) loadFavoriteIds(user.telegram_id);
      }
    },
  });

  useEffect(() => {
    if (!userReady) return;
    const params = new URLSearchParams(window.location.search);
    const wantsAdmin = params.get('tab') === 'admin';
    const isStaff = ['admin', 'superadmin'].includes(tgUser.role);
    if (wantsAdmin) {
      if (isStaff) {
        setCurrentTab('admin');
      } else {
        setCurrentTab('home');
        params.delete('tab');
        const qs = params.toString();
        window.history.replaceState({}, '', qs ? `?${qs}` : window.location.pathname);
        showToast(
          lang === 'tg'
            ? 'Панели идора дастрас нест. ID-и Telegram-ро ба ADMIN_IDS илова кунед.'
            : 'Нет доступа к панели. Добавьте ваш Telegram ID в ADMIN_IDS или откройте демо в браузере.',
          'error',
        );
      }
    } else if (currentTab === 'admin' && !isStaff) {
      setCurrentTab('home');
    }
  }, [userReady, tgUser.role, currentTab, lang]);

  const toggleFavorite = async (clubId) => {
    try {
      const res = await apiFetch('/favorites/toggle', {
        method: 'POST',
        body: JSON.stringify({ telegram_id: tgUser.telegram_id, club_id: clubId }),
      });
      if (res.ok) {
        const { favorited } = await res.json();
        setFavoriteIds((prev) =>
          favorited ? [...new Set([...prev, clubId])] : prev.filter((id) => id !== clubId),
        );
        showToast(favorited ? t('favorites.added') : t('favorites.removed'));
        if (tgUser.telegram_id) loadFavoriteClubs(tgUser.telegram_id);
      }
    } catch {
      showToast(t('common.offline'), 'error');
    }
  };

  useEffect(() => {
    if (tgUser.telegram_id) loadFavoriteIds(tgUser.telegram_id);
  }, [tgUser.telegram_id]);

  const loadClubs = async () => {
    setLoadingClubs(true);
    setClubsError(null);
    try {
      const url = categoryFilter === 'all' ? '/clubs/' : `/clubs/?category=${categoryFilter}`;
      const res = await apiFetch(url);
      if (res.ok) {
        const data = await res.json();
        setClubs(data);
        setActiveClub((prev) => {
          if (!prev) return prev;
          const fresh = data.find((c) => c.id === prev.id);
          if (!fresh) return prev;
          const oh = parseInt(fresh.open_time?.substring(0, 2) || '9', 10);
          const ch = parseInt(fresh.close_time?.substring(0, 2) || '22', 10);
          setClubOpen(oh);
          setClubClose(ch);
          return fresh;
        });
      } else {
        setClubsError('Не удалось загрузить клубы');
      }
    } catch {
      setClubsError('Нет связи с сервером');
    } finally {
      setLoadingClubs(false);
    }
  };

  useEffect(() => {
    loadClubs();
  }, [categoryFilter]);

  useEffect(() => {
    if (currentTab === 'home') loadClubs();
  }, [currentTab]);

  useEffect(() => {
    if (currentTab === 'home' && homeMode === 'favorites' && tgUser.telegram_id) {
      loadFavoriteClubs(tgUser.telegram_id);
    }
  }, [currentTab, homeMode, tgUser.telegram_id]);

  useEffect(() => {
    if (currentTab === 'bookings' && tgUser.telegram_id) fetchUserBookings();
  }, [currentTab, tgUser.telegram_id]);

  const fetchUserBookings = async () => {
    setLoadingBookings(true);
    try {
      const res = await apiFetch(`/users/${tgUser.telegram_id}/bookings`);
      if (res.ok) setUserBookings(await res.json());
    } finally {
      setLoadingBookings(false);
    }
  };

  useEffect(() => {
    if (!activeClub?.id) {
      setClubAddons([]);
      setSelectedAddonIds([]);
      return;
    }
    (async () => {
      const res = await apiFetch(`/clubs/${activeClub.id}/addons`);
      if (res.ok) setClubAddons(await res.json());
    })();
  }, [activeClub?.id]);

  useEffect(() => {
    if (!activeRoom) {
      setRoomTariffs([]);
      setSelectedTariff(null);
      setSelectedAddonIds([]);
      setIsOpenMatch(false);
      return;
    }
    (async () => {
      const res = await apiFetch(`/rooms/${activeRoom.id}/tariffs`);
      if (res.ok) {
        const list = await res.json();
        setRoomTariffs(list);
        setSelectedTariff(list[0] || null);
        setHourlyUnits(1);
        setSelectedTime('');
      }
    })();
  }, [activeRoom]);

  useEffect(() => {
    if (!activeRoom?.max_capacity) return;
    setGuestsCount((c) => Math.min(Math.max(1, c), activeRoom.max_capacity));
  }, [activeRoom?.id, activeRoom?.max_capacity]);

  useEffect(() => {
    if (!activeRoom || !selectedDate || selectedTariff?.tariff_type !== 'hourly') return;
    const fetchSlots = async () => {
      setLoadingSlots(true);
      try {
        const res = await apiFetch(`/rooms/${activeRoom.id}/bookings?date_str=${selectedDate}`);
        if (res.ok) setExistingBookings(await res.json());
      } finally {
        setLoadingSlots(false);
      }
    };
    fetchSlots();
  }, [activeRoom, selectedDate, selectedTariff]);

  // When opening club, extract its hours
  const openClub = (club) => {
    setActiveClub(club);
    const oh = parseInt(club.open_time?.substring(0, 2) || '9', 10);
    const ch = parseInt(club.close_time?.substring(0, 2) || '22', 10);
    setClubOpen(oh);
    setClubClose(ch);
  };

  // ── Time slot helpers ────────────────────────
  const timeSlots = Array.from({ length: clubClose - clubOpen }, (_, i) => {
    const h = clubOpen + i;
    return `${String(h).padStart(2, '0')}:00`;
  });

  const parseH = (str) => parseInt(str?.split(':')[0] || '0', 10) + parseInt(str?.split(':')[1] || '0', 10) / 60;

  const isSlotBooked = (slot) => {
    const h = parseH(slot);
    return existingBookings.some(b => h >= parseH(b.start_time) && h < parseH(b.end_time));
  };

  const isRangeAvailable = (slot) => {
    const sh = parseInt(slot.split(':')[0], 10);
    const eh = sh + hourlyUnits;
    if (eh > clubClose) return false;
    for (let i = sh; i < eh; i++) {
      if (isSlotBooked(`${String(i).padStart(2, '0')}:00`)) return false;
    }
    return true;
  };

  const guestMultiplier = Math.max(1, guestsCount || 1);

  const tariffSubtotal = selectedTariff
    ? (selectedTariff.tariff_type === 'hourly'
        ? selectedTariff.price * hourlyUnits
        : selectedTariff.price) * guestMultiplier
    : 0;

  const addonsSubtotal = clubAddons
    .filter((a) => selectedAddonIds.includes(a.id))
    .reduce((sum, a) => sum + (a.price || 0), 0);

  const previewTotal = tariffSubtotal + addonsSubtotal;

  const priceBreakdown = selectedTariff
    ? selectedTariff.tariff_type === 'hourly'
      ? t('booking.priceBreakdown', {
          hours: hourlyUnits,
          price: selectedTariff.price,
          guests: guestMultiplier,
          subtotal: tariffSubtotal,
        })
      : t('booking.priceBreakdownFixed', {
          price: selectedTariff.price,
          guests: guestMultiplier,
          subtotal: tariffSubtotal,
        })
    : null;

  const toggleAddon = (addonId) => {
    setSelectedAddonIds((prev) =>
      prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId],
    );
  };

  const sessionTimeLabel = () => {
    if (!selectedTariff) return '—';
    if (selectedTariff.tariff_type === 'fixed_pass') {
      const s = selectedTariff.pass_start_time?.substring(0, 5);
      const e = selectedTariff.pass_end_time?.substring(0, 5);
      return selectedTariff.ends_next_day ? `${s} → ${e}` : `${s} — ${e}`;
    }
    if (!selectedTime) return '—';
    const sh = parseInt(selectedTime.split(':')[0], 10);
    return `${selectedTime} — ${String(sh + hourlyUnits).padStart(2, '0')}:00`;
  };

  // ── Booking Submit ───────────────────────────
  const openBookingConfirm = () => {
    if (submittingBooking || confirmBookingOpen) return;
    if (!selectedTariff) return showToast(t('tariff.select'), 'error');
    if (selectedTariff.tariff_type === 'hourly' && !selectedTime) {
      return showToast(t('booking.time'), 'error');
    }
    if (!profilePhone) return showToast(t('booking.phone'), 'error');
    if (isOpenMatch && missingPlayers < 1) {
      return showToast(t('openMatch.howMany'), 'error');
    }
    setConfirmBookingOpen(true);
  };

  const handleBookingSubmit = async () => {
    setSubmittingBooking(true);
    try {
      const res = await apiFetch('/bookings/', {
        method: 'POST',
        body: JSON.stringify({
          telegram_id: tgUser.telegram_id,
          name: profileName,
          phone: profilePhone,
          room_id: activeRoom.id,
          tariff_id: selectedTariff.id,
          date: selectedDate,
          start_time: selectedTariff.tariff_type === 'hourly' ? selectedTime : null,
          hourly_units: hourlyUnits,
          payment_method: paymentMethod,
          guests_count: guestsCount,
          addon_ids: selectedAddonIds,
          is_open_match: isOpenMatch,
          missing_players: isOpenMatch ? missingPlayers : 0,
          price_per_player: isOpenMatch && pricePerPlayer !== '' ? Number(pricePerPlayer) : null,
        }),
      });

      if (res.ok) {
        const booking = await res.json();
        setConfirmBookingOpen(false);
        setActiveRoom(null);
        setActiveClub(null);
        setCurrentTab('bookings');
        setTimeout(() => fetchUserBookings(), 300);
        showToast(`${t('booking.success')} ${booking.receipt_id}`);
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(parseApiError(err.detail, lang), 'error');
      }
    } catch {
      showToast(t('common.offline'), 'error');
    } finally {
      setSubmittingBooking(false);
    }
  };

  // ── Save profile ────────────────────────────
  const handleSaveProfile = async () => {
    if (!profileName.trim()) return showToast(t('profile.nameRequired'), 'error');
    setSavingProfile(true);
    try {
      const res = await apiFetch('/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name: profileName, phone: profilePhone }),
      });
      if (res.ok) {
        const user = await res.json();
        applyUser(user, getTelegramUser());
        showToast(t('settings.saveSuccess'));
      } else {
        const err = await res.json().catch(() => ({}));
        showToast(parseApiError(err.detail, lang), 'error');
      }
    } catch {
      showToast(t('common.offline'), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  // ── Helpers ─────────────────────────────────
  const getNext7Days = () => Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() + i); return d;
  });

  const fmtDate = (str) => str
    ? new Date(str + 'T00:00:00').toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'tg-TJ', { day: 'numeric', month: 'long', year: 'numeric' })
    : '';

  const isStaff = ['admin', 'superadmin'].includes(tgUser.role);
  const cashAllowed = tgUser.cash_allowed !== false;

  const isPastBooking = (b) => {
    if (['cancelled', 'completed'].includes(b.status)) return true;
    const end = new Date(`${b.date}T${(b.end_time || '00:00').substring(0, 5)}`);
    return end < new Date();
  };

  const activeBookings = userBookings.filter((b) => !isPastBooking(b));
  const pastBookings = userBookings.filter((b) => isPastBooking(b));
  const displayedBookings = bookingsTab === 'active' ? activeBookings : pastBookings;

  if (!termsOk) {
    return (
      <div className={`min-h-screen ${colors.pageBg}`}>
        <TermsAcceptGate onAccepted={() => setTermsOk(true)} />
      </div>
    );
  }

  if (!userReady) {
    return (
      <div className={`min-h-screen ${colors.pageBg} ${colors.text} px-4 py-6`}>
        <div className="max-w-lg mx-auto space-y-4 flex flex-col items-center">
          <BrandLogo size="md" />
          <div className="w-full space-y-4">
            <div className="h-8 w-40 rounded-lg bg-gray-200 dark:bg-[#1A1A1E] animate-pulse mx-auto" />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        </div>
      </div>
    );
  }

  if (authError && !apiUser) {
    return (
      <div className={`min-h-screen ${colors.pageBg} ${colors.text} flex flex-col items-center justify-center px-6 text-center`}>
        <BrandLogo size="lg" className="mb-4" />
        <h1 className="text-lg font-bold mb-2">{t('auth.telegramRequired')}</h1>
        <p className={`text-sm ${colors.textMuted} mb-6 max-w-sm`}>{authError}</p>
        <OutlineButton onClick={retryAuth}>{t('common.retry')}</OutlineButton>
      </div>
    );
  }

  // ── Render ────────────────────────────────────
  return (
    <div className={`min-h-screen ${colors.pageBg} ${colors.text} flex flex-col pb-24 transition-colors duration-200`}>

      <Toast toast={toast} />
      <LegalModal open={!!legalModal} type={legalModal} onClose={() => setLegalModal(null)} />
      <ClubMapModal
        open={!!mapModalClub}
        club={mapModalClub}
        onClose={() => setMapModalClub(null)}
        onToast={showToast}
      />
      {authError && (
        <div className="px-4 py-2 bg-red-50 dark:bg-red-950/40 border-b border-red-200 dark:border-red-900/40">
          <p className="text-xs text-red-600 dark:text-red-400 text-center">
            {authError}
            <button type="button" onClick={retryAuth} className="ml-2 underline font-bold">
              {t('common.retry')}
            </button>
          </p>
        </div>
      )}
      <ConfirmModal
        open={confirmBookingOpen}
        title={t('booking.confirmTitle')}
        message={t('booking.confirmMessage')}
        confirmLabel={t('booking.confirmYes')}
        cancelLabel={t('common.cancel')}
        loading={submittingBooking}
        onConfirm={handleBookingSubmit}
        onCancel={() => setConfirmBookingOpen(false)}
      />

      {/* HEADER */}
      <header className={`sticky top-0 z-30 ${colors.cardBg} ${colors.cardBorder} border-b px-4 py-3.5 flex items-center justify-between backdrop-blur-md`}>
        <div className="flex items-center gap-2.5">
          <BrandLogo size="sm" />
          <div>
            <h1 className={`text-base font-extrabold tracking-tight leading-none ${colors.text}`}>{brand.name}</h1>
            <span className="text-[9px] text-[#D4AF37] tracking-widest uppercase font-semibold">{brand.tagline}</span>
          </div>
        </div>
        <button
          onClick={() => setTheme(t => t === 'dark' ? 'light' : 'dark')}
          className={`p-2 rounded-lg ${colors.cardBg} ${colors.cardBorder} border text-[#D4AF37] hover:border-[#D4AF37] transition`}
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      {/* MAIN */}
      <main className="flex-1 px-4 py-5 max-w-md mx-auto w-full">

        {/* ── BOOKING FORM ── */}
        {activeRoom ? (
          <div className="space-y-5">
            <button onClick={() => setActiveRoom(null)} className={`flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37] ${colors.cardBg} ${colors.cardBorder} border px-3 py-2 rounded-lg hover:border-[#D4AF37] transition`}>
              <ChevronLeft className="w-4 h-4" /> Назад
            </button>

            <Card className="overflow-hidden">
              {/* Room header */}
              <div className="gradient-gold p-4">
                <div className="text-[#0B0B0C]/60 text-[10px] uppercase font-bold tracking-widest">{activeClub?.name}</div>
                <div className="text-[#0B0B0C] text-xl font-extrabold mt-0.5">{activeRoom.name}</div>
                <div className="text-[#0B0B0C]/70 text-sm font-semibold mt-1">{activeClub?.name}</div>
              </div>

              <div className="p-4 space-y-5">
                <TariffPicker
                  tariffs={roomTariffs}
                  selected={selectedTariff}
                  onSelect={(tariff) => {
                    setSelectedTariff(tariff);
                    setSelectedTime('');
                    setHourlyUnits(1);
                  }}
                  hourlyUnits={hourlyUnits}
                  onHourlyUnitsChange={(n) => {
                    setHourlyUnits(n);
                    setSelectedTime('');
                  }}
                />

                {/* DATE */}
                <div>
                  <SectionLabel>📅 {t('booking.date')}</SectionLabel>
                  <div className="flex gap-2 overflow-x-auto pb-1 mt-2">
                    {getNext7Days().map((day, i) => {
                      const ds = day.toISOString().split('T')[0];
                      const isAct = selectedDate === ds;
                      const wd = day.toLocaleDateString(lang === 'ru' ? 'ru' : 'tg', { weekday: 'short' });
                      return (
                        <button key={i} onClick={() => { setSelectedDate(ds); setSelectedTime(''); }}
                          className={`flex flex-col items-center min-w-[52px] py-2.5 rounded-xl border transition-all ${isAct ? 'gradient-gold border-transparent text-[#0B0B0C]' : `${colors.cardBg} ${colors.cardBorder} ${colors.text} hover:border-[#D4AF37]`}`}>
                          <span className={`text-[9px] uppercase font-bold ${isAct ? 'text-[#0B0B0C]/60' : colors.textMuted}`}>{wd}</span>
                          <span className="text-lg font-extrabold mt-0.5">{day.getDate()}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {selectedTariff?.tariff_type === 'hourly' ? (
                  <div>
                    <SectionLabel>🕒 {t('booking.time')}</SectionLabel>
                    {loadingSlots ? (
                      <SkeletonSlotGrid />
                    ) : (
                      <div className="grid grid-cols-3 gap-2 mt-2">
                        {timeSlots.map((slot, i) => {
                          const booked = isSlotBooked(slot);
                          const avail = !booked && isRangeAvailable(slot);
                          const sel = selectedTime === slot;
                          return (
                            <button key={i} type="button" disabled={!avail}
                              onClick={() => setSelectedTime(slot)}
                              className={`py-2.5 rounded-xl border text-xs font-semibold transition-all ${
                                !avail
                                  ? 'bg-red-50 dark:bg-red-950/20 border-red-200 dark:border-red-900/20 text-red-400 dark:text-red-700 line-through cursor-not-allowed'
                                  : sel
                                  ? 'gradient-gold border-transparent text-[#0B0B0C] font-bold shadow'
                                  : `${colors.cardBg} ${colors.cardBorder} text-emerald-600 dark:text-emerald-400 hover:border-[#D4AF37]`
                              }`}>
                              {slot}
                              <span className={`block text-[8px] font-normal mt-0.5 ${!avail ? '' : sel ? 'text-[#0B0B0C]/60' : colors.textMuted}`}>
                                {!avail ? t('booking.occupied') : sel ? t('booking.selected') : t('booking.available')}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                ) : selectedTariff?.tariff_type === 'fixed_pass' ? (
                  <Card className="p-4">
                    <p className={`text-xs font-semibold ${colors.text}`}>{t('tariff.passFixed')}</p>
                    <p className={`text-sm font-bold text-[#D4AF37] mt-1`}>{sessionTimeLabel()}</p>
                  </Card>
                ) : null}

                <GuestCounter
                  value={guestsCount}
                  max={activeRoom.max_capacity || 1}
                  onChange={setGuestsCount}
                />

                <BookingExtras
                  clubCategory={activeClub?.category}
                  addons={clubAddons}
                  selectedAddonIds={selectedAddonIds}
                  onToggleAddon={toggleAddon}
                  isOpenMatch={isOpenMatch}
                  onOpenMatchChange={setIsOpenMatch}
                  missingPlayers={missingPlayers}
                  onMissingPlayersChange={setMissingPlayers}
                  pricePerPlayer={pricePerPlayer}
                  onPricePerPlayerChange={setPricePerPlayer}
                  tariffTotal={tariffSubtotal}
                />

                {/* PAYMENT */}
                <div>
                  <SectionLabel>💳 Способ оплаты</SectionLabel>
                  {!cashAllowed && (
                    <p className={`text-[10px] mb-2 text-amber-600 dark:text-amber-400 font-semibold`}>
                      {t('booking.cashBlocked')}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-2 mt-2">
                    {[
                      { id: 'cash', icon: <Banknote className="w-5 h-5" />, title: 'Наличными', sub: 'на месте', disabled: !cashAllowed },
                      { id: 'card', icon: <CreditCard className="w-5 h-5" />, title: 'Картой', sub: 'онлайн / на месте', disabled: false },
                    ].map(opt => {
                      const active = paymentMethod === opt.id;
                      return (
                        <button key={opt.id} type="button" disabled={opt.disabled}
                          onClick={() => !opt.disabled && setPaymentMethod(opt.id)}
                          className={`flex flex-col items-center gap-1 py-3 rounded-xl border text-sm font-semibold transition-all active:scale-95 ${
                            opt.disabled
                              ? 'opacity-40 cursor-not-allowed line-through'
                              : active
                              ? 'gradient-gold border-transparent text-[#0B0B0C]'
                              : `${colors.cardBg} ${colors.cardBorder} ${colors.text} hover:border-[#D4AF37]`
                          }`}>
                          {opt.icon}
                          <span>{opt.title}</span>
                          <span className={`text-[10px] font-normal ${active ? 'text-[#0B0B0C]/60' : colors.textMuted}`}>{opt.sub}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* CONTACTS */}
                <div className={`pt-4 border-t ${colors.divider} space-y-3`}>
                  <SectionLabel>👤 Контактные данные</SectionLabel>
                  <div>
                    <label className={`text-[10px] font-bold uppercase ${colors.textMuted}`}>Имя</label>
                    <input type="text" value={profileName} onChange={e => setProfileName(e.target.value)}
                      className={`w-full mt-1 rounded-xl py-3 px-4 text-sm ${colors.inputBg}`} />
                  </div>
                  <div>
                    <label className={`text-[10px] font-bold uppercase ${colors.textMuted}`}>Телефон</label>
                    <input type="tel" placeholder="+992 900 000 000" value={profilePhone} onChange={e => setProfilePhone(e.target.value)}
                      className={`w-full mt-1 rounded-xl py-3 px-4 text-sm ${colors.inputBg}`} />
                  </div>
                </div>

                {selectedTariff && (
                  <div className={`pt-3 border-t ${colors.divider} space-y-3`}>
                    <div className="flex justify-between text-sm">
                      <span className={colors.textMuted}>{t('tariff.label')}</span>
                      <span className={`font-bold ${colors.text}`}>{selectedTariff.name}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className={colors.textMuted}>{t('booking.session')}</span>
                      <span className={`font-bold ${colors.text}`}>{fmtDate(selectedDate)}, {sessionTimeLabel()}</span>
                    </div>
                    {priceBreakdown && (
                      <p className={`text-xs ${colors.textMuted}`}>{priceBreakdown}</p>
                    )}
                    <div className="rounded-2xl gradient-gold p-4 flex items-center justify-between">
                      <span className="text-[#0B0B0C]/70 text-sm font-bold uppercase tracking-wide">
                        {t('booking.totalLabel')}
                      </span>
                      <span className="text-2xl font-extrabold text-[#0B0B0C]">{previewTotal} TJS</span>
                    </div>
                  </div>
                )}

                <GoldButton
                  onClick={openBookingConfirm}
                  disabled={submittingBooking || confirmBookingOpen}
                >
                  {submittingBooking ? t('common.loading') : t('booking.submit')}
                </GoldButton>
              </div>
            </Card>
          </div>

        /* ── CLUB DETAIL ── */
        ) : activeClub ? (
          <div className="space-y-4">
            <button onClick={() => setActiveClub(null)} className={`flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37] ${colors.cardBg} ${colors.cardBorder} border px-3 py-2 rounded-lg hover:border-[#D4AF37] transition`}>
              <ChevronLeft className="w-4 h-4" /> Назад
            </button>

            <ClubGallery club={activeClub} />
            <div className="px-1">
              <p className="text-[10px] text-[#D4AF37] font-bold uppercase tracking-widest">
                {activeClub.open_time?.substring(0, 5)} – {activeClub.close_time?.substring(0, 5)}
              </p>
              <div className="flex items-center justify-between gap-2 mt-1">
                <h2 className={`text-xl font-extrabold ${colors.text}`}>{activeClub.name}</h2>
                <span className="flex items-center gap-1 text-xs font-bold text-[#D4AF37]">
                  <Star className="w-3.5 h-3.5 fill-[#D4AF37]" />
                  {(activeClub.avg_rating || 0).toFixed(1)}
                </span>
              </div>
            </div>

            <Card className="p-4 space-y-2">
              <p className={`text-sm leading-relaxed ${colors.textMuted}`}>{activeClub.description}</p>
              <div className={`flex items-center gap-2 text-xs text-[#D4AF37] pt-2 border-t ${colors.divider}`}>
                <MapPin className="w-3.5 h-3.5 shrink-0" />{activeClub.address}
              </div>
              <div className="flex flex-col gap-2 pt-2">
                {(activeClub.latitude != null && activeClub.longitude != null) || activeClub.map_url ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (activeClub.latitude != null && activeClub.longitude != null) {
                        setMapModalClub(activeClub);
                      } else {
                        window.open(activeClub.map_url, '_blank', 'noopener,noreferrer');
                      }
                    }}
                    className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold transition ${colors.cardBg} ${colors.cardBorder} ${colors.text} hover:border-[#D4AF37]`}
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                    {t('club.map')}
                  </button>
                ) : null}
                <InstagramLink url={activeClub.instagram_url} />
              </div>
            </Card>

            <div className="space-y-2">
              <SectionLabel>{t('club.selectRoom')}</SectionLabel>
              {activeClub.rooms?.map((room) => (
                <Card
                  key={room.id}
                  className="p-4 flex items-center justify-between cursor-pointer hover:border-[#D4AF37] transition-all"
                  onClick={() => {
                    setActiveRoom(room);
                    setSelectedTariff(null);
                    setSelectedTime('');
                    setHourlyUnits(1);
                    setGuestsCount(1);
                    setSelectedAddonIds([]);
                    setIsOpenMatch(false);
                    setSelectedDate(new Date().toISOString().split('T')[0]);
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div className={`p-2.5 rounded-xl bg-gray-100 dark:bg-[#0B0B0C] border border-gray-200 dark:border-[#1F1F23] ${activeClub.category === 'football' ? 'text-emerald-500' : 'text-violet-500'}`}>
                      {activeClub.category === 'football' ? <Trophy className="w-5 h-5" /> : <Gamepad2 className="w-5 h-5" />}
                    </div>
                    <div>
                      <p className={`font-bold text-sm ${colors.text}`}>{room.name}</p>
                      <p className={`text-xs ${colors.textMuted}`}>
                        {room.price_per_hour} {t('club.perHour')} · {t('booking.guestsMax', { count: room.max_capacity || 1 })}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#D4AF37] border border-[#D4AF37]/30 px-3 py-1.5 rounded-lg hover:bg-[#D4AF37] hover:text-[#0B0B0C] transition">
                    {t('club.bookNow')}
                  </span>
                </Card>
              ))}
            </div>

            <ReviewsSection
              clubId={activeClub.id}
              telegramId={tgUser.telegram_id}
              lang={lang}
              onToast={showToast}
            />
          </div>

        /* ── TABS ── */
        ) : (
          <div>

            {/* HOME */}
            {currentTab === 'home' && (
              <div className="space-y-4">
                {homeMode === 'all' && (
                  <BrandWelcome userName={tgUser.name || profileName} />
                )}
                <HomeModeToggle
                  value={homeMode}
                  onChange={setHomeMode}
                  favoritesCount={favoriteIds.length}
                />
                {homeMode === 'favorites' && (
                  <PageTitle subtitle={t('favorites.subtitle')}>{t('favorites.title')}</PageTitle>
                )}
                <CategoryFilters value={categoryFilter} onChange={setCategoryFilter} />
                {(() => {
                  const isFavMode = homeMode === 'favorites';
                  const isLoading = isFavMode ? loadingFavorites : loadingClubs;
                  const source = isFavMode
                    ? favoriteClubs.filter((c) => categoryFilter === 'all' || c.category === categoryFilter)
                    : clubs;
                  if (isLoading) {
                    return (
                      <div className="space-y-4">
                        <SkeletonCard />
                        <SkeletonCard />
                        <SkeletonCard />
                      </div>
                    );
                  }
                  if (!isFavMode && clubsError) {
                    return (
                      <Card className="p-6 text-center">
                        <p className="text-sm text-red-600 dark:text-red-400">{clubsError}</p>
                        <GoldButton className="mt-3" onClick={loadClubs}>{t('common.retry')}</GoldButton>
                      </Card>
                    );
                  }
                  if (source.length === 0) {
                    return (
                      <Card className="p-8 text-center space-y-2">
                        {isFavMode && <Heart className="w-10 h-10 mx-auto text-[#D4AF37]/40" />}
                        <p className={colors.textMuted}>
                          {isFavMode ? t('favorites.empty') : t('home.empty')}
                        </p>
                        {isFavMode && (
                          <p className={`text-xs ${colors.textMuted}`}>{t('favorites.emptyHint')}</p>
                        )}
                      </Card>
                    );
                  }
                  return source.map((club) => {
                    const cover = clubCover(club);
                    return (
                      <Card
                        key={club.id}
                        className="overflow-hidden cursor-pointer hover:border-[#D4AF37] transition-all group"
                        onClick={() => openClub(club)}
                      >
                        <div className="relative h-44 overflow-hidden bg-gray-200 dark:bg-[#1A1A1E]">
                          {cover && (
                            <img src={cover} alt={club.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                          <div className="absolute top-3 right-3 flex items-center gap-2">
                            <FavoriteButton
                              active={favoriteIds.includes(club.id)}
                              onClick={() => toggleFavorite(club.id)}
                            />
                            <span className="bg-black/60 backdrop-blur-sm text-white text-[9px] uppercase tracking-wider font-bold px-2.5 py-1 rounded-full border border-white/10">
                              {club.rooms?.length} {t('home.venues')}
                            </span>
                          </div>
                          <div className="absolute top-3 left-3 flex items-center gap-1 bg-black/60 backdrop-blur-sm text-[#D4AF37] text-[10px] font-bold px-2 py-1 rounded-full">
                            <Star className="w-3 h-3 fill-[#D4AF37]" />
                            {(club.avg_rating || 0).toFixed(1)}
                          </div>
                        </div>
                        <div className="p-4 space-y-1.5">
                          <h3 className={`text-base font-extrabold ${colors.text}`}>{club.name}</h3>
                          <p className={`text-xs leading-relaxed line-clamp-2 ${colors.textMuted}`}>{club.description}</p>
                          <div className={`flex items-center gap-1.5 text-[11px] text-[#D4AF37] pt-2 border-t ${colors.divider}`}>
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            {club.address}
                          </div>
                        </div>
                      </Card>
                    );
                  });
                })()}
              </div>
            )}

            {/* BOOKINGS */}
            {currentTab === 'bookings' && (
              <div className="space-y-4">
                <PageTitle>{t('booking.myBookings')}</PageTitle>
                <div className={`flex ${colors.cardBg} border ${colors.cardBorder} rounded-xl overflow-hidden`}>
                  <button
                    type="button"
                    onClick={() => setBookingsTab('active')}
                    className={`flex-1 py-2.5 text-xs font-bold uppercase ${bookingsTab === 'active' ? 'text-[#D4AF37] border-b-2 border-[#D4AF37]' : colors.textMuted}`}
                  >
                    {t('booking.tabActive')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBookingsTab('history')}
                    className={`flex-1 py-2.5 text-xs font-bold uppercase ${bookingsTab === 'history' ? 'text-[#D4AF37] border-b-2 border-[#D4AF37]' : colors.textMuted}`}
                  >
                    {t('booking.tabHistory')}
                  </button>
                </div>
                {loadingBookings ? (
                  <div className="space-y-3">
                    <SkeletonBookingRow />
                    <SkeletonBookingRow />
                  </div>
                ) : displayedBookings.length === 0 ? (
                  <Card className="p-8 text-center">
                    <CalendarRange className="w-10 h-10 mx-auto text-[#D4AF37]/30 mb-3" />
                    <p className={`text-sm ${colors.textMuted}`}>{t('booking.noBookings')}</p>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {displayedBookings.map(b => {
                      const start = b.start_time?.substring(0, 5);
                      const end = b.end_time?.substring(0, 5);
                      return (
                        <Card key={b.id} className="p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div>
                              <span className="text-[#D4AF37] font-extrabold font-mono text-sm">{b.receipt_id}</span>
                              <p className={`text-sm font-bold mt-0.5 ${colors.text}`}>{b.room?.name}</p>
                            </div>
                            <StatusBadge status={b.status} />
                          </div>
                          <div className={`grid grid-cols-2 gap-2 text-xs mb-3 pb-3 border-b ${colors.divider}`}>
                            <div>
                              <span className={colors.textMuted}>Дата</span>
                              <p className={`font-semibold ${colors.text}`}>{fmtDate(b.date)}</p>
                            </div>
                            <div className="text-right">
                              <span className={colors.textMuted}>Время</span>
                              <p className={`font-semibold ${colors.text}`}>{start} — {end}</p>
                            </div>
                          </div>
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <span className={`text-xs ${colors.textMuted}`}>
                              {b.payment_method === 'card' ? '💳 Карта' : '💵 Наличные'}
                              {b.guests_count > 1 ? ` · 👥 ${b.guests_count}` : ''}
                            </span>
                            {b.status === 'confirmed' && (
                              <button
                                onClick={() => setReceiptBooking(b)}
                                className="text-xs font-bold text-[#D4AF37] border border-[#D4AF37]/30 px-3 py-1.5 rounded-lg hover:bg-[#D4AF37] hover:text-[#0B0B0C] transition"
                              >
                                📄 {t('booking.receipt')}
                              </button>
                            )}
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* RECEIPT OVERLAY */}
            {receiptBooking && (
              <div className="fixed inset-0 z-50 flex flex-col bg-black/80 backdrop-blur-sm">
                <div className={`flex-1 overflow-y-auto px-4 py-6 max-w-md mx-auto w-full ${colors.pageBg}`}>
                  <button onClick={() => setReceiptBooking(null)} className={`mb-4 flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37] ${colors.cardBg} ${colors.cardBorder} border px-3 py-2 rounded-lg`}>
                    <ChevronLeft className="w-4 h-4" /> Назад
                  </button>
                  <Receipt
                    booking={receiptBooking}
                    room={receiptBooking.room}
                    club={receiptBooking.room?.club}
                  />
                </div>
              </div>
            )}

            {/* OPEN MATCHES */}
            {currentTab === 'players' && (
              <OpenMatchesView
                telegramId={tgUser.telegram_id}
                profileName={profileName}
                profilePhone={profilePhone}
                lang={lang}
                onToast={showToast}
              />
            )}

            {currentTab === 'profile' && (
              <ProfilePage
                user={apiUser || tgUser}
                tgUser={tgUser}
                profileName={profileName}
                onNameChange={setProfileName}
                profilePhone={profilePhone}
                onPhoneChange={setProfilePhone}
                onSave={handleSaveProfile}
                saving={savingProfile}
              />
            )}

            {/* SETTINGS */}
            {currentTab === 'settings' && (
              <div className="space-y-5">
                <PageTitle>{t('settings.title')}</PageTitle>

                <Card className="p-5 space-y-5">
                  <div className="space-y-2">
                    <SectionLabel>{t('settings.language')}</SectionLabel>
                    <div className="grid grid-cols-2 gap-2 mt-1">
                      <OutlineButton active={lang === 'ru'} onClick={() => changeLang('ru')}>Русский</OutlineButton>
                      <OutlineButton active={lang === 'tg'} onClick={() => changeLang('tg')}>Тоҷикӣ</OutlineButton>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <SectionLabel>{t('settings.theme')}</SectionLabel>
                    <div className="grid grid-cols-2 gap-2 mt-1">
                      <OutlineButton active={theme === 'dark'} onClick={() => setTheme('dark')}>
                        <Moon className="w-4 h-4 inline mr-1" />{t('settings.dark')}
                      </OutlineButton>
                      <OutlineButton active={theme === 'light'} onClick={() => setTheme('light')}>
                        <Sun className="w-4 h-4 inline mr-1" />{t('settings.light')}
                      </OutlineButton>
                    </div>
                  </div>

                  <div className={`pt-4 border-t ${colors.divider} space-y-2`}>
                    <button
                      type="button"
                      onClick={openSupportChat}
                      className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-semibold ${colors.cardBorder} ${colors.text} hover:border-[#D4AF37]`}
                    >
                      <LifeBuoy className="w-4 h-4 text-[#D4AF37]" />
                      {t('settings.support')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setLegalModal('terms')}
                      className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-semibold ${colors.cardBorder} ${colors.text} hover:border-[#D4AF37]`}
                    >
                      <FileText className="w-4 h-4 text-[#D4AF37]" />
                      {t('legal.termsLink')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setLegalModal('privacy')}
                      className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl border text-sm font-semibold ${colors.cardBorder} ${colors.text} hover:border-[#D4AF37]`}
                    >
                      <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
                      {t('legal.privacyLink')}
                    </button>
                  </div>

                  {isStaff && (
                    <div className={`pt-4 border-t ${colors.divider} space-y-3`}>
                      <div className="flex items-center gap-2">
                        <Shield className="w-4 h-4 text-[#D4AF37]" />
                        <span className={`text-xs font-bold ${colors.textMuted}`}>
                          {tgUser.role === 'superadmin' ? t('settings.roleSuper') : t('settings.roleAdmin')}
                        </span>
                      </div>
                      <GoldButton
                        type="button"
                        className="!py-2.5 !text-xs"
                        onClick={() => {
                          setCurrentTab('admin');
                          setActiveRoom(null);
                          setActiveClub(null);
                          setReceiptBooking(null);
                          window.history.replaceState({}, '', '?tab=admin');
                        }}
                      >
                        {t('settings.openAdmin')}
                      </GoldButton>
                    </div>
                  )}
                </Card>
              </div>
            )}

            {/* ADMIN PANEL — protected route */}
            {currentTab === 'admin' && (
              <ProtectedRoute role={tgUser.role}>
                <AdminDashboard
                  telegramId={tgUser.telegram_id}
                  userRole={tgUser.role}
                  lang={lang}
                  onShowToast={showToast}
                  onClubsUpdated={loadClubs}
                />
              </ProtectedRoute>
            )}

          </div>
        )}
      </main>

      {/* BOTTOM NAV */}
      <nav className={`fixed bottom-0 left-0 right-0 z-40 ${colors.cardBg} ${colors.cardBorder} border-t py-2.5 px-6 flex items-center justify-around max-w-md mx-auto rounded-t-2xl shadow-xl`}>
        {[
          { id: 'home', icon: <Home className="w-5 h-5" />, label: t('nav.home') },
          { id: 'bookings', icon: <CalendarRange className="w-5 h-5" />, label: t('nav.bookings') },
          { id: 'players', icon: <Users className="w-5 h-5" />, label: t('nav.players') },
          { id: 'profile', icon: <UserIcon className="w-5 h-5" />, label: t('nav.profile') },
          { id: 'settings', icon: <SettingsIcon className="w-5 h-5" />, label: t('nav.settings') },
          ...(isStaff ? [{ id: 'admin', icon: <Shield className="w-5 h-5" />, label: t('nav.admin') }] : []),
        ].map(item => (
          <button key={item.id}
            onClick={() => { setCurrentTab(item.id); setActiveRoom(null); setActiveClub(null); setReceiptBooking(null); }}
            className={`flex flex-col items-center gap-1 transition-colors ${currentTab === item.id ? 'text-[#D4AF37]' : colors.textMuted}`}>
            {item.icon}
            <span className="text-[9px] font-bold uppercase tracking-wider">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
