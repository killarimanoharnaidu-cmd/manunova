import { Router } from 'express';
import { db, now, today, uuid } from '../db';
import { requireAuth, isPremium, recordUsage } from '../auth';
import { addActivity, checkAchievements, getProfile, activePlan, safeParse } from '../helpers';
import { readingPassages, listeningClips, writingPrompts, scenarios } from '../content';

export const learnRouter = Router();
learnRouter.use(requireAuth);

const levelOrder = ['Beginner', 'Elementary', 'Intermediate', 'Advanced'];

learnRouter.get('/dashboard', async (req, res) => {
  const userId = req.user!.id;
  const profile = await getProfile(userId);
  const plan = await activePlan(userId);
  const level = profile?.english_level ?? 'Beginner';
  const t = today();

  const todayRow = await db.get<{ minutes: number; xp: number }>('SELECT minutes, xp FROM learning_progress WHERE user_id = ? AND date = ?', [
    userId,
    t,
  ]);

  const completedIds = (
    await db.all<{ lesson_id: string }>('SELECT lesson_id FROM lesson_completions WHERE user_id = ?', [userId])
  ).map((r) => r.lesson_id);

  const nextLesson = await db.get<any>(
    `SELECT l.id, l.title, l.summary, l.level, l.xp, l.minutes, c.title AS course_title
     FROM lessons l LEFT JOIN courses c ON c.id = l.course_id
     WHERE l.is_premium = 0 ${completedIds.length ? `AND l.id NOT IN (${completedIds.map(() => '?').join(',')})` : ''}
     ORDER BY c.order_index ASC, l.order_index ASC LIMIT 1`,
    completedIds,
  );

  const dailyVocab = await db.all<any>(
    'SELECT id, word, meaning, translations, pronunciation, example, level FROM vocabulary ORDER BY day_index ASC LIMIT 5',
  );

  const counts = {
    lessonsCompleted: completedIds.length,
    speakingSessions: Number((await db.get<{ c: number }>('SELECT COUNT(*) AS c FROM speaking_sessions WHERE user_id = ?', [userId]))?.c ?? 0),
    vocabSaved: Number((await db.get<{ c: number }>('SELECT COUNT(*) AS c FROM user_vocabulary WHERE user_id = ?', [userId]))?.c ?? 0),
    grammarChecks: Number((await db.get<{ c: number }>('SELECT COUNT(*) AS c FROM grammar_feedback WHERE user_id = ?', [userId]))?.c ?? 0),
    aiMessagesToday: Number(
      (
        await db.get<{ c: number }>('SELECT COUNT(*) AS c FROM usage_events WHERE user_id = ? AND kind = ? AND created_at >= ?', [
          userId,
          'ai_chat',
          new Date(new Date().setUTCHours(0, 0, 0, 0)).toISOString(),
        ])
      )?.c ?? 0,
    ),
  };

  const announcements = await db.all('SELECT id, title, body, created_at FROM announcements WHERE active = 1 ORDER BY created_at DESC LIMIT 3');

  const week = await db.all<{ date: string; minutes: number; xp: number }>(
    'SELECT date, minutes, xp FROM learning_progress WHERE user_id = ? AND date >= ? ORDER BY date ASC',
    [userId, new Date(Date.now() - 6 * 86_400_000).toISOString().slice(0, 10)],
  );

  const dailyChallenge = scenarios[Math.floor(Math.random() * scenarios.length)];

  res.json({
    profile: profile
      ? {
          name: profile.name,
          nativeLanguage: profile.native_language,
          englishLevel: profile.english_level,
          goal: profile.goal,
          dailyMinutes: Number(profile.daily_minutes),
          streak: Number(profile.streak),
          xp: Number(profile.xp),
          onboardingComplete: Boolean(profile.onboarding_complete),
        }
      : null,
    plan,
    premium: await isPremium(userId),
    today: { minutes: Number(todayRow?.minutes ?? 0), xp: Number(todayRow?.xp ?? 0) },
    counts,
    nextLesson,
    dailyVocab,
    dailyChallenge,
    announcements,
    week,
    level,
  });
});

learnRouter.get('/courses', async (req, res) => {
  const userId = req.user!.id;
  const courses = await db.all<any>('SELECT * FROM courses ORDER BY order_index ASC');
  const lessons = await db.all<any>('SELECT id, course_id, title, summary, type, level, order_index, xp, minutes, is_premium FROM lessons ORDER BY order_index ASC');
  const completed = (
    await db.all<{ lesson_id: string }>('SELECT lesson_id FROM lesson_completions WHERE user_id = ?', [userId])
  ).map((r) => r.lesson_id);
  const premium = await isPremium(userId);

  res.json({
    courses: courses.map((course) => ({
      id: course.id,
      slug: course.slug,
      level: course.level,
      title: course.title,
      subtitle: course.subtitle,
      description: course.description,
      icon: course.icon,
      lessons: lessons
        .filter((l) => l.course_id === course.id)
        .map((l) => ({
          id: l.id,
          title: l.title,
          summary: l.summary,
          type: l.type,
          level: l.level,
          xp: Number(l.xp),
          minutes: Number(l.minutes),
          isPremium: Boolean(l.is_premium),
          locked: Boolean(l.is_premium) && !premium,
          completed: completed.includes(l.id),
        })),
    })),
    premium,
  });
});

learnRouter.get('/lessons/:id', async (req, res) => {
  const userId = req.user!.id;
  const lesson = await db.get<any>('SELECT * FROM lessons WHERE id = ?', [req.params.id]);
  if (!lesson) return res.status(404).json({ error: 'not_found', message: 'Lesson not found.' });
  const premium = await isPremium(userId);
  if (Number(lesson.is_premium) === 1 && !premium) {
    return res.status(402).json({ error: 'premium_required', message: 'This lesson is part of NOVA Premium.' });
  }
  const quiz = await db.get<any>('SELECT id, title, questions FROM quizzes WHERE lesson_id = ?', [lesson.id]);
  const completion = await db.get<any>('SELECT score, completed_at FROM lesson_completions WHERE user_id = ? AND lesson_id = ?', [
    userId,
    lesson.id,
  ]);
  res.json({
    lesson: {
      id: lesson.id,
      title: lesson.title,
      summary: lesson.summary,
      level: lesson.level,
      xp: Number(lesson.xp),
      minutes: Number(lesson.minutes),
      isPremium: Boolean(lesson.is_premium),
      content: safeParse(lesson.content, { objectives: [], sections: [], keyPhrases: [], practice: [] }),
    },
    quiz: quiz
      ? { id: quiz.id, title: quiz.title, questions: safeParse(quiz.questions, []).map((q: any) => ({ q: q.q, options: q.options })) }
      : null,
    completion: completion ? { score: Number(completion.score), completedAt: completion.completed_at } : null,
  });
});

learnRouter.post('/lessons/:id/complete', async (req, res) => {
  const userId = req.user!.id;
  const lesson = await db.get<any>('SELECT id, title, xp FROM lessons WHERE id = ?', [req.params.id]);
  if (!lesson) return res.status(404).json({ error: 'not_found', message: 'Lesson not found.' });
  const score = Math.max(0, Math.min(100, Number(req.body?.score ?? 100)));
  const existing = await db.get('SELECT 1 FROM lesson_completions WHERE user_id = ? AND lesson_id = ?', [userId, lesson.id]);
  if (existing) {
    await db.run('UPDATE lesson_completions SET score = ?, completed_at = ? WHERE user_id = ? AND lesson_id = ?', [
      score,
      now(),
      userId,
      lesson.id,
    ]);
  } else {
    await db.run('INSERT INTO lesson_completions (user_id, lesson_id, score, completed_at) VALUES (?, ?, ?, ?)', [
      userId,
      lesson.id,
      score,
      now(),
    ]);
    await addActivity({ userId, kind: 'lesson', minutes: 5, xp: Number(lesson.xp), meta: { lesson: lesson.title, score } });
    await recordUsage(userId, 'lesson_complete', lesson.title);
  }
  const unlocked = await checkAchievements(userId);
  res.json({ ok: true, unlocked, xp: Number(lesson.xp) });
});

learnRouter.get('/vocabulary/daily', async (req, res) => {
  const profile = await getProfile(req.user!.id);
  const level = String(req.query.level ?? profile?.english_level ?? 'Beginner');
  const limit = Math.min(20, Number(req.query.limit ?? 5));
  const words = await db.all<any>(
    'SELECT id, word, meaning, translations, pronunciation, part_of_speech, example, synonyms, antonyms, level FROM vocabulary WHERE level = ? ORDER BY day_index ASC LIMIT ?',
    [level, limit],
  );
  const pool = words.length ? words : await db.all<any>('SELECT * FROM vocabulary ORDER BY day_index ASC LIMIT ?', [limit]);
  const saved = (
    await db.all<{ vocab_id: string }>('SELECT vocab_id FROM user_vocabulary WHERE user_id = ?', [req.user!.id])
  ).map((r) => r.vocab_id);
  res.json({
    words: pool.map((w) => ({
      id: w.id,
      word: w.word,
      meaning: w.meaning,
      translations: safeParse(w.translations, {}),
      pronunciation: w.pronunciation,
      partOfSpeech: w.part_of_speech,
      example: w.example,
      synonyms: safeParse(w.synonyms, []),
      antonyms: safeParse(w.antonyms, []),
      level: w.level,
      saved: saved.includes(w.id),
    })),
  });
});

learnRouter.get('/vocabulary', async (req, res) => {
  const q = String(req.query.q ?? '').trim();
  const level = String(req.query.level ?? '');
  const params: any[] = [];
  let sql = 'SELECT * FROM vocabulary WHERE 1=1';
  if (q) {
    sql += ' AND (LOWER(word) LIKE ? OR LOWER(meaning) LIKE ?)';
    params.push(`%${q.toLowerCase()}%`, `%${q.toLowerCase()}%`);
  }
  if (level) {
    sql += ' AND level = ?';
    params.push(level);
  }
  sql += ' ORDER BY day_index ASC LIMIT 200';
  const rows = await db.all<any>(sql, params);
  const saved = (
    await db.all<{ vocab_id: string }>('SELECT vocab_id FROM user_vocabulary WHERE user_id = ?', [req.user!.id])
  ).map((r) => r.vocab_id);
  res.json({
    words: rows.map((w) => ({
      id: w.id,
      word: w.word,
      meaning: w.meaning,
      translations: safeParse(w.translations, {}),
      pronunciation: w.pronunciation,
      partOfSpeech: w.part_of_speech,
      example: w.example,
      synonyms: safeParse(w.synonyms, []),
      antonyms: safeParse(w.antonyms, []),
      level: w.level,
      saved: saved.includes(w.id),
    })),
  });
});

learnRouter.get('/vocabulary/saved', async (req, res) => {
  const rows = await db.all<any>(
    `SELECT v.* FROM user_vocabulary uv JOIN vocabulary v ON v.id = uv.vocab_id WHERE uv.user_id = ? ORDER BY uv.created_at DESC`,
    [req.user!.id],
  );
  res.json({
    words: rows.map((w) => ({
      id: w.id,
      word: w.word,
      meaning: w.meaning,
      translations: safeParse(w.translations, {}),
      pronunciation: w.pronunciation,
      partOfSpeech: w.part_of_speech,
      example: w.example,
      synonyms: safeParse(w.synonyms, []),
      antonyms: safeParse(w.antonyms, []),
      level: w.level,
      saved: true,
    })),
  });
});

learnRouter.post('/vocabulary/:id/save', async (req, res) => {
  const userId = req.user!.id;
  const word = await db.get<any>('SELECT id, word FROM vocabulary WHERE id = ?', [req.params.id]);
  if (!word) return res.status(404).json({ error: 'not_found', message: 'Word not found.' });
  const existing = await db.get('SELECT 1 FROM user_vocabulary WHERE user_id = ? AND vocab_id = ?', [userId, word.id]);
  if (!existing) {
    await db.run('INSERT INTO user_vocabulary (user_id, vocab_id, status, created_at) VALUES (?, ?, ?, ?)', [
      userId,
      word.id,
      'saved',
      now(),
    ]);
    await addActivity({ userId, kind: 'vocabulary', minutes: 1, xp: 2, meta: { word: word.word } });
  }
  const unlocked = await checkAchievements(userId);
  res.json({ ok: true, saved: true, unlocked });
});

learnRouter.delete('/vocabulary/:id/save', async (req, res) => {
  await db.run('DELETE FROM user_vocabulary WHERE user_id = ? AND vocab_id = ?', [req.user!.id, req.params.id]);
  res.json({ ok: true, saved: false });
});

learnRouter.post('/quizzes/:id/submit', async (req, res) => {
  const userId = req.user!.id;
  const quiz = await db.get<any>('SELECT id, title, questions FROM quizzes WHERE id = ?', [req.params.id]);
  if (!quiz) return res.status(404).json({ error: 'not_found', message: 'Quiz not found.' });
  const questions = safeParse<any[]>(quiz.questions, []);
  const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];
  let score = 0;
  const review = questions.map((question, index) => {
    const given = Number(answers[index]);
    const correct = given === Number(question.answer);
    if (correct) score += 1;
    return { q: question.q, options: question.options, given, answer: question.answer, correct, explain: question.explain ?? '' };
  });
  await db.run('INSERT INTO quiz_results (id, user_id, quiz_id, quiz_title, score, total, answers, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
    uuid(),
    userId,
    quiz.id,
    quiz.title,
    score,
    questions.length,
    JSON.stringify(review),
    now(),
  ]);
  const xp = score * 4;
  await addActivity({ userId, kind: 'quiz', minutes: 3, xp, meta: { quiz: quiz.title, score, total: questions.length } });
  const unlocked = await checkAchievements(userId);
  res.json({ score, total: questions.length, xp, review, unlocked });
});

learnRouter.get('/scenarios', (_req, res) => {
  res.json({ scenarios });
});

learnRouter.get('/reading', (_req, res) => {
  res.json({ passages: readingPassages });
});

learnRouter.get('/listening', (_req, res) => {
  res.json({ clips: listeningClips });
});

learnRouter.get('/writing-prompts', (_req, res) => {
  res.json({ prompts: writingPrompts });
});

learnRouter.get('/writing', async (req, res) => {
  const rows = await db.all<any>('SELECT id, prompt, text, feedback, score, created_at FROM writing_submissions WHERE user_id = ? ORDER BY created_at DESC LIMIT 20', [
    req.user!.id,
  ]);
  res.json({
    submissions: rows.map((r) => ({
      id: r.id,
      prompt: r.prompt,
      text: r.text,
      feedback: safeParse(r.feedback, {}),
      score: Number(r.score),
      createdAt: r.created_at,
    })),
  });
});

learnRouter.post('/reading/:slug/result', async (req, res) => {
  const passage = readingPassages.find((p) => p.slug === req.params.slug);
  if (!passage) return res.status(404).json({ error: 'not_found', message: 'Passage not found.' });
  const score = Math.max(0, Math.min(passage.questions.length, Number(req.body?.score ?? 0)));
  await db.run('INSERT INTO quiz_results (id, user_id, quiz_id, quiz_title, score, total, answers, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
    uuid(),
    req.user!.id,
    `reading:${passage.slug}`,
    `Reading · ${passage.title}`,
    score,
    passage.questions.length,
    JSON.stringify(req.body?.answers ?? []),
    now(),
  ]);
  await addActivity({ userId: req.user!.id, kind: 'reading', minutes: 4, xp: score * 3, meta: { title: passage.title } });
  res.json({ ok: true, score, total: passage.questions.length });
});

learnRouter.post('/listening/:slug/result', async (req, res) => {
  const clip = listeningClips.find((c) => c.slug === req.params.slug);
  if (!clip) return res.status(404).json({ error: 'not_found', message: 'Clip not found.' });
  const score = Math.max(0, Math.min(clip.questions.length, Number(req.body?.score ?? 0)));
  await db.run('INSERT INTO quiz_results (id, user_id, quiz_id, quiz_title, score, total, answers, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', [
    uuid(),
    req.user!.id,
    `listening:${clip.slug}`,
    `Listening · ${clip.title}`,
    score,
    clip.questions.length,
    JSON.stringify(req.body?.answers ?? []),
    now(),
  ]);
  await addActivity({ userId: req.user!.id, kind: 'listening', minutes: 4, xp: score * 3, meta: { title: clip.title } });
  res.json({ ok: true, score, total: clip.questions.length });
});

learnRouter.get('/progress', async (req, res) => {
  const userId = req.user!.id;
  const profile = await getProfile(userId);
  const days = Math.min(90, Number(req.query.days ?? 30));
  const series = await db.all<{ date: string; minutes: number; xp: number }>(
    'SELECT date, minutes, xp FROM learning_progress WHERE user_id = ? AND date >= ? ORDER BY date ASC',
    [userId, new Date(Date.now() - (days - 1) * 86_400_000).toISOString().slice(0, 10)],
  );
  const speaking = await db.all<any>('SELECT score, created_at, scenario_title FROM speaking_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 10', [userId]);
  const grammarAvg = {
    avg: speaking.length ? speaking.reduce((sum, row) => sum + Number(row.score || 0), 0) / speaking.length : 0,
  };
  const quizzes = await db.all<any>('SELECT quiz_title, score, total, created_at FROM quiz_results WHERE user_id = ? ORDER BY created_at DESC LIMIT 10', [userId]);
  const achievements = await db.all<any>('SELECT code, title, description, icon, unlocked_at FROM achievements WHERE user_id = ? ORDER BY unlocked_at DESC', [userId]);

  const totals = {
    lessons: Number((await db.get<{ c: number }>('SELECT COUNT(*) AS c FROM lesson_completions WHERE user_id = ?', [userId]))?.c ?? 0),
    speaking: Number((await db.get<{ c: number }>('SELECT COUNT(*) AS c FROM speaking_sessions WHERE user_id = ?', [userId]))?.c ?? 0),
    vocab: Number((await db.get<{ c: number }>('SELECT COUNT(*) AS c FROM user_vocabulary WHERE user_id = ?', [userId]))?.c ?? 0),
    grammar: Number((await db.get<{ c: number }>('SELECT COUNT(*) AS c FROM grammar_feedback WHERE user_id = ?', [userId]))?.c ?? 0),
    quizzes: Number((await db.get<{ c: number }>('SELECT COUNT(*) AS c FROM quiz_results WHERE user_id = ?', [userId]))?.c ?? 0),
    minutes: Number((await db.get<{ s: number }>('SELECT SUM(minutes) AS s FROM learning_progress WHERE user_id = ?', [userId]))?.s ?? 0),
  };

  const speakingAvg = speaking.length ? Math.round(speaking.reduce((sum, s) => sum + Number(s.score || 0), 0) / speaking.length) : 0;
  const quizAvg = quizzes.length
    ? Math.round((quizzes.reduce((sum, q) => sum + Number(q.score) / Math.max(1, Number(q.total)), 0) / quizzes.length) * 100)
    : 0;

  res.json({
    profile: profile
      ? {
          streak: Number(profile.streak),
          longestStreak: Number(profile.longest_streak),
          xp: Number(profile.xp),
          englishLevel: profile.english_level,
          dailyMinutes: Number(profile.daily_minutes),
        }
      : null,
    series,
    totals,
    speakingAvg,
    quizAvg,
    grammarAvg: Number(grammarAvg?.avg ?? 0),
    speaking: speaking.map((s) => ({ score: Number(s.score), title: s.scenario_title, createdAt: s.created_at })),
    quizzes: quizzes.map((q) => ({ title: q.quiz_title, score: Number(q.score), total: Number(q.total), createdAt: q.created_at })),
    achievements: achievements.map((a) => ({ code: a.code, title: a.title, description: a.description, icon: a.icon, unlockedAt: a.unlocked_at })),
    levelProgress: levelOrder.indexOf(profile?.english_level ?? 'Beginner') + 1,
  });
});

learnRouter.get('/achievements', async (req, res) => {
  const rows = await db.all<any>('SELECT code, title, description, icon, unlocked_at FROM achievements WHERE user_id = ? ORDER BY unlocked_at DESC', [
    req.user!.id,
  ]);
  res.json({ achievements: rows });
});

learnRouter.post('/activity', async (req, res) => {
  const kind = String(req.body?.kind ?? 'practice');
  const minutes = Math.max(0, Math.min(120, Number(req.body?.minutes ?? 1)));
  const xp = Math.max(0, Math.min(200, Number(req.body?.xp ?? 0)));
  await addActivity({ userId: req.user!.id, kind, minutes, xp, meta: req.body?.meta ?? {} });
  res.json({ ok: true });
});

learnRouter.get('/translation-history', async (req, res) => {
  const rows = await db.all<any>('SELECT * FROM translation_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 25', [req.user!.id]);
  res.json({
    history: rows.map((r) => ({
      id: r.id,
      sourceText: r.source_text,
      translatedText: r.translated_text,
      sourceLanguage: r.source_language,
      targetLanguage: r.target_language,
      createdAt: r.created_at,
    })),
  });
});

/* ---------------------------------------------------------------- billing */

const PLANS = [
  { id: 'free', name: 'Free', price: 0, priceLabel: '₹0', features: ['Basic lessons', 'Daily vocabulary', 'Limited AI chat', 'Basic speaking drills'] },
  {
    id: 'premium',
    name: 'Premium',
    price: 299,
    priceLabel: '₹299 / month',
    features: ['Unlimited AI conversations', 'Extended voice practice', 'Advanced feedback', 'Complete courses', 'Detailed progress reports'],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 599,
    priceLabel: '₹599 / month',
    features: ['Everything in Premium', 'Interview coach intensives', 'Priority AI responses', 'Unlimited pronunciation analysis'],
  },
];

learnRouter.get('/subscription', async (req, res) => {
  const rows = await db.all<any>('SELECT plan, status, provider, started_at, expires_at FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1', [
    req.user!.id,
  ]);
  const current = rows[0];
  res.json({
    plans: PLANS,
    current: current ? { plan: current.plan, status: current.status, provider: current.provider, expiresAt: current.expires_at } : { plan: 'free', status: 'active' },
    premium: await isPremium(req.user!.id),
    paymentsConfigured: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID),
  });
});

learnRouter.post('/subscription', async (req, res) => {
  const plan = String(req.body?.plan ?? '').trim();
  if (!PLANS.some((p) => p.id === plan)) {
    return res.status(400).json({ error: 'invalid_request', message: 'Unknown plan.' });
  }
  if (plan === 'free') {
    await db.run('UPDATE subscriptions SET status = ? WHERE user_id = ?', ['cancelled', req.user!.id]);
    return res.json({ ok: true, plan, status: 'active' });
  }
  const paymentsConfigured = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID);
  const existing = await db.get<any>('SELECT id FROM subscriptions WHERE user_id = ? AND plan = ? AND status = ?', [req.user!.id, plan, 'pending']);
  if (!existing) {
    await db.run(
      'INSERT INTO subscriptions (id, user_id, plan, status, provider, started_at, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [uuid(), req.user!.id, plan, paymentsConfigured ? 'pending_payment' : 'pending', paymentsConfigured ? 'stripe' : 'manual', null, null, now()],
    );
  }
  res.json({
    ok: true,
    plan,
    status: paymentsConfigured ? 'pending_payment' : 'pending',
    message: paymentsConfigured
      ? 'Checkout will open once the payment session is created.'
      : 'Request recorded. An admin must activate this plan until payment credentials are configured.',
  });
});
