import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import type { Course } from '../lib/types';
import { Badge, Card, EmptyState, ProgressBar, SectionHeading, Spinner } from '../components/ui';

export default function Lessons() {
  const { session } = useAuth();
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [level, setLevel] = useState<string>(session?.profile?.englishLevel ?? 'Beginner');

  useEffect(() => {
    api<{ courses: Course[] }>('/courses')
      .then((data) => setCourses(data.courses ?? []))
      .catch((err) => setError(errorMessage(err)));
  }, []);

  if (error) return <EmptyState icon="📚" title="Could not load lessons" body={error} />;
  if (!courses) {
    return (
      <div className="flex items-center justify-center py-20 text-sm font-semibold text-slate-500">
        <Spinner /> Loading courses…
      </div>
    );
  }

  const levels = ['Beginner', 'Elementary', 'Intermediate', 'Advanced'];
  const visible = courses.filter((course) => course.level === level);
  const totalDone = courses.flatMap((c) => c.lessons).filter((l) => l.completed).length;
  const totalLessons = courses.flatMap((c) => c.lessons).length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-extrabold">English courses</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          {totalDone} of {totalLessons} lessons completed
        </p>
        <ProgressBar className="mt-2" value={totalLessons ? (totalDone / totalLessons) * 100 : 0} />
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {levels.map((item) => (
          <button
            key={item}
            onClick={() => setLevel(item)}
            className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold transition ${
              level === item ? 'bg-brand-600 text-white shadow-lg shadow-brand-600/25' : 'bg-white/70 text-slate-600 dark:bg-white/10 dark:text-slate-300'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {visible.length === 0 && <EmptyState icon="🗂️" title="No course at this level yet" body="Switch level to see other courses." />}

      {visible.map((course) => {
        const done = course.lessons.filter((l) => l.completed).length;
        return (
          <section key={course.id}>
            <Card className="mb-2 bg-gradient-to-br from-brand-500/10 to-mint-500/10">
              <div className="flex items-start gap-3">
                <span className="text-2xl">{course.icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-display text-base font-extrabold leading-tight">{course.title}</p>
                  <p className="text-[11px] font-semibold text-brand-600 dark:text-brand-300">{course.subtitle}</p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{course.description}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <ProgressBar value={course.lessons.length ? (done / course.lessons.length) * 100 : 0} />
                    <span className="shrink-0 text-[10px] font-bold text-slate-400">
                      {done}/{course.lessons.length}
                    </span>
                  </div>
                </div>
              </div>
            </Card>

            <div className="space-y-2">
              {course.lessons.map((lesson, index) => (
                <Link
                  key={lesson.id}
                  to={`/app/lessons/${lesson.id}`}
                  className="flex items-center gap-3 rounded-2xl border border-slate-200/80 bg-white/80 p-3 transition hover:border-brand-400/60 hover:bg-brand-500/5 dark:border-white/10 dark:bg-white/5"
                >
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                      lesson.completed
                        ? 'bg-mint-500/20 text-mint-700 dark:text-mint-300'
                        : 'bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300'
                    }`}
                  >
                    {lesson.completed ? '✓' : index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-bold">{lesson.title}</span>
                    <span className="block truncate text-[11px] text-slate-500 dark:text-slate-400">{lesson.summary}</span>
                    <span className="mt-0.5 flex items-center gap-1.5 text-[10px] font-semibold text-slate-400">
                      <span>{lesson.minutes} min</span>
                      <span>·</span>
                      <span>+{lesson.xp} XP</span>
                      {lesson.isPremium && <Badge tone="violet">Premium</Badge>}
                    </span>
                  </span>
                  <span className="text-slate-300">›</span>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
