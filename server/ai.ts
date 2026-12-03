import { config, aiConfigured } from './config';

export class AIConfigError extends Error {
  code = 'ai_not_configured';
}

export type ChatMessage = { role: 'system' | 'user' | 'assistant'; content: string };

const REQUIRED_ENV = ['AI_API_KEY', 'AI_BASE_URL (optional)', 'AI_MODEL (optional)'];

export function aiStatus() {
  return {
    configured: aiConfigured(),
    provider: aiConfigured() ? new URL(config.ai.baseUrl).host : null,
    model: aiConfigured() ? config.ai.model : null,
    requiredEnvironment: REQUIRED_ENV,
    speechRecognition: 'browser',
    speechSynthesis: 'browser',
  };
}

async function request(messages: ChatMessage[], opts: { json?: boolean; temperature?: number; maxTokens?: number } = {}) {
  if (!aiConfigured()) throw new AIConfigError('AI provider is not configured');

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 60_000);
  try {
    const res = await fetch(`${config.ai.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${config.ai.apiKey}`,
      },
      body: JSON.stringify({
        model: config.ai.model,
        messages,
        temperature: opts.temperature ?? 0.6,
        max_tokens: opts.maxTokens ?? 900,
        ...(opts.json ? { response_format: { type: 'json_object' } } : {}),
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const body = await res.text();
      const detail = body.slice(0, 300);
      const err = new Error(`AI provider returned ${res.status}: ${detail}`) as Error & { status?: number };
      err.status = res.status === 401 || res.status === 403 ? 502 : 502;
      throw err;
    }

    const data: any = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      throw new Error('AI provider returned an empty response');
    }
    return content;
  } finally {
    clearTimeout(timeout);
  }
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
