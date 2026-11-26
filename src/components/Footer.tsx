import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { useI18n } from '../context/I18nContext';
import { LanguageDropdown } from './LanguageDropdown';

export function Footer() {
  const { t } = useI18n();

  return (
    <footer className="bg-deep text-ivory/85 border-t border-gold/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          <div className="md:col-span-5 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-full bg-ivory p-0.5 ring-1 ring-gold/60 overflow-hidden shrink-0">
                <img
                  src="/assets/aistudio/image_ee91f9ef.png"
                  alt="ANIMORA"
                  className="w-full h-full object-contain rounded-full"
                />
              </div>
              <div>
                <h3 className="font-serif text-xl tracking-[0.14em] text-ivory">ANIMORA</h3>
                <p className="text-[11px] uppercase tracking-[0.2em] text-gold">
                  Extraordinary Encounters. Responsible Experiences.
                </p>
              </div>
            </div>
            <p className="text-sm text-ivory/75 max-w-md leading-relaxed">{t.footer.tagline}</p>
            <div className="pt-2">
              <LanguageDropdown variant="dark" />
            </div>
          </div>

          <div className="md:col-span-2 space-y-3 text-sm">
            <h4 className="text-xs uppercase tracking-[0.16em] text-gold font-semibold">
              {t.footer.explore}
            </h4>
            <ul className="space-y-2.5 text-ivory/75">
              <li>
                <Link to="/experiences" className="hover:text-ivory transition">
                  {t.footer.allExp}
                </Link>
              </li>
              <li>
                <Link to="/destinations" className="hover:text-ivory transition">
                  {t.footer.destinations}
                </Link>
              </li>
              <li>
                <Link to="/providers" className="hover:text-ivory transition">
                  {t.footer.partners}
                </Link>
              </li>
              <li>
                <Link to="/bien-etre-animal" className="hover:text-ivory transition">
                  {t.footer.charter}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3 text-sm">
            <h4 className="text-xs uppercase tracking-[0.16em] text-gold font-semibold">
              {t.footer.platform}
            </h4>
            <ul className="space-y-2.5 text-ivory/75">
              <li>
                <Link to="/login" className="hover:text-ivory transition">
                  {t.footer.signIn}
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-ivory transition">
                  {t.footer.becomePartner}
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-ivory transition">
                  {t.footer.faq}
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-ivory transition">
                  {t.footer.concierge}
                </Link>
              </li>
              <li>
                <Link to="/cgu" className="hover:text-ivory transition">
                  {t.footer.cgu}
                </Link>
              </li>
              <li>
                <Link to="/confidentialite" className="hover:text-ivory transition">
                  {t.footer.privacy}
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 rounded-2xl bg-forest/70 border border-white/10 p-5 text-xs text-ivory/75 space-y-2.5 h-fit">
            <div className="flex items-center gap-2 text-gold font-semibold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t.footer.noticeTitle}</span>
            </div>
            <p className="leading-relaxed">{t.footer.noticeDesc}</p>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-ivory/55">
          <p>{t.footer.rights}</p>
          <p>{t.footer.bottomRight}</p>
        </div>
      </div>
    </footer>
  );
}
