import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { useSpeech } from '../lib/speech';
import type { LessonDetail as LessonDetailType } from '../lib/types';
import { Badge, Button, Card, EmptyState, ProgressBar, ScoreRing, Spinner } from '../components/ui';
import { useToast } from '../components/Toast';

export default function LessonDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { speak, supported } = useSpeech();

  const [data, setData] = useState<LessonDetailType | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'learn' | 'quiz'>('learn');
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [result, setResult] = useState<{ score: number; total: number; correct: number } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!id) return;
    setData(null);
    setResult(null);
    setAnswers({});
    api<LessonDetailType>(`/lessons/${id}`)
      .then(setData)
      .catch((err) => setError(errorMessage(err)));
  }, [id]);

  async function submitQuiz() {
    if (!data?.quiz) return;
    setBusy(true);
    try {
      const payload = data.quiz.questions.map((_, index) => answers[index] ?? -1);
      const quizResult = await api<{ score: number; total: number; correct: number; unlocked?: string[] }>(`/quizzes/${data.quiz.id}/submit`, {
        body: { answers: payload },
      });
      setResult(quizResult);
      const percent = Math.round((quizResult.score / Math.max(1, quizResult.total)) * 100);
      const completion = await api<{ ok: boolean; xp: number; unlocked?: string[] }>(`/lessons/${data.lesson.id}/complete`, {
        body: { score: percent },
      });
      toast.success(`Lesson completed · +${completion.xp} XP`);
      completion.unlocked?.forEach((badge) => toast.success(`Achievement unlocked: ${badge}`));
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (error) return <EmptyState icon="📕" title="Lesson not available" body={error} action={<Link to="/app/lessons"><Button>Back to lessons</Button></Link>} />;
  if (!data) {
    return (
      <div className="flex items-center justify-center py-20 text-sm font-semibold text-slate-500">
        <Spinner /> Loading lesson…
      </div>
    );
  }

  const { lesson, quiz, completion } = data;
  const content = lesson.content;
  const answered = Object.keys(answers).length;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => navigate('/app/lessons')} className="text-xs font-bold text-slate-400 hover:underline">
          ← All lessons
        </button>
        {completion && <Badge tone="mint">Completed · {completion.score}%</Badge>}
      </div>

      <Card className="bg-gradient-to-br from-brand-500/10 to-violet-500/10">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="brand">{lesson.level}</Badge>
          <span className="text-[11px] font-semibold text-slate-400">{lesson.minutes} min · +{lesson.xp} XP</span>
          {lesson.isPremium && <Badge tone="violet">Premium</Badge>}
        </div>
        <h1 className="mt-2 font-display text-xl font-extrabold leading-tight">{lesson.title}</h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{lesson.summary}</p>
        {content.objectives?.length > 0 && (
          <ul className="mt-2 grid gap-1 sm:grid-cols-2">
            {content.objectives.map((objective) => (
              <li key={objective} className="text-[11px] font-medium text-slate-500 dark:text-slate-400">🎯 {objective}</li>
            ))}
          </ul>
        )}
      </Card>

      <div className="flex gap-2">
        <button
          onClick={() => setTab('learn')}
          className={`flex-1 rounded-2xl py-2 text-xs font-bold ${tab === 'learn' ? 'bg-brand-600 text-white' : 'bg-white/70 text-slate-600 dark:bg-white/10 dark:text-slate-300'}`}
        >
          📖 Learn
        </button>
        <button
          onClick={() => setTab('quiz')}
          disabled={!quiz}
          className={`flex-1 rounded-2xl py-2 text-xs font-bold disabled:opacity-40 ${tab === 'quiz' ? 'bg-brand-600 text-white' : 'bg-white/70 text-slate-600 dark:bg-white/10 dark:text-slate-300'}`}
        >
          🧠 Quiz {quiz ? `(${quiz.questions.length})` : ''}
        </button>
      </div>

      {tab === 'learn' && (
        <div className="space-y-3">
          {content.sections.map((section, index) => (
            <Card key={section.title}>
              <div className="flex items-start gap-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-brand-500/15 text-[11px] font-extrabold text-brand-600 dark:text-brand-300">
                  {index + 1}
                </span>
                <h2 className="font-display text-sm font-bold">{section.title}</h2>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">{section.body}</p>
              {section.examples?.length > 0 && (
                <div className="mt-2 space-y-1">
                  {section.examples.map((example) => (
                    <button
                      key={example}
                      onClick={() => speak(example, { rate: 0.9 })}
                      className="flex w-full items-start gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 text-left text-xs dark:bg-white/5"
                    >
                      <span className="text-[11px]">🔊</span>
                      <span className="flex-1 italic text-slate-600 dark:text-slate-300">{example}</span>
                    </button>
                  ))}
                </div>
              )}
            </Card>
          ))}

          {content.keyPhrases && content.keyPhrases.length > 0 && (
            <Card>
              <h2 className="font-display text-sm font-bold">Key phrases</h2>
              <div className="mt-2 space-y-1.5">
                {content.keyPhrases.map((item) => (
                  <div key={item.phrase} className="rounded-xl bg-slate-50 px-2.5 py-2 dark:bg-white/5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-bold">{item.phrase}</p>
                      <button onClick={() => speak(item.phrase, { rate: 0.85 })} className="text-[11px] text-slate-400" aria-label="Listen">
                        🔊
                      </button>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{item.meaning}</p>
                    {item.native && <p className="text-[11px] text-brand-600 dark:text-brand-300">{item.native}</p>}
                  </div>
                ))}
              </div>
            </Card>
          )}

          {content.practice && content.practice.length > 0 && (
            <Card>
              <h2 className="font-display text-sm font-bold">Practice out loud</h2>
              <div className="mt-2 space-y-2">
                {content.practice.map((item) => (
                  <div key={item.prompt} className="rounded-xl border border-dashed border-slate-300 px-2.5 py-2 dark:border-white/15">
                    <p className="text-xs font-semibold">{item.prompt}</p>
                    {item.sample && (
                      <button onClick={() => speak(item.sample!, { rate: 0.9 })} className="mt-1 text-left text-[11px] italic text-slate-500 dark:text-slate-400">
                        🔊 Sample: {item.sample}
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <Link to="/app/speaking">
                <Button className="mt-3" variant="mint" size="sm">🎙️ Practise with NOVA</Button>
              </Link>
            </Card>
          )}

          {!supported && <p className="text-[11px] text-slate-400">Audio playback is unavailable in this browser.</p>}

          {quiz && (
            <Button full onClick={() => setTab('quiz')}>
              Take the quiz →
            </Button>
          )}
        </div>
      )}

      {tab === 'quiz' && quiz && (
        <div className="space-y-3">
          <Card>
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>{quiz.title}</span>
              <span className="text-slate-400">
                {answered}/{quiz.questions.length} answered
              </span>
            </div>
            <ProgressBar className="mt-2" value={(answered / quiz.questions.length) * 100} />
          </Card>

          {result && (
            <Card className="flex items-center gap-4">
              <ScoreRing value={Math.round((result.score / Math.max(1, result.total)) * 100)} label="Score" />
              <div>
                <p className="font-display text-sm font-bold">
                  {result.correct} of {result.total} correct
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {result.score >= result.total ? 'Perfect! Lesson marked complete.' : 'Lesson recorded. Review the explanations below.'}
                </p>
                <Button className="mt-2" size="sm" variant="secondary" onClick={() => navigate('/app/lessons')}>
                  Next lesson →
                </Button>
              </div>
            </Card>
          )}

          {quiz.questions.map((question, index) => {
            const chosen = answers[index];
            const isCorrect = result ? chosen === question.answer : null;
            return (
              <Card key={question.q}>
                <p className="text-sm font-semibold">
                  {index + 1}. {question.q}
                </p>
                <div className="mt-2 space-y-1.5">
                  {question.options.map((option, optionIndex) => {
                    const active = chosen === optionIndex;
                    const state = result
                      ? optionIndex === question.answer
                        ? 'correct'
                        : active
                          ? 'wrong'
                          : 'idle'
                      : active
                        ? 'selected'
                        : 'idle';
                    return (
                      <button
                        key={option}
                        disabled={Boolean(result)}
                        onClick={() => setAnswers((prev) => ({ ...prev, [index]: optionIndex }))}
                        className={`flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                          state === 'correct'
                            ? 'border-mint-500 bg-mint-500/15'
                            : state === 'wrong'
                              ? 'border-rose-500 bg-rose-500/10'
                              : state === 'selected'
                                ? 'border-brand-500 bg-brand-500/10'
                                : 'border-slate-200 dark:border-white/10'
                        }`}
                      >
                        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/60 text-[10px] font-bold dark:bg-white/10">
                          {String.fromCharCode(65 + optionIndex)}
                        </span>
                        {option}
                      </button>
                    );
                  })}
                </div>
                {result && question.explain && (
                  <p className="mt-2 rounded-xl bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-500 dark:bg-white/5 dark:text-slate-400">
                    💡 {question.explain}
                  </p>
                )}
                {result && isCorrect === false && <p className="mt-1 text-[11px] font-semibold text-rose-500">Review this one and retry tomorrow.</p>}
              </Card>
            );
          })}

          {!result && (
            <Button full size="lg" variant="mint" onClick={submitQuiz} disabled={answered < quiz.questions.length || busy}>
              {busy ? <><Spinner /> Submitting…</> : 'Submit answers'}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
