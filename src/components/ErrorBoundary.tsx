import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = { children: ReactNode };
type State = { error: Error | null };

/**
 * Keeps a single broken page from blanking the whole app.
 * Without this, any render error unmounts the React tree and the user sees an
 * empty black screen with no way back.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // Keep the console useful for support without exposing anything private.
    console.error('Page crashed:', error.message, info.componentStack);
  }

  private reset = () => {
    this.setState({ error: null });
  };

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;

    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6 dark:bg-slate-950">
        <div className="w-full max-w-md rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-xl dark:border-white/10 dark:bg-white/5">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/10 text-2xl">⚠️</div>
          <h1 className="mt-3 font-display text-lg font-extrabold text-slate-900 dark:text-white">This screen hit a problem</h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            NOVA could not draw this page. Your account and progress are safe — try again or go back home.
          </p>
          <p className="mt-2 rounded-xl bg-slate-100 px-3 py-2 text-left text-[11px] font-mono text-slate-500 dark:bg-white/10 dark:text-slate-400">
            {error.message}
          </p>
          <div className="mt-4 flex justify-center gap-2">
            <button
              onClick={this.reset}
              className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-bold text-white hover:bg-brand-700"
            >
              Try again
            </button>
            <button
              onClick={() => {
                this.reset();
                window.location.href = '/app';
              }}
              className="rounded-xl bg-slate-100 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-200 dark:bg-white/10 dark:text-slate-200"
            >
              Back to home
            </button>
          </div>
        </div>
      </div>
    );
  }
}
