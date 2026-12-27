#!/usr/bin/env node
import 'dotenv/config';
import { runYoutubeSync } from '../src/lib/youtubeSync.js';

const dryRun = process.argv.includes('--dry-run');

runYoutubeSync({ dryRun, source: 'cli' })
  .then((result) => {
    console.log(JSON.stringify(result, null, 2));
  })
  .catch((err) => {
    console.error('YouTube sync failed:', err.message);
    process.exit(1);
  });
