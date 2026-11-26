import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Bell,
  Calendar,
  Compass,
  Heart,
  LayoutDashboard,
  MessageSquare,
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

interface ClientOverview {
  bookings: {
    id: string;
    reference_code: string;
    experience_id: string;
    experience_title: string;
    experience_slug: string;
    cover_url: string;
    duration_minutes: number;
    establishment_name: string;
    establishment_slug: string;
    location_city: string;
    date_iso: string;
    slot_time: string;
    participants_count: number;
    participants_json: string;
    total_cents: number;
    status: string;
    payment_status: string;
    payment_mode: string;
    customer_notes: string;
    rejection_reason: string | null;
    review_id: string | null;
  }[];
  favorites: {
    id: string;
    slug: string;
    title: string;
    category: string;
    species: string;
    price_cents: number;
    duration_minutes: number;
    cover_url: string;
    establishment_name: string;
    location_city: string;
  }[];
  payments: {
    id: string;
    booking_id: string;
    reference_code: string;
    experience_title: string;
    amount_cents: number;
    status: string;
    provider: string;
    created_at: string;
  }[];
  reviews: {
    id: string;
    booking_id: string;
    rating: number;
    title: string;
    comment: string;
    experience_title: string;
    created_at: string;
  }[];
  messages: {
    id: string;
    booking_id: string | null;
    sender_name: string;
    sender_role: string;
    body: string;
    created_at: string;
  }[];
}

export default function ClientDashboard({ onRelaunchGuide }: { onRelaunchGuide: () => void }) {
  const { user, refreshUser } = useAuth();
  const { lang, t, trCategory, trStatus, trRole, translateError } = useI18n();
  const location = useLocation();
  const navigate = useNavigate();

  // Derive tab + bookingId from URL
  const pathParts = location.pathname.replace(/^\/dashboard\/?/, '').split('/').filter(Boolean);
  const urlTab = pathParts[0] || 'overview';
  const urlBookingId = urlTab === 'bookings' ? pathParts[1] || '' : '';

  const validTabs = ['overview', 'bookings', 'favorites', 'notifications', 'profile', 'settings'];
  const activeTab = validTabs.includes(urlTab) ? urlTab : 'overview';

  const handleTabChange = (tabId: string) => {
    navigate(tabId === 'overview' ? '/dashboard' : `/dashboard/${tabId}`);
  };

  const [msgText, setMsgText] = useState('');
  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [profileForm, setProfileForm] = useState({ name: user?.name || '', phone: user?.phone || '' });
  const [pwdForm, setPwdForm] = useState({ currentPassword: '', newPassword: '' });
  const [feedback, setFeedback] = useState<{ ok?: string; err?: string }>({});

  useEffect(() => {
    if (user) {
      setProfileForm({ name: user.name, phone: user.phone || '' });
    }
  }, [user?.id, user?.name, user?.phone]);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['client-overview', user?.id],
    queryFn: () => apiFetch<ClientOverview>('/api/client/overview'),
  });

  const { data: bookingDetailData, refetch: refetchDetail } = useQuery({
    queryKey: ['client-booking-detail', urlBookingId],
    queryFn: () =>
      apiFetch<{
        booking: ClientOverview['bookings'][number] & {
          safety_requirements?: string;
          participation_conditions?: string;
          welfare_notes?: string;
          address?: string;
          contact_email?: string;
          contact_phone?: string;
        };
      }>(`/api/client/bookings/${urlBookingId}`),
    enabled: Boolean(urlBookingId),
  });

  const notify = (ok?: string, err?: string) => {
    setFeedback({ ok, err: err ? translateError(err) : undefined });
  };

  const handleCancelBooking = async (bookingId: string) => {
    try {
      await apiFetch(`/api/bookings/${bookingId}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: t.dashboard.client.cancelReasonDefault }),
      });
      notify(lang === 'fr' ? 'Réservation annulée et places libérées.' : 'Booking cancelled and capacity released.');
      await refetch();
      if (urlBookingId) await refetchDetail();
    } catch (e) {
      notify(undefined, e instanceof Error ? e.message : 'Erreur');
    }
  };

  const handleSendMessage = async (e: React.FormEvent, bookingId: string) => {
    e.preventDefault();
    if (!msgText.trim()) return;
    try {
      await apiFetch('/api/client/messages', {
        method: 'POST',
        body: JSON.stringify({ bookingId, body: msgText.trim() }),
      });
      setMsgText('');
      notify(lang === 'fr' ? 'Message envoyé à l’hôte.' : 'Message sent to sanctuary host.');
      await refetch();
    } catch (err) {
      notify(undefined, err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent, bookingId: string) => {
    e.preventDefault();
    try {
      await apiFetch(`/api/bookings/${bookingId}/review`, {
        method: 'POST',
        body: JSON.stringify(reviewForm),
      });
      setReviewForm({ rating: 5, title: '', comment: '' });
      notify(lang === 'fr' ? 'Merci ! Votre avis vérifié est publié.' : 'Verified review published.');
      await refetch();
      if (urlBookingId) await refetchDetail();
    } catch (err) {
      notify(undefined, err instanceof Error ? err.message : 'Erreur');
    }
  };

  const handleRemoveFavorite = async (expId: string) => {
    await apiFetch(`/api/client/favorites/${expId}`, { method: 'POST' });
    await refetch();
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify(profileForm),
      });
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

  const tabs: NavTab[] = [
    { id: 'overview', label: t.dashboard.tabs.overview, icon: LayoutDashboard },
    { id: 'bookings', label: t.dashboard.tabs.bookings, icon: Calendar, badge: data?.bookings.length },
    { id: 'favorites', label: t.dashboard.tabs.favorites, icon: Heart, badge: data?.favorites.length },
    { id: 'notifications', label: t.dashboard.tabs.notifications, icon: Bell },
    { id: 'profile', label: t.dashboard.tabs.profile, icon: UserIcon },
    { id: 'settings', label: t.dashboard.tabs.settings, icon: Settings },
  ];

  const bookings = data?.bookings || [];
  const upcoming = bookings.filter((b) => ['PENDING', 'CONFIRMED', 'PAID'].includes(b.status));
  const completedCount = bookings.filter((b) => b.status === 'COMPLETED').length;

  const detailBooking = bookingDetailData?.booking;

  return (
    <DashboardLayout
      title={t.dashboard.clientTitle}
      subtitle={t.dashboard.clientSub}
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

      {isLoading ? (
        <div className="h-64 rounded-2xl bg-sand/60 animate-pulse" />
      ) : activeTab === 'overview' ? (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="p-5 rounded-2xl bg-offwhite border border-forest/10">
              <div className="text-xs text-charcoal/65">{t.dashboard.client.upcomingCount}</div>
              <div className="font-mono text-3xl font-semibold text-forest mt-1 tabular-nums">
                {upcoming.length}
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-offwhite border border-forest/10">
              <div className="text-xs text-charcoal/65">{t.dashboard.client.completedCount}</div>
              <div className="font-mono text-3xl font-semibold text-forest mt-1 tabular-nums">
                {completedCount}
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-offwhite border border-forest/10">
              <div className="text-xs text-charcoal/65">{t.dashboard.client.savedCount}</div>
              <div className="font-mono text-3xl font-semibold text-forest mt-1 tabular-nums">
                {data?.favorites.length || 0}
              </div>
            </div>
            <div className="p-5 rounded-2xl bg-offwhite border border-forest/10">
              <div className="text-xs text-charcoal/65">{t.dashboard.client.reviewsCount}</div>
              <div className="font-mono text-3xl font-semibold text-forest mt-1 tabular-nums">
                {data?.reviews.length || 0}
              </div>
            </div>
          </div>

          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl text-forest">{t.dashboard.client.upcomingTitle}</h2>
              <Link to="/experiences" className="text-xs font-semibold text-forest hover:underline">
                {t.dashboard.client.browseNew} →
              </Link>
            </div>
            {upcoming.length === 0 ? (
              <div className="p-8 rounded-2xl bg-offwhite border border-forest/10 text-center text-sm text-charcoal/70">
                {t.dashboard.client.noUpcoming}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {upcoming.map((b) => (
                  <div key={b.id} className="p-5 rounded-2xl bg-offwhite border border-forest/10 space-y-3">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-charcoal/65">{b.reference_code}</span>
                      <span className="font-semibold text-forest">{trStatus(b.status)}</span>
                    </div>
                    <h3 className="font-serif text-xl text-forest">{b.experience_title}</h3>
                    <div className="text-xs text-charcoal/75">
                      {b.establishment_name} · {formatDateLocalized(b.date_iso, lang)} {t.dashboard.client.atTime}{' '}
                      {b.slot_time} · {b.participants_count} {t.common.guestsCount}
                    </div>
                    <div className="pt-2 flex items-center justify-between">
                      <span className="font-mono font-semibold text-sm text-forest">
                        {formatEuro(b.total_cents, lang)}
                      </span>
                      <Link
                        to={`/dashboard/bookings/${b.id}`}
                        className="px-3.5 py-1.5 rounded-lg bg-forest text-ivory text-xs font-medium hover:bg-deep transition"
                      >
                        {t.dashboard.client.viewDetail}
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : activeTab === 'bookings' && urlBookingId && detailBooking ? (
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => navigate('/dashboard/bookings')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-forest hover:underline"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.common.back}</span>
          </button>

          <div className="p-6 sm:p-8 rounded-2xl bg-offwhite border border-forest/12 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-forest/10">
              <div>
                <div className="text-xs font-mono text-charcoal/60">{detailBooking.reference_code}</div>
                <h2 className="font-serif text-3xl text-forest mt-1">{detailBooking.experience_title}</h2>
                <p className="text-sm text-charcoal/75 mt-1">
                  {detailBooking.establishment_name} ({detailBooking.location_city}) ·{' '}
                  {formatDateLocalized(detailBooking.date_iso, lang)} · {detailBooking.slot_time}
                </p>
              </div>
              <div className="text-right">
                <div className="font-mono text-2xl font-semibold text-forest">
                  {formatEuro(detailBooking.total_cents, lang)}
                </div>
                <div className="text-xs font-semibold text-amber mt-1">
                  {trStatus(detailBooking.status)} · {trStatus(detailBooking.payment_status)}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              <div className="space-y-2">
                <h3 className="font-serif text-lg text-forest">{t.dashboard.client.participantsList}</h3>
                <ul className="space-y-1 text-xs text-charcoal/80">
                  {(() => {
                    try {
                      const list = JSON.parse(detailBooking.participants_json || '[]') as {
                        name: string;
                        age: number;
                      }[];
                      return list.map((p, idx) => (
                        <li key={idx} className="font-mono">
                          • {p.name} ({p.age} {t.common.yrs})
                        </li>
                      ));
                    } catch {
                      return null;
                    }
                  })()}
                </ul>
              </div>

              <div className="space-y-2 text-xs text-charcoal/80">
                <h3 className="font-serif text-lg text-forest">{t.detail.safetyTitle}</h3>
                {detailBooking.safety_requirements && <p>{detailBooking.safety_requirements}</p>}
                {detailBooking.contact_email && (
                  <p className="font-mono text-forest pt-1">
                    {detailBooking.contact_email} · {detailBooking.contact_phone}
                  </p>
                )}
              </div>
            </div>

            {['PENDING', 'CONFIRMED'].includes(detailBooking.status) &&
              detailBooking.payment_status === 'UNPAID' && (
                <div className="p-3.5 rounded-xl bg-sand/70 border border-forest/15 text-xs text-forest">
                  {t.dashboard.client.stripeLockedNotice}
                </div>
              )}

            <div className="flex flex-wrap gap-2.5 pt-2">
              {['PENDING', 'CONFIRMED', 'PAID'].includes(detailBooking.status) && (
                <button
                  type="button"
                  onClick={() => void handleCancelBooking(detailBooking.id)}
                  className="px-4 py-2 rounded-lg border border-red-200 bg-red-50 text-red-800 text-xs font-medium"
                >
                  {t.common.cancel}
                </button>
              )}
            </div>

            {/* Host Messaging */}
            <div className="pt-6 border-t border-forest/10 space-y-4">
              <h3 className="font-serif text-xl text-forest flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                <span>{t.dashboard.client.messagesTitle}</span>
              </h3>
              <div className="space-y-2">
                {(data?.messages || [])
                  .filter((m) => m.booking_id === detailBooking.id)
                  .map((m) => (
                    <div key={m.id} className="p-3 rounded-xl bg-ivory border border-forest/10 text-xs">
                      <span className="font-semibold text-forest">
                        {m.sender_name} ({trRole(m.sender_role)}):{' '}
                      </span>
                      <span>{m.body}</span>
                    </div>
                  ))}
              </div>
              <form
                onSubmit={(e) => void handleSendMessage(e, detailBooking.id)}
                className="flex gap-2"
              >
                <input
                  type="text"
                  required
                  value={msgText}
                  onChange={(e) => setMsgText(e.target.value)}
                  placeholder={t.dashboard.client.msgPlaceholder}
                  className="flex-1 px-3.5 py-2 rounded-lg border border-forest/20 bg-white text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-forest text-ivory text-xs font-medium"
                >
                  {t.common.send}
                </button>
              </form>
            </div>

            {/* Review form for COMPLETED bookings without review */}
            {detailBooking.status === 'COMPLETED' && !detailBooking.review_id && (
              <form
                onSubmit={(e) => void handleReviewSubmit(e, detailBooking.id)}
                className="p-5 rounded-xl bg-ivory border border-forest/15 space-y-3"
              >
                <h3 className="font-serif text-lg text-forest">{t.dashboard.client.leaveReview}</h3>
                <div className="flex items-center gap-2 text-xs">
                  <span>{t.dashboard.client.ratingLabel}</span>
                  {[1, 2, 3, 4, 5].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setReviewForm((f) => ({ ...f, rating: r }))}
                      className={`p-1 ${reviewForm.rating >= r ? 'text-gold' : 'text-charcoal/25'}`}
                    >
                      <Star className="w-4 h-4 fill-current" />
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  required
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder={t.dashboard.client.reviewTitlePh}
                  className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-xs"
                />
                <textarea
                  rows={2}
                  required
                  minLength={10}
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
                  placeholder={t.dashboard.client.reviewCommentPh}
                  className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-xs"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-forest text-ivory text-xs font-medium"
                >
                  {t.dashboard.client.publishReview}
                </button>
              </form>
            )}
          </div>
        </div>
      ) : activeTab === 'bookings' ? (
        <div className="space-y-4">
          <h2 className="font-serif text-2xl text-forest">{t.dashboard.client.allBookingsTitle}</h2>
          {bookings.map((b) => (
            <div key={b.id} className="p-5 rounded-2xl bg-offwhite border border-forest/12 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <MediaImage
                  src={b.cover_url}
                  alt={b.experience_title}
                  className="w-20 h-16 rounded-xl object-cover shrink-0"
                />
                <div>
                  <div className="text-xs font-mono text-charcoal/60">
                    {b.reference_code} · {trStatus(b.status)}
                  </div>
                  <h3 className="font-serif text-xl text-forest">{b.experience_title}</h3>
                  <p className="text-xs text-charcoal/70">
                    {b.establishment_name} · {formatDateLocalized(b.date_iso, lang)} · {b.slot_time}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="font-mono font-semibold text-forest">{formatEuro(b.total_cents, lang)}</span>
                <Link
                  to={`/dashboard/bookings/${b.id}`}
                  className="px-3.5 py-2 rounded-lg bg-forest text-ivory text-xs font-medium"
                >
                  {t.dashboard.client.viewDetail}
                </Link>
              </div>
            </div>
          ))}
        </div>
      ) : activeTab === 'favorites' ? (
        <div className="space-y-4">
          <h2 className="font-serif text-2xl text-forest">{t.dashboard.client.savedTitle}</h2>
          {(data?.favorites.length || 0) === 0 ? (
            <div className="p-8 rounded-2xl bg-offwhite border border-forest/10 text-center text-sm text-charcoal/70">
              {t.dashboard.client.noSaved}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {data!.favorites.map((fav) => (
                <div key={fav.id} className="p-4 rounded-2xl bg-offwhite border border-forest/12 space-y-3">
                  <MediaImage src={fav.cover_url} alt={fav.title} className="w-full h-40 rounded-xl object-cover" />
                  <div>
                    <div className="text-xs text-charcoal/60">{trCategory(fav.category)}</div>
                    <Link to={`/experiences/${fav.slug}`} className="font-serif text-lg text-forest hover:underline">
                      {fav.title}
                    </Link>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-2 border-t border-forest/10">
                    <span className="font-mono font-semibold text-forest">
                      {formatEuro(fav.price_cents, lang)}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleRemoveFavorite(fav.id)}
                      className="text-red-700 hover:underline"
                    >
                      {t.common.remove}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : activeTab === 'notifications' ? (
        <NotificationsView />
      ) : activeTab === 'profile' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleSaveProfile} className="p-6 rounded-2xl bg-offwhite border border-forest/12 space-y-4">
            <h2 className="font-serif text-xl text-forest">{t.dashboard.client.personalInfo}</h2>
            <div>
              <label className="block text-xs font-semibold text-forest mb-1">{t.dashboard.client.fullName}</label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) => setProfileForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-forest mb-1">{t.dashboard.client.phone}</label>
              <input
                type="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                className="w-full px-3 py-2 rounded-lg border border-forest/20 bg-white text-sm"
              />
            </div>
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
      ) : (
        <div className="max-w-xl p-6 sm:p-8 rounded-2xl bg-offwhite border border-forest/12 space-y-6">
          <h2 className="font-serif text-2xl text-forest">{t.dashboard.client.prefsTitle}</h2>
          <div className="flex items-center justify-between gap-4 py-3 border-b border-forest/10">
            <span className="text-sm font-medium text-forest">{lang === 'fr' ? 'Langue préférée' : 'Preferred Language'}</span>
            <LanguageDropdown variant="light" />
          </div>
          <div className="flex items-center justify-between gap-4 pt-1">
            <span className="text-sm text-charcoal/80">
              {lang === 'fr' ? 'Guide numéroté d’accueil (01 / 05)' : 'Numbered Welcome Guide (01 / 05)'}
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
      )}
    </DashboardLayout>
  );
}
