#!/usr/bin/env node
import 'dotenv/config';
import { initBaseTables } from '../src/lib/baseClient.js';

initBaseTables()
  .then((result) => {
    console.log(JSON.stringify(result, null, 2));
  })
  .catch((err) => {
    console.error('Base table initialization failed:', err.message);
    process.exit(1);
  });
