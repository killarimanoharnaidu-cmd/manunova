import { Link } from 'react-router-dom';
import type { ApiError } from '../lib/api';
import { Card } from './ui';

/**
 * Shown when the AI provider is not configured. NOVA never fabricates tutor answers,
 * so instead of fake output the app explains exactly what to configure.
 */
export default function AISetupNotice({ error, feature = 'the AI teacher' }: { error?: ApiError | null; feature?: string }) {
  const env = error?.requiredEnvironment?.length ? error.requiredEnvironment : ['AI_API_KEY', 'AI_BASE_URL (optional)', 'AI_MODEL (optional)'];
  return (
    <Card className="border-amber-300/60 bg-amber-50/70 dark:border-amber-400/30 dark:bg-amber-400/10">
      <div className="flex items-start gap-3">
        <span className="text-2xl">🔌</span>
        <div className="min-w-0">
          <h3 className="font-display text-base font-bold">Connect an AI provider to use {feature}</h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            {error?.message ??
              'NOVA is built to answer with a real language model. Add your provider credentials and this screen starts working — no simulated answers are shown.'}
          </p>
          <ul className="mt-3 space-y-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
            {env.map((name) => (
              <li key={name} className="rounded-lg bg-white/70 px-2 py-1 font-mono dark:bg-white/10">
                {name}
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Add them in Settings → Environment variables, then restart the app. Any OpenAI-compatible endpoint works
            (<span className="font-mono">AI_BASE_URL</span> + <span className="font-mono">AI_MODEL</span>).
          </p>
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Everything else — lessons, vocabulary, quizzes, listening, reading and progress — works without AI.{' '}
            <Link to="/app/lessons" className="font-semibold text-brand-600 dark:text-brand-300">
              Continue learning →
            </Link>
          </p>
        </div>
      </div>
    </Card>
  );
}
