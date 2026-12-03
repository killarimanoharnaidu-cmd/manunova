import fs from 'node:fs';
import path from 'node:path';
import { config } from './config';
import { schema } from './schema';

export type Row = Record<string, any>;

type Dialect = 'sqlite' | 'postgres';

let dialect: Dialect = config.databaseUrl ? 'postgres' : 'sqlite';

// ---------------------------------------------------------------------------
// SQLite (sql.js - pure wasm, no native build step) implementation
// ---------------------------------------------------------------------------
let sqlDb: any = null;
let saveTimer: NodeJS.Timeout | null = null;
let sqliteFile = config.sqliteFile;

async function initSqlite() {
  const initSqlJs = (await import('sql.js')).default;
  const here = path.dirname(new URL(import.meta.url).pathname);
  const candidates = [
    path.join(here, 'sql-wasm.wasm'),
    path.join(process.cwd(), 'dist/server/sql-wasm.wasm'),
    path.join(process.cwd(), 'node_modules/sql.js/dist/sql-wasm.wasm'),
  ];
  const wasm = candidates.find((p) => fs.existsSync(p));
  if (!wasm) throw new Error('sql-wasm.wasm not found for the local database');
  const SQL = await initSqlJs({ locateFile: () => wasm });
  const file = path.resolve(process.cwd(), sqliteFile);
  if (fs.existsSync(file)) {
    sqlDb = new SQL.Database(fs.readFileSync(file));
  } else {
    sqlDb = new SQL.Database();
  }
  fs.mkdirSync(path.dirname(file), { recursive: true });
}

function persist() {
  if (dialect !== 'sqlite' || !sqlDb) return;
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    try {
      const file = path.resolve(process.cwd(), sqliteFile);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(sqlDb.export()));
    } catch (err) {
      console.error('[db] failed to persist local database', (err as Error).message);
    }
  }, 60);
}

export function flushDatabase() {
  if (dialect === 'sqlite' && sqlDb) {
    try {
      const file = path.resolve(process.cwd(), sqliteFile);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, Buffer.from(sqlDb.export()));
    } catch (err) {
      console.error('[db] flush failed', (err as Error).message);
    }
  }
}

// ---------------------------------------------------------------------------
// Postgres implementation (Supabase or any Postgres via DATABASE_URL)
// ---------------------------------------------------------------------------
let pool: any = null;

async function initPostgres() {
  const pg = await import('pg');
  const Pool = (pg as any).Pool ?? (pg as any).default.Pool;
  pool = new Pool({
    connectionString: config.databaseUrl,
    ssl: /localhost|127\.0\.0\.1/.test(config.databaseUrl) ? false : { rejectUnauthorized: false },
    max: 5,
  });
  await pool.query('SELECT 1');
}

function toPg(sql: string, params: any[]) {
  let i = 0;
  const text = sql.replace(/\?/g, () => `$${++i}`);
  return { text, values: params };
}

// ---------------------------------------------------------------------------
// Public adapter
// ---------------------------------------------------------------------------
export const db = {
  get dialect() {
    return dialect;
  },
  async all<T = Row>(sql: string, params: any[] = []): Promise<T[]> {
    if (dialect === 'postgres') {
      const { text, values } = toPg(sql, params);
      const res = await pool.query(text, values);
      return res.rows as T[];
    }
    const stmt = sqlDb.prepare(sql);
    try {
      stmt.bind(params);
      const out: T[] = [];
      while (stmt.step()) out.push(stmt.getAsObject() as T);
      return out;
    } finally {
      stmt.free();
    }
  },
  async get<T = Row>(sql: string, params: any[] = []): Promise<T | undefined> {
    const rows = await this.all<T>(sql, params);
    return rows[0];
  },
  async run(sql: string, params: any[] = []): Promise<void> {
    if (dialect === 'postgres') {
      const { text, values } = toPg(sql, params);
      await pool.query(text, values);
      return;
    }
    sqlDb.run(sql, params);
    persist();
  },
  async exec(sql: string): Promise<void> {
    if (dialect === 'postgres') {
      await pool.query(sql);
      return;
    }
    sqlDb.run(sql);
    persist();
  },
};

export async function initDatabase() {
  if (dialect === 'postgres') {
    await initPostgres();
  } else {
    await initSqlite();
  }
  for (const statement of schema) {
    await db.exec(statement);
  }
  console.log(`[db] ready (${dialect})`);
}

export async function seedIfNeeded(seed: () => Promise<void>) {
  const row = await db.get<{ c: number }>('SELECT COUNT(*) AS c FROM courses');
  if (!row || Number(row.c) === 0) {
    await seed();
    console.log('[db] seed content inserted');
  }
}

export function uuid() {
  return crypto.randomUUID();
}

export function now() {
  return new Date().toISOString();
}

export function today() {
  return new Date().toISOString().slice(0, 10);
}
