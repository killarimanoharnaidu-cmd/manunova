import { useEffect, useState } from 'react';
import { api, errorMessage } from '../lib/api';
import type { ProgressData } from '../lib/types';
import { Badge, Card, EmptyState, ProgressBar, ScoreRing, SectionHeading, Spinner, Stat } from '../components/ui';

const LEVELS = ['Beginner', 'Elementary', 'Intermediate', 'Advanced'];

export default function Progress() {
  const [data, setData] = useState<ProgressData | null>(null);
  const [days, setDays] = useState(30);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setData(null);
    api<ProgressData>(`/progress?days=${days}`)
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, [days]);

  if (error) return <EmptyState icon="📈" title="Could not load progress" body={error} />;

  if (!data) {
    return (
      <div className="flex items-center justify-center py-20 text-sm font-semibold text-slate-500">
        <Spinner /> Loading your progress…
      </div>
    );
  }

  const maxMinutes = Math.max(1, ...data.series.map((point) => point.minutes));
  const levelIndex = Math.max(0, LEVELS.indexOf(data.profile?.englishLevel ?? 'Beginner'));
  const weekly = data.series.slice(-7);
  const weekMinutes = weekly.reduce((sum, point) => sum + point.minutes, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="font-display text-xl font-extrabold">Your progress</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Every session adds up — keep the streak alive.</p>
        </div>
        <select className="field w-28" value={days} onChange={(e) => setDays(Number(e.target.value))}>
          <option value={7}>7 days</option>
          <option value={30}>30 days</option>
          <option value={90}>90 days</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Streak" value={`${data.profile?.streak ?? 0} 🔥`} hint={`Best ${data.profile?.longestStreak ?? 0} days`} />
        <Stat label="XP earned" value={data.profile?.xp ?? 0} hint="Experience points" />
        <Stat label="Minutes" value={data.totals.minutes} hint={`${weekMinutes} this week`} />
        <Stat label="Lessons done" value={data.totals.lessons} hint={`${data.totals.quizzes} quizzes`} />
      </div>

      <Card>
        <div className="flex items-center justify-between">
          <p className="font-display text-sm font-bold">Level</p>
          <Badge tone="brand">{data.profile?.englishLevel ?? 'Beginner'}</Badge>
        </div>
        <div className="mt-2 grid grid-cols-4 gap-1">
          {LEVELS.map((level, index) => (
            <div key={level} className="text-center">
              <div className={`h-1.5 rounded-full ${index <= levelIndex ? 'bg-brand-500' : 'bg-slate-200 dark:bg-white/10'}`} />
              <p className={`mt-1 text-[10px] font-bold ${index === levelIndex ? 'text-brand-600 dark:text-brand-300' : 'text-slate-400'}`}>{level}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <p className="font-display text-sm font-bold">Daily learning time</p>
          <span className="text-[11px] font-semibold text-slate-400">Last {days} days</span>
        </div>
        <div className="mt-3 flex h-28 items-end gap-1">
          {data.series.length === 0 && <p className="text-xs text-slate-400">No activity recorded yet — start a lesson or conversation.</p>}
          {data.series.map((point) => (
            <div key={point.date} className="group relative flex-1" title={`${point.date}: ${point.minutes} min`}>
              <div
                className="w-full rounded-t-md bg-gradient-to-t from-brand-500 to-violet-500"
                style={{ height: `${Math.max(4, (point.minutes / maxMinutes) * 100)}%` }}
              />
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-2.5 sm:grid-cols-3">
        <Card className="flex items-center gap-3">
          <ScoreRing value={data.speakingAvg} label="Speaking" />
          <div>
            <p className="text-xs font-bold">Speaking score</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{data.totals.speaking} sessions</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3">
          <ScoreRing value={data.quizAvg} label="Quizzes" />
          <div>
            <p className="text-xs font-bold">Quiz accuracy</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{data.totals.quizzes} attempts</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3">
          <ScoreRing value={Math.round(data.grammarAvg)} label="Grammar" />
          <div>
            <p className="text-xs font-bold">Grammar checks</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{data.totals.grammar} corrections</p>
          </div>
        </Card>
      </div>

      <Card>
        <p className="font-display text-sm font-bold">Skill totals</p>
        <div className="mt-2 space-y-2">
          {[
            { label: 'Vocabulary saved', value: data.totals.vocab, max: 100 },
            { label: 'Lessons completed', value: data.totals.lessons, max: 40 },
            { label: 'Speaking sessions', value: data.totals.speaking, max: 50 },
          ].map((row) => (
            <div key={row.label}>
              <div className="mb-1 flex justify-between text-[11px] font-semibold">
                <span className="text-slate-500 dark:text-slate-400">{row.label}</span>
                <span>{row.value}</span>
              </div>
              <ProgressBar value={Math.min(100, (row.value / row.max) * 100)} />
            </div>
          ))}
        </div>
      </Card>

      <div>
        <SectionHeading title="Achievements" subtitle={`${data.achievements.length} unlocked`} />
        {data.achievements.length === 0 ? (
          <EmptyState icon="🏅" title="No achievements yet" body="Complete your first lesson or speaking session to unlock one." />
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {data.achievements.map((item) => (
              <Card key={item.code} className="text-center">
                <p className="text-2xl">{item.icon}</p>
                <p className="mt-1 text-xs font-extrabold">{item.title}</p>
                <p className="text-[10px] text-slate-500 dark:text-slate-400">{item.description}</p>
              </Card>
            ))}
          </div>
        )}
      </div>

      {data.speaking.length > 0 && (
        <Card>
          <p className="font-display text-sm font-bold">Recent speaking sessions</p>
          <div className="mt-2 space-y-1.5">
            {data.speaking.map((session, index) => (
              <div key={`${session.createdAt}-${index}`} className="flex items-center justify-between rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-white/5">
                <p className="truncate text-[11px] font-semibold">{session.title}</p>
                <span className="shrink-0 text-[11px] font-extrabold text-brand-600 dark:text-brand-300">{session.score}/100</span>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
