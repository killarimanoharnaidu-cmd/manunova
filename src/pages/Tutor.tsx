import { useEffect, useMemo, useRef, useState } from 'react';
import { api, ApiError, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useSpeech, useSpeechRecognition } from '../lib/speech';
import type { ChatMode, ChatReply } from '../lib/types';
import { Badge, Button, Card, EmptyState, Spinner } from '../components/ui';
import { AISetupNotice } from '../components/AISetupNotice';
import { useToast } from '../components/Toast';

type Message = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  corrections?: { has_errors: boolean; original: string; corrected: string; explanation: string } | null;
  followUp?: string;
  vocabularyTip?: string;
};

const MODES: { id: ChatMode; label: string; icon: string; blurb: string }[] = [
  { id: 'friendly_teacher', label: 'Friendly teacher', icon: '👩‍🏫', blurb: 'Warm, simple explanations at your level.' },
  { id: 'speaking_partner', label: 'Speaking partner', icon: '💬', blurb: 'Casual chat that keeps you talking.' },
  { id: 'grammar_teacher', label: 'Grammar teacher', icon: '✍️', blurb: 'Corrects every mistake and explains why.' },
  { id: 'interview_coach', label: 'Interview coach', icon: '💼', blurb: 'Mock interview questions and feedback.' },
];

const RATES = [0.75, 1, 1.25];

export default function Tutor() {
  const { session } = useAuth();
  const toast = useToast();
  const { speak, cancel, speaking, supported: ttsSupported } = useSpeech();
  const recognition = useSpeechRecognition('en-US');

  const [mode, setMode] = useState<ChatMode>('friendly_teacher');
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [setupIssue, setSetupIssue] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(session?.profile?.prefs?.autoSpeak ?? true);
  const [rate, setRate] = useState(session?.profile?.prefs?.voiceRate ?? 1);
  const [usage, setUsage] = useState<{ used: number; limit: number } | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<{ id: string; mode: string; title: string; created_at: string; message_count: number }[]>([]);

  const scroller = useRef<HTMLDivElement>(null);
  const recognitionBase = useRef('');

  const greeting = useMemo(() => {
    const name = session?.profile?.name?.split(' ')[0];
    return `Hello${name ? ` ${name}` : ''}! I am NOVA, your English teacher. Tell me about your day in English — I will help you say it naturally.`;
  }, [session?.profile?.name]);

  useEffect(() => {
    if (messages.length === 0) {
      setMessages([{ id: 'greeting', role: 'assistant', content: greeting }]);
      if (autoSpeak && ttsSupported) speak(greeting, { rate });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [greeting]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: scroller.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy]);

  // Push recognized speech into the composer when the user stops recording.
  useEffect(() => {
    if (!recognition.listening && recognition.transcript) {
      setDraft(`${recognitionBase.current} ${recognition.transcript}`.replace(/\s+/g, ' ').trim());
    }
  }, [recognition.listening, recognition.transcript]);

  async function loadHistory() {
    try {
      const data = await api<{ conversations: any[] }>('/ai/conversations');
      setHistory(data.conversations ?? []);
      setShowHistory(true);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function openConversation(id: string) {
    try {
      const data = await api<{ conversation: any; messages: any[] }>(`/ai/conversations/${id}`);
      setConversationId(id);
      setMessages(
        data.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: m.content,
          corrections: m.corrections ? JSON.parse(m.corrections) : null,
        })),
      );
      setShowHistory(false);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setError(null);
    setSetupIssue(false);
    setDraft('');
    recognition.reset();
    cancel();

    const userMessage: Message = { id: `u-${Date.now()}`, role: 'user', content: message };
    setMessages((prev) => [...prev, userMessage]);
    setBusy(true);

    try {
      const reply = await api<ChatReply>('/ai/chat', { body: { message, mode, conversationId } });
      setConversationId(reply.conversationId);
      setUsage(reply.usage);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: reply.reply,
          corrections: reply.corrections,
          followUp: reply.followUp,
          vocabularyTip: reply.vocabularyTip,
        },
      ]);
      reply.unlocked?.forEach((badge) => toast.success(`Achievement unlocked: ${badge}`));
      if (autoSpeak && ttsSupported) speak(reply.reply, { rate });
    } catch (err) {
      if (err instanceof ApiError && err.isAiSetupIssue) setSetupIssue(true);
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function toggleMic() {
    if (recognition.listening) {
      recognition.stop();
      return;
    }
    cancel();
    recognitionBase.current = draft;
    recognition.start();
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-display text-xl font-extrabold">Talk to NOVA</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {session?.profile?.englishLevel ?? 'Beginner'} · explained in {session?.profile?.nativeLanguage ?? 'English'}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {usage && (
            <Badge tone={usage.used >= usage.limit ? 'rose' : 'default'}>
              {usage.used}/{usage.limit} today
            </Badge>
          )}
          <Button variant="ghost" size="sm" onClick={loadHistory}>
            🕘 History
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setMessages([{ id: `greeting-${Date.now()}`, role: 'assistant', content: greeting }]);
              setConversationId(null);
              setError(null);
            }}
          >
            ＋ New
          </Button>
        </div>
      </div>

      {showHistory && (
        <Card>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-sm font-bold">Saved conversations</p>
            <button onClick={() => setShowHistory(false)} className="text-xs font-semibold text-slate-400">Close</button>
          </div>
          {history.length === 0 ? (
            <p className="text-xs text-slate-500">No saved conversations yet.</p>
          ) : (
            <div className="max-h-56 space-y-1.5 overflow-y-auto">
              {history.map((item) => (
                <button
                  key={item.id}
                  onClick={() => openConversation(item.id)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-left text-xs dark:bg-white/5"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{item.title}</span>
                    <span className="block text-[10px] text-slate-400">
                      {item.mode} · {item.message_count} messages
                    </span>
                  </span>
                  <span className="text-slate-400">→</span>
                </button>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Modes */}
      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {MODES.map((item) => (
          <button
            key={item.id}
            onClick={() => setMode(item.id)}
            className={`shrink-0 rounded-2xl border px-3 py-2 text-left transition ${
              mode === item.id
                ? 'border-brand-500 bg-brand-500/10'
                : 'border-slate-200/80 bg-white/70 dark:border-white/10 dark:bg-white/5'
            }`}
          >
            <span className="block text-xs font-bold">
              {item.icon} {item.label}
            </span>
            <span className="block max-w-[11rem] text-[10px] leading-tight text-slate-400">{item.blurb}</span>
          </button>
        ))}
      </div>

      {setupIssue && <AISetupNotice />}
      {!ttsSupported && (
        <Card className="border-amber-400/40 bg-amber-500/10 py-2.5">
          <p className="text-xs font-semibold text-amber-700 dark:text-amber-300">
            Your browser has no speech synthesis voice, so NOVA cannot read replies aloud here. Text chat still works.
          </p>
        </Card>
      )}

      {/* Chat */}
      <Card className="flex h-[58vh] min-h-[360px] flex-col overflow-hidden p-0">
        <div ref={scroller} className="flex-1 space-y-3 overflow-y-auto p-3.5">
          {messages.map((message) => (
            <div key={message.id} className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] ${message.role === 'user' ? 'items-end' : 'items-start'} flex flex-col gap-1.5`}>
                <div
                  className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                    message.role === 'user'
                      ? 'rounded-br-sm bg-brand-600 text-white'
                      : 'rounded-bl-sm bg-slate-100 text-slate-800 dark:bg-white/10 dark:text-slate-100'
                  }`}
                >
                  {message.content}
                </div>

                {message.role === 'assistant' && message.corrections?.has_errors && (
                  <div className="rounded-2xl border border-mint-400/40 bg-mint-500/10 px-3 py-2 text-xs">
                    <p className="font-bold text-mint-700 dark:text-mint-300">✍️ Correction</p>
                    <p className="mt-0.5 line-through opacity-60">{message.corrections.original}</p>
                    <p className="font-semibold">{message.corrections.corrected}</p>
                    {message.corrections.explanation && <p className="mt-0.5 text-slate-500 dark:text-slate-400">{message.corrections.explanation}</p>}
                  </div>
                )}
                {message.role === 'assistant' && message.vocabularyTip && (
                  <p className="rounded-xl bg-violet-500/10 px-3 py-1.5 text-[11px] font-medium text-violet-700 dark:text-violet-300">
                    🔤 {message.vocabularyTip}
                  </p>
                )}

                {message.role === 'assistant' && (
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => speak(message.content, { rate })}
                      className="rounded-lg px-1.5 py-0.5 text-[11px] font-semibold text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10"
                    >
                      🔊 Repeat
                    </button>
                    {message.followUp && (
                      <button
                        onClick={() => send(message.followUp!)}
                        className="rounded-lg px-1.5 py-0.5 text-[11px] font-semibold text-brand-600 hover:bg-brand-500/10 dark:text-brand-300"
                      >
                        ↪ {message.followUp.length > 40 ? `${message.followUp.slice(0, 40)}…` : message.followUp}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}

          {busy && (
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-400">
              <Spinner /> NOVA is thinking…
            </div>
          )}
          {error && !setupIssue && (
            <div role="alert" className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-300">
              {error}
            </div>
          )}
        </div>

        {/* Composer */}
        <div className="border-t border-slate-200/80 p-2.5 dark:border-white/10">
          {recognition.listening && (
            <div className="mb-2 flex items-center gap-2 rounded-xl bg-rose-500/10 px-3 py-1.5 text-[11px] font-bold text-rose-600 dark:text-rose-300">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
              </span>
              Listening… {recognition.interim || 'speak now'}
            </div>
          )}
          {recognition.error && (
            <p className="mb-2 rounded-xl bg-amber-500/10 px-3 py-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
              {recognition.error}
            </p>
          )}
          <div className="flex items-end gap-2">
            <button
              onClick={toggleMic}
              disabled={busy}
              aria-label={recognition.listening ? 'Stop recording' : 'Start recording'}
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-lg transition ${
                recognition.listening
                  ? 'bg-rose-500 text-white shadow-lg shadow-rose-500/30'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200'
              }`}
            >
              {recognition.listening ? '⏹' : '🎙️'}
            </button>
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send(draft);
                }
              }}
              rows={1}
              placeholder="Type in English, or tap the mic and speak…"
              className="max-h-28 min-h-11 flex-1 resize-none rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-500 dark:border-white/10 dark:bg-white/5"
            />
            <Button onClick={() => send(draft)} disabled={!draft.trim() || busy} className="h-11 shrink-0">
              Send
            </Button>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[10px] font-semibold text-slate-400">
            <button
              onClick={() => setAutoSpeak((v) => !v)}
              className={`rounded-full px-2 py-1 ${autoSpeak ? 'bg-brand-500/15 text-brand-600 dark:text-brand-300' : 'bg-slate-100 dark:bg-white/10'}`}
            >
              {autoSpeak ? '🔊 Voice replies on' : '🔇 Voice replies off'}
            </button>
            <div className="flex items-center gap-1">
              <span>Speed</span>
              {RATES.map((value) => (
                <button
                  key={value}
                  onClick={() => setRate(value)}
                  className={`rounded-full px-2 py-1 ${rate === value ? 'bg-brand-500/15 text-brand-600 dark:text-brand-300' : 'bg-slate-100 dark:bg-white/10'}`}
                >
                  {value}×
                </button>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {!recognition.supported && (
        <EmptyState
          icon="🎙️"
          title="Voice input needs Chrome or Edge"
          body="This browser does not expose speech recognition. You can still chat by typing — open NOVA in Chrome on Android or desktop for live voice conversation."
        />
      )}
    </div>
  );
}
