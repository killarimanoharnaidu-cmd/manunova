import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { useTheme } from '../lib/theme';
import { Modal } from './ui';

const primary = [
  { to: '/app', label: 'Home', icon: '🏠', end: true },
  { to: '/app/tutor', label: 'AI Tutor', icon: '🤖' },
  { to: '/app/lessons', label: 'Lessons', icon: '📚' },
  { to: '/app/progress', label: 'Progress', icon: '📈' },
];

const groups: { title: string; items: { to: string; label: string; icon: string }[] }[] = [
  {
    title: 'Practice',
    items: [
      { to: '/app/speaking', label: 'Speaking', icon: '🎙️' },
      { to: '/app/grammar', label: 'Grammar', icon: '✍️' },
      { to: '/app/vocabulary', label: 'Vocabulary', icon: '🔤' },
      { to: '/app/pronunciation', label: 'Pronunciation', icon: '🗣️' },
      { to: '/app/translation', label: 'Translation', icon: '🌐' },
      { to: '/app/listening', label: 'Listening', icon: '🎧' },
      { to: '/app/reading', label: 'Reading', icon: '📖' },
      { to: '/app/writing', label: 'Writing', icon: '📝' },
    ],
  },
  {
    title: 'Account',
    items: [
      { to: '/app/premium', label: 'Premium', icon: '✨' },
      { to: '/app/profile', label: 'Profile', icon: '👤' },
      { to: '/app/settings', label: 'Settings', icon: '⚙️' },
    ],
  },
];

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link to="/app" className="flex items-center gap-2.5">
      <span className="relative flex h-9 w-9 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 via-violet-500 to-mint-500 text-lg shadow-lg shadow-brand-600/30">
        <span className="absolute inset-0 rounded-2xl ring-1 ring-white/30" />
        <span aria-hidden="true">✦</span>
      </span>
      {!compact && (
        <span className="leading-tight">
          <span className="block font-display text-[15px] font-extrabold tracking-tight">NOVA</span>
          <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-slate-400">English AI</span>
        </span>
      )}
    </Link>
  );
}

export default function AppShell() {
  const { session, logout } = useAuth();
  const { resolved, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const profile = session?.profile;
  const isAdmin = session?.user.role === 'admin';

  const linkClass = (active: boolean) =>
    `flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition ${
      active
        ? 'bg-brand-500/12 text-brand-600 dark:bg-white/10 dark:text-white'
        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/5'
    }`;

  return (
    <div className="app-gradient min-h-dvh">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200/70 bg-white/70 px-4 py-5 backdrop-blur-xl dark:border-white/10 dark:bg-ink-900/60 lg:flex">
        <Logo />
        <nav className="mt-6 flex-1 space-y-6 overflow-y-auto no-scrollbar">
          <div className="space-y-1">
            {primary.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => linkClass(isActive)}>
                <span className="text-base">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </div>
          {groups.map((group) => (
            <div key={group.title}>
              <p className="mb-1 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{group.title}</p>
              <div className="space-y-1">
                {group.items.map((item) => (
                  <NavLink key={item.to} to={item.to} className={({ isActive }) => linkClass(isActive)}>
                    <span className="text-base">{item.icon}</span>
                    {item.label}
                  </NavLink>
                ))}
                {group.title === 'Account' && isAdmin && (
                  <NavLink to="/app/admin" className={({ isActive }) => linkClass(isActive)}>
                    <span className="text-base">🛡️</span>
                    Admin
                  </NavLink>
                )}
              </div>
            </div>
          ))}
        </nav>
        <div className="mt-4 rounded-2xl bg-gradient-to-br from-brand-500/15 to-mint-500/10 p-3">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>🔥 {profile?.streak ?? 0} day streak</span>
            <span>⚡ {profile?.xp ?? 0} XP</span>
          </div>
          <button onClick={() => navigate('/app/premium')} className="mt-2 w-full rounded-xl bg-white/80 py-2 text-xs font-bold text-brand-600 dark:bg-white/10 dark:text-white">
            {session?.premium ? 'Premium active' : 'Go Premium'}
          </button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/80 backdrop-blur-xl dark:border-white/10 dark:bg-ink-900/70">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
            <div className="lg:hidden">
              <Logo compact />
            </div>
            <div className="hidden min-w-0 flex-col lg:flex">
              <span className="truncate font-display text-sm font-bold">
                {profile?.name ? `Hi, ${profile.name.split(' ')[0]}` : 'Welcome to NOVA'}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {profile?.englishLevel ?? 'Beginner'} · {profile?.goal ?? 'Speak fluently'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                onClick={toggle}
                className="rounded-xl p-2 text-lg transition hover:bg-slate-100 dark:hover:bg-white/10"
                aria-label={resolved === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              >
                {resolved === 'dark' ? '☀️' : '🌙'}
              </button>
              <button onClick={() => navigate('/app/profile')} className="rounded-xl p-2 text-lg transition hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Profile">
                👤
              </button>
              <button
                onClick={() => {
                  logout();
                  navigate('/');
                }}
                className="hidden rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10 sm:block"
              >
                Sign out
              </button>
            </div>
          </div>
        </header>

        <main key={location.pathname} className="mx-auto w-full max-w-6xl animate-in-up px-4 pb-28 pt-4 sm:px-6 lg:pb-12">
          <Outlet />
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-xl dark:border-white/10 dark:bg-ink-900/95 lg:hidden">
        <div className="safe-bottom mx-auto flex max-w-md items-stretch justify-between px-2 pt-1.5">
          {primary.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold ${
                  isActive ? 'text-brand-600 dark:text-brand-300' : 'text-slate-500 dark:text-slate-400'
                }`
              }
            >
              <span className="text-lg">{item.icon}</span>
              {item.label}
            </NavLink>
          ))}
          <button
            onClick={() => setMenuOpen(true)}
            className="flex flex-1 flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400"
          >
            <span className="text-lg">☰</span>
            More
          </button>
        </div>
      </nav>

      <Modal open={menuOpen} onClose={() => setMenuOpen(false)} title="All sections">
        <div className="grid grid-cols-2 gap-2">
          {[...primary, ...groups.flatMap((g) => g.items), ...(isAdmin ? [{ to: '/app/admin', label: 'Admin', icon: '🛡️' }] : [])].map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-2 rounded-2xl border border-slate-200/70 px-3 py-3 text-sm font-semibold dark:border-white/10"
            >
              <span>{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </div>
        <button
          onClick={() => {
            logout();
            setMenuOpen(false);
            navigate('/');
          }}
          className="mt-3 w-full rounded-2xl bg-rose-500/10 py-3 text-sm font-bold text-rose-600 dark:text-rose-300"
        >
          Sign out
        </button>
      </Modal>
    </div>
  );
}
