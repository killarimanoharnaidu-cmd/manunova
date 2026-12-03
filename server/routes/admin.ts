import { Router } from 'express';
import { db, now, uuid } from '../db';
import { requireAdmin, requireAuth } from '../auth';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

async function logAction(adminId: string, detail: string) {
  await db.run('INSERT INTO usage_events (id, user_id, kind, detail, created_at) VALUES (?, ?, ?, ?, ?)', [
    uuid(),
    adminId,
    'admin_action',
    detail,
    now(),
  ]);
}

const str = (value: unknown, fallback = '') => (typeof value === 'string' ? value : fallback);
const num = (value: unknown, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
const boolInt = (value: unknown) => (value === true || value === 1 || value === '1' || value === 'true' ? 1 : 0);
const slugify = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 50) || `item-${Date.now()}`;

adminRouter.get('/stats', async (_req, res) => {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const one = async (sql: string, params: any[] = []) => Number((await db.get<{ c: number }>(sql, params))?.c ?? 0);

  res.json({
    users: await one('SELECT COUNT(*) AS c FROM users WHERE deleted_at IS NULL'),
    admins: await one("SELECT COUNT(*) AS c FROM users WHERE role = 'admin' AND deleted_at IS NULL"),
    premium: await one("SELECT COUNT(DISTINCT user_id) AS c FROM subscriptions WHERE plan != 'free' AND status = 'active'"),
    lessons: await one('SELECT COUNT(*) AS c FROM lessons'),
    vocabulary: await one('SELECT COUNT(*) AS c FROM vocabulary'),
    quizzes: await one('SELECT COUNT(*) AS c FROM quizzes'),
    conversations: await one('SELECT COUNT(*) AS c FROM conversations'),
    messages: await one('SELECT COUNT(*) AS c FROM messages'),
    speakingSessions: await one('SELECT COUNT(*) AS c FROM speaking_sessions'),
    activeToday: await one('SELECT COUNT(DISTINCT user_id) AS c FROM learning_progress WHERE date = ?', [
      new Date().toISOString().slice(0, 10),
    ]),
    aiCallsToday: await one('SELECT COUNT(*) AS c FROM usage_events WHERE created_at >= ? AND kind LIKE ?', [
      start.toISOString(),
      'ai_%',
    ]),
  });
});

adminRouter.get('/users', async (req, res) => {
  const q = str(req.query.q).trim().toLowerCase();
  const params: any[] = [];
  let sql = `SELECT u.id, u.email, u.username, u.name, u.role, u.created_at, u.deleted_at,
      p.english_level, p.native_language, p.streak, p.xp,
      (SELECT plan FROM subscriptions s WHERE s.user_id = u.id ORDER BY s.created_at DESC LIMIT 1) AS plan
     FROM users u LEFT JOIN profiles p ON p.user_id = u.id WHERE 1=1`;
  if (q) {
    sql += ' AND (LOWER(u.email) LIKE ? OR LOWER(COALESCE(u.username, \'\')) LIKE ? OR LOWER(COALESCE(u.name, \'\')) LIKE ?)';
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  sql += ' ORDER BY u.created_at DESC LIMIT 200';
  const rows = await db.all<any>(sql, params);
  res.json({
    users: rows.map((r) => ({
      id: r.id,
      email: r.email,
      username: r.username,
      name: r.name,
      role: r.role,
      level: r.english_level ?? '—',
      nativeLanguage: r.native_language ?? '—',
      streak: Number(r.streak ?? 0),
      xp: Number(r.xp ?? 0),
      plan: r.plan ?? 'free',
      createdAt: r.created_at,
      deleted: Boolean(r.deleted_at),
    })),
  });
});

adminRouter.patch('/users/:id', async (req, res) => {
  const target = await db.get<any>('SELECT id FROM users WHERE id = ?', [req.params.id]);
  if (!target) return res.status(404).json({ error: 'not_found', message: 'User not found.' });

  if (req.body?.role) {
    const role = req.body.role === 'admin' ? 'admin' : 'user';
    await db.run('UPDATE users SET role = ? WHERE id = ?', [role, target.id]);
  }
  if (typeof req.body?.name === 'string') {
    await db.run('UPDATE users SET name = ? WHERE id = ?', [req.body.name, target.id]);
    await db.run('UPDATE profiles SET name = ?, updated_at = ? WHERE user_id = ?', [req.body.name, now(), target.id]);
  }
  if (req.body?.plan) {
    const plan = ['free', 'premium', 'premium_plus'].includes(req.body.plan) ? req.body.plan : 'free';
    await db.run('UPDATE subscriptions SET status = ? WHERE user_id = ?', ['cancelled', target.id]);
    await db.run('INSERT INTO subscriptions (id, user_id, plan, status, provider, started_at, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
      uuid(),
      target.id,
      plan,
      'active',
      'manual',
      now(),
      plan === 'free' ? null : new Date(Date.now() + 365 * 86_400_000).toISOString(),
      now(),
    ]);
  }
  if (req.body?.restore === true) {
    await db.run('UPDATE users SET deleted_at = NULL WHERE id = ?', [target.id]);
  }
  await logAction(req.user!.id, `update user ${target.id}`);
  res.json({ ok: true });
});

adminRouter.delete('/users/:id', async (req, res) => {
  if (req.params.id === req.user!.id) {
    return res.status(400).json({ error: 'invalid_request', message: 'You cannot delete your own admin account.' });
  }
  await db.run('UPDATE users SET deleted_at = ? WHERE id = ?', [now(), req.params.id]);
  await db.run('UPDATE subscriptions SET status = ? WHERE user_id = ?', ['cancelled', req.params.id]);
  await logAction(req.user!.id, `soft delete user ${req.params.id}`);
  res.json({ ok: true });
});

// ------------------------------------------------------------------ courses
adminRouter.get('/courses', async (_req, res) => {
  res.json({ courses: await db.all('SELECT * FROM courses ORDER BY order_index ASC') });
});

adminRouter.post('/courses', async (req, res) => {
  const title = str(req.body?.title).trim();
  if (!title) return res.status(400).json({ error: 'invalid_request', message: 'Course title is required.' });
  const id = uuid();
  await db.run(
    'INSERT INTO courses (id, slug, level, title, subtitle, description, icon, order_index, is_premium) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      id,
      slugify(str(req.body?.slug) || title),
      str(req.body?.level, 'Beginner'),
      title,
      str(req.body?.subtitle),
      str(req.body?.description),
      str(req.body?.icon, '📘'),
      num(req.body?.orderIndex, 0),
      boolInt(req.body?.isPremium),
    ],
  );
  await logAction(req.user!.id, `create course ${title}`);
  res.status(201).json({ ok: true, id });
});

// ------------------------------------------------------------------ lessons
adminRouter.get('/lessons', async (_req, res) => {
  const rows = await db.all<any>(
    'SELECT l.*, c.title AS course_title FROM lessons l LEFT JOIN courses c ON c.id = l.course_id ORDER BY l.level, l.order_index',
  );
  res.json({ lessons: rows });
});

adminRouter.post('/lessons', async (req, res) => {
  const title = str(req.body?.title).trim();
  if (!title) return res.status(400).json({ error: 'invalid_request', message: 'Lesson title is required.' });
  const id = uuid();
  const content = req.body?.content ?? { objectives: [], sections: [], keyPhrases: [], practice: [] };
  await db.run(
    `INSERT INTO lessons (id, course_id, slug, title, summary, type, level, order_index, xp, minutes, is_premium, content)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      str(req.body?.courseId) || null,
      slugify(str(req.body?.slug) || `${title}-${Date.now()}`),
      title,
      str(req.body?.summary),
      str(req.body?.type, 'lesson'),
      str(req.body?.level, 'Beginner'),
      num(req.body?.orderIndex, 99),
      num(req.body?.xp, 10),
      num(req.body?.minutes, 5),
      boolInt(req.body?.isPremium),
      typeof content === 'string' ? content : JSON.stringify(content),
    ],
  );
  await logAction(req.user!.id, `create lesson ${title}`);
  res.status(201).json({ ok: true, id });
});

adminRouter.patch('/lessons/:id', async (req, res) => {
  const lesson = await db.get<any>('SELECT id FROM lessons WHERE id = ?', [req.params.id]);
  if (!lesson) return res.status(404).json({ error: 'not_found', message: 'Lesson not found.' });
  const fields: string[] = [];
  const params: any[] = [];
  const map: Record<string, (v: any) => any> = {
    title: (v) => str(v),
    summary: (v) => str(v),
    level: (v) => str(v, 'Beginner'),
    type: (v) => str(v, 'lesson'),
    xp: (v) => num(v, 10),
    minutes: (v) => num(v, 5),
    order_index: (v) => num(v, 0),
    is_premium: (v) => boolInt(v),
    content: (v) => (typeof v === 'string' ? v : JSON.stringify(v)),
  };
  for (const [key, coerce] of Object.entries(map)) {
    const bodyKey = key === 'order_index' ? 'orderIndex' : key === 'is_premium' ? 'isPremium' : key;
    if (req.body?.[bodyKey] !== undefined) {
      fields.push(`${key} = ?`);
      params.push(coerce(req.body[bodyKey]));
    }
  }
  if (!fields.length) return res.json({ ok: true });
  params.push(req.params.id);
  await db.run(`UPDATE lessons SET ${fields.join(', ')} WHERE id = ?`, params);
  await logAction(req.user!.id, `update lesson ${req.params.id}`);
  res.json({ ok: true });
});

adminRouter.delete('/lessons/:id', async (req, res) => {
  await db.run('DELETE FROM quizzes WHERE lesson_id = ?', [req.params.id]);
  await db.run('DELETE FROM lessons WHERE id = ?', [req.params.id]);
  await logAction(req.user!.id, `delete lesson ${req.params.id}`);
  res.json({ ok: true });
});

// ------------------------------------------------------------------ vocabulary
adminRouter.get('/vocabulary', async (req, res) => {
  const q = str(req.query.q).trim().toLowerCase();
  const params: any[] = [];
  let sql = 'SELECT * FROM vocabulary WHERE 1=1';
  if (q) {
    sql += ' AND (LOWER(word) LIKE ? OR LOWER(meaning) LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }
  sql += ' ORDER BY day_index ASC LIMIT 300';
  res.json({ vocabulary: await db.all(sql, params) });
});

adminRouter.post('/vocabulary', async (req, res) => {
  const word = str(req.body?.word).trim();
  const meaning = str(req.body?.meaning).trim();
  if (!word || !meaning) return res.status(400).json({ error: 'invalid_request', message: 'Word and meaning are required.' });
  const id = uuid();
  await db.run(
    `INSERT INTO vocabulary (id, word, meaning, translations, pronunciation, part_of_speech, example, synonyms, antonyms, level, day_index)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      word,
      meaning,
      JSON.stringify(req.body?.translations ?? {}),
      str(req.body?.pronunciation),
      str(req.body?.partOfSpeech, 'noun'),
      str(req.body?.example),
      JSON.stringify(req.body?.synonyms ?? []),
      JSON.stringify(req.body?.antonyms ?? []),
      str(req.body?.level, 'Beginner'),
      num(req.body?.dayIndex, 999),
    ],
  );
  await logAction(req.user!.id, `create word ${word}`);
  res.status(201).json({ ok: true, id });
});

adminRouter.patch('/vocabulary/:id', async (req, res) => {
  const fields: string[] = [];
  const params: any[] = [];
  const map: Record<string, string> = {
    word: 'word',
    meaning: 'meaning',
    pronunciation: 'pronunciation',
    example: 'example',
    level: 'level',
  };
  for (const [key, column] of Object.entries(map)) {
    if (req.body?.[key] !== undefined) {
      fields.push(`${column} = ?`);
      params.push(str(req.body[key]));
    }
  }
  for (const [key, column] of [
    ['translations', 'translations'],
    ['synonyms', 'synonyms'],
    ['antonyms', 'antonyms'],
  ] as const) {
    if (req.body?.[key] !== undefined) {
      fields.push(`${column} = ?`);
      params.push(JSON.stringify(req.body[key]));
    }
  }
  if (!fields.length) return res.json({ ok: true });
  params.push(req.params.id);
  await db.run(`UPDATE vocabulary SET ${fields.join(', ')} WHERE id = ?`, params);
  await logAction(req.user!.id, `update word ${req.params.id}`);
  res.json({ ok: true });
});

adminRouter.delete('/vocabulary/:id', async (req, res) => {
  await db.run('DELETE FROM user_vocabulary WHERE vocab_id = ?', [req.params.id]);
  await db.run('DELETE FROM vocabulary WHERE id = ?', [req.params.id]);
  await logAction(req.user!.id, `delete word ${req.params.id}`);
  res.json({ ok: true });
});

// ------------------------------------------------------------------ quizzes
adminRouter.get('/quizzes', async (_req, res) => {
  res.json({ quizzes: await db.all('SELECT * FROM quizzes ORDER BY title ASC') });
});

adminRouter.post('/quizzes', async (req, res) => {
  const title = str(req.body?.title).trim();
  if (!title) return res.status(400).json({ error: 'invalid_request', message: 'Quiz title is required.' });
  const id = uuid();
  await db.run('INSERT INTO quizzes (id, lesson_id, title, level, questions) VALUES (?, ?, ?, ?, ?)', [
    id,
    str(req.body?.lessonId) || null,
    title,
    str(req.body?.level, 'Beginner'),
    JSON.stringify(req.body?.questions ?? []),
  ]);
  await logAction(req.user!.id, `create quiz ${title}`);
  res.status(201).json({ ok: true, id });
});

adminRouter.patch('/quizzes/:id', async (req, res) => {
  const fields: string[] = [];
  const params: any[] = [];
  if (req.body?.title !== undefined) {
    fields.push('title = ?');
    params.push(str(req.body.title));
  }
  if (req.body?.level !== undefined) {
    fields.push('level = ?');
    params.push(str(req.body.level));
  }
  if (req.body?.questions !== undefined) {
    fields.push('questions = ?');
    params.push(JSON.stringify(req.body.questions));
  }
  if (!fields.length) return res.json({ ok: true });
  params.push(req.params.id);
  await db.run(`UPDATE quizzes SET ${fields.join(', ')} WHERE id = ?`, params);
  await logAction(req.user!.id, `update quiz ${req.params.id}`);
  res.json({ ok: true });
});

adminRouter.delete('/quizzes/:id', async (req, res) => {
  await db.run('DELETE FROM quizzes WHERE id = ?', [req.params.id]);
  await logAction(req.user!.id, `delete quiz ${req.params.id}`);
  res.json({ ok: true });
});

// ------------------------------------------------------------------ announcements
adminRouter.get('/announcements', async (_req, res) => {
  res.json({ announcements: await db.all('SELECT * FROM announcements ORDER BY created_at DESC') });
});

adminRouter.post('/announcements', async (req, res) => {
  const title = str(req.body?.title).trim();
  const body = str(req.body?.body).trim();
  if (!title || !body) return res.status(400).json({ error: 'invalid_request', message: 'Title and message are required.' });
  const id = uuid();
  await db.run('INSERT INTO announcements (id, title, body, audience, active, created_at) VALUES (?, ?, ?, ?, ?, ?)', [
    id,
    title,
    body,
    str(req.body?.audience, 'all'),
    boolInt(req.body?.active ?? true),
    now(),
  ]);
  await logAction(req.user!.id, `create announcement ${title}`);
  res.status(201).json({ ok: true, id });
});

adminRouter.patch('/announcements/:id', async (req, res) => {
  const fields: string[] = [];
  const params: any[] = [];
  for (const key of ['title', 'body', 'audience'] as const) {
    if (req.body?.[key] !== undefined) {
      fields.push(`${key} = ?`);
      params.push(str(req.body[key]));
    }
  }
  if (req.body?.active !== undefined) {
    fields.push('active = ?');
    params.push(boolInt(req.body.active));
  }
  if (!fields.length) return res.json({ ok: true });
  params.push(req.params.id);
  await db.run(`UPDATE announcements SET ${fields.join(', ')} WHERE id = ?`, params);
  res.json({ ok: true });
});

adminRouter.delete('/announcements/:id', async (req, res) => {
  await db.run('DELETE FROM announcements WHERE id = ?', [req.params.id]);
  await logAction(req.user!.id, `delete announcement ${req.params.id}`);
  res.json({ ok: true });
});

// ------------------------------------------------------------------ settings
adminRouter.get('/settings', async (_req, res) => {
  const rows = await db.all<any>('SELECT key, value FROM app_settings ORDER BY key');
  res.json({ settings: Object.fromEntries(rows.map((r) => [r.key, r.value])) });
});

adminRouter.put('/settings', async (req, res) => {
  const key = str(req.body?.key).trim();
  if (!key) return res.status(400).json({ error: 'invalid_request', message: 'Setting key is required.' });
  const value = str(req.body?.value);
  const existing = await db.get('SELECT key FROM app_settings WHERE key = ?', [key]);
  if (existing) {
    await db.run('UPDATE app_settings SET value = ? WHERE key = ?', [value, key]);
  } else {
    await db.run('INSERT INTO app_settings (key, value) VALUES (?, ?)', [key, value]);
  }
  await logAction(req.user!.id, `set ${key}`);
  res.json({ ok: true });
});

adminRouter.delete('/settings/:key', async (req, res) => {
  await db.run('DELETE FROM app_settings WHERE key = ?', [req.params.key]);
  res.json({ ok: true });
});

adminRouter.get('/usage', async (_req, res) => {
  const rows = await db.all<any>('SELECT kind, COUNT(*) AS total FROM usage_events GROUP BY kind ORDER BY total DESC LIMIT 30');
  res.json({ usage: rows.map((r) => ({ kind: r.kind, total: Number(r.total) })) });
});
