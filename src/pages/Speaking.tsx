import { useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError, errorMessage } from '../lib/api';
import { useSpeech, useSpeechRecognition } from '../lib/speech';
import type { Scenario, SpeakingFeedback } from '../lib/types';
import { Badge, Button, Card, EmptyState, ScoreRing, SectionHeading, Spinner } from '../components/ui';
import { AISetupNotice } from '../components/AISetupNotice';
import { useToast } from '../components/Toast';

export default function Speaking() {
  const toast = useToast();
  const { speak, cancel, supported: ttsSupported } = useSpeech();
  const recognition = useSpeechRecognition('en-US');

  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [active, setActive] = useState<Scenario | null>(null);
  const [custom, setCustom] = useState('');
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<SpeakingFeedback | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [setupIssue, setSetupIssue] = useState(false);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    api<{ scenarios: Scenario[] }>('/scenarios')
      .then((data) => {
        setScenarios(data.scenarios ?? []);
        setActive(data.scenarios?.[0] ?? null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  useEffect(() => {
    if (recognition.listening) {
      timer.current = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    } else if (timer.current) {
      window.clearInterval(timer.current);
      timer.current = null;
    }
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, [recognition.listening]);

  const prompt = active?.prompt ?? custom;
  const transcript = useMemo(() => (recognition.transcript || recognition.interim).trim(), [recognition.transcript, recognition.interim]);

  function reset() {
    recognition.reset();
    setFeedback(null);
    setSeconds(0);
    setError(null);
  }

  async function evaluate() {
    if (!transcript) return;
    setBusy(true);
    setError(null);
    setSetupIssue(false);
    try {
      const result = await api<SpeakingFeedback>('/ai/speaking', {
        body: { transcript, prompt, scenarioId: active?.slug ?? '', durationSeconds: seconds },
      });
      setFeedback(result);
      result.unlocked?.forEach((badge) => toast.success(`Achievement unlocked: ${badge}`));
      if (ttsSupported) speak(result.encouragement, { rate: 0.95 });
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
        <h1 className="font-display text-xl font-extrabold">Speaking practice</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Speak out loud, get real feedback on your words, grammar and natural phrasing.</p>
      </div>

      <SectionHeading title="Choose a situation" subtitle={`${scenarios.length} scenarios`} />
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {scenarios.map((scenario) => (
          <button
            key={scenario.slug}
            onClick={() => {
              setActive(scenario);
              reset();
            }}
            className={`w-40 shrink-0 rounded-2xl border p-3 text-left transition ${
              active?.slug === scenario.slug
                ? 'border-brand-500 bg-brand-500/10'
                : 'border-slate-200/80 bg-white/70 dark:border-white/10 dark:bg-white/5'
            }`}
          >
            <span className="text-lg">{scenario.slug === 'interview' ? '💼' : scenario.slug === 'restaurant' ? '🍽️' : scenario.slug === 'shopping' ? '🛍️' : scenario.slug === 'travel' ? '✈️' : scenario.slug === 'college' ? '🎓' : scenario.slug === 'workplace' ? '🏢' : scenario.slug === 'public-speaking' ? '🎤' : scenario.slug === 'introduce-yourself' ? '🙋' : scenario.slug === 'daily-routine' ? '🌅' : '👋'}</span>
            <span className="mt-1 block text-xs font-bold leading-tight">{scenario.title}</span>
            <span className="mt-0.5 block text-[10px] font-semibold uppercase tracking-wide text-slate-400">{scenario.level}</span>
          </button>
        ))}
      </div>

      {setupIssue && <AISetupNotice />}

      {active && (
        <Card>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="brand">{active.level}</Badge>
            {active.focus.map((f) => (
              <Badge key={f}>{f}</Badge>
            ))}
          </div>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{active.description}</p>
          <div className="mt-3 rounded-2xl bg-slate-50 p-3 dark:bg-white/5">
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Your prompt</p>
            <p className="mt-1 font-display text-sm font-bold leading-relaxed">{active.prompt}</p>
            <div className="mt-2 flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => speak(active.prompt, { rate: 0.9 })} disabled={!ttsSupported}>
                🔊 Listen
              </Button>
              <Button size="sm" variant="ghost" onClick={() => speak(active.prompt, { rate: 0.65 })} disabled={!ttsSupported}>
                🐢 Slow
              </Button>
            </div>
          </div>
          {active.tips.length > 0 && (
            <ul className="mt-2 space-y-1">
              {active.tips.map((tip) => (
                <li key={tip} className="text-[11px] text-slate-500 dark:text-slate-400">💡 {tip}</li>
              ))}
            </ul>
          )}
        </Card>
      )}

      {!active && (
        <Card>
          <label className="label">Or type your own speaking prompt</label>
          <input className="field" value={custom} onChange={(e) => setCustom(e.target.value)} placeholder="Talk about your favourite festival…" />
        </Card>
      )}

      <Card>
        <div className="flex flex-col items-center gap-3 py-2">
          <button
            onClick={() => (recognition.listening ? recognition.stop() : (cancel(), setSeconds(0), recognition.start()))}
            disabled={busy}
            aria-label={recognition.listening ? 'Stop recording' : 'Start recording'}
            className={`relative flex h-20 w-20 items-center justify-center rounded-full text-2xl text-white transition ${
              recognition.listening ? 'bg-rose-500 shadow-xl shadow-rose-500/40' : 'bg-gradient-to-br from-brand-500 to-violet-600 shadow-xl shadow-brand-600/30'
            }`}
          >
            {recognition.listening && <span className="absolute inset-0 animate-ping rounded-full bg-rose-500/40" />}
            <span className="relative">{recognition.listening ? '⏹' : '🎙️'}</span>
          </button>
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            {recognition.listening ? `Recording… ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}` : 'Tap the microphone and answer the prompt'}
          </p>
          {recognition.error && <p className="text-center text-[11px] font-semibold text-rose-600 dark:text-rose-300">{recognition.error}</p>}
        </div>

        <div className="mt-1">
          <div className="mb-1 flex items-center justify-between">
            <span className="label mb-0">Transcript</span>
            {transcript && (
              <button onClick={reset} className="text-[11px] font-semibold text-slate-400 hover:underline">
                Clear
              </button>
            )}
          </div>
          <textarea
            className="field min-h-24"
            value={recognition.transcript || recognition.interim}
            onChange={(e) => recognition.setTranscript(e.target.value)}
            placeholder="Your spoken words appear here. You can also type or edit before submitting."
          />
          <div className="mt-2 flex flex-wrap gap-2">
            <Button onClick={evaluate} disabled={!transcript || busy} variant="mint">
              {busy ? <><Spinner /> Evaluating…</> : '✅ Get feedback'}
            </Button>
            {feedback && (
              <Button variant="secondary" onClick={reset}>
                🔁 Try again
              </Button>
            )}
          </div>
          {error && !setupIssue && <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-300">{error}</p>}
        </div>
      </Card>

      {feedback && (
        <Card className="space-y-3">
          <div className="flex items-center gap-4">
            <ScoreRing value={feedback.score} label="Speak" />
            <div className="min-w-0">
              <p className="font-display text-sm font-bold">Feedback from NOVA</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{feedback.encouragement}</p>
              <p className="mt-1 text-[11px] font-semibold text-brand-600 dark:text-brand-300">Grammar focus: {feedback.grammar_focus}</p>
            </div>
          </div>

          {feedback.strengths?.length > 0 && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-mint-600 dark:text-mint-400">What went well</p>
              <ul className="mt-1 space-y-0.5">
                {feedback.strengths.map((s) => (
                  <li key={s} className="text-xs text-slate-600 dark:text-slate-300">✅ {s}</li>
                ))}
              </ul>
            </div>
          )}

          {feedback.corrections?.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Corrections</p>
              {feedback.corrections.map((c, i) => (
                <div key={`${c.original}-${i}`} className="rounded-xl bg-slate-50 p-2.5 dark:bg-white/5">
                  <p className="text-xs line-through opacity-60">{c.original}</p>
                  <p className="text-xs font-bold">{c.corrected}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{c.explanation}</p>
                </div>
              ))}
            </div>
          )}

          {feedback.better_phrases?.length > 0 && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Say it more naturally</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {feedback.better_phrases.map((phrase) => (
                  <button
                    key={phrase}
                    onClick={() => speak(phrase, { rate: 0.9 })}
                    className="rounded-xl bg-brand-500/10 px-2.5 py-1.5 text-left text-[11px] font-semibold text-brand-700 dark:text-brand-300"
                  >
                    🔊 {phrase}
                  </button>
                ))}
              </div>
            </div>
          )}
        </Card>
      )}

      {!recognition.supported && (
        <EmptyState
          icon="🎙️"
          title="Voice recording needs Chrome"
          body="Your browser does not support speech recognition. You can still type your answer above and get full AI feedback."
        />
      )}
    </div>
  );
}
