import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';
import { Badge, Button, Card, SectionHeading, Spinner } from '../components/ui';
import { useToast } from '../components/Toast';

export default function Settings() {
  const { session, applySession, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const prefs = session?.profile?.prefs ?? {};

  const [voiceRate, setVoiceRate] = useState(prefs.voiceRate ?? 1);
  const [accent, setAccent] = useState<'American' | 'British'>(prefs.accent ?? 'American');
  const [autoSpeak, setAutoSpeak] = useState(prefs.autoSpeak ?? true);
  const [englishOnly, setEnglishOnly] = useState(prefs.englishOnly ?? false);
  const [rememberProgress, setRememberProgress] = useState(prefs.rememberProgress ?? true);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    try {
      const updated = await api<any>('/auth/profile', {
        method: 'PATCH',
        body: { prefs: { voiceRate, accent, autoSpeak, englishOnly, rememberProgress, theme } },
      });
      applySession(updated);
      toast.success('Preferences saved');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const integrations = session?.integrations;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-extrabold">Settings</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Tune the app to how you like to learn.</p>
      </div>

      <Card>
        <p className="font-display text-sm font-bold">Appearance</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {(['light', 'dark', 'system'] as const).map((item) => (
            <button
              key={item}
              onClick={() => setTheme(item)}
              className={`rounded-xl px-2 py-2 text-[11px] font-bold capitalize ${
                theme === item ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
              }`}
            >
              {item === 'light' ? '☀️ Light' : item === 'dark' ? '🌙 Dark' : '🖥️ System'}
            </button>
          ))}
        </div>
      </Card>

      <Card className="space-y-3">
        <p className="font-display text-sm font-bold">Voice & speaking</p>
        <div>
          <div className="mb-1 flex justify-between text-[11px] font-semibold">
            <span className="text-slate-500 dark:text-slate-400">NOVA's speaking speed</span>
            <span>{voiceRate.toFixed(2)}×</span>
          </div>
          <input type="range" min={0.6} max={1.3} step={0.05} value={voiceRate} onChange={(e) => setVoiceRate(Number(e.target.value))} className="w-full" />
        </div>
        <div>
          <span className="label">Accent preference</span>
          <div className="flex gap-2">
            {(['American', 'British'] as const).map((item) => (
              <button
                key={item}
                onClick={() => setAccent(item)}
                className={`flex-1 rounded-xl px-2 py-2 text-[11px] font-bold ${
                  accent === item ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                }`}
              >
                {item === 'American' ? '🇺🇸 American' : '🇬🇧 British'}
              </button>
            ))}
          </div>
        </div>
        {[
          { label: 'Speak NOVA replies automatically', value: autoSpeak, set: setAutoSpeak },
          { label: 'English-only tutor mode', value: englishOnly, set: setEnglishOnly },
          { label: 'Let NOVA remember my progress', value: rememberProgress, set: setRememberProgress },
        ].map((row) => (
          <label key={row.label} className="flex cursor-pointer items-center justify-between rounded-xl bg-slate-50 px-3 py-2 dark:bg-white/5">
            <span className="text-[11px] font-semibold">{row.label}</span>
            <input
              type="checkbox"
              checked={row.value}
              onChange={(e) => row.set(e.target.checked)}
              className="h-4 w-4 accent-brand-600"
            />
          </label>
        ))}
        <Button onClick={save} disabled={busy} full>
          {busy ? <><Spinner /> Saving…</> : 'Save preferences'}
        </Button>
      </Card>

      <Card>
        <p className="font-display text-sm font-bold">Integrations</p>
        <div className="mt-2 space-y-1.5">
          {[
            {
              label: 'AI tutor provider',
              ok: integrations?.ai,
              vars: 'any of OPENAI_API_KEY, GEMINI_API_KEY, ANTHROPIC_API_KEY, GROQ_API_KEY, OPENROUTER_API_KEY, or AI_API_KEY + AI_BASE_URL',
            },
            { label: 'Google sign-in', ok: integrations?.google, vars: 'GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET' },
            { label: 'Payments', ok: integrations?.payments, vars: 'STRIPE_SECRET_KEY, STRIPE_PRICE_ID' },
          ].map((row) => (
            <div key={row.label} className="flex items-start justify-between gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-white/5">
              <div className="min-w-0">
                <p className="text-[11px] font-bold">{row.label}</p>
                {!row.ok && <p className="text-[10px] text-slate-500 dark:text-slate-400">Set {row.vars}</p>}
              </div>
              <Badge tone={row.ok ? 'mint' : 'default'}>{row.ok ? 'Connected' : 'Not configured'}</Badge>
            </div>
          ))}
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Speech recognition and text-to-speech use your browser's built-in voices, so no extra key is needed.
          </p>
        </div>
      </Card>

      <Card>
        <p className="font-display text-sm font-bold">Account</p>
        <div className="mt-2 flex flex-wrap gap-2">
          <Link to="/app/profile"><Button variant="secondary" size="sm">Edit profile</Button></Link>
          <Link to="/app/premium"><Button variant="ghost" size="sm">Manage plan</Button></Link>
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              logout();
              toast.success('Signed out');
            }}
          >
            Sign out
          </Button>
        </div>
      </Card>

      <SectionHeading title="About" subtitle="NOVA English AI · Your Personal AI English Teacher" />
    </div>
  );
}
