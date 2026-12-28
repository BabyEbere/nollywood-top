import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countryCodeToFlag,
  detectBotName,
  getAnalyticsSummary,
  normalizeReferrerHost,
  recordAnalyticsHit,
} from './analytics.js';

test('detectBotName separates search crawlers from human browsers', () => {
  assert.equal(detectBotName('Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)'), 'Googlebot');
  assert.equal(detectBotName('Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko) GPTBot/1.0'), 'GPTBot / OpenAI');
  assert.equal(detectBotName('Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0 Safari/537.36'), null);
});

test('countryCodeToFlag and normalizeReferrerHost format flags and external domains cleanly', () => {
  assert.equal(countryCodeToFlag('NG'), '🇳🇬');
  assert.equal(countryCodeToFlag('US'), '🇺🇸');
  assert.equal(countryCodeToFlag('LOCAL'), '💻');
  assert.equal(normalizeReferrerHost('https://www.google.com/search?q=nollywood'), 'google.com');
  assert.equal(normalizeReferrerHost('https://nollywood.top/movie/test'), '');
});

test('recordAnalyticsHit deduplicates unique visitors across refreshes and isolates bots', async () => {
  await recordAnalyticsHit({
    path: '/movie/a-child-called-stay',
    referrer: 'https://www.google.com/',
    visitorId: 'vis-1',
    userAgent: 'Mozilla/5.0 Chrome/126.0',
    country: { code: 'NG', name: 'Nigeria', flag: '🇳🇬' },
  });
  await recordAnalyticsHit({
    path: '/movie/a-child-called-stay',
    referrer: '',
    visitorId: 'vis-1',
    userAgent: 'Mozilla/5.0 Chrome/126.0',
    country: { code: 'NG', name: 'Nigeria', flag: '🇳🇬' },
  });
  await recordAnalyticsHit({
    path: '/movie/a-child-called-stay',
    referrer: '',
    userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1)',
  });

  const summary = await getAnalyticsSummary();
  assert.equal(summary.totals.uniqueVisitors, 1);
  assert.equal(summary.totals.totalHumanViews, 2);
  assert.equal(summary.totals.totalBotCrawls, 1);
  assert.equal(summary.countries[0].flag, '🇳🇬');
  assert.equal(summary.biggestReferrers[0].host, 'google.com');
  assert.equal(summary.bots[0].name, 'Googlebot');
});

