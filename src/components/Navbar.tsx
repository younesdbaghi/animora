import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Menu, User as UserIcon, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { LanguageDropdown } from './LanguageDropdown';

export function Navbar() {
  const { user, unreadCount } = useAuth();
  const { t } = useI18n();
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const isHeroPage = location.pathname === '/';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  const overHero = isHeroPage && !scrolled;

  const navLinks = [
    { to: '/', label: t.nav.home },
    { to: '/experiences', label: t.nav.experiences },
    { to: '/destinations', label: t.nav.destinations },
    { to: '/providers', label: t.nav.providers },
    { to: '/about', label: t.nav.about },
  ];

  const isLinkActive = (to: string) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        overHero
          ? 'bg-gradient-to-b from-deep/85 via-deep/45 to-transparent text-ivory py-4'
          : 'bg-ivory/94 backdrop-blur-md text-forest border-b border-forest/10 shadow-xs py-3'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Left: Official Crest Logo + Wordmark */}
        <Link to="/" className="flex items-center gap-3 shrink-0 group">
          <div className="w-10 h-10 rounded-full bg-offwhite p-0.5 ring-1 ring-gold/60 shadow-xs overflow-hidden flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
            <img
              src="/assets/aistudio/image_ee91f9ef.png"
              alt="ANIMORA"
              className="w-full h-full object-contain rounded-full"
            />
          </div>
          <div className="leading-none">
            <span className="font-serif text-lg sm:text-xl tracking-[0.14em] font-semibold block">
              ANIMORA
            </span>
            <span
              className={`text-[9px] uppercase tracking-[0.2em] block mt-0.5 whitespace-nowrap ${
                overHero ? 'text-gold' : 'text-forest/65'
              }`}
            >
              Sanctuaires & Éthologie
            </span>
          </div>
        </Link>

        {/* Center: Primary Navigation */}
        <nav className="hidden lg:flex items-center gap-6 text-[13.5px] font-medium">
          {navLinks.map((link) => {
            const active = isLinkActive(link.to);
            return (
              <Link
                key={link.to}
                to={link.to}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors ${
                  overHero
                    ? active
                      ? 'text-gold'
                      : 'text-ivory/85 hover:text-ivory'
                    : active
                      ? 'text-forest font-semibold'
                      : 'text-charcoal/75 hover:text-forest'
                }`}
              >
                {link.label}
                {active && (
                  <motion.span
                    layoutId="nav-active-underline"
                    className={`absolute left-0 right-0 -bottom-0.5 h-[2px] rounded-full ${
                      overHero ? 'bg-gold' : 'bg-forest'
                    }`}
                  />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Right: Language Dropdown + Auth / Workspace */}
        <div className="hidden lg:flex items-center gap-3 shrink-0">
          <LanguageDropdown variant={overHero ? 'hero' : 'light'} />

          {user ? (
            <Link
              to="/dashboard"
              className={`flex items-center gap-2 px-4 py-2 rounded-[10px] text-xs font-semibold whitespace-nowrap transition ${
                overHero
                  ? 'bg-ivory text-forest hover:bg-sand'
                  : 'bg-forest text-ivory hover:bg-deep'
              }`}
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span>{user.role === 'LOCATEUR' ? t.nav.locateurPortal : t.nav.clientPortal}</span>
              {unreadCount > 0 && (
                <span className="ml-0.5 px-1.5 py-0.5 rounded-full bg-amber text-white text-[10px] font-mono">
                  {unreadCount}
                </span>
              )}
            </Link>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                to="/login"
                className={`px-3.5 py-2 rounded-[10px] text-xs font-medium whitespace-nowrap transition ${
                  overHero ? 'text-ivory hover:bg-white/10' : 'text-forest hover:bg-sand/70'
                }`}
              >
                {t.nav.signIn}
              </Link>
              <Link
                to="/experiences"
                className={`px-4 py-2 rounded-[10px] text-xs font-semibold whitespace-nowrap transition ${
                  overHero
                    ? 'bg-gold text-deep hover:bg-gold/90'
                    : 'bg-forest text-ivory hover:bg-deep'
                }`}
              >
                {t.nav.discover}
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Right Actions */}
        <div className="flex lg:hidden items-center gap-2 shrink-0">
          <LanguageDropdown variant={overHero ? 'hero' : 'light'} compact />
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label="Menu"
            aria-expanded={mobileOpen}
            className={`p-2 rounded-[10px] transition ${
              overHero ? 'text-ivory hover:bg-white/15' : 'text-forest hover:bg-sand'
            }`}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22 }}
            className="lg:hidden overflow-hidden bg-ivory text-forest border-b border-forest/12 shadow-xl"
          >
            <div className="px-5 py-5 space-y-2">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`block px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                    isLinkActive(link.to)
                      ? 'bg-forest/8 text-forest font-semibold'
                      : 'text-charcoal/80 hover:bg-sand/60'
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              <Link
                to="/bien-etre-animal"
                className="block px-3 py-2.5 rounded-xl text-sm font-medium text-charcoal/80 hover:bg-sand/60"
              >
                {t.nav.welfare}
              </Link>
              <Link
                to="/contact"
                className="block px-3 py-2.5 rounded-xl text-sm font-medium text-charcoal/80 hover:bg-sand/60"
              >
                {t.nav.contact}
              </Link>

              <div className="pt-3 mt-3 border-t border-forest/10 flex flex-col gap-2">
                {user ? (
                  <Link
                    to="/dashboard"
                    className="w-full py-3 px-4 rounded-xl bg-forest text-ivory text-center text-sm font-semibold"
                  >
                    {t.nav.openWorkspace}
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      className="w-full py-2.5 px-4 rounded-xl border border-forest/20 text-center text-sm font-medium text-forest"
                    >
                      {t.nav.signIn}
                    </Link>
                    <Link
                      to="/experiences"
                      className="w-full py-2.5 px-4 rounded-xl bg-forest text-ivory text-center text-sm font-semibold"
                    >
                      {t.nav.discover}
                    </Link>
                  </>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
