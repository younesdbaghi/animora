import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, KeyRound, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useI18n } from '../context/I18nContext';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';

const DEMO_ACCOUNTS = [
  { role: 'LOCATEUR' as const, email: 'locateur@animora.demo', descKey: 'LOCATEUR' as const },
  { role: 'LOCATEUR' as const, email: 'locateur2@animora.demo', descKey: 'LOCATEUR2' as const },
  { role: 'CLIENT' as const, email: 'client@animora.demo', descKey: 'CLIENT' as const },
];

export function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login, demoLogin } = useAuth();
  const { t, trRole, translateError } = useI18n();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirect = searchParams.get('redirect') || '/dashboard';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(email, password);
      navigate(redirect);
    } catch (err) {
      setError(translateError(err instanceof Error ? err.message : 'Unable to sign in'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (demoEmail: string) => {
    setError('');
    setSubmitting(true);
    try {
      await demoLogin(demoEmail);
      navigate('/dashboard');
    } catch (err) {
      setError(translateError(err instanceof Error ? err.message : 'Demo login failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      <Navbar />
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-28 pb-20 w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-6 p-6 sm:p-10 rounded-2xl bg-offwhite border border-forest/12 shadow-xs space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-amber">
              {t.auth.memberAccess}
            </span>
            <h1 className="font-serif text-3xl text-forest">{t.auth.signInTitle}</h1>
            <p className="text-sm text-charcoal/70">{t.auth.signInSub}</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-forest mb-1.5">{t.auth.email}</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nom@domaine.fr"
                className="w-full px-3.5 py-2.5 rounded-lg border border-forest/20 bg-white text-sm focus:outline-none focus:border-forest"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold text-forest">{t.auth.password}</label>
                <Link to="/forgot-password" className="text-xs text-forest hover:underline">
                  {t.auth.forgot}
                </Link>
              </div>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 rounded-lg border border-forest/20 bg-white text-sm focus:outline-none focus:border-forest"
              />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-forest text-ivory text-sm font-semibold hover:bg-deep transition disabled:opacity-50"
            >
              {submitting ? t.auth.signingIn : t.auth.signInBtn}
            </button>
          </form>

          <div className="pt-4 border-t border-forest/10 text-xs text-charcoal/70 flex items-center justify-between">
            <span>{t.auth.newHere}</span>
            <Link to="/register" className="font-semibold text-forest hover:underline">
              {t.auth.createAccountLink}
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 p-6 sm:p-8 rounded-2xl bg-forest text-ivory space-y-5 shadow-md">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-gold">
              <KeyRound className="w-4 h-4" />
              <span>{t.auth.demoHeader}</span>
            </div>
            <h2 className="font-serif text-2xl">{t.auth.demoTitle}</h2>
            <p className="text-xs text-ivory/75 leading-relaxed">
              {t.auth.demoDesc}{' '}
              <code className="px-1.5 py-0.5 rounded bg-white/10 text-gold font-mono">
                AnimoraDemo2026!
              </code>
              .
            </p>
          </div>

          <div className="space-y-3">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                disabled={submitting}
                onClick={() => void handleDemo(acc.email)}
                data-testid={`demo-login-${acc.email}`}
                className="w-full p-4 rounded-xl bg-deep border border-white/12 hover:border-gold/60 transition text-left flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-ivory">{trRole(acc.role)}</div>
                  <div className="text-xs text-ivory/70 mt-0.5 truncate">
                    {acc.email} · {t.auth.demoDescriptions[acc.descKey]}
                  </div>
                </div>
                <span className="text-xs font-semibold text-gold whitespace-nowrap shrink-0">
                  {t.auth.enterBtn}
                </span>
              </button>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function RegisterPage() {
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role') || searchParams.get('type');
  const initialType: 'CLIENT' | 'LOCATEUR' =
    roleParam === 'LOCATEUR' || roleParam === 'provider' ? 'LOCATEUR' : 'CLIENT';

  const [accountType, setAccountType] = useState<'CLIENT' | 'LOCATEUR'>(initialType);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [organizationName, setOrganizationName] = useState('');
  const [city, setCity] = useState('');
  const [error, setError] = useState('');
  const [verifyToken, setVerifyToken] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { refreshUser } = useAuth();
  const { t, translateError } = useI18n();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await apiFetch<{ verificationToken: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          name,
          email,
          phone,
          password,
          accountType,
          organizationName: accountType === 'LOCATEUR' ? organizationName : undefined,
          city: accountType === 'LOCATEUR' ? city : undefined,
        }),
      });
      setVerifyToken(res.verificationToken);
      await refreshUser();
    } catch (err) {
      setError(translateError(err instanceof Error ? err.message : 'Unable to register'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      <Navbar />
      <main className="flex-1 max-w-xl mx-auto px-4 pt-28 pb-20 w-full">
        <div className="p-6 sm:p-10 rounded-2xl bg-offwhite border border-forest/12 shadow-xs space-y-6">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-amber">
              {t.auth.joinKicker}
            </span>
            <h1 className="font-serif text-3xl text-forest">{t.auth.registerTitle}</h1>
          </div>

          {verifyToken ? (
            <div className="p-5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-4">
              <div className="flex items-center gap-2 font-semibold text-emerald-950">
                <CheckCircle2 className="w-5 h-5 text-leaf" />
                <span>{t.auth.regComplete}</span>
              </div>
              <p className="text-xs text-emerald-900">{t.auth.regActiveMsg}</p>
              <div className="flex flex-wrap gap-3">
                <Link
                  to={`/verify-email?token=${verifyToken}`}
                  className="px-4 py-2 rounded-lg bg-forest text-ivory text-xs font-medium"
                >
                  {t.auth.verifyEmailNow}
                </Link>
                <button
                  type="button"
                  onClick={() => navigate('/dashboard')}
                  className="px-4 py-2 rounded-lg border border-forest/20 text-xs font-semibold text-forest"
                >
                  {t.auth.openWorkspace}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-ivory border border-forest/12">
                <button
                  type="button"
                  onClick={() => setAccountType('CLIENT')}
                  className={`py-2.5 rounded-lg text-xs font-semibold transition ${
                    accountType === 'CLIENT' ? 'bg-forest text-ivory' : 'text-charcoal'
                  }`}
                >
                  {t.auth.guestRole}
                </button>
                <button
                  type="button"
                  onClick={() => setAccountType('LOCATEUR')}
                  className={`py-2.5 rounded-lg text-xs font-semibold transition ${
                    accountType === 'LOCATEUR' ? 'bg-forest text-ivory' : 'text-charcoal'
                  }`}
                >
                  {t.auth.partnerRole}
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-forest mb-1">{t.auth.fullName}</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-forest/20 bg-white text-sm"
                />
              </div>

              {accountType === 'LOCATEUR' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-forest mb-1">{t.auth.sanctuaryName}</label>
                    <input
                      type="text"
                      required
                      value={organizationName}
                      onChange={(e) => setOrganizationName(e.target.value)}
                      placeholder="Domaine des..."
                      className="w-full px-3.5 py-2.5 rounded-lg border border-forest/20 bg-white text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-forest mb-1">{t.auth.city}</label>
                    <input
                      type="text"
                      required
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Annecy"
                      className="w-full px-3.5 py-2.5 rounded-lg border border-forest/20 bg-white text-sm"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-forest mb-1">{t.auth.email}</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-forest/20 bg-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-forest mb-1">{t.auth.phoneOptional}</label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-forest/20 bg-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-forest mb-1">{t.auth.passwordMin}</label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-forest/20 bg-white text-sm"
                />
              </div>

              {error && <div className="p-3 rounded-lg bg-red-50 text-xs text-red-800 border border-red-200">{error}</div>}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-forest text-ivory text-sm font-semibold hover:bg-deep transition"
              >
                {submitting ? t.auth.creatingBtn : t.auth.createBtn}
              </button>
            </form>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function ForgotPasswordPage() {
  const { t } = useI18n();
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState('');
  const [previewToken, setPreviewToken] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ message: string; previewResetToken?: string }>('/api/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    setMsg(res.message);
    if (res.previewResetToken) setPreviewToken(res.previewResetToken);
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      <Navbar />
      <main className="flex-1 max-w-md mx-auto px-4 pt-32 pb-20 w-full">
        <div className="p-8 rounded-2xl bg-offwhite border border-forest/12 space-y-5">
          <h1 className="font-serif text-3xl text-forest">{t.auth.resetPwdTitle}</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.auth.accountEmailPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-lg border border-forest/20 bg-white text-sm"
            />
            <button type="submit" className="w-full py-3 rounded-xl bg-forest text-ivory text-sm font-semibold">
              {t.auth.requestResetBtn}
            </button>
          </form>
          {msg && <p className="text-xs text-leaf font-medium">{msg}</p>}
          {previewToken && (
            <div className="p-3 rounded-lg bg-ivory border border-forest/15 text-xs space-y-2">
              <div>{t.auth.previewTokenIssued}</div>
              <Link to={`/reset-password?token=${previewToken}`} className="font-semibold text-forest underline">
                {t.auth.continueReset}
              </Link>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function ResetPasswordPage() {
  const { t, translateError } = useI18n();
  const [searchParams] = useSearchParams();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<{ ok?: string; err?: string }>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus({});
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token, password }),
      });
      setStatus({ ok: res.message });
    } catch (err) {
      setStatus({ err: translateError(err instanceof Error ? err.message : 'Reset failed') });
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      <Navbar />
      <main className="flex-1 max-w-md mx-auto px-4 pt-32 pb-20 w-full">
        <div className="p-8 rounded-2xl bg-offwhite border border-forest/12 space-y-5">
          <h1 className="font-serif text-3xl text-forest">{t.auth.setNewPwdTitle}</h1>
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder={t.auth.resetTokenPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-lg border border-forest/20 bg-white text-sm font-mono"
            />
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t.auth.newPwdPlaceholder}
              className="w-full px-3.5 py-2.5 rounded-lg border border-forest/20 bg-white text-sm"
            />
            <button type="submit" className="w-full py-3 rounded-xl bg-forest text-ivory text-sm font-semibold">
              {t.auth.updatePwdBtn}
            </button>
          </form>
          {status.ok && (
            <div className="text-xs text-leaf font-medium space-y-2">
              <p>{status.ok}</p>
              <Link to="/login" className="font-semibold underline">
                {t.auth.proceedSignIn}
              </Link>
            </div>
          )}
          {status.err && <p className="text-xs text-red-700">{status.err}</p>}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function VerifyEmailPage() {
  const { t, translateError } = useI18n();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const { refreshUser } = useAuth();

  const handleVerify = async () => {
    setMsg('');
    setErr('');
    try {
      const res = await apiFetch<{ message: string }>('/api/auth/verify-email', {
        method: 'POST',
        body: JSON.stringify({ token }),
      });
      setMsg(res.message);
      await refreshUser();
    } catch (e) {
      setErr(translateError(e instanceof Error ? e.message : 'Verification failed'));
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-ivory">
      <Navbar />
      <main className="flex-1 max-w-md mx-auto px-4 pt-32 pb-20 w-full">
        <div className="p-8 rounded-2xl bg-offwhite border border-forest/12 text-center space-y-5">
          <ShieldCheck className="w-10 h-10 text-forest mx-auto" />
          <h1 className="font-serif text-3xl text-forest">{t.auth.emailVerifyTitle}</h1>
          <p className="text-xs text-charcoal/70 font-mono break-all">{token || t.auth.noTokenProvided}</p>
          <button
            type="button"
            onClick={handleVerify}
            className="w-full py-3 rounded-xl bg-forest text-ivory text-sm font-semibold"
          >
            {t.auth.confirmVerifyBtn}
          </button>
          {msg && <p className="text-xs text-leaf font-medium">{msg}</p>}
          {err && <p className="text-xs text-red-700">{err}</p>}
        </div>
      </main>
      <Footer />
    </div>
  );
}
