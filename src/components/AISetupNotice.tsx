import { useEffect, useState } from 'react';
import { api, type ApiError } from '../lib/api';
import { Card } from './ui';

type ProviderInfo = {
  id: string;
  label: string;
  configured: boolean;
  active: boolean;
  model: string | null;
  environment: string[];
  capabilities: string[];
  signupUrl: string;
};

type ProviderResponse = {
  configured: boolean;
  active: string | null;
  chat: ProviderInfo[];
  voice: ProviderInfo[];
};

const FALLBACK_VARS = [
  'OPENAI_API_KEY',
  'GEMINI_API_KEY',
  'ANTHROPIC_API_KEY',
  'GROQ_API_KEY',
  'OPENROUTER_API_KEY',
  'AI_API_KEY + AI_BASE_URL',
];

/**
 * Shown when the AI provider is not configured. NOVA never fabricates tutor answers,
 * so instead of fake output the app explains exactly which keys can be added.
 */
export function AISetupNotice({ error, feature = 'the AI teacher' }: { error?: ApiError | null; feature?: string }) {
  const [providers, setProviders] = useState<ProviderResponse | null>(null);

  useEffect(() => {
    let cancelled = false;
    api<ProviderResponse>('/ai/providers')
      .then((data) => {
        if (!cancelled) setProviders(data);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const env = error?.requiredEnvironment?.length ? error.requiredEnvironment : FALLBACK_VARS;
  const chat = providers?.chat?.filter((p) => p.configured) ?? [];
  const voice = providers?.voice?.filter((p) => p.configured) ?? [];

  return (
    <Card className="space-y-4">
      <div className="flex items-start gap-3">
        <span className="text-2xl">🔑</span>
        <div>
          <h3 className="font-bold text-slate-900 dark:text-white">Connect an AI provider to use {feature}</h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            NOVA never makes up answers. Add any one of the keys below in Settings → Environment variables and the app
            switches on automatically — no code changes needed.
          </p>
        </div>
      </div>

      {chat.length || voice.length ? (
        <div className="rounded-2xl bg-emerald-50 p-3 text-sm text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300">
          <p className="font-semibold">Detected: {providers?.active ?? 'a provider'}</p>
          {chat.length > 1 && <p className="mt-1">Fallbacks ready: {chat.filter((p) => !p.active).map((p) => p.label).join(', ')}</p>}
          {voice.length > 0 && <p className="mt-1">Voice: {voice.map((p) => p.label).join(', ')}</p>}
        </div>
      ) : null}

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
          Supported keys — add any one
        </p>
        <ul className="grid gap-1.5 text-sm text-slate-700 dark:text-slate-300 sm:grid-cols-2">
          {env.map((name) => (
            <li key={name} className="flex items-center gap-2 rounded-xl bg-slate-100/70 px-3 py-2 dark:bg-slate-800/60">
              <code className="font-mono text-xs">{name}</code>
            </li>
          ))}
        </ul>
      </div>

      {providers?.chat?.length ? (
        <details className="rounded-2xl border border-slate-200 p-3 text-sm dark:border-slate-700">
          <summary className="cursor-pointer font-semibold text-slate-800 dark:text-slate-200">
            All {providers.chat.length} supported AI providers
          </summary>
          <ul className="mt-3 space-y-2">
            {providers.chat.map((p) => (
              <li key={p.id} className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium text-slate-800 dark:text-slate-200">
                    {p.label}
                    {p.active ? <span className="ml-2 rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-600 dark:text-emerald-300">active</span> : null}
                  </p>
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">{p.environment.join(' or ')}</p>
                </div>
                <span className={`text-xs ${p.configured ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}`}>
                  {p.configured ? 'ready' : 'not set'}
                </span>
              </li>
            ))}
          </ul>
        </details>
      ) : null}

      <p className="text-xs text-slate-500 dark:text-slate-400">
        Voice: without a speech key NOVA uses your browser's own microphone and voice, which works on Chrome and Edge.
      </p>
    </Card>
  );
}
