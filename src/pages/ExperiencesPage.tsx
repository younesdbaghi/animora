import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Filter, Search, X } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { ExperienceSummary } from '../types';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { ExperienceCard } from '../components/ExperienceCard';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';

const CATEGORIES = [
  'ALL',
  'Equestrian Rides',
  'Horseback Trails',
  'Pony Discovery',
  'Alpaca Encounters',
  'Pedagogical Farms',
  'Animal Encounters',
  'Educational Activities',
  'Supervised Animal Events',
];

const SPECIES_OPTIONS = ['ALL', 'Cheval', 'Poney', 'Alpaga', 'Âne', 'Chèvre'];

export default function ExperiencesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { t, trCategory, trSpecies } = useI18n();

  const [q, setQ] = useState(searchParams.get('q') || '');
  const [category, setCategory] = useState(searchParams.get('category') || 'ALL');
  const [species, setSpecies] = useState(searchParams.get('species') || 'ALL');
  const [location, setLocation] = useState(searchParams.get('location') || '');
  const [date, setDate] = useState(searchParams.get('date') || '');
  const [maxPrice, setMaxPrice] = useState(300);
  const [maxDuration, setMaxDuration] = useState(240);
  const [sort, setSort] = useState('popular');
  const [page, setPage] = useState(1);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const queryString = new URLSearchParams({
    ...(q ? { q } : {}),
    ...(category !== 'ALL' ? { category } : {}),
    ...(species !== 'ALL' ? { species } : {}),
    ...(location ? { location } : {}),
    ...(date ? { date } : {}),
    maxPrice: String(maxPrice),
    maxDuration: String(maxDuration),
    sort,
    page: String(page),
    limit: '9',
  }).toString();

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['catalog-experiences', queryString, user?.id],
    queryFn: () =>
      apiFetch<{
        experiences: ExperienceSummary[];
        total: number;
        page: number;
        totalPages: number;
      }>(`/api/public/experiences?${queryString}`),
  });

  const handleReset = () => {
    setQ('');
    setCategory('ALL');
    setSpecies('ALL');
    setLocation('');
    setDate('');
    setMaxPrice(300);
    setMaxDuration(240);
    setSort('popular');
    setPage(1);
    setSearchParams({});
  };

  const filterControls = (
    <div className="space-y-6">
      <div>
        <label className="block text-xs font-semibold text-forest mb-2">{t.catalog.searchLabel}</label>
        <div className="relative">
          <Search className="w-4 h-4 text-charcoal/50 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            placeholder={t.catalog.searchPlaceholder}
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-forest/15 bg-offwhite text-sm focus:outline-none focus:border-forest"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-forest mb-2">{t.catalog.categoryLabel}</label>
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          className="w-full px-3 py-2 rounded-lg border border-forest/15 bg-offwhite text-sm focus:outline-none focus:border-forest"
        >
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {trCategory(c)}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-forest mb-2">{t.catalog.speciesLabel}</label>
        <div className="flex flex-wrap gap-1.5">
          {SPECIES_OPTIONS.map((sp) => (
            <button
              key={sp}
              type="button"
              onClick={() => {
                setSpecies(sp);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                species === sp
                  ? 'bg-forest text-ivory'
                  : 'bg-offwhite border border-forest/15 text-charcoal hover:border-forest/40'
              }`}
            >
              {trSpecies(sp)}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-forest mb-2">{t.catalog.locationLabel}</label>
        <input
          type="text"
          value={location}
          onChange={(e) => {
            setLocation(e.target.value);
            setPage(1);
          }}
          placeholder={t.catalog.locationPlaceholder}
          className="w-full px-3 py-2 rounded-lg border border-forest/15 bg-offwhite text-sm focus:outline-none focus:border-forest"
        />
      </div>

      <div>
        <label className="block text-xs font-semibold text-forest mb-2">{t.catalog.dateLabel}</label>
        <input
          type="date"
          value={date}
          onChange={(e) => {
            setDate(e.target.value);
            setPage(1);
          }}
          className="w-full px-3 py-2 rounded-lg border border-forest/15 bg-offwhite text-sm focus:outline-none focus:border-forest"
        />
      </div>

      <div>
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-semibold text-forest">{t.catalog.maxPrice}</span>
          <span className="font-mono tabular-nums text-charcoal/70">{t.catalog.upTo} €{maxPrice}</span>
        </div>
        <input
          type="range"
          min={40}
          max={300}
          step={10}
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(Number(e.target.value));
            setPage(1);
          }}
          className="w-full accent-forest"
        />
      </div>

      <div>
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="font-semibold text-forest">{t.catalog.maxDuration}</span>
          <span className="font-mono tabular-nums text-charcoal/70">{maxDuration} min</span>
        </div>
        <input
          type="range"
          min={60}
          max={240}
          step={15}
          value={maxDuration}
          onChange={(e) => {
            setMaxDuration(Number(e.target.value));
            setPage(1);
          }}
          className="w-full accent-forest"
        />
      </div>

      <button
        type="button"
        onClick={handleReset}
        className="w-full py-2.5 rounded-lg border border-forest/20 text-xs font-semibold text-forest hover:bg-offwhite transition"
      >
        {t.catalog.resetFilters}
      </button>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      <Navbar />

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 w-full">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-forest/10 mb-8">
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-amber">
              {t.catalog.kicker}
            </span>
            <h1 className="font-serif text-3xl sm:text-4xl text-forest">{t.catalog.title}</h1>
            <p className="text-sm text-charcoal/75">
              {data ? `${data.total} ${t.catalog.foundSuffix}` : t.catalog.loading}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-forest/20 bg-offwhite text-sm font-medium text-forest"
            >
              <Filter className="w-4 h-4" />
              <span>{t.catalog.filtersBtn}</span>
            </button>

            <label className="flex items-center gap-2 text-sm">
              <span className="text-charcoal/65 whitespace-nowrap">{t.catalog.sortBy}</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="px-3 py-2 rounded-lg border border-forest/15 bg-offwhite text-sm text-forest"
              >
                <option value="popular">{t.catalog.sortPopular}</option>
                <option value="rating">{t.catalog.sortRating}</option>
                <option value="price_asc">{t.catalog.sortPriceAsc}</option>
                <option value="price_desc">{t.catalog.sortPriceDesc}</option>
              </select>
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <aside className="hidden lg:block lg:col-span-3">
            <div className="p-6 rounded-2xl bg-sand/55 border border-forest/10 sticky top-24">
              {filterControls}
            </div>
          </aside>

          <div className="lg:col-span-9 space-y-8">
            {isLoading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="h-[370px] rounded-xl bg-sand/60 animate-pulse" />
                ))}
              </div>
            ) : isError ? (
              <div className="p-8 rounded-xl bg-offwhite border border-red-200 text-center space-y-3">
                <p className="text-sm text-red-700">{t.catalog.loadError}</p>
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="px-4 py-2 rounded-lg bg-forest text-ivory text-xs font-medium"
                >
                  {t.common.retry}
                </button>
              </div>
            ) : (data?.experiences.length || 0) === 0 ? (
              <div className="p-12 rounded-2xl bg-offwhite border border-forest/10 text-center space-y-4">
                <h3 className="font-serif text-2xl text-forest">{t.catalog.emptyTitle}</h3>
                <p className="text-sm text-charcoal/70">{t.catalog.emptyDesc}</p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-5 py-2.5 rounded-lg bg-forest text-ivory text-sm font-medium"
                >
                  {t.catalog.clearAll}
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                  {data!.experiences.map((exp) => (
                    <ExperienceCard
                      key={exp.id}
                      experience={exp}
                      onFavoriteToggle={() => void refetch()}
                    />
                  ))}
                </div>

                {data!.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-2 pt-4">
                    {Array.from({ length: data!.totalPages }, (_, i) => i + 1).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPage(p)}
                        className={`w-10 h-10 rounded-lg text-sm font-mono font-medium tabular-nums ${
                          page === p
                            ? 'bg-forest text-ivory'
                            : 'bg-offwhite border border-forest/15 text-forest hover:bg-sand'
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative ml-auto w-full max-w-xs bg-ivory h-full overflow-y-auto p-6 space-y-6 z-10">
            <div className="flex items-center justify-between border-b border-forest/10 pb-4">
              <h2 className="font-serif text-xl text-forest">{t.catalog.filterCatalogTitle}</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label={t.common.close}
                className="p-2"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterControls}
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="w-full py-3 rounded-lg bg-forest text-ivory text-sm font-medium"
            >
              {t.catalog.showResults}
            </button>
          </div>
        </div>
      )}

      <Footer />
    </div>
  );
}
