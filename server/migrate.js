import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closePool, dbQuery } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const schemaPath = path.resolve(__dirname, '..', 'database', 'schema.sql');

async function runMigrate() {
  const sql = await fs.readFile(schemaPath, 'utf8');
  await dbQuery(sql);
  console.log('[Brasa & Olivo DB] Esquema PostgreSQL aplicado correctamente.');
}

runMigrate()
  .catch((err) => {
    console.error('[Brasa & Olivo DB] Error al migrar:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closePool();
  });
