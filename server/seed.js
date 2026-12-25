import 'dotenv/config';
import { closeDb, getDbDriver, runMigrations, seedIfEmpty } from './db.js';

async function main() {
  const driver = getDbDriver();
  console.log(`[seed] Checking database (${driver}) for missing demo records...`);
  await runMigrations();
  await seedIfEmpty();
  console.log('[seed] Idempotent seed complete (existing production records were not overwritten).');
  await closeDb();
}

main().catch(async (err) => {
  console.error('[seed] Seed failed:', err.message);
  await closeDb();
  process.exit(1);
});
