import { createRequire as __cr } from 'module'; const require = __cr(import.meta.url);

// server/index.ts
import fs2 from "node:fs";
import path2 from "node:path";
import express from "express";

// server/config.ts
import "dotenv/config";

// server/providers.ts
var env = (name) => (process.env[name] ?? "").trim();
var firstEnv = (...names) => {
  for (const name of names) {
    const value = env(name);
    if (value) return value;
  }
  return "";
};
var trimSlash = (value) => value.replace(/\/+$/, "");
var CHAT_SPECS = [
  {
    id: "openai",
    label: "OpenAI",
    kind: "openai",
    keys: ["OPENAI_API_KEY", "AI_API_KEY"],
    baseUrl: "https://api.openai.com/v1",
    model: "gpt-4o-mini",
    modelEnv: "OPENAI_MODEL",
    jsonMode: true,
    signupUrl: "https://platform.openai.com/api-keys",
    speech: { stt: true, tts: true }
  },
  {
    id: "anthropic",
    label: "Anthropic Claude",
    kind: "anthropic",
    keys: ["ANTHROPIC_API_KEY", "CLAUDE_API_KEY"],
    baseUrl: "https://api.anthropic.com/v1",
    model: "claude-3-5-haiku-latest",
    modelEnv: "ANTHROPIC_MODEL",
    jsonMode: false,
    signupUrl: "https://console.anthropic.com/settings/keys"
  },
  {
    id: "gemini",
    label: "Google Gemini",
    kind: "gemini",
    keys: ["GEMINI_API_KEY", "GOOGLE_AI_API_KEY", "GOOGLE_GENERATIVE_AI_API_KEY"],
    baseUrl: "https://generativelanguage.googleapis.com/v1beta",
    // The "-latest" alias always points at Google's current flash model, so it
    // survives the model retirements that broke earlier fixed names.
    model: "gemini-flash-latest",
    modelEnv: "GEMINI_MODEL",
    jsonMode: true,
    signupUrl: "https://aistudio.google.com/app/apikey"
  },
  {
    id: "groq",
    label: "Groq",
    kind: "openai",
    keys: ["GROQ_API_KEY"],
    baseUrl: "https://api.groq.com/openai/v1",
    // Groq retires model ids (llama-3.3-70b-versatile now returns 404), so this
    // points at a model the current catalog serves; override with GROQ_MODEL.
    model: "openai/gpt-oss-120b",
    modelEnv: "GROQ_MODEL",
    jsonMode: true,
    signupUrl: "https://console.groq.com/keys",
    speech: { stt: true }
  },
  {
    id: "openrouter",
    label: "OpenRouter",
    kind: "openai",
    keys: ["OPENROUTER_API_KEY"],
    baseUrl: "https://openrouter.ai/api/v1",
    model: "openai/gpt-4o-mini",
    modelEnv: "OPENROUTER_MODEL",
    jsonMode: true,
    signupUrl: "https://openrouter.ai/keys"
  },
  {
    id: "deepseek",
    label: "DeepSeek",
    kind: "openai",
    keys: ["DEEPSEEK_API_KEY"],
    baseUrl: "https://api.deepseek.com/v1",
    model: "deepseek-chat",
    modelEnv: "DEEPSEEK_MODEL",
    jsonMode: true,
    signupUrl: "https://platform.deepseek.com/api_keys"
  },
  {
    id: "mistral",
    label: "Mistral AI",
    kind: "openai",
    keys: ["MISTRAL_API_KEY"],
    baseUrl: "https://api.mistral.ai/v1",
    model: "mistral-small-latest",
    modelEnv: "MISTRAL_MODEL",
    jsonMode: true,
    signupUrl: "https://console.mistral.ai/api-keys"
  },
  {
    id: "xai",
    label: "xAI Grok",
    kind: "openai",
    keys: ["XAI_API_KEY", "GROK_API_KEY"],
    baseUrl: "https://api.x.ai/v1",
    model: "grok-2-latest",
    modelEnv: "XAI_MODEL",
    jsonMode: true,
    signupUrl: "https://console.x.ai"
  },
  {
    id: "together",
    label: "Together AI",
    kind: "openai",
    keys: ["TOGETHER_API_KEY"],
    baseUrl: "https://api.together.xyz/v1",
    model: "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    modelEnv: "TOGETHER_MODEL",
    jsonMode: true,
    signupUrl: "https://api.together.ai/settings/api-keys",
    speech: { stt: true }
  },
  {
    id: "fireworks",
    label: "Fireworks AI",
    kind: "openai",
    keys: ["FIREWORKS_API_KEY"],
    baseUrl: "https://api.fireworks.ai/inference/v1",
    model: "accounts/fireworks/models/llama-v3p3-70b-instruct",
    modelEnv: "FIREWORKS_MODEL",
    jsonMode: true,
    signupUrl: "https://fireworks.ai/account/api-keys"
  },
  {
    id: "perplexity",
    label: "Perplexity",
    kind: "openai",
    keys: ["PERPLEXITY_API_KEY"],
    baseUrl: "https://api.perplexity.ai",
    model: "sonar",
    modelEnv: "PERPLEXITY_MODEL",
    jsonMode: false,
    signupUrl: "https://www.perplexity.ai/settings/api"
  },
  {
    id: "cerebras",
    label: "Cerebras",
    kind: "openai",
    keys: ["CEREBRAS_API_KEY"],
    baseUrl: "https://api.cerebras.ai/v1",
    model: "llama-3.3-70b",
    modelEnv: "CEREBRAS_MODEL",
    jsonMode: true,
    signupUrl: "https://cloud.cerebras.ai"
  },
  {
    id: "deepinfra",
    label: "DeepInfra",
    kind: "openai",
    keys: ["DEEPINFRA_API_KEY"],
    baseUrl: "https://api.deepinfra.com/v1/openai",
    model: "meta-llama/Llama-3.3-70B-Instruct",
    modelEnv: "DEEPINFRA_MODEL",
    jsonMode: true,
    signupUrl: "https://deepinfra.com/dash/api_keys",
    speech: { stt: true }
  },
  {
    id: "nebius",
    label: "Nebius AI Studio",
    kind: "openai",
    keys: ["NEBIUS_API_KEY"],
    baseUrl: "https://api.studio.nebius.com/v1",
    model: "meta-llama/Llama-3.3-70B-Instruct",
    modelEnv: "NEBIUS_MODEL",
    jsonMode: true,
    signupUrl: "https://studio.nebius.ai"
  },
  {
    id: "azure",
    label: "Azure OpenAI",
    kind: "openai",
    keys: ["AZURE_OPENAI_API_KEY"],
    baseUrl: "",
    baseUrlEnv: "AZURE_OPENAI_ENDPOINT",
    model: "gpt-4o-mini",
    modelEnv: "AZURE_OPENAI_DEPLOYMENT",
    jsonMode: true,
    signupUrl: "https://portal.azure.com"
  },
  {
    id: "ollama",
    label: "Ollama (local)",
    kind: "openai",
    keys: [],
    baseUrl: "http://127.0.0.1:11434/v1",
    baseUrlEnv: "OLLAMA_BASE_URL",
    model: "llama3.2",
    modelEnv: "OLLAMA_MODEL",
    jsonMode: false,
    signupUrl: "https://ollama.com"
  },
  {
    id: "generic",
    label: "Custom OpenAI-compatible",
    kind: "openai",
    keys: ["AI_API_KEY"],
    baseUrl: "",
    baseUrlEnv: "AI_BASE_URL",
    model: "gpt-4o-mini",
    modelEnv: "AI_MODEL",
    jsonMode: true,
    signupUrl: ""
  }
];
var STT_SPECS = [
  {
    id: "openai",
    label: "OpenAI Whisper",
    kind: "openai",
    keys: ["OPENAI_API_KEY", "AI_API_KEY"],
    baseUrl: "https://api.openai.com/v1",
    model: "whisper-1",
    modelEnv: "OPENAI_STT_MODEL",
    signupUrl: "https://platform.openai.com/api-keys"
  },
  {
    id: "groq",
    label: "Groq Whisper",
    kind: "openai",
    keys: ["GROQ_API_KEY"],
    baseUrl: "https://api.groq.com/openai/v1",
    model: "whisper-large-v3-turbo",
    modelEnv: "GROQ_STT_MODEL",
    signupUrl: "https://console.groq.com/keys"
  },
  {
    id: "together",
    label: "Together Whisper",
    kind: "openai",
    keys: ["TOGETHER_API_KEY"],
    baseUrl: "https://api.together.xyz/v1",
    model: "openai/whisper-large-v3",
    modelEnv: "TOGETHER_STT_MODEL",
    signupUrl: "https://api.together.ai/settings/api-keys"
  },
  {
    id: "deepinfra",
    label: "DeepInfra Whisper",
    kind: "openai",
    keys: ["DEEPINFRA_API_KEY"],
    baseUrl: "https://api.deepinfra.com/v1/openai",
    model: "openai/whisper-large-v3",
    modelEnv: "DEEPINFRA_STT_MODEL",
    signupUrl: "https://deepinfra.com/dash/api_keys"
  },
  {
    id: "deepgram",
    label: "Deepgram",
    kind: "deepgram",
    keys: ["DEEPGRAM_API_KEY"],
    baseUrl: "https://api.deepgram.com/v1",
    model: "nova-3",
    modelEnv: "DEEPGRAM_STT_MODEL",
    signupUrl: "https://console.deepgram.com"
  },
  {
    id: "elevenlabs",
    label: "ElevenLabs Scribe",
    kind: "elevenlabs",
    keys: ["ELEVENLABS_API_KEY", "XI_API_KEY"],
    baseUrl: "https://api.elevenlabs.io/v1",
    model: "scribe_v1",
    modelEnv: "ELEVENLABS_STT_MODEL",
    signupUrl: "https://elevenlabs.io/app/settings/api-keys"
  }
];
var TTS_SPECS = [
  {
    id: "openai",
    label: "OpenAI TTS",
    kind: "openai",
    keys: ["OPENAI_API_KEY", "AI_API_KEY"],
    baseUrl: "https://api.openai.com/v1",
    model: "tts-1",
    modelEnv: "OPENAI_TTS_MODEL",
    voice: "alloy",
    voiceEnv: "OPENAI_TTS_VOICE",
    signupUrl: "https://platform.openai.com/api-keys"
  },
  {
    id: "elevenlabs",
    label: "ElevenLabs",
    kind: "elevenlabs",
    keys: ["ELEVENLABS_API_KEY", "XI_API_KEY"],
    baseUrl: "https://api.elevenlabs.io/v1",
    model: "eleven_multilingual_v2",
    modelEnv: "ELEVENLABS_TTS_MODEL",
    voice: "21m00Tcm4TlvDq8ikWAM",
    voiceEnv: "ELEVENLABS_VOICE_ID",
    signupUrl: "https://elevenlabs.io/app/settings/api-keys"
  },
  {
    id: "deepgram",
    label: "Deepgram Aura",
    kind: "deepgram",
    keys: ["DEEPGRAM_API_KEY"],
    baseUrl: "https://api.deepgram.com/v1",
    model: "aura-asteria-en",
    modelEnv: "DEEPGRAM_TTS_MODEL",
    signupUrl: "https://console.deepgram.com"
  }
];
function customBaseInfo() {
  const baseUrl = trimSlash(env("AI_BASE_URL"));
  const isOpenAI = !baseUrl || /(^|\/\/)api\.openai\.com(\/|$)/.test(baseUrl);
  return { baseUrl, isOpenAI };
}
function resolveChatProviders() {
  const { baseUrl: customBase, isOpenAI } = customBaseInfo();
  const resolved = [];
  for (const spec of CHAT_SPECS) {
    if (spec.id === "openai" && !isOpenAI) continue;
    if (spec.id === "generic" && isOpenAI) continue;
    const apiKey = spec.keys.length ? firstEnv(...spec.keys) : "";
    if (spec.keys.length && !apiKey) continue;
    let baseUrl = spec.baseUrlEnv ? trimSlash(env(spec.baseUrlEnv) || spec.baseUrl) : trimSlash(spec.baseUrl);
    if (spec.id === "openai" && customBase) baseUrl = customBase;
    if (spec.id === "generic" && !baseUrl) continue;
    if (spec.id === "azure" && !baseUrl) continue;
    if (spec.id === "ollama" && !env("OLLAMA_BASE_URL") && env("ENABLE_OLLAMA") !== "true") continue;
    const model = (spec.modelEnv ? env(spec.modelEnv) : "") || (spec.id === "openai" ? env("AI_MODEL") : "") || spec.model;
    resolved.push({ ...spec, apiKey, baseUrl, model });
  }
  return resolved;
}
function resolveSttProviders() {
  const { isOpenAI } = customBaseInfo();
  const resolved = [];
  for (const spec of STT_SPECS) {
    if (spec.id === "openai" && !isOpenAI) continue;
    const apiKey = firstEnv(...spec.keys);
    if (!apiKey) continue;
    resolved.push({
      ...spec,
      apiKey,
      baseUrl: trimSlash(spec.baseUrl),
      model: (spec.modelEnv ? env(spec.modelEnv) : "") || spec.model
    });
  }
  return resolved;
}
function resolveTtsProviders() {
  const { isOpenAI } = customBaseInfo();
  const resolved = [];
  for (const spec of TTS_SPECS) {
    if (spec.id === "openai" && !isOpenAI) continue;
    const apiKey = firstEnv(...spec.keys);
    if (!apiKey) continue;
    resolved.push({
      ...spec,
      apiKey,
      baseUrl: trimSlash(spec.baseUrl),
      model: (spec.modelEnv ? env(spec.modelEnv) : "") || spec.model,
      voice: (spec.voiceEnv ? env(spec.voiceEnv) : "") || spec.voice
    });
  }
  return resolved;
}
function providerCatalog() {
  const chat = resolveChatProviders();
  const stt = resolveSttProviders();
  const tts = resolveTtsProviders();
  const activeChat = chat[0]?.id ?? null;
  const chatInfos = CHAT_SPECS.map((spec) => {
    const live = chat.find((p) => p.id === spec.id);
    const capabilities = ["chat"];
    if (spec.speech?.stt) capabilities.push("speech-to-text");
    if (spec.speech?.tts) capabilities.push("text-to-speech");
    return {
      id: spec.id,
      label: spec.label,
      configured: Boolean(live),
      active: spec.id === activeChat,
      model: live?.model ?? null,
      environment: spec.keys.length ? spec.keys : [spec.baseUrlEnv ?? ""],
      capabilities,
      signupUrl: spec.signupUrl
    };
  });
  const speechInfos = [
    ...STT_SPECS.map((spec) => ({
      id: `${spec.id}-stt`,
      label: spec.label,
      configured: stt.some((p) => p.id === spec.id),
      active: stt[0]?.id === spec.id,
      model: stt.find((p) => p.id === spec.id)?.model ?? null,
      environment: spec.keys,
      capabilities: ["speech-to-text"],
      signupUrl: spec.signupUrl
    })),
    ...TTS_SPECS.map((spec) => ({
      id: `${spec.id}-tts`,
      label: spec.label,
      configured: tts.some((p) => p.id === spec.id),
      active: tts[0]?.id === spec.id,
      model: tts.find((p) => p.id === spec.id)?.model ?? null,
      environment: spec.keys,
      capabilities: ["text-to-speech"],
      signupUrl: spec.signupUrl
    }))
  ];
  return { chat: chatInfos, speech: speechInfos };
}
var QUICK_ENV_LIST = [
  "OPENAI_API_KEY",
  "GEMINI_API_KEY",
  "ANTHROPIC_API_KEY",
  "GROQ_API_KEY",
  "OPENROUTER_API_KEY",
  "AI_API_KEY + AI_BASE_URL"
];

// server/config.ts
var bool = (v) => (v ?? "").toLowerCase() === "true" || v === "1";
var config = {
  port: Number(process.env.PORT || 3e3),
  jwtSecret: process.env.AUTH_SECRET || process.env.JWT_SECRET || "nova-dev-secret-change-me",
  databaseUrl: process.env.DATABASE_URL || "",
  sqliteFile: process.env.SQLITE_FILE || "data/nova.sqlite",
  adminUsername: process.env.ADMIN_USERNAME || "manu",
  adminPassword: process.env.ADMIN_PASSWORD || "mokshitha@123",
  adminEmail: process.env.ADMIN_EMAIL || "admin@novaenglish.ai",
  ai: {
    apiKey: process.env.AI_API_KEY || process.env.OPENAI_API_KEY || "",
    baseUrl: (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/$/, ""),
    model: process.env.AI_MODEL || "gpt-4o-mini",
    speechModel: process.env.AI_SPEECH_MODEL || "whisper-1"
  },
  google: {
    clientId: process.env.GOOGLE_CLIENT_ID || "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET || ""
  },
  payments: {
    stripeKey: process.env.STRIPE_SECRET_KEY || "",
    stripePriceId: process.env.STRIPE_PRICE_ID || "",
    enabled: bool(process.env.PAYMENTS_ENABLED)
  },
  freeLimits: {
    aiMessagesPerDay: Number(process.env.FREE_AI_MESSAGES_PER_DAY || 25),
    speakingPerDay: Number(process.env.FREE_SPEAKING_PER_DAY || 6)
  }
};
var aiConfigured = () => resolveChatProviders().length > 0;
var googleConfigured = () => Boolean(config.google.clientId && config.google.clientSecret);

// server/db.ts
import fs from "node:fs";
import path from "node:path";

// server/schema.ts
var schema = [
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    username TEXT UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    name TEXT,
    provider TEXT NOT NULL DEFAULT 'password',
    created_at TEXT NOT NULL,
    deleted_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS profiles (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    name TEXT,
    native_language TEXT NOT NULL DEFAULT 'English',
    english_level TEXT NOT NULL DEFAULT 'Beginner',
    goal TEXT NOT NULL DEFAULT 'Speak fluently',
    daily_minutes INTEGER NOT NULL DEFAULT 10,
    prefs TEXT NOT NULL DEFAULT '{}',
    streak INTEGER NOT NULL DEFAULT 0,
    longest_streak INTEGER NOT NULL DEFAULT 0,
    xp INTEGER NOT NULL DEFAULT 0,
    last_active TEXT,
    onboarding_complete INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS learning_plans (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    level TEXT NOT NULL,
    goal TEXT NOT NULL,
    daily_minutes INTEGER NOT NULL,
    focus TEXT NOT NULL DEFAULT '[]',
    weeks TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS courses (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,
    level TEXT NOT NULL,
    title TEXT NOT NULL,
    subtitle TEXT,
    description TEXT,
    icon TEXT,
    order_index INTEGER NOT NULL DEFAULT 0,
    is_premium INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS lessons (
    id TEXT PRIMARY KEY,
    course_id TEXT REFERENCES courses(id) ON DELETE CASCADE,
    slug TEXT UNIQUE NOT NULL,
    title TEXT NOT NULL,
    summary TEXT,
    type TEXT NOT NULL DEFAULT 'lesson',
    level TEXT NOT NULL DEFAULT 'Beginner',
    order_index INTEGER NOT NULL DEFAULT 0,
    xp INTEGER NOT NULL DEFAULT 10,
    minutes INTEGER NOT NULL DEFAULT 5,
    is_premium INTEGER NOT NULL DEFAULT 0,
    content TEXT NOT NULL DEFAULT '{}'
  )`,
  `CREATE TABLE IF NOT EXISTS vocabulary (
    id TEXT PRIMARY KEY,
    word TEXT NOT NULL,
    meaning TEXT NOT NULL,
    translations TEXT NOT NULL DEFAULT '{}',
    pronunciation TEXT,
    part_of_speech TEXT,
    example TEXT,
    synonyms TEXT NOT NULL DEFAULT '[]',
    antonyms TEXT NOT NULL DEFAULT '[]',
    level TEXT NOT NULL DEFAULT 'Beginner',
    day_index INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE TABLE IF NOT EXISTS user_vocabulary (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    vocab_id TEXT NOT NULL REFERENCES vocabulary(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'saved',
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, vocab_id)
  )`,
  `CREATE TABLE IF NOT EXISTS quizzes (
    id TEXT PRIMARY KEY,
    lesson_id TEXT REFERENCES lessons(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    level TEXT NOT NULL DEFAULT 'Beginner',
    questions TEXT NOT NULL DEFAULT '[]'
  )`,
  `CREATE TABLE IF NOT EXISTS quiz_results (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    quiz_id TEXT NOT NULL,
    quiz_title TEXT,
    score INTEGER NOT NULL DEFAULT 0,
    total INTEGER NOT NULL DEFAULT 0,
    answers TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mode TEXT NOT NULL DEFAULT 'friendly_teacher',
    title TEXT NOT NULL DEFAULT 'New conversation',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role TEXT NOT NULL,
    content TEXT NOT NULL,
    meta TEXT NOT NULL DEFAULT '{}',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS speaking_sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scenario_id TEXT,
    scenario_title TEXT,
    prompt TEXT,
    transcript TEXT,
    feedback TEXT NOT NULL DEFAULT '{}',
    score INTEGER NOT NULL DEFAULT 0,
    duration_seconds INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS grammar_feedback (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    original TEXT NOT NULL,
    corrected TEXT,
    improved TEXT,
    explanation TEXT,
    issues TEXT NOT NULL DEFAULT '[]',
    examples TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS writing_submissions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    prompt TEXT NOT NULL,
    text TEXT NOT NULL,
    feedback TEXT NOT NULL DEFAULT '{}',
    score INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS learning_progress (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    minutes INTEGER NOT NULL DEFAULT 0,
    xp INTEGER NOT NULL DEFAULT 0,
    activities TEXT NOT NULL DEFAULT '[]',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS lesson_completions (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    lesson_id TEXT NOT NULL,
    score INTEGER NOT NULL DEFAULT 0,
    completed_at TEXT NOT NULL,
    PRIMARY KEY (user_id, lesson_id)
  )`,
  `CREATE TABLE IF NOT EXISTS achievements (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    unlocked_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS subscriptions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    plan TEXT NOT NULL DEFAULT 'free',
    status TEXT NOT NULL DEFAULT 'active',
    provider TEXT NOT NULL DEFAULT 'manual',
    started_at TEXT NOT NULL,
    expires_at TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS announcements (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    audience TEXT NOT NULL DEFAULT 'all',
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS app_settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL DEFAULT ''
  )`,
  `CREATE TABLE IF NOT EXISTS usage_events (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    detail TEXT,
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS translation_history (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    source_text TEXT NOT NULL,
    translated_text TEXT NOT NULL,
    source_language TEXT NOT NULL DEFAULT 'English',
    target_language TEXT NOT NULL DEFAULT 'Hindi',
    created_at TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS password_resets (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token TEXT UNIQUE NOT NULL,
    expires_at TEXT NOT NULL,
    used INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
  )`,
  // indexes
  `CREATE INDEX IF NOT EXISTS idx_profiles_level ON profiles(english_level)`,
  `CREATE INDEX IF NOT EXISTS idx_lessons_course ON lessons(course_id, order_index)`,
  `CREATE INDEX IF NOT EXISTS idx_vocab_level ON vocabulary(level, day_index)`,
  `CREATE INDEX IF NOT EXISTS idx_messages_conversation ON messages(conversation_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_conversations_user ON conversations(user_id, updated_at)`,
  `CREATE INDEX IF NOT EXISTS idx_speaking_user ON speaking_sessions(user_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_grammar_user ON grammar_feedback(user_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_progress_user ON learning_progress(user_id, date)`,
  `CREATE INDEX IF NOT EXISTS idx_quiz_results_user ON quiz_results(user_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_usage_user ON usage_events(user_id, kind, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_writing_user ON writing_submissions(user_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_translation_user ON translation_history(user_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_achievements_user ON achievements(user_id, code)`
];

// server/db.ts
var dialect = config.databaseUrl ? "postgres" : "sqlite";
var sqlDb = null;
var saveTimer = null;
var sqliteFile = config.sqliteFile;
async function initSqlite() {
  const initSqlJs = (await import("sql.js")).default;
  const here = path.dirname(new URL(import.meta.url).pathname);
  const candidates = [
    path.join(here, "sql-wasm.wasm"),
    path.join(process.cwd(), "dist/server/sql-wasm.wasm"),
    path.join(process.cwd(), "node_modules/sql.js/dist/sql-wasm.wasm")
  ];
  const wasm = candidates.find((p) => fs.existsSync(p));
  if (!wasm) throw new Error("sql-wasm.wasm not found for the local database");
  const SQL = await initSqlJs({ locateFile: () => wasm });
  const file = path.resolve(process.cwd(), sqliteFile);
  if (fs.existsSync(file)) {
    sqlDb = new SQL.Database(fs.readFileSync(file));
  } else {
    sqlDb = new SQL.Database();
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
}
function persist() {
  if (dialect !== "sqlite" || !sqlDb) return;
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      const file = path.resolve(process.cwd(), sqliteFile);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(sqlDb.export()));
    } catch (err) {
      console.error("[db] failed to persist local database", err.message);
    }
  }, 60);
}
function flushDatabase() {
  if (dialect === "sqlite" && sqlDb) {
    try {
      const file = path.resolve(process.cwd(), sqliteFile);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(sqlDb.export()));
    } catch (err) {
      console.error("[db] flush failed", err.message);
    }
  }
}
var pool = null;
async function initPostgres() {
  const pg = await import("pg");
  const Pool = pg.Pool ?? pg.default.Pool;
  pool = new Pool({
    connectionString: config.databaseUrl,
    ssl: /localhost|127\.0\.0\.1/.test(config.databaseUrl) ? false : { rejectUnauthorized: false },
    max: 5
  });
  await pool.query("SELECT 1");
}
function toPg(sql, params) {
  let i = 0;
  const text = sql.replace(/\?/g, () => `$${++i}`);
  return { text, values: params };
}
var db = {
  get dialect() {
    return dialect;
  },
  async all(sql, params = []) {
    if (dialect === "postgres") {
      const { text, values } = toPg(sql, params);
      const res = await pool.query(text, values);
      return res.rows;
    }
    const stmt = sqlDb.prepare(sql);
    try {
      stmt.bind(params);
      const out = [];
      while (stmt.step()) out.push(stmt.getAsObject());
      return out;
    } finally {
      stmt.free();
    }
  },
  async get(sql, params = []) {
    const rows = await this.all(sql, params);
    return rows[0];
  },
  async run(sql, params = []) {
    if (dialect === "postgres") {
      const { text, values } = toPg(sql, params);
      await pool.query(text, values);
      return;
    }
    sqlDb.run(sql, params);
    persist();
  },
  async exec(sql) {
    if (dialect === "postgres") {
      await pool.query(sql);
      return;
    }
    sqlDb.run(sql);
    persist();
  }
};
async function initDatabase() {
  if (dialect === "postgres") {
    await initPostgres();
  } else {
    await initSqlite();
  }
  for (const statement of schema) {
    await db.exec(statement);
  }
  console.log(`[db] ready (${dialect})`);
}
async function seedIfNeeded(seed2) {
  const row = await db.get("SELECT COUNT(*) AS c FROM courses");
  if (!row || Number(row.c) === 0) {
    await seed2();
    console.log("[db] seed content inserted");
  }
}
function uuid() {
  return crypto.randomUUID();
}
function now() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
function today() {
  return (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
}

// server/content.ts
var courses = [
  {
    slug: "beginner-foundations",
    level: "Beginner",
    title: "Beginner Foundations",
    subtitle: "Start speaking from day one",
    description: "Greetings, everyday words, simple sentences and your first self introduction.",
    icon: "\u{1F331}",
    order: 1,
    lessons: [
      {
        slug: "greetings-and-introductions",
        title: "Greetings & Introductions",
        summary: "Say hello, ask how someone is, and introduce yourself in three sentences.",
        type: "lesson",
        order: 1,
        xp: 10,
        minutes: 5,
        content: {
          objectives: ["Use 6 common greetings", 'Ask and answer "How are you?"', "Give a 3-sentence introduction"],
          sections: [
            {
              title: "Greetings for every time of day",
              body: "English greetings change with the time of day. Keep your voice friendly and add a smile \u2014 people hear confidence before they hear grammar.",
              examples: ["Good morning, sir.", "Good afternoon, madam.", "Good evening, everyone.", "Hi Rahul! How are you?"]
            },
            {
              title: 'Answering "How are you?"',
              body: 'A short answer plus a thank you sounds natural. Do not say only "fine" \u2014 add one detail.',
              examples: ["I am fine, thank you. And you?", "I am doing well, thanks. How about you?", "Not bad, thank you for asking."]
            },
            {
              title: "Your three-sentence introduction",
              body: "Pattern: name + place + work or study. This is the safest introduction for beginners.",
              examples: [
                "My name is Anjali. I am from Hyderabad. I am a college student.",
                "I am Kiran. I live in Bengaluru. I work in a small company."
              ]
            }
          ],
          keyPhrases: ["Nice to meet you.", "This is my friend Priya.", "Excuse me, may I ask your name?"],
          practice: [
            { prompt: "Introduce yourself in three sentences.", hint: "Name \u2192 place \u2192 work or study." },
            { prompt: "Greet your teacher in the morning and ask how she is.", hint: "Good morning + how are you." }
          ]
        }
      },
      {
        slug: "basic-vocabulary-people-places",
        title: "Basic Vocabulary: People & Places",
        summary: "The 40 words you will use every single day.",
        type: "lesson",
        order: 2,
        xp: 10,
        minutes: 6,
        content: {
          objectives: ["Name family members", "Talk about your home town", "Use this / that correctly"],
          sections: [
            {
              title: "Family words",
              body: "Learn words in pairs so you can speak about real people in your life.",
              examples: ["This is my mother. She is a teacher.", "My brother studies in college.", "We live with my grandparents."]
            },
            {
              title: "Places around you",
              body: 'Use "there is" for one thing and "there are" for many things.',
              examples: ["There is a market near my house.", "There are two schools in my village."]
            },
            {
              title: "This / That / These / Those",
              body: "This = near you. That = far from you. These and those are the plural forms.",
              examples: ["This is my bag.", "That is your seat.", "These are my books.", "Those are the buses."]
            }
          ],
          keyPhrases: ["near my house", "in my village", "my elder sister", "a small shop"],
          practice: [
            { prompt: "Describe three people in your family.", hint: "This is my \u2026 He/She is \u2026" },
            { prompt: 'Describe your street using "there is" and "there are".', hint: "There is a \u2026 There are two \u2026" }
          ]
        }
      },
      {
        slug: "simple-sentences",
        title: "Simple Sentences That Work",
        summary: "Subject + verb + object, and how to make it negative or a question.",
        type: "lesson",
        order: 3,
        xp: 10,
        minutes: 6,
        content: {
          objectives: ["Build correct simple sentences", "Use do / does", "Make negatives"],
          sections: [
            {
              title: "The English sentence order",
              body: "English needs the subject first. In Telugu, Hindi and Tamil the verb often comes last, so this is the biggest habit to change.",
              examples: ["I eat rice. (not: Rice I eat.)", "She reads a book.", "We go to college."]
            },
            {
              title: "Negatives with do not / does not",
              body: "Use do not (I, you, we, they) and does not (he, she, it). The main verb stays in base form.",
              examples: ["I do not drink coffee.", "He does not like tea.", "They do not work on Sunday."]
            },
            {
              title: "Questions with do / does",
              body: "Put Do or Does at the start, then the subject, then the base verb.",
              examples: ["Do you speak English?", "Does she live in Chennai?", "Do they need a taxi?"]
            }
          ],
          keyPhrases: ["I usually \u2026", "He never \u2026", "Do you \u2026?"],
          practice: [
            { prompt: "Write 3 sentences about your daily routine.", hint: "I wake up at \u2026 I eat \u2026 I go \u2026" },
            { prompt: 'Ask two questions using "Do you \u2026?"', hint: "Do you like \u2026? Do you work \u2026?" }
          ]
        }
      },
      {
        slug: "self-introduction-confident",
        title: "Self Introduction with Confidence",
        summary: "A 60-second introduction you can use in college, work and interviews.",
        type: "lesson",
        order: 4,
        xp: 15,
        minutes: 7,
        content: {
          objectives: ["Structure a 60-second introduction", "Speak about strengths", "Close politely"],
          sections: [
            {
              title: "The four-part structure",
              body: "Greeting \u2192 who you are \u2192 what you do \u2192 what you want. Four parts keep you calm.",
              examples: [
                "Good morning. I am Sai Kumar from Warangal. I am a final-year B.Com student. I want to improve my spoken English for interviews."
              ]
            },
            {
              title: "Talking about strengths",
              body: "Use one strength plus proof. Proof makes you sound honest.",
              examples: ["I am hard-working. I completed a six-month internship while studying.", "I am good at teamwork. I led a group project of five students."]
            },
            {
              title: "Closing the introduction",
              body: "End with a thank you and an open invitation for questions.",
              examples: ["Thank you for listening. I am happy to answer your questions.", "That is a little about me. Please ask if you want to know more."]
            }
          ],
          keyPhrases: ["I am currently \u2026", "My strength is \u2026", "Thank you for your time."],
          practice: [
            { prompt: "Give your 60-second introduction using the four parts.", hint: "Greeting, identity, work/study, goal." }
          ]
        }
      },
      {
        slug: "everyday-english",
        title: "Everyday English at Home & Shop",
        summary: "Asking for things, prices, directions and help politely.",
        type: "lesson",
        order: 5,
        xp: 10,
        minutes: 6,
        content: {
          objectives: ["Ask politely", "Understand prices", "Ask for directions"],
          sections: [
            {
              title: "Polite requests",
              body: "Start with Could I / Could you / May I. Add please at the end.",
              examples: ["Could I get one coffee, please?", "Could you help me with this bag?", "May I sit here?"]
            },
            {
              title: "Shopping language",
              body: "Learn how to ask price, size and availability.",
              examples: ["How much is this?", "Do you have a bigger size?", "That is too expensive. Can you reduce the price?"]
            },
            {
              title: "Directions",
              body: "Useful words: straight, left, right, opposite, near, behind.",
              examples: ["Go straight and turn left.", "It is opposite the bus stand.", "It is near the temple."]
            }
          ],
          keyPhrases: ["Could I \u2026 please?", "How much is it?", "Where is the nearest \u2026?"],
          practice: [
            { prompt: "Buy a shirt in a shop \u2014 ask price, size and discount.", hint: "Use could I / do you have / how much." },
            { prompt: "Ask a stranger for directions to the railway station.", hint: "Excuse me, where is \u2026?" }
          ]
        }
      }
    ]
  },
  {
    slug: "elementary-builder",
    level: "Elementary",
    title: "Elementary Builder",
    subtitle: "Tenses and real conversations",
    description: "Master the tenses you actually speak with, and hold a five-minute conversation.",
    icon: "\u{1F4D7}",
    order: 2,
    lessons: [
      {
        slug: "present-simple-vs-continuous",
        title: "Present Simple vs Present Continuous",
        summary: "Habits vs happening now \u2014 the mistake almost every learner makes.",
        type: "lesson",
        order: 1,
        xp: 15,
        minutes: 7,
        content: {
          objectives: ["Separate habits from actions now", "Add -s for he/she/it", "Use time words correctly"],
          sections: [
            {
              title: "Habits use present simple",
              body: "Time words: always, usually, often, every day, never.",
              examples: ["I usually take the bus to college.", "She works in a bank.", "We never eat outside on Mondays."]
            },
            {
              title: "Actions now use present continuous",
              body: "Form: am/is/are + verb-ing. Time words: now, right now, at the moment, today.",
              examples: ["I am studying for my exam right now.", "He is talking to the manager.", "They are waiting outside."]
            },
            {
              title: "The -s rule",
              body: "With he, she, it add -s or -es to the verb. Do not add -s with I, you, we, they.",
              examples: ["She speaks English well. (not: She speak)", "He goes to work by train.", "I speak English at home."]
            }
          ],
          keyPhrases: ["usually", "at the moment", "every day", "right now"],
          practice: [
            { prompt: "Describe what you usually do and what you are doing today.", hint: "One sentence in each tense." }
          ]
        }
      },
      {
        slug: "past-simple-story",
        title: "Past Simple: Telling What Happened",
        summary: "Regular and irregular verbs, plus the did questions you need.",
        type: "lesson",
        order: 2,
        xp: 15,
        minutes: 7,
        content: {
          objectives: ["Use regular past verbs", "Use 10 common irregular verbs", "Ask past questions with did"],
          sections: [
            {
              title: "Regular verbs",
              body: "Add -ed. Watch spelling: stop \u2192 stopped, study \u2192 studied, live \u2192 lived.",
              examples: ["I visited my grandparents last week.", "She studied for four hours.", "We stopped at a small hotel."]
            },
            {
              title: "Irregular verbs you must know",
              body: "go \u2192 went, eat \u2192 ate, see \u2192 saw, take \u2192 took, buy \u2192 bought, come \u2192 came, get \u2192 got, say \u2192 said, do \u2192 did, make \u2192 made.",
              examples: ["I went to Chennai last month.", "She bought a new phone.", "They came late."]
            },
            {
              title: "Past questions with did",
              body: "After did the verb returns to base form: Did you go? (not: Did you went?)",
              examples: ["Did you eat breakfast?", "Where did you go yesterday?", "Did she call you?"]
            }
          ],
          keyPhrases: ["last week", "two days ago", "when I was young", "Did you \u2026?"],
          practice: [
            { prompt: "Tell me what you did last weekend in 4 sentences.", hint: "Use past simple verbs." }
          ]
        }
      },
      {
        slug: "questions-and-answers",
        title: "Questions & Follow-up Answers",
        summary: "WH questions and how to answer with detail instead of one word.",
        type: "lesson",
        order: 3,
        xp: 15,
        minutes: 6,
        content: {
          objectives: ["Form WH questions", "Answer with detail", "Keep a conversation alive"],
          sections: [
            {
              title: "WH question order",
              body: "WH word + do/does/did/is/are + subject + verb.",
              examples: ["Where do you work?", "What did you study?", "Why are you learning English?"]
            },
            {
              title: "Answers need two parts",
              body: "Part one answers the question. Part two adds information. Two parts = fluent.",
              examples: ["I work in a bank. I handle customer accounts.", "I studied commerce. I finished last year."]
            },
            {
              title: "Follow-up questions",
              body: "Return the question to keep the conversation going.",
              examples: ["What about you?", "How long have you been doing that?", "Do you enjoy it?"]
            }
          ],
          keyPhrases: ["What about you?", "Could you tell me more?", "How long have you \u2026?"],
          practice: [
            { prompt: "Ask me 3 questions about my work and answer one of them yourself.", hint: "Use what, where, why." }
          ]
        }
      },
      {
        slug: "daily-conversations",
        title: "Daily Conversations that Flow",
        summary: "Small talk at college, at work and with neighbours.",
        type: "lesson",
        order: 4,
        xp: 15,
        minutes: 7,
        content: {
          objectives: ["Start small talk", "React naturally", "End a conversation politely"],
          sections: [
            {
              title: "Starting small talk",
              body: "Use safe topics: weather, food, travel, work, studies.",
              examples: ["It is very hot today, isn\u2019t it?", "How was your weekend?", "Did you watch the match yesterday?"]
            },
            {
              title: "Natural reactions",
              body: "Short reactions show you are listening: Really? That sounds great. Oh no! Same here.",
              examples: ["Really? That is interesting.", "Same here, I love that place.", "Oh no, that sounds difficult."]
            },
            {
              title: "Ending politely",
              body: "Give a reason plus a wish. Never just walk away.",
              examples: ["I have to go to class now. It was nice talking to you.", "I should get back to work. See you tomorrow!"]
            }
          ],
          keyPhrases: ["How was your day?", "That sounds great.", "It was nice talking to you."],
          practice: [
            { prompt: "Start and end a 2-minute small talk conversation with a classmate.", hint: "Use one safe topic and one reaction." }
          ]
        }
      }
    ]
  },
  {
    slug: "intermediate-fluency",
    level: "Intermediate",
    title: "Intermediate Fluency",
    subtitle: "Speak longer, listen better",
    description: "Fluent conversation, storytelling, listening strategy and richer vocabulary.",
    icon: "\u{1F4D8}",
    order: 3,
    lessons: [
      {
        slug: "fluent-conversation-strategies",
        title: "Fluent Conversation Strategies",
        summary: "Fillers, linking words and buying time like a native speaker.",
        type: "lesson",
        order: 1,
        xp: 20,
        minutes: 8,
        content: {
          objectives: ["Use natural fillers", "Link ideas with connectors", "Recover when you get stuck"],
          sections: [
            {
              title: "Natural fillers",
              body: "Fillers are not mistakes \u2014 they are fluency tools. Use them instead of silence.",
              examples: ["Well, let me think.", "Actually, it depends.", "You know what, I never thought about that."]
            },
            {
              title: "Connectors",
              body: "Because, so, although, however, on the other hand, that is why.",
              examples: ["I wanted the job, however the salary was low.", "Although it was raining, we went out.", "That is why I changed my plan."]
            },
            {
              title: "When you get stuck",
              body: "Describe the word you forgot instead of stopping.",
              examples: ["It is a machine that washes clothes.", "I do not remember the exact word, but it means \u2026"]
            }
          ],
          keyPhrases: ["To be honest \u2026", "The thing is \u2026", "What I mean is \u2026"],
          practice: [
            { prompt: "Talk for 60 seconds about a problem you solved. Use two connectors.", hint: "because / however / that is why." }
          ]
        }
      },
      {
        slug: "storytelling",
        title: "Storytelling in English",
        summary: "Past tenses, sequence words and a strong ending.",
        type: "lesson",
        order: 2,
        xp: 20,
        minutes: 8,
        content: {
          objectives: ["Use past continuous with past simple", "Sequence a story", "Add feelings"],
          sections: [
            {
              title: "Setting the scene",
              body: "Past continuous sets the background, past simple moves the action.",
              examples: ["I was walking home when I saw an accident.", "We were having dinner when the power went off."]
            },
            {
              title: "Sequence words",
              body: "First, then, after that, suddenly, in the end.",
              examples: ["First we waited outside. Then the manager called us. In the end we got the contract."]
            },
            {
              title: "Add feelings",
              body: "Feelings make a story memorable: nervous, excited, embarrassed, relieved.",
              examples: ["I was really nervous before the interview.", "I felt relieved when I saw the result."]
            }
          ],
          keyPhrases: ["Once when I was \u2026", "Suddenly \u2026", "In the end \u2026"],
          practice: [
            { prompt: "Tell a 90-second story about a day you will never forget.", hint: "Background, action, feeling, ending." }
          ]
        }
      },
      {
        slug: "listening-strategy",
        title: "Listening Strategy",
        summary: "Catch key words instead of every word.",
        type: "lesson",
        order: 3,
        xp: 20,
        minutes: 7,
        content: {
          objectives: ["Listen for gist", "Spot key words", "Use context to guess meaning"],
          sections: [
            {
              title: "Listen for gist first",
              body: "Ask: who is speaking, where, and what do they want? You do not need every word.",
              examples: ["Two colleagues discussing a deadline.", "A customer asking about a refund."]
            },
            {
              title: "Key words carry meaning",
              body: "Nouns, verbs and numbers carry meaning. Articles and prepositions rarely do.",
              examples: ['"The meeting is moved to Friday at 4" \u2192 meeting, Friday, 4.']
            },
            {
              title: "Guess from context",
              body: "If you miss a word, keep listening. The next sentence usually explains it.",
              examples: ['"It was postponed, so we meet next week." \u2192 postponed = moved later.']
            }
          ],
          keyPhrases: ["in other words", "what that means is", "to sum up"],
          practice: [
            { prompt: "Play a listening clip and summarise it in two sentences.", hint: "Who + what + when." }
          ]
        }
      },
      {
        slug: "vocabulary-upgrade",
        title: "Vocabulary Upgrade",
        summary: "Replace weak words with strong ones and use collocations.",
        type: "lesson",
        order: 4,
        xp: 20,
        minutes: 7,
        content: {
          objectives: ["Upgrade basic adjectives", "Use collocations", "Avoid translation habits"],
          sections: [
            {
              title: "Upgrade adjectives",
              body: "good \u2192 excellent, effective, reliable. bad \u2192 poor, weak, disappointing. big \u2192 huge, significant.",
              examples: ["The service was excellent.", "That was a significant improvement."]
            },
            {
              title: "Collocations",
              body: "Some words travel together: make a decision, take a break, heavy rain, strong coffee.",
              examples: ["I need to make a decision today.", "We took a short break."]
            },
            {
              title: "Think in phrases",
              body: 'Learn "I would like to" as one block instead of translating word by word.',
              examples: ["I would like to apply for this role.", "I am looking forward to meeting you."]
            }
          ],
          keyPhrases: ["make a decision", "take a break", "look forward to"],
          practice: [
            { prompt: "Rewrite 3 basic sentences with stronger vocabulary.", hint: "good / bad / big \u2192 stronger words." }
          ]
        }
      }
    ]
  },
  {
    slug: "advanced-professional",
    level: "Advanced",
    title: "Advanced Professional",
    subtitle: "Work, interviews and stage",
    description: "Professional communication, interview mastery, presentations and public speaking.",
    icon: "\u{1F3AF}",
    order: 4,
    lessons: [
      {
        slug: "professional-communication",
        title: "Professional Communication",
        summary: "Emails, meetings and polite disagreement.",
        type: "lesson",
        order: 1,
        xp: 25,
        minutes: 9,
        premium: true,
        content: {
          objectives: ["Write a short professional email", "Speak in meetings", "Disagree politely"],
          sections: [
            {
              title: "Email structure",
              body: "Subject \u2192 greeting \u2192 one-line purpose \u2192 details \u2192 clear action \u2192 closing.",
              examples: ["Subject: Update on the client report", "Dear Ms Rao, I am writing to share the updated report. Please review by Friday."]
            },
            {
              title: "Speaking in meetings",
              body: "Use signposts so people can follow you: first, secondly, to summarise.",
              examples: ["I would like to add one point.", "To summarise, we need two more days."]
            },
            {
              title: "Polite disagreement",
              body: "Soften with I see your point, however \u2026 / That is a fair point, but \u2026",
              examples: ["I see your point, however the timeline is tight.", "That is a fair point, but we need data first."]
            }
          ],
          keyPhrases: ["I am writing to \u2026", "I would like to add \u2026", "Please let me know."],
          practice: [
            { prompt: "Write a 4-line email asking your manager for two extra days.", hint: "Purpose, reason, new date, thank you." }
          ]
        }
      },
      {
        slug: "interview-mastery",
        title: "Interview Mastery",
        summary: "STAR answers and the questions Indian candidates face most.",
        type: "lesson",
        order: 2,
        xp: 25,
        minutes: 10,
        premium: true,
        content: {
          objectives: ['Answer "Tell me about yourself"', "Use the STAR method", "Ask strong questions"],
          sections: [
            {
              title: "STAR method",
              body: "Situation, Task, Action, Result. Keep each part to one or two sentences.",
              examples: [
                "Situation: Our college fest lost a sponsor. Task: I had to find a replacement in one week. Action: I contacted 20 local businesses. Result: We signed two sponsors."
              ]
            },
            {
              title: "Weakness questions",
              body: "Choose a real, fixable weakness and show the action you took.",
              examples: ["I used to speak too fast in meetings. I now pause and ask for questions."]
            },
            {
              title: "Questions you ask",
              body: "Ask about the team, success measures or growth \u2014 never only salary.",
              examples: ["What does success look like in the first three months?", "How is the team structured?"]
            }
          ],
          keyPhrases: ["In my previous role \u2026", "The result was \u2026", "I would bring \u2026"],
          practice: [
            { prompt: 'Answer "Tell me about yourself" for a job you want.', hint: "Present, past, future." },
            { prompt: "Give one STAR answer about teamwork.", hint: "Situation, Task, Action, Result." }
          ]
        }
      },
      {
        slug: "presentations",
        title: "Presentations that Land",
        summary: "Open strong, stay structured, close with a call to action.",
        type: "lesson",
        order: 3,
        xp: 25,
        minutes: 9,
        premium: true,
        content: {
          objectives: ["Open with a hook", "Use a 3-part structure", "Handle questions"],
          sections: [
            {
              title: "Open with a hook",
              body: 'A number, a question or a short story beats "Today I will talk about".',
              examples: ["What if every student could afford coaching?", "Last year we lost 30% of customers."]
            },
            {
              title: "Three-part structure",
              body: "Tell them what you will say, say it, then say what you said.",
              examples: ["I will cover three things: the problem, our plan, and the results."]
            },
            {
              title: "Handling questions",
              body: "Repeat the question, answer briefly, check if it helped.",
              examples: ["So you are asking about cost. The answer is \u2026 Does that answer your question?"]
            }
          ],
          keyPhrases: ["Let me start with \u2026", "Moving on to \u2026", "To conclude \u2026"],
          practice: [
            { prompt: "Give a 2-minute presentation on a topic you know well.", hint: "Hook, three points, conclusion." }
          ]
        }
      },
      {
        slug: "public-speaking",
        title: "Public Speaking & Stage Confidence",
        summary: "Voice, pace, pauses and managing nervousness.",
        type: "lesson",
        order: 4,
        xp: 25,
        minutes: 9,
        premium: true,
        content: {
          objectives: ["Control pace and pauses", "Project your voice", "Handle nervousness"],
          sections: [
            {
              title: "Pace and pauses",
              body: "Slow down 20% and pause after important points. Pauses sound confident.",
              examples: ["Our results doubled. (pause) And here is how."]
            },
            {
              title: "Voice projection",
              body: "Speak from the chest, not the throat. End sentences down, not up.",
              examples: ['Practice: "We are ready." \u2014 end with a falling tone.']
            },
            {
              title: "Nervousness routine",
              body: "Breathe 4-4-4, name your first sentence, then look at one friendly face.",
              examples: ["Inhale 4, hold 4, exhale 4 \u2014 three times before you speak."]
            }
          ],
          keyPhrases: ["Take your time.", "Here is the key point.", "Thank you for your attention."],
          practice: [
            { prompt: "Speak for 60 seconds with a clear pause after each key point.", hint: "Pause, breathe, continue." }
          ]
        }
      }
    ]
  }
];
var V = (word, meaning, pronunciation, pos, example, synonyms, antonyms, level, t) => ({ word, meaning, pronunciation, pos, example, synonyms, antonyms, level, t });
var vocabulary = [
  V("hello", "A word you say when you meet someone", "huh-LOH", "interjection", "Hello! How are you today?", ["hi", "greetings"], ["goodbye"], "Beginner", { hi: "\u0928\u092E\u0938\u094D\u0924\u0947", te: "\u0C28\u0C2E\u0C38\u0C4D\u0C15\u0C3E\u0C30\u0C02", ta: "\u0BB5\u0BA3\u0B95\u0BCD\u0B95\u0BAE\u0BCD", kn: "\u0CA8\u0CAE\u0CB8\u0CCD\u0C95\u0CBE\u0CB0", ml: "\u0D39\u0D32\u0D4B" }),
  V("thank you", "Words you use to show gratitude", "THANK yoo", "phrase", "Thank you for your help.", ["thanks", "grateful"], [], "Beginner", { hi: "\u0927\u0928\u094D\u092F\u0935\u093E\u0926", te: "\u0C27\u0C28\u0C4D\u0C2F\u0C35\u0C3E\u0C26\u0C3E\u0C32\u0C41", ta: "\u0BA8\u0BA9\u0BCD\u0BB1\u0BBF", kn: "\u0CA7\u0CA8\u0CCD\u0CAF\u0CB5\u0CBE\u0CA6", ml: "\u0D28\u0D28\u0D4D\u0D26\u0D3F" }),
  V("please", "A polite word used when asking", "pleez", "adverb", "Could you help me, please?", ["kindly"], [], "Beginner", { hi: "\u0915\u0943\u092A\u092F\u093E", te: "\u0C26\u0C2F\u0C1A\u0C47\u0C38\u0C3F", ta: "\u0BA4\u0BAF\u0BB5\u0BC1\u0B9A\u0BC6\u0BAF\u0BCD\u0BA4\u0BC1", kn: "\u0CA6\u0CAF\u0CB5\u0CBF\u0C9F\u0CCD\u0C9F\u0CC1", ml: "\u0D26\u0D2F\u0D35\u0D3E\u0D2F\u0D3F" }),
  V("water", "The clear liquid we drink", "WAW-ter", "noun", "I drink two litres of water every day.", ["liquid"], [], "Beginner", { hi: "\u092A\u093E\u0928\u0940", te: "\u0C28\u0C40\u0C30\u0C41", ta: "\u0BA4\u0BA3\u0BCD\u0BA3\u0BC0\u0BB0\u0BCD", kn: "\u0CA8\u0CC0\u0CB0\u0CC1", ml: "\u0D35\u0D46\u0D33\u0D4D\u0D33\u0D02" }),
  V("food", "What people eat", "food", "noun", "South Indian food is delicious.", ["meal", "cuisine"], [], "Beginner", { hi: "\u0916\u093E\u0928\u093E", te: "\u0C06\u0C39\u0C3E\u0C30\u0C02", ta: "\u0B89\u0BA3\u0BB5\u0BC1", kn: "\u0C86\u0CB9\u0CBE\u0CB0", ml: "\u0D2D\u0D15\u0D4D\u0D37\u0D23\u0D02" }),
  V("friend", "A person you like and trust", "frend", "noun", "My friend helped me practise English.", ["companion", "buddy"], ["enemy"], "Beginner", { hi: "\u0926\u094B\u0938\u094D\u0924", te: "\u0C38\u0C4D\u0C28\u0C47\u0C39\u0C3F\u0C24\u0C41\u0C21\u0C41", ta: "\u0BA8\u0BA3\u0BCD\u0BAA\u0BA9\u0BCD", kn: "\u0CB8\u0CCD\u0CA8\u0CC7\u0CB9\u0CBF\u0CA4", ml: "\u0D38\u0D41\u0D39\u0D43\u0D24\u0D4D\u0D24\u0D4D" }),
  V("family", "Parents, children and relatives", "FAM-uh-lee", "noun", "I live with my family in Pune.", ["relatives", "household"], [], "Beginner", { hi: "\u092A\u0930\u093F\u0935\u093E\u0930", te: "\u0C15\u0C41\u0C1F\u0C41\u0C02\u0C2C\u0C02", ta: "\u0B95\u0BC1\u0B9F\u0BC1\u0BAE\u0BCD\u0BAA\u0BAE\u0BCD", kn: "\u0C95\u0CC1\u0C9F\u0CC1\u0C82\u0CAC", ml: "\u0D15\u0D41\u0D1F\u0D41\u0D02\u0D2C\u0D02" }),
  V("school", "A place where children learn", "skool", "noun", "My school is near the bus stand.", ["academy"], [], "Beginner", { hi: "\u0938\u094D\u0915\u0942\u0932", te: "\u0C2A\u0C3E\u0C20\u0C36\u0C3E\u0C32", ta: "\u0BAA\u0BB3\u0BCD\u0BB3\u0BBF", kn: "\u0CB6\u0CBE\u0CB2\u0CC6", ml: "\u0D38\u0D4D\u0D15\u0D42\u0D7E" }),
  V("teacher", "A person who teaches", "TEE-cher", "noun", "My English teacher is very patient.", ["instructor", "tutor"], ["student"], "Beginner", { hi: "\u0936\u093F\u0915\u094D\u0937\u0915", te: "\u0C09\u0C2A\u0C3E\u0C27\u0C4D\u0C2F\u0C3E\u0C2F\u0C41\u0C21\u0C41", ta: "\u0B86\u0B9A\u0BBF\u0BB0\u0BBF\u0BAF\u0BB0\u0BCD", kn: "\u0CB6\u0CBF\u0C95\u0CCD\u0CB7\u0C95", ml: "\u0D05\u0D27\u0D4D\u0D2F\u0D3E\u0D2A\u0D15\u0D7B" }),
  V("book", "Pages with words you read", "buk", "noun", "I read a book before sleeping.", ["novel", "text"], [], "Beginner", { hi: "\u0915\u093F\u0924\u093E\u092C", te: "\u0C2A\u0C41\u0C38\u0C4D\u0C24\u0C15\u0C02", ta: "\u0BAA\u0BC1\u0BA4\u0BCD\u0BA4\u0B95\u0BAE\u0BCD", kn: "\u0CAA\u0CC1\u0CB8\u0CCD\u0CA4\u0C95", ml: "\u0D2A\u0D41\u0D38\u0D4D\u0D24\u0D15\u0D02" }),
  V("morning", "The early part of the day", "MOR-ning", "noun", "I study English every morning.", ["dawn"], ["evening"], "Beginner", { hi: "\u0938\u0941\u092C\u0939", te: "\u0C09\u0C26\u0C2F\u0C02", ta: "\u0B95\u0BBE\u0BB2\u0BC8", kn: "\u0CAC\u0CC6\u0CB3\u0CBF\u0C97\u0CCD\u0C97\u0CC6", ml: "\u0D30\u0D3E\u0D35\u0D3F\u0D32\u0D46" }),
  V("market", "A place where things are sold", "MAR-kit", "noun", "We buy vegetables at the market.", ["bazaar", "store"], [], "Beginner", { hi: "\u092C\u093E\u091C\u093C\u093E\u0930", te: "\u0C2E\u0C3E\u0C30\u0C4D\u0C15\u0C46\u0C1F\u0C4D", ta: "\u0B9A\u0BA8\u0BCD\u0BA4\u0BC8", kn: "\u0CAE\u0CBE\u0CB0\u0CC1\u0C95\u0C9F\u0CCD\u0C9F\u0CC6", ml: "\u0D2E\u0D3E\u0D7C\u0D15\u0D4D\u0D15\u0D31\u0D4D\u0D31\u0D4D" }),
  V("money", "Coins and notes used to buy things", "MUN-ee", "noun", "I saved money for a new laptop.", ["cash", "funds"], [], "Beginner", { hi: "\u092A\u0948\u0938\u093E", te: "\u0C21\u0C2C\u0C4D\u0C2C\u0C41", ta: "\u0BAA\u0BA3\u0BAE\u0BCD", kn: "\u0CB9\u0CA3", ml: "\u0D2A\u0D23\u0D02" }),
  V("happy", "Feeling good and pleased", "HAP-ee", "adjective", "I am happy with my progress.", ["glad", "cheerful"], ["sad", "unhappy"], "Beginner", { hi: "\u0916\u0941\u0936", te: "\u0C38\u0C02\u0C24\u0C4B\u0C37\u0C02", ta: "\u0BAE\u0B95\u0BBF\u0BB4\u0BCD\u0B9A\u0BCD\u0B9A\u0BBF", kn: "\u0CB8\u0C82\u0CA4\u0CCB\u0CB7", ml: "\u0D38\u0D28\u0D4D\u0D24\u0D4B\u0D37\u0D02" }),
  V("question", "Something you ask", "KWES-chun", "noun", "May I ask a question?", ["query", "doubt"], ["answer"], "Beginner", { hi: "\u0938\u0935\u093E\u0932", te: "\u0C2A\u0C4D\u0C30\u0C36\u0C4D\u0C28", ta: "\u0B95\u0BC7\u0BB3\u0BCD\u0BB5\u0BBF", kn: "\u0CAA\u0CCD\u0CB0\u0CB6\u0CCD\u0CA8\u0CC6", ml: "\u0D1A\u0D4B\u0D26\u0D4D\u0D2F\u0D02" }),
  V("answer", "A reply to a question", "AN-ser", "noun", "Your answer was correct.", ["reply", "response"], ["question"], "Beginner", { hi: "\u091C\u0935\u093E\u092C", te: "\u0C38\u0C2E\u0C3E\u0C27\u0C3E\u0C28\u0C02", ta: "\u0BAA\u0BA4\u0BBF\u0BB2\u0BCD", kn: "\u0C89\u0CA4\u0CCD\u0CA4\u0CB0", ml: "\u0D09\u0D24\u0D4D\u0D24\u0D30\u0D02" }),
  V("practice", "Doing something again to improve", "PRAK-tis", "noun", "Daily practice builds fluency.", ["training", "rehearsal"], ["neglect"], "Beginner", { hi: "\u0905\u092D\u094D\u092F\u093E\u0938", te: "\u0C38\u0C3E\u0C27\u0C28", ta: "\u0BAA\u0BAF\u0BBF\u0BB1\u0BCD\u0B9A\u0BBF", kn: "\u0C85\u0CAD\u0CCD\u0CAF\u0CBE\u0CB8", ml: "\u0D2A\u0D30\u0D3F\u0D36\u0D40\u0D32\u0D28\u0D02" }),
  V("important", "Something that matters a lot", "im-POR-tunt", "adjective", "It is important to speak every day.", ["significant", "vital"], ["minor", "trivial"], "Elementary", { hi: "\u092E\u0939\u0924\u094D\u0935\u092A\u0942\u0930\u094D\u0923", te: "\u0C2E\u0C41\u0C16\u0C4D\u0C2F\u0C2E\u0C48\u0C28", ta: "\u0BAE\u0BC1\u0B95\u0BCD\u0B95\u0BBF\u0BAF\u0BAE\u0BBE\u0BA9", kn: "\u0CAE\u0CC1\u0C96\u0CCD\u0CAF", ml: "\u0D2A\u0D4D\u0D30\u0D27\u0D3E\u0D28\u0D02" }),
  V("improve", "To become better", "im-PROOV", "verb", "I want to improve my pronunciation.", ["enhance", "develop"], ["worsen"], "Elementary", { hi: "\u0938\u0941\u0927\u093E\u0930\u0928\u093E", te: "\u0C2E\u0C46\u0C30\u0C41\u0C17\u0C41\u0C2A\u0C30\u0C1A\u0C41", ta: "\u0BAE\u0BC7\u0BAE\u0BCD\u0BAA\u0B9F\u0BC1\u0BA4\u0BCD\u0BA4\u0BC1", kn: "\u0CB8\u0CC1\u0CA7\u0CBE\u0CB0\u0CBF\u0CB8\u0CC1", ml: "\u0D2E\u0D46\u0D1A\u0D4D\u0D1A\u0D2A\u0D4D\u0D2A\u0D46\u0D1F\u0D41\u0D24\u0D4D\u0D24\u0D41\u0D15" }),
  V("confident", "Sure about your ability", "KON-fi-dent", "adjective", "She is confident when she speaks.", ["assured", "self-reliant"], ["shy", "doubtful"], "Intermediate", { hi: "\u0906\u0924\u094D\u092E\u0935\u093F\u0936\u094D\u0935\u093E\u0938\u0940", te: "\u0C06\u0C24\u0C4D\u0C2E\u0C35\u0C3F\u0C36\u0C4D\u0C35\u0C3E\u0C38\u0C02", ta: "\u0BA8\u0BAE\u0BCD\u0BAA\u0BBF\u0B95\u0BCD\u0B95\u0BC8\u0BAF\u0BBE\u0BA9", kn: "\u0C86\u0CA4\u0CCD\u0CAE\u0CB5\u0CBF\u0CB6\u0CCD\u0CB5\u0CBE\u0CB8", ml: "\u0D06\u0D24\u0D4D\u0D2E\u0D35\u0D3F\u0D36\u0D4D\u0D35\u0D3E\u0D38\u0D02" }),
  V("opportunity", "A good chance to do something", "op-er-TYOO-ni-tee", "noun", "This job is a great opportunity.", ["chance", "opening"], [], "Intermediate", { hi: "\u0905\u0935\u0938\u0930", te: "\u0C05\u0C35\u0C15\u0C3E\u0C36\u0C02", ta: "\u0BB5\u0BBE\u0BAF\u0BCD\u0BAA\u0BCD\u0BAA\u0BC1", kn: "\u0C85\u0CB5\u0C95\u0CBE\u0CB6", ml: "\u0D05\u0D35\u0D38\u0D30\u0D02" }),
  V("experience", "Knowledge from doing something", "ik-SPEER-ee-uns", "noun", "I have two years of teaching experience.", ["practice", "exposure"], ["inexperience"], "Intermediate", { hi: "\u0905\u0928\u0941\u092D\u0935", te: "\u0C05\u0C28\u0C41\u0C2D\u0C35\u0C02", ta: "\u0B85\u0BA9\u0BC1\u0BAA\u0BB5\u0BAE\u0BCD", kn: "\u0C85\u0CA8\u0CC1\u0CAD\u0CB5", ml: "\u0D05\u0D28\u0D41\u0D2D\u0D35\u0D02" }),
  V("conversation", "A talk between people", "kon-ver-SAY-shun", "noun", "We had a long conversation in English.", ["discussion", "dialogue"], ["silence"], "Intermediate", { hi: "\u092C\u093E\u0924\u091A\u0940\u0924", te: "\u0C38\u0C02\u0C2D\u0C3E\u0C37\u0C23", ta: "\u0B89\u0BB0\u0BC8\u0BAF\u0BBE\u0B9F\u0BB2\u0BCD", kn: "\u0CB8\u0C82\u0CAD\u0CBE\u0CB7\u0CA3\u0CC6", ml: "\u0D38\u0D02\u0D2D\u0D3E\u0D37\u0D23\u0D02" }),
  V("vocabulary", "The words you know", "voh-KAB-yuh-lair-ee", "noun", "Reading builds your vocabulary.", ["wordlist", "lexicon"], [], "Intermediate", { hi: "\u0936\u092C\u094D\u0926\u093E\u0935\u0932\u0940", te: "\u0C2A\u0C26\u0C1C\u0C3E\u0C32\u0C02", ta: "\u0B9A\u0BCA\u0BB2\u0BCD\u0BB2\u0B95\u0BB0\u0BBE\u0BA4\u0BBF", kn: "\u0CAA\u0CA6\u0CB8\u0C82\u0CAA\u0CA4\u0CCD\u0CA4\u0CC1", ml: "\u0D2A\u0D26\u0D38\u0D2E\u0D4D\u0D2A\u0D24\u0D4D\u0D24\u0D4D" }),
  V("journey", "Travel from one place to another", "JUR-nee", "noun", "My English journey started in school.", ["trip", "voyage"], [], "Intermediate", { hi: "\u0938\u092B\u0930", te: "\u0C2A\u0C4D\u0C30\u0C2F\u0C3E\u0C23\u0C02", ta: "\u0BAA\u0BAF\u0BA3\u0BAE\u0BCD", kn: "\u0CAA\u0CCD\u0CB0\u0CAF\u0CBE\u0CA3", ml: "\u0D2F\u0D3E\u0D24\u0D4D\u0D30" }),
  V("beautiful", "Very pleasant to look at", "BYOO-ti-ful", "adjective", "The beach was beautiful at sunset.", ["lovely", "gorgeous"], ["ugly"], "Elementary", { hi: "\u0938\u0941\u0902\u0926\u0930", te: "\u0C05\u0C02\u0C26\u0C2E\u0C48\u0C28", ta: "\u0B85\u0BB4\u0B95\u0BBE\u0BA9", kn: "\u0CB8\u0CC1\u0C82\u0CA6\u0CB0", ml: "\u0D38\u0D41\u0D28\u0D4D\u0D26\u0D30\u0D02" }),
  V("feedback", "Comments that help you improve", "FEED-bak", "noun", "Thank you for the honest feedback.", ["review", "response"], [], "Advanced", { hi: "\u092A\u094D\u0930\u0924\u093F\u0915\u094D\u0930\u093F\u092F\u093E", te: "\u0C05\u0C2D\u0C3F\u0C2A\u0C4D\u0C30\u0C3E\u0C2F\u0C02", ta: "\u0B95\u0BB0\u0BC1\u0BA4\u0BCD\u0BA4\u0BC1", kn: "\u0CAA\u0CCD\u0CB0\u0CA4\u0CBF\u0C95\u0CCD\u0CB0\u0CBF\u0CAF\u0CC6", ml: "\u0D2A\u0D4D\u0D30\u0D24\u0D3F\u0D15\u0D30\u0D23\u0D02" }),
  V("deadline", "The final date to finish something", "DED-line", "noun", "The deadline is Friday evening.", ["due date", "cutoff"], [], "Advanced", { hi: "\u0938\u092E\u092F-\u0938\u0940\u092E\u093E", te: "\u0C17\u0C21\u0C41\u0C35\u0C41", ta: "\u0B95\u0BBE\u0BB2\u0B95\u0BCD\u0B95\u0BC6\u0B9F\u0BC1", kn: "\u0C97\u0CA1\u0CC1\u0CB5\u0CC1", ml: "\u0D38\u0D2E\u0D2F\u0D2A\u0D30\u0D3F\u0D27\u0D3F" }),
  V("responsibility", "A duty you must take care of", "ri-spon-si-BIL-i-tee", "noun", "Handling clients is my responsibility.", ["duty", "obligation"], [], "Advanced", { hi: "\u091C\u093F\u092E\u094D\u092E\u0947\u0926\u093E\u0930\u0940", te: "\u0C2C\u0C3E\u0C27\u0C4D\u0C2F\u0C24", ta: "\u0BAA\u0BCA\u0BB1\u0BC1\u0BAA\u0BCD\u0BAA\u0BC1", kn: "\u0C9C\u0CB5\u0CBE\u0CAC\u0CCD\u0CA6\u0CBE\u0CB0\u0CBF", ml: "\u0D09\u0D24\u0D4D\u0D24\u0D30\u0D35\u0D3E\u0D26\u0D3F\u0D24\u0D4D\u0D24\u0D02" }),
  V("achieve", "To reach a goal after effort", "uh-CHEEV", "verb", "You can achieve fluency with practice.", ["accomplish", "attain"], ["fail"], "Advanced", { hi: "\u0939\u093E\u0938\u093F\u0932 \u0915\u0930\u0928\u093E", te: "\u0C38\u0C3E\u0C27\u0C3F\u0C02\u0C1A\u0C41", ta: "\u0B85\u0B9F\u0BC8", kn: "\u0CB8\u0CBE\u0CA7\u0CBF\u0CB8\u0CC1", ml: "\u0D28\u0D47\u0D1F\u0D41\u0D15" }),
  V("punctual", "On time for work or meetings", "PUNK-choo-ul", "adjective", "She is always punctual for standups.", ["prompt", "timely"], ["late"], "Advanced", { hi: "\u0938\u092E\u092F\u0928\u093F\u0937\u094D\u0920", te: "\u0C38\u0C2E\u0C2F\u0C2A\u0C3E\u0C32\u0C28", ta: "\u0BA8\u0BC7\u0BB0\u0BA4\u0BCD\u0BA4\u0BBF\u0BB1\u0BCD\u0B95\u0BC1", kn: "\u0CB8\u0CAE\u0CAF\u0CAA\u0CBE\u0CB2\u0CA8\u0CC6", ml: "\u0D38\u0D2E\u0D2F\u0D28\u0D3F\u0D37\u0D4D\u0D20" }),
  V("negotiate", "To discuss to reach an agreement", "ni-GOH-shee-ate", "verb", "We negotiated a better salary.", ["bargain", "discuss"], ["dictate"], "Advanced", { hi: "\u092C\u093E\u0924\u091A\u0940\u0924 \u0915\u0930\u0928\u093E", te: "\u0C1A\u0C30\u0C4D\u0C1A\u0C3F\u0C02\u0C1A\u0C41", ta: "\u0BAA\u0BC7\u0B9A\u0BCD\u0B9A\u0BC1\u0BB5\u0BBE\u0BB0\u0BCD\u0BA4\u0BCD\u0BA4\u0BC8", kn: "\u0C9A\u0CB0\u0CCD\u0C9A\u0CC6", ml: "\u0D1A\u0D7C\u0D1A\u0D4D\u0D1A" })
];
var quizzes = [
  {
    slug: "quiz-greetings",
    lessonSlug: "greetings-and-introductions",
    title: "Greetings & Introductions Quiz",
    level: "Beginner",
    questions: [
      { q: "Choose the best greeting at 9 a.m.", options: ["Good night", "Good morning", "Good evening"], answer: 1, explain: "Morning greetings are used until around noon." },
      { q: 'Complete: "I ___ from Hyderabad."', options: ["am", "is", "are"], answer: 0, explain: 'Use "am" with I.' },
      { q: 'Someone says "How are you?" Best reply:', options: ["I am fine, thank you.", "I am 22 years old.", "Yes, I am."], answer: 0, explain: "Answer the question, then ask back." },
      { q: "Which is a polite introduction?", options: ["My name Anil.", "My name is Anil.", "Name is Anil."], answer: 1, explain: 'English needs the verb "is".' },
      { q: "Choose the correct sentence.", options: ["Nice to meet you.", "Nice meet you.", "Nice meeting to you."], answer: 0, explain: '"Nice to meet you" is the standard phrase.' }
    ]
  },
  {
    slug: "quiz-simple-sentences",
    lessonSlug: "simple-sentences",
    title: "Simple Sentences Quiz",
    level: "Beginner",
    questions: [
      { q: "Which sentence is correct?", options: ["Rice I eat daily.", "I eat rice daily.", "Eat I rice daily."], answer: 1, explain: "Subject comes before the verb in English." },
      { q: "Choose the correct negative.", options: ["He do not like tea.", "He does not like tea.", "He not likes tea."], answer: 1, explain: 'Use "does not" with he/she/it.' },
      { q: "Make a question:", options: ["You speak English?", "Do you speak English?", "Speak you English?"], answer: 1, explain: "Questions need do/does at the start." },
      { q: "She ___ to college every day.", options: ["go", "goes", "going"], answer: 1, explain: "Add -es for he/she/it in present simple." },
      { q: "Pick the correct plural.", options: ["These are my book.", "This are my books.", "These are my books."], answer: 2, explain: 'Use "these" with plural nouns.' }
    ]
  },
  {
    slug: "quiz-tenses",
    lessonSlug: "present-simple-vs-continuous",
    title: "Present Tenses Quiz",
    level: "Elementary",
    questions: [
      { q: "I ___ coffee every morning.", options: ["drink", "am drinking", "drinks"], answer: 0, explain: "Habits use present simple." },
      { q: "Right now she ___ on the phone.", options: ["talks", "is talking", "talk"], answer: 1, explain: "Actions happening now use present continuous." },
      { q: "Which word signals present continuous?", options: ["usually", "at the moment", "never"], answer: 1, explain: '"At the moment" means now.' },
      { q: "He ___ to work by train.", options: ["go", "goes", "is go"], answer: 1, explain: "Add -es with he." },
      { q: "They ___ outside at the moment.", options: ["wait", "are waiting", "waits"], answer: 1, explain: "Plural subject + are + -ing." }
    ]
  },
  {
    slug: "quiz-interview",
    lessonSlug: "interview-mastery",
    title: "Interview English Quiz",
    level: "Advanced",
    questions: [
      { q: "What does STAR stand for?", options: ["Skill, Task, Aim, Result", "Situation, Task, Action, Result", "Story, Time, Answer, Review"], answer: 1, explain: "STAR = Situation, Task, Action, Result." },
      { q: 'Best answer to "What is your weakness?"', options: ["I have no weakness.", "I sometimes speak too fast, so I now pause.", "I am bad at everything."], answer: 1, explain: "Name a real weakness plus your action." },
      { q: "Which is a strong question to ask the interviewer?", options: ["Can I leave early?", "What does success look like in 3 months?", "How much holiday do I get?"], answer: 1, explain: "Ask about impact and expectations." },
      { q: "Choose the professional closing.", options: ["Thanks, bye.", "Thank you for your time. I look forward to hearing from you.", "Ok done."], answer: 1, explain: "Professional closings are complete and polite." },
      { q: "Polite disagreement starts with:", options: ["You are wrong.", "I see your point, however \u2026", "No, that is bad."], answer: 1, explain: "Acknowledge, then add your view." }
    ]
  }
];
var scenarios = [
  { id: "introduce-yourself", title: "Introduce Yourself", icon: "\u{1F44B}", level: "Beginner", prompt: "Introduce yourself in 4-5 sentences: your name, where you live, what you do, and why you are learning English.", tips: ["Start with a greeting", "Add one detail to each sentence"] },
  { id: "daily-routine", title: "Daily Routine", icon: "\u23F0", level: "Beginner", prompt: "Describe your daily routine from morning to night using present simple.", tips: ["Use time words: first, then, after that", "Use I wake up / I go / I study"] },
  { id: "talking-with-friends", title: "Talking with Friends", icon: "\u{1F9D1}\u200D\u{1F91D}\u200D\u{1F9D1}", level: "Beginner", prompt: "Your friend invites you to a movie tonight. Accept, ask two questions, and suggest a time.", tips: ["Accept politely", "Ask what time and where"] },
  { id: "college-conversation", title: "College Conversation", icon: "\u{1F393}", level: "Elementary", prompt: "Talk to a classmate about an assignment you did not understand. Ask for help and offer to help them in return.", tips: ["Explain the problem clearly", "Offer something back"] },
  { id: "shopping", title: "Shopping", icon: "\u{1F6CD}\uFE0F", level: "Beginner", prompt: "You are in a clothes shop. Ask for a size, the price, and a small discount.", tips: ["Use Could I / Do you have", "Ask politely for a discount"] },
  { id: "restaurant", title: "At a Restaurant", icon: "\u{1F37D}\uFE0F", level: "Elementary", prompt: "Order a meal, ask about a vegetarian option, and ask for the bill.", tips: ["I would like \u2026", "Could I have the bill, please?"] },
  { id: "travel", title: "Travel & Airport", icon: "\u2708\uFE0F", level: "Elementary", prompt: "You are at the airport. Ask where the gate is, whether your flight is delayed, and for a window seat.", tips: ["Excuse me, could you tell me \u2026?", "Ask about the delay politely"] },
  { id: "workplace", title: "Workplace", icon: "\u{1F4BC}", level: "Intermediate", prompt: "Tell your manager that a task will be late and propose a new deadline.", tips: ["Give a reason", "Offer a solution"] },
  { id: "interview", title: "Job Interview", icon: "\u{1F91D}", level: "Advanced", prompt: 'Answer: "Tell me about yourself and why you want this role."', tips: ["Present \u2192 past \u2192 future", "Give one proof point"] },
  { id: "public-speaking", title: "Public Speaking", icon: "\u{1F3A4}", level: "Advanced", prompt: 'Give a one-minute talk on "Why every student should learn English".', tips: ["Hook, three points, conclusion", "Pause after key points"] }
];
var readingPassages = [
  {
    slug: "read-morning-routine",
    title: "A Morning in Mysuru",
    level: "Beginner",
    text: `Meera wakes up at six o'clock every morning. She drinks a glass of warm water and goes for a short walk near her house. At seven, she makes breakfast for her family. She usually cooks idli and chutney. After breakfast, she practises English for ten minutes with her phone. She reads one page aloud and records her voice. Then she takes the bus to her college. Meera says, "Ten minutes every day is better than two hours once a week."`,
    questions: [
      { q: "What time does Meera wake up?", options: ["Five o\u2019clock", "Six o\u2019clock", "Seven o\u2019clock"], answer: 1 },
      { q: "How long does she practise English?", options: ["Ten minutes", "Two hours", "One hour"], answer: 0 },
      { q: "What is her main idea?", options: ["Practice must be long", "Small daily practice works best", "Only grammar matters"], answer: 1 }
    ]
  },
  {
    slug: "read-office-meeting",
    title: "The Monday Meeting",
    level: "Intermediate",
    text: `Every Monday at 9:30, the design team meets for twenty minutes. Each person shares one win, one problem and one plan. Last week, Arun reported that the client wanted the report earlier. The team agreed to move the deadline to Wednesday and to divide the work. Although the schedule was tight, nobody had to work on the weekend because the plan was clear. The manager said the short meeting saved them two hours of confusion.`,
    questions: [
      { q: "How long is the meeting?", options: ["Twenty minutes", "Two hours", "All morning"], answer: 0 },
      { q: "What does each person share?", options: ["A win, a problem and a plan", "Only problems", "Their salary"], answer: 0 },
      { q: "Why did nobody work on the weekend?", options: ["The client cancelled", "The plan was clear", "The meeting was cancelled"], answer: 1 }
    ]
  },
  {
    slug: "read-interview-story",
    title: "Priya\u2019s First Interview",
    level: "Advanced",
    text: `Priya had prepared her answers, but her voice shook when she entered the room. Instead of rushing, she took one slow breath and greeted the panel. When they asked about teamwork, she used the STAR method: a situation from her college festival, the task she owned, the action she took and the result \u2014 two sponsors signed in five days. The panel nodded. Later she realised that structure, not perfect grammar, had carried her through the interview.`,
    questions: [
      { q: "What helped Priya in the interview?", options: ["Perfect grammar", "A clear structure", "Speaking very fast"], answer: 1 },
      { q: "What result did she mention?", options: ["Two sponsors signed", "She won a prize", "She got promoted"], answer: 0 },
      { q: "What did she do before answering?", options: ["Took a slow breath", "Left the room", "Called her friend"], answer: 0 }
    ]
  }
];
var listeningClips = [
  {
    slug: "listen-coffee-order",
    title: "Ordering Coffee",
    level: "Beginner",
    script: "Good morning. Could I have one medium coffee, please? No sugar. And one veg sandwich. How much is that? Thank you.",
    questions: [
      { q: "What drink did the speaker order?", options: ["Tea", "Coffee", "Juice"], answer: 1 },
      { q: "How much sugar?", options: ["One spoon", "Two spoons", "No sugar"], answer: 2 }
    ]
  },
  {
    slug: "listen-bus-stand",
    title: "At the Bus Stand",
    level: "Beginner",
    script: "Excuse me, is this the bus to the railway station? The next bus leaves at ten fifteen. It takes about twenty minutes. Thank you very much.",
    questions: [
      { q: "Where is the bus going?", options: ["The airport", "The railway station", "The market"], answer: 1 },
      { q: "When does the next bus leave?", options: ["Ten fifteen", "Ten fifty", "Nine fifteen"], answer: 0 }
    ]
  },
  {
    slug: "listen-project-update",
    title: "Project Update",
    level: "Intermediate",
    script: "Quick update on the client project. The design is finished, but testing is delayed by two days because one feature failed. We will fix it on Tuesday and share the report on Wednesday morning. Please let me know if you need anything else.",
    questions: [
      { q: "What is delayed?", options: ["Design", "Testing", "Invoices"], answer: 1 },
      { q: "When will the report be shared?", options: ["Tuesday evening", "Wednesday morning", "Friday"], answer: 1 }
    ]
  },
  {
    slug: "listen-announcement",
    title: "College Announcement",
    level: "Intermediate",
    script: "Attention students. The library will close at four today because of maintenance. Books can be returned at the front desk until five. The reading room reopens tomorrow at nine. Sorry for the inconvenience.",
    questions: [
      { q: "Why is the library closing early?", options: ["A holiday", "Maintenance", "An exam"], answer: 1 },
      { q: "When does the reading room reopen?", options: ["Tomorrow at nine", "Today at five", "Tomorrow at four"], answer: 0 }
    ]
  }
];
var writingPrompts = [
  { slug: "write-introduction", title: "Introduce yourself", prompt: "Write a short paragraph (60-80 words) introducing yourself: name, place, study or work, and one goal.", minWords: 60, level: "Beginner", tips: ["Use present simple", "Add one detail per sentence"] },
  { slug: "write-daily-routine", title: "My daily routine", prompt: "Describe your weekday routine in 80-100 words. Use time words: first, then, after that, finally.", minWords: 80, level: "Beginner", tips: ["Use present simple", "Include times"] },
  { slug: "write-email-leave", title: "Email for leave", prompt: "Write a short email to your manager asking for two days of leave. Include a reason, your plan for pending work and a polite closing.", minWords: 70, level: "Intermediate", tips: ["Subject line", "One clear request"] },
  { slug: "write-opinion", title: "Opinion paragraph", prompt: "Should students learn English from class one? Write 100-120 words with your opinion and two reasons.", minWords: 100, level: "Advanced", tips: ["State opinion", "Two reasons", "Conclusion"] }
];
var achievementDefs = [
  { code: "first_lesson", title: "First Step", description: "Complete your first lesson", icon: "\u{1F331}" },
  { code: "five_lessons", title: "Momentum", description: "Complete 5 lessons", icon: "\u{1F680}" },
  { code: "first_speaking", title: "Brave Speaker", description: "Finish your first speaking session", icon: "\u{1F399}\uFE0F" },
  { code: "ten_speaking", title: "Voice Found", description: "Finish 10 speaking sessions", icon: "\u{1F50A}" },
  { code: "streak_3", title: "Three Day Streak", description: "Learn three days in a row", icon: "\u{1F525}" },
  { code: "streak_7", title: "Week Warrior", description: "Learn seven days in a row", icon: "\u{1F3C6}" },
  { code: "vocab_10", title: "Word Collector", description: "Save 10 vocabulary words", icon: "\u{1F4DA}" },
  { code: "grammar_5", title: "Grammar Fixer", description: "Run 5 grammar corrections", icon: "\u270D\uFE0F" }
];

// server/auth.ts
import crypto2 from "node:crypto";
var b64url = (buf) => buf.toString("base64url");
function hashPassword(password) {
  const salt = crypto2.randomBytes(16);
  const hash = crypto2.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}
function verifyPassword(password, stored) {
  try {
    const [scheme, saltHex, hashHex] = stored.split("$");
    if (scheme !== "scrypt") return false;
    const hash = crypto2.scryptSync(password, Buffer.from(saltHex, "hex"), 64);
    const expected = Buffer.from(hashHex, "hex");
    return hash.length === expected.length && crypto2.timingSafeEqual(hash, expected);
  } catch {
    return false;
  }
}
function signToken(user) {
  const header = b64url(Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })));
  const payload = b64url(
    Buffer.from(
      JSON.stringify({
        sub: user.id,
        email: user.email,
        role: user.role,
        iat: Math.floor(Date.now() / 1e3),
        exp: Math.floor(Date.now() / 1e3) + 60 * 60 * 24 * 30
      })
    )
  );
  const sig = crypto2.createHmac("sha256", config.jwtSecret).update(`${header}.${payload}`).digest("base64url");
  return `${header}.${payload}.${sig}`;
}
function verifyToken(token) {
  try {
    const [header, payload, sig] = token.split(".");
    if (!header || !payload || !sig) return null;
    const expected = crypto2.createHmac("sha256", config.jwtSecret).update(`${header}.${payload}`).digest("base64url");
    if (sig.length !== expected.length || !crypto2.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (data.exp && data.exp < Math.floor(Date.now() / 1e3)) return null;
    return data;
  } catch {
    return null;
  }
}
async function findUserById(id) {
  return db.get("SELECT id, email, username, role, name FROM users WHERE id = ? AND deleted_at IS NULL", [id]);
}
async function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const claims = token ? verifyToken(token) : null;
  if (!claims) {
    res.status(401).json({ error: "unauthorized", message: "Please sign in to continue." });
    return;
  }
  const user = await findUserById(claims.sub);
  if (!user) {
    res.status(401).json({ error: "unauthorized", message: "Session is no longer valid." });
    return;
  }
  req.user = user;
  next();
}
async function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    res.status(403).json({ error: "forbidden", message: "Admin access only." });
    return;
  }
  next();
}
async function recordUsage(userId, kind, detail) {
  await db.run("INSERT INTO usage_events (id, user_id, kind, detail, created_at) VALUES (?, ?, ?, ?, ?)", [
    uuid(),
    userId,
    kind,
    detail ?? null,
    now()
  ]);
}
async function usageToday(userId, kind) {
  const start = /* @__PURE__ */ new Date();
  start.setUTCHours(0, 0, 0, 0);
  const row = await db.get(
    "SELECT COUNT(*) AS c FROM usage_events WHERE user_id = ? AND kind = ? AND created_at >= ?",
    [userId, kind, start.toISOString()]
  );
  return Number(row?.c ?? 0);
}
async function isPremium(userId) {
  const row = await db.get(
    "SELECT plan, status, expires_at FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1",
    [userId]
  );
  if (!row) return false;
  if (row.status !== "active" || row.plan === "free") return false;
  if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) return false;
  return true;
}
var buckets = /* @__PURE__ */ new Map();
function rateLimit(key, limit, windowMs) {
  const nowMs = Date.now();
  const hits = (buckets.get(key) ?? []).filter((t) => nowMs - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    return false;
  }
  hits.push(nowMs);
  buckets.set(key, hits);
  return true;
}

// server/helpers.ts
async function getProfile(userId) {
  return db.get("SELECT * FROM profiles WHERE user_id = ?", [userId]);
}
function parsePrefs(prefs) {
  try {
    return JSON.parse(prefs || "{}");
  } catch {
    return {};
  }
}
async function ensureProfile(userId, name) {
  const existing = await getProfile(userId);
  if (existing) return existing;
  const ts = now();
  await db.run(
    `INSERT INTO profiles (user_id, name, native_language, english_level, goal, daily_minutes, prefs, streak, longest_streak, xp, last_active, onboarding_complete, created_at, updated_at)
     VALUES (?, ?, 'English', 'Beginner', 'Speak fluently', 10, ?, 0, 0, 0, NULL, 0, ?, ?)`,
    [userId, name ?? null, JSON.stringify({ theme: "system", explanationMode: "native_support", accent: "American" }), ts, ts]
  );
  return getProfile(userId);
}
async function touchStreak(userId) {
  const profile = await getProfile(userId);
  if (!profile) return 1;
  const t = today();
  const last = profile.last_active;
  if (last === t) return profile.streak;
  const yesterday = new Date(Date.now() - 864e5).toISOString().slice(0, 10);
  const streak = last === yesterday ? profile.streak + 1 : 1;
  const longest = Math.max(streak, profile.longest_streak);
  await db.run("UPDATE profiles SET streak = ?, longest_streak = ?, last_active = ?, updated_at = ? WHERE user_id = ?", [
    streak,
    longest,
    t,
    now(),
    userId
  ]);
  return streak;
}
async function addActivity(opts) {
  const t = today();
  const existing = await db.get(
    "SELECT id, minutes, xp, activities FROM learning_progress WHERE user_id = ? AND date = ?",
    [opts.userId, t]
  );
  const minutes = opts.minutes ?? 0;
  const xp = opts.xp ?? 0;
  if (existing) {
    let activities = [];
    try {
      activities = JSON.parse(existing.activities || "[]");
    } catch {
      activities = [];
    }
    activities.push({ kind: opts.kind, at: now(), ...opts.meta ?? {} });
    await db.run("UPDATE learning_progress SET minutes = ?, xp = ?, activities = ? WHERE id = ?", [
      Number(existing.minutes) + minutes,
      Number(existing.xp) + xp,
      JSON.stringify(activities),
      existing.id
    ]);
  } else {
    await db.run("INSERT INTO learning_progress (id, user_id, date, minutes, xp, activities, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [
      uuid(),
      opts.userId,
      t,
      minutes,
      xp,
      JSON.stringify([{ kind: opts.kind, at: now(), ...opts.meta ?? {} }]),
      now()
    ]);
  }
  if (xp) {
    await db.run("UPDATE profiles SET xp = xp + ?, updated_at = ? WHERE user_id = ?", [xp, now(), opts.userId]);
  }
  await touchStreak(opts.userId);
}
async function unlockAchievement(userId, code) {
  const def = achievementDefs.find((a) => a.code === code);
  if (!def) return null;
  const existing = await db.get("SELECT id FROM achievements WHERE user_id = ? AND code = ?", [userId, code]);
  if (existing) return null;
  await db.run("INSERT INTO achievements (id, user_id, code, title, description, icon, unlocked_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [
    uuid(),
    userId,
    def.code,
    def.title,
    def.description,
    def.icon,
    now()
  ]);
  return def;
}
async function checkAchievements(userId) {
  const unlocked = [];
  const lessons = await db.get("SELECT COUNT(*) AS c FROM lesson_completions WHERE user_id = ?", [userId]);
  const speaking = await db.get("SELECT COUNT(*) AS c FROM speaking_sessions WHERE user_id = ?", [userId]);
  const vocab = await db.get("SELECT COUNT(*) AS c FROM user_vocabulary WHERE user_id = ?", [userId]);
  const grammar = await db.get("SELECT COUNT(*) AS c FROM grammar_feedback WHERE user_id = ?", [userId]);
  const profile = await getProfile(userId);
  const rules = [
    ["first_lesson", Number(lessons?.c ?? 0) >= 1],
    ["five_lessons", Number(lessons?.c ?? 0) >= 5],
    ["first_speaking", Number(speaking?.c ?? 0) >= 1],
    ["ten_speaking", Number(speaking?.c ?? 0) >= 10],
    ["streak_3", Number(profile?.streak ?? 0) >= 3],
    ["streak_7", Number(profile?.streak ?? 0) >= 7],
    ["vocab_10", Number(vocab?.c ?? 0) >= 10],
    ["grammar_5", Number(grammar?.c ?? 0) >= 5]
  ];
  for (const [code, ok] of rules) {
    if (!ok) continue;
    const res = await unlockAchievement(userId, code);
    if (res) unlocked.push(code);
  }
  return unlocked;
}
async function buildLearningPlan(opts) {
  const focusMap = {
    "Speak fluently": ["Daily speaking drills", "Conversation with NOVA", "Filler and connector practice"],
    "Improve grammar": ["Tense accuracy", "Articles and prepositions", "Sentence correction"],
    "Improve pronunciation": ["Word stress", "Minimal pairs", "Shadowing short sentences"],
    "Improve vocabulary": ["10 words per day", "Collocations", "Word quizzes"],
    "Prepare for interviews": ["STAR answers", "Professional vocabulary", "Mock interviews"]
  };
  const focus = focusMap[opts.goal] ?? focusMap["Speak fluently"];
  const weeks = [
    { week: 1, title: "Warm up", target: `Speak ${opts.dailyMinutes} min daily and finish 2 lessons` },
    { week: 2, title: "Build accuracy", target: "Grammar corrections plus 3 speaking sessions" },
    { week: 3, title: "Fluency push", target: "5 minute unbroken conversation with NOVA" },
    { week: 4, title: "Show up strong", target: "Record a 2 minute self introduction" }
  ];
  const id = uuid();
  await db.run("INSERT INTO learning_plans (id, user_id, title, level, goal, daily_minutes, focus, weeks, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)", [
    id,
    opts.userId,
    `${opts.level} plan \xB7 ${opts.goal}`,
    opts.level,
    opts.goal,
    opts.dailyMinutes,
    JSON.stringify(focus),
    JSON.stringify(weeks),
    now()
  ]);
  return { id, focus, weeks };
}
async function activePlan(userId) {
  const row = await db.get("SELECT * FROM learning_plans WHERE user_id = ? ORDER BY created_at DESC LIMIT 1", [userId]);
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    level: row.level,
    goal: row.goal,
    dailyMinutes: Number(row.daily_minutes),
    focus: safeParse(row.focus, []),
    weeks: safeParse(row.weeks, []),
    createdAt: row.created_at
  };
}
function safeParse(value, fallback) {
  try {
    return JSON.parse(value || "");
  } catch {
    return fallback;
  }
}

// server/seed.ts
async function seed() {
  for (const course of courses) {
    const courseId = uuid();
    await db.run(
      "INSERT INTO courses (id, slug, level, title, subtitle, description, icon, order_index, is_premium) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)",
      [courseId, course.slug, course.level, course.title, course.subtitle, course.description, course.icon, course.order]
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
          JSON.stringify(lesson.content)
        ]
      );
    }
  }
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
        dayIndex++
      ]
    );
  }
  for (const quiz of quizzes) {
    const lesson = await db.get("SELECT id FROM lessons WHERE slug = ?", [quiz.lessonSlug]);
    await db.run("INSERT INTO quizzes (id, lesson_id, title, level, questions) VALUES (?, ?, ?, ?, ?)", [
      uuid(),
      lesson?.id ?? null,
      quiz.title,
      quiz.level,
      JSON.stringify(quiz.questions)
    ]);
  }
  const adminId = uuid();
  const adminTs = now();
  await db.run(
    `INSERT INTO users (id, email, username, password_hash, role, name, provider, created_at)
     VALUES (?, ?, ?, ?, 'admin', ?, 'password', ?)`,
    [adminId, config.adminEmail.toLowerCase(), config.adminUsername, hashPassword(config.adminPassword), "NOVA Admin", adminTs]
  );
  await ensureProfile(adminId, "NOVA Admin");
  await db.run(
    `UPDATE profiles SET native_language = 'Telugu', english_level = 'Advanced', goal = 'Prepare for interviews',
     daily_minutes = 15, onboarding_complete = 1, updated_at = ? WHERE user_id = ?`,
    [adminTs, adminId]
  );
  const demoId = uuid();
  await db.run(
    `INSERT INTO users (id, email, username, password_hash, role, name, provider, created_at)
     VALUES (?, ?, ?, ?, 'user', ?, 'password', ?)`,
    [demoId, "demo@novaenglish.ai", "demo", hashPassword("demo1234"), "Demo Learner", adminTs]
  );
  await ensureProfile(demoId, "Demo Learner");
  await db.run(
    `UPDATE profiles SET native_language = 'Telugu', english_level = 'Elementary', goal = 'Speak fluently',
     daily_minutes = 10, onboarding_complete = 1, streak = 2, longest_streak = 4, xp = 120, last_active = ?, updated_at = ?
     WHERE user_id = ?`,
    [today(), adminTs, demoId]
  );
  await buildLearningPlan({
    userId: demoId,
    level: "Elementary",
    goal: "Speak fluently",
    dailyMinutes: 10,
    nativeLanguage: "Telugu"
  });
  const firstLesson = await db.get("SELECT id, xp FROM lessons ORDER BY order_index ASC LIMIT 1");
  if (firstLesson) {
    await db.run("INSERT INTO lesson_completions (user_id, lesson_id, score, completed_at) VALUES (?, ?, ?, ?)", [
      demoId,
      firstLesson.id,
      80,
      now()
    ]);
  }
  const demoWords = await db.all("SELECT id FROM vocabulary ORDER BY day_index ASC LIMIT 4");
  for (const word of demoWords) {
    await db.run("INSERT INTO user_vocabulary (user_id, vocab_id, status, created_at) VALUES (?, ?, ?, ?)", [
      demoId,
      word.id,
      "learned",
      now()
    ]);
  }
  await db.run(
    "INSERT INTO learning_progress (id, user_id, date, minutes, xp, activities, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [uuid(), demoId, today(), 12, 30, JSON.stringify([{ kind: "lesson", at: now(), lesson: "Greetings & Introductions" }]), now()]
  );
  for (const plan of ["free"]) {
    await db.run(
      "INSERT INTO subscriptions (id, user_id, plan, status, provider, started_at, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [uuid(), demoId, plan, "active", "manual", now(), null, now()]
    );
  }
  await checkAchievements(demoId);
  await db.run("INSERT INTO announcements (id, title, body, audience, active, created_at) VALUES (?, ?, ?, ?, 1, ?)", [
    uuid(),
    "Welcome to NOVA English AI \u{1F389}",
    "Start with a 5 minute speaking session and let NOVA correct you gently. Ten minutes a day beats two hours once a week.",
    "all",
    now()
  ]);
  await db.run("INSERT INTO announcements (id, title, body, audience, active, created_at) VALUES (?, ?, ?, ?, 1, ?)", [
    uuid(),
    "New Intermediate course is live",
    "Fluency strategies, storytelling and listening practice are now available in the Lessons tab.",
    "all",
    now()
  ]);
  const settings = [
    ["app_name", "NOVA ENGLISH AI"],
    ["tagline", "Your Personal AI English Teacher"],
    ["free_ai_messages_per_day", String(config.freeLimits.aiMessagesPerDay)],
    ["support_email", "support@novaenglish.ai"],
    ["maintenance_mode", "false"]
  ];
  for (const [key, value] of settings) {
    await db.run("INSERT INTO app_settings (key, value) VALUES (?, ?) ON CONFLICT (key) DO NOTHING", [key, value]);
  }
  console.log("[db] seeded courses, lessons, vocabulary, quizzes, admin and demo accounts");
}
var seedMeta = { achievementCount: achievementDefs.length };

// server/ai.ts
var AIConfigError = class extends Error {
  code = "ai_not_configured";
  constructor(message = "AI provider is not configured") {
    super(message);
    this.name = "AIConfigError";
  }
};
function aiStatus() {
  const chat = resolveChatProviders();
  const stt = resolveSttProviders();
  const tts = resolveTtsProviders();
  return {
    configured: chat.length > 0,
    provider: chat[0]?.label ?? null,
    providerId: chat[0]?.id ?? null,
    model: chat[0]?.model ?? null,
    fallbacks: chat.slice(1).map((p) => p.label),
    speechRecognition: stt[0]?.label ?? "Browser speech recognition",
    speechRecognitionMode: stt.length ? "server" : "browser",
    speechSynthesis: tts[0]?.label ?? "Browser speech synthesis",
    speechSynthesisMode: tts.length ? "server" : "browser",
    requiredEnvironment: QUICK_ENV_LIST,
    providers: providerCatalog()
  };
}
var AIProviderError = class extends Error {
  status = 502;
  providerId;
  providerLabel;
  upstreamStatus;
  constructor(provider, upstreamStatus, detail) {
    super(`${provider.label} returned ${upstreamStatus}: ${detail}`);
    this.name = "AIProviderError";
    this.providerId = provider.id;
    this.providerLabel = provider.label;
    this.upstreamStatus = upstreamStatus;
  }
};
function withTimeout(ms) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, done: () => clearTimeout(timer) };
}
function sanitize(detail) {
  return detail.replace(/sk-[A-Za-z0-9_-]+/g, "sk-***").replace(/[A-Za-z0-9_-]{32,}/g, "***").slice(0, 240);
}
async function readError(res) {
  const text = await res.text().catch(() => "");
  return sanitize(text || res.statusText);
}
async function callOpenAI(provider, messages, opts) {
  const isAzure = provider.id === "azure";
  const url = isAzure ? `${provider.baseUrl}/openai/deployments/${encodeURIComponent(provider.model)}/chat/completions?api-version=${process.env.AZURE_OPENAI_API_VERSION || "2024-08-01-preview"}` : `${provider.baseUrl}/chat/completions`;
  const headers = { "content-type": "application/json" };
  if (isAzure) headers["api-key"] = provider.apiKey;
  else headers.authorization = `Bearer ${provider.apiKey}`;
  if (provider.id === "openrouter") {
    headers["HTTP-Referer"] = process.env.APP_PUBLIC_URL || "https://novaenglish.ai";
    headers["X-Title"] = "NOVA English AI";
  }
  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify({
      model: provider.model,
      messages,
      temperature: opts.temperature ?? 0.6,
      max_tokens: opts.maxTokens ?? 900,
      ...opts.json && provider.jsonMode ? { response_format: { type: "json_object" } } : {}
    }),
    signal: opts.signal
  });
  if (!res.ok) throw new AIProviderError(provider, res.status, await readError(res));
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string" || !content.trim()) throw new AIProviderError(provider, 502, "empty response");
  return content;
}
async function callAnthropic(provider, messages, opts) {
  const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
  const rest = messages.filter((m) => m.role !== "system").map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content }));
  const res = await fetch(`${provider.baseUrl}/messages`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": provider.apiKey,
      "anthropic-version": "2023-06-01"
    },
    body: JSON.stringify({
      model: provider.model,
      max_tokens: opts.maxTokens ?? 900,
      temperature: opts.temperature ?? 0.6,
      ...system ? { system } : {},
      messages: rest.length ? rest : [{ role: "user", content: "Hello" }]
    }),
    signal: opts.signal
  });
  if (!res.ok) throw new AIProviderError(provider, res.status, await readError(res));
  const data = await res.json();
  const content = Array.isArray(data?.content) ? data.content.filter((part) => part?.type === "text").map((part) => part.text).join("") : "";
  if (!content.trim()) throw new AIProviderError(provider, 502, "empty response");
  return content;
}
async function callGemini(provider, messages, opts) {
  const system = messages.filter((m) => m.role === "system").map((m) => m.content).join("\n\n");
  const contents = messages.filter((m) => m.role !== "system").map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] }));
  const envModels = String(process.env.GEMINI_FALLBACK_MODELS ?? "").split(",").map((m) => m.trim()).filter(Boolean);
  const baseContents = contents.length ? contents : [{ role: "user", parts: [{ text: "Hello" }] }];
  const buildBody = (useSystemInstruction, json) => {
    const bodyContents = !useSystemInstruction && system ? baseContents.map(
      (c, i) => i === 0 ? { role: c.role, parts: [{ text: `${system}

${c.parts?.[0]?.text ?? ""}` }] } : c
    ) : baseContents;
    return JSON.stringify({
      ...useSystemInstruction && system ? { systemInstruction: { parts: [{ text: system }] } } : {},
      contents: bodyContents,
      generationConfig: {
        temperature: opts.temperature ?? 0.6,
        maxOutputTokens: opts.maxTokens ?? 900,
        ...json && provider.jsonMode ? { responseMimeType: "application/json" } : {}
      }
    });
  };
  let lastError;
  const attempt = async (model, useSystemInstruction = true, json = true) => {
    const attemptTimeout = withTimeout(7e3);
    const anySignal = AbortSignal.any;
    const signal = opts.signal ? anySignal ? anySignal([opts.signal, attemptTimeout.signal]) : opts.signal : attemptTimeout.signal;
    let res;
    try {
      res = await fetch(
        `${provider.baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(provider.apiKey)}`,
        {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: buildBody(useSystemInstruction, json),
          signal
        }
      );
    } catch (error) {
      attemptTimeout.done();
      if (opts.signal?.aborted) throw error;
      lastError = new AIProviderError(provider, 503, `no response within 7s (${model})`);
      return null;
    }
    attemptTimeout.done();
    if (res.ok) {
      const data = await res.json();
      const content = Array.isArray(data?.candidates?.[0]?.content?.parts) ? data.candidates[0].content.parts.map((p) => p?.text ?? "").join("") : "";
      if (content.trim()) return content;
      lastError = new AIProviderError(provider, 502, "empty response");
      return null;
    }
    const status = res.status;
    const detail = await readError(res);
    lastError = new AIProviderError(provider, status, detail);
    if (status === 429) {
      const wait = (detail.match(/retry in ([0-9hms.]+)/i) ?? [])[1];
      const daily = /quota|billing|per day|RESOURCE_EXHAUSTED|free_tier/i.test(detail);
      throw new AIProviderError(
        provider,
        429,
        daily ? `daily free-tier limit reached${wait ? ` (resets in ${wait})` : ""} \u2014 enable billing in Google AI Studio, use a key from another project, or add a second provider key such as OPENROUTER_API_KEY` : "rate limit reached \u2014 please try again in a moment"
      );
    }
    if (status === 400) {
      if (useSystemInstruction && system && /instruction/i.test(detail)) {
        return attempt(model, false, json);
      }
      if (json && provider.jsonMode && /(response_?mime|json)/i.test(detail)) {
        return attempt(model, useSystemInstruction, false);
      }
      return null;
    }
    if (status === 404 || status >= 500) return null;
    throw lastError;
  };
  const deadline = Date.now() + 15e3;
  const tried = /* @__PURE__ */ new Set();
  for (const model of [provider.model, ...envModels].filter(Boolean).slice(0, 2)) {
    if (tried.has(model) || Date.now() > deadline) break;
    tried.add(model);
    const reply = await attempt(model);
    if (reply) return reply;
  }
  if (Date.now() < deadline) {
    for (const model of (await discoverGeminiModels(provider)).slice(0, 4)) {
      if (tried.has(model) || Date.now() > deadline) break;
      tried.add(model);
      const reply = await attempt(model);
      if (reply) return reply;
    }
  }
  if (lastError && (lastError.upstreamStatus === 503 || lastError.upstreamStatus === 429)) {
    throw new AIProviderError(
      provider,
      503,
      "every available model is at capacity right now \u2014 please try again in a minute"
    );
  }
  throw lastError ?? new AIProviderError(provider, 502, "no model available");
}
var geminiModelCache = null;
async function discoverGeminiModels(provider) {
  if (geminiModelCache) return geminiModelCache;
  try {
    const res = await fetch(`${provider.baseUrl}/models?key=${encodeURIComponent(provider.apiKey)}`);
    if (!res.ok) return [];
    const data = await res.json();
    const rank = (name) => {
      const version = Number((name.match(/(\d+(?:\.\d+)?)/) ?? [])[1] ?? 0);
      return (/flash/i.test(name) ? 100 : 0) + version + (/lite/i.test(name) ? -5 : 0);
    };
    geminiModelCache = (data?.models ?? []).filter((m) => (m?.supportedGenerationMethods ?? []).includes("generateContent")).map((m) => String(m?.name ?? "").replace(/^models\//, "")).filter(Boolean).sort((a, b) => rank(b) - rank(a));
    return geminiModelCache ?? [];
  } catch {
    return [];
  }
}
async function callProvider(provider, messages, opts) {
  if (provider.kind === "anthropic") return callAnthropic(provider, messages, opts);
  if (provider.kind === "gemini") return callGemini(provider, messages, opts);
  return callOpenAI(provider, messages, opts);
}
async function request(messages, opts = {}) {
  const providers = resolveChatProviders();
  if (!providers.length) throw new AIConfigError();
  const failures = [];
  let lastProviderError;
  for (const provider of providers) {
    const timeout = withTimeout(6e4);
    try {
      const text = await callProvider(provider, messages, { ...opts, signal: timeout.signal });
      if (providers.length > 1 && provider !== providers[0]) {
        console.warn(`ai: fell back to ${provider.label}`);
      }
      return text;
    } catch (error) {
      if (error instanceof AIProviderError) lastProviderError = error;
      const detail = error instanceof Error ? error.message : "unknown error";
      failures.push(`${provider.label}: ${detail}`);
      console.warn(`ai: ${provider.label} failed \u2014 ${detail}`);
    } finally {
      timeout.done();
    }
  }
  if (lastProviderError && lastProviderError.upstreamStatus === 429) {
    const quota = new Error(lastProviderError.message);
    quota.status = 429;
    quota.code = "ai_quota_exceeded";
    throw quota;
  }
  const err = new Error(`Every configured AI provider failed. ${failures.join(" | ")}`);
  err.status = 502;
  throw err;
}
function parseJson(raw) {
  const cleaned = raw.replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("AI response was not valid JSON");
  }
}
async function aiJson(messages, opts = {}) {
  const raw = await request(messages, { ...opts, json: true });
  try {
    return parseJson(raw);
  } catch {
    const repaired = await request(
      [...messages, { role: "assistant", content: raw }, { role: "user", content: "Return the same answer as strict JSON only. No markdown." }],
      { ...opts, json: true }
    );
    return parseJson(repaired);
  }
}
async function transcribeWith(provider, audio, mime, language) {
  const timeout = withTimeout(6e4);
  try {
    if (provider.kind === "deepgram") {
      const params = new URLSearchParams({ model: provider.model, smart_format: "true", punctuate: "true" });
      if (language) params.set("language", language);
      const res2 = await fetch(`${provider.baseUrl}/listen?${params.toString()}`, {
        method: "POST",
        headers: { authorization: `Token ${provider.apiKey}`, "content-type": mime || "audio/webm" },
        body: new Uint8Array(audio),
        signal: timeout.signal
      });
      if (!res2.ok) throw new AIProviderError(provider, res2.status, await readError(res2));
      const data2 = await res2.json();
      const text2 = data2?.results?.channels?.[0]?.alternatives?.[0]?.transcript ?? "";
      return String(text2);
    }
    const form = new FormData();
    form.append("file", new Blob([new Uint8Array(audio)], { type: mime || "audio/webm" }), "speech.webm");
    form.append("model", provider.model);
    if (language) form.append("language", language.split("-")[0]);
    const url = provider.kind === "elevenlabs" ? `${provider.baseUrl}/speech-to-text` : `${provider.baseUrl}/audio/transcriptions`;
    const headers = provider.kind === "elevenlabs" ? { "xi-api-key": provider.apiKey } : { authorization: `Bearer ${provider.apiKey}` };
    if (provider.kind === "elevenlabs") form.append("model_id", provider.model);
    const res = await fetch(url, { method: "POST", headers, body: form, signal: timeout.signal });
    if (!res.ok) throw new AIProviderError(provider, res.status, await readError(res));
    const data = await res.json();
    const text = provider.kind === "elevenlabs" ? data?.text : data?.text;
    return typeof text === "string" ? text : "";
  } finally {
    timeout.done();
  }
}
async function transcribeAudio(audio, mime, language) {
  const providers = resolveSttProviders();
  if (!providers.length) return null;
  const failures = [];
  for (const provider of providers) {
    try {
      const text = (await transcribeWith(provider, audio, mime, language)).trim();
      if (text) return { text, provider: provider.label, model: provider.model };
      failures.push(`${provider.label}: empty transcript`);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "unknown error";
      failures.push(`${provider.label}: ${detail}`);
      console.warn(`stt: ${provider.label} failed \u2014 ${detail}`);
    }
  }
  throw new Error(`Speech recognition failed. ${failures.join(" | ")}`);
}
async function synthesizeWith(provider, text, speed) {
  const timeout = withTimeout(6e4);
  try {
    if (provider.kind === "elevenlabs") {
      const res2 = await fetch(`${provider.baseUrl}/text-to-speech/${provider.voice}?output_format=mp3_44100_128`, {
        method: "POST",
        headers: { "xi-api-key": provider.apiKey, "content-type": "application/json", accept: "audio/mpeg" },
        body: JSON.stringify({
          text,
          model_id: provider.model,
          voice_settings: { stability: 0.5, similarity_boost: 0.75 }
        }),
        signal: timeout.signal
      });
      if (!res2.ok) throw new AIProviderError(provider, res2.status, await readError(res2));
      return Buffer.from(await res2.arrayBuffer());
    }
    if (provider.kind === "deepgram") {
      const res2 = await fetch(`${provider.baseUrl}/speak?model=${encodeURIComponent(provider.model)}`, {
        method: "POST",
        headers: { authorization: `Token ${provider.apiKey}`, "content-type": "application/json" },
        body: JSON.stringify({ text }),
        signal: timeout.signal
      });
      if (!res2.ok) throw new AIProviderError(provider, res2.status, await readError(res2));
      return Buffer.from(await res2.arrayBuffer());
    }
    const res = await fetch(`${provider.baseUrl}/audio/speech`, {
      method: "POST",
      headers: { authorization: `Bearer ${provider.apiKey}`, "content-type": "application/json" },
      body: JSON.stringify({
        model: provider.model,
        voice: provider.voice,
        input: text,
        response_format: "mp3",
        ...speed && speed !== 1 ? { speed } : {}
      }),
      signal: timeout.signal
    });
    if (!res.ok) throw new AIProviderError(provider, res.status, await readError(res));
    return Buffer.from(await res.arrayBuffer());
  } finally {
    timeout.done();
  }
}
async function synthesizeSpeech(text, speed = 1) {
  const providers = resolveTtsProviders();
  if (!providers.length) return null;
  const clean = text.replace(/[*_`#]/g, "").slice(0, 4e3).trim();
  if (!clean) throw new Error("Nothing to speak");
  const failures = [];
  for (const provider of providers) {
    try {
      const audio = await synthesizeWith(provider, clean, speed);
      if (audio.length > 0) return { audio, mime: "audio/mpeg", provider: provider.label, model: provider.model };
      failures.push(`${provider.label}: empty audio`);
    } catch (error) {
      const detail = error instanceof Error ? error.message : "unknown error";
      failures.push(`${provider.label}: ${detail}`);
      console.warn(`tts: ${provider.label} failed \u2014 ${detail}`);
    }
  }
  throw new Error(`Voice synthesis failed. ${failures.join(" | ")}`);
}
var LANGUAGE_NAMES = {
  Telugu: "Telugu",
  Hindi: "Hindi",
  Tamil: "Tamil",
  Kannada: "Kannada",
  Malayalam: "Malayalam",
  English: "English"
};
var MODE_STYLE = {
  friendly_teacher: "You are a warm English teacher. Encourage the learner, keep sentences short, and ask one question at a time.",
  speaking_partner: "You are a friendly speaking partner. Keep the conversation natural and flowing, like a real chat with a friend.",
  grammar_teacher: "You are a precise grammar teacher. Focus on accuracy, explain the rule briefly and give a corrected sentence.",
  interview_coach: "You are a professional interview coach for Indian students. Ask realistic interview questions and evaluate answers with the STAR method."
};
function systemPrompt(opts) {
  const mode = MODE_STYLE[opts.mode ?? "friendly_teacher"] ?? MODE_STYLE.friendly_teacher;
  const native = LANGUAGE_NAMES[opts.nativeLanguage ?? "English"] ?? "English";
  const explain = opts.explanationMode === "english_only" || native === "English" ? "Explain everything in simple English." : `You may use short ${native} explanations in brackets when the learner seems confused, but the main reply must be English.`;
  return [
    "You are NOVA, the AI English teacher inside the NOVA ENGLISH AI app.",
    mode,
    `The learner's English level is ${opts.level ?? "Beginner"}. Match your vocabulary and sentence length to that level.`,
    `The learner's native language is ${native}. ${explain}`,
    opts.name ? `The learner's name is ${opts.name}. Use it occasionally, naturally.` : "",
    "Never invent facts about the learner. Be encouraging but honest about mistakes.",
    "When the learner writes English, detect grammar, article, preposition, tense, word order, spelling and vocabulary mistakes.",
    "Reply ONLY with a JSON object using this exact shape:",
    '{"reply": string, "corrections": {"has_error": boolean, "original": string, "corrected": string, "explanation": string, "examples": string[]}, "follow_up_question": string, "vocabulary_tip": string}',
    "If the learner made no mistake, set has_error to false and use empty strings in corrected/explanation.",
    'Keep "reply" under 90 words so text-to-speech stays comfortable.'
  ].filter(Boolean).join("\n");
}

// server/routes/auth.ts
import crypto3 from "node:crypto";
import { Router } from "express";
var authRouter = Router();
var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function publicUser(row) {
  return { id: row.id, email: row.email, username: row.username, role: row.role, name: row.name };
}
async function sessionPayload(userId) {
  const user = await db.get("SELECT id, email, username, password_hash, role, name FROM users WHERE id = ?", [userId]);
  if (!user) return null;
  const profile = await getProfile(userId);
  const plan = await activePlan(userId);
  const premium = await isPremium(userId);
  return {
    user: publicUser(user),
    profile: profile ? {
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
      lastActive: profile.last_active
    } : null,
    plan,
    premium,
    integrations: { ai: aiConfigured(), google: googleConfigured(), payments: config.payments.enabled }
  };
}
authRouter.post("/signup", async (req, res) => {
  const { email, password, name, username } = req.body ?? {};
  if (typeof email !== "string" || !emailRe.test(email)) {
    return res.status(400).json({ error: "invalid_email", message: "Enter a valid email address." });
  }
  if (typeof password !== "string" || password.length < 6) {
    return res.status(400).json({ error: "weak_password", message: "Password must be at least 6 characters." });
  }
  const cleanEmail = email.toLowerCase().trim();
  const existing = await db.get("SELECT id FROM users WHERE email = ?", [cleanEmail]);
  if (existing) {
    return res.status(409).json({ error: "email_taken", message: "This email is already registered. Try signing in." });
  }
  let handle = typeof username === "string" && username.trim() ? username.trim().toLowerCase() : null;
  if (handle) {
    const taken = await db.get("SELECT id FROM users WHERE username = ?", [handle]);
    if (taken) return res.status(409).json({ error: "username_taken", message: "That username is already used." });
  }
  const id = uuid();
  await db.run(
    "INSERT INTO users (id, email, username, password_hash, role, name, provider, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
    [id, cleanEmail, handle, hashPassword(password), "user", name ?? null, "password", now()]
  );
  await ensureProfile(id, name ?? null);
  const token = signToken({ id, email: cleanEmail, role: "user", username: handle, name: name ?? null });
  const payload = await sessionPayload(id);
  res.status(201).json({ token, ...payload });
});
authRouter.post("/login", async (req, res) => {
  const identifier = String(req.body?.identifier ?? req.body?.email ?? "").trim().toLowerCase();
  const password = String(req.body?.password ?? "");
  if (!identifier || !password) {
    return res.status(400).json({ error: "missing_fields", message: "Enter your email/username and password." });
  }
  const user = await db.get(
    "SELECT id, email, username, password_hash, role, name FROM users WHERE (LOWER(email) = ? OR LOWER(username) = ?) AND deleted_at IS NULL",
    [identifier, identifier]
  );
  if (!user || !verifyPassword(password, user.password_hash)) {
    return res.status(401).json({ error: "invalid_credentials", message: "Email or password is incorrect." });
  }
  const token = signToken({ id: user.id, email: user.email, role: user.role, username: user.username, name: user.name });
  const payload = await sessionPayload(user.id);
  res.json({ token, ...payload });
});
authRouter.get("/me", requireAuth, async (req, res) => {
  const payload = await sessionPayload(req.user.id);
  res.json(payload);
});
authRouter.post("/forgot-password", async (req, res) => {
  const email = String(req.body?.email ?? "").toLowerCase().trim();
  const user = await db.get("SELECT id FROM users WHERE email = ?", [email]);
  const generic = { ok: true, message: "If that email exists, a reset link has been created." };
  if (!user) return res.json(generic);
  const token = crypto3.randomBytes(24).toString("hex");
  await db.run("INSERT INTO password_resets (id, user_id, token, expires_at, used, created_at) VALUES (?, ?, ?, ?, 0, ?)", [
    uuid(),
    user.id,
    token,
    new Date(Date.now() + 60 * 60 * 1e3).toISOString(),
    now()
  ]);
  res.json({ ...generic, resetToken: token, delivery: "in_app" });
});
authRouter.post("/reset-password", async (req, res) => {
  const token = String(req.body?.token ?? "");
  const password = String(req.body?.password ?? "");
  if (password.length < 6) return res.status(400).json({ error: "weak_password", message: "Password must be at least 6 characters." });
  const row = await db.get(
    "SELECT id, user_id, expires_at, used FROM password_resets WHERE token = ?",
    [token]
  );
  if (!row || Number(row.used) === 1 || new Date(row.expires_at).getTime() < Date.now()) {
    return res.status(400).json({ error: "invalid_token", message: "This reset link is invalid or expired." });
  }
  await db.run("UPDATE users SET password_hash = ? WHERE id = ?", [hashPassword(password), row.user_id]);
  await db.run("UPDATE password_resets SET used = 1 WHERE id = ?", [row.id]);
  res.json({ ok: true });
});
authRouter.post("/onboarding", requireAuth, async (req, res) => {
  const { nativeLanguage, englishLevel, goal, dailyMinutes, name } = req.body ?? {};
  const languages = ["Telugu", "Hindi", "Tamil", "Kannada", "Malayalam", "English"];
  const levels = ["Beginner", "Elementary", "Intermediate", "Advanced"];
  const goals = ["Speak fluently", "Improve grammar", "Improve pronunciation", "Improve vocabulary", "Prepare for interviews"];
  const minutes = [5, 10, 15, 30];
  if (!languages.includes(nativeLanguage)) return res.status(400).json({ error: "invalid_language", message: "Choose a native language." });
  if (!levels.includes(englishLevel)) return res.status(400).json({ error: "invalid_level", message: "Choose your English level." });
  if (!goals.includes(goal)) return res.status(400).json({ error: "invalid_goal", message: "Choose a learning goal." });
  if (!minutes.includes(Number(dailyMinutes))) return res.status(400).json({ error: "invalid_minutes", message: "Choose a daily target." });
  await ensureProfile(req.user.id, name ?? req.user.name ?? null);
  await db.run(
    `UPDATE profiles SET native_language = ?, english_level = ?, goal = ?, daily_minutes = ?, name = COALESCE(?, name),
     onboarding_complete = 1, updated_at = ? WHERE user_id = ?`,
    [nativeLanguage, englishLevel, goal, Number(dailyMinutes), name ?? null, now(), req.user.id]
  );
  const plan = await buildLearningPlan({
    userId: req.user.id,
    level: englishLevel,
    goal,
    dailyMinutes: Number(dailyMinutes),
    nativeLanguage
  });
  const payload = await sessionPayload(req.user.id);
  res.json({ ...payload, learningPlan: plan });
});
authRouter.patch("/profile", requireAuth, async (req, res) => {
  const profile = await getProfile(req.user.id);
  if (!profile) return res.status(404).json({ error: "not_found", message: "Profile missing." });
  const { name, nativeLanguage, englishLevel, goal, dailyMinutes, prefs } = req.body ?? {};
  const prefsMerged = { ...safeParse(profile.prefs, {}), ...prefs && typeof prefs === "object" ? prefs : {} };
  await db.run(
    `UPDATE profiles SET name = ?, native_language = ?, english_level = ?, goal = ?, daily_minutes = ?, prefs = ?, updated_at = ?
     WHERE user_id = ?`,
    [
      typeof name === "string" && name.trim() ? name.trim() : profile.name,
      nativeLanguage ?? profile.native_language,
      englishLevel ?? profile.english_level,
      goal ?? profile.goal,
      Number(dailyMinutes ?? profile.daily_minutes),
      JSON.stringify(prefsMerged),
      now(),
      req.user.id
    ]
  );
  if (typeof name === "string" && name.trim()) {
    await db.run("UPDATE users SET name = ? WHERE id = ?", [name.trim(), req.user.id]);
  }
  const payload = await sessionPayload(req.user.id);
  res.json(payload);
});
authRouter.delete("/account", requireAuth, async (req, res) => {
  const id = req.user.id;
  const tables = [
    "messages",
    "conversations",
    "speaking_sessions",
    "grammar_feedback",
    "writing_submissions",
    "translation_history",
    "quiz_results",
    "learning_progress",
    "lesson_completions",
    "user_vocabulary",
    "achievements",
    "subscriptions",
    "learning_plans",
    "usage_events",
    "password_resets",
    "profiles"
  ];
  for (const table of tables) {
    const column = table === "messages" || table === "conversations" ? "user_id" : table === "lesson_completions" ? "user_id" : "user_id";
    await db.run(`DELETE FROM ${table} WHERE ${column} = ?`, [id]);
  }
  await db.run("DELETE FROM users WHERE id = ?", [id]);
  res.json({ ok: true });
});
authRouter.get("/integrations", (_req, res) => {
  res.json({
    ai: { configured: aiConfigured(), requiredEnvironment: ["AI_API_KEY", "AI_BASE_URL", "AI_MODEL"] },
    google: { configured: googleConfigured(), requiredEnvironment: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"] },
    payments: { configured: config.payments.enabled, requiredEnvironment: ["STRIPE_SECRET_KEY", "STRIPE_PRICE_ID"] },
    speech: { recognition: "browser", synthesis: "browser" }
  });
});

// server/routes/learn.ts
import { Router as Router2 } from "express";
var learnRouter = Router2();
learnRouter.use(requireAuth);
var levelOrder = ["Beginner", "Elementary", "Intermediate", "Advanced"];
learnRouter.get("/dashboard", async (req, res) => {
  const userId = req.user.id;
  const profile = await getProfile(userId);
  const plan = await activePlan(userId);
  const level = profile?.english_level ?? "Beginner";
  const t = today();
  const todayRow = await db.get("SELECT minutes, xp FROM learning_progress WHERE user_id = ? AND date = ?", [
    userId,
    t
  ]);
  const completedIds = (await db.all("SELECT lesson_id FROM lesson_completions WHERE user_id = ?", [userId])).map((r) => r.lesson_id);
  const nextLesson = await db.get(
    `SELECT l.id, l.title, l.summary, l.level, l.xp, l.minutes, c.title AS course_title
     FROM lessons l LEFT JOIN courses c ON c.id = l.course_id
     WHERE l.is_premium = 0 ${completedIds.length ? `AND l.id NOT IN (${completedIds.map(() => "?").join(",")})` : ""}
     ORDER BY c.order_index ASC, l.order_index ASC LIMIT 1`,
    completedIds
  );
  const dailyVocab = await db.all(
    "SELECT id, word, meaning, translations, pronunciation, example, level FROM vocabulary ORDER BY day_index ASC LIMIT 5"
  );
  const counts = {
    lessonsCompleted: completedIds.length,
    speakingSessions: Number((await db.get("SELECT COUNT(*) AS c FROM speaking_sessions WHERE user_id = ?", [userId]))?.c ?? 0),
    vocabSaved: Number((await db.get("SELECT COUNT(*) AS c FROM user_vocabulary WHERE user_id = ?", [userId]))?.c ?? 0),
    grammarChecks: Number((await db.get("SELECT COUNT(*) AS c FROM grammar_feedback WHERE user_id = ?", [userId]))?.c ?? 0),
    aiMessagesToday: Number(
      (await db.get("SELECT COUNT(*) AS c FROM usage_events WHERE user_id = ? AND kind = ? AND created_at >= ?", [
        userId,
        "ai_chat",
        new Date((/* @__PURE__ */ new Date()).setUTCHours(0, 0, 0, 0)).toISOString()
      ]))?.c ?? 0
    )
  };
  const announcements = await db.all("SELECT id, title, body, created_at FROM announcements WHERE active = 1 ORDER BY created_at DESC LIMIT 3");
  const week = await db.all(
    "SELECT date, minutes, xp FROM learning_progress WHERE user_id = ? AND date >= ? ORDER BY date ASC",
    [userId, new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10)]
  );
  const dailyChallenge = scenarios[Math.floor(Math.random() * scenarios.length)];
  res.json({
    profile: profile ? {
      name: profile.name,
      nativeLanguage: profile.native_language,
      englishLevel: profile.english_level,
      goal: profile.goal,
      dailyMinutes: Number(profile.daily_minutes),
      streak: Number(profile.streak),
      xp: Number(profile.xp),
      onboardingComplete: Boolean(profile.onboarding_complete)
    } : null,
    plan,
    premium: await isPremium(userId),
    today: { minutes: Number(todayRow?.minutes ?? 0), xp: Number(todayRow?.xp ?? 0) },
    counts,
    nextLesson,
    dailyVocab,
    dailyChallenge,
    announcements,
    week,
    level
  });
});
learnRouter.get("/courses", async (req, res) => {
  const userId = req.user.id;
  const courses2 = await db.all("SELECT * FROM courses ORDER BY order_index ASC");
  const lessons = await db.all("SELECT id, course_id, title, summary, type, level, order_index, xp, minutes, is_premium FROM lessons ORDER BY order_index ASC");
  const completed = (await db.all("SELECT lesson_id FROM lesson_completions WHERE user_id = ?", [userId])).map((r) => r.lesson_id);
  const premium = await isPremium(userId);
  res.json({
    courses: courses2.map((course) => ({
      id: course.id,
      slug: course.slug,
      level: course.level,
      title: course.title,
      subtitle: course.subtitle,
      description: course.description,
      icon: course.icon,
      lessons: lessons.filter((l) => l.course_id === course.id).map((l) => ({
        id: l.id,
        title: l.title,
        summary: l.summary,
        type: l.type,
        level: l.level,
        xp: Number(l.xp),
        minutes: Number(l.minutes),
        isPremium: Boolean(l.is_premium),
        locked: Boolean(l.is_premium) && !premium,
        completed: completed.includes(l.id)
      }))
    })),
    premium
  });
});
learnRouter.get("/lessons/:id", async (req, res) => {
  const userId = req.user.id;
  const lesson = await db.get("SELECT * FROM lessons WHERE id = ?", [req.params.id]);
  if (!lesson) return res.status(404).json({ error: "not_found", message: "Lesson not found." });
  const premium = await isPremium(userId);
  if (Number(lesson.is_premium) === 1 && !premium) {
    return res.status(402).json({ error: "premium_required", message: "This lesson is part of NOVA Premium." });
  }
  const quiz = await db.get("SELECT id, title, questions FROM quizzes WHERE lesson_id = ?", [lesson.id]);
  const completion = await db.get("SELECT score, completed_at FROM lesson_completions WHERE user_id = ? AND lesson_id = ?", [
    userId,
    lesson.id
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
      content: safeParse(lesson.content, { objectives: [], sections: [], keyPhrases: [], practice: [] })
    },
    quiz: quiz ? { id: quiz.id, title: quiz.title, questions: safeParse(quiz.questions, []).map((q) => ({ q: q.q, options: q.options })) } : null,
    completion: completion ? { score: Number(completion.score), completedAt: completion.completed_at } : null
  });
});
learnRouter.post("/lessons/:id/complete", async (req, res) => {
  const userId = req.user.id;
  const lesson = await db.get("SELECT id, title, xp FROM lessons WHERE id = ?", [req.params.id]);
  if (!lesson) return res.status(404).json({ error: "not_found", message: "Lesson not found." });
  const score = Math.max(0, Math.min(100, Number(req.body?.score ?? 100)));
  const existing = await db.get("SELECT 1 FROM lesson_completions WHERE user_id = ? AND lesson_id = ?", [userId, lesson.id]);
  if (existing) {
    await db.run("UPDATE lesson_completions SET score = ?, completed_at = ? WHERE user_id = ? AND lesson_id = ?", [
      score,
      now(),
      userId,
      lesson.id
    ]);
  } else {
    await db.run("INSERT INTO lesson_completions (user_id, lesson_id, score, completed_at) VALUES (?, ?, ?, ?)", [
      userId,
      lesson.id,
      score,
      now()
    ]);
    await addActivity({ userId, kind: "lesson", minutes: 5, xp: Number(lesson.xp), meta: { lesson: lesson.title, score } });
    await recordUsage(userId, "lesson_complete", lesson.title);
  }
  const unlocked = await checkAchievements(userId);
  res.json({ ok: true, unlocked, xp: Number(lesson.xp) });
});
learnRouter.get("/vocabulary/daily", async (req, res) => {
  const profile = await getProfile(req.user.id);
  const level = String(req.query.level ?? profile?.english_level ?? "Beginner");
  const limit = Math.min(20, Number(req.query.limit ?? 5));
  const words = await db.all(
    "SELECT id, word, meaning, translations, pronunciation, part_of_speech, example, synonyms, antonyms, level FROM vocabulary WHERE level = ? ORDER BY day_index ASC LIMIT ?",
    [level, limit]
  );
  const pool2 = words.length ? words : await db.all("SELECT * FROM vocabulary ORDER BY day_index ASC LIMIT ?", [limit]);
  const saved = (await db.all("SELECT vocab_id FROM user_vocabulary WHERE user_id = ?", [req.user.id])).map((r) => r.vocab_id);
  res.json({
    words: pool2.map((w) => ({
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
      saved: saved.includes(w.id)
    }))
  });
});
learnRouter.get("/vocabulary", async (req, res) => {
  const q = String(req.query.q ?? "").trim();
  const level = String(req.query.level ?? "");
  const params = [];
  let sql = "SELECT * FROM vocabulary WHERE 1=1";
  if (q) {
    sql += " AND (LOWER(word) LIKE ? OR LOWER(meaning) LIKE ?)";
    params.push(`%${q.toLowerCase()}%`, `%${q.toLowerCase()}%`);
  }
  if (level) {
    sql += " AND level = ?";
    params.push(level);
  }
  sql += " ORDER BY day_index ASC LIMIT 200";
  const rows = await db.all(sql, params);
  const saved = (await db.all("SELECT vocab_id FROM user_vocabulary WHERE user_id = ?", [req.user.id])).map((r) => r.vocab_id);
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
      saved: saved.includes(w.id)
    }))
  });
});
learnRouter.get("/vocabulary/saved", async (req, res) => {
  const rows = await db.all(
    `SELECT v.* FROM user_vocabulary uv JOIN vocabulary v ON v.id = uv.vocab_id WHERE uv.user_id = ? ORDER BY uv.created_at DESC`,
    [req.user.id]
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
      saved: true
    }))
  });
});
learnRouter.post("/vocabulary/:id/save", async (req, res) => {
  const userId = req.user.id;
  const word = await db.get("SELECT id, word FROM vocabulary WHERE id = ?", [req.params.id]);
  if (!word) return res.status(404).json({ error: "not_found", message: "Word not found." });
  const existing = await db.get("SELECT 1 FROM user_vocabulary WHERE user_id = ? AND vocab_id = ?", [userId, word.id]);
  if (!existing) {
    await db.run("INSERT INTO user_vocabulary (user_id, vocab_id, status, created_at) VALUES (?, ?, ?, ?)", [
      userId,
      word.id,
      "saved",
      now()
    ]);
    await addActivity({ userId, kind: "vocabulary", minutes: 1, xp: 2, meta: { word: word.word } });
  }
  const unlocked = await checkAchievements(userId);
  res.json({ ok: true, saved: true, unlocked });
});
learnRouter.delete("/vocabulary/:id/save", async (req, res) => {
  await db.run("DELETE FROM user_vocabulary WHERE user_id = ? AND vocab_id = ?", [req.user.id, req.params.id]);
  res.json({ ok: true, saved: false });
});
learnRouter.post("/quizzes/:id/submit", async (req, res) => {
  const userId = req.user.id;
  const quiz = await db.get("SELECT id, title, questions FROM quizzes WHERE id = ?", [req.params.id]);
  if (!quiz) return res.status(404).json({ error: "not_found", message: "Quiz not found." });
  const questions = safeParse(quiz.questions, []);
  const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];
  let score = 0;
  const review = questions.map((question, index) => {
    const given = Number(answers[index]);
    const correct = given === Number(question.answer);
    if (correct) score += 1;
    return { q: question.q, options: question.options, given, answer: question.answer, correct, explain: question.explain ?? "" };
  });
  await db.run("INSERT INTO quiz_results (id, user_id, quiz_id, quiz_title, score, total, answers, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [
    uuid(),
    userId,
    quiz.id,
    quiz.title,
    score,
    questions.length,
    JSON.stringify(review),
    now()
  ]);
  const xp = score * 4;
  await addActivity({ userId, kind: "quiz", minutes: 3, xp, meta: { quiz: quiz.title, score, total: questions.length } });
  const unlocked = await checkAchievements(userId);
  res.json({ score, total: questions.length, xp, review, unlocked });
});
learnRouter.get("/scenarios", (_req, res) => {
  res.json({ scenarios });
});
learnRouter.get("/reading", (_req, res) => {
  res.json({ passages: readingPassages });
});
learnRouter.get("/listening", (_req, res) => {
  res.json({ clips: listeningClips });
});
learnRouter.get("/writing-prompts", (_req, res) => {
  res.json({ prompts: writingPrompts });
});
learnRouter.get("/writing", async (req, res) => {
  const rows = await db.all("SELECT id, prompt, text, feedback, score, created_at FROM writing_submissions WHERE user_id = ? ORDER BY created_at DESC LIMIT 20", [
    req.user.id
  ]);
  res.json({
    submissions: rows.map((r) => ({
      id: r.id,
      prompt: r.prompt,
      text: r.text,
      feedback: safeParse(r.feedback, {}),
      score: Number(r.score),
      createdAt: r.created_at
    }))
  });
});
learnRouter.post("/reading/:slug/result", async (req, res) => {
  const passage = readingPassages.find((p) => p.slug === req.params.slug);
  if (!passage) return res.status(404).json({ error: "not_found", message: "Passage not found." });
  const score = Math.max(0, Math.min(passage.questions.length, Number(req.body?.score ?? 0)));
  await db.run("INSERT INTO quiz_results (id, user_id, quiz_id, quiz_title, score, total, answers, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [
    uuid(),
    req.user.id,
    `reading:${passage.slug}`,
    `Reading \xB7 ${passage.title}`,
    score,
    passage.questions.length,
    JSON.stringify(req.body?.answers ?? []),
    now()
  ]);
  await addActivity({ userId: req.user.id, kind: "reading", minutes: 4, xp: score * 3, meta: { title: passage.title } });
  res.json({ ok: true, score, total: passage.questions.length });
});
learnRouter.post("/listening/:slug/result", async (req, res) => {
  const clip = listeningClips.find((c) => c.slug === req.params.slug);
  if (!clip) return res.status(404).json({ error: "not_found", message: "Clip not found." });
  const score = Math.max(0, Math.min(clip.questions.length, Number(req.body?.score ?? 0)));
  await db.run("INSERT INTO quiz_results (id, user_id, quiz_id, quiz_title, score, total, answers, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [
    uuid(),
    req.user.id,
    `listening:${clip.slug}`,
    `Listening \xB7 ${clip.title}`,
    score,
    clip.questions.length,
    JSON.stringify(req.body?.answers ?? []),
    now()
  ]);
  await addActivity({ userId: req.user.id, kind: "listening", minutes: 4, xp: score * 3, meta: { title: clip.title } });
  res.json({ ok: true, score, total: clip.questions.length });
});
learnRouter.get("/progress", async (req, res) => {
  const userId = req.user.id;
  const profile = await getProfile(userId);
  const days = Math.min(90, Number(req.query.days ?? 30));
  const series = await db.all(
    "SELECT date, minutes, xp FROM learning_progress WHERE user_id = ? AND date >= ? ORDER BY date ASC",
    [userId, new Date(Date.now() - (days - 1) * 864e5).toISOString().slice(0, 10)]
  );
  const speaking = await db.all("SELECT score, created_at, scenario_title FROM speaking_sessions WHERE user_id = ? ORDER BY created_at DESC LIMIT 10", [userId]);
  const grammarAvg = {
    avg: speaking.length ? speaking.reduce((sum, row) => sum + Number(row.score || 0), 0) / speaking.length : 0
  };
  const quizzes2 = await db.all("SELECT quiz_title, score, total, created_at FROM quiz_results WHERE user_id = ? ORDER BY created_at DESC LIMIT 10", [userId]);
  const achievements = await db.all("SELECT code, title, description, icon, unlocked_at FROM achievements WHERE user_id = ? ORDER BY unlocked_at DESC", [userId]);
  const totals = {
    lessons: Number((await db.get("SELECT COUNT(*) AS c FROM lesson_completions WHERE user_id = ?", [userId]))?.c ?? 0),
    speaking: Number((await db.get("SELECT COUNT(*) AS c FROM speaking_sessions WHERE user_id = ?", [userId]))?.c ?? 0),
    vocab: Number((await db.get("SELECT COUNT(*) AS c FROM user_vocabulary WHERE user_id = ?", [userId]))?.c ?? 0),
    grammar: Number((await db.get("SELECT COUNT(*) AS c FROM grammar_feedback WHERE user_id = ?", [userId]))?.c ?? 0),
    quizzes: Number((await db.get("SELECT COUNT(*) AS c FROM quiz_results WHERE user_id = ?", [userId]))?.c ?? 0),
    minutes: Number((await db.get("SELECT SUM(minutes) AS s FROM learning_progress WHERE user_id = ?", [userId]))?.s ?? 0)
  };
  const speakingAvg = speaking.length ? Math.round(speaking.reduce((sum, s) => sum + Number(s.score || 0), 0) / speaking.length) : 0;
  const quizAvg = quizzes2.length ? Math.round(quizzes2.reduce((sum, q) => sum + Number(q.score) / Math.max(1, Number(q.total)), 0) / quizzes2.length * 100) : 0;
  res.json({
    profile: profile ? {
      streak: Number(profile.streak),
      longestStreak: Number(profile.longest_streak),
      xp: Number(profile.xp),
      englishLevel: profile.english_level,
      dailyMinutes: Number(profile.daily_minutes)
    } : null,
    series,
    totals,
    speakingAvg,
    quizAvg,
    grammarAvg: Number(grammarAvg?.avg ?? 0),
    speaking: speaking.map((s) => ({ score: Number(s.score), title: s.scenario_title, createdAt: s.created_at })),
    quizzes: quizzes2.map((q) => ({ title: q.quiz_title, score: Number(q.score), total: Number(q.total), createdAt: q.created_at })),
    achievements: achievements.map((a) => ({ code: a.code, title: a.title, description: a.description, icon: a.icon, unlockedAt: a.unlocked_at })),
    levelProgress: levelOrder.indexOf(profile?.english_level ?? "Beginner") + 1
  });
});
learnRouter.get("/achievements", async (req, res) => {
  const rows = await db.all("SELECT code, title, description, icon, unlocked_at FROM achievements WHERE user_id = ? ORDER BY unlocked_at DESC", [
    req.user.id
  ]);
  res.json({ achievements: rows });
});
learnRouter.post("/activity", async (req, res) => {
  const kind = String(req.body?.kind ?? "practice");
  const minutes = Math.max(0, Math.min(120, Number(req.body?.minutes ?? 1)));
  const xp = Math.max(0, Math.min(200, Number(req.body?.xp ?? 0)));
  await addActivity({ userId: req.user.id, kind, minutes, xp, meta: req.body?.meta ?? {} });
  res.json({ ok: true });
});
learnRouter.get("/translation-history", async (req, res) => {
  const rows = await db.all("SELECT * FROM translation_history WHERE user_id = ? ORDER BY created_at DESC LIMIT 25", [req.user.id]);
  res.json({
    history: rows.map((r) => ({
      id: r.id,
      sourceText: r.source_text,
      translatedText: r.translated_text,
      sourceLanguage: r.source_language,
      targetLanguage: r.target_language,
      createdAt: r.created_at
    }))
  });
});
var PLANS = [
  { id: "free", name: "Free", price: 0, priceLabel: "\u20B90", features: ["Basic lessons", "Daily vocabulary", "Limited AI chat", "Basic speaking drills"] },
  {
    id: "premium",
    name: "Premium",
    price: 299,
    priceLabel: "\u20B9299 / month",
    features: ["Unlimited AI conversations", "Extended voice practice", "Advanced feedback", "Complete courses", "Detailed progress reports"]
  },
  {
    id: "pro",
    name: "Pro",
    price: 599,
    priceLabel: "\u20B9599 / month",
    features: ["Everything in Premium", "Interview coach intensives", "Priority AI responses", "Unlimited pronunciation analysis"]
  }
];
learnRouter.get("/subscription", async (req, res) => {
  const rows = await db.all("SELECT plan, status, provider, started_at, expires_at FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1", [
    req.user.id
  ]);
  const current = rows[0];
  res.json({
    plans: PLANS,
    current: current ? { plan: current.plan, status: current.status, provider: current.provider, expiresAt: current.expires_at } : { plan: "free", status: "active" },
    premium: await isPremium(req.user.id),
    paymentsConfigured: Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID)
  });
});
learnRouter.post("/subscription", async (req, res) => {
  const plan = String(req.body?.plan ?? "").trim();
  if (!PLANS.some((p) => p.id === plan)) {
    return res.status(400).json({ error: "invalid_request", message: "Unknown plan." });
  }
  if (plan === "free") {
    await db.run("UPDATE subscriptions SET status = ? WHERE user_id = ?", ["cancelled", req.user.id]);
    return res.json({ ok: true, plan, status: "active" });
  }
  const paymentsConfigured = Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID);
  const existing = await db.get("SELECT id FROM subscriptions WHERE user_id = ? AND plan = ? AND status = ?", [req.user.id, plan, "pending"]);
  if (!existing) {
    await db.run(
      "INSERT INTO subscriptions (id, user_id, plan, status, provider, started_at, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      [uuid(), req.user.id, plan, paymentsConfigured ? "pending_payment" : "pending", paymentsConfigured ? "stripe" : "manual", null, null, now()]
    );
  }
  res.json({
    ok: true,
    plan,
    status: paymentsConfigured ? "pending_payment" : "pending",
    message: paymentsConfigured ? "Checkout will open once the payment session is created." : "Request recorded. An admin must activate this plan until payment credentials are configured."
  });
});

// server/routes/ai.ts
import { Router as Router3 } from "express";
var aiRouter = Router3();
aiRouter.use(requireAuth);
aiRouter.get("/status", (_req, res) => {
  res.json(aiStatus());
});
var VOICE_ENV = ["OPENAI_API_KEY", "GROQ_API_KEY", "DEEPGRAM_API_KEY", "ELEVENLABS_API_KEY"];
aiRouter.get("/providers", (_req, res) => {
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
      synthesisMode: status.speechSynthesisMode
    },
    requiredEnvironment: status.requiredEnvironment,
    chat: status.providers.chat,
    voice: status.providers.speech
  });
});
aiRouter.post("/transcribe", async (req, res) => {
  const userId = req.user.id;
  if (!rateLimit(`stt:${userId}`, 30, 6e4)) return tooMany(res);
  const audio = typeof req.body?.audio === "string" ? req.body.audio : "";
  if (audio.length < 32) {
    return res.status(400).json({ error: "invalid_request", message: "No audio was received. Please record again." });
  }
  let buffer;
  try {
    buffer = Buffer.from(audio, "base64");
  } catch {
    return res.status(400).json({ error: "invalid_request", message: "The audio could not be read." });
  }
  if (!buffer.length) return res.status(400).json({ error: "invalid_request", message: "The audio was empty." });
  if (buffer.length > 8e6) {
    return res.status(413).json({ error: "too_large", message: "That recording is too long. Please keep it under 60 seconds." });
  }
  try {
    const result = await transcribeAudio(
      buffer,
      typeof req.body?.mime === "string" ? req.body.mime : "audio/webm",
      typeof req.body?.language === "string" ? req.body.language : void 0
    );
    if (!result) {
      return res.status(503).json({
        error: "ai_not_configured",
        message: "Server speech recognition is not configured. NOVA will use your browser recogniser instead.",
        requiredEnvironment: VOICE_ENV,
        fallback: "browser"
      });
    }
    res.json({ text: result.text, provider: result.provider, model: result.model, mode: "server" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Speech recognition failed.";
    res.status(502).json({ error: "stt_failed", message, requiredEnvironment: VOICE_ENV, fallback: "browser" });
  }
});
aiRouter.post("/speak", async (req, res) => {
  const userId = req.user.id;
  if (!rateLimit(`tts:${userId}`, 40, 6e4)) return tooMany(res);
  const text = typeof req.body?.text === "string" ? req.body.text.trim() : "";
  if (!text) return res.status(400).json({ error: "invalid_request", message: "There is no text to speak." });
  if (text.length > 4e3) return res.status(400).json({ error: "invalid_request", message: "Please keep the text under 4000 characters." });
  const speedRaw = Number(req.body?.speed);
  const speed = Number.isFinite(speedRaw) ? Math.min(1.5, Math.max(0.5, speedRaw)) : 1;
  try {
    const result = await synthesizeSpeech(text, speed);
    if (!result) {
      return res.status(503).json({
        error: "ai_not_configured",
        message: "Server voice is not configured. NOVA will use your browser voice instead.",
        requiredEnvironment: VOICE_ENV,
        fallback: "browser"
      });
    }
    res.json({
      audio: result.audio.toString("base64"),
      mime: result.mime,
      provider: result.provider,
      model: result.model,
      mode: "server"
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Voice synthesis failed.";
    res.status(502).json({ error: "tts_failed", message, requiredEnvironment: VOICE_ENV, fallback: "browser" });
  }
});
function tooMany(res) {
  return res.status(429).json({ error: "rate_limited", message: "That was fast! Please wait a few seconds and try again." });
}
function limitReached(res, message) {
  return res.status(402).json({ error: "limit_reached", message });
}
aiRouter.get("/conversations", async (req, res) => {
  const rows = await db.all(
    `SELECT c.id, c.title, c.mode, c.created_at, c.updated_at,
            (SELECT COUNT(*) FROM messages m WHERE m.conversation_id = c.id) AS message_count,
            (SELECT content FROM messages m WHERE m.conversation_id = c.id ORDER BY m.created_at DESC LIMIT 1) AS last_message
     FROM conversations c WHERE c.user_id = ? ORDER BY c.updated_at DESC LIMIT 50`,
    [req.user.id]
  );
  res.json({
    conversations: rows.map((r) => ({
      id: r.id,
      title: r.title,
      mode: r.mode,
      createdAt: r.created_at,
      updatedAt: r.updated_at,
      messageCount: Number(r.message_count),
      lastMessage: r.last_message
    }))
  });
});
aiRouter.get("/conversations/:id", async (req, res) => {
  const convo = await db.get("SELECT * FROM conversations WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
  if (!convo) return res.status(404).json({ error: "not_found", message: "Conversation not found." });
  const messages = await db.all("SELECT id, role, content, meta, created_at FROM messages WHERE conversation_id = ? ORDER BY created_at ASC", [
    convo.id
  ]);
  res.json({
    conversation: { id: convo.id, title: convo.title, mode: convo.mode },
    messages: messages.map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      meta: m.meta ? JSON.parse(m.meta) : {},
      createdAt: m.created_at
    }))
  });
});
aiRouter.delete("/conversations/:id", async (req, res) => {
  const convo = await db.get("SELECT id FROM conversations WHERE id = ? AND user_id = ?", [req.params.id, req.user.id]);
  if (!convo) return res.status(404).json({ error: "not_found", message: "Conversation not found." });
  await db.run("DELETE FROM messages WHERE conversation_id = ? AND user_id = ?", [convo.id, req.user.id]);
  await db.run("DELETE FROM conversations WHERE id = ? AND user_id = ?", [convo.id, req.user.id]);
  res.json({ ok: true });
});
aiRouter.post("/chat", async (req, res) => {
  const userId = req.user.id;
  const message = String(req.body?.message ?? "").trim();
  if (!message) return res.status(400).json({ error: "invalid_request", message: "Please type or say something first." });
  if (message.length > 2e3) return res.status(400).json({ error: "invalid_request", message: "Please keep each message under 2000 characters." });
  if (!rateLimit(`ai:${userId}`, 20, 6e4)) return tooMany(res);
  const premium = await isPremium(userId);
  const used = await usageToday(userId, "ai_chat");
  const dailyLimit = premium ? 500 : config.freeLimits.aiMessagesPerDay;
  if (used >= dailyLimit) {
    return limitReached(
      res,
      premium ? "You reached the daily practice limit. Please continue tomorrow." : `The free plan includes ${dailyLimit} NOVA messages per day. Upgrade to NOVA Premium for unlimited practice.`
    );
  }
  const profile = await getProfile(userId);
  const prefs = parsePrefs(profile?.prefs);
  const mode = String(req.body?.mode ?? "friendly_teacher");
  const explanationMode = String(req.body?.explanationMode ?? prefs.explanationMode ?? "native_support");
  let conversationId = String(req.body?.conversationId ?? "");
  let convo = conversationId ? await db.get("SELECT * FROM conversations WHERE id = ? AND user_id = ?", [conversationId, userId]) : void 0;
  if (!convo) {
    conversationId = uuid();
    const ts2 = now();
    await db.run("INSERT INTO conversations (id, user_id, mode, title, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)", [
      conversationId,
      userId,
      mode,
      message.slice(0, 60),
      ts2,
      ts2
    ]);
  }
  const history = await db.all("SELECT role, content FROM messages WHERE conversation_id = ? ORDER BY created_at DESC LIMIT 12", [conversationId]);
  const prior = history.reverse().map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", content: m.content }));
  const result = await aiJson(
    [
      {
        role: "system",
        content: systemPrompt({
          mode,
          level: profile?.english_level ?? "Beginner",
          nativeLanguage: profile?.native_language ?? "English",
          explanationMode: explanationMode === "english_only" ? "english_only" : "native_support",
          name: profile?.name ?? void 0
        })
      },
      ...prior,
      { role: "user", content: message }
    ],
    { temperature: 0.6, maxTokens: 700 }
  );
  const reply = String(result?.reply ?? "").trim();
  if (!reply) throw new Error("AI returned an empty reply");
  const corrections = {
    has_error: Boolean(result?.corrections?.has_error),
    original: String(result?.corrections?.original ?? ""),
    corrected: String(result?.corrections?.corrected ?? ""),
    explanation: String(result?.corrections?.explanation ?? ""),
    examples: Array.isArray(result?.corrections?.examples) ? result.corrections.examples.slice(0, 3).map(String) : []
  };
  const ts = now();
  await db.run("INSERT INTO messages (id, conversation_id, user_id, role, content, meta, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [
    uuid(),
    conversationId,
    userId,
    "user",
    message,
    "{}",
    ts
  ]);
  await db.run("INSERT INTO messages (id, conversation_id, user_id, role, content, meta, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [
    uuid(),
    conversationId,
    userId,
    "assistant",
    reply,
    JSON.stringify({
      corrections,
      followUp: String(result?.follow_up_question ?? ""),
      vocabularyTip: String(result?.vocabulary_tip ?? ""),
      mode
    }),
    now()
  ]);
  await db.run("UPDATE conversations SET updated_at = ?, mode = ? WHERE id = ?", [now(), mode, conversationId]);
  await addActivity({ userId, kind: "ai_chat", minutes: 2, xp: 3, meta: { mode } });
  await recordUsage(userId, "ai_chat", mode);
  const unlocked = await checkAchievements(userId);
  res.json({
    conversationId,
    reply,
    corrections,
    followUp: String(result?.follow_up_question ?? ""),
    vocabularyTip: String(result?.vocabulary_tip ?? ""),
    usage: { used: used + 1, limit: dailyLimit },
    unlocked
  });
});
aiRouter.post("/grammar", async (req, res) => {
  const userId = req.user.id;
  const text = String(req.body?.text ?? "").trim();
  if (!text) return res.status(400).json({ error: "invalid_request", message: "Please write or say a sentence first." });
  if (text.length > 1500) return res.status(400).json({ error: "invalid_request", message: "Please keep sentences under 1500 characters." });
  if (!rateLimit(`grammar:${userId}`, 15, 6e4)) return tooMany(res);
  const premium = await isPremium(userId);
  const used = await usageToday(userId, "ai_grammar");
  if (!premium && used >= config.freeLimits.aiMessagesPerDay) {
    return limitReached(res, `The free plan includes ${config.freeLimits.aiMessagesPerDay} AI checks per day. Upgrade to NOVA Premium for more.`);
  }
  const profile = await getProfile(userId);
  const native = LANGUAGE_NAMES[profile?.native_language ?? "English"] ?? "English";
  const result = await aiJson(
    [
      {
        role: "system",
        content: [
          "You are NOVA, an English grammar checker for Indian learners.",
          `Learner level: ${profile?.english_level ?? "Beginner"}. Native language: ${native}.`,
          "Analyse the sentence for tense, articles, prepositions, pronouns, subject-verb agreement, spelling, sentence structure and word order.",
          "Return strict JSON only with this shape:",
          '{"score": number 0-100, "corrected": string, "natural": string, "explanation": string, "issues": [{"type": string, "original": string, "corrected": string, "explanation": string}], "examples": string[]}',
          '"corrected" fixes the mistakes only. "natural" is how a fluent speaker would say the same idea.',
          `Write "explanation" in simple English${native !== "English" ? ` and add a short ${native} hint in brackets` : ""}.`,
          "If the sentence is already correct, return score 100 and an empty issues array."
        ].join("\n")
      },
      { role: "user", content: text }
    ],
    { temperature: 0.2, maxTokens: 900 }
  );
  const issues = Array.isArray(result?.issues) ? result.issues.slice(0, 12) : [];
  const examples = Array.isArray(result?.examples) ? result.examples.slice(0, 4).map(String) : [];
  const corrected = String(result?.corrected ?? text);
  const natural = String(result?.natural ?? corrected);
  const explanation = String(result?.explanation ?? "");
  await db.run(
    "INSERT INTO grammar_feedback (id, user_id, original, corrected, improved, explanation, issues, examples, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [uuid(), userId, text, corrected, natural, explanation, JSON.stringify(issues), JSON.stringify(examples), now()]
  );
  await addActivity({ userId, kind: "grammar", minutes: 2, xp: 4, meta: { issues: issues.length } });
  await recordUsage(userId, "ai_grammar");
  const unlocked = await checkAchievements(userId);
  res.json({
    score: Math.max(0, Math.min(100, Number(result?.score ?? (issues.length ? 60 : 100)))),
    original: text,
    corrected,
    natural,
    explanation,
    issues,
    examples,
    unlocked
  });
});
aiRouter.post("/translate", async (req, res) => {
  const userId = req.user.id;
  const text = String(req.body?.text ?? "").trim();
  const targetLanguage = String(req.body?.targetLanguage ?? "Hindi");
  const sourceLanguage = String(req.body?.sourceLanguage ?? "English");
  if (!text) return res.status(400).json({ error: "invalid_request", message: "Please enter text to translate." });
  if (text.length > 1500) return res.status(400).json({ error: "invalid_request", message: "Please keep text under 1500 characters." });
  if (!rateLimit(`translate:${userId}`, 20, 6e4)) return tooMany(res);
  const premium = await isPremium(userId);
  const used = await usageToday(userId, "ai_translate");
  if (!premium && used >= config.freeLimits.aiMessagesPerDay) {
    return limitReached(res, `The free plan includes ${config.freeLimits.aiMessagesPerDay} translations per day. Upgrade to NOVA Premium for more.`);
  }
  const result = await aiJson(
    [
      {
        role: "system",
        content: [
          `You are a careful translator between ${sourceLanguage} and ${targetLanguage}.`,
          'Return strict JSON only: {"translation": string, "transliteration": string, "notes": string[]}',
          `Translate naturally into ${targetLanguage}, keeping everyday spoken style. "transliteration" is romanised pronunciation for the target text (empty string if not useful).`,
          "Add up to 3 short notes explaining word choice or a phrase worth remembering."
        ].join("\n")
      },
      { role: "user", content: text }
    ],
    { temperature: 0.2, maxTokens: 800 }
  );
  const translation = String(result?.translation ?? "").trim();
  if (!translation) throw new Error("AI returned an empty translation");
  await db.run(
    "INSERT INTO translation_history (id, user_id, source_text, translated_text, source_language, target_language, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    [uuid(), userId, text, translation, sourceLanguage, targetLanguage, now()]
  );
  await addActivity({ userId, kind: "translation", minutes: 1, xp: 2, meta: { targetLanguage } });
  await recordUsage(userId, "ai_translate");
  res.json({
    translation,
    transliteration: String(result?.transliteration ?? ""),
    notes: Array.isArray(result?.notes) ? result.notes.slice(0, 3).map(String) : [],
    sourceLanguage,
    targetLanguage
  });
});
aiRouter.post("/speaking", async (req, res) => {
  const userId = req.user.id;
  const transcript = String(req.body?.transcript ?? "").trim();
  const prompt = String(req.body?.prompt ?? "").trim();
  const scenarioId = String(req.body?.scenarioId ?? "");
  const durationSeconds = Math.max(0, Math.min(3600, Number(req.body?.durationSeconds ?? 0)));
  if (!transcript) return res.status(400).json({ error: "invalid_request", message: "We could not hear any words. Please try speaking again." });
  if (!rateLimit(`speak:${userId}`, 12, 6e4)) return tooMany(res);
  const premium = await isPremium(userId);
  const used = await usageToday(userId, "ai_speaking");
  const limit = premium ? 200 : config.freeLimits.speakingPerDay;
  if (used >= limit) {
    return limitReached(
      res,
      premium ? "You reached today\u2019s speaking limit." : `The free plan includes ${limit} AI speaking evaluations per day. Upgrade to NOVA Premium for more voice practice.`
    );
  }
  const scenario = scenarios.find((s) => s.id === scenarioId);
  const profile = await getProfile(userId);
  const native = LANGUAGE_NAMES[profile?.native_language ?? "English"] ?? "English";
  const result = await aiJson(
    [
      {
        role: "system",
        content: [
          "You are NOVA, an English speaking coach evaluating a spoken answer that was transcribed by speech recognition.",
          `Learner level: ${profile?.english_level ?? "Beginner"}. Native language: ${native}.`,
          "Speech recognition may contain odd spellings; judge meaning and grammar, and do not punish likely transcription artefacts harshly.",
          "Return strict JSON only:",
          '{"score": number 0-100, "strengths": string[], "improvements": string[], "corrections": [{"original": string, "corrected": string, "explanation": string}], "sample_answer": string, "next_step": string}',
          "Give 1-3 strengths, 1-3 improvements, up to 4 corrections, a short model answer and one concrete next step."
        ].join("\n")
      },
      {
        role: "user",
        content: `Speaking task: ${prompt || scenario?.prompt || "Introduce yourself"}
Learner said: "${transcript}"
Duration: ${durationSeconds}s`
      }
    ],
    { temperature: 0.3, maxTokens: 900 }
  );
  const score = Math.max(0, Math.min(100, Number(result?.score ?? 0)));
  const feedback = {
    strengths: Array.isArray(result?.strengths) ? result.strengths.slice(0, 3).map(String) : [],
    improvements: Array.isArray(result?.improvements) ? result.improvements.slice(0, 3).map(String) : [],
    corrections: Array.isArray(result?.corrections) ? result.corrections.slice(0, 4) : [],
    sampleAnswer: String(result?.sample_answer ?? ""),
    nextStep: String(result?.next_step ?? "")
  };
  const sessionId = uuid();
  await db.run(
    "INSERT INTO speaking_sessions (id, user_id, scenario_id, scenario_title, prompt, transcript, feedback, score, duration_seconds, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      sessionId,
      userId,
      scenario?.id ?? null,
      scenario?.title ?? "Free speaking",
      prompt || scenario?.prompt || "",
      transcript,
      JSON.stringify(feedback),
      score,
      Math.round(durationSeconds),
      now()
    ]
  );
  await addActivity({
    userId,
    kind: "speaking",
    minutes: Math.max(1, Math.ceil(durationSeconds / 60)),
    xp: Math.max(6, Math.round(score / 10)),
    meta: { scenario: scenario?.title ?? "Free speaking", score }
  });
  await recordUsage(userId, "ai_speaking", scenario?.id ?? "free");
  const unlocked = await checkAchievements(userId);
  res.json({
    sessionId,
    score,
    ...feedback,
    transcript,
    usage: { used: used + 1, limit },
    unlocked
  });
});
aiRouter.post("/pronunciation", async (req, res) => {
  const userId = req.user.id;
  const target = String(req.body?.target ?? "").trim();
  const transcript = String(req.body?.transcript ?? "").trim();
  const accent = String(req.body?.accent ?? "American");
  if (!target) return res.status(400).json({ error: "invalid_request", message: "Choose a word or sentence to practise." });
  if (!transcript) return res.status(400).json({ error: "invalid_request", message: "No speech was recognised. Please try again, a little closer to the microphone." });
  if (!rateLimit(`pron:${userId}`, 15, 6e4)) return tooMany(res);
  const premium = await isPremium(userId);
  const used = await usageToday(userId, "ai_pronunciation");
  if (!premium && used >= config.freeLimits.speakingPerDay * 2) {
    return limitReached(res, "You reached today\u2019s pronunciation practice limit. Upgrade to NOVA Premium for unlimited drills.");
  }
  const normalise = (value) => value.toLowerCase().replace(/[^a-z0-9'\s]/g, " ").split(/\s+/).filter(Boolean);
  const targetWords = normalise(target);
  const spokenWords = normalise(transcript);
  const spokenSet = new Set(spokenWords);
  const matched = targetWords.filter((w) => spokenSet.has(w));
  const missing = targetWords.filter((w) => !spokenSet.has(w));
  const accuracy = targetWords.length ? Math.round(matched.length / targetWords.length * 100) : 0;
  const profile = await getProfile(userId);
  const native = LANGUAGE_NAMES[profile?.native_language ?? "English"] ?? "English";
  const coaching = await aiJson(
    [
      {
        role: "system",
        content: [
          `You are NOVA, a pronunciation coach for a ${native}-speaking learner of English.`,
          `Target accent: ${accent} English. Learner level: ${profile?.english_level ?? "Beginner"}.`,
          "You receive the practice text and what speech recognition heard. Suggest mouth-position and syllable-stress coaching for the words that were missed or mangled.",
          "Do not claim phonetic precision you cannot measure. Return strict JSON only:",
          '{"tips": string[], "word_tips": [{"word": string, "tip": string}]}'
        ].join("\n")
      },
      { role: "user", content: `Practice text: "${target}"
Recognised: "${transcript}"
Missed words: ${missing.join(", ") || "none"}` }
    ],
    { temperature: 0.3, maxTokens: 700 }
  );
  await addActivity({ userId, kind: "pronunciation", minutes: 2, xp: 3, meta: { accuracy, target } });
  await recordUsage(userId, "ai_pronunciation", accent);
  res.json({
    accuracy,
    matched,
    missing,
    tips: Array.isArray(coaching?.tips) ? coaching.tips.slice(0, 4).map(String) : [],
    wordTips: Array.isArray(coaching?.word_tips) ? coaching.word_tips.slice(0, 5) : [],
    note: "Accuracy is based on the words your browser\u2019s speech recognition returned, not on phoneme-level acoustic analysis.",
    usage: { used: used + 1 }
  });
});
aiRouter.post("/writing", async (req, res) => {
  const userId = req.user.id;
  const prompt = String(req.body?.prompt ?? "").trim();
  const text = String(req.body?.text ?? "").trim();
  if (!prompt) return res.status(400).json({ error: "invalid_request", message: "Choose a writing prompt first." });
  if (text.length < 20) return res.status(400).json({ error: "invalid_request", message: "Please write at least a couple of sentences." });
  if (text.length > 4e3) return res.status(400).json({ error: "invalid_request", message: "Please keep your answer under 4000 characters." });
  if (!rateLimit(`write:${userId}`, 10, 6e4)) return tooMany(res);
  const profile = await getProfile(userId);
  const result = await aiJson(
    [
      {
        role: "system",
        content: [
          "You are NOVA, an English writing coach for Indian learners.",
          `Learner level: ${profile?.english_level ?? "Beginner"}.`,
          "Return strict JSON only:",
          '{"score": number 0-100, "corrected": string, "feedback": string, "strengths": string[], "improvements": string[], "vocabulary": string[]}',
          "Corrected text must preserve the learner\u2019s ideas and voice. Feedback must be encouraging and specific."
        ].join("\n")
      },
      { role: "user", content: `Prompt: ${prompt}

Answer:
${text}` }
    ],
    { temperature: 0.3, maxTokens: 1200 }
  );
  const score = Math.max(0, Math.min(100, Number(result?.score ?? 0)));
  const feedback = {
    corrected: String(result?.corrected ?? ""),
    feedback: String(result?.feedback ?? ""),
    strengths: Array.isArray(result?.strengths) ? result.strengths.slice(0, 4).map(String) : [],
    improvements: Array.isArray(result?.improvements) ? result.improvements.slice(0, 4).map(String) : [],
    vocabulary: Array.isArray(result?.vocabulary) ? result.vocabulary.slice(0, 6).map(String) : []
  };
  const id = uuid();
  await db.run("INSERT INTO writing_submissions (id, user_id, prompt, text, feedback, score, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)", [
    id,
    userId,
    prompt,
    text,
    JSON.stringify(feedback),
    score,
    now()
  ]);
  await addActivity({ userId, kind: "writing", minutes: 5, xp: Math.max(5, Math.round(score / 8)), meta: { prompt } });
  await recordUsage(userId, "ai_writing");
  const unlocked = await checkAchievements(userId);
  res.json({ id, score, ...feedback, unlocked });
});
aiRouter.post("/vocabulary", async (req, res) => {
  const userId = req.user.id;
  const word = String(req.body?.word ?? "").trim();
  if (!word) return res.status(400).json({ error: "invalid_request", message: "Choose a word first." });
  if (!rateLimit(`vocab:${userId}`, 20, 6e4)) return tooMany(res);
  const profile = await getProfile(userId);
  const native = LANGUAGE_NAMES[profile?.native_language ?? "English"] ?? "English";
  const result = await aiJson(
    [
      {
        role: "system",
        content: [
          `You explain English words to a ${native} speaker learning English at ${profile?.english_level ?? "Beginner"} level.`,
          'Return strict JSON only: {"translation": string, "explanation": string, "example_native": string, "usage_tip": string}',
          `"translation" is the ${native} word or short phrase. "explanation" is a simple English definition. "example_native" is one English example sentence plus its ${native} meaning. "usage_tip" is one practical speaking tip.`
        ].join("\n")
      },
      { role: "user", content: word }
    ],
    { temperature: 0.3, maxTokens: 600 }
  );
  await recordUsage(userId, "ai_vocabulary", word);
  res.json({
    word,
    translation: String(result?.translation ?? ""),
    explanation: String(result?.explanation ?? ""),
    exampleNative: String(result?.example_native ?? ""),
    usageTip: String(result?.usage_tip ?? "")
  });
});

// server/routes/admin.ts
import { Router as Router4 } from "express";
var adminRouter = Router4();
adminRouter.use(requireAuth, requireAdmin);
async function logAction(adminId, detail) {
  await db.run("INSERT INTO usage_events (id, user_id, kind, detail, created_at) VALUES (?, ?, ?, ?, ?)", [
    uuid(),
    adminId,
    "admin_action",
    detail,
    now()
  ]);
}
var str = (value, fallback = "") => typeof value === "string" ? value : fallback;
var num = (value, fallback = 0) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};
var boolInt = (value) => value === true || value === 1 || value === "1" || value === "true" ? 1 : 0;
var slugify = (value) => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || `item-${Date.now()}`;
adminRouter.get("/stats", async (_req, res) => {
  const start = /* @__PURE__ */ new Date();
  start.setUTCHours(0, 0, 0, 0);
  const one = async (sql, params = []) => Number((await db.get(sql, params))?.c ?? 0);
  res.json({
    users: await one("SELECT COUNT(*) AS c FROM users WHERE deleted_at IS NULL"),
    admins: await one("SELECT COUNT(*) AS c FROM users WHERE role = 'admin' AND deleted_at IS NULL"),
    premium: await one("SELECT COUNT(DISTINCT user_id) AS c FROM subscriptions WHERE plan != 'free' AND status = 'active'"),
    lessons: await one("SELECT COUNT(*) AS c FROM lessons"),
    vocabulary: await one("SELECT COUNT(*) AS c FROM vocabulary"),
    quizzes: await one("SELECT COUNT(*) AS c FROM quizzes"),
    conversations: await one("SELECT COUNT(*) AS c FROM conversations"),
    messages: await one("SELECT COUNT(*) AS c FROM messages"),
    speakingSessions: await one("SELECT COUNT(*) AS c FROM speaking_sessions"),
    activeToday: await one("SELECT COUNT(DISTINCT user_id) AS c FROM learning_progress WHERE date = ?", [
      (/* @__PURE__ */ new Date()).toISOString().slice(0, 10)
    ]),
    aiCallsToday: await one("SELECT COUNT(*) AS c FROM usage_events WHERE created_at >= ? AND kind LIKE ?", [
      start.toISOString(),
      "ai_%"
    ])
  });
});
adminRouter.get("/users", async (req, res) => {
  const q = str(req.query.q).trim().toLowerCase();
  const params = [];
  let sql = `SELECT u.id, u.email, u.username, u.name, u.role, u.created_at, u.deleted_at,
      p.english_level, p.native_language, p.streak, p.xp,
      (SELECT plan FROM subscriptions s WHERE s.user_id = u.id ORDER BY s.created_at DESC LIMIT 1) AS plan
     FROM users u LEFT JOIN profiles p ON p.user_id = u.id WHERE 1=1`;
  if (q) {
    sql += " AND (LOWER(u.email) LIKE ? OR LOWER(COALESCE(u.username, '')) LIKE ? OR LOWER(COALESCE(u.name, '')) LIKE ?)";
    params.push(`%${q}%`, `%${q}%`, `%${q}%`);
  }
  sql += " ORDER BY u.created_at DESC LIMIT 200";
  const rows = await db.all(sql, params);
  res.json({
    users: rows.map((r) => ({
      id: r.id,
      email: r.email,
      username: r.username,
      name: r.name,
      role: r.role,
      level: r.english_level ?? "\u2014",
      nativeLanguage: r.native_language ?? "\u2014",
      streak: Number(r.streak ?? 0),
      xp: Number(r.xp ?? 0),
      plan: r.plan ?? "free",
      createdAt: r.created_at,
      deleted: Boolean(r.deleted_at)
    }))
  });
});
adminRouter.patch("/users/:id", async (req, res) => {
  const target = await db.get("SELECT id FROM users WHERE id = ?", [req.params.id]);
  if (!target) return res.status(404).json({ error: "not_found", message: "User not found." });
  if (req.body?.role) {
    const role = req.body.role === "admin" ? "admin" : "user";
    await db.run("UPDATE users SET role = ? WHERE id = ?", [role, target.id]);
  }
  if (typeof req.body?.name === "string") {
    await db.run("UPDATE users SET name = ? WHERE id = ?", [req.body.name, target.id]);
    await db.run("UPDATE profiles SET name = ?, updated_at = ? WHERE user_id = ?", [req.body.name, now(), target.id]);
  }
  if (req.body?.plan) {
    const plan = ["free", "premium", "premium_plus"].includes(req.body.plan) ? req.body.plan : "free";
    await db.run("UPDATE subscriptions SET status = ? WHERE user_id = ?", ["cancelled", target.id]);
    await db.run("INSERT INTO subscriptions (id, user_id, plan, status, provider, started_at, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)", [
      uuid(),
      target.id,
      plan,
      "active",
      "manual",
      now(),
      plan === "free" ? null : new Date(Date.now() + 365 * 864e5).toISOString(),
      now()
    ]);
  }
  if (req.body?.restore === true) {
    await db.run("UPDATE users SET deleted_at = NULL WHERE id = ?", [target.id]);
  }
  await logAction(req.user.id, `update user ${target.id}`);
  res.json({ ok: true });
});
adminRouter.delete("/users/:id", async (req, res) => {
  if (req.params.id === req.user.id) {
    return res.status(400).json({ error: "invalid_request", message: "You cannot delete your own admin account." });
  }
  await db.run("UPDATE users SET deleted_at = ? WHERE id = ?", [now(), req.params.id]);
  await db.run("UPDATE subscriptions SET status = ? WHERE user_id = ?", ["cancelled", req.params.id]);
  await logAction(req.user.id, `soft delete user ${req.params.id}`);
  res.json({ ok: true });
});
adminRouter.get("/courses", async (_req, res) => {
  res.json({ courses: await db.all("SELECT * FROM courses ORDER BY order_index ASC") });
});
adminRouter.post("/courses", async (req, res) => {
  const title = str(req.body?.title).trim();
  if (!title) return res.status(400).json({ error: "invalid_request", message: "Course title is required." });
  const id = uuid();
  await db.run(
    "INSERT INTO courses (id, slug, level, title, subtitle, description, icon, order_index, is_premium) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
    [
      id,
      slugify(str(req.body?.slug) || title),
      str(req.body?.level, "Beginner"),
      title,
      str(req.body?.subtitle),
      str(req.body?.description),
      str(req.body?.icon, "\u{1F4D8}"),
      num(req.body?.orderIndex, 0),
      boolInt(req.body?.isPremium)
    ]
  );
  await logAction(req.user.id, `create course ${title}`);
  res.status(201).json({ ok: true, id });
});
adminRouter.get("/lessons", async (_req, res) => {
  const rows = await db.all(
    "SELECT l.*, c.title AS course_title FROM lessons l LEFT JOIN courses c ON c.id = l.course_id ORDER BY l.level, l.order_index"
  );
  res.json({ lessons: rows });
});
adminRouter.post("/lessons", async (req, res) => {
  const title = str(req.body?.title).trim();
  if (!title) return res.status(400).json({ error: "invalid_request", message: "Lesson title is required." });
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
      str(req.body?.type, "lesson"),
      str(req.body?.level, "Beginner"),
      num(req.body?.orderIndex, 99),
      num(req.body?.xp, 10),
      num(req.body?.minutes, 5),
      boolInt(req.body?.isPremium),
      typeof content === "string" ? content : JSON.stringify(content)
    ]
  );
  await logAction(req.user.id, `create lesson ${title}`);
  res.status(201).json({ ok: true, id });
});
adminRouter.patch("/lessons/:id", async (req, res) => {
  const lesson = await db.get("SELECT id FROM lessons WHERE id = ?", [req.params.id]);
  if (!lesson) return res.status(404).json({ error: "not_found", message: "Lesson not found." });
  const fields = [];
  const params = [];
  const map = {
    title: (v) => str(v),
    summary: (v) => str(v),
    level: (v) => str(v, "Beginner"),
    type: (v) => str(v, "lesson"),
    xp: (v) => num(v, 10),
    minutes: (v) => num(v, 5),
    order_index: (v) => num(v, 0),
    is_premium: (v) => boolInt(v),
    content: (v) => typeof v === "string" ? v : JSON.stringify(v)
  };
  for (const [key, coerce] of Object.entries(map)) {
    const bodyKey = key === "order_index" ? "orderIndex" : key === "is_premium" ? "isPremium" : key;
    if (req.body?.[bodyKey] !== void 0) {
      fields.push(`${key} = ?`);
      params.push(coerce(req.body[bodyKey]));
    }
  }
  if (!fields.length) return res.json({ ok: true });
  params.push(req.params.id);
  await db.run(`UPDATE lessons SET ${fields.join(", ")} WHERE id = ?`, params);
  await logAction(req.user.id, `update lesson ${req.params.id}`);
  res.json({ ok: true });
});
adminRouter.delete("/lessons/:id", async (req, res) => {
  await db.run("DELETE FROM quizzes WHERE lesson_id = ?", [req.params.id]);
  await db.run("DELETE FROM lessons WHERE id = ?", [req.params.id]);
  await logAction(req.user.id, `delete lesson ${req.params.id}`);
  res.json({ ok: true });
});
adminRouter.get("/vocabulary", async (req, res) => {
  const q = str(req.query.q).trim().toLowerCase();
  const params = [];
  let sql = "SELECT * FROM vocabulary WHERE 1=1";
  if (q) {
    sql += " AND (LOWER(word) LIKE ? OR LOWER(meaning) LIKE ?)";
    params.push(`%${q}%`, `%${q}%`);
  }
  sql += " ORDER BY day_index ASC LIMIT 300";
  res.json({ vocabulary: await db.all(sql, params) });
});
adminRouter.post("/vocabulary", async (req, res) => {
  const word = str(req.body?.word).trim();
  const meaning = str(req.body?.meaning).trim();
  if (!word || !meaning) return res.status(400).json({ error: "invalid_request", message: "Word and meaning are required." });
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
      str(req.body?.partOfSpeech, "noun"),
      str(req.body?.example),
      JSON.stringify(req.body?.synonyms ?? []),
      JSON.stringify(req.body?.antonyms ?? []),
      str(req.body?.level, "Beginner"),
      num(req.body?.dayIndex, 999)
    ]
  );
  await logAction(req.user.id, `create word ${word}`);
  res.status(201).json({ ok: true, id });
});
adminRouter.patch("/vocabulary/:id", async (req, res) => {
  const fields = [];
  const params = [];
  const map = {
    word: "word",
    meaning: "meaning",
    pronunciation: "pronunciation",
    example: "example",
    level: "level"
  };
  for (const [key, column] of Object.entries(map)) {
    if (req.body?.[key] !== void 0) {
      fields.push(`${column} = ?`);
      params.push(str(req.body[key]));
    }
  }
  for (const [key, column] of [
    ["translations", "translations"],
    ["synonyms", "synonyms"],
    ["antonyms", "antonyms"]
  ]) {
    if (req.body?.[key] !== void 0) {
      fields.push(`${column} = ?`);
      params.push(JSON.stringify(req.body[key]));
    }
  }
  if (!fields.length) return res.json({ ok: true });
  params.push(req.params.id);
  await db.run(`UPDATE vocabulary SET ${fields.join(", ")} WHERE id = ?`, params);
  await logAction(req.user.id, `update word ${req.params.id}`);
  res.json({ ok: true });
});
adminRouter.delete("/vocabulary/:id", async (req, res) => {
  await db.run("DELETE FROM user_vocabulary WHERE vocab_id = ?", [req.params.id]);
  await db.run("DELETE FROM vocabulary WHERE id = ?", [req.params.id]);
  await logAction(req.user.id, `delete word ${req.params.id}`);
  res.json({ ok: true });
});
adminRouter.get("/quizzes", async (_req, res) => {
  res.json({ quizzes: await db.all("SELECT * FROM quizzes ORDER BY title ASC") });
});
adminRouter.post("/quizzes", async (req, res) => {
  const title = str(req.body?.title).trim();
  if (!title) return res.status(400).json({ error: "invalid_request", message: "Quiz title is required." });
  const id = uuid();
  await db.run("INSERT INTO quizzes (id, lesson_id, title, level, questions) VALUES (?, ?, ?, ?, ?)", [
    id,
    str(req.body?.lessonId) || null,
    title,
    str(req.body?.level, "Beginner"),
    JSON.stringify(req.body?.questions ?? [])
  ]);
  await logAction(req.user.id, `create quiz ${title}`);
  res.status(201).json({ ok: true, id });
});
adminRouter.patch("/quizzes/:id", async (req, res) => {
  const fields = [];
  const params = [];
  if (req.body?.title !== void 0) {
    fields.push("title = ?");
    params.push(str(req.body.title));
  }
  if (req.body?.level !== void 0) {
    fields.push("level = ?");
    params.push(str(req.body.level));
  }
  if (req.body?.questions !== void 0) {
    fields.push("questions = ?");
    params.push(JSON.stringify(req.body.questions));
  }
  if (!fields.length) return res.json({ ok: true });
  params.push(req.params.id);
  await db.run(`UPDATE quizzes SET ${fields.join(", ")} WHERE id = ?`, params);
  await logAction(req.user.id, `update quiz ${req.params.id}`);
  res.json({ ok: true });
});
adminRouter.delete("/quizzes/:id", async (req, res) => {
  await db.run("DELETE FROM quizzes WHERE id = ?", [req.params.id]);
  await logAction(req.user.id, `delete quiz ${req.params.id}`);
  res.json({ ok: true });
});
adminRouter.get("/announcements", async (_req, res) => {
  res.json({ announcements: await db.all("SELECT * FROM announcements ORDER BY created_at DESC") });
});
adminRouter.post("/announcements", async (req, res) => {
  const title = str(req.body?.title).trim();
  const body = str(req.body?.body).trim();
  if (!title || !body) return res.status(400).json({ error: "invalid_request", message: "Title and message are required." });
  const id = uuid();
  await db.run("INSERT INTO announcements (id, title, body, audience, active, created_at) VALUES (?, ?, ?, ?, ?, ?)", [
    id,
    title,
    body,
    str(req.body?.audience, "all"),
    boolInt(req.body?.active ?? true),
    now()
  ]);
  await logAction(req.user.id, `create announcement ${title}`);
  res.status(201).json({ ok: true, id });
});
adminRouter.patch("/announcements/:id", async (req, res) => {
  const fields = [];
  const params = [];
  for (const key of ["title", "body", "audience"]) {
    if (req.body?.[key] !== void 0) {
      fields.push(`${key} = ?`);
      params.push(str(req.body[key]));
    }
  }
  if (req.body?.active !== void 0) {
    fields.push("active = ?");
    params.push(boolInt(req.body.active));
  }
  if (!fields.length) return res.json({ ok: true });
  params.push(req.params.id);
  await db.run(`UPDATE announcements SET ${fields.join(", ")} WHERE id = ?`, params);
  res.json({ ok: true });
});
adminRouter.delete("/announcements/:id", async (req, res) => {
  await db.run("DELETE FROM announcements WHERE id = ?", [req.params.id]);
  await logAction(req.user.id, `delete announcement ${req.params.id}`);
  res.json({ ok: true });
});
adminRouter.get("/settings", async (_req, res) => {
  const rows = await db.all("SELECT key, value FROM app_settings ORDER BY key");
  res.json({ settings: Object.fromEntries(rows.map((r) => [r.key, r.value])) });
});
adminRouter.put("/settings", async (req, res) => {
  const key = str(req.body?.key).trim();
  if (!key) return res.status(400).json({ error: "invalid_request", message: "Setting key is required." });
  const value = str(req.body?.value);
  const existing = await db.get("SELECT key FROM app_settings WHERE key = ?", [key]);
  if (existing) {
    await db.run("UPDATE app_settings SET value = ? WHERE key = ?", [value, key]);
  } else {
    await db.run("INSERT INTO app_settings (key, value) VALUES (?, ?)", [key, value]);
  }
  await logAction(req.user.id, `set ${key}`);
  res.json({ ok: true });
});
adminRouter.delete("/settings/:key", async (req, res) => {
  await db.run("DELETE FROM app_settings WHERE key = ?", [req.params.key]);
  res.json({ ok: true });
});
adminRouter.get("/usage", async (_req, res) => {
  const rows = await db.all("SELECT kind, COUNT(*) AS total FROM usage_events GROUP BY kind ORDER BY total DESC LIMIT 30");
  res.json({ usage: rows.map((r) => ({ kind: r.kind, total: Number(r.total) })) });
});

// server/index.ts
var app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(express.json({ limit: "1mb" }));
app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "microphone=(self), camera=(), geolocation=()");
  next();
});
app.get("/api/health", (_req, res) => {
  res.json({ ok: true, status: "healthy", time: (/* @__PURE__ */ new Date()).toISOString(), ai: aiStatus().configured ? "configured" : "not_configured" });
});
app.use("/api/auth", authRouter);
app.use("/api/ai", aiRouter);
app.use("/api/admin", adminRouter);
app.use("/api", learnRouter);
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "not_found", message: "Endpoint not found." });
});
var clientDir = path2.resolve(process.cwd(), "dist/client");
if (fs2.existsSync(clientDir)) {
  app.use(express.static(clientDir, { index: false, maxAge: "1h" }));
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path2.join(clientDir, "index.html"));
  });
}
app.use((err, req, res, _next) => {
  if (err instanceof AIConfigError || err?.code === "ai_not_configured") {
    res.status(503).json({
      error: "ai_not_configured",
      message: "The AI teacher is not connected yet. Add the AI provider key in Settings \u2192 Environment variables, then restart.",
      requiredEnvironment: ["AI_API_KEY", "AI_BASE_URL (optional)", "AI_MODEL (optional)"]
    });
    return;
  }
  if (err?.type === "entity.parse.failed") {
    res.status(400).json({ error: "invalid_json", message: "The request body was not valid JSON." });
    return;
  }
  const status = Number(err?.status) >= 400 && Number(err?.status) < 600 ? Number(err.status) : 500;
  console.error("[api]", req.method, req.originalUrl, "-", err?.message || err);
  res.status(status).json({
    error: status === 500 ? "server_error" : "request_failed",
    message: status === 500 ? "Something went wrong on our side. Please try again in a moment." : String(err?.message || "The request could not be completed.")
  });
});
async function main() {
  await initDatabase();
  await seedIfNeeded(seed);
  const server = app.listen(config.port, "0.0.0.0", () => {
    console.log(`[nova] listening on 0.0.0.0:${config.port} (db: ${config.databaseUrl ? "postgres" : "sqlite"}, ai: ${aiStatus().configured ? "configured" : "not configured"})`);
  });
  const shutdown = () => {
    console.log("[nova] shutting down");
    flushDatabase();
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 3e3);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}
main().catch((err) => {
  console.error("[nova] failed to start:", err);
  process.exit(1);
});
