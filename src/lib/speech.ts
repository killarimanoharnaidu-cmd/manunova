import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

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

  const speak = useCallback(
    (text: string, opts: { rate?: number; lang?: string; accent?: 'American' | 'British' } = {}) => {
      if (!('speechSynthesis' in window) || !text.trim()) return;
      window.speechSynthesis.cancel();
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

  const cancel = useCallback(() => {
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
