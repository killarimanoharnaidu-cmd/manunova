import { Link } from 'react-router-dom';
import { useTheme } from '../lib/theme';
import { Button } from '../components/ui';

const features = [
  { icon: '🎙️', title: 'Live voice conversation', body: 'Press the mic, speak, and NOVA replies out loud with corrections — a real speaking partner, not a quiz.' },
  { icon: '🤖', title: 'Your AI teacher NOVA', body: 'Four teaching modes: friendly teacher, speaking partner, grammar coach and interview coach.' },
  { icon: '✍️', title: 'Instant grammar fixes', body: 'Type or speak a sentence and get the corrected version, a natural rewrite and the reason behind every change.' },
  { icon: '🔤', title: 'Vocabulary with your language', body: 'Every word comes with a Hindi, Telugu, Tamil, Kannada or Malayalam meaning, audio and examples.' },
  { icon: '📈', title: 'Progress you can see', body: 'Streaks, XP, weekly charts and per-skill scores so you always know what to practise next.' },
  { icon: '🎧', title: 'Listen, read, write', body: 'Guided listening clips, reading passages and writing tasks with AI feedback on every submission.' },
];

const languages = ['हिन्दी', 'తెలుగు', 'தமிழ்', 'ಕನ್ನಡ', 'മലയാളം', 'English'];

export default function Landing() {
  const { resolved, toggle } = useTheme();

  return (
    <div className="app-gradient min-h-dvh">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 via-violet-500 to-mint-500 text-lg text-white shadow-lg">✦</span>
          <span className="leading-tight">
            <span className="block font-display text-[15px] font-extrabold tracking-tight">NOVA</span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">English AI</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={toggle} className="rounded-xl p-2 text-lg hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Toggle theme">
            {resolved === 'dark' ? '☀️' : '🌙'}
          </button>
          <Link to="/login">
            <Button variant="ghost" size="sm">
              Sign in
            </Button>
          </Link>
          <Link to="/onboarding">
            <Button size="sm">Start free</Button>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
        <section className="grid items-center gap-10 pt-6 lg:grid-cols-2 lg:pt-14">
          <div className="animate-in-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/70 px-3 py-1.5 text-[11px] font-bold uppercase tracking-wide text-brand-600 ring-1 ring-brand-500/20 dark:bg-white/10 dark:text-brand-200">
              ✨ Built for Indian learners
            </span>
            <h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
              Speak English
              <span className="block bg-gradient-to-r from-brand-500 via-violet-500 to-mint-500 bg-clip-text text-transparent">with confidence.</span>
            </h1>
            <p className="mt-4 max-w-xl text-base text-slate-600 dark:text-slate-300 sm:text-lg">
              NOVA is your personal AI English teacher. Have real voice conversations, fix your grammar instantly, and follow a
              plan made for your level — in 10 minutes a day.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link to="/onboarding">
                <Button size="lg">Start learning free →</Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="secondary">
                  I have an account
                </Button>
              </Link>
            </div>
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              No card needed · Works on Android, tablet and desktop · Installable as an app
            </p>
            <div className="mt-6 flex flex-wrap gap-2">
              {languages.map((language) => (
                <span key={language} className="rounded-xl bg-white/70 px-3 py-1.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200/70 dark:bg-white/5 dark:text-slate-300 dark:ring-white/10">
                  {language}
                </span>
              ))}
            </div>
          </div>

          <div className="relative animate-in-up">
            <div className="absolute -inset-6 rounded-[3rem] bg-gradient-to-br from-brand-500/25 via-violet-500/20 to-mint-500/25 blur-2xl" />
            <div className="relative card overflow-hidden p-5">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet-500 text-lg text-white">🤖</span>
                <div>
                  <p className="font-display text-sm font-bold">NOVA · AI Teacher</p>
                  <p className="text-[11px] font-semibold text-mint-500">● Online · Beginner mode</p>
                </div>
              </div>
              <div className="mt-4 space-y-3">
                <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-slate-100 px-3.5 py-2.5 text-sm dark:bg-white/10">
                  Hi! Tell me about your morning. What did you eat for breakfast?
                </div>
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-brand-500 px-3.5 py-2.5 text-sm text-white">
                  I am go to college by bus and eat idli.
                </div>
                <div className="max-w-[92%] rounded-2xl rounded-tl-sm bg-mint-500/10 px-3.5 py-2.5 text-sm ring-1 ring-mint-500/25">
                  <p className="font-semibold text-emerald-700 dark:text-mint-400">Nice try! One small fix:</p>
                  <p className="mt-1">
                    ❌ I am go to college by bus → ✅ <b>I go to college by bus.</b>
                  </p>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">Use the simple present for daily routine — no “am” with “go”.</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2.5 dark:bg-white/5">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">Speak your answer</span>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-brand-500 to-violet-500 text-white shadow-lg">🎙️</span>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-16 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div key={feature.title} className="card card-hover p-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-500/10 text-xl">{feature.icon}</span>
              <h3 className="mt-3 font-display text-base font-bold">{feature.title}</h3>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{feature.body}</p>
            </div>
          ))}
        </section>

        <section className="mt-16 overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-violet-600 to-mint-600 p-8 text-white sm:p-12">
          <h2 className="font-display text-2xl font-extrabold sm:text-3xl">Your first conversation is 60 seconds away.</h2>
          <p className="mt-2 max-w-xl text-sm text-white/85">
            Pick your language, level and daily goal. NOVA builds a learning plan and starts teaching immediately.
          </p>
          <Link to="/onboarding" className="mt-5 inline-block">
            <Button size="lg" variant="secondary" className="bg-white text-brand-700 hover:bg-white">
              Create my learning plan
            </Button>
          </Link>
        </section>
      </main>

      <footer className="border-t border-slate-200/70 py-6 text-center text-xs text-slate-500 dark:border-white/10 dark:text-slate-400">
        NOVA ENGLISH AI · Your Personal AI English Teacher · Original app, not affiliated with any other product.
      </footer>
    </div>
  );
}
