import { useMemo, useState } from 'react';
import { api, ApiError, errorMessage } from '../lib/api';
import { compareWords, useSpeech, useSpeechRecognition } from '../lib/speech';
import { useAuth } from '../lib/auth';
import { Badge, Button, Card, ProgressBar, ScoreRing, Spinner } from '../components/ui';
import { AISetupNotice } from '../components/AISetupNotice';

type Drill = { label: string; text: string; hint?: string };

const WORDS: Drill[] = [
  { label: 'Word', text: 'comfortable', hint: 'KUMF-tuh-bul' },
  { label: 'Word', text: 'vegetable', hint: 'VEJ-tuh-bul' },
  { label: 'Word', text: 'Wednesday', hint: 'WENZ-day' },
  { label: 'Word', text: 'entrepreneur', hint: 'on-truh-pruh-NUR' },
  { label: 'Word', text: 'pronunciation', hint: 'pruh-nun-see-AY-shun' },
  { label: 'Word', text: 'schedule', hint: 'SKEJ-ool (US)' },
  { label: 'Word', text: 'opportunity', hint: 'op-er-TOO-ni-tee' },
  { label: 'Word', text: 'development', hint: 'dih-VEL-up-munt' },
];

const SENTENCES: Drill[] = [
  { label: 'Sentence', text: 'I would like to improve my English speaking skills.' },
  { label: 'Sentence', text: 'Could you please explain that one more time?' },
  { label: 'Sentence', text: 'I have been working on this project since Monday.' },
  { label: 'Sentence', text: 'She is more confident than she was last year.' },
  { label: 'Sentence', text: 'We should schedule a meeting for Wednesday afternoon.' },
  { label: 'Sentence', text: 'The comfortable restaurant serves fresh vegetables.' },
];

const DIFFICULT = ['th', 'r/l', 'v/w', 'silent letters', 'word stress'];

type Feedback = { accuracy: number; matched: string[]; missing: string[]; tips: string[]; wordTips: any[]; note: string };

export default function Pronunciation() {
  const { session } = useAuth();
  const { speak, supported: ttsSupported } = useSpeech();
  const recognition = useSpeechRecognition('en-US');
  const [accent, setAccent] = useState<'American' | 'British'>(session?.profile?.prefs?.accent ?? 'American');
  const [mode, setMode] = useState<'word' | 'sentence'>('word');
  const [drill, setDrill] = useState<Drill>(WORDS[0]);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setupIssue, setSetupIssue] = useState(false);

  const list = mode === 'word' ? WORDS : SENTENCES;
  const spoken = (recognition.transcript || recognition.interim).trim();

  const localScore = useMemo(() => (spoken ? compareWords(drill.text, spoken) : null), [drill.text, spoken]);

  async function check() {
    if (!spoken) return;
    setBusy(true);
    setError(null);
    setSetupIssue(false);
    setFeedback(null);
    try {
      const result = await api<Feedback>('/ai/pronunciation', { body: { target: drill.text, transcript: spoken, accent } });
      setFeedback(result);
    } catch (err) {
      if (err instanceof ApiError && err.isAiSetupIssue) setSetupIssue(true);
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function next() {
    const index = list.findIndex((item) => item.text === drill.text);
    setDrill(list[(index + 1) % list.length]);
    setFeedback(null);
    recognition.reset();
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-extrabold">Pronunciation</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Listen, repeat, and compare the words your microphone actually recognised.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <div className="flex rounded-2xl bg-slate-100 p-1 dark:bg-white/10">
          {(['word', 'sentence'] as const).map((item) => (
            <button
              key={item}
              onClick={() => {
                setMode(item);
                setDrill(item === 'word' ? WORDS[0] : SENTENCES[0]);
                setFeedback(null);
                recognition.reset();
              }}
              className={`rounded-xl px-3 py-1.5 text-[11px] font-bold capitalize ${mode === item ? 'bg-white text-brand-600 shadow dark:bg-white/20 dark:text-white' : 'text-slate-500'}`}
            >
              {item} practice
            </button>
          ))}
        </div>
        <div className="flex rounded-2xl bg-slate-100 p-1 dark:bg-white/10">
          {(['American', 'British'] as const).map((item) => (
            <button
              key={item}
              onClick={() => setAccent(item)}
              className={`rounded-xl px-3 py-1.5 text-[11px] font-bold ${accent === item ? 'bg-white text-brand-600 shadow dark:bg-white/20 dark:text-white' : 'text-slate-500'}`}
            >
              {item === 'American' ? '🇺🇸' : '🇬🇧'} {item}
            </button>
          ))}
        </div>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {list.map((item) => (
          <button
            key={item.text}
            onClick={() => {
              setDrill(item);
              setFeedback(null);
              recognition.reset();
            }}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold ${
              drill.text === item.text ? 'bg-brand-600 text-white' : 'bg-white/70 text-slate-600 dark:bg-white/10 dark:text-slate-300'
            }`}
          >
            {item.text.length > 22 ? `${item.text.slice(0, 22)}…` : item.text}
          </button>
        ))}
      </div>

      <Card>
        <Badge tone="brand">{drill.label}</Badge>
        <p className="mt-2 font-display text-lg font-extrabold leading-snug">{drill.text}</p>
        {drill.hint && <p className="text-[11px] font-semibold text-slate-400">Approx: {drill.hint}</p>}
        <div className="mt-2 flex gap-2">
          <Button size="sm" variant="secondary" onClick={() => speak(drill.text, { rate: 0.9, accent })} disabled={!ttsSupported}>
            🔊 Listen
          </Button>
          <Button size="sm" variant="ghost" onClick={() => speak(drill.text, { rate: 0.6, accent })} disabled={!ttsSupported}>
            🐢 Slow
          </Button>
        </div>

        <div className="mt-4 flex flex-col items-center gap-2">
          <button
            onClick={() => (recognition.listening ? recognition.stop() : recognition.start())}
            className={`flex h-16 w-16 items-center justify-center rounded-full text-xl text-white ${
              recognition.listening ? 'bg-rose-500 shadow-lg shadow-rose-500/40' : 'bg-gradient-to-br from-brand-500 to-violet-600 shadow-lg shadow-brand-600/30'
            }`}
            aria-label={recognition.listening ? 'Stop recording' : 'Record yourself'}
          >
            {recognition.listening ? '⏹' : '🎙️'}
          </button>
          <p className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            {recognition.listening ? 'Recording… speak clearly' : 'Tap and repeat the text'}
          </p>
          {recognition.error && <p className="text-center text-[11px] font-semibold text-rose-600 dark:text-rose-300">{recognition.error}</p>}
        </div>

        <div className="mt-3">
          <span className="label">Recognised speech</span>
          <textarea className="field min-h-16" value={recognition.transcript} onChange={(e) => recognition.setTranscript(e.target.value)} placeholder="What you said appears here" />
          {localScore && (
            <div className="mt-2 flex items-center gap-2">
              <ProgressBar value={localScore.accuracy} />
              <span className="shrink-0 text-[11px] font-bold">{localScore.accuracy}% match</span>
            </div>
          )}
          {localScore && localScore.missing.length > 0 && (
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Words not recognised: <span className="font-semibold text-rose-600 dark:text-rose-300">{localScore.missing.join(', ')}</span>
            </p>
          )}
          <div className="mt-2 flex gap-2">
            <Button onClick={check} disabled={!spoken || busy} variant="mint">
              {busy ? <><Spinner /> Analysing…</> : '🎯 Get feedback'}
            </Button>
            <Button variant="secondary" onClick={next}>
              Next →
            </Button>
          </div>
          {error && !setupIssue && <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-300">{error}</p>}
        </div>
      </Card>

      {setupIssue && <AISetupNotice />}

      {feedback && (
        <Card className="space-y-3">
          <div className="flex items-center gap-4">
            <ScoreRing value={feedback.accuracy} label="Match" />
            <div className="min-w-0">
              <p className="font-display text-sm font-bold">Coach feedback</p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">{feedback.note}</p>
            </div>
          </div>
          {feedback.tips?.length > 0 && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Coaching tips</p>
              <ul className="mt-1 space-y-0.5">
                {feedback.tips.map((tip) => (
                  <li key={tip} className="text-xs text-slate-600 dark:text-slate-300">• {tip}</li>
                ))}
              </ul>
            </div>
          )}
          {Array.isArray(feedback.wordTips) && feedback.wordTips.length > 0 && (
            <div className="space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Tricky words</p>
              {feedback.wordTips.map((item: any, index: number) => (
                <div key={index} className="rounded-xl bg-slate-50 px-2.5 py-1.5 text-[11px] dark:bg-white/5">
                  <span className="font-bold">{typeof item === 'string' ? item : item.word}</span>
                  {typeof item === 'object' && item.tip && <span className="text-slate-500 dark:text-slate-400"> — {item.tip}</span>}
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      <Card>
        <p className="font-display text-sm font-bold">Sounds Indian speakers often find hard</p>
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {DIFFICULT.map((item) => (
            <Badge key={item} tone="violet">{item}</Badge>
          ))}
        </div>
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          Accuracy here is word-matching from your browser's speech recognition, not phoneme-level acoustic analysis. Use it as a practice guide, not a certificate.
        </p>
      </Card>
    </div>
  );
}
