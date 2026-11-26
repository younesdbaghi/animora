import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  CheckCircle2,
  ChevronDown,
  HeartHandshake,
  MapPin,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { MediaImage } from '../components/MediaImage';
import { useI18n } from '../context/I18nContext';

export function ProvidersListPage() {
  const { t, trCategory } = useI18n();
  const { data, isLoading } = useQuery({
    queryKey: ['providers-directory'],
    queryFn: () =>
      apiFetch<{
        providers: {
          id: string;
          slug: string;
          name: string;
          tagline: string;
          category: string;
          city: string;
          region: string;
          coverUrl: string;
          verified: boolean;
          ratingAvg: number;
          reviewCount: number;
          experiencesCount: number;
          animalsCount: number;
        }[];
      }>('/api/public/providers'),
  });

  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      <Navbar />
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 w-full space-y-10">
        <div className="space-y-2 max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-amber">
            {t.info.providersKicker}
          </span>
          <h1 className="font-serif text-4xl text-forest">{t.info.providersTitle}</h1>
          <p className="text-sm text-charcoal/75">{t.info.providersSub}</p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-72 rounded-2xl bg-sand animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {(data?.providers || []).map((p) => (
              <Link key={p.id} to={`/providers/${p.slug}`} className="group editorial-card overflow-hidden flex flex-col">
                <div className="aspect-[16/9] overflow-hidden bg-deep">
                  <MediaImage
                    src={p.coverUrl}
                    alt={p.name}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-charcoal/65">
                      <span>{trCategory(p.category)}</span>
                      <span>·</span>
                      <span>
                        {p.city}, {p.region}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-serif text-2xl text-forest">{p.name}</h2>
                      {p.verified && <ShieldCheck className="w-4 h-4 text-leaf shrink-0" />}
                    </div>
                    <p className="text-sm text-charcoal/75">{p.tagline}</p>
                  </div>
                  <div className="pt-4 border-t border-forest/10 flex items-center justify-between text-xs text-charcoal/75 font-mono tabular-nums">
                    <span>
                      {p.experiencesCount} {t.common.experiencesWord} · {p.animalsCount}{' '}
                      {t.common.animalsWord}
                    </span>
                    {p.reviewCount > 0 && (
                      <span className="inline-flex items-center gap-1 font-semibold text-forest">
                        <Star className="w-3.5 h-3.5 fill-gold text-gold" />
                        {p.ratingAvg.toFixed(1)} ({p.reviewCount})
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}

export function DestinationsPage() {
  const { t } = useI18n();
  const { data } = useQuery({
    queryKey: ['destinations-page'],
    queryFn: () =>
      apiFetch<{
        destinations: {
          region: string;
          city: string;
          country: string;
          coverUrl: string;
          tagline: string;
          experienceCount: number;
        }[];
      }>('/api/public/destinations'),
  });

  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      <Navbar />
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 w-full space-y-10">
        <div className="space-y-2 max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-amber">
            {t.info.destKicker}
          </span>
          <h1 className="font-serif text-4xl text-forest">{t.info.destTitle}</h1>
          <p className="text-sm text-charcoal/75">{t.info.destSub}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {(data?.destinations || []).map((d) => (
            <Link
              key={d.city}
              to={`/experiences?location=${encodeURIComponent(d.city)}`}
              className="group editorial-card overflow-hidden"
            >
              <div className="aspect-[4/3] overflow-hidden bg-deep">
                <MediaImage
                  src={d.coverUrl}
                  alt={d.city}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-6 space-y-1.5">
                <div className="text-xs text-amber font-medium flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" /> {d.region}, {d.country}
                </div>
                <h2 className="font-serif text-2xl text-forest">{d.city}</h2>
                {d.tagline && <p className="text-xs text-charcoal/70 line-clamp-2">{d.tagline}</p>}
                <p className="text-xs font-mono text-forest/70 tabular-nums pt-1">
                  {d.experienceCount} {t.home.curatedCount}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function AboutPage() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      <Navbar />
      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 w-full space-y-14">
        <section className="space-y-4">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-amber">
            {t.info.aboutKicker}
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl text-forest">{t.info.aboutTitle}</h1>
          <p className="text-base sm:text-lg text-charcoal/80 leading-relaxed">{t.info.aboutSub}</p>
        </section>

        <div className="rounded-2xl overflow-hidden border border-forest/10 aspect-[16/9]">
          <MediaImage
            src="/src/assets/images/welfare_sanctuary_care_1795174329438.jpg"
            alt={t.home.welfareImgAlt}
            className="w-full h-full object-cover"
          />
        </div>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 rounded-2xl bg-offwhite border border-forest/10 space-y-3">
            <Sparkles className="w-6 h-6 text-forest" />
            <h2 className="font-serif text-xl text-forest">{t.info.aboutPillar1Title}</h2>
            <p className="text-sm text-charcoal/75">{t.info.aboutPillar1Desc}</p>
          </div>
          <div className="p-6 rounded-2xl bg-offwhite border border-forest/10 space-y-3">
            <ShieldCheck className="w-6 h-6 text-forest" />
            <h2 className="font-serif text-xl text-forest">{t.info.aboutPillar2Title}</h2>
            <p className="text-sm text-charcoal/75">{t.info.aboutPillar2Desc}</p>
          </div>
          <div className="p-6 rounded-2xl bg-offwhite border border-forest/10 space-y-3">
            <HeartHandshake className="w-6 h-6 text-forest" />
            <h2 className="font-serif text-xl text-forest">{t.info.aboutPillar3Title}</h2>
            <p className="text-sm text-charcoal/75">{t.info.aboutPillar3Desc}</p>
          </div>
        </section>

        <div className="flex flex-wrap gap-4 pt-4">
          <Link
            to="/experiences"
            className="inline-block px-6 py-3 rounded-xl bg-forest text-ivory text-sm font-semibold hover:bg-deep transition"
          >
            {t.info.aboutCta}
          </Link>
          <Link
            to="/bien-etre-animal"
            className="inline-block px-6 py-3 rounded-xl border border-forest/20 bg-offwhite text-forest text-sm font-semibold hover:bg-sand transition"
          >
            {t.home.readCharterBtn}
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function WelfareCharterPage() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      <Navbar />
      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 w-full space-y-12">
        <div className="space-y-3 max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-amber">
            {t.info.welfareKicker}
          </span>
          <h1 className="font-serif text-4xl sm:text-5xl text-forest">{t.info.welfareTitle}</h1>
          <p className="text-base text-charcoal/80">{t.info.welfareSub}</p>
        </div>

        <div className="space-y-4">
          {t.info.welfarePrinciples.map((p) => (
            <div
              key={p.num}
              className="p-6 rounded-2xl bg-offwhite border border-forest/12 flex flex-col sm:flex-row gap-4 sm:items-start"
            >
              <span className="font-mono text-2xl font-semibold text-gold shrink-0">{p.num}</span>
              <div className="space-y-1">
                <h2 className="font-serif text-2xl text-forest">{p.title}</h2>
                <p className="text-sm text-charcoal/80 leading-relaxed">{p.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="p-7 rounded-2xl bg-forest text-ivory flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <p className="text-sm text-ivory/85 max-w-xl">{t.home.sub06}</p>
          <Link
            to="/experiences"
            className="px-5 py-2.5 rounded-xl bg-gold text-deep text-sm font-semibold whitespace-nowrap shrink-0"
          >
            {t.info.aboutCta}
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function FaqPage() {
  const { t } = useI18n();
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      <Navbar />
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 w-full space-y-10">
        <div className="space-y-2">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-amber">
            {t.info.faqKicker}
          </span>
          <h1 className="font-serif text-4xl text-forest">{t.info.faqTitle}</h1>
          <p className="text-sm text-charcoal/75">{t.info.faqSub}</p>
        </div>

        <div className="space-y-3">
          {t.info.faqItems.map((item, idx) => {
            const isOpen = openIdx === idx;
            return (
              <div key={idx} className="rounded-2xl bg-offwhite border border-forest/12 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4"
                >
                  <span className="font-serif text-lg text-forest">{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 text-forest shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-charcoal/80 leading-relaxed border-t border-forest/8 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function CguPage() {
  const { lang, t } = useI18n();
  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      <Navbar />
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 w-full space-y-8">
        <div className="space-y-2">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-amber">
            {t.info.legalKicker}
          </span>
          <h1 className="font-serif text-4xl text-forest">{t.info.cguTitle}</h1>
          <p className="text-sm text-charcoal/75">{t.info.cguSub}</p>
        </div>
        <div className="p-8 rounded-2xl bg-offwhite border border-forest/12 space-y-5 text-sm text-charcoal/85 leading-relaxed">
          <h2 className="font-serif text-xl text-forest">
            {lang === 'fr' ? '1. Objet & Rôles sur ANIMORA' : '1. Scope & Roles on ANIMORA'}
          </h2>
          <p>
            {lang === 'fr'
              ? 'La plateforme ANIMORA met en relation des Clients particuliers avec des Établissements partenaires (Locateurs) proposant des expériences animalières encadrées. Aucun animal ne fait l’objet d’une location libre sans supervision.'
              : 'ANIMORA connects individual Clients with Partner Sanctuaries (Locateurs) offering supervised animal experiences. No animal is ever rented without certified human guidance.'}
          </p>
          <h2 className="font-serif text-xl text-forest">
            {lang === 'fr' ? '2. Réservations, Repos Animal & Annulations' : '2. Bookings, Animal Rest & Cancellations'}
          </h2>
          <p>
            {lang === 'fr'
              ? 'Le bien-être de l’animal prime sur toute réservation commerciale. En cas de mise au repos d’un animal ou d’intempérie compromettant la sécurité, le Locateur peut déplacer ou annuler le créneau concerné avec information immédiate du Client.'
              : 'Animal wellbeing overrides commercial scheduling. If a Locateur places an animal in resting status or severe weather threatens safety, slots may be rescheduled or cancelled with prompt client notice.'}
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function PrivacyPage() {
  const { lang, t } = useI18n();
  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      <Navbar />
      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 w-full space-y-8">
        <div className="space-y-2">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-amber">
            {t.info.legalKicker}
          </span>
          <h1 className="font-serif text-4xl text-forest">{t.info.privacyTitle}</h1>
          <p className="text-sm text-charcoal/75">{t.info.privacySub}</p>
        </div>
        <div className="p-8 rounded-2xl bg-offwhite border border-forest/12 space-y-5 text-sm text-charcoal/85 leading-relaxed">
          <h2 className="font-serif text-xl text-forest">
            {lang === 'fr' ? '1. Données collectées & Finalités' : '1. Data Collected & Purpose'}
          </h2>
          <p>
            {lang === 'fr'
              ? 'Les données saisies lors de l’inscription et de la réservation (nom, coordonnées, liste des participants, préférences de langue et progression du guide) sont utilisées exclusivement pour exécuter les réservations et sécuriser les accès Client et Locateur.'
              : 'Account and booking information (name, contact details, participant list, language preference, and guide state) is processed solely to execute reservations and enforce Client and Locateur workspace isolation.'}
          </p>
          <h2 className="font-serif text-xl text-forest">
            {lang === 'fr' ? '2. Cookies & Sécurité' : '2. Cookies & Security'}
          </h2>
          <p>
            {lang === 'fr'
              ? 'ANIMORA utilise des cookies de session HttpOnly signés avec rotation de rafraîchissement afin d’authentifier votre espace sans exposer de jeton sensible dans le navigateur.'
              : 'ANIMORA relies on signed HttpOnly session cookies with refresh rotation to authenticate sessions safely.'}
          </p>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function ContactPage() {
  const { t, translateError } = useI18n();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ message: string; id: string }>('/api/public/contact', {
        method: 'POST',
        body: JSON.stringify({ name, email, subject, message }),
      });
      setSuccess(`${res.message} (${res.id.slice(0, 8)})`);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
    } catch (err) {
      setError(translateError(err instanceof Error ? err.message : t.info.contactError));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      <Navbar />
      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 pt-28 pb-20 w-full space-y-8">
        <div className="space-y-2">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-amber">
            {t.info.contactKicker}
          </span>
          <h1 className="font-serif text-4xl text-forest">{t.info.contactTitle}</h1>
          <p className="text-sm text-charcoal/75">{t.info.contactSub}</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 sm:p-8 rounded-2xl bg-offwhite border border-forest/12 space-y-5 shadow-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-forest mb-1.5">{t.info.contactName}</label>
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-forest/20 bg-white text-sm focus:outline-none focus:border-forest"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-forest mb-1.5">{t.info.contactEmail}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-lg border border-forest/20 bg-white text-sm focus:outline-none focus:border-forest"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-forest mb-1.5">{t.info.contactSubject}</label>
            <input
              type="text"
              required
              minLength={3}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-forest/20 bg-white text-sm focus:outline-none focus:border-forest"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-forest mb-1.5">{t.info.contactMessage}</label>
            <textarea
              rows={5}
              required
              minLength={10}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-lg border border-forest/20 bg-white text-sm focus:outline-none focus:border-forest"
            />
          </div>

          {error && <div className="p-3 rounded-lg bg-red-50 text-xs text-red-800 border border-red-200">{error}</div>}
          {success && (
            <div className="p-3 rounded-lg bg-emerald-50 text-xs text-emerald-900 border border-emerald-200 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 rounded-xl bg-forest text-ivory text-sm font-semibold hover:bg-deep transition disabled:opacity-50"
          >
            {submitting ? t.info.contactSending : t.info.contactSend}
          </button>
        </form>
      </main>
      <Footer />
    </div>
  );
}
