export type ApiErrorInfo = { error: string; message: string; requiredEnvironment?: string[] };

export class ApiError extends Error {
  status: number;
  code: string;
  requiredEnvironment: string[];

  constructor(status: number, code: string, message: string, requiredEnvironment: string[] = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.requiredEnvironment = requiredEnvironment;
  }

  get isAiSetupIssue() {
    return this.code === 'ai_not_configured';
  }
}

const TOKEN_KEY = 'nova.token';

export const tokenStore = {
  get(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set(token: string) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
    } catch {
      /* storage can be blocked in private mode */
    }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* ignore */
    }
  },
};

type Options = { method?: string; body?: unknown; signal?: AbortSignal };

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: options.method ?? (options.body !== undefined ? 'POST' : 'GET'),
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
    throw new ApiError(0, 'network_error', 'You appear to be offline. Check your connection and try again.');
  }

  const raw = await response.text();
  let data: any = null;
  if (raw) {
    try {
      data = JSON.parse(raw);
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    const info: ApiErrorInfo = data ?? { error: 'request_failed', message: `Request failed (${response.status}).` };
    // Only a genuine session rejection signs the user out. An AI/provider or
    // validation 401 must never clear a perfectly valid login.
    if (response.status === 401 && token && (info.error === 'unauthorized' || info.error === 'session_invalid')) {
      tokenStore.clear();
    }
    throw new ApiError(
      response.status,
      info.error ?? 'request_failed',
      info.message ?? `Request failed (${response.status}).`,
      info.requiredEnvironment ?? [],
    );
  }

  return data as T;
}

export const errorMessage = (err: unknown) =>
  err instanceof ApiError ? err.message : err instanceof Error ? err.message : 'Something went wrong. Please try again.';
