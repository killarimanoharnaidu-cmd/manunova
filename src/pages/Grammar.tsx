import { useState } from 'react';
import { api, ApiError, errorMessage } from '../lib/api';
import { useSpeech, useSpeechRecognition } from '../lib/speech';
import type { GrammarResult } from '../lib/types';
import { Badge, Button, Card, ScoreRing, Spinner } from '../components/ui';
import { AISetupNotice } from '../components/AISetupNotice';

const SAMPLES = [
  'I am go to college everyday.',
  'She dont like tea, she like coffee.',
  'Yesterday I have went to market and buyed vegetables.',
  'He is more taller than me.',
];

export default function Grammar() {
  const { speak } = useSpeech();
  const recognition = useSpeechRecognition('en-US');
  const [text, setText] = useState('');
  const [result, setResult] = useState<GrammarResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setupIssue, setSetupIssue] = useState(false);

  const value = recognition.listening || recognition.transcript ? recognition.transcript : text;

  async function check() {
    const input = value.trim();
    if (!input) return;
    setBusy(true);
    setError(null);
    setSetupIssue(false);
    setResult(null);
    try {
      const data = await api<GrammarResult>('/ai/grammar', { body: { text: input } });
      setResult(data);
    } catch (err) {
      if (err instanceof ApiError && err.isAiSetupIssue) setSetupIssue(true);
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-extrabold">Grammar correction</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Type or speak any sentence — NOVA fixes it and explains the rule.</p>
      </div>

      <Card>
        <div className="mb-1 flex items-center justify-between">
          <span className="label mb-0">Your sentence</span>
          <button
            onClick={() => (recognition.listening ? recognition.stop() : recognition.start())}
            className={`rounded-xl px-2.5 py-1.5 text-[11px] font-bold ${
              recognition.listening ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-200'
            }`}
          >
            {recognition.listening ? '⏹ Stop' : '🎙️ Speak'}
          </button>
        </div>
        <textarea
          className="field min-h-28"
          value={value}
          onChange={(e) => {
            if (recognition.transcript) recognition.setTranscript(e.target.value);
            setText(e.target.value);
          }}
          placeholder="Write or dictate the sentence you want to improve…"
        />
        {recognition.error && <p className="mt-1 text-[11px] font-semibold text-rose-600 dark:text-rose-300">{recognition.error}</p>}

        <div className="mt-2 flex flex-wrap gap-1.5">
          {SAMPLES.map((sample) => (
            <button
              key={sample}
              onClick={() => {
                recognition.reset();
                setText(sample);
              }}
              className="rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-semibold text-slate-500 dark:bg-white/10 dark:text-slate-300"
            >
              {sample.length > 34 ? `${sample.slice(0, 34)}…` : sample}
            </button>
          ))}
        </div>

        <Button className="mt-3" full variant="mint" onClick={check} disabled={!value.trim() || busy}>
          {busy ? <><Spinner /> Checking…</> : '✨ Correct my sentence'}
        </Button>
        {error && !setupIssue && <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-300">{error}</p>}
      </Card>

      {setupIssue && <AISetupNotice />}

      {result && (
        <div className="space-y-3">
          <Card className="flex items-center gap-4">
            <ScoreRing value={result.score} label="Grammar" />
            <div className="min-w-0">
              <p className="font-display text-sm font-bold">Overall feedback</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{result.explanation}</p>
            </div>
          </Card>

          <Card>
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Original</p>
            <p className="mt-1 text-sm text-slate-500 line-through dark:text-slate-400">{result.original}</p>
            <p className="mt-3 text-[11px] font-bold uppercase tracking-wide text-mint-600 dark:text-mint-400">Corrected</p>
            <div className="mt-1 flex items-start justify-between gap-2">
              <p className="text-sm font-bold">{result.corrected}</p>
              <button onClick={() => speak(result.corrected, { rate: 0.9 })} className="shrink-0 text-xs text-slate-400" aria-label="Listen to correction">
                🔊
              </button>
            </div>
            <p className="mt-3 text-[11px] font-bold uppercase tracking-wide text-brand-600 dark:text-brand-300">More natural</p>
            <div className="mt-1 flex items-start justify-between gap-2">
              <p className="text-sm font-semibold text-brand-700 dark:text-brand-300">{result.natural}</p>
              <button onClick={() => speak(result.natural, { rate: 0.9 })} className="shrink-0 text-xs text-slate-400" aria-label="Listen to natural version">
                🔊
              </button>
            </div>
          </Card>

          {result.issues?.length > 0 && (
            <Card>
              <p className="font-display text-sm font-bold">What was wrong</p>
              <div className="mt-2 space-y-2">
                {result.issues.map((issue, index) => (
                  <div key={`${issue.type}-${index}`} className="rounded-xl bg-slate-50 p-2.5 dark:bg-white/5">
                    <Badge tone="amber">{issue.type}</Badge>
                    <p className="mt-1 text-xs">
                      <span className="line-through opacity-60">{issue.original}</span> → <span className="font-bold">{issue.corrected}</span>
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{issue.explanation}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {result.examples?.length > 0 && (
            <Card>
              <p className="font-display text-sm font-bold">Practice examples</p>
              <div className="mt-2 space-y-1">
                {result.examples.map((example) => (
                  <button
                    key={example}
                    onClick={() => speak(example, { rate: 0.9 })}
                    className="flex w-full items-start gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 text-left text-xs dark:bg-white/5"
                  >
                    <span>🔊</span>
                    <span className="flex-1 italic text-slate-600 dark:text-slate-300">{example}</span>
                  </button>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
