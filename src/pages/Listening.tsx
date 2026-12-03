import { useEffect, useState } from 'react';
import { api, errorMessage } from '../lib/api';
import { useSpeech } from '../lib/speech';
import type { ListeningClip } from '../lib/types';
import { Badge, Button, Card, EmptyState, Spinner } from '../components/ui';
import { useToast } from '../components/Toast';

export default function Listening() {
  const toast = useToast();
  const { speak, cancel, speaking, supported } = useSpeech();
  const [clips, setClips] = useState<ListeningClip[] | null>(null);
  const [active, setActive] = useState<ListeningClip | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const [rate, setRate] = useState(0.95);
  const [showTranscript, setShowTranscript] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ clips: ListeningClip[] }>('/listening')
      .then((data) => {
        setClips(data.clips ?? []);
        setActive(data.clips?.[0] ?? null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  function pick(clip: ListeningClip) {
    cancel();
    setActive(clip);
    setAnswers({});
    setChecked(false);
    setShowTranscript(false);
  }

  const score = active ? active.questions.reduce((sum, q, index) => (answers[index] === q.answer ? sum + 1 : sum), 0) : 0;

  async function submit() {
    if (!active) return;
    setChecked(true);
    setSaving(true);
    try {
      await api(`/listening/${active.slug}/result`, { body: { score } });
      toast.success(`Listening saved — ${score}/${active.questions.length}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (!clips && !error) {
    return (
      <div className="flex items-center justify-center py-20 text-sm font-semibold text-slate-500">
        <Spinner /> Loading listening practice…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-extrabold">Listening</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Listen to a short audio clip, then answer the questions.</p>
      </div>

      {error && <EmptyState icon="🎧" title="Could not load clips" body={error} />}

      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {(clips ?? []).map((clip) => (
          <button
            key={clip.slug}
            onClick={() => pick(clip)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
              active?.slug === clip.slug ? 'bg-brand-600 text-white' : 'bg-white/70 text-slate-600 dark:bg-white/10 dark:text-slate-300'
            }`}
          >
            {clip.title}
          </button>
        ))}
      </div>

      {active && (
        <>
          <Card>
            <div className="flex items-center justify-between">
              <Badge tone="brand">{active.level}</Badge>
              <Badge tone="violet">{active.accent} accent</Badge>
            </div>
            <h2 className="mt-2 font-display text-base font-extrabold">{active.title}</h2>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button
                onClick={() => (speaking ? cancel() : speak(active.transcript, { rate, accent: active.accent as 'American' | 'British' }))}
                variant={speaking ? 'secondary' : 'primary'}
                disabled={!supported}
              >
                {speaking ? '⏸ Stop audio' : '▶️ Play clip'}
              </Button>
              <label className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                Speed
                <input type="range" min={0.6} max={1.2} step={0.05} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-24" />
                {rate.toFixed(2)}×
              </label>
            </div>
            {!supported && <p className="mt-2 text-[11px] font-semibold text-amber-600">This browser has no speech synthesis voice available.</p>}
            <button onClick={() => setShowTranscript((v) => !v)} className="mt-2 text-[11px] font-bold text-brand-600 dark:text-brand-300">
              {showTranscript ? 'Hide transcript' : 'Show transcript'}
            </button>
            {showTranscript && <p className="mt-1 rounded-xl bg-slate-50 p-2.5 text-xs leading-relaxed dark:bg-white/5">{active.transcript}</p>}
          </Card>

          <Card className="space-y-3">
            {active.questions.map((question, qIndex) => (
              <div key={question.q}>
                <p className="text-xs font-bold">
                  {qIndex + 1}. {question.q}
                </p>
                <div className="mt-1 space-y-1">
                  {question.options.map((option, oIndex) => {
                    const selected = answers[qIndex] === oIndex;
                    const correct = checked && oIndex === question.answer;
                    const wrong = checked && selected && oIndex !== question.answer;
                    return (
                      <button
                        key={option}
                        disabled={checked}
                        onClick={() => setAnswers((prev) => ({ ...prev, [qIndex]: oIndex }))}
                        className={`flex w-full items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                          correct
                            ? 'border-mint-500 bg-mint-50 text-mint-800 dark:bg-mint-500/15 dark:text-mint-200'
                            : wrong
                              ? 'border-rose-400 bg-rose-50 text-rose-700 dark:bg-rose-500/15 dark:text-rose-200'
                              : selected
                                ? 'border-brand-400 bg-brand-50 dark:bg-brand-500/15'
                                : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-slate-100 text-[10px] dark:bg-white/10">
                          {String.fromCharCode(65 + oIndex)}
                        </span>
                        {option}
                      </button>
                    );
                  })}
                </div>
                {checked && question.explain && <p className="mt-1 text-[11px] italic text-slate-500 dark:text-slate-400">{question.explain}</p>}
              </div>
            ))}

            {checked ? (
              <div className="flex items-center justify-between rounded-2xl bg-slate-50 px-3 py-2 dark:bg-white/5">
                <p className="font-display text-sm font-extrabold">
                  {score}/{active.questions.length} correct
                </p>
                <Button size="sm" variant="secondary" onClick={() => pick(active)}>
                  Try again
                </Button>
              </div>
            ) : (
              <Button full variant="mint" onClick={submit} disabled={Object.keys(answers).length !== active.questions.length || saving}>
                {saving ? <><Spinner /> Saving…</> : 'Check answers'}
              </Button>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
