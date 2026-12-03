import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, errorMessage } from '../lib/api';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';
import { Badge, Button, Card, Field, SectionHeading, Spinner } from '../components/ui';
import { useToast } from '../components/Toast';

const LANGUAGES = ['Telugu', 'Hindi', 'Tamil', 'Kannada', 'Malayalam', 'English'];
const LEVELS = ['Beginner', 'Elementary', 'Intermediate', 'Advanced'];
const GOALS = ['Speak fluently', 'Improve grammar', 'Improve pronunciation', 'Improve vocabulary', 'Prepare for interviews'];
const MINUTES = [5, 10, 15, 30];

export default function Profile() {
  const { session, applySession, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const profile = session?.profile;

  const [name, setName] = useState(profile?.name ?? '');
  const [nativeLanguage, setNativeLanguage] = useState(profile?.nativeLanguage ?? 'Telugu');
  const [englishLevel, setEnglishLevel] = useState(profile?.englishLevel ?? 'Beginner');
  const [goal, setGoal] = useState(profile?.goal ?? 'Speak fluently');
  const [dailyMinutes, setDailyMinutes] = useState(profile?.dailyMinutes ?? 10);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  async function save() {
    setBusy(true);
    try {
      const updated = await api<any>('/auth/profile', {
        method: 'PATCH',
        body: { name, nativeLanguage, englishLevel, goal, dailyMinutes },
      });
      applySession(updated);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function deleteAccount() {
    if (confirmText !== 'DELETE') return;
    setDeleting(true);
    try {
      await api('/auth/account', { method: 'DELETE' });
      logout();
      toast.success('Your account has been deleted.');
      navigate('/');
    } catch (err) {
      toast.error(errorMessage(err));
      setDeleting(false);
    }
  }

  if (!profile) {
    return (
      <div className="flex items-center justify-center py-20 text-sm font-semibold text-slate-500">
        <Spinner /> Loading profile…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-extrabold">Profile</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Keep your learning details accurate so NOVA can adapt.</p>
      </div>

      <Card className="flex items-center gap-3">
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet-600 text-lg font-extrabold text-white">
          {(profile.name || session?.user.email || 'N').slice(0, 1).toUpperCase()}
        </div>
        <div className="min-w-0">
          <p className="truncate font-display text-sm font-extrabold">{profile.name || 'Learner'}</p>
          <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{session?.user.email}</p>
          <div className="mt-1 flex flex-wrap gap-1">
            <Badge tone="brand">{profile.englishLevel}</Badge>
            <Badge tone="violet">{session?.premium ? 'Premium' : 'Free'}</Badge>
            <Badge tone="mint">🔥 {profile.streak}</Badge>
          </div>
        </div>
      </Card>

      <Card className="space-y-3">
        <p className="font-display text-sm font-bold">Learning details</p>
        <Field label="Your name">
          <input className="field" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Native language">
            <select className="field" value={nativeLanguage} onChange={(e) => setNativeLanguage(e.target.value)}>
              {LANGUAGES.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </Field>
          <Field label="English level">
            <select className="field" value={englishLevel} onChange={(e) => setEnglishLevel(e.target.value)}>
              {LEVELS.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Learning goal">
          <select className="field" value={goal} onChange={(e) => setGoal(e.target.value)}>
            {GOALS.map((item) => (
              <option key={item} value={item}>{item}</option>
            ))}
          </select>
        </Field>
        <Field label="Daily goal">
          <div className="flex gap-2">
            {MINUTES.map((item) => (
              <button
                key={item}
                onClick={() => setDailyMinutes(item)}
                className={`flex-1 rounded-xl px-2 py-2 text-[11px] font-bold ${
                  dailyMinutes === item ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300'
                }`}
              >
                {item} min
              </button>
            ))}
          </div>
        </Field>
        <Button onClick={save} disabled={busy} full>
          {busy ? <><Spinner /> Saving…</> : 'Save changes'}
        </Button>
      </Card>

      <Card>
        <p className="font-display text-sm font-bold">Your stats</p>
        <div className="mt-2 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-slate-50 py-2 dark:bg-white/5">
            <p className="font-display text-base font-extrabold">{profile.xp}</p>
            <p className="text-[10px] font-semibold text-slate-400">XP</p>
          </div>
          <div className="rounded-xl bg-slate-50 py-2 dark:bg-white/5">
            <p className="font-display text-base font-extrabold">{profile.streak}</p>
            <p className="text-[10px] font-semibold text-slate-400">Streak</p>
          </div>
          <div className="rounded-xl bg-slate-50 py-2 dark:bg-white/5">
            <p className="font-display text-base font-extrabold">{profile.longestStreak}</p>
            <p className="text-[10px] font-semibold text-slate-400">Best</p>
          </div>
        </div>
        <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
          Theme preference: <span className="font-semibold">{theme}</span> — change it in Settings.
        </p>
      </Card>

      <div>
        <SectionHeading title="Danger zone" subtitle="This cannot be undone." />
        <Card className="border-rose-200 dark:border-rose-500/30">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Deleting your account removes your conversations, progress, saved words and subscription record permanently.
          </p>
          <Field label="Type DELETE to confirm">
            <input className="field" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} placeholder="DELETE" />
          </Field>
          <Button variant="danger" className="mt-2" disabled={confirmText !== 'DELETE' || deleting} onClick={deleteAccount}>
            {deleting ? <><Spinner /> Deleting…</> : 'Delete my account'}
          </Button>
        </Card>
      </div>
    </div>
  );
}
