import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { api, ApiError } from '../lib/api';
import { Button, Card, Field } from '../components/ui';
import { useTheme } from '../lib/theme';

type Mode = 'login' | 'signup' | 'forgot';

export default function AuthPage({ mode }: { mode: Mode }) {
  const { login, signup, refresh } = useAuth();
  const navigate = useNavigate();
  const { resolved, toggle } = useTheme();

  const [identifier, setIdentifier] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  // password reset flow (token returned by the API when no mail provider is configured)
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (mode === 'login') {
        const session = await login(identifier.trim(), password);
        navigate(session.profile?.onboardingComplete ? '/app' : '/onboarding', { replace: true });
      } else if (mode === 'signup') {
        const session = await signup({ email: email.trim(), password, name: name.trim() || undefined });
        navigate(session.profile?.onboardingComplete ? '/app' : '/onboarding', { replace: true });
      } else {
        const result = await api<{ ok: boolean; resetToken?: string; message: string }>('/auth/forgot-password', {
          method: 'POST',
          body: { email: email.trim() },
        });
        setInfo(result.message);
        if (result.resetToken) setResetToken(result.resetToken);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function completeReset(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      await api('/auth/reset-password', { method: 'POST', body: { token: resetToken.trim(), password: newPassword } });
      setInfo('Password updated. You can sign in now.');
      setResetToken('');
      setNewPassword('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reset the password.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="app-gradient flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 via-violet-500 to-mint-500 text-lg text-white">✦</span>
          <span className="font-display text-sm font-extrabold tracking-tight">NOVA ENGLISH AI</span>
        </Link>
        <button onClick={toggle} className="rounded-xl p-2 text-lg hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Toggle theme">
          {resolved === 'dark' ? '☀️' : '🌙'}
        </button>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 pb-12">
        <Card className="animate-in-up">
          <h1 className="font-display text-2xl font-extrabold tracking-tight">
            {mode === 'login' ? 'Welcome back' : mode === 'signup' ? 'Create your account' : 'Reset your password'}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {mode === 'login'
              ? 'Sign in to continue your English practice.'
              : mode === 'signup'
                ? 'Your progress, streaks and conversations stay saved.'
                : 'We will give you a secure reset token.'}
          </p>

          {error && (
            <div role="alert" className="mt-4 rounded-xl bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}
          {info && (
            <div role="status" className="mt-4 rounded-xl bg-mint-500/10 px-3 py-2 text-sm font-medium text-emerald-700 dark:text-mint-400">
              {info}
            </div>
          )}

          <form onSubmit={submit} className="mt-4 space-y-3">
            {mode === 'login' && (
              <Field label="Email or username" hint="Admin account: username manu">
                <input
                  className="field"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@example.com or manu"
                  autoComplete="username"
                  required
                />
              </Field>
            )}
            {mode !== 'login' && (
              <Field label="Email">
                <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" required />
              </Field>
            )}
            {mode === 'signup' && (
              <Field label="Your name" hint="Used in your welcome message.">
                <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Manu" autoComplete="name" />
              </Field>
            )}
            {mode !== 'forgot' && (
              <Field label="Password" hint={mode === 'signup' ? 'At least 8 characters.' : undefined}>
                <input
                  className="field"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  minLength={8}
                  required
                />
              </Field>
            )}
            <Button type="submit" full size="lg" loading={busy}>
              {mode === 'login' ? 'Sign in' : mode === 'signup' ? 'Create account' : 'Send reset token'}
            </Button>
          </form>

          {mode === 'forgot' && resetToken && (
            <form onSubmit={completeReset} className="mt-4 space-y-3 rounded-2xl border border-slate-200/70 p-3 dark:border-white/10">
              <Field label="Reset token" hint="Paste the token you received.">
                <input className="field font-mono text-xs" value={resetToken} onChange={(e) => setResetToken(e.target.value)} required />
              </Field>
              <Field label="New password">
                <input className="field" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={8} required />
              </Field>
              <Button type="submit" variant="mint" full loading={busy}>
                Set new password
              </Button>
            </form>
          )}

          <div className="mt-4 space-y-2 text-center text-xs text-slate-500 dark:text-slate-400">
            {mode === 'login' ? (
              <>
                <p>
                  New here?{' '}
                  <Link to="/onboarding" className="font-bold text-brand-600 dark:text-brand-300">
                    Start free
                  </Link>
                </p>
                <p>
                  <Link to="/forgot" className="font-semibold hover:underline">
                    Forgot password?
                  </Link>
                </p>
              </>
            ) : (
              <p>
                Already have an account?{' '}
                <Link to="/login" className="font-bold text-brand-600 dark:text-brand-300">
                  Sign in
                </Link>
              </p>
            )}
            <button
              type="button"
              onClick={() => refresh()}
              className="text-[11px] font-semibold text-slate-400 hover:underline"
            >
              Refresh session
            </button>
          </div>
        </Card>
        <p className="mt-4 text-center text-[11px] text-slate-400">
          Demo learner: demo@novaenglish.ai / demo1234
        </p>
      </main>
    </div>
  );
}
