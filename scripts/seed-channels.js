#!/usr/bin/env node
import 'dotenv/config';
import { initBaseTables, upsertChannel } from '../src/lib/baseClient.js';
import { INITIAL_CHANNELS } from '../src/lib/seedData.js';

async function main() {
  const initResult = await initBaseTables();
  console.log(`Base tables initialized (${initResult.mode}): ${initResult.tables.map((t) => `${t.table}:${t.status}`).join(', ')}`);

  for (const channel of INITIAL_CHANNELS) {
    const saved = await upsertChannel(channel);
    console.log(`Seeded channel hub: ${saved.slug} (${saved.handle || 'handle pending'})`);
  }
}

main().catch((err) => {
  console.error('Channel seed failed:', err.message);
  process.exit(1);
});
