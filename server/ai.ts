import {
  QUICK_ENV_LIST,
  providerCatalog,
  resolveChatProviders,
  resolveSttProviders,
  resolveTtsProviders,
  type ResolvedChat,
  type ResolvedSpeech,
} from './providers';

export class AIConfigError extends Error {
  code = 'ai_not_configured';
  constructor(message = 'AI provider is not configured') {
    super(message);
    this.name = 'AIConfigError';
  }
}

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

export type AIStatus = {
  configured: boolean;
  provider: string | null;
  providerId: string | null;
  model: string | null;
  fallbacks: string[];
  speechRecognition: string;
  speechRecognitionMode: 'server' | 'browser';
  speechSynthesis: string;
  speechSynthesisMode: 'server' | 'browser';
  requiredEnvironment: string[];
  providers: ReturnType<typeof providerCatalog>;
};

export function aiStatus(): AIStatus {
  const chat = resolveChatProviders();
  const stt = resolveSttProviders();
  const tts = resolveTtsProviders();

  return {
    configured: chat.length > 0,
    provider: chat[0]?.label ?? null,
    providerId: chat[0]?.id ?? null,
    model: chat[0]?.model ?? null,
    fallbacks: chat.slice(1).map((p) => p.label),
    speechRecognition: stt[0]?.label ?? 'Browser speech recognition',
    speechRecognitionMode: stt.length ? 'server' : 'browser',
    speechSynthesis: tts[0]?.label ?? 'Browser speech synthesis',
    speechSynthesisMode: tts.length ? 'server' : 'browser',
    requiredEnvironment: QUICK_ENV_LIST,
    providers: providerCatalog(),
  };
}

export function aiConfiguredAny() {
  return resolveChatProviders().length > 0;
}

/** Thrown when a provider answers with an auth/quota problem so the UI can say so. */
export class AIProviderError extends Error {
  status = 502;
  providerId: string;
  providerLabel: string;
  upstreamStatus: number;
  constructor(provider: { id: string; label: string }, upstreamStatus: number, detail: string) {
    super(`${provider.label} returned ${upstreamStatus}: ${detail}`);
    this.name = 'AIProviderError';
    this.providerId = provider.id;
    this.providerLabel = provider.label;
    this.upstreamStatus = upstreamStatus;
  }
}

function withTimeout(ms: number) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, done: () => clearTimeout(timer) };
}

function sanitize(detail: string) {
  return detail.replace(/sk-[A-Za-z0-9_-]+/g, 'sk-***').replace(/[A-Za-z0-9_-]{32,}/g, '***').slice(0, 240);
}

async function readError(res: Response) {
  const text = await res.text().catch(() => '');
  return sanitize(text || res.statusText);
}

// ------------------------------------------------------------------ chat calls

async function callOpenAI(provider: ResolvedChat, messages: ChatMessage[], opts: CallOpts) {
  const isAzure = provider.id === 'azure';
  const url = isAzure
    ? `${provider.baseUrl}/openai/deployments/${encodeURIComponent(provider.model)}/chat/completions?api-version=${process.env.AZURE_OPENAI_API_VERSION || '2024-08-01-preview'}`
    : `${provider.baseUrl}/chat/completions`;

  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (isAzure) headers['api-key'] = provider.apiKey;
  else headers.authorization = `Bearer ${provider.apiKey}`;
  if (provider.id === 'openrouter') {
    headers['HTTP-Referer'] = process.env.APP_PUBLIC_URL || 'https://novaenglish.ai';
    headers['X-Title'] = 'NOVA English AI';
  }

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: provider.model,
      messages,
      temperature: opts.temperature ?? 0.6,
      max_tokens: opts.maxTokens ?? 900,
      ...(opts.json && provider.jsonMode ? { response_format: { type: 'json_object' } } : {}),
    }),
    signal: opts.signal,
  });

  if (!res.ok) throw new AIProviderError(provider, res.status, await readError(res));

  const data: any = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) throw new AIProviderError(provider, 502, 'empty response');
  return content;
}

async function callAnthropic(provider: ResolvedChat, messages: ChatMessage[], opts: CallOpts) {
  const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
  const rest = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: m.content }));

  const res = await fetch(`${provider.baseUrl}/messages`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': provider.apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: provider.model,
      max_tokens: opts.maxTokens ?? 900,
      temperature: opts.temperature ?? 0.6,
      ...(system ? { system } : {}),
      messages: rest.length ? rest : [{ role: 'user', content: 'Hello' }],
    }),
    signal: opts.signal,
  });

  if (!res.ok) throw new AIProviderError(provider, res.status, await readError(res));

  const data: any = await res.json();
  const content = Array.isArray(data?.content)
    ? data.content.filter((part: any) => part?.type === 'text').map((part: any) => part.text).join('')
    : '';
  if (!content.trim()) throw new AIProviderError(provider, 502, 'empty response');
  return content;
}

async function callGemini(provider: ResolvedChat, messages: ChatMessage[], opts: CallOpts) {
  const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n');
  const contents = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({ role: m.role === 'assistant' ? 'model' : 'user', parts: [{ text: m.content }] }));

  const envModels = String(process.env.GEMINI_FALLBACK_MODELS ?? '')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);

  const baseContents: any[] = contents.length ? contents : [{ role: 'user', parts: [{ text: 'Hello' }] }];

  // Some Gemini models reject systemInstruction (400 "Developer instruction is
  // not enabled"), so the teacher persona can be folded into the first turn.
  const buildBody = (useSystemInstruction: boolean, json: boolean) => {
    const bodyContents =
      !useSystemInstruction && system
        ? baseContents.map((c, i) =>
            i === 0 ? { role: c.role, parts: [{ text: `${system}\n\n${c.parts?.[0]?.text ?? ''}` }] } : c,
          )
        : baseContents;
    return JSON.stringify({
      ...(useSystemInstruction && system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      contents: bodyContents,
      generationConfig: {
        temperature: opts.temperature ?? 0.6,
        maxOutputTokens: opts.maxTokens ?? 900,
        ...(json && provider.jsonMode ? { responseMimeType: 'application/json' } : {}),
      },
    });
  };

  let lastError: AIProviderError | undefined;

  // Google retires model names (404) and briefly overloads them (503), so a
  // single model is not reliable: try the configured name, then any fallbacks,
  // then whatever models this key may actually use.
  const attempt = async (
    model: string,
    useSystemInstruction = true,
    json = true,
  ): Promise<string | null> => {
    // A hung or overloaded model must not hold the request open long enough for
    // the hosting gateway to give up with a bare 504: bound every attempt.
    const attemptTimeout = withTimeout(7_000);
    const anySignal = (AbortSignal as any).any as ((s: AbortSignal[]) => AbortSignal) | undefined;
    const signal = opts.signal
      ? anySignal
        ? anySignal([opts.signal, attemptTimeout.signal])
        : opts.signal
      : attemptTimeout.signal;

    let res: Response;
    try {
      res = await fetch(
        `${provider.baseUrl}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(provider.apiKey)}`,
        {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: buildBody(useSystemInstruction, json),
          signal,
        },
      );
    } catch (error) {
      attemptTimeout.done();
      if (opts.signal?.aborted) throw error;
      lastError = new AIProviderError(provider, 503, `no response within 7s (${model})`);
      return null;
    }
    attemptTimeout.done();

    if (res.ok) {
      const data: any = await res.json();
      const content = Array.isArray(data?.candidates?.[0]?.content?.parts)
        ? data.candidates[0].content.parts.map((p: any) => p?.text ?? '').join('')
        : '';
      if (content.trim()) return content;
      lastError = new AIProviderError(provider, 502, 'empty response');
      return null;
    }

    const status = res.status;
    const detail = await readError(res);
    lastError = new AIProviderError(provider, status, detail);

    if (status === 429) {
      // The free tier is a per-project daily quota, so fanning out across more
      // models only burns the remaining allowance. Stop and explain instead.
      const wait = (detail.match(/retry in ([0-9hms.]+)/i) ?? [])[1];
      // readError() truncates Google's detail, so match the wording that survives
      // truncation ("You exceeded your current quota ... billing details").
      const daily = /quota|billing|per day|RESOURCE_EXHAUSTED|free_tier/i.test(detail);
      throw new AIProviderError(
        provider,
        429,
        daily
          ? `daily free-tier limit reached${wait ? ` (resets in ${wait})` : ''} — enable billing in Google AI Studio, use a key from another project, or add a second provider key such as OPENROUTER_API_KEY`
          : 'rate limit reached — please try again in a moment',
      );
    }

    if (status === 400) {
      // This model may refuse a system prompt or a JSON response mode.
      if (useSystemInstruction && system && /instruction/i.test(detail)) {
        return attempt(model, false, json);
      }
      if (json && provider.jsonMode && /(response_?mime|json)/i.test(detail)) {
        return attempt(model, useSystemInstruction, false);
      }
      return null;
    }
    // 404 = retired model, 5xx = overloaded: another model may work.
    if (status === 404 || status >= 500) return null;
    throw lastError;
  };

  const deadline = Date.now() + 15_000;
  const tried = new Set<string>();
  for (const model of [provider.model, ...envModels].filter(Boolean).slice(0, 2)) {
    if (tried.has(model) || Date.now() > deadline) break;
    tried.add(model);
    const reply = await attempt(model);
    if (reply) return reply;
  }

  // Configured names failed: use the models this key is actually allowed to call.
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
      'every available model is at capacity right now — please try again in a minute',
    );
  }
  throw lastError ?? new AIProviderError(provider, 502, 'no model available');
}

let geminiModelCache: string[] | null = null;

/** Ask Gemini which models this key may use, best flash models first. */
async function discoverGeminiModels(provider: ResolvedChat): Promise<string[]> {
  if (geminiModelCache) return geminiModelCache;
  try {
    const res = await fetch(`${provider.baseUrl}/models?key=${encodeURIComponent(provider.apiKey)}`);
    if (!res.ok) return [];
    const data: any = await res.json();
    const rank = (name: string) => {
      const version = Number((name.match(/(\d+(?:\.\d+)?)/) ?? [])[1] ?? 0);
      return (/flash/i.test(name) ? 100 : 0) + version + (/lite/i.test(name) ? -5 : 0);
    };
    geminiModelCache = (data?.models ?? [])
      .filter((m: any) => (m?.supportedGenerationMethods ?? []).includes('generateContent'))
      .map((m: any) => String(m?.name ?? '').replace(/^models\//, ''))
      .filter(Boolean)
      .sort((a: string, b: string) => rank(b) - rank(a));
    return geminiModelCache ?? [];
  } catch {
    return [];
  }
}

type CallOpts = { json?: boolean; temperature?: number; maxTokens?: number; signal?: AbortSignal };

async function callProvider(provider: ResolvedChat, messages: ChatMessage[], opts: CallOpts) {
  if (provider.kind === 'anthropic') return callAnthropic(provider, messages, opts);
  if (provider.kind === 'gemini') return callGemini(provider, messages, opts);
  return callOpenAI(provider, messages, opts);
}

/**
 * Try each configured chat provider in priority order. The first success wins;
 * a failing provider is skipped so one bad key never breaks the tutor.
 */
async function request(messages: ChatMessage[], opts: CallOpts = {}) {
  const providers = resolveChatProviders();
  if (!providers.length) throw new AIConfigError();

  const failures: string[] = [];
  let lastProviderError: AIProviderError | undefined;
  for (const provider of providers) {
    const timeout = withTimeout(60_000);
    try {
      const text = await callProvider(provider, messages, { ...opts, signal: timeout.signal });
      if (providers.length > 1 && provider !== providers[0]) {
        console.warn(`ai: fell back to ${provider.label}`);
      }
      return text;
    } catch (error) {
      if (error instanceof AIProviderError) lastProviderError = error;
      const detail = error instanceof Error ? error.message : 'unknown error';
      failures.push(`${provider.label}: ${detail}`);
      console.warn(`ai: ${provider.label} failed — ${detail}`);
    } finally {
      timeout.done();
    }
  }

  // A quota or rate-limit answer is something the owner has to fix (billing or
  // another key). Report it as 429 with the real reason instead of burying it
  // in a generic 502 that the gateway replaces with a bare error page.
  if (lastProviderError && lastProviderError.upstreamStatus === 429) {
    const quota = new Error(lastProviderError.message) as Error & { status?: number; code?: string };
    quota.status = 429;
    quota.code = 'ai_quota_exceeded';
    throw quota;
  }

  const err = new Error(`Every configured AI provider failed. ${failures.join(' | ')}`) as Error & { status?: number };
  err.status = 502;
  throw err;
}

export async function aiText(messages: ChatMessage[], opts: { temperature?: number; maxTokens?: number } = {}) {
  return request(messages, opts);
}

export function parseJson<T>(raw: string): T {
  const cleaned = raw
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start >= 0 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1)) as T;
    }
    throw new Error('AI response was not valid JSON');
  }
}

export async function aiJson<T>(messages: ChatMessage[], opts: { temperature?: number; maxTokens?: number } = {}): Promise<T> {
  const raw = await request(messages, { ...opts, json: true });
  try {
    return parseJson<T>(raw);
  } catch {
    // One repair attempt, then fail loudly rather than inventing a result.
    const repaired = await request(
      [...messages, { role: 'assistant', content: raw }, { role: 'user', content: 'Return the same answer as strict JSON only. No markdown.' }],
      { ...opts, json: true },
    );
    return parseJson<T>(repaired);
  }
}

// ------------------------------------------------------- speech-to-text (STT)

export type TranscriptionResult = { text: string; provider: string; model: string };

async function transcribeWith(provider: ResolvedSpeech, audio: Buffer, mime: string, language?: string) {
  const timeout = withTimeout(60_000);
  try {
    if (provider.kind === 'deepgram') {
      const params = new URLSearchParams({ model: provider.model, smart_format: 'true', punctuate: 'true' });
      if (language) params.set('language', language);
      const res = await fetch(`${provider.baseUrl}/listen?${params.toString()}`, {
        method: 'POST',
        headers: { authorization: `Token ${provider.apiKey}`, 'content-type': mime || 'audio/webm' },
        body: new Uint8Array(audio),
        signal: timeout.signal,
      });
      if (!res.ok) throw new AIProviderError(provider, res.status, await readError(res));
      const data: any = await res.json();
      const text = data?.results?.channels?.[0]?.alternatives?.[0]?.transcript ?? '';
      return String(text);
    }

    const form = new FormData();
    form.append('file', new Blob([new Uint8Array(audio)], { type: mime || 'audio/webm' }), 'speech.webm');
    form.append('model', provider.model);
    if (language) form.append('language', language.split('-')[0]);

    const url = provider.kind === 'elevenlabs' ? `${provider.baseUrl}/speech-to-text` : `${provider.baseUrl}/audio/transcriptions`;
    const headers: Record<string, string> =
      provider.kind === 'elevenlabs' ? { 'xi-api-key': provider.apiKey } : { authorization: `Bearer ${provider.apiKey}` };
    if (provider.kind === 'elevenlabs') form.append('model_id', provider.model);

    const res = await fetch(url, { method: 'POST', headers, body: form, signal: timeout.signal });
    if (!res.ok) throw new AIProviderError(provider, res.status, await readError(res));

    const data: any = await res.json();
    const text = provider.kind === 'elevenlabs' ? data?.text : data?.text;
    return typeof text === 'string' ? text : '';
  } finally {
    timeout.done();
  }
}

/** Server-side speech recognition. Returns null when no STT provider is configured. */
export async function transcribeAudio(
  audio: Buffer,
  mime: string,
  language?: string,
): Promise<TranscriptionResult | null> {
  const providers = resolveSttProviders();
  if (!providers.length) return null;

  const failures: string[] = [];
  for (const provider of providers) {
    try {
      const text = (await transcribeWith(provider, audio, mime, language)).trim();
      if (text) return { text, provider: provider.label, model: provider.model };
      failures.push(`${provider.label}: empty transcript`);
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'unknown error';
      failures.push(`${provider.label}: ${detail}`);
      console.warn(`stt: ${provider.label} failed — ${detail}`);
    }
  }

  throw new Error(`Speech recognition failed. ${failures.join(' | ')}`);
}

// ------------------------------------------------------- text-to-speech (TTS)

export type SpeechResult = { audio: Buffer; mime: string; provider: string; model: string };

async function synthesizeWith(provider: ResolvedSpeech, text: string, speed: number) {
  const timeout = withTimeout(60_000);
  try {
    if (provider.kind === 'elevenlabs') {
      const res = await fetch(`${provider.baseUrl}/text-to-speech/${provider.voice}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': provider.apiKey, 'content-type': 'application/json', accept: 'audio/mpeg' },
        body: JSON.stringify({
          text,
          model_id: provider.model,
          voice_settings: { stability: 0.5, similarity_boost: 0.75 },
        }),
        signal: timeout.signal,
      });
      if (!res.ok) throw new AIProviderError(provider, res.status, await readError(res));
      return Buffer.from(await res.arrayBuffer());
    }

    if (provider.kind === 'deepgram') {
      const res = await fetch(`${provider.baseUrl}/speak?model=${encodeURIComponent(provider.model)}`, {
        method: 'POST',
        headers: { authorization: `Token ${provider.apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({ text }),
        signal: timeout.signal,
      });
      if (!res.ok) throw new AIProviderError(provider, res.status, await readError(res));
      return Buffer.from(await res.arrayBuffer());
    }

    const res = await fetch(`${provider.baseUrl}/audio/speech`, {
      method: 'POST',
      headers: { authorization: `Bearer ${provider.apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: provider.model,
        voice: provider.voice,
        input: text,
        response_format: 'mp3',
        ...(speed && speed !== 1 ? { speed } : {}),
      }),
      signal: timeout.signal,
    });
    if (!res.ok) throw new AIProviderError(provider, res.status, await readError(res));
    return Buffer.from(await res.arrayBuffer());
  } finally {
    timeout.done();
  }
}

/** Server-side voice synthesis. Returns null when no TTS provider is configured. */
export async function synthesizeSpeech(text: string, speed = 1): Promise<SpeechResult | null> {
  const providers = resolveTtsProviders();
  if (!providers.length) return null;

  const clean = text.replace(/[*_`#]/g, '').slice(0, 4000).trim();
  if (!clean) throw new Error('Nothing to speak');

  const failures: string[] = [];
  for (const provider of providers) {
    try {
      const audio = await synthesizeWith(provider, clean, speed);
      if (audio.length > 0) return { audio, mime: 'audio/mpeg', provider: provider.label, model: provider.model };
      failures.push(`${provider.label}: empty audio`);
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'unknown error';
      failures.push(`${provider.label}: ${detail}`);
      console.warn(`tts: ${provider.label} failed — ${detail}`);
    }
  }

  throw new Error(`Voice synthesis failed. ${failures.join(' | ')}`);
}

export const LANGUAGE_NAMES: Record<string, string> = {
  Telugu: 'Telugu',
  Hindi: 'Hindi',
  Tamil: 'Tamil',
  Kannada: 'Kannada',
  Malayalam: 'Malayalam',
  English: 'English',
};

export const MODE_STYLE: Record<string, string> = {
  friendly_teacher:
    'You are a warm English teacher. Encourage the learner, keep sentences short, and ask one question at a time.',
  speaking_partner:
    'You are a friendly speaking partner. Keep the conversation natural and flowing, like a real chat with a friend.',
  grammar_teacher:
    'You are a precise grammar teacher. Focus on accuracy, explain the rule briefly and give a corrected sentence.',
  interview_coach:
    'You are a professional interview coach for Indian students. Ask realistic interview questions and evaluate answers with the STAR method.',
};

export function systemPrompt(opts: {
  mode?: string;
  level?: string;
  nativeLanguage?: string;
  explanationMode?: 'english_only' | 'native_support';
  name?: string;
}) {
  const mode = MODE_STYLE[opts.mode ?? 'friendly_teacher'] ?? MODE_STYLE.friendly_teacher;
  const native = LANGUAGE_NAMES[opts.nativeLanguage ?? 'English'] ?? 'English';
  const explain =
    opts.explanationMode === 'english_only' || native === 'English'
      ? 'Explain everything in simple English.'
      : `You may use short ${native} explanations in brackets when the learner seems confused, but the main reply must be English.`;

  return [
    'You are NOVA, the AI English teacher inside the NOVA ENGLISH AI app.',
    mode,
    `The learner's English level is ${opts.level ?? 'Beginner'}. Match your vocabulary and sentence length to that level.`,
    `The learner's native language is ${native}. ${explain}`,
    opts.name ? `The learner's name is ${opts.name}. Use it occasionally, naturally.` : '',
    'Never invent facts about the learner. Be encouraging but honest about mistakes.',
    'When the learner writes English, detect grammar, article, preposition, tense, word order, spelling and vocabulary mistakes.',
    'Reply ONLY with a JSON object using this exact shape:',
    '{"reply": string, "corrections": {"has_error": boolean, "original": string, "corrected": string, "explanation": string, "examples": string[]}, "follow_up_question": string, "vocabulary_tip": string}',
    'If the learner made no mistake, set has_error to false and use empty strings in corrected/explanation.',
    'Keep "reply" under 90 words so text-to-speech stays comfortable.',
  ]
    .filter(Boolean)
    .join('\n');
}
