import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Archive,
  ArrowLeft,
  Bell,
  Building2,
  Calendar,
  Compass,
  Download,
  Edit3,
  HeartHandshake,
  LayoutDashboard,
  MessageSquare,
  Plus,
  Settings,
  Star,
  User as UserIcon,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { formatDateLocalized, formatEuro } from '../../types';
import { DashboardLayout, NavTab } from './DashboardLayout';
import { NotificationsView } from './NotificationsView';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../context/I18nContext';
import { LanguageDropdown } from '../../components/LanguageDropdown';
import { MediaImage } from '../../components/MediaImage';

const IMAGE_PRESETS = [
  { label: 'Crêtes & Lusitanien', url: '/src/assets/images/hero_equestrian_valley_1795174329340.jpg' },
  { label: 'Portrait Lusitanien', url: '/src/assets/images/animal_lusitano_portrait_light_1795177016021.jpg' },
  { label: 'Alpage Alpin & Alpagas', url: '/src/assets/images/sanctuary_alpine_pasture_wide_1795177016227.jpg' },
  { label: 'Baudet du Poitou', url: '/src/assets/images/animal_poitou_donkey_meadow_1795177015802.jpg' },
  { label: 'Poneys de Brocéliande', url: '/src/assets/images/exp_forest_pony_1795174329261.jpg' },
  { label: 'Ferme Pédagogique', url: '/src/assets/images/exp_educational_farm_1795174330241.jpg' },
];

export default function LocateurDashboard({ onRelaunchGuide }: { onRelaunchGuide: () => void }) {
  const { user, refreshUser } = useAuth();
  const { lang, t, trCategory, trStatus, translateError } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();

  const pathParts = location.pathname.replace(/^\/dashboard\/?/, '').split('/').filter(Boolean);
  const urlTab = pathParts[0] || 'overview';
  const urlBookingId = urlTab === 'bookings' ? pathParts[1] || '' : '';

  const validTabs = [
    'overview',
    'establishments',
    'animals',
    'experiences',
    'calendar',
    'bookings',
    'reviews',
    'notifications',
    'profile',
    'settings',
  ];
  const activeTab = validTabs.includes(urlTab) ? urlTab : 'overview';

  const handleTabChange = (tabId: string) => {
    navigate(tabId === 'overview' ? '/dashboard' : `/dashboard/${tabId}`);
  };

  const [feedback, setFeedback] = useState<{ ok?: string; err?: string }>({});
  const notify = (ok?: string, err?: string) =>
    setFeedback({ ok, err: err ? translateError(err) : undefined });

  // Forms state
  const [showArchived, setShowArchived] = useState(false);
  const [editingEstId, setEditingEstId] = useState<string | null>(null);
  const [estForm, setEstForm] = useState({
    name: '',
    tagline: '',
    description: '',
    locationCity: '',
    locationRegion: 'France',
    address: '',
    openingHours: 'Mar - Dim · 09:00 - 18:00',
    contactEmail: user?.email || '',
    contactPhone: '',
    welfareCharter: '',
  });

  const [newAnimal, setNewAnimal] = useState({
    establishmentId: '',
    name: '',
    species: 'Cheval',
    breed: '',
    ageYears: 6,
    gender: 'Hongre',
    bio: '',
    temperament: '',
    maxDailySessions: 2,
    photoUrl: IMAGE_PRESETS[1].url,
  });

  const [newExp, setNewExp] = useState({
    establishmentId: '',
    title: '',
    category: 'Horseback Trails',
    species: 'Cheval',
    shortSummary: '',
    description: '',
    durationMinutes: 90,
    priceEuros: 85,
    maxParticipants: 4,
    minAge: 10,
    supervisionLevel: 'Guide Diplômé (ratio 1:2)',
    safetyRequirements: 'Casque fourni, chaussures fermées.',
    participationConditions: 'À l’aise à pied ou aux trois allures.',
    welfareNotes: 'Repos minimum 48h après randonnée.',
    coverUrl: IMAGE_PRESETS[0].url,
  });

  const [slotFilterExp, setSlotFilterExp] = useState('');
  const [newSlot, setNewSlot] = useState({
    experienceId: '',
    dateIso: new Date(Date.now() + 86400000).toISOString().slice(0, 10),
    slotTime: '10:00',
    capacity: 4,
  });
  const [blockReasonMap, setBlockReasonMap] = useState<Record<string, string>>({});

  const [rejectState, setRejectState] = useState<{ id: string; reason: string } | null>(null);
  const [rescheduleState, setRescheduleState] = useState<{ id: string; dateIso: string; slotTime: string } | null>(null);

  const [profileForm, setProfileForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });

  useEffect(() => {
    if (user) setProfileForm({ name: user.name, phone: user.phone || '' });
  }, [user?.id, user?.name, user?.phone]);

  // Queries
  const overviewQuery = useQuery({
    queryKey: ['locateur-overview', user?.id],
    queryFn: () =>
      apiFetch<{
        metrics: {
          grossRevenueCents: number;
          netRevenueCents: number;
          bookingsCount: number;
          pendingCount: number;
          activeExperiences: number;
          establishmentsCount: number;
          totalAnimals: number;
          availableAnimals: number;
          restingAnimals: number;
          reviewsCount: number;
          averageRating: number;
        };
        upcomingActivities: Array<{
          id: string;
          reference_code: string;
          date_iso: string;
          slot_time: string;
          participants_count: number;
          status: string;
          experience_title: string;
          customer_name: string;
        }>;
        revenueByDate: Array<{ date: string; totalCents: number; bookingsCount: number }>;
      }>('/api/locateur/overview'),
  });

  const estQuery = useQuery({
    queryKey: ['locateur-establishments', user?.id],
    queryFn: () =>
      apiFetch<{ organization: Record<string, unknown>; establishments: Record<string, unknown>[] }>(
        '/api/locateur/establishments'
      ),
  });

  const animalsQuery = useQuery({
    queryKey: ['locateur-animals', user?.id, showArchived],
    queryFn: () =>
      apiFetch<{ animals: Record<string, unknown>[] }>(
        `/api/locateur/animals?archived=${showArchived}`
      ),
  });

  const expQuery = useQuery({
    queryKey: ['locateur-experiences', user?.id],
    queryFn: () =>
      apiFetch<{ experiences: Record<string, unknown>[] }>('/api/locateur/experiences'),
  });

  const calendarQuery = useQuery({
    queryKey: ['locateur-calendar', user?.id, slotFilterExp],
    queryFn: () =>
      apiFetch<{ slots: Record<string, unknown>[] }>(
        `/api/locateur/calendar${slotFilterExp ? `?experienceId=${encodeURIComponent(slotFilterExp)}` : ''}`
      ),
  });

  const bookingsQuery = useQuery({
    queryKey: ['locateur-bookings', user?.id],
    queryFn: () =>
      apiFetch<{ bookings: Record<string, unknown>[] }>('/api/locateur/bookings'),
  });

  const bookingDetailQuery = useQuery({
    queryKey: ['locateur-booking-detail', urlBookingId],
    queryFn: () => apiFetch<{ booking: Record<string, unknown> }>(`/api/locateur/bookings/${urlBookingId}`),
    enabled: Boolean(urlBookingId),
  });

  const reviewsQuery = useQuery({
    queryKey: ['locateur-reviews', user?.id],
    queryFn: () => apiFetch<{ reviews: Record<string, unknown>[] }>('/api/locateur/reviews'),
  });

  const establishments = estQuery.data?.establishments || [];
  const defaultEstId = String(establishments[0]?.id || user?.establishmentId || '');
  const experiences = expQuery.data?.experiences || [];
  const defaultExpId = String(experiences[0]?.id || '');

  // Handlers
  const handleSaveEstablishment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingEstId) {
        await apiFetch(`/api/locateur/establishments/${editingEstId}`, {
          method: 'PATCH',
          body: JSON.stringify(estForm),
        });
        notify(lang === 'fr' ? 'Établissement mis à jour.' : 'Establishment updated.');
      } else {
        await apiFetch('/api/locateur/establishments', {
          method: 'POST',
          body: JSON.stringify(estForm),
        });
        notify(lang === 'fr' ? 'Nouvel établissement créé.' : 'New establishment created.');
      }
      setEditingEstId(null);
      setEstForm({
        name: '',
        tagline: '',
        description: '',
        locationCity: '',
        locationRegion: 'France',
        address: '',
        openingHours: 'Mar - Dim · 09:00 - 18:00',
        contactEmail: user?.email || '',
        contactPhone: '',
        welfareCharter: '',
      });
      await estQuery.refetch();
    } catch (err) {
      notify(undefined, err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleCreateAnimal = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/locateur/animals', {
        method: 'POST',
        body: JSON.stringify({
          ...newAnimal,
          establishmentId: newAnimal.establishmentId || defaultEstId,
        }),
      });
      setNewAnimal({
        establishmentId: defaultEstId,
        name: '',
        species: 'Cheval',
        breed: '',
        ageYears: 6,
        gender: 'Hongre',
        bio: '',
        temperament: '',
        maxDailySessions: 2,
        photoUrl: IMAGE_PRESETS[1].url,
      });
      notify(lang === 'fr' ? 'Animal enregistré.' : 'Animal saved.');
      await animalsQuery.refetch();
      await overviewQuery.refetch();
    } catch (err) {
      notify(undefined, err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleAnimalWelfare = async (animalId: string, welfareStatus: string) => {
    try {
      await apiFetch(`/api/locateur/animals/${animalId}`, {
        method: 'PATCH',
        body: JSON.stringify({ welfareStatus }),
      });
      await animalsQuery.refetch();
      await overviewQuery.refetch();
      notify(lang === 'fr' ? 'Statut sanitaire mis à jour.' : 'Welfare status updated.');
    } catch (err) {
      notify(undefined, err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleArchiveAnimal = async (animalId: string) => {
    try {
      await apiFetch(`/api/locateur/animals/${animalId}/archive`, { method: 'PATCH' });
      await animalsQuery.refetch();
      await overviewQuery.refetch();
    } catch (err) {
      notify(undefined, err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleCreateExp = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/locateur/experiences', {
        method: 'POST',
        body: JSON.stringify({
          establishmentId: newExp.establishmentId || defaultEstId,
          title: newExp.title,
          category: newExp.category,
          species: newExp.species,
          shortSummary: newExp.shortSummary,
          description: newExp.description,
          durationMinutes: newExp.durationMinutes,
          priceCents: Math.round(newExp.priceEuros * 100),
          maxParticipants: newExp.maxParticipants,
          minAge: newExp.minAge,
          supervisionLevel: newExp.supervisionLevel,
          safetyRequirements: newExp.safetyRequirements,
          participationConditions: newExp.participationConditions,
          welfareNotes: newExp.welfareNotes,
          coverUrl: newExp.coverUrl,
        }),
      });
      setNewExp((p) => ({ ...p, title: '', shortSummary: '', description: '' }));
      await expQuery.refetch();
      await overviewQuery.refetch();
      notify(lang === 'fr' ? 'Expérience publiée avec 14 jours de créneaux.' : 'Experience published.');
    } catch (err) {
      notify(undefined, err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleToggleExp = async (expId: string) => {
    await apiFetch(`/api/locateur/experiences/${expId}/toggle`, { method: 'PATCH' });
    await expQuery.refetch();
    await overviewQuery.refetch();
  };

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/locateur/calendar/slots', {
        method: 'POST',
        body: JSON.stringify({
          ...newSlot,
          experienceId: newSlot.experienceId || slotFilterExp || defaultExpId,
        }),
      });
      await calendarQuery.refetch();
      notify(lang === 'fr' ? 'Créneau enregistré dans le calendrier.' : 'Slot added to calendar.');
    } catch (err) {
      notify(undefined, err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleToggleBlockSlot = async (slotId: string, currentlyBlocked: boolean) => {
    try {
      const reason = currentlyBlocked
        ? null
        : (blockReasonMap[slotId] || (lang === 'fr' ? 'Repos du troupeau / Météo' : 'Herd rest')).trim();
      await apiFetch(`/api/locateur/calendar/slots/${slotId}`, {
        method: 'PATCH',
        body: JSON.stringify({ blockedReason: reason }),
      });
      await calendarQuery.refetch();
      notify(
        currentlyBlocked
          ? lang === 'fr'
            ? 'Créneau réouvert.'
            : 'Slot reopened.'
          : lang === 'fr'
            ? 'Créneau bloqué.'
            : 'Slot blocked.'
      );
    } catch (err) {
      notify(undefined, err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleBookingAction = async (
    bookingId: string,
    action: 'CONFIRM' | 'REJECT' | 'COMPLETE' | 'CANCEL' | 'RESCHEDULE',
    extra?: { reason?: string; newDateIso?: string; newSlotTime?: string }
  ) => {
    try {
      await apiFetch(`/api/bookings/${bookingId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ action, ...extra }),
      });
      setRejectState(null);
      setRescheduleState(null);
      await bookingsQuery.refetch();
      await overviewQuery.refetch();
      if (urlBookingId) await bookingDetailQuery.refetch();
      notify(lang === 'fr' ? `Réservation mise à jour (${action}).` : `Booking updated (${action}).`);
    } catch (err) {
      notify(undefined, err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/auth/me', { method: 'PATCH', body: JSON.stringify(profileForm) });
      await refreshUser();
      notify(lang === 'fr' ? 'Profil mis à jour.' : 'Profile saved.');
    } catch (err) {
      notify(undefined, err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(pwdForm),
      });
      setPwdForm({ currentPassword: '', newPassword: '' });
      notify(res.message);
    } catch (err) {
      notify(undefined, err instanceof Error ? err.message : 'Erreur');
    }
  };

  const m = overviewQuery.data?.metrics;
  const maxDayRev = Math.max(1, ...(overviewQuery.data?.revenueByDate || []).map((r) => r.totalCents));

  const tabs: NavTab[] = [
    { id: 'overview', label: t.dashboard.tabs.overview, icon: LayoutDashboard },
    { id: 'establishments', label: t.dashboard.tabs.establishments, icon: Building2 },
    { id: 'animals', label: t.dashboard.tabs.animals, icon: HeartHandshake },
    { id: 'experiences', label: t.dashboard.tabs.experiences, icon: Compass },
    { id: 'calendar', label: t.dashboard.tabs.calendar, icon: Calendar },
    { id: 'bookings', label: t.dashboard.tabs.bookings, icon: MessageSquare, badge: m?.pendingCount },
    { id: 'reviews', label: t.dashboard.tabs.reviews, icon: Star },
    { id: 'notifications', label: t.dashboard.tabs.notifications, icon: Bell },
    { id: 'profile', label: t.dashboard.tabs.profile, icon: UserIcon },
    { id: 'settings', label: t.dashboard.tabs.settings, icon: Settings },
  ];

  const detailBooking = bookingDetailQuery.data?.booking;

  return (
    <DashboardLayout
      title={t.dashboard.locateurTitle}
      subtitle={t.dashboard.locateurSub}
      tabs={tabs}
      activeTab={activeTab}
      onTabChange={handleTabChange}
      onRelaunchGuide={onRelaunchGuide}
    >
      {feedback.ok && (
        <div className="mb-6 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex justify-between items-center">
          <span>{feedback.ok}</span>
          <button type="button" onClick={() => setFeedback({})} className="font-semibold underline">
            {t.common.dismiss}
          </button>
        </div>
      )}
      {feedback.err && (
        <div className="mb-6 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-900 flex justify-between items-center">
          <span>{feedback.err}</span>
          <button type="button" onClick={() => setFeedback({})} className="font-semibold underline">
            {t.common.dismiss}
          </button>
        </div>
      )}

      {activeTab === 'overview' && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-offwhite border border-forest/12">
              <div className="text-xs text-charcoal/65">{t.dashboard.locateur.netRevenue}</div>
              <div className="font-mono text-2xl font-semibold text-forest mt-1 tabular-nums">
                {formatEuro(m?.netRevenueCents || 0, lang)}
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-offwhite border border-forest/12">
              <div className="text-xs text-charcoal/65">{t.dashboard.locateur.pendingReq}</div>
              <div className="font-mono text-2xl font-semibold text-amber mt-1 tabular-nums">
                {m?.pendingCount || 0}
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-offwhite border border-forest/12">
              <div className="text-xs text-charcoal/65">{t.dashboard.locateur.availAnimals}</div>
              <div className="font-mono text-2xl font-semibold text-forest mt-1 tabular-nums">
                {m?.availableAnimals || 0} / {m?.totalAnimals || 0}
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-offwhite border border-forest/12">
              <div className="text-xs text-charcoal/65">{t.dashboard.locateur.activeExps}</div>
              <div className="font-mono text-2xl font-semibold text-forest mt-1 tabular-nums">
                {m?.activeExperiences || 0}
              </div>
            </div>
          </div>

          <section className="p-6 rounded-2xl bg-offwhite border border-forest/12 space-y-4">
            <h2 className="font-serif text-xl text-forest">{t.dashboard.locateur.confirmedRevChart}</h2>
            {(overviewQuery.data?.revenueByDate || []).length === 0 ? (
              <p className="text-sm text-charcoal/65">{t.dashboard.locateur.noRevYet}</p>
            ) : (
              <div className="space-y-2.5">
                {overviewQuery.data!.revenueByDate.map((row) => (
                  <div key={row.date} className="grid grid-cols-12 items-center gap-3 text-xs">
                    <span className="col-span-3 sm:col-span-2 font-mono tabular-nums text-charcoal/70">
                      {formatDateLocalized(row.date, lang)}
                    </span>
                    <div className="col-span-6 sm:col-span-8 h-3 rounded-full bg-sand overflow-hidden">
                      <div
                        className="h-full bg-forest rounded-full"
                        style={{ width: `${Math.max(6, (row.totalCents / maxDayRev) * 100)}%` }}
                      />
                    </div>
                    <span className="col-span-3 sm:col-span-2 text-right font-mono font-semibold text-forest tabular-nums">
                      {formatEuro(row.totalCents, lang)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-3">
            <h2 className="font-serif text-2xl text-forest">{t.dashboard.locateur.upcomingSessions}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(overviewQuery.data?.upcomingActivities || []).map((act) => (
                <Link
                  key={act.id}
                  to={`/dashboard/bookings/${act.id}`}
                  className="p-4 rounded-xl bg-offwhite border border-forest/12 hover:border-forest/40 transition flex justify-between items-center gap-4"
                >
                  <div>
                    <div className="text-xs font-mono text-charcoal/60">{act.reference_code}</div>
                    <div className="font-serif text-lg text-forest">{act.experience_title}</div>
                    <div className="text-xs text-charcoal/75">
                      {act.customer_name} · {formatDateLocalized(act.date_iso, lang)} · {act.slot_time}
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-amber">{trStatus(act.status)}</span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      )}

      {activeTab === 'establishments' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <h2 className="font-serif text-2xl text-forest">{t.dashboard.locateur.yourEsts}</h2>
            {establishments.map((est) => (
              <div key={String(est.id)} className="p-5 rounded-2xl bg-offwhite border border-forest/12 space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h3 className="font-serif text-2xl text-forest">{String(est.name)}</h3>
                    <p className="text-xs text-charcoal/70">
                      {String(est.location_city)}, {String(est.location_region)} · {String(est.opening_hours)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingEstId(String(est.id));
                      setEstForm({
                        name: String(est.name),
                        tagline: String(est.tagline),
                        description: String(est.description),
                        locationCity: String(est.location_city),
                        locationRegion: String(est.location_region),
                        address: String(est.address),
                        openingHours: String(est.opening_hours),
                        contactEmail: String(est.contact_email),
                        contactPhone: String(est.contact_phone || ''),
                        welfareCharter: String(est.welfare_charter),
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-forest/20 text-xs font-medium text-forest hover:bg-sand/50"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>{t.common.edit}</span>
                  </button>
                </div>
                <p className="text-sm text-charcoal/80">{String(est.tagline)}</p>
                <p className="text-xs text-forest/80 bg-ivory p-3 rounded-xl border border-forest/10">
                  {String(est.welfare_charter)}
                </p>
              </div>
            ))}
          </div>

          <form
            onSubmit={handleSaveEstablishment}
            className="lg:col-span-5 p-6 rounded-2xl bg-offwhite border border-forest/12 space-y-3.5 h-fit"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl text-forest">
                {editingEstId ? `${t.common.edit}` : t.dashboard.locateur.addEstTitle}
              </h2>
              {editingEstId && (
                <button
                  type="button"
                  onClick={() => setEditingEstId(null)}
                  className="text-xs text-charcoal/65 underline"
                >
                  {t.common.cancel}
                </button>
              )}
            </div>
            <input
              type="text"
              required
              value={estForm.name}
              onChange={(e) => setEstForm((f) => ({ ...f, name: e.target.value }))}
              placeholder={t.dashboard.locateur.estName}
              className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
            />
            <input
              type="text"
              required
              value={estForm.tagline}
              onChange={(e) => setEstForm((f) => ({ ...f, tagline: e.target.value }))}
              placeholder={t.dashboard.locateur.tagline}
              className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
            />
            <textarea
              rows={2}
              required
              value={estForm.description}
              onChange={(e) => setEstForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Description..."
              className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                value={estForm.locationCity}
                onChange={(e) => setEstForm((f) => ({ ...f, locationCity: e.target.value }))}
                placeholder={t.auth.city}
                className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
              />
              <input
                type="text"
                required
                value={estForm.openingHours}
                onChange={(e) => setEstForm((f) => ({ ...f, openingHours: e.target.value }))}
                placeholder={t.dashboard.locateur.openingHours}
                className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
              />
            </div>
            <input
              type="text"
              required
              value={estForm.address}
              onChange={(e) => setEstForm((f) => ({ ...f, address: e.target.value }))}
              placeholder="Adresse complète"
              className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
            />
            <input
              type="email"
              required
              value={estForm.contactEmail}
              onChange={(e) => setEstForm((f) => ({ ...f, contactEmail: e.target.value }))}
              placeholder="Email contact"
              className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
            />
            <textarea
              rows={2}
              required
              value={estForm.welfareCharter}
              onChange={(e) => setEstForm((f) => ({ ...f, welfareCharter: e.target.value }))}
              placeholder={t.dashboard.locateur.welfareCharter}
              className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-forest text-ivory text-xs font-semibold">
              {editingEstId ? t.dashboard.locateur.saveEst : t.dashboard.locateur.createEstBtn}
            </button>
          </form>
        </div>
      )}

      {activeTab === 'animals' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between flex-wrap gap-3">
            <h2 className="font-serif text-2xl text-forest">{t.dashboard.tabs.animals}</h2>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-forest">
              <input
                type="checkbox"
                checked={showArchived}
                onChange={(e) => setShowArchived(e.target.checked)}
                className="accent-forest"
              />
              <span>{t.dashboard.locateur.showArchived}</span>
            </label>
          </div>

          <form onSubmit={handleCreateAnimal} className="p-6 rounded-2xl bg-offwhite border border-forest/12 space-y-4">
            <h3 className="font-serif text-xl text-forest">{t.dashboard.locateur.registerAnimal}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={newAnimal.name}
                onChange={(e) => setNewAnimal((a) => ({ ...a, name: e.target.value }))}
                placeholder={t.dashboard.locateur.animalNamePh}
                className="px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
              />
              <input
                type="text"
                required
                value={newAnimal.species}
                onChange={(e) => setNewAnimal((a) => ({ ...a, species: e.target.value }))}
                placeholder={t.dashboard.locateur.speciesPh}
                className="px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
              />
              <input
                type="text"
                required
                value={newAnimal.breed}
                onChange={(e) => setNewAnimal((a) => ({ ...a, breed: e.target.value }))}
                placeholder={t.dashboard.locateur.breedPh}
                className="px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
              />
              <select
                value={newAnimal.photoUrl}
                onChange={(e) => setNewAnimal((a) => ({ ...a, photoUrl: e.target.value }))}
                className="px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
              >
                {IMAGE_PRESETS.map((p) => (
                  <option key={p.url} value={p.url}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                required
                value={newAnimal.temperament}
                onChange={(e) => setNewAnimal((a) => ({ ...a, temperament: e.target.value }))}
                placeholder="Tempérament"
                className="px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
              />
              <input
                type="text"
                required
                value={newAnimal.bio}
                onChange={(e) => setNewAnimal((a) => ({ ...a, bio: e.target.value }))}
                placeholder={t.dashboard.locateur.bioPh}
                className="sm:col-span-2 px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
              />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-forest text-ivory text-xs font-semibold">
              {t.dashboard.locateur.addAnimal}
            </button>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(animalsQuery.data?.animals || []).map((ani) => {
              const isArch = Boolean(ani.archived);
              return (
                <div key={String(ani.id)} className="p-4 rounded-2xl bg-offwhite border border-forest/12 space-y-3">
                  <div className="flex items-center gap-3">
                    <MediaImage
                      src={String(ani.photo_url)}
                      alt={String(ani.name)}
                      className="w-16 h-16 rounded-xl object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <h4 className="font-serif text-xl text-forest truncate">{String(ani.name)}</h4>
                      <div className="text-xs text-charcoal/70">
                        {String(ani.species)} · {String(ani.breed)} · {String(ani.age_years)} {t.common.yrs}
                      </div>
                      <div className="text-[11px] font-mono text-forest/70 truncate">
                        {String(ani.establishment_name)}
                      </div>
                    </div>
                  </div>
                  <p className="text-xs text-charcoal/80 line-clamp-2">{String(ani.bio)}</p>
                  <div className="pt-2 border-t border-forest/10 flex items-center justify-between gap-2">
                    <select
                      value={String(ani.welfare_status)}
                      onChange={(e) => void handleAnimalWelfare(String(ani.id), e.target.value)}
                      className="px-2.5 py-1.5 rounded-lg border border-forest/20 bg-white text-xs font-medium text-forest"
                    >
                      <option value="AVAILABLE">{trStatus('AVAILABLE')}</option>
                      <option value="RESTING">{trStatus('RESTING')}</option>
                      <option value="MEDICAL_HOLD">{trStatus('MEDICAL_HOLD')}</option>
                      <option value="RESTRICTED">{trStatus('RESTRICTED')}</option>
                      <option value="RETIRED">{trStatus('RETIRED')}</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => void handleArchiveAnimal(String(ani.id))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-forest/15 text-xs text-charcoal/75 hover:bg-sand/50"
                    >
                      <Archive className="w-3.5 h-3.5" />
                      <span>{isArch ? t.common.restore : t.common.archive}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'experiences' && (
        <div className="space-y-8">
          <form onSubmit={handleCreateExp} className="p-6 rounded-2xl bg-offwhite border border-forest/12 space-y-4">
            <h2 className="font-serif text-xl text-forest">{t.dashboard.locateur.createExp}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                required
                value={newExp.title}
                onChange={(e) => setNewExp((p) => ({ ...p, title: e.target.value }))}
                placeholder={t.dashboard.locateur.expTitlePh}
                className="sm:col-span-2 px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
              />
              <select
                value={newExp.category}
                onChange={(e) => setNewExp((p) => ({ ...p, category: e.target.value }))}
                className="px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
              >
                <option value="Equestrian Rides">{trCategory('Equestrian Rides')}</option>
                <option value="Horseback Trails">{trCategory('Horseback Trails')}</option>
                <option value="Pony Discovery">{trCategory('Pony Discovery')}</option>
                <option value="Alpaca Encounters">{trCategory('Alpaca Encounters')}</option>
                <option value="Pedagogical Farms">{trCategory('Pedagogical Farms')}</option>
                <option value="Educational Activities">{trCategory('Educational Activities')}</option>
              </select>
              <input
                type="number"
                required
                min={10}
                value={newExp.priceEuros}
                onChange={(e) => setNewExp((p) => ({ ...p, priceEuros: Number(e.target.value) }))}
                placeholder="Prix EUR"
                className="px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm font-mono"
              />
            </div>
            <input
              type="text"
              required
              minLength={10}
              value={newExp.shortSummary}
              onChange={(e) => setNewExp((p) => ({ ...p, shortSummary: e.target.value }))}
              placeholder={t.dashboard.locateur.summaryPh}
              className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
            />
            <textarea
              rows={2}
              required
              minLength={20}
              value={newExp.description}
              onChange={(e) => setNewExp((p) => ({ ...p, description: e.target.value }))}
              placeholder={t.dashboard.locateur.descPh}
              className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
            />
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-forest text-ivory text-xs font-semibold">
              {t.dashboard.locateur.publishExp}
            </button>
          </form>

          <div className="space-y-3">
            <h2 className="font-serif text-2xl text-forest">{t.dashboard.locateur.yourExps}</h2>
            {experiences.map((exp) => (
              <div
                key={String(exp.id)}
                className="p-4 rounded-xl bg-offwhite border border-forest/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <MediaImage
                    src={String(exp.cover_url)}
                    alt={String(exp.title)}
                    className="w-20 h-14 rounded-lg object-cover shrink-0"
                  />
                  <div>
                    <div className="font-serif text-lg text-forest">{String(exp.title)}</div>
                    <div className="text-xs font-mono text-charcoal/70">
                      {trCategory(String(exp.category))} · {formatEuro(Number(exp.price_cents), lang)} ·{' '}
                      {trStatus(String(exp.status))}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void handleToggleExp(String(exp.id))}
                  className="px-3.5 py-2 rounded-lg border border-forest/20 bg-white text-xs font-medium text-forest hover:bg-sand/50 shrink-0"
                >
                  {exp.status === 'PUBLISHED' ? t.dashboard.locateur.pauseBtn : t.dashboard.locateur.activateBtn}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'calendar' && (
        <div className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <h2 className="font-serif text-2xl text-forest">{t.dashboard.locateur.calendarTitle}</h2>
            <select
              value={slotFilterExp}
              onChange={(e) => setSlotFilterExp(e.target.value)}
              className="px-3.5 py-2 rounded-lg border border-forest/20 bg-offwhite text-sm text-forest"
            >
              <option value="">{t.common.viewAll}</option>
              {experiences.map((e) => (
                <option key={String(e.id)} value={String(e.id)}>
                  {String(e.title)}
                </option>
              ))}
            </select>
          </div>

          <form onSubmit={handleAddSlot} className="p-5 rounded-2xl bg-offwhite border border-forest/12 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold text-forest mb-1">{t.dashboard.tabs.experiences}</label>
              <select
                value={newSlot.experienceId || slotFilterExp || defaultExpId}
                onChange={(e) => setNewSlot((s) => ({ ...s, experienceId: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
              >
                {experiences.map((e) => (
                  <option key={String(e.id)} value={String(e.id)}>
                    {String(e.title)}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-forest mb-1">Date</label>
              <input
                type="date"
                required
                value={newSlot.dateIso}
                onChange={(e) => setNewSlot((s) => ({ ...s, dateIso: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-forest mb-1">Heure</label>
              <input
                type="time"
                required
                value={newSlot.slotTime}
                onChange={(e) => setNewSlot((s) => ({ ...s, slotTime: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm font-mono"
              />
            </div>
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-forest mb-1">Places</label>
              <input
                type="number"
                required
                min={1}
                max={30}
                value={newSlot.capacity}
                onChange={(e) => setNewSlot((s) => ({ ...s, capacity: Number(e.target.value) }))}
                className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm font-mono"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full py-2.5 px-3 rounded-lg bg-forest text-ivory text-xs font-semibold flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.common.save}</span>
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(calendarQuery.data?.slots || []).map((slot) => {
              const sid = String(slot.id);
              const blocked = Boolean(slot.blocked_reason);
              return (
                <div
                  key={sid}
                  className={`p-4 rounded-xl border space-y-2.5 ${
                    blocked ? 'bg-amber-50/70 border-amber-200' : 'bg-offwhite border-forest/12'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-mono font-semibold text-forest">
                        {formatDateLocalized(String(slot.date_iso), lang)} · {String(slot.slot_time)}
                      </div>
                      <div className="text-sm font-serif text-forest mt-0.5">
                        {String(slot.experience_title)}
                      </div>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-charcoal/75">
                      {String(slot.booked_count)} / {String(slot.capacity)} réservées
                    </span>
                  </div>

                  {blocked && (
                    <div className="text-xs text-amber-900 font-medium">
                      {t.detail.blocked}: {String(slot.blocked_reason)}
                    </div>
                  )}

                  <div className="flex items-center gap-2 pt-1">
                    {!blocked && (
                      <input
                        type="text"
                        value={blockReasonMap[sid] || ''}
                        onChange={(e) =>
                          setBlockReasonMap((m) => ({ ...m, [sid]: e.target.value }))
                        }
                        placeholder={t.dashboard.locateur.blockReasonPh}
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-forest/15 bg-white text-xs"
                      />
                    )}
                    <button
                      type="button"
                      onClick={() => void handleToggleBlockSlot(sid, blocked)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 ${
                        blocked
                          ? 'bg-forest text-ivory'
                          : 'border border-amber-300 bg-white text-amber-900 hover:bg-amber-100'
                      }`}
                    >
                      {blocked ? t.dashboard.locateur.unblockSlotBtn : t.dashboard.locateur.blockSlotBtn}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {activeTab === 'bookings' && urlBookingId && detailBooking ? (
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => navigate('/dashboard/bookings')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.common.back}</span>
          </button>

          <div className="p-6 sm:p-8 rounded-2xl bg-offwhite border border-forest/12 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-forest/10">
              <div>
                <div className="text-xs font-mono text-charcoal/60">{String(detailBooking.reference_code)}</div>
                <h2 className="font-serif text-3xl text-forest mt-1">{String(detailBooking.experience_title)}</h2>
                <p className="text-sm text-charcoal/75 mt-1">
                  {t.dashboard.locateur.guestLabel}: {String(detailBooking.customer_name)} (
                  {String(detailBooking.customer_email)})
                </p>
              </div>
              <div className="text-right">
                <div className="font-mono text-2xl font-semibold text-forest">
                  {formatEuro(Number(detailBooking.total_cents), lang)}
                </div>
                <div className="text-xs font-semibold text-amber mt-1">
                  {trStatus(String(detailBooking.status))}
                </div>
              </div>
            </div>

            <div className="text-sm space-y-1">
              <div className="font-mono">
                {formatDateLocalized(String(detailBooking.date_iso), lang)} · {String(detailBooking.slot_time)} ·{' '}
                {String(detailBooking.participants_count)} {t.common.guestsCount}
              </div>
              {Boolean(detailBooking.customer_notes) && (
                <p className="text-xs text-charcoal/75 pt-2">Notes: {String(detailBooking.customer_notes)}</p>
              )}
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {detailBooking.status === 'PENDING' && (
                <button
                  type="button"
                  onClick={() => void handleBookingAction(String(detailBooking.id), 'CONFIRM')}
                  className="px-4 py-2 rounded-lg bg-forest text-ivory text-xs font-semibold"
                >
                  {t.dashboard.locateur.confirmBtn}
                </button>
              )}
              {['CONFIRMED', 'PAID'].includes(String(detailBooking.status)) && (
                <button
                  type="button"
                  onClick={() => void handleBookingAction(String(detailBooking.id), 'COMPLETE')}
                  className="px-4 py-2 rounded-lg bg-leaf text-ivory text-xs font-semibold"
                >
                  {t.dashboard.locateur.markCompleted}
                </button>
              )}
              {['PENDING', 'CONFIRMED', 'PAID'].includes(String(detailBooking.status)) && (
                <button
                  type="button"
                  onClick={() =>
                    setRejectState({ id: String(detailBooking.id), reason: '' })
                  }
                  className="px-4 py-2 rounded-lg border border-red-200 bg-red-50 text-red-800 text-xs font-medium"
                >
                  {t.dashboard.locateur.rejectBtn}
                </button>
              )}
            </div>
          </div>
        </div>
      ) : activeTab === 'bookings' ? (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h2 className="font-serif text-2xl text-forest">{t.dashboard.locateur.bookingsTitle}</h2>
            <span className="text-xs font-mono text-forest/70">{t.dashboard.locateur.atomicLock}</span>
          </div>

          {(bookingsQuery.data?.bookings || []).map((b) => {
            const bid = String(b.id);
            const st = String(b.status);
            return (
              <div key={bid} className="p-5 rounded-2xl bg-offwhite border border-forest/12 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono text-charcoal/60">
                      {String(b.reference_code)} · {trStatus(st)}
                    </div>
                    <h3 className="font-serif text-xl text-forest">{String(b.experience_title)}</h3>
                    <div className="text-xs text-charcoal/75">
                      {t.dashboard.locateur.guestLabel}: {String(b.customer_name)} ·{' '}
                      {formatDateLocalized(String(b.date_iso), lang)} · {String(b.slot_time)} ·{' '}
                      {String(b.participants_count)} {t.common.guestsCount}
                    </div>
                  </div>
                  <div className="text-right font-mono font-semibold text-forest">
                    {formatEuro(Number(b.total_cents), lang)}
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-forest/10">
                  <Link
                    to={`/dashboard/bookings/${bid}`}
                    className="px-3 py-1.5 rounded-lg border border-forest/20 bg-white text-xs font-medium text-forest"
                  >
                    {t.dashboard.locateur.viewBooking}
                  </Link>
                  {st === 'PENDING' && (
                    <button
                      type="button"
                      onClick={() => void handleBookingAction(bid, 'CONFIRM')}
                      className="px-3 py-1.5 rounded-lg bg-forest text-ivory text-xs font-semibold"
                    >
                      {t.dashboard.locateur.confirmBtn}
                    </button>
                  )}
                  {['CONFIRMED', 'PAID'].includes(st) && (
                    <button
                      type="button"
                      onClick={() => void handleBookingAction(bid, 'COMPLETE')}
                      className="px-3 py-1.5 rounded-lg bg-leaf text-ivory text-xs font-semibold"
                    >
                      {t.dashboard.locateur.markCompleted}
                    </button>
                  )}
                  {['PENDING', 'CONFIRMED', 'PAID'].includes(st) && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setRescheduleState({
                            id: bid,
                            dateIso: String(b.date_iso),
                            slotTime: String(b.slot_time),
                          })
                        }
                        className="px-3 py-1.5 rounded-lg border border-forest/20 text-xs font-medium text-forest"
                      >
                        {t.dashboard.locateur.rescheduleBtn}
                      </button>
                      <button
                        type="button"
                        onClick={() => setRejectState({ id: bid, reason: '' })}
                        className="px-3 py-1.5 rounded-lg border border-red-200 bg-red-50 text-red-800 text-xs font-medium"
                      >
                        {t.dashboard.locateur.rejectBtn}
                      </button>
                    </>
                  )}
                </div>

                {rejectState?.id === bid && (
                  <div className="flex gap-2 pt-2">
                    <input
                      type="text"
                      value={rejectState.reason}
                      onChange={(e) => setRejectState({ id: bid, reason: e.target.value })}
                      placeholder={t.dashboard.locateur.rejectPh}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-red-200 bg-white text-xs"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void handleBookingAction(bid, 'REJECT', { reason: rejectState.reason })
                      }
                      className="px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-semibold"
                    >
                      {t.dashboard.locateur.confirmReject}
                    </button>
                  </div>
                )}

                {rescheduleState?.id === bid && (
                  <div className="flex flex-wrap gap-2 pt-2">
                    <input
                      type="date"
                      value={rescheduleState.dateIso}
                      onChange={(e) =>
                        setRescheduleState((s) => (s ? { ...s, dateIso: e.target.value } : s))
                      }
                      className="px-3 py-1.5 rounded-lg border border-forest/20 bg-white text-xs"
                    />
                    <input
                      type="time"
                      value={rescheduleState.slotTime}
                      onChange={(e) =>
                        setRescheduleState((s) => (s ? { ...s, slotTime: e.target.value } : s))
                      }
                      className="px-3 py-1.5 rounded-lg border border-forest/20 bg-white text-xs font-mono"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void handleBookingAction(bid, 'RESCHEDULE', {
                          newDateIso: rescheduleState.dateIso,
                          newSlotTime: rescheduleState.slotTime,
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-forest text-ivory text-xs font-semibold"
                    >
                      {t.dashboard.locateur.applyMove}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : null}

      {activeTab === 'reviews' && (
        <div className="space-y-4">
          <h2 className="font-serif text-2xl text-forest">{t.dashboard.locateur.reviewsTitle}</h2>
          {(reviewsQuery.data?.reviews || []).length === 0 ? (
            <div className="p-8 rounded-2xl bg-offwhite border border-forest/10 text-center text-sm text-charcoal/70">
              {t.dashboard.locateur.noReviewsYet}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {reviewsQuery.data!.reviews.map((rev) => (
                <div key={String(rev.id)} className="p-5 rounded-2xl bg-offwhite border border-forest/12 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-forest">{String(rev.customer_name)}</span>
                    <span className="font-mono text-gold font-semibold">★ {String(rev.rating)}.0 / 5.0</span>
                  </div>
                  <h3 className="font-serif text-lg text-forest">{String(rev.title)}</h3>
                  <p className="text-sm text-charcoal/80">{String(rev.comment)}</p>
                  <div className="text-xs text-charcoal/60 pt-1">
                    {String(rev.experience_title)} · {String(rev.establishment_name)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'notifications' && <NotificationsView />}

      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleSaveProfile} className="p-6 rounded-2xl bg-offwhite border border-forest/12 space-y-4">
            <h2 className="font-serif text-xl text-forest">{t.dashboard.client.personalInfo}</h2>
            <input
              type="text"
              required
              value={profileForm.name}
              onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
              placeholder={t.dashboard.client.fullName}
              className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
            />
            <input
              type="tel"
              value={profileForm.phone}
              onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
              placeholder={t.dashboard.client.phone}
              className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
            />
            <button type="submit" className="px-4 py-2.5 rounded-lg bg-forest text-ivory text-xs font-semibold">
              {t.dashboard.client.saveProfile}
            </button>
          </form>

          <form onSubmit={handleUpdatePassword} className="p-6 rounded-2xl bg-offwhite border border-forest/12 space-y-4">
            <h2 className="font-serif text-xl text-forest">{t.dashboard.client.securitySettings}</h2>
            <input
              type="password"
              required
              value={pwdForm.currentPassword}
              onChange={(e) => setPwdForm((p) => ({ ...p, currentPassword: e.target.value }))}
              placeholder={t.dashboard.client.currentPwd}
              className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
            />
            <input
              type="password"
              required
              minLength={8}
              value={pwdForm.newPassword}
              onChange={(e) => setPwdForm((p) => ({ ...p, newPassword: e.target.value }))}
              placeholder={t.dashboard.client.newPwd}
              className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
            />
            <button type="submit" className="px-4 py-2.5 rounded-lg bg-forest text-ivory text-xs font-semibold">
              {t.dashboard.client.updatePwd}
            </button>
          </form>
        </div>
      )}

      {activeTab === 'settings' && (
        <div className="space-y-6 max-w-2xl">
          <div className="p-6 sm:p-8 rounded-2xl bg-offwhite border border-forest/12 space-y-5">
            <h2 className="font-serif text-2xl text-forest">{t.dashboard.client.prefsTitle}</h2>
            <div className="flex items-center justify-between gap-4 py-3 border-b border-forest/10">
              <span className="text-sm font-medium text-forest">
                {lang === 'fr' ? 'Langue préférée' : 'Preferred Language'}
              </span>
              <LanguageDropdown variant="light" />
            </div>
            <div className="flex items-center justify-between gap-4 pt-1">
              <span className="text-sm text-charcoal/80">
                {lang === 'fr' ? 'Guide numéroté Locateur (01 / 05)' : 'Locateur Onboarding Guide (01 / 05)'}
              </span>
              <button
                type="button"
                onClick={onRelaunchGuide}
                data-testid="relaunch-guide-btn"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-forest text-ivory text-xs font-semibold hover:bg-deep transition"
              >
                <Compass className="w-4 h-4 text-gold" />
                <span>{t.guide.relaunchBtn}</span>
              </button>
            </div>
          </div>

          <div className="p-6 sm:p-8 rounded-2xl bg-offwhite border border-forest/12 space-y-4">
            <h2 className="font-serif text-2xl text-forest">{t.dashboard.locateur.finLedger}</h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="text-xs text-charcoal/65">{t.dashboard.locateur.grossVol}</div>
                <div className="font-mono text-xl font-semibold text-forest">
                  {formatEuro(m?.grossRevenueCents || 0, lang)}
                </div>
              </div>
              <div>
                <div className="text-xs text-charcoal/65">{t.dashboard.locateur.netPayouts}</div>
                <div className="font-mono text-xl font-semibold text-leaf">
                  {formatEuro(m?.netRevenueCents || 0, lang)}
                </div>
              </div>
            </div>
            <a
              href="/api/locateur/finance/export.csv"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-forest/20 bg-white text-xs font-semibold text-forest hover:bg-sand/50"
            >
              <Download className="w-4 h-4" />
              <span>{t.dashboard.locateur.exportCsv}</span>
            </a>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
