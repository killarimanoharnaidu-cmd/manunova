import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { tokenStore } from './api';

/**
 * Server voice is used when a speech provider key is configured; otherwise the
 * browser engine speaks. The probe is cached so it costs one request per session.
 */
let serverVoiceProbe: Promise<boolean> | null = null;
function serverVoiceAvailable(): Promise<boolean> {
  if (serverVoiceProbe) return serverVoiceProbe;
  const token = tokenStore.get();
  if (!token) return Promise.resolve(false);
  serverVoiceProbe = fetch('/api/ai/providers', { headers: { authorization: `Bearer ${token}` } })
    .then((res) => (res.ok ? res.json() : null))
    .then((data: any) => Boolean(data?.speech?.synthesisMode === 'server'))
    .catch(() => false);
  return serverVoiceProbe;
}

/**
 * Speech-to-text via the browser SpeechRecognition API (Chrome/Edge/Android Chrome).
 * Nothing is faked: if the browser has no recognition engine, `supported` is false and the UI says so.
 */
export function useSpeechRecognition(lang = 'en-US') {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const [error, setError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);
  const finalRef = useRef('');

  useEffect(() => {
    const w = window as any;
    const Impl = w.SpeechRecognition || w.webkitSpeechRecognition;
    setSupported(Boolean(Impl));
  }, []);

  const stop = useCallback(() => {
    try {
      recognitionRef.current?.stop();
    } catch {
      /* ignore */
    }
    setListening(false);
  }, []);

  const reset = useCallback(() => {
    finalRef.current = '';
    setTranscript('');
    setInterim('');
    setError(null);
  }, []);

  const start = useCallback(() => {
    const w = window as any;
    const Impl = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Impl) {
      setError('This browser cannot record speech. Try Chrome on desktop or Android.');
      return false;
    }
    reset();
    const recognition = new Impl();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: any) => {
      let finalText = '';
      let interimText = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        if (result.isFinal) finalText += result[0].transcript;
        else interimText += result[0].transcript;
      }
      if (finalText) {
        finalRef.current = `${finalRef.current} ${finalText}`.replace(/\s+/g, ' ').trim();
        setTranscript(finalRef.current);
      }
      setInterim(interimText);
    };

    recognition.onerror = (event: any) => {
      const code = event?.error ?? 'unknown';
      const map: Record<string, string> = {
        'not-allowed': 'Microphone permission was blocked. Allow the microphone in your browser settings and try again.',
        'service-not-allowed': 'Speech recognition is blocked by the browser. Try Chrome.',
        'no-speech': 'I did not hear anything. Tap the microphone and speak clearly.',
        'audio-capture': 'No microphone was found. Connect a microphone and try again.',
        network: 'Speech recognition needs a network connection in this browser.',
      };
      setError(map[code] ?? `Speech recognition error: ${code}`);
      setListening(false);
    };

    recognition.onend = () => setListening(false);

    try {
      recognition.start();
      recognitionRef.current = recognition;
      setListening(true);
      setError(null);
      return true;
    } catch (err) {
      setError((err as Error).message || 'Could not start the microphone.');
      return false;
    }
  }, [lang, reset]);

  useEffect(() => () => stop(), [stop]);

  return { supported, listening, transcript, interim, error, start, stop, reset, setTranscript };
}

/** Text-to-speech via the browser speechSynthesis engine. */
export function useSpeech() {
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    setSupported(true);
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
      window.speechSynthesis.cancel();
    };
  }, []);

  const audioRef = useRef<HTMLAudioElement | null>(null);

  const browserSpeak = useCallback(
    (text: string, opts: { rate?: number; lang?: string; accent?: 'American' | 'British' } = {}) => {
      if (!('speechSynthesis' in window) || !text.trim()) {
        setSpeaking(false);
        return;
      }
      const utterance = new SpeechSynthesisUtterance(text);
      const lang = opts.lang ?? (opts.accent === 'British' ? 'en-GB' : 'en-US');
      utterance.lang = lang;
      utterance.rate = Math.min(2, Math.max(0.5, opts.rate ?? 1));
      utterance.pitch = 1;
      const available = window.speechSynthesis.getVoices();
      const preferred =
        available.find((v) => v.lang === lang && /female|google|samantha|zira/i.test(v.name)) ??
        available.find((v) => v.lang === lang) ??
        available.find((v) => v.lang.startsWith(lang.slice(0, 2)));
      if (preferred) utterance.voice = preferred;
      utterance.onstart = () => setSpeaking(true);
      utterance.onend = () => setSpeaking(false);
      utterance.onerror = () => setSpeaking(false);
      window.speechSynthesis.speak(utterance);
    },
    [],
  );

  const speak = useCallback(
    (text: string, opts: { rate?: number; lang?: string; accent?: 'American' | 'British' } = {}) => {
      const clean = text.trim();
      if (!clean) return;
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
      setSpeaking(true);

      void (async () => {
        if (await serverVoiceAvailable()) {
          const token = tokenStore.get();
          try {
            const res = await fetch('/api/ai/speak', {
              method: 'POST',
              headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
              body: JSON.stringify({ text: clean, speed: Math.min(1.5, Math.max(0.5, opts.rate ?? 1)) }),
            });
            if (res.ok) {
              const data: any = await res.json();
              const binary = atob(data.audio);
              const bytes = new Uint8Array(binary.length);
              for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
              const url = URL.createObjectURL(new Blob([bytes], { type: data.mime || 'audio/mpeg' }));
              const audio = new Audio(url);
              audioRef.current = audio;
              audio.onended = () => {
                setSpeaking(false);
                URL.revokeObjectURL(url);
              };
              audio.onerror = () => {
                URL.revokeObjectURL(url);
                browserSpeak(clean, opts);
              };
              await audio.play();
              return;
            }
          } catch {
            /* fall back to the browser voice below */
          }
        }
        browserSpeak(clean, opts);
      })();
    },
    [browserSpeak],
  );

  const cancel = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    setSpeaking(false);
  }, []);

  const voiceOptions = useMemo(
    () => voices.filter((v) => v.lang.startsWith('en')).map((v) => ({ name: v.name, lang: v.lang })),
    [voices],
  );

  return { speak, cancel, speaking, supported, voiceOptions };
}

/** Simple word-level accuracy used by pronunciation practice (word matching, not phoneme analysis). */
export function compareWords(target: string, spoken: string) {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9'\s]/g, ' ')
      .split(/\s+/)
      .filter(Boolean);
  const targetWords = norm(target);
  const spokenWords = norm(spoken);
  const pool = [...spokenWords];
  const matched: string[] = [];
  const missing: string[] = [];
  for (const word of targetWords) {
    const index = pool.indexOf(word);
    if (index >= 0) {
      matched.push(word);
      pool.splice(index, 1);
    } else {
      missing.push(word);
    }
  }
  const accuracy = targetWords.length ? Math.round((matched.length / targetWords.length) * 100) : 0;
  return { accuracy, matched, missing };
}
