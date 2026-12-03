import { useEffect, useMemo, useState } from 'react';
import { api, ApiError, errorMessage } from '../lib/api';
import type { WritingPrompt } from '../lib/types';
import { Badge, Button, Card, EmptyState, ScoreRing, Spinner } from '../components/ui';
import { AISetupNotice } from '../components/AISetupNotice';

type Feedback = {
  id: string;
  score: number;
  corrected: string;
  feedback: string;
  strengths: string[];
  improvements: string[];
  vocabulary: string[];
};

type Submission = { id: string; prompt: string; text: string; score: number; createdAt: string; feedback: Partial<Feedback> };

export default function Writing() {
  const [prompts, setPrompts] = useState<WritingPrompt[] | null>(null);
  const [active, setActive] = useState<WritingPrompt | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Feedback | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [setupIssue, setSetupIssue] = useState(false);
  const [history, setHistory] = useState<Submission[]>([]);

  useEffect(() => {
    api<{ prompts: WritingPrompt[] }>('/writing-prompts')
      .then((data) => {
        setPrompts(data.prompts ?? []);
        setActive(data.prompts?.[0] ?? null);
      })
      .catch((err) => setError(errorMessage(err)));
    api<{ submissions: Submission[] }>('/writing')
      .then((data) => setHistory(data.submissions ?? []))
      .catch(() => undefined);
  }, []);

  const words = useMemo(() => text.trim().split(/\s+/).filter(Boolean).length, [text]);

  async function submit() {
    if (!active || !text.trim()) return;
    setBusy(true);
    setError(null);
    setSetupIssue(false);
    setResult(null);
    try {
      const data = await api<Feedback>('/ai/writing', { body: { prompt: active.prompt, text: text.trim() } });
      setResult(data);
      const refreshed = await api<{ submissions: Submission[] }>('/writing');
      setHistory(refreshed.submissions ?? []);
    } catch (err) {
      if (err instanceof ApiError && err.isAiSetupIssue) setSetupIssue(true);
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (!prompts && !error) {
    return (
      <div className="flex items-center justify-center py-20 text-sm font-semibold text-slate-500">
        <Spinner /> Loading writing prompts…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-extrabold">Writing</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Write a short piece, then get NOVA's corrected version and feedback.</p>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {(prompts ?? []).map((prompt) => (
          <button
            key={prompt.slug}
            onClick={() => {
              setActive(prompt);
              setResult(null);
              setText('');
            }}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
              active?.slug === prompt.slug ? 'bg-brand-600 text-white' : 'bg-white/70 text-slate-600 dark:bg-white/10 dark:text-slate-300'
            }`}
          >
            {prompt.title}
          </button>
        ))}
      </div>

      {active && (
        <Card>
          <div className="flex items-center justify-between">
            <Badge tone="brand">{active.level}</Badge>
            <span className="text-[11px] font-semibold text-slate-400">Min {active.minWords} words</span>
          </div>
          <p className="mt-2 text-xs font-semibold leading-relaxed">{active.prompt}</p>
          {active.tips?.length > 0 && (
            <ul className="mt-1.5 space-y-0.5">
              {active.tips.map((tip) => (
                <li key={tip} className="text-[11px] text-slate-500 dark:text-slate-400">• {tip}</li>
              ))}
            </ul>
          )}
          <textarea
            className="field mt-2 min-h-40"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Start writing here…"
          />
          <div className="mt-1.5 flex items-center justify-between">
            <span className={`text-[11px] font-semibold ${words >= active.minWords ? 'text-mint-600 dark:text-mint-300' : 'text-slate-400'}`}>
              {words} / {active.minWords} words
            </span>
            <Button size="sm" variant="mint" onClick={submit} disabled={busy || words < 5}>
              {busy ? <><Spinner /> Reviewing…</> : '✍️ Get feedback'}
            </Button>
          </div>
          {error && !setupIssue && <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-300">{error}</p>}
        </Card>
      )}

      {setupIssue && <AISetupNotice />}

      {result && (
        <Card className="space-y-3">
          <div className="flex items-center gap-4">
            <ScoreRing value={result.score} label="Score" />
            <p className="text-xs text-slate-600 dark:text-slate-300">{result.feedback}</p>
          </div>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Corrected version</p>
            <p className="mt-1 rounded-xl bg-mint-50 p-2.5 text-xs leading-relaxed text-mint-900 dark:bg-mint-500/10 dark:text-mint-100">{result.corrected}</p>
          </div>
          {result.strengths?.length > 0 && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">What worked</p>
              <ul className="mt-1 space-y-0.5">
                {result.strengths.map((item) => (
                  <li key={item} className="text-xs text-slate-600 dark:text-slate-300">✅ {item}</li>
                ))}
              </ul>
            </div>
          )}
          {result.improvements?.length > 0 && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Improve next</p>
              <ul className="mt-1 space-y-0.5">
                {result.improvements.map((item) => (
                  <li key={item} className="text-xs text-slate-600 dark:text-slate-300">• {item}</li>
                ))}
              </ul>
            </div>
          )}
          {result.vocabulary?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {result.vocabulary.map((word) => (
                <Badge key={word} tone="violet">{word}</Badge>
              ))}
            </div>
          )}
        </Card>
      )}

      {history.length > 0 && (
        <Card>
          <p className="font-display text-sm font-bold">Recent submissions</p>
          <div className="mt-2 space-y-1.5">
            {history.slice(0, 6).map((item) => (
              <div key={item.id} className="flex items-start justify-between gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-white/5">
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-bold">{item.prompt}</p>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{item.text}</p>
                </div>
                <span className="shrink-0 text-[11px] font-extrabold text-brand-600 dark:text-brand-300">{item.score}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {prompts && prompts.length === 0 && <EmptyState icon="✍️" title="No prompts yet" body="Writing prompts will appear here soon." />}
    </div>
  );
}
