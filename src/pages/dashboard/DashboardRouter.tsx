import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../context/I18nContext';
import { OnboardingGuide } from '../../components/OnboardingGuide';
import ClientDashboard from './ClientDashboard';
import LocateurDashboard from './LocateurDashboard';

export default function DashboardRouter() {
  const { user, loading } = useAuth();
  const { t } = useI18n();
  const [guideForceOpen, setGuideForceOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ivory text-forest text-sm">
        {t.common.loadingWorkspace}
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login?redirect=/dashboard" replace />;
  }

  const relaunchGuide = () => setGuideForceOpen(true);

  return (
    <>
      {user.role === 'LOCATEUR' ? (
        <LocateurDashboard onRelaunchGuide={relaunchGuide} />
      ) : (
        <ClientDashboard onRelaunchGuide={relaunchGuide} />
      )}
      <OnboardingGuide
        forceOpen={guideForceOpen}
        onForceOpenHandled={() => setGuideForceOpen(false)}
      />
    </>
  );
}
