import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, ChevronDown } from 'lucide-react';
import { useI18n, Language } from '../context/I18nContext';
import { useAuth } from '../context/AuthContext';

function FlagIcon({ code }: { code: Language }) {
  if (code === 'fr') {
    return (
      <svg
        width="18"
        height="13"
        viewBox="0 0 18 13"
        aria-hidden="true"
        className="rounded-[2px] shadow-xs ring-1 ring-black/10 shrink-0"
      >
        <rect width="6" height="13" x="0" fill="#002395" />
        <rect width="6" height="13" x="6" fill="#FFFFFF" />
        <rect width="6" height="13" x="12" fill="#ED2939" />
      </svg>
    );
  }
  return (
    <svg
      width="18"
      height="13"
      viewBox="0 0 18 13"
      aria-hidden="true"
      className="rounded-[2px] shadow-xs ring-1 ring-black/10 shrink-0"
    >
      <rect width="18" height="13" fill="#012169" />
      <path d="M0 0 L18 13 M18 0 L0 13" stroke="#FFFFFF" strokeWidth="2.4" />
      <path d="M0 0 L18 13 M18 0 L0 13" stroke="#C8102E" strokeWidth="1.2" />
      <path d="M9 0 V13 M0 6.5 H18" stroke="#FFFFFF" strokeWidth="3.4" />
      <path d="M9 0 V13 M0 6.5 H18" stroke="#C8102E" strokeWidth="2" />
    </svg>
  );
}

const OPTIONS: Array<{ code: Language; label: string; short: string }> = [
  { code: 'fr', label: 'Français', short: 'FR' },
  { code: 'en', label: 'English', short: 'EN' },
];

export function LanguageDropdown({
  variant = 'light',
  compact = false,
}: {
  variant?: 'light' | 'dark' | 'hero';
  compact?: boolean;
}) {
  const { lang, setLang } = useI18n();
  const { user, updatePreferences } = useAuth();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const current = OPTIONS.find((o) => o.code === lang) || OPTIONS[0];

  const handleSelect = (code: Language) => {
    setLang(code);
    setOpen(false);
    if (user) {
      void updatePreferences({ languagePref: code });
    }
  };

  const buttonClasses =
    variant === 'hero'
      ? 'border-white/25 bg-white/10 text-ivory hover:bg-white/20'
      : variant === 'dark'
        ? 'border-white/20 bg-deep text-ivory hover:bg-white/10'
        : 'border-forest/20 bg-offwhite text-forest hover:bg-sand/60';

  return (
    <div ref={containerRef} className="relative inline-block shrink-0">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={lang === 'fr' ? 'Choisir la langue' : 'Choose language'}
        data-testid="language-dropdown-trigger"
        className={`flex items-center gap-2 px-3 py-1.5 rounded-[10px] border text-xs font-medium whitespace-nowrap transition ${buttonClasses}`}
      >
        <FlagIcon code={current.code} />
        <span>{compact ? current.short : current.label}</span>
        <ChevronDown
          className={`w-3.5 h-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            initial={{ opacity: 0, y: -6, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
            className="absolute right-0 mt-2 w-40 rounded-xl bg-offwhite border border-forest/15 shadow-xl py-1.5 z-50 text-charcoal"
          >
            {OPTIONS.map((opt) => {
              const selected = opt.code === lang;
              return (
                <li key={opt.code} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    data-testid={`language-option-${opt.code}`}
                    onClick={() => handleSelect(opt.code)}
                    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 text-xs text-left transition ${
                      selected
                        ? 'bg-forest/8 text-forest font-semibold'
                        : 'text-charcoal hover:bg-ivory'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <FlagIcon code={opt.code} />
                      <span>{opt.label}</span>
                    </span>
                    {selected && <Check className="w-3.5 h-3.5 text-leaf" />}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
