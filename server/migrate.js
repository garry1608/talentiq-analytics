import 'dotenv/config';
import { closeDb, getDbDriver, runMigrations } from './db.js';

async function main() {
  const driver = getDbDriver();
  console.log(`[migrate] Running idempotent schema migration using driver: ${driver}`);
  await runMigrations();
  console.log('[migrate] Schema migration completed successfully.');
  await closeDb();
}

main().catch(async (err) => {
  console.error('[migrate] Migration failed:', err.message);
  await closeDb();
  process.exit(1);
});
