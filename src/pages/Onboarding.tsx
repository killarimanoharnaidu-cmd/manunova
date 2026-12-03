import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, ApiError } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';
import { Button, Card, ProgressBar, Spinner } from '../components/ui';

const languages = [
  { name: 'Telugu', native: 'తెలుగు', icon: '🪔' },
  { name: 'Hindi', native: 'हिन्दी', icon: '🕉️' },
  { name: 'Tamil', native: 'தமிழ்', icon: '🎻' },
  { name: 'Kannada', native: 'ಕನ್ನಡ', icon: '🌾' },
  { name: 'Malayalam', native: 'മലയാളം', icon: '🛶' },
  { name: 'English', native: 'English', icon: '🌍' },
];

const levels = [
  { name: 'Beginner', desc: 'I know a few words and simple sentences.', icon: '🌱' },
  { name: 'Elementary', desc: 'I can make basic sentences but I get stuck.', icon: '🌿' },
  { name: 'Intermediate', desc: 'I can talk about daily topics with effort.', icon: '🌳' },
  { name: 'Advanced', desc: 'I want polish, fluency and professional English.', icon: '🏔️' },
];

const goals = [
  { name: 'Speak fluently', icon: '🗣️' },
  { name: 'Improve grammar', icon: '✍️' },
  { name: 'Improve pronunciation', icon: '🎧' },
  { name: 'Improve vocabulary', icon: '🔤' },
  { name: 'Prepare for interviews', icon: '💼' },
];

const times = [5, 10, 15, 30];

export default function Onboarding() {
  const { session, signup, applySession, refresh } = useAuth();
  const navigate = useNavigate();
  const { resolved, toggle } = useTheme();

  const [step, setStep] = useState(0);
  const [nativeLanguage, setNativeLanguage] = useState(session?.profile?.nativeLanguage ?? '');
  const [englishLevel, setEnglishLevel] = useState(session?.profile?.englishLevel ?? '');
  const [goal, setGoal] = useState(session?.profile?.goal ?? '');
  const [dailyMinutes, setDailyMinutes] = useState<number>(0);

  const [name, setName] = useState(session?.user.name ?? '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalSteps = 6;
  const progress = (step / (totalSteps - 1)) * 100;

  const canContinue = useMemo(() => {
    if (step === 1) return Boolean(nativeLanguage);
    if (step === 2) return Boolean(englishLevel);
    if (step === 3) return Boolean(goal);
    if (step === 4) return Boolean(dailyMinutes);
    if (step === 5) return session ? Boolean(name.trim()) : email.includes('@') && password.length >= 8;
    return true;
  }, [step, nativeLanguage, englishLevel, goal, dailyMinutes, session, name, email, password]);

  async function finish() {
    setError(null);
    setBusy(true);
    try {
      if (!session) {
        await signup({ email: email.trim(), password, name: name.trim() || undefined });
      }
      const response = await api<Record<string, unknown>>('/auth/onboarding', {
        method: 'POST',
        body: {
          nativeLanguage,
          englishLevel,
          goal,
          dailyMinutes,
          name: name.trim() || undefined,
        },
      });
      applySession(response as any);
      await refresh();
      navigate('/app', { replace: true });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save your plan. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const selectedCard = (active: boolean) =>
    `w-full rounded-2xl border p-4 text-left transition ${
      active
        ? 'border-brand-500 bg-brand-500/10 ring-2 ring-brand-500/30'
        : 'border-slate-200/80 hover:border-brand-400/60 hover:bg-brand-500/5 dark:border-white/10'
    }`;

  return (
    <div className="app-gradient min-h-dvh">
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between px-4 py-4">
        <span className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-mint-500 text-white">✦</span>
          <span className="font-display text-xs font-extrabold tracking-[0.14em]">NOVA ENGLISH AI</span>
        </span>
        <div className="flex items-center gap-2">
          {session && (
            <button onClick={() => navigate('/app')} className="text-xs font-semibold text-slate-500 hover:underline dark:text-slate-400">
              Skip
            </button>
          )}
          <button onClick={toggle} className="rounded-xl p-2 text-base hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Toggle theme">
            {resolved === 'dark' ? '☀️' : '🌙'}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-2xl px-4 pb-16">
        <div className="mb-5">
          <div className="mb-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wide text-slate-400">
            <span>Step {step + 1} of {totalSteps}</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <ProgressBar value={progress} />
        </div>

        <Card className="animate-in-up">
          {step === 0 && (
            <div className="text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-brand-500 via-violet-500 to-mint-500 text-4xl text-white shadow-xl shadow-brand-600/30">
                ✦
              </div>
              <h1 className="mt-5 font-display text-2xl font-extrabold tracking-tight sm:text-3xl">Welcome to NOVA</h1>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-500 dark:text-slate-400">
                Your personal AI English teacher. In the next 60 seconds we will build a learning plan for your language, level and goal.
              </p>
              <div className="mt-5 grid gap-2 text-left sm:grid-cols-3">
                {[
                  { icon: '🎙️', label: 'Voice practice' },
                  { icon: '✍️', label: 'Grammar fixes' },
                  { icon: '📈', label: 'Daily progress' },
                ].map((item) => (
                  <div key={item.label} className="rounded-2xl bg-slate-50 p-3 text-center dark:bg-white/5">
                    <div className="text-xl">{item.icon}</div>
                    <div className="mt-1 text-xs font-semibold">{item.label}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {step === 1 && (
            <div>
              <h1 className="font-display text-xl font-bold">Which language do you think in?</h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">NOVA explains hard concepts in this language when you need it.</p>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                {languages.map((language) => (
                  <button key={language.name} onClick={() => setNativeLanguage(language.name)} className={selectedCard(nativeLanguage === language.name)}>
                    <span className="flex items-center gap-3">
                      <span className="text-xl">{language.icon}</span>
                      <span>
                        <span className="block text-sm font-bold">{language.native}</span>
                        <span className="block text-[11px] font-medium uppercase tracking-wide text-slate-400">{language.name}</span>
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 2 && (
            <div>
              <h1 className="font-display text-xl font-bold">How is your English today?</h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Be honest — NOVA adapts every lesson to your level.</p>
              <div className="mt-4 space-y-2">
                {levels.map((level) => (
                  <button key={level.name} onClick={() => setEnglishLevel(level.name)} className={selectedCard(englishLevel === level.name)}>
                    <span className="flex items-start gap-3">
                      <span className="text-xl">{level.icon}</span>
                      <span>
                        <span className="block text-sm font-bold">{level.name}</span>
                        <span className="block text-xs text-slate-500 dark:text-slate-400">{level.desc}</span>
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div>
              <h1 className="font-display text-xl font-bold">What is your main goal?</h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Your plan and daily challenge will focus on this.</p>
              <div className="mt-4 space-y-2">
                {goals.map((option) => (
                  <button key={option.name} onClick={() => setGoal(option.name)} className={selectedCard(goal === option.name)}>
                    <span className="flex items-center gap-3 text-sm font-bold">
                      <span className="text-xl">{option.icon}</span>
                      {option.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 4 && (
            <div>
              <h1 className="font-display text-xl font-bold">How much time can you give daily?</h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Short, daily practice beats one long session.</p>
              <div className="mt-4 grid grid-cols-2 gap-2">
                {times.map((minutes) => (
                  <button key={minutes} onClick={() => setDailyMinutes(minutes)} className={`${selectedCard(dailyMinutes === minutes)} text-center`}>
                    <span className="block font-display text-2xl font-extrabold">{minutes}</span>
                    <span className="block text-[11px] font-semibold uppercase tracking-wide text-slate-400">minutes / day</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {step === 5 && (
            <div>
              <h1 className="font-display text-xl font-bold">{session ? 'Confirm your details' : 'Create your account'}</h1>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                {session ? 'Your plan is ready. Add your name so NOVA can greet you.' : 'Your progress, streak and conversations are saved to this account.'}
              </p>

              {error && (
                <div role="alert" className="mt-3 rounded-xl bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-600 dark:text-rose-300">
                  {error}
                </div>
              )}

              <div className="mt-4 space-y-3">
                <label className="block">
                  <span className="label">Your name</span>
                  <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Manu" autoComplete="name" />
                </label>
                {!session && (
                  <>
                    <label className="block">
                      <span className="label">Email</span>
                      <input className="field" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" />
                    </label>
                    <label className="block">
                      <span className="label">Password</span>
                      <input
                        className="field"
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 8 characters"
                        autoComplete="new-password"
                      />
                    </label>
                  </>
                )}
                <div className="rounded-2xl bg-slate-50 p-3 text-xs dark:bg-white/5">
                  <p className="font-bold uppercase tracking-wide text-slate-400">Your plan</p>
                  <p className="mt-1 font-semibold">
                    {englishLevel || 'Beginner'} · {goal || 'Speak fluently'} · {dailyMinutes || 10} min/day · explained in {nativeLanguage || 'English'}
                  </p>
                </div>
                <p className="text-[11px] text-slate-400">
                  Already have an account?{' '}
                  <button type="button" onClick={() => navigate('/login')} className="font-semibold text-brand-600 dark:text-brand-300">
                    Sign in
                  </button>
                </p>
              </div>
            </div>
          )}

          <div className="mt-5 flex items-center gap-2">
            {step > 0 && (
              <Button variant="secondary" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={busy}>
                Back
              </Button>
            )}
            {step < totalSteps - 1 ? (
              <Button full onClick={() => setStep((s) => Math.min(totalSteps - 1, s + 1))} disabled={!canContinue}>
                Continue
              </Button>
            ) : (
              <Button full size="lg" variant="mint" onClick={finish} disabled={!canContinue || busy}>
                {busy ? <><Spinner /> Creating your plan…</> : 'Start learning →'}
              </Button>
            )}
          </div>
        </Card>

        <p className="mt-4 text-center text-[11px] text-slate-400">
          NOVA ENGLISH AI · Your Personal AI English Teacher
        </p>
      </main>
    </div>
  );
}
