import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Clock, Mail, MapPin, Phone, ShieldCheck, Star } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatEuro } from '../types';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { MediaImage } from '../components/MediaImage';
import { useI18n } from '../context/I18nContext';

interface ProviderDetailResponse {
  provider: {
    id: string;
    slug: string;
    name: string;
    tagline: string;
    description: string;
    category: string;
    city: string;
    region: string;
    country: string;
    address: string;
    logoUrl: string;
    coverUrl: string;
    gallery: string[];
    openingHours: string;
    contactEmail: string;
    contactPhone: string;
    welfareCharter: string;
    verified: boolean;
    ratingAvg: number;
    reviewCount: number;
    experiences: {
      id: string;
      slug: string;
      title: string;
      category: string;
      duration_minutes: number;
      price_cents: number;
      cover_url: string;
      rating_avg: number;
    }[];
    animals: {
      id: string;
      name: string;
      species: string;
      breed: string;
      age_years: number;
      temperament: string;
      photo_url: string;
      welfare_status: string;
    }[];
    reviews: {
      id: string;
      rating: number;
      title: string;
      comment: string;
      customer_name: string;
      experience_title: string;
    }[];
  };
}

export default function ProviderProfilePage() {
  const { slug } = useParams<{ slug: string }>();
  const { lang, t, trCategory, trSpecies, trStatus } = useI18n();

  const { data, isLoading, isError } = useQuery({
    queryKey: ['provider-profile', slug],
    queryFn: () => apiFetch<ProviderDetailResponse>(`/api/public/providers/${slug}`),
    enabled: Boolean(slug),
  });

  const provider = data?.provider;

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-ivory">
        <Navbar />
        <main className="flex-1 max-w-7xl mx-auto px-6 pt-28 pb-20 w-full">
          <div className="h-[360px] rounded-2xl bg-sand animate-pulse" />
        </main>
        <Footer />
      </div>
    );
  }

  if (isError || !provider) {
    return (
      <div className="min-h-screen flex flex-col bg-ivory">
        <Navbar />
        <main className="flex-1 max-w-4xl mx-auto px-6 pt-32 pb-20 text-center space-y-4">
          <h1 className="font-serif text-3xl text-forest">{t.providerProfile.notFound}</h1>
          <Link to="/providers" className="inline-block px-5 py-2.5 rounded-lg bg-forest text-ivory text-sm">
            {t.providerProfile.viewAllPartners}
          </Link>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 w-full space-y-12">
        <section className="relative rounded-2xl overflow-hidden bg-deep text-ivory border border-forest/15">
          <div className="h-64 sm:h-80 w-full">
            <MediaImage src={provider.coverUrl} alt={provider.name} className="w-full h-full object-cover opacity-80" />
            <div className="absolute inset-0 bg-gradient-to-t from-deep via-deep/45 to-transparent" />
          </div>
          <div className="relative p-6 sm:p-10 -mt-20 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="flex items-end gap-4">
              <img
                src={provider.logoUrl}
                alt={`${provider.name} logo`}
                className="w-20 h-20 rounded-xl bg-ivory object-contain border-2 border-gold"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-gold">
                  {provider.verified && (
                    <span className="inline-flex items-center gap-1 font-semibold">
                      <ShieldCheck className="w-3.5 h-3.5" /> {t.providerProfile.verifiedSanctuary}
                    </span>
                  )}
                  <span>·</span>
                  <span>{trCategory(provider.category)}</span>
                </div>
                <h1 className="font-serif text-3xl sm:text-4xl">{provider.name}</h1>
                <p className="text-sm text-ivory/80">{provider.tagline}</p>
              </div>
            </div>

            {provider.reviewCount > 0 && (
              <div className="text-sm font-mono text-ivory/90 flex items-center gap-2 tabular-nums">
                <Star className="w-4 h-4 fill-gold text-gold" />
                <span className="font-semibold">{provider.ratingAvg.toFixed(1)}</span>
                <span className="text-ivory/65">
                  ({provider.reviewCount} {t.common.reviewsWord})
                </span>
              </div>
            )}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8 space-y-10">
            <section className="space-y-3">
              <h2 className="font-serif text-2xl text-forest">{t.providerProfile.overviewTitle}</h2>
              <p className="text-base text-charcoal/85 leading-relaxed">{provider.description}</p>
            </section>

            <section className="p-6 rounded-2xl bg-offwhite border border-forest/10 space-y-2">
              <h2 className="font-serif text-xl text-forest">{t.providerProfile.charterTitle}</h2>
              <p className="text-sm text-charcoal/80 leading-relaxed">{provider.welfareCharter}</p>
            </section>

            {provider.animals && provider.animals.length > 0 && (
              <section className="space-y-4">
                <h2 className="font-serif text-2xl text-forest">
                  {t.providerProfile.animalsLivingHere} ({provider.animals.length})
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {provider.animals.map((ani) => (
                    <div key={ani.id} className="p-4 rounded-xl bg-offwhite border border-forest/10 flex items-center gap-3.5">
                      <MediaImage src={ani.photo_url} alt={ani.name} className="w-16 h-16 rounded-lg object-cover shrink-0" />
                      <div className="min-w-0">
                        <div className="font-serif text-lg text-forest">{ani.name}</div>
                        <div className="text-xs text-charcoal/70">
                          {trSpecies(ani.species)} · {ani.breed} · {ani.age_years} {t.common.yrs}
                        </div>
                        <div className="text-xs font-mono text-leaf mt-1">{trStatus(ani.welfare_status)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-4">
              <h2 className="font-serif text-2xl text-forest">
                {t.providerProfile.experiencesOffered} ({provider.experiences.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {provider.experiences.map((exp) => (
                  <Link
                    key={exp.id}
                    to={`/experiences/${exp.slug}`}
                    className="group editorial-card overflow-hidden"
                  >
                    <div className="aspect-[16/10] overflow-hidden">
                      <MediaImage
                        src={exp.cover_url}
                        alt={exp.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="p-4 space-y-2">
                      <div className="text-xs text-charcoal/60 tabular-nums">
                        {trCategory(exp.category)} · {exp.duration_minutes} min
                      </div>
                      <h3 className="font-serif text-lg text-forest">{exp.title}</h3>
                      <div className="font-mono text-sm font-semibold text-forest tabular-nums">
                        {formatEuro(exp.price_cents, lang)}
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <div className="p-6 rounded-2xl bg-offwhite border border-forest/10 space-y-4 text-sm sticky top-24">
              <h3 className="font-serif text-xl text-forest">{t.providerProfile.contactHours}</h3>
              <div className="space-y-3 text-charcoal/80">
                <div className="flex items-start gap-2.5">
                  <MapPin className="w-4 h-4 text-forest mt-0.5 shrink-0" />
                  <span>
                    {provider.address} ({provider.region})
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Clock className="w-4 h-4 text-forest shrink-0" />
                  <span>{provider.openingHours}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Mail className="w-4 h-4 text-forest shrink-0" />
                  <span className="break-all">{provider.contactEmail}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Phone className="w-4 h-4 text-forest shrink-0" />
                  <span>{provider.contactPhone}</span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>

      <Footer />
    </div>
  );
}
