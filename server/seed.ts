import { config } from './config';
import { courses, vocabulary, quizzes, achievementDefs } from './content';
import { db, now, today, uuid } from './db';
import { hashPassword } from './auth';
import { buildLearningPlan, checkAchievements, ensureProfile } from './helpers';

export async function seed() {
  // Courses + lessons
  for (const course of courses) {
    const courseId = uuid();
    await db.run(
      'INSERT INTO courses (id, slug, level, title, subtitle, description, icon, order_index, is_premium) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)',
      [courseId, course.slug, course.level, course.title, course.subtitle, course.description, course.icon, course.order],
    );
    for (const lesson of course.lessons) {
      await db.run(
        `INSERT INTO lessons (id, course_id, slug, title, summary, type, level, order_index, xp, minutes, is_premium, content)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          uuid(),
          courseId,
          lesson.slug,
          lesson.title,
          lesson.summary,
          lesson.type,
          course.level,
          lesson.order,
          lesson.xp,
          lesson.minutes,
          lesson.premium ? 1 : 0,
          JSON.stringify(lesson.content),
        ],
      );
    }
  }

  // Vocabulary
  let dayIndex = 1;
  for (const word of vocabulary) {
    await db.run(
      `INSERT INTO vocabulary (id, word, meaning, translations, pronunciation, part_of_speech, example, synonyms, antonyms, level, day_index)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        uuid(),
        word.word,
        word.meaning,
        JSON.stringify(word.t),
        word.pronunciation,
        word.pos,
        word.example,
        JSON.stringify(word.synonyms),
        JSON.stringify(word.antonyms),
        word.level,
        dayIndex++,
      ],
    );
  }

  // Quizzes
  for (const quiz of quizzes) {
    const lesson = await db.get<{ id: string }>('SELECT id FROM lessons WHERE slug = ?', [quiz.lessonSlug]);
    await db.run('INSERT INTO quizzes (id, lesson_id, title, level, questions) VALUES (?, ?, ?, ?, ?)', [
      uuid(),
      lesson?.id ?? null,
      quiz.title,
      quiz.level,
      JSON.stringify(quiz.questions),
    ]);
  }

  // Admin account (role based access control)
  const adminId = uuid();
  const adminTs = now();
  await db.run(
    `INSERT INTO users (id, email, username, password_hash, role, name, provider, created_at)
     VALUES (?, ?, ?, ?, 'admin', ?, 'password', ?)`,
    [adminId, config.adminEmail.toLowerCase(), config.adminUsername, hashPassword(config.adminPassword), 'NOVA Admin', adminTs],
  );
  await ensureProfile(adminId, 'NOVA Admin');
  await db.run(
    `UPDATE profiles SET native_language = 'Telugu', english_level = 'Advanced', goal = 'Prepare for interviews',
     daily_minutes = 15, onboarding_complete = 1, updated_at = ? WHERE user_id = ?`,
    [adminTs, adminId],
  );

  // Demo learner so the app can be explored immediately
  const demoId = uuid();
  await db.run(
    `INSERT INTO users (id, email, username, password_hash, role, name, provider, created_at)
     VALUES (?, ?, ?, ?, 'user', ?, 'password', ?)`,
    [demoId, 'demo@novaenglish.ai', 'demo', hashPassword('demo1234'), 'Demo Learner', adminTs],
  );
  await ensureProfile(demoId, 'Demo Learner');
  await db.run(
    `UPDATE profiles SET native_language = 'Telugu', english_level = 'Elementary', goal = 'Speak fluently',
     daily_minutes = 10, onboarding_complete = 1, streak = 2, longest_streak = 4, xp = 120, last_active = ?, updated_at = ?
     WHERE user_id = ?`,
    [today(), adminTs, demoId],
  );
  await buildLearningPlan({
    userId: demoId,
    level: 'Elementary',
    goal: 'Speak fluently',
    dailyMinutes: 10,
    nativeLanguage: 'Telugu',
  });

  const firstLesson = await db.get<{ id: string; xp: number }>('SELECT id, xp FROM lessons ORDER BY order_index ASC LIMIT 1');
  if (firstLesson) {
    await db.run('INSERT INTO lesson_completions (user_id, lesson_id, score, completed_at) VALUES (?, ?, ?, ?)', [
      demoId,
      firstLesson.id,
      80,
      now(),
    ]);
  }

  const demoWords = await db.all<{ id: string }>('SELECT id FROM vocabulary ORDER BY day_index ASC LIMIT 4');
  for (const word of demoWords) {
    await db.run('INSERT INTO user_vocabulary (user_id, vocab_id, status, created_at) VALUES (?, ?, ?, ?)', [
      demoId,
      word.id,
      'learned',
      now(),
    ]);
  }

  await db.run(
    'INSERT INTO learning_progress (id, user_id, date, minutes, xp, activities, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [uuid(), demoId, today(), 12, 30, JSON.stringify([{ kind: 'lesson', at: now(), lesson: 'Greetings & Introductions' }]), now()],
  );

  for (const plan of ['free']) {
    await db.run(
      'INSERT INTO subscriptions (id, user_id, plan, status, provider, started_at, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [uuid(), demoId, plan, 'active', 'manual', now(), null, now()],
    );
  }
  await checkAchievements(demoId);

  await db.run('INSERT INTO announcements (id, title, body, audience, active, created_at) VALUES (?, ?, ?, ?, 1, ?)', [
    uuid(),
    'Welcome to NOVA English AI 🎉',
    'Start with a 5 minute speaking session and let NOVA correct you gently. Ten minutes a day beats two hours once a week.',
    'all',
    now(),
  ]);
  await db.run('INSERT INTO announcements (id, title, body, audience, active, created_at) VALUES (?, ?, ?, ?, 1, ?)', [
    uuid(),
    'New Intermediate course is live',
    'Fluency strategies, storytelling and listening practice are now available in the Lessons tab.',
    'all',
    now(),
  ]);

  const settings: [string, string][] = [
    ['app_name', 'NOVA ENGLISH AI'],
    ['tagline', 'Your Personal AI English Teacher'],
    ['free_ai_messages_per_day', String(config.freeLimits.aiMessagesPerDay)],
    ['support_email', 'support@novaenglish.ai'],
    ['maintenance_mode', 'false'],
  ];
  for (const [key, value] of settings) {
    await db.run('INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO NOTHING', [key, value]);
  }

  console.log('[db] seeded courses, lessons, vocabulary, quizzes, admin and demo accounts');
}

export const seedMeta = { achievementCount: achievementDefs.length };
