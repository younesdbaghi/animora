import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronLeft, ChevronRight, Compass, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { GuideProgress } from '../types';

const STORAGE_KEY_PREFIX = 'animora_guide_v1_';

export function OnboardingGuide({
  forceOpen,
  onForceOpenHandled,
}: {
  forceOpen?: boolean;
  onForceOpenHandled?: () => void;
}) {
  const { user, updatePreferences } = useAuth();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [visible, setVisible] = useState(false);
  const [confirmSkip, setConfirmSkip] = useState(false);
  const [progress, setProgress] = useState<GuideProgress>({
    completed: false,
    skipped: false,
    currentStep: 1,
    maxStepReached: 1,
  });

  // Load initial state from user.guideProgress or localStorage
  useEffect(() => {
    if (!user) return;
    let initial: GuideProgress = user.guideProgress || {
      completed: false,
      skipped: false,
      currentStep: 1,
      maxStepReached: 1,
    };

    try {
      const localRaw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${user.id}`);
      if (localRaw) {
        const parsed = JSON.parse(localRaw) as Partial<GuideProgress>;
        initial = {
          completed: Boolean(parsed.completed ?? initial.completed),
          skipped: Boolean(parsed.skipped ?? initial.skipped),
          currentStep: Math.min(5, Math.max(1, Number(parsed.currentStep ?? initial.currentStep ?? 1))),
          maxStepReached: Math.min(5, Math.max(1, Number(parsed.maxStepReached ?? initial.maxStepReached ?? 1))),
        };
      }
    } catch {
      // ignore localStorage read failure
    }

    setProgress(initial);
    setVisible(!initial.completed && !initial.skipped);
  }, [user?.id]);

  // Relaunch explicitly from Settings or header button
  useEffect(() => {
    if (forceOpen && user) {
      const resetState: GuideProgress = {
        completed: false,
        skipped: false,
        currentStep: 1,
        maxStepReached: Math.max(progress.maxStepReached, 1),
      };
      setProgress(resetState);
      setConfirmSkip(false);
      setVisible(true);
      persistProgress(resetState);
      onForceOpenHandled?.();
    }
  }, [forceOpen]);

  const persistProgress = (next: GuideProgress) => {
    if (!user) return;
    setProgress(next);
    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}${user.id}`, JSON.stringify(next));
    } catch {
      // ignore
    }
    void updatePreferences({ guideProgress: next });
  };

  if (!user) return null;

  const isLocateur = user.role === 'LOCATEUR';
  const steps = isLocateur ? t.guide.locateurSteps : t.guide.clientSteps;
  const totalSteps = steps.length;
  const stepIndex = Math.min(totalSteps - 1, Math.max(0, progress.currentStep - 1));
  const current = steps[stepIndex];
  const stepFormatted = `${String(stepIndex + 1).padStart(2, '0')} / ${String(totalSteps).padStart(2, '0')}`;
  const pct = ((stepIndex + 1) / totalSteps) * 100;

  const handlePrev = () => {
    if (stepIndex <= 0) return;
    setConfirmSkip(false);
    persistProgress({
      ...progress,
      currentStep: stepIndex,
    });
  };

  const handleNext = () => {
    if (stepIndex >= totalSteps - 1) return;
    const nextStep = stepIndex + 2;
    setConfirmSkip(false);
    persistProgress({
      ...progress,
      currentStep: nextStep,
      maxStepReached: Math.max(progress.maxStepReached, nextStep),
    });
  };

  const handleFinish = () => {
    setConfirmSkip(false);
    setVisible(false);
    persistProgress({
      completed: true,
      skipped: false,
      currentStep: totalSteps,
      maxStepReached: totalSteps,
    });
  };

  const handleRequestSkip = () => {
    if (stepIndex >= 1 && !confirmSkip) {
      setConfirmSkip(true);
      return;
    }
    setConfirmSkip(false);
    setVisible(false);
    persistProgress({
      ...progress,
      skipped: true,
    });
  };

  const handleActionClick = () => {
    navigate(current.to);
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.aside
          initial={{ opacity: 0, y: 24, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 18, scale: 0.98 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          aria-label={isLocateur ? t.guide.titleLocateur : t.guide.titleClient}
          data-testid="onboarding-guide"
          className="fixed bottom-4 right-4 left-4 sm:left-auto sm:w-[410px] z-40 rounded-2xl bg-forest text-ivory border border-gold/30 shadow-2xl overflow-hidden"
        >
          {/* Progress Line */}
          <div className="h-1.5 w-full bg-white/10">
            <motion.div
              className="h-full bg-gold"
              initial={false}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            />
          </div>

          <div className="p-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-gold/15 border border-gold/30 flex items-center justify-center shrink-0">
                  <Compass className="w-4 h-4 text-gold" />
                </div>
                <span className="text-[11px] uppercase tracking-[0.18em] text-gold font-semibold truncate">
                  {isLocateur ? t.guide.titleLocateur : t.guide.titleClient}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  data-testid="onboarding-step-counter"
                  className="font-mono text-xs font-semibold text-sage tabular-nums"
                >
                  {stepFormatted}
                </span>
                <button
                  type="button"
                  onClick={handleRequestSkip}
                  aria-label={t.guide.skip}
                  className="p-1 rounded-lg text-ivory/60 hover:text-ivory hover:bg-white/10 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {confirmSkip ? (
              <div className="rounded-xl bg-deep/90 border border-white/15 p-4 space-y-3">
                <p className="font-serif text-base text-ivory">{t.guide.confirmSkipTitle}</p>
                <p className="text-xs text-ivory/75 leading-relaxed">{t.guide.confirmSkipBody}</p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setConfirmSkip(false);
                      setVisible(false);
                      persistProgress({ ...progress, skipped: true });
                    }}
                    className="px-3.5 py-2 rounded-lg bg-white/10 text-ivory text-xs font-medium hover:bg-white/20 transition"
                  >
                    {t.guide.confirmSkipYes}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmSkip(false)}
                    className="px-3.5 py-2 rounded-lg bg-gold text-deep text-xs font-semibold hover:bg-gold/90 transition"
                  >
                    {t.guide.confirmSkipNo}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <AnimatePresence mode="wait">
                  <motion.div
                    key={stepIndex}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    transition={{ duration: 0.2 }}
                    className="space-y-2"
                  >
                    <h4 className="font-serif text-lg text-ivory leading-snug">{current.title}</h4>
                    <p className="text-xs text-ivory/80 leading-relaxed">{current.desc}</p>
                    <button
                      type="button"
                      onClick={handleActionClick}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-gold hover:text-sage transition pt-1"
                    >
                      <span>{current.ctaLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </motion.div>
                </AnimatePresence>

                <div className="mt-4 pt-3.5 border-t border-white/12 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={handleRequestSkip}
                    className="text-xs text-ivory/65 hover:text-ivory transition"
                  >
                    {t.guide.skip}
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handlePrev}
                      disabled={stepIndex === 0}
                      className="px-3 py-1.5 rounded-lg border border-white/20 text-xs font-medium text-ivory hover:bg-white/10 disabled:opacity-35 disabled:cursor-not-allowed flex items-center gap-1 transition"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>{t.guide.prev}</span>
                    </button>

                    {stepIndex < totalSteps - 1 ? (
                      <button
                        type="button"
                        onClick={handleNext}
                        data-testid="onboarding-next-btn"
                        className="px-3.5 py-1.5 rounded-lg bg-gold text-deep text-xs font-semibold hover:bg-gold/90 flex items-center gap-1 transition"
                      >
                        <span>{t.guide.next}</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleFinish}
                        data-testid="onboarding-finish-btn"
                        className="px-3.5 py-1.5 rounded-lg bg-leaf text-ivory text-xs font-semibold hover:opacity-95 flex items-center gap-1.5 transition"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{t.guide.finish}</span>
                      </button>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
