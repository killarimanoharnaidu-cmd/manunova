import { useState } from 'react';
import { api, ApiError, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useSpeech, useSpeechRecognition } from '../lib/speech';
import { Badge, Button, Card, Spinner } from '../components/ui';
import { AISetupNotice } from '../components/AISetupNotice';

const LANGUAGES = ['Telugu', 'Hindi', 'Tamil', 'Kannada', 'Malayalam', 'English'];

type Translation = { translation: string; transliteration: string; notes: string[]; sourceLanguage: string; targetLanguage: string };

export default function Translation() {
  const { session } = useAuth();
  const { speak } = useSpeech();
  const recognition = useSpeechRecognition('en-IN');
  const [source, setSource] = useState<'English' | 'Native'>('English');
  const [target, setTarget] = useState(session?.profile?.nativeLanguage ?? 'Hindi');
  const [text, setText] = useState('');
  const [result, setResult] = useState<Translation | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setupIssue, setSetupIssue] = useState(false);

  const value = recognition.listening || recognition.transcript ? recognition.transcript : text;

  async function run() {
    if (!value.trim()) return;
    setBusy(true);
    setError(null);
    setSetupIssue(false);
    setResult(null);
    try {
      const data = await api<Translation>('/ai/translate', {
        body: {
          text: value.trim(),
          sourceLanguage: source === 'English' ? 'English' : target,
          targetLanguage: source === 'English' ? target : 'English',
        },
      });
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
        <h1 className="font-display text-xl font-extrabold">Translation</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Understand any sentence in your language, or say it in English.</p>
      </div>

      <Card>
        <div className="flex items-center justify-between gap-2">
          <div className="flex rounded-2xl bg-slate-100 p-1 dark:bg-white/10">
            {(['English', 'Native'] as const).map((item) => (
              <button
                key={item}
                onClick={() => {
                  setSource(item);
                  setResult(null);
                }}
                className={`rounded-xl px-3 py-1.5 text-[11px] font-bold ${source === item ? 'bg-white text-brand-600 shadow dark:bg-white/20 dark:text-white' : 'text-slate-500'}`}
              >
                {item === 'English' ? 'English → Native' : 'Native → English'}
              </button>
            ))}
          </div>
          <select className="field w-32" value={target} onChange={(e) => setTarget(e.target.value)}>
            {LANGUAGES.map((language) => (
              <option key={language} value={language}>
                {language}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between">
            <span className="label mb-0">{source === 'English' ? 'English text' : `${target} text`}</span>
            <button
              onClick={() => (recognition.listening ? recognition.stop() : recognition.start())}
              className={`rounded-xl px-2.5 py-1 text-[11px] font-bold ${recognition.listening ? 'bg-rose-500 text-white' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-200'}`}
            >
              {recognition.listening ? '⏹ Stop' : '🎙️ Speak'}
            </button>
          </div>
          <textarea
            className="field min-h-24"
            value={value}
            onChange={(e) => {
              if (recognition.transcript) recognition.setTranscript(e.target.value);
              setText(e.target.value);
            }}
            placeholder={source === 'English' ? 'Type or speak an English sentence…' : `Type or speak in ${target}…`}
          />
          {recognition.error && <p className="mt-1 text-[11px] font-semibold text-amber-600 dark:text-amber-300">{recognition.error}</p>}
          <Button className="mt-2" full variant="mint" onClick={run} disabled={!value.trim() || busy}>
            {busy ? <><Spinner /> Translating…</> : '🌐 Translate'}
          </Button>
          {error && !setupIssue && <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-300">{error}</p>}
        </div>
      </Card>

      {setupIssue && <AISetupNotice />}

      {result && (
        <Card className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge tone="brand">{result.sourceLanguage} → {result.targetLanguage}</Badge>
            <button onClick={() => speak(result.translation, { rate: 0.9, lang: result.targetLanguage === 'English' ? 'en-US' : undefined })} className="text-xs text-slate-400">
              🔊 Listen
            </button>
          </div>
          <p className="font-display text-base font-bold leading-relaxed">{result.translation}</p>
          {result.transliteration && <p className="text-xs italic text-slate-500 dark:text-slate-400">{result.transliteration}</p>}
          {result.notes?.length > 0 && (
            <ul className="space-y-0.5 border-t border-slate-100 pt-2 dark:border-white/10">
              {result.notes.map((note) => (
                <li key={note} className="text-[11px] text-slate-500 dark:text-slate-400">• {note}</li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
}
