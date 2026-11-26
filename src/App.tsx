import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider, useI18n } from './context/I18nContext';

const HomePage = lazy(() => import('./pages/HomePage'));
const ExperiencesPage = lazy(() => import('./pages/ExperiencesPage'));
const ExperienceDetailPage = lazy(() => import('./pages/ExperienceDetailPage'));
const ProviderProfilePage = lazy(() => import('./pages/ProviderProfilePage'));
const ProvidersListPage = lazy(() =>
  import('./pages/PublicInfoPages').then((m) => ({ default: m.ProvidersListPage }))
);
const DestinationsPage = lazy(() =>
  import('./pages/PublicInfoPages').then((m) => ({ default: m.DestinationsPage }))
);
const AboutPage = lazy(() =>
  import('./pages/PublicInfoPages').then((m) => ({ default: m.AboutPage }))
);
const WelfareCharterPage = lazy(() =>
  import('./pages/PublicInfoPages').then((m) => ({ default: m.WelfareCharterPage }))
);
const FaqPage = lazy(() =>
  import('./pages/PublicInfoPages').then((m) => ({ default: m.FaqPage }))
);
const CguPage = lazy(() =>
  import('./pages/PublicInfoPages').then((m) => ({ default: m.CguPage }))
);
const PrivacyPage = lazy(() =>
  import('./pages/PublicInfoPages').then((m) => ({ default: m.PrivacyPage }))
);
const ContactPage = lazy(() =>
  import('./pages/PublicInfoPages').then((m) => ({ default: m.ContactPage }))
);
const LoginPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.RegisterPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.ResetPasswordPage }))
);
const VerifyEmailPage = lazy(() =>
  import('./pages/AuthPages').then((m) => ({ default: m.VerifyEmailPage }))
);
const DashboardRouter = lazy(() => import('./pages/dashboard/DashboardRouter'));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 20_000,
      retry: 1,
    },
  },
});

function PageLoader() {
  const { t } = useI18n();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-ivory text-forest text-sm font-medium">
      <img
        src="/assets/aistudio/image_ee91f9ef.png"
        alt="ANIMORA"
        className="w-11 h-11 rounded-full border border-forest/15 animate-pulse"
      />
      <span>{t.common.loadingApp}</span>
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <LanguageProvider>
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <BrowserRouter>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/experiences" element={<ExperiencesPage />} />
                  <Route path="/experiences/:slug" element={<ExperienceDetailPage />} />
                  <Route path="/providers" element={<ProvidersListPage />} />
                  <Route path="/providers/:slug" element={<ProviderProfilePage />} />
                  <Route path="/destinations" element={<DestinationsPage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/bien-etre-animal" element={<WelfareCharterPage />} />
                  <Route path="/faq" element={<FaqPage />} />
                  <Route path="/cgu" element={<CguPage />} />
                  <Route path="/confidentialite" element={<PrivacyPage />} />
                  <Route path="/contact" element={<ContactPage />} />

                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/verify-email" element={<VerifyEmailPage />} />

                  <Route path="/auth/login" element={<LoginPage />} />
                  <Route path="/auth/register" element={<RegisterPage />} />
                  <Route path="/auth/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/auth/reset-password" element={<ResetPasswordPage />} />
                  <Route path="/auth/verify-email" element={<VerifyEmailPage />} />

                  <Route path="/dashboard" element={<DashboardRouter />} />
                  <Route path="/dashboard/*" element={<DashboardRouter />} />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </BrowserRouter>
          </AuthProvider>
        </QueryClientProvider>
      </LanguageProvider>
    </MotionConfig>
  );
}
