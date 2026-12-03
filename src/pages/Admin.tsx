import { useCallback, useEffect, useState } from 'react';
import { api, errorMessage } from '../lib/api';
import { Badge, Button, Card, EmptyState, Spinner, Stat } from '../components/ui';
import { useToast } from '../components/Toast';

type Stats = {
  users: number;
  admins: number;
  premium: number;
  lessons: number;
  vocabulary: number;
  quizzes: number;
  conversations: number;
  messages: number;
  speakingSessions: number;
  activeToday: number;
  aiCallsToday: number;
};

type AdminUser = {
  id: string;
  email: string;
  username: string | null;
  name: string | null;
  role: 'user' | 'admin';
  level: string;
  nativeLanguage: string;
  streak: number;
  xp: number;
  plan: string;
  createdAt: string;
  deleted: boolean;
};

type AdminLesson = { id: string; title: string; level: string; course_title: string | null; order_index: number; xp: number };
type AdminWord = { id: string; word: string; meaning: string; level: string; day_index: number };
type Announcement = { id: string; title: string; body: string; audience: string; active: number; created_at: string };
type UsageRow = { kind: string; total: number };

const TABS = ['Overview', 'Users', 'Lessons', 'Vocabulary', 'Announcements', 'Settings', 'Usage'] as const;
type Tab = (typeof TABS)[number];

export default function Admin() {
  const toast = useToast();
  const [tab, setTab] = useState<Tab>('Overview');
  const [stats, setStats] = useState<Stats | null>(null);
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [lessons, setLessons] = useState<AdminLesson[] | null>(null);
  const [words, setWords] = useState<AdminWord[] | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[] | null>(null);
  const [settings, setSettings] = useState<Record<string, string> | null>(null);
  const [usage, setUsage] = useState<UsageRow[] | null>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ title: '', body: '', audience: 'all' });
  const [settingKey, setSettingKey] = useState('');
  const [settingValue, setSettingValue] = useState('');
  const [wordForm, setWordForm] = useState({ word: '', meaning: '', level: 'Beginner' });

  const loadStats = useCallback(async () => {
    try {
      setStats(await api<Stats>('/admin/stats'));
    } catch (err) {
      setError(errorMessage(err));
    }
  }, []);

  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  useEffect(() => {
    setError(null);
    if (tab === 'Users') {
      api<{ users: AdminUser[] }>(`/admin/users?q=${encodeURIComponent(search)}`)
        .then((data) => setUsers(data.users ?? []))
        .catch((err) => setError(errorMessage(err)));
    }
    if (tab === 'Lessons') {
      api<{ lessons: AdminLesson[] }>('/admin/lessons')
        .then((data) => setLessons(data.lessons ?? []))
        .catch((err) => setError(errorMessage(err)));
    }
    if (tab === 'Vocabulary') {
      api<{ vocabulary: AdminWord[] }>(`/admin/vocabulary?q=${encodeURIComponent(search)}`)
        .then((data) => setWords(data.vocabulary ?? []))
        .catch((err) => setError(errorMessage(err)));
    }
    if (tab === 'Announcements') {
      api<{ announcements: Announcement[] }>('/admin/announcements')
        .then((data) => setAnnouncements(data.announcements ?? []))
        .catch((err) => setError(errorMessage(err)));
    }
    if (tab === 'Settings') {
      api<{ settings: Record<string, string> }>('/admin/settings')
        .then((data) => setSettings(data.settings ?? {}))
        .catch((err) => setError(errorMessage(err)));
    }
    if (tab === 'Usage') {
      api<{ usage: UsageRow[] }>('/admin/usage')
        .then((data) => setUsage(data.usage ?? []))
        .catch((err) => setError(errorMessage(err)));
    }
  }, [tab, search]);

  async function setRole(user: AdminUser, role: 'user' | 'admin') {
    try {
      await api(`/admin/users/${user.id}`, { method: 'PATCH', body: { role } });
      setUsers((prev) => prev?.map((item) => (item.id === user.id ? { ...item, role } : item)) ?? null);
      toast.success(`${user.email} is now ${role}`);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function setPlan(user: AdminUser, plan: string) {
    try {
      await api(`/admin/users/${user.id}`, { method: 'PATCH', body: { plan } });
      setUsers((prev) => prev?.map((item) => (item.id === user.id ? { ...item, plan } : item)) ?? null);
      toast.success(`Plan set to ${plan}`);
      void loadStats();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function removeUser(user: AdminUser) {
    if (!window.confirm(`Delete ${user.email}? This cannot be undone.`)) return;
    try {
      await api(`/admin/users/${user.id}`, { method: 'DELETE' });
      setUsers((prev) => prev?.filter((item) => item.id !== user.id) ?? null);
      toast.success('User deleted');
      void loadStats();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function postAnnouncement() {
    if (!form.title.trim() || !form.body.trim()) return;
    try {
      await api('/admin/announcements', { body: form });
      toast.success('Announcement published');
      setForm({ title: '', body: '', audience: 'all' });
      const data = await api<{ announcements: Announcement[] }>('/admin/announcements');
      setAnnouncements(data.announcements ?? []);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function toggleAnnouncement(item: Announcement) {
    try {
      await api(`/admin/announcements/${item.id}`, { method: 'PATCH', body: { active: !item.active } });
      setAnnouncements((prev) => prev?.map((row) => (row.id === item.id ? { ...row, active: item.active ? 0 : 1 } : row)) ?? null);
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function saveSetting() {
    if (!settingKey.trim()) return;
    try {
      await api('/admin/settings', { method: 'PUT', body: { key: settingKey.trim(), value: settingValue } });
      setSettings((prev) => ({ ...(prev ?? {}), [settingKey.trim()]: settingValue }));
      setSettingKey('');
      setSettingValue('');
      toast.success('Setting saved');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  async function addWord() {
    if (!wordForm.word.trim() || !wordForm.meaning.trim()) return;
    try {
      await api('/admin/vocabulary', { body: wordForm });
      toast.success('Word added');
      setWordForm({ word: '', meaning: '', level: 'Beginner' });
      const data = await api<{ vocabulary: AdminWord[] }>('/admin/vocabulary');
      setWords(data.vocabulary ?? []);
      void loadStats();
    } catch (err) {
      toast.error(errorMessage(err));
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-display text-xl font-extrabold">Admin panel</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Manage content, users, announcements and app settings.</p>
      </div>

      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        {TABS.map((item) => (
          <button
            key={item}
            onClick={() => {
              setTab(item);
              setSearch('');
            }}
            className={`shrink-0 rounded-full px-3 py-1.5 text-[11px] font-bold ${
              tab === item ? 'bg-brand-600 text-white' : 'bg-white/70 text-slate-600 dark:bg-white/10 dark:text-slate-300'
            }`}
          >
            {item}
          </button>
        ))}
      </div>

      {error && <Card className="border-rose-200 dark:border-rose-500/30"><p className="text-xs font-semibold text-rose-600 dark:text-rose-300">{error}</p></Card>}

      {tab === 'Overview' && (
        <>
          {!stats ? (
            <div className="flex items-center justify-center py-16 text-sm font-semibold text-slate-500"><Spinner /> Loading…</div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <Stat label="Users" value={stats.users} hint={`${stats.admins} admins`} />
              <Stat label="Premium" value={stats.premium} hint="Active plans" />
              <Stat label="Active today" value={stats.activeToday} hint="Learners studying" />
              <Stat label="AI calls today" value={stats.aiCallsToday} hint="Provider usage" />
              <Stat label="Lessons" value={stats.lessons} />
              <Stat label="Vocabulary" value={stats.vocabulary} />
              <Stat label="Quizzes" value={stats.quizzes} />
              <Stat label="Speaking" value={stats.speakingSessions} hint={`${stats.messages} messages`} />
            </div>
          )}
          <Card>
            <p className="font-display text-sm font-bold">Admin account</p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              Sign in with username <span className="font-bold">manu</span> to reach this panel. Change the seeded admin password from
              Settings → Environment variables (<span className="font-semibold">ADMIN_PASSWORD</span>) and restart, or reset it in the database.
            </p>
          </Card>
        </>
      )}

      {tab === 'Users' && (
        <>
          <Card>
            <input className="field" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by email, username or name…" />
          </Card>
          {!users ? (
            <div className="flex items-center justify-center py-16 text-sm font-semibold text-slate-500"><Spinner /> Loading users…</div>
          ) : (
            <div className="space-y-2">
              {users.map((user) => (
                <Card key={user.id}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-extrabold">{user.name || user.username || user.email}</p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{user.email}</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <Badge tone={user.role === 'admin' ? 'violet' : 'default'}>{user.role}</Badge>
                        <Badge tone="brand">{user.level}</Badge>
                        <Badge>{user.plan}</Badge>
                        <Badge tone="mint">🔥 {user.streak}</Badge>
                        {user.deleted && <Badge tone="default">deleted</Badge>}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1">
                      <Button size="sm" variant="ghost" onClick={() => setRole(user, user.role === 'admin' ? 'user' : 'admin')}>
                        {user.role === 'admin' ? 'Make user' : 'Make admin'}
                      </Button>
                      <select
                        className="field w-28 py-1 text-[11px]"
                        value={user.plan}
                        onChange={(e) => setPlan(user, e.target.value)}
                      >
                        {['free', 'premium', 'premium_plus'].map((plan) => (
                          <option key={plan} value={plan}>{plan}</option>
                        ))}
                      </select>
                      <Button size="sm" variant="danger" onClick={() => removeUser(user)}>Delete</Button>
                    </div>
                  </div>
                </Card>
              ))}
              {users.length === 0 && <EmptyState icon="👥" title="No users found" body="Try a different search." />}
            </div>
          )}
        </>
      )}

      {tab === 'Lessons' && (
        <>
          {!lessons ? (
            <div className="flex items-center justify-center py-16 text-sm font-semibold text-slate-500"><Spinner /> Loading lessons…</div>
          ) : (
            <Card>
              <p className="font-display text-sm font-bold">{lessons.length} lessons</p>
              <div className="mt-2 space-y-1.5">
                {lessons.map((lesson) => (
                  <div key={lesson.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-white/5">
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold">{lesson.title}</p>
                      <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">{lesson.course_title ?? 'No course'} · #{lesson.order_index}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <Badge tone="brand">{lesson.level}</Badge>
                      <Badge>{lesson.xp} XP</Badge>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}

      {tab === 'Vocabulary' && (
        <>
          <Card>
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Add a word</p>
            <div className="mt-1.5 grid gap-2 sm:grid-cols-4">
              <input className="field" value={wordForm.word} onChange={(e) => setWordForm({ ...wordForm, word: e.target.value })} placeholder="Word" />
              <input className="field" value={wordForm.meaning} onChange={(e) => setWordForm({ ...wordForm, meaning: e.target.value })} placeholder="Meaning" />
              <select className="field" value={wordForm.level} onChange={(e) => setWordForm({ ...wordForm, level: e.target.value })}>
                {['Beginner', 'Elementary', 'Intermediate', 'Advanced'].map((level) => (
                  <option key={level} value={level}>{level}</option>
                ))}
              </select>
              <Button onClick={addWord}>Add word</Button>
            </div>
            <input className="field mt-2" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search vocabulary…" />
          </Card>
          {!words ? (
            <div className="flex items-center justify-center py-16 text-sm font-semibold text-slate-500"><Spinner /> Loading words…</div>
          ) : (
            <Card>
              <div className="space-y-1.5">
                {words.map((word) => (
                  <div key={word.id} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-white/5">
                    <div className="min-w-0">
                      <p className="truncate text-[11px] font-bold">{word.word}</p>
                      <p className="truncate text-[10px] text-slate-500 dark:text-slate-400">{word.meaning}</p>
                    </div>
                    <Badge tone="brand">{word.level}</Badge>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      )}

      {tab === 'Announcements' && (
        <>
          <Card>
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">New announcement</p>
            <input className="field mt-1.5" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Title" />
            <textarea className="field mt-2 min-h-20" value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Message for learners" />
            <div className="mt-2 flex gap-2">
              <select className="field w-32" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
                <option value="all">Everyone</option>
                <option value="free">Free users</option>
                <option value="premium">Premium users</option>
              </select>
              <Button onClick={postAnnouncement}>Publish</Button>
            </div>
          </Card>
          {!announcements ? (
            <div className="flex items-center justify-center py-16 text-sm font-semibold text-slate-500"><Spinner /> Loading…</div>
          ) : (
            <div className="space-y-2">
              {announcements.map((item) => (
                <Card key={item.id}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-extrabold">{item.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-600 dark:text-slate-300">{item.body}</p>
                      <div className="mt-1 flex gap-1">
                        <Badge>{item.audience}</Badge>
                        <Badge tone={item.active ? 'mint' : 'default'}>{item.active ? 'live' : 'hidden'}</Badge>
                      </div>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => toggleAnnouncement(item)}>
                      {item.active ? 'Hide' : 'Show'}
                    </Button>
                  </div>
                </Card>
              ))}
              {announcements.length === 0 && <EmptyState icon="📣" title="No announcements yet" body="Publish one to greet your learners." />}
            </div>
          )}
        </>
      )}

      {tab === 'Settings' && (
        <>
          <Card>
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">Set a value</p>
            <div className="mt-1.5 flex flex-col gap-2 sm:flex-row">
              <input className="field" value={settingKey} onChange={(e) => setSettingKey(e.target.value)} placeholder="key (e.g. maintenance_mode)" />
              <input className="field" value={settingValue} onChange={(e) => setSettingValue(e.target.value)} placeholder="value" />
              <Button onClick={saveSetting}>Save</Button>
            </div>
          </Card>
          {!settings ? (
            <div className="flex items-center justify-center py-16 text-sm font-semibold text-slate-500"><Spinner /> Loading settings…</div>
          ) : (
            <Card>
              <div className="space-y-1.5">
                {Object.entries(settings).map(([key, value]) => (
                  <div key={key} className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-white/5">
                    <p className="truncate text-[11px] font-bold">{key}</p>
                    <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">{value}</p>
                  </div>
                ))}
                {Object.keys(settings).length === 0 && <p className="text-[11px] text-slate-500">No settings stored yet.</p>}
              </div>
            </Card>
          )}
        </>
      )}

      {tab === 'Usage' && (
        <>
          {!usage ? (
            <div className="flex items-center justify-center py-16 text-sm font-semibold text-slate-500"><Spinner /> Loading usage…</div>
          ) : (
            <Card>
              <p className="font-display text-sm font-bold">AI usage by feature</p>
              <div className="mt-2 space-y-1.5">
                {usage.map((row) => (
                  <div key={row.kind} className="flex items-center justify-between rounded-xl bg-slate-50 px-2.5 py-1.5 dark:bg-white/5">
                    <p className="text-[11px] font-semibold">{row.kind}</p>
                    <span className="text-[11px] font-extrabold text-brand-600 dark:text-brand-300">{row.total}</span>
                  </div>
                ))}
                {usage.length === 0 && <p className="text-[11px] text-slate-500">No AI usage recorded yet.</p>}
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
