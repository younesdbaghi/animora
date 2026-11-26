import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowUpRight, Clock, Heart, MapPin, ShieldCheck, Star } from 'lucide-react';
import { ExperienceSummary, formatEuro } from '../types';
import { MediaImage } from './MediaImage';
import { InteractiveTiltCard } from './MotionPrimitives';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { apiFetch } from '../lib/api';

export function ExperienceCard({
  experience,
  onFavoriteToggle,
}: {
  experience: ExperienceSummary;
  onFavoriteToggle?: (experienceId: string, isFavorite: boolean) => void;
}) {
  const { user } = useAuth();
  const { lang, t, trCategory } = useI18n();
  const navigate = useNavigate();

  const handleHeart = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate('/login');
      return;
    }
    if (user.role !== 'CLIENT') {
      return;
    }
    try {
      const res = await apiFetch<{ isFavorite: boolean }>(
        `/api/client/favorites/${experience.id}`,
        { method: 'POST' }
      );
      onFavoriteToggle?.(experience.id, res.isFavorite);
    } catch {
      // silent fallback
    }
  };

  return (
    <InteractiveTiltCard className="h-full">
      <Link
        to={`/experiences/${experience.slug}`}
        className="group flex flex-col h-full editorial-card overflow-hidden"
      >
        <div className="relative aspect-[16/10] overflow-hidden bg-deep">
          <MediaImage
            src={experience.coverUrl}
            alt={experience.title}
            fallbackTitle={experience.title}
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-deep/75 via-deep/10 to-transparent" />

          {(!user || user.role === 'CLIENT') && (
            <button
              type="button"
              onClick={handleHeart}
              aria-label={experience.isFavorite ? t.card.favRemove : t.card.favAdd}
              className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-deep/55 backdrop-blur-md text-ivory border border-white/20 flex items-center justify-center hover:bg-deep/85 transition"
            >
              <Heart
                className={`w-4 h-4 transition-colors ${
                  experience.isFavorite ? 'fill-amber text-amber' : 'text-ivory'
                }`}
              />
            </button>
          )}

          <div className="absolute bottom-3.5 left-4 right-4 flex items-center justify-between text-ivory/95 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium drop-shadow-xs">
              <MapPin className="w-3.5 h-3.5 text-gold shrink-0" />
              <span>{experience.establishment.city}</span>
            </span>
            <span className="font-mono text-[11px] bg-deep/70 backdrop-blur-xs px-2.5 py-1 rounded-md border border-white/15">
              {experience.remainingSpots > 0
                ? `${experience.remainingSpots} ${t.card.spotsOpen}`
                : t.card.waitlist}
            </span>
          </div>
        </div>

        <div className="p-6 flex flex-col flex-1 justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-forest/70 font-semibold flex items-center gap-2">
              <span>{trCategory(experience.category)}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 font-mono">
                <Clock className="w-3 h-3" />
                {experience.durationMinutes} min
              </span>
            </p>

            <h3 className="mt-2 font-serif text-xl text-forest leading-snug group-hover:text-leaf transition-colors">
              {experience.title}
            </h3>

            <p className="mt-2 text-sm text-charcoal/75 line-clamp-2 leading-relaxed">
              {experience.shortSummary}
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-forest/10 flex items-end justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-forest/80">
                {experience.establishment.verified && (
                  <ShieldCheck className="w-3.5 h-3.5 text-leaf shrink-0" />
                )}
                <span className="font-medium truncate max-w-[165px]">
                  {experience.establishment.name}
                </span>
              </div>
              {experience.reviewCount > 0 && (
                <div className="mt-1 flex items-center gap-1 text-xs text-charcoal/70 tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-gold text-gold" />
                  <span className="font-semibold text-forest">{experience.ratingAvg.toFixed(1)}</span>
                  <span>
                    ({experience.reviewCount} {t.common.reviewsWord})
                  </span>
                </div>
              )}
            </div>

            <div className="text-right shrink-0">
              <div className="text-lg font-mono font-semibold text-forest tabular-nums">
                {formatEuro(experience.priceCents, lang)}
              </div>
              <span className="inline-flex items-center gap-1 text-[11px] text-forest/70 group-hover:text-amber transition-colors">
                <span>{t.card.viewDetails}</span>
                <ArrowUpRight className="w-3 h-3" />
              </span>
            </div>
          </div>
        </div>
      </Link>
    </InteractiveTiltCard>
  );
}
