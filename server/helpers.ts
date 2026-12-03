import { db, now, today, uuid } from './db';
import { achievementDefs } from './content';

export type Profile = {
  user_id: string;
  name: string | null;
  native_language: string;
  english_level: string;
  goal: string;
  daily_minutes: number;
  prefs: string;
  streak: number;
  longest_streak: number;
  xp: number;
  last_active: string | null;
  onboarding_complete: number;
};

export async function getProfile(userId: string): Promise<Profile | undefined> {
  return db.get<Profile>('SELECT * FROM profiles WHERE user_id = ?', [userId]);
}

export function parsePrefs(prefs?: string | null) {
  try {
    return JSON.parse(prefs || '{}');
  } catch {
    return {};
  }
}

export async function ensureProfile(userId: string, name?: string | null) {
  const existing = await getProfile(userId);
  if (existing) return existing;
  const ts = now();
  await db.run(
    `INSERT INTO profiles (user_id, name, native_language, english_level, goal, daily_minutes, prefs, streak, longest_streak, xp, last_active, onboarding_complete, created_at, updated_at)
     VALUES (?, ?, 'English', 'Beginner', 'Speak fluently', 10, ?, 0, 0, 0, NULL, 0, ?, ?)`,
    [userId, name ?? null, JSON.stringify({ theme: 'system', explanationMode: 'native_support', accent: 'American' }), ts, ts],
  );
  return getProfile(userId);
}

export async function touchStreak(userId: string) {
  const profile = await getProfile(userId);
  if (!profile) return 1;
  const t = today();
  const last = profile.last_active;
  if (last === t) return profile.streak;
  const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const streak = last === yesterday ? profile.streak + 1 : 1;
  const longest = Math.max(streak, profile.longest_streak);
  await db.run('UPDATE profiles SET streak = ?, longest_streak = ?, last_active = ?, updated_at = ? WHERE user_id = ?', [
    streak,
    longest,
    t,
    now(),
    userId,
  ]);
  return streak;
}

export async function addActivity(opts: {
  userId: string;
  kind: string;
  minutes?: number;
  xp?: number;
  meta?: Record<string, any>;
}) {
  const t = today();
  const existing = await db.get<{ id: string; minutes: number; xp: number; activities: string }>(
    'SELECT id, minutes, xp, activities FROM learning_progress WHERE user_id = ? AND date = ?',
    [opts.userId, t],
  );
  const minutes = opts.minutes ?? 0;
  const xp = opts.xp ?? 0;
  if (existing) {
    let activities: any[] = [];
    try {
      activities = JSON.parse(existing.activities || '[]');
    } catch {
      activities = [];
    }
    activities.push({ kind: opts.kind, at: now(), ...(opts.meta ?? {}) });
    await db.run('UPDATE learning_progress SET minutes = ?, xp = ?, activities = ? WHERE id = ?', [
      Number(existing.minutes) + minutes,
      Number(existing.xp) + xp,
      JSON.stringify(activities),
      existing.id,
    ]);
  } else {
    await db.run('INSERT INTO learning_progress (id, user_id, date, minutes, xp, activities, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [
      uuid(),
      opts.userId,
      t,
      minutes,
      xp,
      JSON.stringify([{ kind: opts.kind, at: now(), ...(opts.meta ?? {}) }]),
      now(),
    ]);
  }
  if (xp) {
    await db.run('UPDATE profiles SET xp = xp + ?, updated_at = ? WHERE user_id = ?', [xp, now(), opts.userId]);
  }
  await touchStreak(opts.userId);
}

export async function unlockAchievement(userId: string, code: string) {
  const def = achievementDefs.find((a) => a.code === code);
  if (!def) return null;
  const existing = await db.get('SELECT id FROM achievements WHERE user_id = ? AND code = ?', [userId, code]);
  if (existing) return null;
  await db.run('INSERT INTO achievements (id, user_id, code, title, description, icon, unlocked_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    uuid(),
    userId,
    def.code,
    def.title,
    def.description,
    def.icon,
    now(),
  ]);
  return def;
}

export async function checkAchievements(userId: string) {
  const unlocked: string[] = [];
  const lessons = await db.get<{ c: number }>('SELECT COUNT(*) AS c FROM lesson_completions WHERE user_id = ?', [userId]);
  const speaking = await db.get<{ c: number }>('SELECT COUNT(*) AS c FROM speaking_sessions WHERE user_id = ?', [userId]);
  const vocab = await db.get<{ c: number }>('SELECT COUNT(*) AS c FROM user_vocabulary WHERE user_id = ?', [userId]);
  const grammar = await db.get<{ c: number }>('SELECT COUNT(*) AS c FROM grammar_feedback WHERE user_id = ?', [userId]);
  const profile = await getProfile(userId);

  const rules: [string, boolean][] = [
    ['first_lesson', Number(lessons?.c ?? 0) >= 1],
    ['five_lessons', Number(lessons?.c ?? 0) >= 5],
    ['first_speaking', Number(speaking?.c ?? 0) >= 1],
    ['ten_speaking', Number(speaking?.c ?? 0) >= 10],
    ['streak_3', Number(profile?.streak ?? 0) >= 3],
    ['streak_7', Number(profile?.streak ?? 0) >= 7],
    ['vocab_10', Number(vocab?.c ?? 0) >= 10],
    ['grammar_5', Number(grammar?.c ?? 0) >= 5],
  ];

  for (const [code, ok] of rules) {
    if (!ok) continue;
    const res = await unlockAchievement(userId, code);
    if (res) unlocked.push(code);
  }
  return unlocked;
}

export async function buildLearningPlan(opts: {
  userId: string;
  level: string;
  goal: string;
  dailyMinutes: number;
  nativeLanguage: string;
}) {
  const focusMap: Record<string, string[]> = {
    'Speak fluently': ['Daily speaking drills', 'Conversation with NOVA', 'Filler and connector practice'],
    'Improve grammar': ['Tense accuracy', 'Articles and prepositions', 'Sentence correction'],
    'Improve pronunciation': ['Word stress', 'Minimal pairs', 'Shadowing short sentences'],
    'Improve vocabulary': ['10 words per day', 'Collocations', 'Word quizzes'],
    'Prepare for interviews': ['STAR answers', 'Professional vocabulary', 'Mock interviews'],
  };
  const focus = focusMap[opts.goal] ?? focusMap['Speak fluently'];
  const weeks = [
    { week: 1, title: 'Warm up', target: `Speak ${opts.dailyMinutes} min daily and finish 2 lessons` },
    { week: 2, title: 'Build accuracy', target: 'Grammar corrections plus 3 speaking sessions' },
    { week: 3, title: 'Fluency push', target: '5 minute unbroken conversation with NOVA' },
    { week: 4, title: 'Show up strong', target: 'Record a 2 minute self introduction' },
  ];
  const id = uuid();
  await db.run('INSERT INTO learning_plans (id, user_id, title, level, goal, daily_minutes, focus, weeks, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', [
    id,
    opts.userId,
    `${opts.level} plan · ${opts.goal}`,
    opts.level,
    opts.goal,
    opts.dailyMinutes,
    JSON.stringify(focus),
    JSON.stringify(weeks),
    now(),
  ]);
  return { id, focus, weeks };
}

export async function activePlan(userId: string) {
  const row = await db.get<any>('SELECT * FROM learning_plans WHERE user_id = ? ORDER BY created_at DESC LIMIT 1', [userId]);
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    level: row.level,
    goal: row.goal,
    dailyMinutes: Number(row.daily_minutes),
    focus: safeParse(row.focus, []),
    weeks: safeParse(row.weeks, []),
    createdAt: row.created_at,
  };
}

export function safeParse<T>(value: string | null | undefined, fallback: T): T {
  try {
    return JSON.parse(value || '') as T;
  } catch {
    return fallback;
  }
}
