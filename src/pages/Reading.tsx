import { useEffect, useState } from 'react';
import { api, errorMessage } from '../lib/api';
import { useSpeech } from '../lib/speech';
import type { ReadingPassage } from '../lib/types';
import { Badge, Button, Card, EmptyState, Spinner } from '../components/ui';
import { useToast } from '../components/Toast';

export default function Reading() {
  const toast = useToast();
  const { speak, cancel, speaking } = useSpeech();
  const [passages, setPassages] = useState<ReadingPassage[] | null>(null);
  const [active, setActive] = useState<ReadingPassage | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api<{ passages: ReadingPassage[] }>('/reading')
      .then((data) => {
        setPassages(data.passages ?? []);
        setActive(data.passages?.[0] ?? null);
      })
      .catch((err) => setError(errorMessage(err)));
  }, []);

  function pick(passage: ReadingPassage) {
    cancel();
    setActive(passage);
    setAnswers({});
    setChecked(false);
  }

  const score = active ? active.questions.reduce((sum, q, index) => (answers[index] === q.answer ? sum + 1 : sum), 0) : 0;

  async function submit() {
    if (!active) return;
    setChecked(true);
    setSaving(true);
    try {
      await api(`/reading/${active.slug}/result`, { body: { score } });
      toast.success(`Reading saved — ${score}/${active.questions.length}`);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  if (!passages && !error) {
    return (
      <div className="flex items-center justify-center py-20 text-sm font-semibold text-slate-500">
        <Spinner /> Loading passages…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-extrabold">Reading</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Read a passage, tap any word you hear aloud, then answer the questions.</p>
      </div>

      {error && <EmptyState icon="📖" title="Could not load passages" body={error} />}

      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {(passages ?? []).map((passage) => (
          <button
            key={passage.slug}
            onClick={() => pick(passage)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
              active?.slug === passage.slug ? 'bg-brand-600 text-white' : 'bg-white/70 text-slate-600 dark:bg-white/10 dark:text-slate-300'
            }`}
          >
            {passage.title}
          </button>
        ))}
      </div>

      {active && (
        <>
          <Card>
            <div className="flex items-center justify-between">
              <Badge tone="brand">{active.level}</Badge>
              <span className="text-[11px] font-semibold text-slate-400">{active.minutes} min read</span>
            </div>
            <h2 className="mt-2 font-display text-base font-extrabold">{active.title}</h2>
            <div className="mt-2 flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => (speaking ? cancel() : speak(active.text, { rate: 0.92 }))}>
                {speaking ? '⏸ Stop' : '🔊 Read aloud'}
              </Button>
            </div>
            <p className="mt-3 whitespace-pre-line text-xs leading-relaxed text-slate-700 dark:text-slate-200">{active.text}</p>
            {active.glossary?.length > 0 && (
              <div className="mt-3 rounded-2xl bg-slate-50 p-2.5 dark:bg-white/5">
                <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Glossary</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {active.glossary.map((item) => (
                    <button
                      key={item.word}
                      onClick={() => speak(item.word, { rate: 0.85 })}
                      className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold shadow-sm dark:bg-white/10"
                      title={item.meaning}
                    >
                      {item.word}
                    </button>
                  ))}
                </div>
                <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Tap a word to hear it. Hover for meaning.</p>
              </div>
            )}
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
                  Read again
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
