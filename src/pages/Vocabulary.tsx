import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useSpeech } from '../lib/speech';
import type { Word } from '../lib/types';
import { Badge, Button, Card, EmptyState, Spinner } from '../components/ui';
import { AISetupNotice } from '../components/AISetupNotice';
import { useToast } from '../components/Toast';

type AiWord = { word: string; translation: string; explanation: string; example_native: string; usage_tip: string };

export default function Vocabulary() {
  const toast = useToast();
  const { session } = useAuth();
  const { speak, supported } = useSpeech();
  const native = session?.profile?.nativeLanguage ?? 'English';

  const [words, setWords] = useState<Word[] | null>(null);
  const [query, setQuery] = useState('');
  const [level, setLevel] = useState('');
  const [onlySaved, setOnlySaved] = useState(false);
  const [flipped, setFlipped] = useState<Record<string, boolean>>({});
  const [error, setError] = useState<string | null>(null);

  const [aiWord, setAiWord] = useState('');
  const [aiResult, setAiResult] = useState<AiWord | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [setupIssue, setSetupIssue] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await api<{ words: Word[] }>(`/vocabulary?q=${encodeURIComponent(query)}&level=${encodeURIComponent(level)}`);
      setWords(data.words ?? []);
    } catch (err) {
      setError(errorMessage(err));
    }
  }, [query, level]);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 250);
    return () => window.clearTimeout(timer);
  }, [load]);

  async function toggleSave(word: Word) {
    setWords((prev) => prev?.map((w) => (w.id === word.id ? { ...w, saved: !w.saved } : w)) ?? null);
    try {
      if (word.saved) await api(`/vocabulary/${word.id}/save`, { method: 'DELETE' });
      else {
        const result = await api<{ unlocked?: string[] }>(`/vocabulary/${word.id}/save`, { method: 'POST', body: {} });
        result.unlocked?.forEach((badge) => toast.success(`Achievement unlocked: ${badge}`));
      }
    } catch (err) {
      toast.error(errorMessage(err));
      void load();
    }
  }

  async function explain() {
    if (!aiWord.trim()) return;
    setAiBusy(true);
    setAiError(null);
    setSetupIssue(false);
    setAiResult(null);
    try {
      const result = await api<AiWord>('/ai/vocabulary', { body: { word: aiWord.trim() } });
      setAiResult(result);
    } catch (err) {
      if (err instanceof ApiError && err.isAiSetupIssue) setSetupIssue(true);
      setAiError(errorMessage(err));
    } finally {
      setAiBusy(false);
    }
  }

  const visible = (words ?? []).filter((w) => (onlySaved ? w.saved : true));

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-extrabold">Vocabulary</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Tap a card to flip it, save the words you want to master.</p>
      </div>

      <Card>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input className="field" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search a word or meaning…" />
          <select className="field sm:w-40" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="">All levels</option>
            {['Beginner', 'Elementary', 'Intermediate', 'Advanced'].map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>
        <div className="mt-2 flex items-center gap-2">
          <button
            onClick={() => setOnlySaved((v) => !v)}
            className={`rounded-full px-3 py-1.5 text-[11px] font-bold ${onlySaved ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500 dark:bg-white/10 dark:text-slate-300'}`}
          >
            ⭐ Saved only
          </button>
          <span className="text-[11px] font-semibold text-slate-400">{visible.length} words</span>
        </div>
      </Card>

      <Card>
        <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Ask NOVA about any word</p>
        <div className="mt-1.5 flex gap-2">
          <input
            className="field"
            value={aiWord}
            onChange={(e) => setAiWord(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && explain()}
            placeholder="e.g. negotiate"
          />
          <Button onClick={explain} disabled={!aiWord.trim() || aiBusy} className="shrink-0">
            {aiBusy ? <Spinner /> : 'Explain'}
          </Button>
        </div>
        {setupIssue && <div className="mt-2"><AISetupNotice /></div>}
        {aiError && !setupIssue && <p className="mt-2 text-xs font-semibold text-rose-600 dark:text-rose-300">{aiError}</p>}
        {aiResult && (
          <div className="mt-3 rounded-2xl bg-slate-50 p-3 dark:bg-white/5">
            <div className="flex items-center justify-between">
              <p className="font-display text-sm font-extrabold">{aiResult.word}</p>
              <button onClick={() => speak(aiResult.word, { rate: 0.85 })} className="text-sm" aria-label="Listen">🔊</button>
            </div>
            <p className="text-xs font-bold text-brand-600 dark:text-brand-300">
              {native}: {aiResult.translation}
            </p>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{aiResult.explanation}</p>
            <p className="mt-1 text-[11px] italic text-slate-500 dark:text-slate-400">{aiResult.example_native}</p>
            <p className="mt-1 text-[11px] font-semibold text-violet-600 dark:text-violet-300">💡 {aiResult.usage_tip}</p>
          </div>
        )}
      </Card>

      {error && <EmptyState icon="🔤" title="Could not load vocabulary" body={error} action={<Button onClick={load}>Retry</Button>} />}

      {!words && !error && (
        <div className="flex items-center justify-center py-16 text-sm font-semibold text-slate-500">
          <Spinner /> Loading words…
        </div>
      )}

      <div className="grid gap-2.5 sm:grid-cols-2">
        {visible.map((word) => {
          const isFlipped = flipped[word.id];
          const translation = word.translations?.[native];
          return (
            <Card key={word.id} className="p-3.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="font-display text-sm font-extrabold">{word.word}</p>
                    <Badge>{word.level}</Badge>
                  </div>
                  <p className="text-[11px] font-semibold text-brand-600 dark:text-brand-300">
                    {word.pronunciation}
                    {word.partOfSpeech ? ` · ${word.partOfSpeech}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button onClick={() => speak(word.word, { rate: 0.85 })} disabled={!supported} className="rounded-lg px-1.5 py-1 text-sm" aria-label="Listen">
                    🔊
                  </button>
                  <button
                    onClick={() => toggleSave(word)}
                    className={`rounded-lg px-1.5 py-1 text-sm ${word.saved ? 'text-amber-500' : 'text-slate-300'}`}
                    aria-label={word.saved ? 'Remove from saved' : 'Save word'}
                  >
                    {word.saved ? '★' : '☆'}
                  </button>
                </div>
              </div>

              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300">{word.meaning}</p>

              <button onClick={() => setFlipped((prev) => ({ ...prev, [word.id]: !prev[word.id] }))} className="mt-1.5 text-[11px] font-bold text-brand-600 dark:text-brand-300">
                {isFlipped ? 'Hide details' : 'Show details'}
              </button>

              {isFlipped && (
                <div className="mt-1.5 space-y-1 border-t border-slate-100 pt-1.5 text-[11px] dark:border-white/10">
                  {translation && (
                    <p>
                      <span className="font-bold">{native}:</span> {translation}
                    </p>
                  )}
                  <p className="italic text-slate-500 dark:text-slate-400">“{word.example}”</p>
                  {word.synonyms?.length > 0 && <p className="text-mint-700 dark:text-mint-300">= {word.synonyms.join(', ')}</p>}
                  {word.antonyms?.length > 0 && <p className="text-rose-600 dark:text-rose-300">≠ {word.antonyms.join(', ')}</p>}
                </div>
              )}
            </Card>
          );
        })}
      </div>

      {words && visible.length === 0 && <EmptyState icon="🔍" title="No words found" body="Try another search or clear the filters." />}
    </div>
  );
}
