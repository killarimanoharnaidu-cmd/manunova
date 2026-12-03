import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import type { DashboardData } from '../lib/types';
import { Badge, Button, Card, EmptyState, ProgressBar, SectionHeading, Spinner } from '../components/ui';
import { useSpeech } from '../lib/speech';

const WEEK_DAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function Dashboard() {
  const navigate = useNavigate();
  const { speak } = useSpeech();
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    api<DashboardData>('/dashboard')
      .then((next) => alive && setData(next))
      .catch((err) => alive && setError(errorMessage(err)));
    return () => {
      alive = false;
    };
  }, []);

  if (error) {
    return (
      <EmptyState
        icon="😕"
        title="Could not load your dashboard"
        body={error}
        action={<Button onClick={() => window.location.reload()}>Try again</Button>}
      />
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center py-24 text-sm font-semibold text-slate-500">
        <Spinner /> Loading your day…
      </div>
    );
  }

  const profile = data.profile;
  const target = profile?.dailyMinutes ?? 10;
  const todayMinutes = data.today.minutes ?? 0;
  const dayProgress = Math.min(100, Math.round((todayMinutes / Math.max(1, target)) * 100));
  const maxMinutes = Math.max(10, ...data.week.map((d) => d.minutes));
  const native = profile?.nativeLanguage ?? 'English';

  return (
    <div className="space-y-5">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-violet-600 to-mint-500 p-5 text-white shadow-xl shadow-brand-600/25 sm:p-6">
        <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/15 blur-2xl" />
        <div className="absolute -bottom-14 left-10 h-32 w-32 rounded-full bg-mint-300/30 blur-2xl" />
        <div className="relative">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-white/70">
            {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold leading-tight sm:text-3xl">
            {profile?.name ? `Welcome back, ${profile.name.split(' ')[0]}!` : 'Welcome to NOVA!'}
          </h1>
          <p className="mt-1 max-w-md text-sm text-white/80">
            {dayProgress >= 100
              ? 'Daily target complete. Every extra minute makes you sharper. 🎉'
              : `${Math.max(0, target - todayMinutes)} minutes left of your ${target}-minute goal.`}
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px] font-bold">
            <span className="rounded-full bg-white/20 px-3 py-1.5 backdrop-blur">🔥 {profile?.streak ?? 0} day streak</span>
            <span className="rounded-full bg-white/20 px-3 py-1.5 backdrop-blur">⚡ {profile?.xp ?? 0} XP</span>
            <span className="rounded-full bg-white/20 px-3 py-1.5 backdrop-blur">📘 {data.level}</span>
            <span className="rounded-full bg-white/20 px-3 py-1.5 backdrop-blur">🌐 {native}</span>
          </div>

          <div className="mt-4">
            <div className="mb-1 flex items-center justify-between text-[11px] font-semibold text-white/80">
              <span>Today's practice</span>
              <span>
                {todayMinutes} / {target} min
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/25">
              <div className="h-full rounded-full bg-white transition-all" style={{ width: `${dayProgress}%` }} />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => navigate('/app/tutor')}>
              🤖 Talk to NOVA
            </Button>
            <Button variant="secondary" onClick={() => navigate('/app/speaking')}>
              🎙️ Start speaking
            </Button>
          </div>
        </div>
      </section>

      {/* Announcements */}
      {data.announcements?.length > 0 && (
        <Card className="border-brand-400/40 bg-brand-500/5">
          <div className="flex items-start gap-3">
            <span className="text-lg">📣</span>
            <div className="min-w-0">
              <p className="text-sm font-bold">{data.announcements[0].title}</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{data.announcements[0].body}</p>
            </div>
          </div>
        </Card>
      )}

      {/* Stats */}
      <section className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { label: 'Lessons done', value: data.counts.lessonsCompleted, icon: '📚' },
          { label: 'Speaking sessions', value: data.counts.speakingSessions, icon: '🎙️' },
          { label: 'Words saved', value: data.counts.vocabSaved, icon: '🔤' },
          { label: 'AI messages today', value: data.counts.aiMessagesToday, icon: '💬' },
        ].map((stat) => (
          <Card key={stat.label} className="p-3.5">
            <div className="text-lg">{stat.icon}</div>
            <div className="mt-1 font-display text-xl font-extrabold">{stat.value}</div>
            <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{stat.label}</div>
          </Card>
        ))}
      </section>

      {/* Continue learning */}
      {data.nextLesson && (
        <section>
          <SectionHeading title="Continue learning" subtitle="Your next step in the plan" action={<Link to="/app/lessons" className="text-xs font-bold text-brand-600 dark:text-brand-300">All lessons →</Link>} />
          <Card className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="brand">{data.nextLesson.level}</Badge>
                {data.nextLesson.course_title && <span className="text-[11px] font-semibold text-slate-400">{data.nextLesson.course_title}</span>}
              </div>
              <p className="mt-1.5 truncate font-display text-base font-bold">{data.nextLesson.title}</p>
              <p className="line-clamp-2 text-xs text-slate-500 dark:text-slate-400">{data.nextLesson.summary}</p>
              <p className="mt-1 text-[11px] font-semibold text-slate-400">
                {data.nextLesson.minutes} min · +{data.nextLesson.xp} XP
              </p>
            </div>
            <Button onClick={() => navigate(`/app/lessons/${data.nextLesson!.id}`)}>Continue →</Button>
          </Card>
        </section>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Daily vocab */}
        <section>
          <SectionHeading title="Daily vocabulary" subtitle="Three words for today" action={<Link to="/app/vocabulary" className="text-xs font-bold text-brand-600 dark:text-brand-300">More →</Link>} />
          <div className="space-y-2">
            {data.dailyVocab.length === 0 && <Card><p className="text-sm text-slate-500">No words yet — add your own in Vocabulary.</p></Card>}
            {data.dailyVocab.map((word) => (
              <Card key={word.id} className="p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display text-sm font-extrabold">{word.word}</p>
                    <p className="text-[11px] font-semibold text-brand-600 dark:text-brand-300">{word.pronunciation}</p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">{word.meaning}</p>
                    {word.translations?.[native] && <p className="text-[11px] text-slate-400">{native}: {word.translations[native]}</p>}
                  </div>
                  <button
                    onClick={() => speak(word.word, { rate: 0.85 })}
                    className="rounded-xl bg-slate-100 px-2.5 py-1.5 text-sm dark:bg-white/10"
                    aria-label={`Listen to ${word.word}`}
                  >
                    🔊
                  </button>
                </div>
                <p className="mt-2 rounded-xl bg-slate-50 px-2.5 py-1.5 text-[11px] italic text-slate-500 dark:bg-white/5 dark:text-slate-400">
                  {word.example}
                </p>
              </Card>
            ))}
          </div>
        </section>

        {/* Challenge + week */}
        <section className="space-y-4">
          <div>
            <SectionHeading title="Daily challenge" subtitle="Speak it out loud to earn XP" />
            <Card className="bg-gradient-to-br from-mint-500/10 to-brand-500/10">
              <div className="flex items-center gap-2">
                <Badge tone="mint">{data.dailyChallenge.level}</Badge>
                <span className="text-[11px] font-semibold text-slate-400">{(data.dailyChallenge.tips ?? []).join(' · ')}</span>
              </div>
              <p className="mt-2 font-display text-base font-bold">{data.dailyChallenge.title}</p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{data.dailyChallenge.prompt}</p>
              <Button className="mt-3" variant="mint" onClick={() => navigate('/app/speaking')}>
                🎙️ Answer this challenge
              </Button>
            </Card>
          </div>

          <div>
            <SectionHeading title="This week" subtitle="Minutes practised" />
            <Card>
              <div className="flex h-28 items-end justify-between gap-1.5">
                {data.week.map((day) => {
                  const height = Math.max(4, Math.round((day.minutes / maxMinutes) * 100));
                  const label = WEEK_DAYS[new Date(`${day.date}T00:00:00`).getDay()];
                  const isToday = day.date === new Date().toISOString().slice(0, 10);
                  return (
                    <div key={day.date} className="flex flex-1 flex-col items-center gap-1">
                      <div className="flex h-20 w-full items-end">
                        <div
                          title={`${day.minutes} min`}
                          className={`w-full rounded-lg transition-all ${isToday ? 'bg-gradient-to-t from-brand-600 to-mint-400' : 'bg-brand-500/25 dark:bg-white/15'}`}
                          style={{ height: `${height}%` }}
                        />
                      </div>
                      <span className={`text-[10px] font-bold ${isToday ? 'text-brand-600 dark:text-brand-300' : 'text-slate-400'}`}>{label}</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-xs dark:border-white/10">
                <span className="font-semibold text-slate-500 dark:text-slate-400">
                  {data.week.reduce((sum, d) => sum + d.minutes, 0)} min this week
                </span>
                <Link to="/app/progress" className="font-bold text-brand-600 dark:text-brand-300">
                  Full progress →
                </Link>
              </div>
            </Card>
          </div>
        </section>
      </div>

      {/* Plan */}
      {data.plan && (
        <section>
          <SectionHeading title="Your learning plan" subtitle={`Built for ${data.plan.goal.toLowerCase()}`} />
          <Card>
            <div className="grid gap-2 sm:grid-cols-3">
              {data.plan.weeklyTargets?.map((t) => (
                <div key={t.label} className="rounded-2xl bg-slate-50 p-3 dark:bg-white/5">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{t.label}</p>
                  <p className="font-display text-lg font-extrabold">
                    {t.target} <span className="text-xs font-semibold text-slate-400">{t.unit}</span>
                  </p>
                </div>
              ))}
            </div>
            {data.plan.focusAreas?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {data.plan.focusAreas.map((area) => (
                  <Badge key={area}>{area}</Badge>
                ))}
              </div>
            )}
            <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
              Recommended course: <span className="font-bold">{data.plan.recommendedCourse}</span>
            </p>
            <ProgressBar className="mt-3" value={data.level === 'Advanced' ? 90 : data.level === 'Intermediate' ? 65 : data.level === 'Elementary' ? 40 : 20} />
          </Card>
        </section>
      )}

      {/* Quick actions */}
      <section>
        <SectionHeading title="Quick practice" />
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { to: '/app/grammar', icon: '✍️', label: 'Grammar' },
            { to: '/app/vocabulary', icon: '🔤', label: 'Vocabulary' },
            { to: '/app/pronunciation', icon: '🗣️', label: 'Pronunciation' },
            { to: '/app/listening', icon: '🎧', label: 'Listening' },
            { to: '/app/reading', icon: '📖', label: 'Reading' },
            { to: '/app/writing', icon: '📝', label: 'Writing' },
          ].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-2xl border border-slate-200/80 bg-white/70 p-3 text-center transition hover:-translate-y-0.5 hover:border-brand-400/60 dark:border-white/10 dark:bg-white/5"
            >
              <div className="text-xl">{item.icon}</div>
              <div className="mt-1 text-[11px] font-bold">{item.label}</div>
            </Link>
          ))}
        </div>
      </section>

      {!data.premium && (
        <Card className="flex flex-col gap-3 border-violet-400/40 bg-gradient-to-br from-violet-500/10 to-mint-500/10 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="font-display text-sm font-extrabold">✨ Unlock unlimited voice practice</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">Premium adds longer AI conversations, advanced feedback and full courses.</p>
          </div>
          <Button variant="mint" onClick={() => navigate('/app/premium')}>
            See Premium
          </Button>
        </Card>
      )}
    </div>
  );
}
