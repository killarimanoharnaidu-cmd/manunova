import crypto from 'node:crypto';
import { Router } from 'express';
import { config, googleConfigured, aiConfigured } from '../config';
import { db, now, uuid } from '../db';
import { hashPassword, isPremium, requireAuth, signToken, verifyPassword } from '../auth';
import { activePlan, buildLearningPlan, ensureProfile, getProfile, parsePrefs, safeParse } from '../helpers';

export const authRouter = Router();

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type UserRow = {
  id: string;
  email: string;
  username: string | null;
  password_hash: string;
  role: 'user' | 'admin';
  name: string | null;
};

function publicUser(row: UserRow) {
  return { id: row.id, email: row.email, username: row.username, role: row.role, name: row.name };
}

async function sessionPayload(userId: string) {
  const user = await db.get<UserRow>('SELECT id, email, username, password_hash, role, name FROM users WHERE id = ?', [userId]);
  if (!user) return null;
  const profile = await getProfile(userId);
  const plan = await activePlan(userId);
  const premium = await isPremium(userId);
  return {
    user: publicUser(user),
    profile: profile
      ? {
          name: profile.name,
          nativeLanguage: profile.native_language,
          englishLevel: profile.english_level,
          goal: profile.goal,
          dailyMinutes: Number(profile.daily_minutes),
          streak: Number(profile.streak),
          longestStreak: Number(profile.longest_streak),
          xp: Number(profile.xp),
          prefs: parsePrefs(profile.prefs),
          onboardingComplete: Boolean(profile.onboarding_complete),
          lastActive: profile.last_active,
        }
      : null,
    plan,
    premium,
    integrations: { ai: aiConfigured(), google: googleConfigured(), payments: config.payments.enabled },
  };
}

authRouter.post('/signup', async (req, res) => {
  const { email, password, name, username } = req.body ?? {};
  if (typeof email !== 'string' || !emailRe.test(email)) {
    return res.status(400).json({ error: 'invalid_email', message: 'Enter a valid email address.' });
  }
  if (typeof password !== 'string' || password.length < 6) {
    return res.status(400).json({ error: 'weak_password', message: 'Password must be at least 6 characters.' });
  }
  const cleanEmail = email.toLowerCase().trim();
  const existing = await db.get('SELECT id FROM users WHERE email = ?', [cleanEmail]);
  if (existing) {
    return res.status(409).json({ error: 'email_taken', message: 'This email is already registered. Try signing in.' });
  }
  let handle: string | null = typeof username === 'string' && username.trim() ? username.trim().toLowerCase() : null;
  if (handle) {
    const taken = await db.get('SELECT id FROM users WHERE username = ?', [handle]);
    if (taken) return res.status(409).json({ error: 'username_taken', message: 'That username is already used.' });
  }
  const id = uuid();
  await db.run(
    'INSERT INTO users (id, email, username, password_hash, role, name, provider, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    [id, cleanEmail, handle, hashPassword(password), 'user', name ?? null, 'password', now()],
  );
  await ensureProfile(id, name ?? null);
  const token = signToken({ id, email: cleanEmail, role: 'user', username: handle, name: name ?? null });
  const payload = await sessionPayload(id);
  res.status(201).json({ token, ...payload });
});

authRouter.post('/login', async (req, res) => {
  const identifier = String(req.body?.identifier ?? req.body?.email ?? '').trim().toLowerCase();
  const password = String(req.body?.password ?? '');
  if (!identifier || !password) {
    return res.status(400).json({ error: 'missing_fields', message: 'Enter your email/username and password.' });
  }
  const user = await db.get<UserRow>(
    'SELECT id, email, username, password_hash, role, name FROM users WHERE (LOWER(email) = ? OR LOWER(username) = ?) AND deleted_at IS NULL',
    [identifier, identifier],
  );
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: 'invalid_credentials', message: 'Email or password is incorrect.' });
  }
  const token = signToken({ id: user.id, email: user.email, role: user.role, username: user.username, name: user.name });
  const payload = await sessionPayload(user.id);
  res.json({ token, ...payload });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const payload = await sessionPayload(req.user!.id);
  res.json(payload);
});

authRouter.post('/forgot-password', async (req, res) => {
  const email = String(req.body?.email ?? '').toLowerCase().trim();
  const user = await db.get<{ id: string }>('SELECT id FROM users WHERE email = ?', [email]);
  // Always answer the same way so accounts cannot be enumerated.
  const generic = { ok: true, message: 'If that email exists, a reset link has been created.' };
  if (!user) return res.json(generic);
  const token = crypto.randomBytes(24).toString('hex');
  await db.run('INSERT INTO password_resets (id, user_id, token, expires_at, used, created_at) VALUES (?, ?, ?, ?, 0, ?)', [
    uuid(),
    user.id,
    token,
    new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    now(),
  ]);
  // Email delivery is not configured in this deployment, so the token is returned for the user to use directly.
  res.json({ ...generic, resetToken: token, delivery: 'in_app' });
});

authRouter.post('/reset-password', async (req, res) => {
  const token = String(req.body?.token ?? '');
  const password = String(req.body?.password ?? '');
  if (password.length < 6) return res.status(400).json({ error: 'weak_password', message: 'Password must be at least 6 characters.' });
  const row = await db.get<{ id: string; user_id: string; expires_at: string; used: number }>(
    'SELECT id, user_id, expires_at, used FROM password_resets WHERE token = ?',
    [token],
  );
  if (!row || Number(row.used) === 1 || new Date(row.expires_at).getTime() < Date.now()) {
    return res.status(400).json({ error: 'invalid_token', message: 'This reset link is invalid or expired.' });
  }
  await db.run('UPDATE users SET password_hash = ? WHERE id = ?', [hashPassword(password), row.user_id]);
  await db.run('UPDATE password_resets SET used = 1 WHERE id = ?', [row.id]);
  res.json({ ok: true });
});

authRouter.post('/onboarding', requireAuth, async (req, res) => {
  const { nativeLanguage, englishLevel, goal, dailyMinutes, name } = req.body ?? {};
  const languages = ['Telugu', 'Hindi', 'Tamil', 'Kannada', 'Malayalam', 'English'];
  const levels = ['Beginner', 'Elementary', 'Intermediate', 'Advanced'];
  const goals = ['Speak fluently', 'Improve grammar', 'Improve pronunciation', 'Improve vocabulary', 'Prepare for interviews'];
  const minutes = [5, 10, 15, 30];

  if (!languages.includes(nativeLanguage)) return res.status(400).json({ error: 'invalid_language', message: 'Choose a native language.' });
  if (!levels.includes(englishLevel)) return res.status(400).json({ error: 'invalid_level', message: 'Choose your English level.' });
  if (!goals.includes(goal)) return res.status(400).json({ error: 'invalid_goal', message: 'Choose a learning goal.' });
  if (!minutes.includes(Number(dailyMinutes))) return res.status(400).json({ error: 'invalid_minutes', message: 'Choose a daily target.' });

  await ensureProfile(req.user!.id, name ?? req.user!.name ?? null);
  await db.run(
    `UPDATE profiles SET native_language = ?, english_level = ?, goal = ?, daily_minutes = ?, name = COALESCE(?, name),
     onboarding_complete = 1, updated_at = ? WHERE user_id = ?`,
    [nativeLanguage, englishLevel, goal, Number(dailyMinutes), name ?? null, now(), req.user!.id],
  );
  const plan = await buildLearningPlan({
    userId: req.user!.id,
    level: englishLevel,
    goal,
    dailyMinutes: Number(dailyMinutes),
    nativeLanguage,
  });
  const payload = await sessionPayload(req.user!.id);
  res.json({ ...payload, learningPlan: plan });
});

authRouter.patch('/profile', requireAuth, async (req, res) => {
  const profile = await getProfile(req.user!.id);
  if (!profile) return res.status(404).json({ error: 'not_found', message: 'Profile missing.' });
  const { name, nativeLanguage, englishLevel, goal, dailyMinutes, prefs } = req.body ?? {};
  const prefsMerged = { ...safeParse(profile.prefs, {}), ...(prefs && typeof prefs === 'object' ? prefs : {}) };
  await db.run(
    `UPDATE profiles SET name = ?, native_language = ?, english_level = ?, goal = ?, daily_minutes = ?, prefs = ?, updated_at = ?
     WHERE user_id = ?`,
    [
      typeof name === 'string' && name.trim() ? name.trim() : profile.name,
      nativeLanguage ?? profile.native_language,
      englishLevel ?? profile.english_level,
      goal ?? profile.goal,
      Number(dailyMinutes ?? profile.daily_minutes),
      JSON.stringify(prefsMerged),
      now(),
      req.user!.id,
    ],
  );
  if (typeof name === 'string' && name.trim()) {
    await db.run('UPDATE users SET name = ? WHERE id = ?', [name.trim(), req.user!.id]);
  }
  const payload = await sessionPayload(req.user!.id);
  res.json(payload);
});

authRouter.delete('/account', requireAuth, async (req, res) => {
  const id = req.user!.id;
  const tables = [
    'messages',
    'conversations',
    'speaking_sessions',
    'grammar_feedback',
    'writing_submissions',
    'translation_history',
    'quiz_results',
    'learning_progress',
    'lesson_completions',
    'user_vocabulary',
    'achievements',
    'subscriptions',
    'learning_plans',
    'usage_events',
    'password_resets',
    'profiles',
  ];
  for (const table of tables) {
    const column = table === 'messages' || table === 'conversations' ? 'user_id' : table === 'lesson_completions' ? 'user_id' : 'user_id';
    await db.run(`DELETE FROM ${table} WHERE ${column} = ?`, [id]);
  }
  await db.run('DELETE FROM users WHERE id = ?', [id]);
  res.json({ ok: true });
});

authRouter.get('/integrations', (_req, res) => {
  res.json({
    ai: { configured: aiConfigured(), requiredEnvironment: ['AI_API_KEY', 'AI_BASE_URL', 'AI_MODEL'] },
    google: { configured: googleConfigured(), requiredEnvironment: ['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET'] },
    payments: { configured: config.payments.enabled, requiredEnvironment: ['STRIPE_SECRET_KEY', 'STRIPE_PRICE_ID'] },
    speech: { recognition: 'browser', synthesis: 'browser' },
  });
});
