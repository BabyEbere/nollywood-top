// Session-aware analytics tracker & aggregator for Nollywood.top.
// Separates unique human visitors (via persistent visitorId) from bots/crawlers,
// tracks top accessed pages, biggest external referrers, pages with highest referrers,
// and visitor countries with flag emojis.

import { getAdminSetting, isBaseConfigured, saveAdminSetting } from './baseClient.js';

const ANALYTICS_SETTING_KEY = 'site_analytics_v1';

const BOT_PATTERNS = [
  { name: 'Googlebot', re: /googlebot|google-inspectiontool|adsbot-google/i },
  { name: 'Bingbot', re: /bingbot|msnbot|adidxbot/i },
  { name: 'GPTBot / OpenAI', re: /gptbot|oai-searchbot|chatgpt-user/i },
  { name: 'ClaudeBot', re: /claudebot|anthropic-ai/i },
  { name: 'PerplexityBot', re: /perplexitybot/i },
  { name: 'Applebot', re: /applebot/i },
  { name: 'Meta / Facebook', re: /facebookexternalhit|meta-externalagent/i },
  { name: 'X / Twitterbot', re: /twitterbot/i },
  { name: 'WhatsApp Preview', re: /whatsapp/i },
  { name: 'AhrefsBot', re: /ahrefsbot/i },
  { name: 'SemrushBot', re: /semrushbot/i },
  { name: 'DuckDuckBot', re: /duckduckbot/i },
  { name: 'YandexBot', re: /yandexbot/i },
  { name: 'Generic Bot / CLI', re: /\b(bot|crawler|spider|slurp|curl|wget|python-requests|axios|headlesschrome)\b/i },
];

const COUNTRY_NAMES = {
  NG: 'Nigeria',
  US: 'United States',
  GB: 'United Kingdom',
  CA: 'Canada',
  GH: 'Ghana',
  ZA: 'South Africa',
  KE: 'Kenya',
  DE: 'Germany',
  FR: 'France',
  NL: 'Netherlands',
  IN: 'India',
  AU: 'Australia',
  LOCAL: 'Localhost / Dev',
  XX: 'Unknown',
};

export function detectBotName(userAgent) {
  const ua = String(userAgent || '');
  if (!ua) return null;
  for (const rule of BOT_PATTERNS) {
    if (rule.re.test(ua)) return rule.name;
  }
  return null;
}

export function countryCodeToFlag(code) {
  const clean = String(code || '').trim().toUpperCase();
  if (clean === 'LOCAL') return '💻';
  if (!/^[A-Z]{2}$/.test(clean) || clean === 'XX') return '🌐';
  return String.fromCodePoint(
    0x1f1e6 + clean.charCodeAt(0) - 65,
    0x1f1e6 + clean.charCodeAt(1) - 65
  );
}

export function normalizeReferrerHost(rawReferrer, siteHost = 'nollywood.top') {
  const clean = String(rawReferrer || '').trim();
  if (!clean) return '';
  try {
    const parsed = new URL(clean);
    const host = parsed.hostname.replace(/^www\./i, '').toLowerCase();
    const own = String(siteHost || '').replace(/^www\./i, '').toLowerCase();
    if (!host || host === own || host === 'localhost' || host === '127.0.0.1') {
      return '';
    }
    return host;
  } catch {
    return '';
  }
}

const ipGeoCache = new Map();

export async function resolveCountryFromRequest(req) {
  const headerCode = String(
    req.headers['cf-ipcountry'] ||
      req.headers['x-vercel-ip-country'] ||
      req.headers['x-country-code'] ||
      ''
  )
    .trim()
    .toUpperCase();

  if (/^[A-Z]{2}$/.test(headerCode) && headerCode !== 'XX') {
    return {
      code: headerCode,
      name: COUNTRY_NAMES[headerCode] || headerCode,
      flag: countryCodeToFlag(headerCode),
    };
  }

  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const rawIp = forwarded || String(req.socket?.remoteAddress || '');
  const cleanIp = rawIp.replace(/^::ffff:/, '');

  if (
    !cleanIp ||
    cleanIp === '127.0.0.1' ||
    cleanIp === '::1' ||
    cleanIp.startsWith('192.168.') ||
    cleanIp.startsWith('10.')
  ) {
    return { code: 'LOCAL', name: 'Localhost / Dev', flag: '💻' };
  }

  if (ipGeoCache.has(cleanIp)) return ipGeoCache.get(cleanIp);

  try {
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(cleanIp)}`, {
      signal: AbortSignal.timeout(1800),
    });
    if (res.ok) {
      const json = await res.json();
      const code = String(json?.country_code || '').toUpperCase();
      if (/^[A-Z]{2}$/.test(code)) {
        const result = {
          code,
          name: String(json?.country || COUNTRY_NAMES[code] || code),
          flag: countryCodeToFlag(code),
        };
        ipGeoCache.set(cleanIp, result);
        return result;
      }
    }
  } catch {
    // fail open
  }

  return { code: 'XX', name: 'Unknown', flag: '🌐' };
}

function emptyStore() {
  return {
    totalHumanViews: 0,
    totalBotCrawls: 0,
    visitors: {}, // visitorId -> { firstSeen, lastSeen, countryCode, countryName, flag, views }
    pages: {}, // path -> { humanViews, visitorIds: string[], botCrawls, referralViews, referrers: Record<string, number> }
    referrers: {}, // host -> { visits, visitorIds: string[], topPages: Record<string, number> }
    bots: {}, // botName -> { crawls, lastPath, lastSeen }
    countries: {}, // code -> { code, name, flag, visitorIds: string[], views }
  };
}

let memoryStore = emptyStore();
let loadedFromBase = false;
let saveTimer = null;

async function ensureLoaded() {
  if (loadedFromBase) return;
  loadedFromBase = true;
  if (!isBaseConfigured()) return;
  try {
    const row = await getAdminSetting(ANALYTICS_SETTING_KEY);
    if (row?.setting_value) {
      const parsed = JSON.parse(row.setting_value);
      if (parsed && typeof parsed === 'object') {
        memoryStore = { ...emptyStore(), ...parsed };
      }
    }
  } catch {
    // keep empty store
  }
}

function schedulePersist() {
  if (!isBaseConfigured()) return;
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    saveAdminSetting(ANALYTICS_SETTING_KEY, JSON.stringify(memoryStore)).catch(() => {});
  }, 5000);
  if (typeof saveTimer.unref === 'function') saveTimer.unref();
}

export async function recordAnalyticsHit({
  path: rawPath,
  referrer: rawReferrer = '',
  visitorId = '',
  userAgent = '',
  country = { code: 'XX', name: 'Unknown', flag: '🌐' },
}) {
  await ensureLoaded();
  const cleanPath = String(rawPath || '/').split('?')[0] || '/';
  if (cleanPath.startsWith('/control-nwood') || cleanPath.startsWith('/api/')) {
    return { skipped: true };
  }

  const now = new Date().toISOString();
  const botName = detectBotName(userAgent);

  if (!memoryStore.pages[cleanPath]) {
    memoryStore.pages[cleanPath] = {
      humanViews: 0,
      visitorIds: [],
      botCrawls: 0,
      referralViews: 0,
      referrers: {},
    };
  }
  const pageEntry = memoryStore.pages[cleanPath];

  if (botName) {
    memoryStore.totalBotCrawls += 1;
    pageEntry.botCrawls += 1;
    if (!memoryStore.bots[botName]) {
      memoryStore.bots[botName] = { crawls: 0, lastPath: cleanPath, lastSeen: now };
    }
    memoryStore.bots[botName].crawls += 1;
    memoryStore.bots[botName].lastPath = cleanPath;
    memoryStore.bots[botName].lastSeen = now;
    schedulePersist();
    return { ok: true, kind: 'bot', botName };
  }

  const vid = String(visitorId || '').trim() || `anon_${Date.now()}`;
  memoryStore.totalHumanViews += 1;
  pageEntry.humanViews += 1;
  if (!pageEntry.visitorIds.includes(vid) && pageEntry.visitorIds.length < 5000) {
    pageEntry.visitorIds.push(vid);
  }

  if (!memoryStore.visitors[vid]) {
    memoryStore.visitors[vid] = {
      firstSeen: now,
      lastSeen: now,
      countryCode: country.code,
      countryName: country.name,
      flag: country.flag,
      views: 0,
    };
  }
  memoryStore.visitors[vid].lastSeen = now;
  memoryStore.visitors[vid].views += 1;
  if (country.code && country.code !== 'XX') {
    memoryStore.visitors[vid].countryCode = country.code;
    memoryStore.visitors[vid].countryName = country.name;
    memoryStore.visitors[vid].flag = country.flag;
  }

  // Countries
  const cCode = country.code || 'XX';
  if (!memoryStore.countries[cCode]) {
    memoryStore.countries[cCode] = {
      code: cCode,
      name: country.name || 'Unknown',
      flag: country.flag || '🌐',
      visitorIds: [],
      views: 0,
    };
  }
  memoryStore.countries[cCode].views += 1;
  if (!memoryStore.countries[cCode].visitorIds.includes(vid)) {
    memoryStore.countries[cCode].visitorIds.push(vid);
  }

  // Referrer
  const refHost = normalizeReferrerHost(rawReferrer);
  if (refHost) {
    pageEntry.referralViews += 1;
    pageEntry.referrers[refHost] = (pageEntry.referrers[refHost] || 0) + 1;

    if (!memoryStore.referrers[refHost]) {
      memoryStore.referrers[refHost] = { visits: 0, visitorIds: [], topPages: {} };
    }
    memoryStore.referrers[refHost].visits += 1;
    if (!memoryStore.referrers[refHost].visitorIds.includes(vid)) {
      memoryStore.referrers[refHost].visitorIds.push(vid);
    }
    memoryStore.referrers[refHost].topPages[cleanPath] =
      (memoryStore.referrers[refHost].topPages[cleanPath] || 0) + 1;
  }

  schedulePersist();
  return { ok: true, kind: 'human', visitorId: vid };
}

export async function getAnalyticsSummary() {
  await ensureLoaded();

  const uniqueVisitors = Object.keys(memoryStore.visitors).length;

  const topPages = Object.entries(memoryStore.pages)
    .map(([path, p]) => {
      const topRef = Object.entries(p.referrers || {}).sort((a, b) => b[1] - a[1])[0];
      return {
        path,
        humanViews: p.humanViews || 0,
        uniqueVisitors: (p.visitorIds || []).length,
        botCrawls: p.botCrawls || 0,
        referralViews: p.referralViews || 0,
        topReferrer: topRef ? `${topRef[0]} (${topRef[1]})` : 'Direct',
      };
    })
    .sort((a, b) => b.humanViews - a.humanViews)
    .slice(0, 25);

  const pagesWithHighestReferrers = Object.entries(memoryStore.pages)
    .filter(([, p]) => (p.referralViews || 0) > 0)
    .map(([path, p]) => {
      const breakdown = Object.entries(p.referrers || {})
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([host, count]) => `${host} (${count})`)
        .join(', ');
      return {
        path,
        referralViews: p.referralViews || 0,
        humanViews: p.humanViews || 0,
        referrersSummary: breakdown,
      };
    })
    .sort((a, b) => b.referralViews - a.referralViews)
    .slice(0, 20);

  const biggestReferrers = Object.entries(memoryStore.referrers)
    .map(([host, r]) => {
      const topPage = Object.entries(r.topPages || {}).sort((a, b) => b[1] - a[1])[0];
      return {
        host,
        visits: r.visits || 0,
        uniqueVisitors: (r.visitorIds || []).length,
        topPage: topPage ? topPage[0] : '/',
      };
    })
    .sort((a, b) => b.visits - a.visits)
    .slice(0, 20);

  const botsList = Object.entries(memoryStore.bots)
    .map(([name, b]) => ({
      name,
      crawls: b.crawls || 0,
      lastPath: b.lastPath || '/',
      lastSeen: b.lastSeen || '',
    }))
    .sort((a, b) => b.crawls - a.crawls);

  const countriesList = Object.values(memoryStore.countries)
    .map((c) => ({
      code: c.code,
      name: c.name,
      flag: c.flag,
      uniqueVisitors: (c.visitorIds || []).length,
      views: c.views || 0,
    }))
    .sort((a, b) => b.uniqueVisitors - a.uniqueVisitors || b.views - a.views);

  return {
    totals: {
      uniqueVisitors,
      totalHumanViews: memoryStore.totalHumanViews,
      totalBotCrawls: memoryStore.totalBotCrawls,
      totalExternalReferrals: Object.values(memoryStore.referrers).reduce(
        (s, r) => s + (r.visits || 0),
        0
      ),
      countriesCount: countriesList.length,
    },
    topPages,
    pagesWithHighestReferrers,
    biggestReferrers,
    bots: botsList,
    countries: countriesList,
  };
}

