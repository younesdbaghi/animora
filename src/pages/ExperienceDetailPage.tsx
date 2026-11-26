import React, { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Heart,
  MapPin,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { AnimalPublic, AvailabilitySlot, formatDateLocalized, formatEuro } from '../types';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { MediaImage } from '../components/MediaImage';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

interface ExperienceDetailResponse {
  experience: {
    id: string;
    slug: string;
    title: string;
    category: string;
    species: string;
    shortSummary: string;
    description: string;
    durationMinutes: number;
    priceCents: number;
    maxParticipants: number;
    minAge: number;
    supervisionLevel: string;
    safetyRequirements: string;
    participationConditions: string;
    welfareNotes: string;
    coverUrl: string;
    gallery: string[];
    faq: { q: string; a: string }[];
    ratingAvg: number;
    reviewCount: number;
    isFavorite: boolean;
    allAnimalsBlocked: boolean;
    establishment: {
      id: string;
      name: string;
      slug: string;
      tagline: string;
      city: string;
      region: string;
      country: string;
      verified: boolean;
      welfareCharter: string;
      logoUrl: string;
    };
    animals: AnimalPublic[];
    availabilities: AvailabilitySlot[];
    reviews: {
      id: string;
      rating: number;
      title: string;
      comment: string;
      created_at: string;
      customer_name: string;
    }[];
  };
}

export default function ExperienceDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { user } = useAuth();
  const { lang, t, trCategory, trSpecies, trStatus, translateError } = useI18n();
  const navigate = useNavigate();

  const [selectedImage, setSelectedImage] = useState(0);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedSlot, setSelectedSlot] = useState('');
  const [participants, setParticipants] = useState([{ name: user?.name || '', age: 28 }]);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [customerNotes, setCustomerNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState('');
  const [bookingSuccess, setBookingSuccess] = useState<{
    id: string;
    referenceCode: string;
    notice: string;
  } | null>(null);

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['experience-detail', slug, user?.id],
    queryFn: () => apiFetch<ExperienceDetailResponse>(`/api/public/experiences/${slug}`),
    enabled: Boolean(slug),
  });

  const exp = data?.experience;

  const uniqueDates = useMemo(() => {
    if (!exp) return [];
    const seen = new Set<string>();
    return exp.availabilities
      .map((a) => a.dateIso)
      .filter((d) => {
        if (seen.has(d)) return false;
        seen.add(d);
        return true;
      });
  }, [exp]);

  const activeDate = selectedDate || uniqueDates[0] || '';
  const slotsForDate = useMemo(() => {
    if (!exp || !activeDate) return [];
    return exp.availabilities.filter((a) => a.dateIso === activeDate);
  }, [exp, activeDate]);

  const activeSlotObj = slotsForDate.find((s) => s.slotTime === selectedSlot) || slotsForDate[0];

  const handleParticipantCountChange = (count: number) => {
    const safeCount = Math.max(1, Math.min(exp?.maxParticipants || 6, count));
    setParticipants((prev) => {
      if (safeCount > prev.length) {
        const extra = Array.from({ length: safeCount - prev.length }, () => ({
          name: '',
          age: Math.max(exp?.minAge || 12, 18),
        }));
        return [...prev, ...extra];
      }
      return prev.slice(0, safeCount);
    });
  };

  const handleBookSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exp) return;
    if (!user) {
      navigate(`/login?redirect=/experiences/${exp.slug}`);
      return;
    }
    if (user.role !== 'CLIENT') {
      setBookingError(t.detail.locateurBookHint);
      return;
    }

    setBookingError('');
    setBookingSuccess(null);

    if (!activeDate || !activeSlotObj) {
      setBookingError(t.detail.errSelectSlot);
      return;
    }
    if (!acceptedTerms) {
      setBookingError(t.detail.errAcceptCharter);
      return;
    }
    if (participants.some((p) => p.name.trim().length < 2)) {
      setBookingError(t.detail.errParticipantNames);
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{
        booking: { id: string; reference_code: string };
        notice: string;
      }>('/api/bookings', {
        method: 'POST',
        body: JSON.stringify({
          experienceId: exp.id,
          dateIso: activeDate,
          slotTime: activeSlotObj.slotTime,
          participants,
          acceptedWelfareTerms: true,
          customerNotes,
        }),
      });
      setBookingSuccess({
        id: res.booking.id,
        referenceCode: res.booking.reference_code,
        notice: res.notice,
      });
      void refetch();
    } catch (err) {
      setBookingError(translateError(err instanceof Error ? err.message : t.detail.errBookingFailed));
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleFav = async () => {
    if (!exp) return;
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'CLIENT') return;
    await apiFetch(`/api/client/favorites/${exp.id}`, { method: 'POST' });
    void refetch();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-ivory">
        <Navbar />
        <main className="flex-1 max-w-7xl mx-auto px-6 pt-28 pb-20 w-full">
          <div className="h-[420px] rounded-2xl bg-sand animate-pulse" />
        </main>
        <Footer />
      </div>
    );
  }

  if (isError || !exp) {
    return (
      <div className="min-h-screen flex flex-col bg-ivory">
        <Navbar />
        <main className="flex-1 max-w-4xl mx-auto px-6 pt-32 pb-20 text-center space-y-4">
          <h1 className="font-serif text-3xl text-forest">{t.detail.notFound}</h1>
          <Link to="/experiences" className="inline-block px-5 py-2.5 rounded-lg bg-forest text-ivory text-sm">
            {t.detail.backCatalog}
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  const gallery = exp.gallery.length > 0 ? exp.gallery : [exp.coverUrl];

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-charcoal">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 w-full space-y-12">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-charcoal/65">
            <Link to="/experiences" className="hover:underline">
              {t.nav.experiences}
            </Link>
            <span>/</span>
            <span>{trCategory(exp.category)}</span>
            <span>/</span>
            <span className="text-forest font-medium">{exp.establishment.city}</span>
          </div>

          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-3xl">
              <h1 className="font-serif text-3xl sm:text-5xl text-forest leading-tight">
                {exp.title}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-sm text-charcoal/80">
                <Link
                  to={`/providers/${exp.establishment.slug}`}
                  className="inline-flex items-center gap-1.5 font-medium text-forest hover:underline"
                >
                  {exp.establishment.verified && <ShieldCheck className="w-4 h-4 text-leaf" />}
                  <span>{exp.establishment.name}</span>
                </Link>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {exp.establishment.city}, {exp.establishment.region}
                </span>
                {exp.reviewCount > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                      <Star className="w-3.5 h-3.5 fill-gold text-gold" />
                      {exp.ratingAvg.toFixed(1)} ({exp.reviewCount} {t.common.reviewsWord})
                    </span>
                  </>
                )}
              </div>
            </div>

            {(!user || user.role === 'CLIENT') && (
              <button
                type="button"
                onClick={handleToggleFav}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-forest/20 bg-offwhite text-sm font-medium text-forest hover:bg-sand/60 transition self-start"
              >
                <Heart className={`w-4 h-4 ${exp.isFavorite ? 'fill-amber text-amber' : ''}`} />
                <span>{exp.isFavorite ? t.detail.saved : t.detail.saveExp}</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 space-y-10">
            <div className="space-y-3">
              <div className="aspect-[16/10] rounded-2xl overflow-hidden border border-forest/10 bg-sand">
                <MediaImage
                  src={gallery[selectedImage] || exp.coverUrl}
                  alt={exp.title}
                  loading="eager"
                  className="w-full h-full object-cover"
                />
              </div>
              {gallery.length > 1 && (
                <div className="grid grid-cols-4 gap-3">
                  {gallery.map((img, i) => (
                    <button
                      key={`${img}-${i}`}
                      type="button"
                      onClick={() => setSelectedImage(i)}
                      className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition ${
                        selectedImage === i
                          ? 'border-forest'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <MediaImage src={img} alt={`${exp.title} ${i + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-y border-forest/10">
              <div>
                <div className="text-xs text-charcoal/60 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5" /> {t.detail.duration}
                </div>
                <div className="font-mono font-semibold text-forest mt-1 tabular-nums">{exp.durationMinutes} min</div>
              </div>
              <div>
                <div className="text-xs text-charcoal/60 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" /> {t.detail.groupCap}
                </div>
                <div className="font-semibold text-forest mt-1 tabular-nums">
                  {t.detail.maxGuests} {exp.maxParticipants} {t.detail.guestsWord}
                </div>
              </div>
              <div>
                <div className="text-xs text-charcoal/60">{t.detail.minAge}</div>
                <div className="font-semibold text-forest mt-1 tabular-nums">
                  {exp.minAge}
                  {t.detail.yearsPlus}
                </div>
              </div>
              <div>
                <div className="text-xs text-charcoal/60">{t.detail.species}</div>
                <div className="font-semibold text-forest mt-1">{trSpecies(exp.species)}</div>
              </div>
            </div>

            <section className="space-y-4">
              <h2 className="font-serif text-2xl text-forest">{t.detail.aboutTitle}</h2>
              <p className="text-base text-charcoal/85 leading-relaxed">{exp.description}</p>
            </section>

            <section className="p-6 rounded-2xl bg-offwhite border border-forest/10 space-y-5">
              <h2 className="font-serif text-2xl text-forest">{t.detail.safetyTitle}</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div className="space-y-1">
                  <div className="font-semibold text-forest">{t.detail.supervisionRatio}</div>
                  <p className="text-charcoal/75">{exp.supervisionLevel}</p>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-forest">{t.detail.safetyAttire}</div>
                  <p className="text-charcoal/75">{exp.safetyRequirements}</p>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-forest">{t.detail.participationCond}</div>
                  <p className="text-charcoal/75">{exp.participationConditions}</p>
                </div>
                <div className="space-y-1">
                  <div className="font-semibold text-forest">{t.detail.welfareProtocol}</div>
                  <p className="text-charcoal/75">{exp.welfareNotes}</p>
                </div>
              </div>
            </section>

            <section className="space-y-4">
              <h2 className="font-serif text-2xl text-forest">{t.detail.meetAnimals}</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {exp.animals.map((animal) => {
                  const isAvailable =
                    animal.welfareStatus === 'AVAILABLE' || animal.welfareStatus === 'RESTRICTED';
                  return (
                    <div key={animal.id} className="p-4 rounded-xl bg-offwhite border border-forest/10 space-y-3">
                      <div className="flex items-center gap-3">
                        <MediaImage
                          src={animal.photoUrl}
                          alt={animal.name}
                          className="w-14 h-14 rounded-lg object-cover shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-serif text-lg text-forest">{animal.name}</div>
                          <div className="text-xs text-charcoal/65">
                            {animal.breed} · {animal.ageYears} {t.common.yrs} · {animal.gender}
                          </div>
                        </div>
                      </div>
                      <p className="text-xs text-charcoal/80 leading-relaxed">{animal.bio}</p>
                      <div className="text-xs pt-2 border-t border-forest/10 flex items-center justify-between">
                        <span className={`font-medium ${isAvailable ? 'text-leaf' : 'text-amber'}`}>
                          {t.detail.welfareStatus}: {trStatus(animal.welfareStatus)}
                        </span>
                        {animal.maxRiderWeightKg && (
                          <span className="font-mono text-charcoal/60 tabular-nums">
                            Max {animal.maxRiderWeightKg} kg
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="p-6 rounded-2xl bg-forest text-ivory flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="text-xs text-gold font-semibold uppercase tracking-wider">{t.detail.hostedBy}</div>
                <h3 className="font-serif text-2xl">{exp.establishment.name}</h3>
                <p className="text-xs text-ivory/75 max-w-lg leading-relaxed">{exp.establishment.welfareCharter}</p>
              </div>
              <Link
                to={`/providers/${exp.establishment.slug}`}
                className="px-4 py-2.5 rounded-xl bg-gold text-deep text-xs font-semibold whitespace-nowrap shrink-0 hover:bg-gold/90 transition"
              >
                {t.detail.viewSanctuary}
              </Link>
            </section>

            <section className="space-y-4">
              <h2 className="font-serif text-2xl text-forest">
                {t.detail.guestReviews} ({exp.reviews.length})
              </h2>
              {exp.reviews.length === 0 ? (
                <p className="text-sm text-charcoal/65">{t.detail.noReviews}</p>
              ) : (
                <div className="space-y-4">
                  {exp.reviews.map((rev) => (
                    <div key={rev.id} className="p-5 rounded-xl bg-offwhite border border-forest/10 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-forest">{rev.customer_name}</span>
                        <span className="font-mono text-gold font-medium tabular-nums">
                          ★ {rev.rating}.0 / 5.0
                        </span>
                      </div>
                      <div className="font-serif text-base text-forest">{rev.title}</div>
                      <p className="text-sm text-charcoal/80">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {exp.faq.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-serif text-2xl text-forest">{t.detail.faqTitle}</h2>
                <div className="space-y-3">
                  {exp.faq.map((item, idx) => (
                    <details key={idx} className="p-4 rounded-xl bg-offwhite border border-forest/10">
                      <summary className="font-medium text-sm text-forest">{item.q}</summary>
                      <p className="mt-2 text-sm text-charcoal/75">{item.a}</p>
                    </details>
                  ))}
                </div>
              </section>
            )}
          </div>

          <aside className="lg:col-span-5 lg:sticky lg:top-24">
            <form
              onSubmit={handleBookSubmit}
              className="p-6 sm:p-8 rounded-2xl bg-offwhite border border-forest/15 shadow-sm space-y-6"
            >
              <div className="flex items-baseline justify-between pb-4 border-b border-forest/10">
                <div>
                  <span className="font-mono text-3xl font-semibold text-forest tabular-nums">
                    {formatEuro(exp.priceCents, lang)}
                  </span>
                  <span className="text-xs text-charcoal/65"> {t.detail.perParticipant}</span>
                </div>
                <span className="text-xs text-forest font-medium">
                  {t.detail.minAgeShort} {exp.minAge}+
                </span>
              </div>

              {exp.allAnimalsBlocked && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{t.detail.blockedAlert}</span>
                </div>
              )}

              {user?.role === 'LOCATEUR' && (
                <div className="p-3.5 rounded-xl bg-sand/70 border border-forest/15 text-xs text-forest">
                  {t.detail.locateurBookHint}
                </div>
              )}

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-forest">
                  <Calendar className="w-3.5 h-3.5 inline mr-1.5" />
                  {t.detail.selectDate}
                </label>
                <select
                  value={activeDate}
                  onChange={(e) => {
                    setSelectedDate(e.target.value);
                    setSelectedSlot('');
                  }}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-forest/20 text-sm bg-ivory/60 focus:outline-none focus:border-forest"
                >
                  {uniqueDates.map((d) => (
                    <option key={d} value={d}>
                      {formatDateLocalized(d, lang)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-forest">{t.detail.selectTime}</label>
                <div className="grid grid-cols-2 gap-2.5">
                  {slotsForDate.map((slot) => {
                    const isSelected = activeSlotObj?.id === slot.id;
                    const disabled = Boolean(slot.blockedReason) || slot.remaining < participants.length;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        disabled={disabled}
                        onClick={() => setSelectedSlot(slot.slotTime)}
                        className={`p-3 rounded-xl border text-left transition disabled:opacity-45 disabled:cursor-not-allowed ${
                          isSelected
                            ? 'border-forest bg-forest text-ivory'
                            : 'border-forest/15 bg-white text-forest hover:border-forest/40'
                        }`}
                      >
                        <div className="font-mono text-sm font-semibold tabular-nums">{slot.slotTime}</div>
                        <div className={`text-[11px] mt-0.5 tabular-nums ${isSelected ? 'text-gold' : 'text-charcoal/60'}`}>
                          {slot.blockedReason ? t.detail.blocked : `${slot.remaining} ${t.detail.spotsLeft}`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-forest">{t.detail.participants}</label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleParticipantCountChange(participants.length - 1)}
                      className="w-8 h-8 rounded-lg border border-forest/20 flex items-center justify-center text-sm font-semibold"
                    >
                      -
                    </button>
                    <span className="w-6 text-center text-sm font-mono font-semibold tabular-nums">
                      {participants.length}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleParticipantCountChange(participants.length + 1)}
                      className="w-8 h-8 rounded-lg border border-forest/20 flex items-center justify-center text-sm font-semibold"
                    >
                      +
                    </button>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {participants.map((p, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2">
                      <input
                        type="text"
                        required
                        value={p.name}
                        onChange={(e) => {
                          const val = e.target.value;
                          setParticipants((prev) => prev.map((item, i) => (i === idx ? { ...item, name: val } : item)));
                        }}
                        placeholder={`${t.detail.guestPrefix} ${idx + 1} · ${t.detail.guestFullName}`}
                        className="col-span-8 px-3 py-2 rounded-lg border border-forest/15 text-sm bg-white focus:outline-none focus:border-forest"
                      />
                      <input
                        type="number"
                        required
                        min={1}
                        max={110}
                        value={p.age}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setParticipants((prev) => prev.map((item, i) => (i === idx ? { ...item, age: val } : item)));
                        }}
                        placeholder={t.detail.agePlaceholder}
                        className="col-span-4 px-3 py-2 rounded-lg border border-forest/15 text-sm font-mono tabular-nums bg-white focus:outline-none focus:border-forest"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-forest mb-1.5">{t.detail.notesLabel}</label>
                <textarea
                  rows={2}
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  placeholder={t.detail.notesPlaceholder}
                  className="w-full px-3 py-2 rounded-lg border border-forest/15 text-sm bg-white focus:outline-none focus:border-forest"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-charcoal/80">
                <input
                  type="checkbox"
                  checked={acceptedTerms}
                  onChange={(e) => setAcceptedTerms(e.target.checked)}
                  className="mt-0.5 accent-forest"
                />
                <span>{t.detail.acceptCharter}</span>
              </label>

              <div className="pt-4 border-t border-forest/10 flex items-center justify-between text-sm">
                <span className="text-charcoal/75 tabular-nums">
                  {formatEuro(exp.priceCents, lang)} × {participants.length} {t.common.guestsCount}
                </span>
                <span className="font-mono text-xl font-semibold text-forest tabular-nums">
                  {formatEuro(exp.priceCents * participants.length, lang)}
                </span>
              </div>

              {bookingError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                  {bookingError}
                </div>
              )}

              {bookingSuccess && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 space-y-2">
                  <div className="flex items-center gap-2 font-semibold text-sm">
                    <CheckCircle2 className="w-4 h-4 text-leaf" />
                    <span>
                      {t.detail.reservationRequested} · {bookingSuccess.referenceCode}
                    </span>
                  </div>
                  <p className="text-xs text-emerald-900/80">{bookingSuccess.notice}</p>
                  <Link
                    to={`/dashboard/bookings/${bookingSuccess.id}`}
                    className="inline-block text-xs font-semibold text-forest underline pt-1"
                  >
                    {t.detail.manageWorkspace}
                  </Link>
                </div>
              )}

              <button
                type="submit"
                disabled={
                  submitting ||
                  exp.allAnimalsBlocked ||
                  !activeSlotObj ||
                  activeSlotObj.remaining < participants.length ||
                  user?.role === 'LOCATEUR'
                }
                className="w-full py-3.5 rounded-xl bg-forest text-ivory text-sm font-semibold hover:bg-deep transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? t.detail.reserving : user ? t.detail.bookNow : t.detail.signInToBook}
              </button>
            </form>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
