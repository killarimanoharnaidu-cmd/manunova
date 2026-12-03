/**
 * AI provider registry.
 *
 * Every supported service is described here once. The app auto-detects which
 * providers are configured from environment variables and uses them in the
 * listed priority order, falling back to the next one if a call fails.
 *
 * Nothing here reads or logs a key value outside of the request headers.
 */

const env = (name: string) => (process.env[name] ?? '').trim();
const firstEnv = (...names: string[]) => {
  for (const name of names) {
    const value = env(name);
    if (value) return value;
  }
  return '';
};
const trimSlash = (value: string) => value.replace(/\/+$/, '');

export type ChatKind = 'openai' | 'anthropic' | 'gemini';

export type ChatSpec = {
  id: string;
  label: string;
  kind: ChatKind;
  /** Any one of these variables enables the provider. */
  keys: string[];
  baseUrl: string;
  baseUrlEnv?: string;
  model: string;
  modelEnv?: string;
  jsonMode: boolean;
  signupUrl: string;
  speech?: { stt?: boolean; tts?: boolean };
};

export type ResolvedChat = ChatSpec & { apiKey: string; baseUrl: string; model: string };

export type SpeechKind = 'openai' | 'deepgram' | 'elevenlabs';

export type SpeechSpec = {
  id: string;
  label: string;
  kind: SpeechKind;
  keys: string[];
  baseUrl: string;
  model: string;
  modelEnv?: string;
  voice?: string;
  voiceEnv?: string;
  signupUrl: string;
};

export type ResolvedSpeech = SpeechSpec & { apiKey: string; baseUrl: string; model: string; voice?: string };

/** Priority order matters: the first configured provider is the default. */
export const CHAT_SPECS: ChatSpec[] = [
  {
    id: 'openai',
    label: 'OpenAI',
    kind: 'openai',
    keys: ['OPENAI_API_KEY', 'AI_API_KEY'],
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    modelEnv: 'OPENAI_MODEL',
    jsonMode: true,
    signupUrl: 'https://platform.openai.com/api-keys',
    speech: { stt: true, tts: true },
  },
  {
    id: 'anthropic',
    label: 'Anthropic Claude',
    kind: 'anthropic',
    keys: ['ANTHROPIC_API_KEY', 'CLAUDE_API_KEY'],
    baseUrl: 'https://api.anthropic.com/v1',
    model: 'claude-3-5-haiku-latest',
    modelEnv: 'ANTHROPIC_MODEL',
    jsonMode: false,
    signupUrl: 'https://console.anthropic.com/settings/keys',
  },
  {
    id: 'gemini',
    label: 'Google Gemini',
    kind: 'gemini',
    keys: ['GEMINI_API_KEY', 'GOOGLE_AI_API_KEY', 'GOOGLE_GENERATIVE_AI_API_KEY'],
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    // The "-latest" alias always points at Google's current flash model, so it
    // survives the model retirements that broke earlier fixed names.
    model: 'gemini-flash-latest',
    modelEnv: 'GEMINI_MODEL',
    jsonMode: true,
    signupUrl: 'https://aistudio.google.com/app/apikey',
  },
  {
    id: 'groq',
    label: 'Groq',
    kind: 'openai',
    keys: ['GROQ_API_KEY'],
    baseUrl: 'https://api.groq.com/openai/v1',
    // Groq retires model ids (llama-3.3-70b-versatile now returns 404), so this
    // points at a model the current catalog serves; override with GROQ_MODEL.
    model: 'openai/gpt-oss-120b',
    modelEnv: 'GROQ_MODEL',
    jsonMode: true,
    signupUrl: 'https://console.groq.com/keys',
    speech: { stt: true },
  },
  {
    id: 'openrouter',
    label: 'OpenRouter',
    kind: 'openai',
    keys: ['OPENROUTER_API_KEY'],
    baseUrl: 'https://openrouter.ai/api/v1',
    model: 'openai/gpt-4o-mini',
    modelEnv: 'OPENROUTER_MODEL',
    jsonMode: true,
    signupUrl: 'https://openrouter.ai/keys',
  },
  {
    id: 'deepseek',
    label: 'DeepSeek',
    kind: 'openai',
    keys: ['DEEPSEEK_API_KEY'],
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    modelEnv: 'DEEPSEEK_MODEL',
    jsonMode: true,
    signupUrl: 'https://platform.deepseek.com/api_keys',
  },
  {
    id: 'mistral',
    label: 'Mistral AI',
    kind: 'openai',
    keys: ['MISTRAL_API_KEY'],
    baseUrl: 'https://api.mistral.ai/v1',
    model: 'mistral-small-latest',
    modelEnv: 'MISTRAL_MODEL',
    jsonMode: true,
    signupUrl: 'https://console.mistral.ai/api-keys',
  },
  {
    id: 'xai',
    label: 'xAI Grok',
    kind: 'openai',
    keys: ['XAI_API_KEY', 'GROK_API_KEY'],
    baseUrl: 'https://api.x.ai/v1',
    model: 'grok-2-latest',
    modelEnv: 'XAI_MODEL',
    jsonMode: true,
    signupUrl: 'https://console.x.ai',
  },
  {
    id: 'together',
    label: 'Together AI',
    kind: 'openai',
    keys: ['TOGETHER_API_KEY'],
    baseUrl: 'https://api.together.xyz/v1',
    model: 'meta-llama/Llama-3.3-70B-Instruct-Turbo',
    modelEnv: 'TOGETHER_MODEL',
    jsonMode: true,
    signupUrl: 'https://api.together.ai/settings/api-keys',
    speech: { stt: true },
  },
  {
    id: 'fireworks',
    label: 'Fireworks AI',
    kind: 'openai',
    keys: ['FIREWORKS_API_KEY'],
    baseUrl: 'https://api.fireworks.ai/inference/v1',
    model: 'accounts/fireworks/models/llama-v3p3-70b-instruct',
    modelEnv: 'FIREWORKS_MODEL',
    jsonMode: true,
    signupUrl: 'https://fireworks.ai/account/api-keys',
  },
  {
    id: 'perplexity',
    label: 'Perplexity',
    kind: 'openai',
    keys: ['PERPLEXITY_API_KEY'],
    baseUrl: 'https://api.perplexity.ai',
    model: 'sonar',
    modelEnv: 'PERPLEXITY_MODEL',
    jsonMode: false,
    signupUrl: 'https://www.perplexity.ai/settings/api',
  },
  {
    id: 'cerebras',
    label: 'Cerebras',
    kind: 'openai',
    keys: ['CEREBRAS_API_KEY'],
    baseUrl: 'https://api.cerebras.ai/v1',
    model: 'llama-3.3-70b',
    modelEnv: 'CEREBRAS_MODEL',
    jsonMode: true,
    signupUrl: 'https://cloud.cerebras.ai',
  },
  {
    id: 'deepinfra',
    label: 'DeepInfra',
    kind: 'openai',
    keys: ['DEEPINFRA_API_KEY'],
    baseUrl: 'https://api.deepinfra.com/v1/openai',
    model: 'meta-llama/Llama-3.3-70B-Instruct',
    modelEnv: 'DEEPINFRA_MODEL',
    jsonMode: true,
    signupUrl: 'https://deepinfra.com/dash/api_keys',
    speech: { stt: true },
  },
  {
    id: 'nebius',
    label: 'Nebius AI Studio',
    kind: 'openai',
    keys: ['NEBIUS_API_KEY'],
    baseUrl: 'https://api.studio.nebius.com/v1',
    model: 'meta-llama/Llama-3.3-70B-Instruct',
    modelEnv: 'NEBIUS_MODEL',
    jsonMode: true,
    signupUrl: 'https://studio.nebius.ai',
  },
  {
    id: 'azure',
    label: 'Azure OpenAI',
    kind: 'openai',
    keys: ['AZURE_OPENAI_API_KEY'],
    baseUrl: '',
    baseUrlEnv: 'AZURE_OPENAI_ENDPOINT',
    model: 'gpt-4o-mini',
    modelEnv: 'AZURE_OPENAI_DEPLOYMENT',
    jsonMode: true,
    signupUrl: 'https://portal.azure.com',
  },
  {
    id: 'ollama',
    label: 'Ollama (local)',
    kind: 'openai',
    keys: [],
    baseUrl: 'http://127.0.0.1:11434/v1',
    baseUrlEnv: 'OLLAMA_BASE_URL',
    model: 'llama3.2',
    modelEnv: 'OLLAMA_MODEL',
    jsonMode: false,
    signupUrl: 'https://ollama.com',
  },
  {
    id: 'generic',
    label: 'Custom OpenAI-compatible',
    kind: 'openai',
    keys: ['AI_API_KEY'],
    baseUrl: '',
    baseUrlEnv: 'AI_BASE_URL',
    model: 'gpt-4o-mini',
    modelEnv: 'AI_MODEL',
    jsonMode: true,
    signupUrl: '',
  },
];

export const STT_SPECS: SpeechSpec[] = [
  {
    id: 'openai',
    label: 'OpenAI Whisper',
    kind: 'openai',
    keys: ['OPENAI_API_KEY', 'AI_API_KEY'],
    baseUrl: 'https://api.openai.com/v1',
    model: 'whisper-1',
    modelEnv: 'OPENAI_STT_MODEL',
    signupUrl: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'groq',
    label: 'Groq Whisper',
    kind: 'openai',
    keys: ['GROQ_API_KEY'],
    baseUrl: 'https://api.groq.com/openai/v1',
    model: 'whisper-large-v3-turbo',
    modelEnv: 'GROQ_STT_MODEL',
    signupUrl: 'https://console.groq.com/keys',
  },
  {
    id: 'together',
    label: 'Together Whisper',
    kind: 'openai',
    keys: ['TOGETHER_API_KEY'],
    baseUrl: 'https://api.together.xyz/v1',
    model: 'openai/whisper-large-v3',
    modelEnv: 'TOGETHER_STT_MODEL',
    signupUrl: 'https://api.together.ai/settings/api-keys',
  },
  {
    id: 'deepinfra',
    label: 'DeepInfra Whisper',
    kind: 'openai',
    keys: ['DEEPINFRA_API_KEY'],
    baseUrl: 'https://api.deepinfra.com/v1/openai',
    model: 'openai/whisper-large-v3',
    modelEnv: 'DEEPINFRA_STT_MODEL',
    signupUrl: 'https://deepinfra.com/dash/api_keys',
  },
  {
    id: 'deepgram',
    label: 'Deepgram',
    kind: 'deepgram',
    keys: ['DEEPGRAM_API_KEY'],
    baseUrl: 'https://api.deepgram.com/v1',
    model: 'nova-3',
    modelEnv: 'DEEPGRAM_STT_MODEL',
    signupUrl: 'https://console.deepgram.com',
  },
  {
    id: 'elevenlabs',
    label: 'ElevenLabs Scribe',
    kind: 'elevenlabs',
    keys: ['ELEVENLABS_API_KEY', 'XI_API_KEY'],
    baseUrl: 'https://api.elevenlabs.io/v1',
    model: 'scribe_v1',
    modelEnv: 'ELEVENLABS_STT_MODEL',
    signupUrl: 'https://elevenlabs.io/app/settings/api-keys',
  },
];

export const TTS_SPECS: SpeechSpec[] = [
  {
    id: 'openai',
    label: 'OpenAI TTS',
    kind: 'openai',
    keys: ['OPENAI_API_KEY', 'AI_API_KEY'],
    baseUrl: 'https://api.openai.com/v1',
    model: 'tts-1',
    modelEnv: 'OPENAI_TTS_MODEL',
    voice: 'alloy',
    voiceEnv: 'OPENAI_TTS_VOICE',
    signupUrl: 'https://platform.openai.com/api-keys',
  },
  {
    id: 'elevenlabs',
    label: 'ElevenLabs',
    kind: 'elevenlabs',
    keys: ['ELEVENLABS_API_KEY', 'XI_API_KEY'],
    baseUrl: 'https://api.elevenlabs.io/v1',
    model: 'eleven_multilingual_v2',
    modelEnv: 'ELEVENLABS_TTS_MODEL',
    voice: '21m00Tcm4TlvDq8ikWAM',
    voiceEnv: 'ELEVENLABS_VOICE_ID',
    signupUrl: 'https://elevenlabs.io/app/settings/api-keys',
  },
  {
    id: 'deepgram',
    label: 'Deepgram Aura',
    kind: 'deepgram',
    keys: ['DEEPGRAM_API_KEY'],
    baseUrl: 'https://api.deepgram.com/v1',
    model: 'aura-asteria-en',
    modelEnv: 'DEEPGRAM_TTS_MODEL',
    signupUrl: 'https://console.deepgram.com',
  },
];

/**
 * AI_BASE_URL lets a user point AI_API_KEY at any OpenAI-compatible gateway.
 * When it is set to a non-OpenAI host, the "generic" provider takes over and
 * the built-in OpenAI entry steps aside so the same key is not used twice.
 */
function customBaseInfo() {
  const baseUrl = trimSlash(env('AI_BASE_URL'));
  const isOpenAI = !baseUrl || /(^|\/\/)api\.openai\.com(\/|$)/.test(baseUrl);
  return { baseUrl, isOpenAI };
}

export function resolveChatProviders(): ResolvedChat[] {
  const { baseUrl: customBase, isOpenAI } = customBaseInfo();
  const resolved: ResolvedChat[] = [];

  for (const spec of CHAT_SPECS) {
    if (spec.id === 'openai' && !isOpenAI) continue;
    if (spec.id === 'generic' && isOpenAI) continue;

    const apiKey = spec.keys.length ? firstEnv(...spec.keys) : '';
    if (spec.keys.length && !apiKey) continue;

    let baseUrl = spec.baseUrlEnv ? trimSlash(env(spec.baseUrlEnv) || spec.baseUrl) : trimSlash(spec.baseUrl);
    if (spec.id === 'openai' && customBase) baseUrl = customBase;
    if (spec.id === 'generic' && !baseUrl) continue;
    if (spec.id === 'azure' && !baseUrl) continue;
    if (spec.id === 'ollama' && !env('OLLAMA_BASE_URL') && env('ENABLE_OLLAMA') !== 'true') continue;

    const model = (spec.modelEnv ? env(spec.modelEnv) : '') || (spec.id === 'openai' ? env('AI_MODEL') : '') || spec.model;
    resolved.push({ ...spec, apiKey, baseUrl, model });
  }

  return resolved;
}

export function resolveSttProviders(): ResolvedSpeech[] {
  const { isOpenAI } = customBaseInfo();
  const resolved: ResolvedSpeech[] = [];

  for (const spec of STT_SPECS) {
    // Whisper only works against an OpenAI-compatible audio endpoint.
    if (spec.id === 'openai' && !isOpenAI) continue;
    const apiKey = firstEnv(...spec.keys);
    if (!apiKey) continue;
    resolved.push({
      ...spec,
      apiKey,
      baseUrl: trimSlash(spec.baseUrl),
      model: (spec.modelEnv ? env(spec.modelEnv) : '') || spec.model,
    });
  }

  return resolved;
}

export function resolveTtsProviders(): ResolvedSpeech[] {
  const { isOpenAI } = customBaseInfo();
  const resolved: ResolvedSpeech[] = [];

  for (const spec of TTS_SPECS) {
    if (spec.id === 'openai' && !isOpenAI) continue;
    const apiKey = firstEnv(...spec.keys);
    if (!apiKey) continue;
    resolved.push({
      ...spec,
      apiKey,
      baseUrl: trimSlash(spec.baseUrl),
      model: (spec.modelEnv ? env(spec.modelEnv) : '') || spec.model,
      voice: (spec.voiceEnv ? env(spec.voiceEnv) : '') || spec.voice,
    });
  }

  return resolved;
}

export type ProviderInfo = {
  id: string;
  label: string;
  configured: boolean;
  active: boolean;
  model: string | null;
  environment: string[];
  capabilities: string[];
  signupUrl: string;
};

export function providerCatalog() {
  const chat = resolveChatProviders();
  const stt = resolveSttProviders();
  const tts = resolveTtsProviders();
  const activeChat = chat[0]?.id ?? null;

  const chatInfos: ProviderInfo[] = CHAT_SPECS.map((spec) => {
    const live = chat.find((p) => p.id === spec.id);
    const capabilities = ['chat'];
    if (spec.speech?.stt) capabilities.push('speech-to-text');
    if (spec.speech?.tts) capabilities.push('text-to-speech');
    return {
      id: spec.id,
      label: spec.label,
      configured: Boolean(live),
      active: spec.id === activeChat,
      model: live?.model ?? null,
      environment: spec.keys.length ? spec.keys : [spec.baseUrlEnv ?? ''],
      capabilities,
      signupUrl: spec.signupUrl,
    };
  });

  const speechInfos: ProviderInfo[] = [
    ...STT_SPECS.map((spec) => ({
      id: `${spec.id}-stt`,
      label: spec.label,
      configured: stt.some((p) => p.id === spec.id),
      active: stt[0]?.id === spec.id,
      model: stt.find((p) => p.id === spec.id)?.model ?? null,
      environment: spec.keys,
      capabilities: ['speech-to-text'],
      signupUrl: spec.signupUrl,
    })),
    ...TTS_SPECS.map((spec) => ({
      id: `${spec.id}-tts`,
      label: spec.label,
      configured: tts.some((p) => p.id === spec.id),
      active: tts[0]?.id === spec.id,
      model: tts.find((p) => p.id === spec.id)?.model ?? null,
      environment: spec.keys,
      capabilities: ['text-to-speech'],
      signupUrl: spec.signupUrl,
    })),
  ];

  return { chat: chatInfos, speech: speechInfos };
}

/** The short list shown in the setup notice. */
export const QUICK_ENV_LIST = [
  'OPENAI_API_KEY',
  'GEMINI_API_KEY',
  'ANTHROPIC_API_KEY',
  'GROQ_API_KEY',
  'OPENROUTER_API_KEY',
  'AI_API_KEY + AI_BASE_URL',
];
