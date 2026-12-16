import pg from 'pg';

const { Pool } = pg;

let pool = null;

export function isDatabaseConfigured() {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim());
}

function shouldUseSsl(connectionString) {
  if (!connectionString) return false;
  if (process.env.PGSSLMODE === 'disable') return false;
  if (process.env.PGSSLMODE === 'require') return true;
  const lower = connectionString.toLowerCase();
  const isLocal =
    lower.includes('localhost') ||
    lower.includes('127.0.0.1') ||
    lower.includes('@postgres:');
  return !isLocal || lower.includes('sslmode=require');
}

export function getPool() {
  if (!isDatabaseConfigured()) {
    throw new Error(
      'DATABASE_URL no está configurada. Crea un archivo .env a partir de .env.example.',
    );
  }
  if (!pool) {
    const connectionString = process.env.DATABASE_URL.trim();
    pool = new Pool({
      connectionString,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 5_000,
      ...(shouldUseSsl(connectionString)
        ? { ssl: { rejectUnauthorized: false } }
        : {}),
    });
  }
  return pool;
}

export async function dbQuery(text, params = []) {
  const activePool = getPool();
  return activePool.query(text, params);
}

export async function closePool() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
