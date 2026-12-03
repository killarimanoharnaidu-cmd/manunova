import { Router } from 'express';
import { config } from '../config';
import { db, now, uuid } from '../db';
import { isPremium, rateLimit, recordUsage, requireAuth, usageToday } from '../auth';
import { aiJson, aiStatus, systemPrompt, LANGUAGE_NAMES, transcribeAudio, synthesizeSpeech } from '../ai';
import { addActivity, checkAchievements, getProfile, parsePrefs } from '../helpers';
import { scenarios } from '../content';

export const aiRouter = Router();
aiRouter.use(requireAuth);

type Correction = { has_error: boolean; original: string; corrected: string; explanation: string; examples: string[] };
type ChatReply = { reply: string; corrections?: Correction; follow_up_question?: string; vocabulary_tip?: string };

aiRouter.get('/status', (_req, res) => {
  res.json(aiStatus());
});

const VOICE_ENV = ['OPENAI_API_KEY', 'GROQ_API_KEY', 'DEEPGRAM_API_KEY', 'ELEVENLABS_API_KEY'];

/** Every supported provider, whether it is configured, and which one is active. */
aiRouter.get('/providers', (_req, res) => {
  const status = aiStatus();
  res.json({
    configured: status.configured,
    active: status.provider,
    model: status.model,
    fallbacks: status.fallbacks,
    speech: {
      recognition: status.speechRecognition,
      recognitionMode: status.speechRecognitionMode,
      synthesis: status.speechSynthesis,
      synthesisMode: status.speechSynthesisMode,
    },
    requiredEnvironment: status.requiredEnvironment,
    chat: status.providers.chat,
    voice: status.providers.speech,
  });
});

/** Server-side speech recognition (Whisper / Deepgram / ElevenLabs Scribe). */
aiRouter.post('/transcribe', async (req, res) => {
  const userId = req.user!.id;
  if (!rateLimit(`stt:${userId}`, 30, 60_000)) return tooMany(res);

  const audio = typeof req.body?.audio === 'string' ? req.body.audio : '';
  if (audio.length < 32) {
    return res.status(400).json({ error: 'invalid_request', message: 'No audio was received. Please record again.' });
  }

  let buffer: Buffer;
  try {
    buffer = Buffer.from(audio, 'base64');
  } catch {
    return res.status(400).json({ error: 'invalid_request', message: 'The audio could not be read.' });
  }
  if (!buffer.length) return res.status(400).json({ error: 'invalid_request', message: 'The audio was empty.' });
  if (buffer.length > 8_000_000) {
    return res.status(413).json({ error: 'too_large', message: 'That recording is too long. Please keep it under 60 seconds.' });
  }

  try {
    const result = await transcribeAudio(
      buffer,
      typeof req.body?.mime === 'string' ? req.body.mime : 'audio/webm',
      typeof req.body?.language === 'string' ? req.body.language : undefined,
    );
    if (!result) {
      return res.status(503).json({
        error: 'ai_not_configured',
        message: 'Server speech recognition is not configured. NOVA will use your browser recogniser instead.',
        requiredEnvironment: VOICE_ENV,
        fallback: 'browser',
      });
    }
    res.json({ text: result.text, provider: result.provider, model: result.model, mode: 'server' });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Speech recognition failed.';
    res.status(502).json({ error: 'stt_failed', message, requiredEnvironment: VOICE_ENV, fallback: 'browser' });
  }
});

/** Server-side voice synthesis (OpenAI TTS / ElevenLabs / Deepgram Aura). */
aiRouter.post('/speak', async (req, res) => {
  const userId = req.user!.id;
  if (!rateLimit(`tts:${userId}`, 40, 60_000)) return tooMany(res);

  const text = typeof req.body?.text === 'string' ? req.body.text.trim() : '';
  if (!text) return res.status(400).json({ error: 'invalid_request', message: 'There is no text to speak.' });
  if (text.length > 4000) return res.status(400).json({ error: 'invalid_request', message: 'Please keep the text under 4000 characters.' });

  const speedRaw = Number(req.body?.speed);
  const speed = Number.isFinite(speedRaw) ? Math.min(1.5, Math.max(0.5, speedRaw)) : 1;

  try {
    const result = await synthesizeSpeech(text, speed);
    if (!result) {
      return res.status(503).json({
        error: 'ai_not_configured',
        message: 'Server voice is not configured. NOVA will use your browser voice instead.',
        requiredEnvironment: VOICE_ENV,
        fallback: 'browser',
      });
    }
    res.json({
      audio: result.audio.toString('base64'),
      mime: result.mime,
      provider: result.provider,
      model: result.model,
      mode: 'server',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Voice synthesis failed.';
    res.status(502).json({ error: 'tts_failed', message, requiredEnvironment: VOICE_ENV, fallback: 'browser' });
  }
});

function tooMany(res: any) {
  return res.status(429).json({ error: 'rate_limited', message: 'That was fast! Please wait a few seconds and try again.' });
}

function limitReached(res: any, message: string) {
  return res.status(402).json({ error: 'limit_reached', message });
}

// ---------------------------------------------------------------- conversations
aiRouter.get('/conversations', async (req, res) => {
  const rows = await db.all<any>(
    `SELECT c.id, c.title, c.mode, c.created_at, c.updated_at,
            (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) AS message_count,
            (SELECT content FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message
     FROM conversations c WHERE c.user_id = ? ORDER BY c.updated_at DESC LIMIT 50`,
    [req.user!.id],
  );
  res.json({
    conversations: rows.map((r) => ({
      id: r.id,
      title: r.title,
      mode: r.mode,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      messageCount: Number(r.message_count),
      lastMessage: r.last_message,
    })),
  });
});

aiRouter.get('/conversations/:id', async (req, res) => {
  const convo = await db.get<any>('SELECT * FROM conversations WHERE id = ? AND user_id = ?', [req.params.id, req.user!.id]);
  if (!convo) return res.status(404).json({ error: 'not_found', message: 'Conversation not found.' });
  const messages = await db.all<any>('SELECT id, role, content, meta, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at ASC', [
    convo.id,
  ]);
  res.json({
    conversation: { id: convo.id, title: convo.title, mode: convo.mode },
    messages: messages.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      meta: m.meta ? JSON.parse(m.meta) : {},
      createdAt: m.created_at,
    })),
  });
});

aiRouter.delete('/conversations/:id', async (req, res) => {
  const convo = await db.get<any>('SELECT id FROM conversations WHERE id = ? AND user_id = ?', [req.params.id, req.user!.id]);
  if (!convo) return res.status(404).json({ error: 'not_found', message: 'Conversation not found.' });
  await db.run('DELETE FROM messages WHERE conversation_id = ? AND user_id = ?', [convo.id, req.user!.id]);
  await db.run('DELETE FROM conversations WHERE id = ? AND user_id = ?', [convo.id, req.user!.id]);
  res.json({ ok: true });
});

// ---------------------------------------------------------------- chat
aiRouter.post('/chat', async (req, res) => {
  const userId = req.user!.id;
  const message = String(req.body?.message ?? '').trim();
  if (!message) return res.status(400).json({ error: 'invalid_request', message: 'Please type or say something first.' });
  if (message.length > 2000) return res.status(400).json({ error: 'invalid_request', message: 'Please keep each message under 2000 characters.' });
  if (!rateLimit(`ai:${userId}`, 20, 60_000)) return tooMany(res);

  const premium = await isPremium(userId);
  const used = await usageToday(userId, 'ai_chat');
  const dailyLimit = premium ? 500 : config.freeLimits.aiMessagesPerDay;
  if (used >= dailyLimit) {
    return limitReached(
      res,
      premium
        ? 'You reached the daily practice limit. Please continue tomorrow.'
        : `The free plan includes ${dailyLimit} NOVA messages per day. Upgrade to NOVA Premium for unlimited practice.`,
    );
  }

  const profile = await getProfile(userId);
  const prefs = parsePrefs(profile?.prefs);
  const mode = String(req.body?.mode ?? 'friendly_teacher');
  const explanationMode = String(req.body?.explanationMode ?? prefs.explanationMode ?? 'native_support');

  let conversationId = String(req.body?.conversationId ?? '');
  let convo = conversationId
    ? await db.get<any>('SELECT * FROM conversations WHERE id = ? AND user_id = ?', [conversationId, userId])
    : undefined;
  if (!convo) {
    conversationId = uuid();
    const ts = now();
    await db.run('INSERT INTO conversations (id, user_id, mode, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)', [
      conversationId,
      userId,
      mode,
      message.slice(0, 60),
      ts,
      ts,
    ]);
  }

  const history = await db.all<any>('SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 12', [conversationId]);
  const prior = history.reverse().map((m) => ({ role: m.role === 'assistant' ? ('assistant' as const) : ('user' as const), content: m.content }));

  const result = await aiJson<ChatReply>(
    [
      {
        role: 'system',
        content: systemPrompt({
          mode,
          level: profile?.english_level ?? 'Beginner',
          nativeLanguage: profile?.native_language ?? 'English',
          explanationMode: explanationMode === 'english_only' ? 'english_only' : 'native_support',
          name: profile?.name ?? undefined,
        }),
      },
      ...prior,
      { role: 'user', content: message },
    ],
    { temperature: 0.6, maxTokens: 700 },
  );

  const reply = String(result?.reply ?? '').trim();
  if (!reply) throw new Error('AI returned an empty reply');

  const corrections: Correction = {
    has_error: Boolean(result?.corrections?.has_error),
    original: String(result?.corrections?.original ?? ''),
    corrected: String(result?.corrections?.corrected ?? ''),
    explanation: String(result?.corrections?.explanation ?? ''),
    examples: Array.isArray(result?.corrections?.examples) ? result!.corrections!.examples.slice(0, 3).map(String) : [],
  };

  const ts = now();
  await db.run('INSERT INTO messages (id, conversation_id, user_id, role, content, meta, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    uuid(),
    conversationId,
    userId,
    'user',
    message,
    '{}',
    ts,
  ]);
  await db.run('INSERT INTO messages (id, conversation_id, user_id, role, content, meta, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    uuid(),
    conversationId,
    userId,
    'assistant',
    reply,
    JSON.stringify({
      corrections,
      followUp: String(result?.follow_up_question ?? ''),
      vocabularyTip: String(result?.vocabulary_tip ?? ''),
      mode,
    }),
    now(),
  ]);
  await db.run('UPDATE conversations SET updated_at = ?, mode = ? WHERE id = ?', [now(), mode, conversationId]);

  await addActivity({ userId, kind: 'ai_chat', minutes: 2, xp: 3, meta: { mode } });
  await recordUsage(userId, 'ai_chat', mode);
  const unlocked = await checkAchievements(userId);

  res.json({
    conversationId,
    reply,
    corrections,
    followUp: String(result?.follow_up_question ?? ''),
    vocabularyTip: String(result?.vocabulary_tip ?? ''),
    usage: { used: used + 1, limit: dailyLimit },
    unlocked,
  });
});

// ---------------------------------------------------------------- grammar
type GrammarResult = {
  score: number;
  corrected: string;
  natural: string;
  explanation: string;
  issues: { type: string; original: string; corrected: string; explanation: string }[];
  examples: string[];
};

aiRouter.post('/grammar', async (req, res) => {
  const userId = req.user!.id;
  const text = String(req.body?.text ?? '').trim();
  if (!text) return res.status(400).json({ error: 'invalid_request', message: 'Please write or say a sentence first.' });
  if (text.length > 1500) return res.status(400).json({ error: 'invalid_request', message: 'Please keep sentences under 1500 characters.' });
  if (!rateLimit(`grammar:${userId}`, 15, 60_000)) return tooMany(res);

  const premium = await isPremium(userId);
  const used = await usageToday(userId, 'ai_grammar');
  if (!premium && used >= config.freeLimits.aiMessagesPerDay) {
    return limitReached(res, `The free plan includes ${config.freeLimits.aiMessagesPerDay} AI checks per day. Upgrade to NOVA Premium for more.`);
  }

  const profile = await getProfile(userId);
  const native = LANGUAGE_NAMES[profile?.native_language ?? 'English'] ?? 'English';

  const result = await aiJson<GrammarResult>(
    [
      {
        role: 'system',
        content: [
          'You are NOVA, an English grammar checker for Indian learners.',
          `Learner level: ${profile?.english_level ?? 'Beginner'}. Native language: ${native}.`,
          'Analyse the sentence for tense, articles, prepositions, pronouns, subject-verb agreement, spelling, sentence structure and word order.',
          'Return strict JSON only with this shape:',
          '{"score": number 0-100, "corrected": string, "natural": string, "explanation": string, "issues": [{"type": string, "original": string, "corrected": string, "explanation": string}], "examples": string[]}',
          '"corrected" fixes the mistakes only. "natural" is how a fluent speaker would say the same idea.',
          `Write "explanation" in simple English${native !== 'English' ? ` and add a short ${native} hint in brackets` : ''}.`,
          'If the sentence is already correct, return score 100 and an empty issues array.',
        ].join('\n'),
      },
      { role: 'user', content: text },
    ],
    { temperature: 0.2, maxTokens: 900 },
  );

  const issues = Array.isArray(result?.issues) ? result.issues.slice(0, 12) : [];
  const examples = Array.isArray(result?.examples) ? result.examples.slice(0, 4).map(String) : [];
  const corrected = String(result?.corrected ?? text);
  const natural = String(result?.natural ?? corrected);
  const explanation = String(result?.explanation ?? '');

  await db.run(
    'INSERT INTO grammar_feedback (id, user_id, original, corrected, improved, explanation, issues, examples, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [uuid(), userId, text, corrected, natural, explanation, JSON.stringify(issues), JSON.stringify(examples), now()],
  );
  await addActivity({ userId, kind: 'grammar', minutes: 2, xp: 4, meta: { issues: issues.length } });
  await recordUsage(userId, 'ai_grammar');
  const unlocked = await checkAchievements(userId);

  res.json({
    score: Math.max(0, Math.min(100, Number(result?.score ?? (issues.length ? 60 : 100)))),
    original: text,
    corrected,
    natural,
    explanation,
    issues,
    examples,
    unlocked,
  });
});

// ---------------------------------------------------------------- translation
aiRouter.post('/translate', async (req, res) => {
  const userId = req.user!.id;
  const text = String(req.body?.text ?? '').trim();
  const targetLanguage = String(req.body?.targetLanguage ?? 'Hindi');
  const sourceLanguage = String(req.body?.sourceLanguage ?? 'English');
  if (!text) return res.status(400).json({ error: 'invalid_request', message: 'Please enter text to translate.' });
  if (text.length > 1500) return res.status(400).json({ error: 'invalid_request', message: 'Please keep text under 1500 characters.' });
  if (!rateLimit(`translate:${userId}`, 20, 60_000)) return tooMany(res);

  const premium = await isPremium(userId);
  const used = await usageToday(userId, 'ai_translate');
  if (!premium && used >= config.freeLimits.aiMessagesPerDay) {
    return limitReached(res, `The free plan includes ${config.freeLimits.aiMessagesPerDay} translations per day. Upgrade to NOVA Premium for more.`);
  }

  const result = await aiJson<{ translation: string; transliteration: string; notes: string[] }>(
    [
      {
        role: 'system',
        content: [
          `You are a careful translator between ${sourceLanguage} and ${targetLanguage}.`,
          'Return strict JSON only: {"translation": string, "transliteration": string, "notes": string[]}',
          `Translate naturally into ${targetLanguage}, keeping everyday spoken style. "transliteration" is romanised pronunciation for the target text (empty string if not useful).`,
          'Add up to 3 short notes explaining word choice or a phrase worth remembering.',
        ].join('\n'),
      },
      { role: 'user', content: text },
    ],
    { temperature: 0.2, maxTokens: 800 },
  );

  const translation = String(result?.translation ?? '').trim();
  if (!translation) throw new Error('AI returned an empty translation');

  await db.run(
    'INSERT INTO translation_history (id, user_id, source_text, translated_text, source_language, target_language, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [uuid(), userId, text, translation, sourceLanguage, targetLanguage, now()],
  );
  await addActivity({ userId, kind: 'translation', minutes: 1, xp: 2, meta: { targetLanguage } });
  await recordUsage(userId, 'ai_translate');

  res.json({
    translation,
    transliteration: String(result?.transliteration ?? ''),
    notes: Array.isArray(result?.notes) ? result.notes.slice(0, 3).map(String) : [],
    sourceLanguage,
    targetLanguage,
  });
});

// ---------------------------------------------------------------- speaking evaluation
aiRouter.post('/speaking', async (req, res) => {
  const userId = req.user!.id;
  const transcript = String(req.body?.transcript ?? '').trim();
  const prompt = String(req.body?.prompt ?? '').trim();
  const scenarioId = String(req.body?.scenarioId ?? '');
  const durationSeconds = Math.max(0, Math.min(3600, Number(req.body?.durationSeconds ?? 0)));
  if (!transcript) return res.status(400).json({ error: 'invalid_request', message: 'We could not hear any words. Please try speaking again.' });
  if (!rateLimit(`speak:${userId}`, 12, 60_000)) return tooMany(res);

  const premium = await isPremium(userId);
  const used = await usageToday(userId, 'ai_speaking');
  const limit = premium ? 200 : config.freeLimits.speakingPerDay;
  if (used >= limit) {
    return limitReached(
      res,
      premium ? 'You reached today’s speaking limit.' : `The free plan includes ${limit} AI speaking evaluations per day. Upgrade to NOVA Premium for more voice practice.`,
    );
  }

  const scenario = scenarios.find((s) => s.id === scenarioId);
  const profile = await getProfile(userId);
  const native = LANGUAGE_NAMES[profile?.native_language ?? 'English'] ?? 'English';

  const result = await aiJson<{
    score: number;
    strengths: string[];
    improvements: string[];
    corrections: { original: string; corrected: string; explanation: string }[];
    sample_answer: string;
    next_step: string;
  }>(
    [
      {
        role: 'system',
        content: [
          'You are NOVA, an English speaking coach evaluating a spoken answer that was transcribed by speech recognition.',
          `Learner level: ${profile?.english_level ?? 'Beginner'}. Native language: ${native}.`,
          'Speech recognition may contain odd spellings; judge meaning and grammar, and do not punish likely transcription artefacts harshly.',
          'Return strict JSON only:',
          '{"score": number 0-100, "strengths": string[], "improvements": string[], "corrections": [{"original": string, "corrected": string, "explanation": string}], "sample_answer": string, "next_step": string}',
          'Give 1-3 strengths, 1-3 improvements, up to 4 corrections, a short model answer and one concrete next step.',
        ].join('\n'),
      },
      {
        role: 'user',
        content: `Speaking task: ${prompt || scenario?.prompt || 'Introduce yourself'}\nLearner said: "${transcript}"\nDuration: ${durationSeconds}s`,
      },
    ],
    { temperature: 0.3, maxTokens: 900 },
  );

  const score = Math.max(0, Math.min(100, Number(result?.score ?? 0)));
  const feedback = {
    strengths: Array.isArray(result?.strengths) ? result.strengths.slice(0, 3).map(String) : [],
    improvements: Array.isArray(result?.improvements) ? result.improvements.slice(0, 3).map(String) : [],
    corrections: Array.isArray(result?.corrections) ? result.corrections.slice(0, 4) : [],
    sampleAnswer: String(result?.sample_answer ?? ''),
    nextStep: String(result?.next_step ?? ''),
  };

  const sessionId = uuid();
  await db.run(
    'INSERT INTO speaking_sessions (id, user_id, scenario_id, scenario_title, prompt, transcript, feedback, score, duration_seconds, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [
      sessionId,
      userId,
      scenario?.id ?? null,
      scenario?.title ?? 'Free speaking',
      prompt || scenario?.prompt || '',
      transcript,
      JSON.stringify(feedback),
      score,
      Math.round(durationSeconds),
      now(),
    ],
  );
  await addActivity({
    userId,
    kind: 'speaking',
    minutes: Math.max(1, Math.ceil(durationSeconds / 60)),
    xp: Math.max(6, Math.round(score / 10)),
    meta: { scenario: scenario?.title ?? 'Free speaking', score },
  });
  await recordUsage(userId, 'ai_speaking', scenario?.id ?? 'free');
  const unlocked = await checkAchievements(userId);

  res.json({
    sessionId,
    score,
    ...feedback,
    transcript,
    usage: { used: used + 1, limit },
    unlocked,
  });
});

// ---------------------------------------------------------------- pronunciation
aiRouter.post('/pronunciation', async (req, res) => {
  const userId = req.user!.id;
  const target = String(req.body?.target ?? '').trim();
  const transcript = String(req.body?.transcript ?? '').trim();
  const accent = String(req.body?.accent ?? 'American');
  if (!target) return res.status(400).json({ error: 'invalid_request', message: 'Choose a word or sentence to practise.' });
  if (!transcript) return res.status(400).json({ error: 'invalid_request', message: 'No speech was recognised. Please try again, a little closer to the microphone.' });
  if (!rateLimit(`pron:${userId}`, 15, 60_000)) return tooMany(res);

  const premium = await isPremium(userId);
  const used = await usageToday(userId, 'ai_pronunciation');
  if (!premium && used >= config.freeLimits.speakingPerDay * 2) {
    return limitReached(res, 'You reached today’s pronunciation practice limit. Upgrade to NOVA Premium for unlimited drills.');
  }

  const normalise = (value: string) =>
    value
      .toLowerCase()
      .replace(/[^a-z0-9'\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  const targetWords = normalise(target);
  const spokenWords = normalise(transcript);
  const spokenSet = new Set(spokenWords);
  const matched = targetWords.filter((w) => spokenSet.has(w));
  const missing = targetWords.filter((w) => !spokenSet.has(w));
  const accuracy = targetWords.length ? Math.round((matched.length / targetWords.length) * 100) : 0;

  const profile = await getProfile(userId);
  const native = LANGUAGE_NAMES[profile?.native_language ?? 'English'] ?? 'English';
  const coaching = await aiJson<{ tips: string[]; word_tips: { word: string; tip: string }[] }>(
    [
      {
        role: 'system',
        content: [
          `You are NOVA, a pronunciation coach for a ${native}-speaking learner of English.`,
          `Target accent: ${accent} English. Learner level: ${profile?.english_level ?? 'Beginner'}.`,
          'You receive the practice text and what speech recognition heard. Suggest mouth-position and syllable-stress coaching for the words that were missed or mangled.',
          'Do not claim phonetic precision you cannot measure. Return strict JSON only:',
          '{"tips": string[], "word_tips": [{"word": string, "tip": string}]}',
        ].join('\n'),
      },
      { role: 'user', content: `Practice text: "${target}"\nRecognised: "${transcript}"\nMissed words: ${missing.join(', ') || 'none'}` },
    ],
    { temperature: 0.3, maxTokens: 700 },
  );

  await addActivity({ userId, kind: 'pronunciation', minutes: 2, xp: 3, meta: { accuracy, target } });
  await recordUsage(userId, 'ai_pronunciation', accent);

  res.json({
    accuracy,
    matched,
    missing,
    tips: Array.isArray(coaching?.tips) ? coaching.tips.slice(0, 4).map(String) : [],
    wordTips: Array.isArray(coaching?.word_tips) ? coaching.word_tips.slice(0, 5) : [],
    note: 'Accuracy is based on the words your browser’s speech recognition returned, not on phoneme-level acoustic analysis.',
    usage: { used: used + 1 },
  });
});

// ---------------------------------------------------------------- writing
aiRouter.post('/writing', async (req, res) => {
  const userId = req.user!.id;
  const prompt = String(req.body?.prompt ?? '').trim();
  const text = String(req.body?.text ?? '').trim();
  if (!prompt) return res.status(400).json({ error: 'invalid_request', message: 'Choose a writing prompt first.' });
  if (text.length < 20) return res.status(400).json({ error: 'invalid_request', message: 'Please write at least a couple of sentences.' });
  if (text.length > 4000) return res.status(400).json({ error: 'invalid_request', message: 'Please keep your answer under 4000 characters.' });
  if (!rateLimit(`write:${userId}`, 10, 60_000)) return tooMany(res);

  const profile = await getProfile(userId);
  const result = await aiJson<{
    score: number;
    corrected: string;
    feedback: string;
    strengths: string[];
    improvements: string[];
    vocabulary: string[];
  }>(
    [
      {
        role: 'system',
        content: [
          'You are NOVA, an English writing coach for Indian learners.',
          `Learner level: ${profile?.english_level ?? 'Beginner'}.`,
          'Return strict JSON only:',
          '{"score": number 0-100, "corrected": string, "feedback": string, "strengths": string[], "improvements": string[], "vocabulary": string[]}',
          'Corrected text must preserve the learner’s ideas and voice. Feedback must be encouraging and specific.',
        ].join('\n'),
      },
      { role: 'user', content: `Prompt: ${prompt}\n\nAnswer:\n${text}` },
    ],
    { temperature: 0.3, maxTokens: 1200 },
  );

  const score = Math.max(0, Math.min(100, Number(result?.score ?? 0)));
  const feedback = {
    corrected: String(result?.corrected ?? ''),
    feedback: String(result?.feedback ?? ''),
    strengths: Array.isArray(result?.strengths) ? result.strengths.slice(0, 4).map(String) : [],
    improvements: Array.isArray(result?.improvements) ? result.improvements.slice(0, 4).map(String) : [],
    vocabulary: Array.isArray(result?.vocabulary) ? result.vocabulary.slice(0, 6).map(String) : [],
  };
  const id = uuid();
  await db.run('INSERT INTO writing_submissions (id, user_id, prompt, text, feedback, score, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [
    id,
    userId,
    prompt,
    text,
    JSON.stringify(feedback),
    score,
    now(),
  ]);
  await addActivity({ userId, kind: 'writing', minutes: 5, xp: Math.max(5, Math.round(score / 8)), meta: { prompt } });
  await recordUsage(userId, 'ai_writing');
  const unlocked = await checkAchievements(userId);

  res.json({ id, score, ...feedback, unlocked });
});

// ---------------------------------------------------------------- word explainer
aiRouter.post('/vocabulary', async (req, res) => {
  const userId = req.user!.id;
  const word = String(req.body?.word ?? '').trim();
  if (!word) return res.status(400).json({ error: 'invalid_request', message: 'Choose a word first.' });
  if (!rateLimit(`vocab:${userId}`, 20, 60_000)) return tooMany(res);

  const profile = await getProfile(userId);
  const native = LANGUAGE_NAMES[profile?.native_language ?? 'English'] ?? 'English';
  const result = await aiJson<{ translation: string; explanation: string; example_native: string; usage_tip: string }>(
    [
      {
        role: 'system',
        content: [
          `You explain English words to a ${native} speaker learning English at ${profile?.english_level ?? 'Beginner'} level.`,
          'Return strict JSON only: {"translation": string, "explanation": string, "example_native": string, "usage_tip": string}',
          `"translation" is the ${native} word or short phrase. "explanation" is a simple English definition. "example_native" is one English example sentence plus its ${native} meaning. "usage_tip" is one practical speaking tip.`,
        ].join('\n'),
      },
      { role: 'user', content: word },
    ],
    { temperature: 0.3, maxTokens: 600 },
  );

  await recordUsage(userId, 'ai_vocabulary', word);
  res.json({
    word,
    translation: String(result?.translation ?? ''),
    explanation: String(result?.explanation ?? ''),
    exampleNative: String(result?.example_native ?? ''),
    usageTip: String(result?.usage_tip ?? ''),
  });
});
