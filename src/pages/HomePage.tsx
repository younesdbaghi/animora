import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Compass,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ExperienceSummary } from '../types';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ExperienceCard } from '../components/ExperienceCard';
import { MediaImage } from '../components/MediaImage';
import {
  AnimatedCounter,
  EditorialReveal,
  LetterReveal,
  ParallaxHeroMedia,
} from '../components/MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

const HERO_IMG = '/src/assets/images/hero_equestrian_valley_1795174329340.jpg';
const ALPACA_IMG = '/src/assets/images/exp_alpaca_sanctuary_1795174329405.jpg';
const DRESSAGE_IMG = '/src/assets/images/exp_equestrian_dressage_1795174330084.jpg';
const FARM_IMG = '/src/assets/images/exp_educational_farm_1795174330241.jpg';
const PONY_IMG = '/src/assets/images/exp_forest_pony_1795174329261.jpg';
const WELFARE_IMG = '/src/assets/images/welfare_sanctuary_care_1795174329438.jpg';
const DONKEY_IMG = '/src/assets/images/animal_poitou_donkey_meadow_1795177015802.jpg';
const LUSITANO_IMG = '/src/assets/images/animal_lusitano_portrait_light_1795177016021.jpg';
const PASTURE_IMG = '/src/assets/images/sanctuary_alpine_pasture_wide_1795177016227.jpg';

const CATEGORY_CARDS = [
  { key: 'Equestrian Rides', img: DRESSAGE_IMG, span: 'lg:col-span-2 lg:row-span-2 min-h-[340px]' },
  { key: 'Alpaca Encounters', img: PASTURE_IMG, span: 'min-h-[220px]' },
  { key: 'Pony Discovery', img: PONY_IMG, span: 'min-h-[220px]' },
  { key: 'Horseback Trails', img: LUSITANO_IMG, span: 'min-h-[220px]' },
  { key: 'Pedagogical Farms', img: DONKEY_IMG, span: 'min-h-[220px]' },
  { key: 'Educational Activities', img: FARM_IMG, span: 'lg:col-span-2 min-h-[220px]' },
];

export default function HomePage() {
  const { user } = useAuth();
  const { t, trCategory, trSpecies, trStatus, translateError } = useI18n();
  const navigate = useNavigate();

  const [phraseIdx, setPhraseIdx] = useState(0);
  const [searchLoc, setSearchLoc] = useState('');
  const [searchDate, setSearchDate] = useState('');
  const [searchCat, setSearchCat] = useState('ALL');
  const [newsEmail, setNewsEmail] = useState('');
  const [newsStatus, setNewsStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [newsLoading, setNewsLoading] = useState(false);

  const phrases = t.hero.phrases;

  useEffect(() => {
    const id = window.setInterval(() => {
      setPhraseIdx((i) => (i + 1) % phrases.length);
    }, 3400);
    return () => window.clearInterval(id);
  }, [phrases.length]);

  const { data: stats } = useQuery({
    queryKey: ['public-stats'],
    queryFn: () =>
      apiFetch<{
        establishments: number;
        animals: number;
        experiences: number;
        averageRating: number;
      }>('/api/public/stats'),
  });

  const { data: featuredData, refetch: refetchFeatured } = useQuery({
    queryKey: ['home-featured-exp', user?.id],
    queryFn: () =>
      apiFetch<{ experiences: ExperienceSummary[] }>('/api/public/experiences?limit=6&sort=popular'),
  });

  const { data: destinationsData } = useQuery({
    queryKey: ['home-destinations'],
    queryFn: () =>
      apiFetch<{
        destinations: Array<{
          city: string;
          region: string;
          country: string;
          coverUrl: string;
          tagline: string;
          experienceCount: number;
        }>;
      }>('/api/public/destinations'),
  });

  const { data: animalsData } = useQuery({
    queryKey: ['home-animals'],
    queryFn: () =>
      apiFetch<{
        animals: Array<{
          id: string;
          name: string;
          species: string;
          breed: string;
          age_years: number;
          bio: string;
          photo_url: string;
          welfare_status: string;
          establishment_name: string;
          establishment_slug: string;
          city: string;
        }>;
      }>('/api/public/animals?limit=6'),
  });

  const { data: providersData } = useQuery({
    queryKey: ['home-providers'],
    queryFn: () =>
      apiFetch<{
        providers: Array<{
          id: string;
          name: string;
          slug: string;
          tagline: string;
          category: string;
          city: string;
          region: string;
          coverUrl: string;
          ratingAvg: number;
          reviewCount: number;
          verified: boolean;
          experiencesCount: number;
          animalsCount: number;
        }>;
      }>('/api/public/providers'),
  });

  const { data: reviewsData } = useQuery({
    queryKey: ['home-reviews'],
    queryFn: () =>
      apiFetch<{
        reviews: Array<{
          id: string;
          rating: number;
          title: string;
          comment: string;
          customer_name: string;
          experience_title: string;
          experience_slug: string;
          establishment_name: string;
        }>;
      }>('/api/public/reviews'),
  });

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchLoc.trim()) params.set('location', searchLoc.trim());
    if (searchDate) params.set('date', searchDate);
    if (searchCat && searchCat !== 'ALL') params.set('category', searchCat);
    navigate(`/experiences?${params.toString()}`);
  };

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsEmail.trim()) return;
    setNewsLoading(true);
    setNewsStatus(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/public/newsletter', {
        method: 'POST',
        body: JSON.stringify({ email: newsEmail.trim() }),
      });
      setNewsStatus({ ok: true, msg: res.message || t.home.newsSuccess });
      setNewsEmail('');
    } catch (err) {
      setNewsStatus({
        ok: false,
        msg: translateError(err instanceof Error ? err.message : t.home.newsError),
      });
    } finally {
      setNewsLoading(false);
    }
  };

  const featuredExps = featuredData?.experiences || [];
  const destinations = destinationsData?.destinations || [];
  const showcaseAnimals = animalsData?.animals || [];
  const providers = providersData?.providers || [];
  const reviews = reviewsData?.reviews || [];

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-charcoal">
      <Navbar />

      {/* ============================================================
          SECTION 1 — CINEMATIC HERO WITH PARALLAX & SEARCH BAR
         ============================================================ */}
      <section className="relative min-h-[88vh] flex items-center pt-28 pb-16 overflow-hidden bg-deep text-ivory">
        <ParallaxHeroMedia className="absolute inset-0">
          <MediaImage
            src={HERO_IMG}
            alt={t.hero.heroAlt}
            loading="eager"
            className="w-full h-full object-cover object-center opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-deep/85 via-deep/45 to-deep/90" />
        </ParallaxHeroMedia>

        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full space-y-10">
          <div className="max-w-3xl space-y-5">
            <div className="h-7 overflow-hidden">
              <AnimatePresence mode="wait">
                <motion.p
                  key={phraseIdx}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.4 }}
                  className="text-xs sm:text-sm uppercase tracking-[0.22em] text-gold font-semibold"
                >
                  {phrases[phraseIdx]}
                </motion.p>
              </AnimatePresence>
            </div>

            <h1 className="font-serif text-4xl sm:text-6xl lg:text-[64px] leading-[1.06] text-ivory">
              <LetterReveal text={t.hero.headline} />
            </h1>

            <p className="text-base sm:text-lg text-ivory/85 max-w-2xl leading-relaxed">
              {t.hero.subtitle}
            </p>
          </div>

          {/* Search Strip */}
          <form
            onSubmit={handleHeroSearch}
            className="max-w-4xl rounded-2xl bg-offwhite/96 backdrop-blur-md text-charcoal p-3 sm:p-4 shadow-2xl border border-gold/30 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
          >
            <div className="sm:col-span-4 px-2">
              <label className="block text-[11px] uppercase tracking-wider font-semibold text-forest/70 mb-1">
                <MapPin className="w-3 h-3 inline mr-1" />
                {t.hero.destLabel}
              </label>
              <input
                type="text"
                value={searchLoc}
                onChange={(e) => setSearchLoc(e.target.value)}
                placeholder={t.hero.destPlaceholder}
                className="w-full py-2 text-sm bg-transparent border-b border-forest/20 focus:border-forest focus:outline-none text-forest placeholder:text-charcoal/45"
              />
            </div>

            <div className="sm:col-span-3 px-2">
              <label className="block text-[11px] uppercase tracking-wider font-semibold text-forest/70 mb-1">
                <Calendar className="w-3 h-3 inline mr-1" />
                {t.hero.dateLabel}
              </label>
              <input
                type="date"
                value={searchDate}
                onChange={(e) => setSearchDate(e.target.value)}
                className="w-full py-2 text-sm bg-transparent border-b border-forest/20 focus:border-forest focus:outline-none text-forest"
              />
            </div>

            <div className="sm:col-span-3 px-2">
              <label className="block text-[11px] uppercase tracking-wider font-semibold text-forest/70 mb-1">
                <Compass className="w-3 h-3 inline mr-1" />
                {t.hero.catLabel}
              </label>
              <select
                value={searchCat}
                onChange={(e) => setSearchCat(e.target.value)}
                className="w-full py-2 text-sm bg-transparent border-b border-forest/20 focus:border-forest focus:outline-none text-forest"
              >
                <option value="ALL">{t.hero.allExperiencesOpt}</option>
                <option value="Equestrian Rides">{trCategory('Equestrian Rides')}</option>
                <option value="Horseback Trails">{trCategory('Horseback Trails')}</option>
                <option value="Alpaca Encounters">{trCategory('Alpaca Encounters')}</option>
                <option value="Pony Discovery">{trCategory('Pony Discovery')}</option>
                <option value="Pedagogical Farms">{trCategory('Pedagogical Farms')}</option>
                <option value="Educational Activities">{trCategory('Educational Activities')}</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full py-3 px-4 rounded-xl bg-forest text-ivory text-sm font-semibold hover:bg-deep transition flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" />
                <span>{t.hero.searchBtn}</span>
              </button>
            </div>
          </form>

          {/* Live Metrics Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-4 border-t border-white/15 max-w-4xl">
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-gold">
                <AnimatedCounter target={stats?.establishments ?? 5} />
              </div>
              <div className="text-xs text-ivory/75 mt-1">{t.stats.sanctuaries}</div>
            </div>
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-gold">
                <AnimatedCounter target={stats?.animals ?? 15} />
              </div>
              <div className="text-xs text-ivory/75 mt-1">{t.stats.animals}</div>
            </div>
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-gold">
                <AnimatedCounter target={stats?.experiences ?? 12} />
              </div>
              <div className="text-xs text-ivory/75 mt-1">{t.stats.experiences}</div>
            </div>
            <div>
              <div className="font-mono text-2xl sm:text-3xl font-semibold text-gold">
                <AnimatedCounter target={stats?.averageRating ?? 4.9} decimals={1} suffix=" / 5" />
              </div>
              <div className="text-xs text-ivory/75 mt-1">{t.stats.rating}</div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 2 — SELECTED EXPERIENCES
         ============================================================ */}
      <section className="py-20 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <EditorialReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div className="space-y-2 max-w-2xl">
            <span className="text-xs uppercase tracking-[0.2em] text-amber font-semibold">
              {t.home.kicker01}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-forest">{t.home.title01}</h2>
            <p className="text-sm sm:text-base text-charcoal/75">{t.home.sub01}</p>
          </div>
          <Link
            to="/experiences"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-forest/20 bg-offwhite text-sm font-semibold text-forest hover:bg-forest hover:text-ivory transition shrink-0 self-start"
          >
            <span>{t.home.browseAll}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </EditorialReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {featuredExps.map((exp) => (
            <ExperienceCard
              key={exp.id}
              experience={exp}
              onFavoriteToggle={() => void refetchFeatured()}
            />
          ))}
        </div>
      </section>

      {/* ============================================================
          SECTION 3 — DESTINATIONS ATELIER HORIZONTAL CARDS
         ============================================================ */}
      <section className="py-20 bg-sand/55 border-y border-forest/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <EditorialReveal className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="space-y-2 max-w-xl">
              <span className="text-xs uppercase tracking-[0.2em] text-forest/70 font-semibold">
                {t.home.kicker02}
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-forest">{t.home.title02}</h2>
            </div>
            <Link
              to="/destinations"
              className="inline-flex items-center gap-2 text-sm font-semibold text-forest hover:text-amber transition"
            >
              <span>{t.home.exploreRegions}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </EditorialReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5">
            {destinations.map((dest) => (
              <Link
                key={dest.city}
                to={`/experiences?location=${encodeURIComponent(dest.city)}`}
                className="group relative aspect-[3/4] rounded-2xl overflow-hidden bg-deep border border-forest/15 shadow-sm"
              >
                <MediaImage
                  src={dest.coverUrl}
                  alt={dest.city}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-deep/90 via-deep/30 to-transparent" />
                <div className="absolute inset-x-4 bottom-4 text-ivory">
                  <div className="text-[11px] uppercase tracking-widest text-gold font-medium">
                    {dest.region}
                  </div>
                  <h3 className="font-serif text-xl mt-0.5">{dest.city}</h3>
                  <div className="mt-1.5 text-xs text-ivory/75 font-mono">
                    {dest.experienceCount} {t.home.curatedCount}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 4 — BENTO CATEGORIES SHOWCASE
         ============================================================ */}
      <section className="py-20 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <EditorialReveal className="space-y-2 max-w-2xl mb-12">
          <span className="text-xs uppercase tracking-[0.2em] text-amber font-semibold">
            {t.home.kicker03}
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-forest">{t.home.title03}</h2>
        </EditorialReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {CATEGORY_CARDS.map((cat) => {
            const sub =
              t.home.catSubtitles[cat.key as keyof typeof t.home.catSubtitles] || '';
            return (
              <Link
                key={cat.key}
                to={`/experiences?category=${encodeURIComponent(cat.key)}`}
                className={`group relative rounded-2xl overflow-hidden bg-deep border border-forest/10 ${cat.span}`}
              >
                <MediaImage
                  src={cat.img}
                  alt={trCategory(cat.key)}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-deep/90 via-deep/35 to-transparent" />
                <div className="absolute inset-x-5 bottom-5 text-ivory">
                  <h3 className="font-serif text-xl sm:text-2xl">{trCategory(cat.key)}</h3>
                  <p className="text-xs text-ivory/80 mt-1">{sub}</p>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ============================================================
          SECTION 5 — LES ANIMAUX ET LEUR UNIVERS (PORTRAITS LIVE)
         ============================================================ */}
      <section className="py-20 bg-forest text-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <EditorialReveal className="max-w-2xl space-y-2 mb-12">
            <span className="text-xs uppercase tracking-[0.2em] text-gold font-semibold">
              {t.home.kicker04}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-ivory">{t.home.title04}</h2>
            <p className="text-sm sm:text-base text-ivory/75">{t.home.sub04}</p>
          </EditorialReveal>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {showcaseAnimals.map((animal) => (
              <div
                key={animal.id}
                className="rounded-2xl bg-deep/75 border border-white/12 overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] overflow-hidden bg-deep relative">
                  <MediaImage
                    src={animal.photo_url}
                    alt={`${animal.name} — ${animal.breed}`}
                    className="w-full h-full object-cover"
                  />
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-md bg-deep/80 border border-white/15 text-[11px] font-mono text-sage">
                    {trStatus(animal.welfare_status)}
                  </span>
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-serif text-2xl text-ivory">{animal.name}</h3>
                      <span className="text-xs font-mono text-gold">
                        {trSpecies(animal.species)} · {animal.age_years} {t.common.yrs}
                      </span>
                    </div>
                    <p className="text-xs text-ivory/65 mt-0.5">{animal.breed}</p>
                    <p className="text-sm text-ivory/85 mt-3 leading-relaxed line-clamp-3">
                      {animal.bio}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-ivory/70">
                    <span>{animal.establishment_name}</span>
                    {animal.establishment_slug && (
                      <Link
                        to={`/providers/${animal.establishment_slug}`}
                        className="text-gold hover:underline font-medium"
                      >
                        {animal.city} →
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 6 — POURQUOI CHOISIR ANIMORA (01 - 04)
         ============================================================ */}
      <section className="py-20 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <EditorialReveal className="max-w-2xl space-y-2 mb-12">
          <span className="text-xs uppercase tracking-[0.2em] text-amber font-semibold">
            {t.home.kicker05}
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-forest">{t.home.title05}</h2>
        </EditorialReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {t.home.whyItems.map((item) => (
            <div
              key={item.num}
              className="p-6 rounded-2xl bg-offwhite border border-forest/12 shadow-xs flex flex-col justify-between space-y-4"
            >
              <div className="font-mono text-3xl font-semibold text-gold">{item.num}</div>
              <div className="space-y-2">
                <h3 className="font-serif text-xl text-forest leading-snug">{item.title}</h3>
                <p className="text-sm text-charcoal/75 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ============================================================
          SECTION 7 — CHARTE BIEN-ÊTRE ANIMAL SPLIT
         ============================================================ */}
      <section className="py-20 bg-sand/50 border-y border-forest/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="space-y-2">
              <span className="text-xs uppercase tracking-[0.2em] text-amber font-semibold">
                {t.home.kicker06}
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-forest">{t.home.title06}</h2>
              <p className="text-sm sm:text-base text-charcoal/80 leading-relaxed">
                {t.home.sub06}
              </p>
            </div>

            <div className="space-y-5 pt-2">
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-xl bg-forest text-gold flex items-center justify-center shrink-0 mt-0.5">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-lg text-forest">{t.home.pillar1Title}</h3>
                  <p className="text-sm text-charcoal/75 mt-1">{t.home.pillar1Desc}</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-xl bg-forest text-gold flex items-center justify-center shrink-0 mt-0.5">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-lg text-forest">{t.home.pillar2Title}</h3>
                  <p className="text-sm text-charcoal/75 mt-1">{t.home.pillar2Desc}</p>
                </div>
              </div>
              <div className="flex items-start gap-4">
                <div className="w-9 h-9 rounded-xl bg-forest text-gold flex items-center justify-center shrink-0 mt-0.5">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-serif text-lg text-forest">{t.home.pillar3Title}</h3>
                  <p className="text-sm text-charcoal/75 mt-1">{t.home.pillar3Desc}</p>
                </div>
              </div>
            </div>

            <Link
              to="/bien-etre-animal"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-forest text-ivory text-sm font-semibold hover:bg-deep transition"
            >
              <span>{t.home.readCharterBtn}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="lg:col-span-6 grid grid-cols-2 gap-4">
            <div className="aspect-[3/4] rounded-2xl overflow-hidden border border-forest/10 shadow-md">
              <MediaImage
                src={WELFARE_IMG}
                alt={t.home.welfareImgAlt}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="aspect-[3/4] rounded-2xl overflow-hidden border border-forest/10 shadow-md mt-8">
              <MediaImage
                src={ALPACA_IMG}
                alt="Alpagas en liberté sur alpage"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================
          SECTION 8 — PARTNER LOCATEURS SHOWCASE
         ============================================================ */}
      <section className="py-20 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
        <EditorialReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <span className="text-xs uppercase tracking-[0.2em] text-amber font-semibold">
              {t.home.kicker07}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-forest mt-1">
              {t.home.verifiedPartnersTitle}
            </h2>
          </div>
          <Link
            to="/providers"
            className="text-sm font-semibold text-forest hover:text-amber transition inline-flex items-center gap-1.5"
          >
            <span>{t.common.viewAll}</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </EditorialReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {providers.slice(0, 3).map((p) => (
            <Link
              key={p.id}
              to={`/providers/${p.slug}`}
              className="group editorial-card overflow-hidden flex flex-col"
            >
              <div className="aspect-[16/10] overflow-hidden bg-deep">
                <MediaImage
                  src={p.coverUrl}
                  alt={p.name}
                  className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>
              <div className="p-6 space-y-2 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-forest/70">
                    <span className="font-semibold text-leaf inline-flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {p.category}
                    </span>
                    <span className="font-mono">{p.city}</span>
                  </div>
                  <h3 className="font-serif text-2xl text-forest mt-1.5 group-hover:text-leaf transition-colors">
                    {p.name}
                  </h3>
                  <p className="text-sm text-charcoal/75 mt-1 line-clamp-2">{p.tagline}</p>
                </div>
                <div className="pt-4 border-t border-forest/10 flex items-center justify-between text-xs font-mono text-forest/75">
                  <span>
                    {p.experiencesCount} {t.common.experiencesWord} · {p.animalsCount}{' '}
                    {t.common.animalsWord}
                  </span>
                  {p.reviewCount > 0 && (
                    <span className="inline-flex items-center gap-1 font-semibold text-forest">
                      <Star className="w-3.5 h-3.5 fill-gold text-gold" />
                      {p.ratingAvg.toFixed(1)}
                    </span>
                  )}
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ============================================================
          SECTION 9 — VERIFIED TESTIMONIALS
         ============================================================ */}
      {reviews.length > 0 && (
        <section className="py-20 bg-sand/45 border-t border-forest/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <EditorialReveal className="max-w-2xl space-y-2 mb-12">
              <span className="text-xs uppercase tracking-[0.2em] text-amber font-semibold">
                {t.home.kicker08}
              </span>
              <h2 className="font-serif text-3xl sm:text-4xl text-forest">{t.home.title08}</h2>
            </EditorialReveal>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {reviews.slice(0, 3).map((rev) => (
                <div
                  key={rev.id}
                  className="p-6 rounded-2xl bg-offwhite border border-forest/12 shadow-xs flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-xs text-forest/70">
                      <span className="font-mono text-gold font-semibold">
                        ★ {rev.rating}.0 / 5.0
                      </span>
                      <span>{t.home.verifiedBooking}</span>
                    </div>
                    <h3 className="font-serif text-lg text-forest">{rev.title}</h3>
                    <p className="text-sm text-charcoal/80 leading-relaxed">“{rev.comment}”</p>
                  </div>
                  <div className="pt-4 border-t border-forest/10 text-xs">
                    <div className="font-semibold text-forest">{rev.customer_name}</div>
                    <Link
                      to={`/experiences/${rev.experience_slug}`}
                      className="text-forest/70 hover:text-amber transition"
                    >
                      {rev.experience_title} · {rev.establishment_name}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ============================================================
          SECTION 10 — PARTNER CTA + SEASONAL NEWSLETTER
         ============================================================ */}
      <section className="py-20 bg-forest text-ivory">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-6 space-y-4">
            <span className="text-xs uppercase tracking-[0.2em] text-gold font-semibold">
              {t.home.partnerKicker}
            </span>
            <h2 className="font-serif text-3xl sm:text-4xl text-ivory">{t.home.partnerTitle}</h2>
            <p className="text-sm sm:text-base text-ivory/80 leading-relaxed max-w-xl">
              {t.home.partnerDesc}
            </p>
            <div className="pt-2">
              <Link
                to="/register?role=LOCATEUR"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-gold text-deep text-sm font-semibold hover:bg-gold/90 transition"
              >
                <span>{t.home.partnerCta}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 rounded-2xl bg-deep/80 border border-white/12 p-6 sm:p-8 space-y-4">
            <span className="text-xs uppercase tracking-[0.18em] text-gold font-semibold">
              {t.home.newsKicker}
            </span>
            <h3 className="font-serif text-2xl text-ivory">{t.home.newsTitle}</h3>
            <p className="text-sm text-ivory/75">{t.home.newsDesc}</p>

            <form onSubmit={handleNewsletter} className="flex flex-col sm:flex-row gap-3">
              <input
                type="email"
                required
                value={newsEmail}
                onChange={(e) => setNewsEmail(e.target.value)}
                placeholder={t.home.newsPlaceholder}
                className="flex-1 px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-sm text-ivory placeholder:text-ivory/45 focus:outline-none focus:border-gold"
              />
              <button
                type="submit"
                disabled={newsLoading}
                className="px-6 py-3 rounded-xl bg-ivory text-forest text-sm font-semibold hover:bg-sand transition disabled:opacity-60"
              >
                {t.home.newsBtn}
              </button>
            </form>

            {newsStatus && (
              <p className={`text-xs ${newsStatus.ok ? 'text-sage' : 'text-amber-300'}`}>
                {newsStatus.msg}
              </p>
            )}
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
}
