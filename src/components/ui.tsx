import { useEffect, type ButtonHTMLAttributes, type ReactNode } from 'react';

export function Spinner({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
      aria-hidden="true"
    />
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'mint' | 'danger' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  full?: boolean;
};

export function Button({ variant = 'primary', size = 'md', loading, full, className = '', children, disabled, ...rest }: ButtonProps) {
  const variants: Record<string, string> = {
    primary:
      'bg-gradient-to-r from-brand-500 to-violet-500 text-white shadow-lg shadow-brand-600/25 hover:brightness-110 active:scale-[0.99]',
    mint: 'bg-gradient-to-r from-mint-500 to-emerald-500 text-white shadow-lg shadow-emerald-600/25 hover:brightness-110',
    secondary:
      'bg-white text-slate-800 border border-slate-200 hover:bg-slate-50 dark:bg-white/10 dark:text-slate-100 dark:border-white/10 dark:hover:bg-white/15',
    outline: 'border border-brand-400/60 text-brand-600 hover:bg-brand-50 dark:text-brand-200 dark:hover:bg-white/5',
    ghost: 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-white/10',
    danger: 'bg-rose-500 text-white hover:bg-rose-600',
  };
  const sizes: Record<string, string> = {
    sm: 'px-3 py-1.5 text-xs',
    md: 'px-4 py-2.5 text-sm',
    lg: 'px-6 py-3.5 text-[15px]',
  };
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-2xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${sizes[size]} ${full ? 'w-full' : ''} ${className}`}
      disabled={disabled || loading}
      {...rest}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

export function Card({ children, className = '', hover = false }: { children: ReactNode; className?: string; hover?: boolean }) {
  return <div className={`card p-5 ${hover ? 'card-hover' : ''} ${className}`}>{children}</div>;
}

export function Badge({ children, tone = 'brand' }: { children: ReactNode; tone?: 'brand' | 'mint' | 'amber' | 'slate' | 'rose' | 'violet' | 'default' }) {
  const tones: Record<string, string> = {
    brand: 'bg-brand-500/12 text-brand-600 dark:text-brand-200',
    mint: 'bg-mint-500/15 text-emerald-600 dark:text-mint-400',
    amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
    slate: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
    rose: 'bg-rose-500/15 text-rose-600 dark:text-rose-300',
    violet: 'bg-violet-500/15 text-violet-600 dark:text-violet-300',
    default: 'bg-slate-500/10 text-slate-600 dark:text-slate-300',
  };
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${tones[tone]}`}>{children}</span>;
}

export function ProgressBar({
  value,
  tone = 'brand',
  label,
  className = '',
}: {
  value: number;
  tone?: 'brand' | 'mint' | 'amber';
  label?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  const tones: Record<string, string> = {
    brand: 'from-brand-500 to-violet-500',
    mint: 'from-mint-500 to-emerald-400',
    amber: 'from-amber-400 to-orange-400',
  };
  return (
    <div className={className}>
      {label && (
        <div className="mb-1 flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
          <span>{label}</span>
          <span>{pct}%</span>
        </div>
      )}
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-white/10">
        <div className={`h-full rounded-full bg-gradient-to-r ${tones[tone]} transition-all duration-500`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function ScoreRing({ score, value, size = 96, label }: { score?: number; value?: number; size?: number; label?: string }) {
  const radius = size / 2 - 8;
  const circumference = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, score ?? value ?? 0));
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} strokeWidth={8} className="stroke-slate-200 dark:stroke-white/10" fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={8}
          fill="none"
          strokeLinecap="round"
          stroke="url(#ringGradient)"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (pct / 100) * circumference}
        />
        <defs>
          <linearGradient id="ringGradient" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-xl font-bold">{Math.round(pct)}</span>
        {label && <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</span>}
      </div>
    </div>
  );
}

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{hint}</span>}
    </label>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: string; title: string; body: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 p-8 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-500/10 text-2xl">{icon}</div>
      <h3 className="font-display text-lg font-bold">{title}</h3>
      <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">{body}</p>
      {action}
    </div>
  );
}

export function SectionHeading({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-xl font-bold tracking-tight sm:text-2xl">{title}</h2>
        {subtitle && <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function Stat({
  label,
  value,
  icon,
  hint,
  tone = 'brand',
}: {
  label: string;
  value: string | number;
  icon?: string;
  hint?: string;
  tone?: 'brand' | 'mint' | 'amber';
}) {
  const tones: Record<string, string> = {
    brand: 'bg-brand-500/12 text-brand-600 dark:text-brand-200',
    mint: 'bg-mint-500/15 text-emerald-600 dark:text-mint-400',
    amber: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
  };
  return (
    <div className="card flex items-center gap-3 p-4">
      {icon && (
        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg ${tones[tone]}`}>{icon}</div>
      )}
      <div className="min-w-0">
        <div className="font-display text-lg font-bold leading-tight">{value}</div>
        <div className="truncate text-[11px] font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</div>
        {hint && <div className="truncate text-[10px] text-slate-400 dark:text-slate-500">{hint}</div>}
      </div>
    </div>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/60 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        className="animate-in-up card w-full max-w-lg rounded-b-none p-5 sm:rounded-3xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="font-display text-lg font-bold">{title}</h3>
          <button onClick={onClose} className="rounded-full p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10" aria-label="Close">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="no-scrollbar flex gap-1 overflow-x-auto rounded-2xl bg-slate-100 p-1 dark:bg-white/5">
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          className={`whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition ${
            value === option.value
              ? 'bg-white text-brand-600 shadow-sm dark:bg-white/15 dark:text-white'
              : 'text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200'
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Equalizer({ active }: { active: boolean }) {
  return (
    <span className="flex h-4 items-center gap-[3px]" aria-hidden="true">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className={`w-[3px] rounded-full bg-current ${active ? 'eq-bar' : 'opacity-40'}`}
          style={{ height: 16, animationDelay: `${i * 0.12}s` }}
        />
      ))}
    </span>
  );
}
