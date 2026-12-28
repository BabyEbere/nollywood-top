import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { createServer as createViteServer } from 'vite';

import {
  deleteAdminSetting,
  deleteMovieById,
  getActiveChannels,
  getAdminSetting,
  getAllCastMembers,
  getAllMovies,
  getBaseKeyType,
  getCastBySlug,
  getChannelBySlug,
  getContactMessages,
  getCuratedLists,
  getListBySlug,
  getMovieBySlug,
  getSitemapEntities,
  getSyncRuns,
  initBaseTables,
  isBaseConfigured,
  listBaseTables,
  saveAdminSetting,
  saveContactMessage,
  saveEditorialMovie,
  searchMovies,
  updateCastMemberProfile,
  uploadFileToBaseStorage,
  upsertChannel,
} from './src/lib/baseClient.js';
import {
  extractBearerToken,
  getEnvAdminPasscode,
  getInMemoryAdminAccount,
  getInMemoryAdminHash,
  hashAdminPassword,
  isSafeImageUrl,
  isValidAdminEmail,
  issueAdminSessionToken,
  normalizeAdminEmail,
  parseAdminAccountSetting,
  setInMemoryAdminAccount,
  setInMemoryAdminHash,
  verifyAdminPasswordHash,
  verifyAdminSessionToken,
  verifyPlainPasscode,
} from './src/lib/adminAuth.js';
import {
  defineMovieTerms,
  discussAndAuditMovie,
  generateFullPseoGuide,
  generateMovieSection,
  isGeminiConfigured,
} from './src/lib/geminiEditorial.js';
import { INITIAL_CHANNELS } from './src/lib/seedData.js';
import {
  detectBotName,
  getAnalyticsSummary,
  recordAnalyticsHit,
  resolveCountryFromRequest,
} from './src/lib/analytics.js';
import { getAdConfig, updateAdSlot } from './src/lib/adConfig.js';
import {
  auditMovieSeo,
  buildCastJsonLd,
  buildChannelJsonLd,
  buildMovieJsonLd,
  buildPseoSpokeJsonLd,
  buildRobotsTxt,
  buildSitemapIndexXml,
  buildUrlsetXml,
  getSiteUrl,
  safeJsonLdStringify,
  shouldIndexSearchState,
} from './src/lib/seo.js';
import { hasYoutubeApiKey, runYoutubeSync, slugify } from './src/lib/youtubeSync.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PUBLIC_DIR = path.resolve(__dirname, 'public');
const CAST_UPLOAD_DIR = path.resolve(__dirname, 'public', 'uploads', 'cast');
const THUMBS_UPLOAD_DIR = path.resolve(__dirname, 'public', 'uploads', 'thumbs');
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function resolveAbsImageUrl(rawUrl: string | undefined, siteUrl: string): string {
  const clean = String(rawUrl || '').trim();
  if (!clean) return `${siteUrl}/src/assets/images/hero_lagos_cinema_still_1798362503489.jpg`;
  if (/^https?:\/\//i.test(clean)) return clean;
  return `${siteUrl}${clean.startsWith('/') ? clean : `/${clean}`}`;
}

function verifyBearerToken(authHeader: string, expectedSecret: string): boolean {
  if (!expectedSecret || expectedSecret.startsWith('<')) return false;
  const prefix = 'Bearer ';
  if (!authHeader.startsWith(prefix)) return false;
  const provided = Buffer.from(authHeader.slice(prefix.length));
  const expected = Buffer.from(expectedSecret);
  if (provided.length !== expected.length) return false;
  return crypto.timingSafeEqual(provided, expected);
}

function escapeHtmlAttr(value: string): string {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

async function resolveSsrMeta(urlPath: string, queryParams: Record<string, unknown>) {
  const siteUrl = getSiteUrl();
  const cleanPath = urlPath.split('?')[0] || '/';

  if (cleanPath.startsWith('/movie/')) {
    const rest = cleanPath.slice('/movie/'.length).replace(/\/+$/, '');
    const segments = rest.split('/').map((s) => decodeURIComponent(s));
    const slug = segments[0] || '';
    const subRoute = segments[1] || '';
    const subParam = segments[2] || '';
    const movie = await getMovieBySlug(slug);

    if (movie && subRoute === 'lessons') {
      const headline = `What to Learn from ${movie.title} — Moral Lessons & Key Takeaways | Nollywood.top`;
      const description =
        movie.pseo?.lessons_intro?.slice(0, 158) ||
        `Explore the core moral lessons, family themes, and life takeaways from ${movie.title} on ${movie.channel_name}.`;
      const canonicalPath = `/movie/${movie.slug}/lessons`;
      return {
        title: headline,
        description,
        canonical: `${siteUrl}${canonicalPath}`,
        image: resolveAbsImageUrl(movie.thumbnail_url, siteUrl),
        robots: 'index, follow',
        jsonLdBlocks: buildPseoSpokeJsonLd(
          { movie, spokeType: 'lessons', headline, description, canonicalPath },
          siteUrl
        ),
      };
    }

    if (movie && subRoute === 'meaning') {
      const firstTerm = movie.pseo?.term_meanings?.[0]?.term;
      const headline = firstTerm
        ? `What ${firstTerm} & Character Names Mean in ${movie.title} | Nollywood.top`
        : `Character Names & Cultural Word Meanings in ${movie.title} | Nollywood.top`;
      const description = `Understand character names, Nigerian cultural phrases, and title symbolism in ${movie.title} on ${movie.channel_name}.`;
      const canonicalPath = `/movie/${movie.slug}/meaning`;
      return {
        title: headline,
        description,
        canonical: `${siteUrl}${canonicalPath}`,
        image: resolveAbsImageUrl(movie.thumbnail_url, siteUrl),
        robots: 'index, follow',
        jsonLdBlocks: buildPseoSpokeJsonLd(
          { movie, spokeType: 'meaning', headline, description, canonicalPath },
          siteUrl
        ),
      };
    }

    if (movie && subRoute === 'related') {
      const headline = `Other Movie Stories Related to ${movie.title} — Similar Nollywood Picks | Nollywood.top`;
      const description =
        movie.pseo?.related_stories_intro?.slice(0, 158) ||
        `Discover other Nollywood movie stories with similar themes, cast pairings, and family drama to ${movie.title}.`;
      const canonicalPath = `/movie/${movie.slug}/related`;
      return {
        title: headline,
        description,
        canonical: `${siteUrl}${canonicalPath}`,
        image: resolveAbsImageUrl(movie.thumbnail_url, siteUrl),
        robots: 'index, follow',
        jsonLdBlocks: buildPseoSpokeJsonLd(
          { movie, spokeType: 'related', headline, description, canonicalPath },
          siteUrl
        ),
      };
    }

    if (movie && subRoute === 'crew') {
      const crew = movie.pseo?.crew || {};
      const headline = `${movie.title} Director, Story Writer, Script Writer & Producer | Nollywood.top`;
      const description =
        [
          crew.director ? `Directed by ${crew.director}.` : '',
          crew.story_writer ? `Story by ${crew.story_writer}.` : '',
          crew.script_writer ? `Script by ${crew.script_writer}.` : '',
          crew.producer ? `Produced by ${crew.producer}.` : '',
        ]
          .filter(Boolean)
          .join(' ') || `Full director, writers, producer, and production crew credits for ${movie.title} on ${movie.channel_name}.`;
      const canonicalPath = `/movie/${movie.slug}/crew`;
      return {
        title: headline,
        description: description.slice(0, 158),
        canonical: `${siteUrl}${canonicalPath}`,
        image: resolveAbsImageUrl(movie.thumbnail_url, siteUrl),
        robots: 'index, follow',
        jsonLdBlocks: buildPseoSpokeJsonLd(
          { movie, spokeType: 'crew', headline, description, canonicalPath },
          siteUrl
        ),
      };
    }

    if (movie && subRoute === 'cast' && subParam) {
      const actor = (movie.cast || []).find((c: { slug: string }) => c.slug === subParam);
      if (actor) {
        const headline = `What ${actor.name} Portrayed (${actor.character_name}) in ${movie.title} | Nollywood.top`;
        const description = `Character guide and performance breakdown for ${actor.name} portraying ${actor.character_name} in ${movie.title}.`;
        const canonicalPath = `/movie/${movie.slug}/cast/${actor.slug}`;
        return {
          title: headline,
          description,
          canonical: `${siteUrl}${canonicalPath}`,
          image: resolveAbsImageUrl(actor.avatar_url || movie.thumbnail_url, siteUrl),
          robots: 'index, follow',
          jsonLdBlocks: buildPseoSpokeJsonLd(
            { movie, spokeType: 'cast-role', headline, description, canonicalPath, actor },
            siteUrl
          ),
        };
      }
    }

    if (movie) {
      const jsonLdBlocks = buildMovieJsonLd(movie, siteUrl);
      return {
        title: `${movie.title} — Cast, Synopsis, Lessons & Ending Explained | Nollywood.top`,
        description: movie.synopsis.slice(0, 158),
        canonical: `${siteUrl}/movie/${movie.slug}`,
        image: resolveAbsImageUrl(movie.thumbnail_url, siteUrl),
        robots: 'index, follow',
        jsonLdBlocks,
      };
    }
    return {
      title: 'Movie Guide Not Found | Nollywood.top',
      description: 'Requested Nollywood movie guide could not be located.',
      canonical: `${siteUrl}/`,
      robots: 'noindex, follow',
      jsonLdBlocks: [],
    };
  }

  if (cleanPath.startsWith('/channel/')) {
    const slug = decodeURIComponent(cleanPath.slice('/channel/'.length).replace(/\/$/, ''));
    const channel = await getChannelBySlug(slug);
    if (channel) {
      return {
        title: `${channel.name} Movie Guide & Release Archive | Nollywood.top`,
        description: channel.description.slice(0, 158),
        canonical: `${siteUrl}/channel/${channel.slug}`,
        robots: 'index, follow',
        jsonLdBlocks: buildChannelJsonLd(channel, siteUrl),
      };
    }
  }

  if (cleanPath.startsWith('/cast/')) {
    const slug = decodeURIComponent(cleanPath.slice('/cast/'.length).replace(/\/$/, ''));
    const person = await getCastBySlug(slug);
    if (person) {
      return {
        title: `${person.name} — Nollywood Filmography & Credits | Nollywood.top`,
        description: person.role_notes.slice(0, 158),
        canonical: `${siteUrl}/cast/${person.slug}`,
        robots: 'index, follow',
        jsonLdBlocks: buildCastJsonLd(person, siteUrl),
      };
    }
  }

  if (cleanPath.startsWith('/lists/')) {
    const slug = decodeURIComponent(cleanPath.slice('/lists/'.length).replace(/\/$/, ''));
    const list = await getListBySlug(slug);
    if (list) {
      return {
        title: `${list.title} | Nollywood.top`,
        description: list.subtitle.slice(0, 158),
        canonical: `${siteUrl}/lists/${list.slug}`,
        robots: 'index, follow',
        jsonLdBlocks: [],
      };
    }
  }

  if (cleanPath === '/search') {
    const q = typeof queryParams.q === 'string' ? queryParams.q : '';
    const channel = typeof queryParams.channel === 'string' ? queryParams.channel : '';
    const part = typeof queryParams.part === 'string' ? queryParams.part : '';
    const results = q || channel || part ? await searchMovies(q, channel, part) : [];
    const indexable = shouldIndexSearchState({
      query: q,
      channel,
      part,
      resultCount: results.length,
    });
    return {
      title: q ? `Search: ${q} | Nollywood.top` : 'Search Nollywood Movie Guides | Nollywood.top',
      description: 'Search indexed Nollywood movie guides, cast credits, and official YouTube channel archives.',
      canonical: `${siteUrl}/search`,
      robots: indexable ? 'index, follow' : 'noindex, follow',
      jsonLdBlocks: [],
    };
  }

  if (cleanPath === '/ops' || cleanPath === '/control-nwood' || cleanPath.startsWith('/control-nwood/')) {
    return {
      title: 'Editorial Control Studio | Nollywood.top',
      description: 'Private editorial management, AI movie auditing, cast portraits, and Monetag settings.',
      canonical: `${siteUrl}/control-nwood`,
      robots: 'noindex, nofollow',
      jsonLdBlocks: [],
    };
  }

  if (cleanPath === '/about') {
    return {
      title: 'About Nollywood.top — Editorial Movie Guides & Cast Archive',
      description: 'Learn how Nollywood.top indexes official Nollywood YouTube releases with full cast tables, director and crew credits, and plot guides.',
      canonical: `${siteUrl}/about`,
      image: resolveAbsImageUrl('', siteUrl),
      robots: 'index, follow',
      jsonLdBlocks: [],
    };
  }
  if (cleanPath === '/contact') {
    return {
      title: 'Contact Us — Nollywood.top Editorial & Creator Support',
      description: 'Contact Nollywood.top for cast or crew corrections, creator channel submissions, copyright inquiries, or editorial feedback.',
      canonical: `${siteUrl}/contact`,
      image: resolveAbsImageUrl('', siteUrl),
      robots: 'index, follow',
      jsonLdBlocks: [],
    };
  }
  if (cleanPath === '/privacy') {
    return {
      title: 'Privacy Policy — Nollywood.top',
      description: 'Read the Nollywood.top Privacy Policy covering YouTube privacy-enhanced embeds, analytics, cookies, and third-party ad slots.',
      canonical: `${siteUrl}/privacy`,
      image: resolveAbsImageUrl('', siteUrl),
      robots: 'index, follow',
      jsonLdBlocks: [],
    };
  }
  if (cleanPath === '/terms') {
    return {
      title: 'Terms of Use — Nollywood.top',
      description: 'Review the Nollywood.top Terms of Use, unofficial fan guide attribution policy, and YouTube embed compliance.',
      canonical: `${siteUrl}/terms`,
      image: resolveAbsImageUrl('', siteUrl),
      robots: 'index, follow',
      jsonLdBlocks: [],
    };
  }
  if (cleanPath === '/sitemap') {
    return {
      title: 'Sitemap & URL Directory — Nollywood.top',
      description: 'Complete XML sitemaps and HTML directory of all Nollywood.top movie guides, pSEO spokes, channel hubs, cast profiles, and pages.',
      canonical: `${siteUrl}/sitemap`,
      image: resolveAbsImageUrl('', siteUrl),
      robots: 'index, follow',
      jsonLdBlocks: [],
    };
  }

  return {
    title: 'Nollywood.top — Nollywood Movie Guides, Cast Index & Channel Hubs',
    description:
      'Discover official Nollywood YouTube releases with full cast tables, plot synopses, ending explanations, and curated channel archives on Nollywood.top.',
    canonical: `${siteUrl}${cleanPath === '/' ? '/' : cleanPath}`,
    image: resolveAbsImageUrl('', siteUrl),
    robots: 'index, follow',
    jsonLdBlocks: [],
  };
}

function injectSsrHead(template: string, meta: Awaited<ReturnType<typeof resolveSsrMeta>>): string {
  const jsonLdScripts = meta.jsonLdBlocks
    .map((block) => `<script type="application/ld+json">${safeJsonLdStringify(block)}</script>`)
    .join('\n    ');
  const siteUrl = getSiteUrl();
  const resolvedImg = resolveAbsImageUrl((meta as { image?: string }).image, siteUrl);

  let html = template
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtmlAttr(meta.title)}</title>`)
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/,
      `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`
    )
    .replace(
      /<meta\s+name="robots"[\s\S]*?\/>/,
      `<meta name="robots" content="${escapeHtmlAttr(meta.robots)}" />`
    )
    .replace(
      /<link\s+rel="canonical"[\s\S]*?\/>/,
      `<link rel="canonical" href="${escapeHtmlAttr(meta.canonical)}" />`
    )
    .replace(
      /<meta\s+property="og:title"[\s\S]*?\/>/,
      `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/,
      `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`
    )
    .replace(
      /<meta\s+property="og:url"[\s\S]*?\/>/,
      `<meta property="og:url" content="${escapeHtmlAttr(meta.canonical)}" />`
    )
    .replace(
      /<meta\s+property="og:image"[\s\S]*?\/>/,
      `<meta property="og:image" content="${escapeHtmlAttr(resolvedImg)}" />`
    )
    .replace(
      /<meta\s+name="twitter:title"[\s\S]*?\/>/,
      `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`
    )
    .replace(
      /<meta\s+name="twitter:description"[\s\S]*?\/>/,
      `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`
    )
    .replace(
      /<meta\s+name="twitter:image"[\s\S]*?\/>/,
      `<meta name="twitter:image" content="${escapeHtmlAttr(resolvedImg)}" />`
    )
    .replace('<!-- SSR_META_INJECT -->', jsonLdScripts);

  return html;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/favicon.svg', (_req, res) => {
    const iconPath = path.join(PUBLIC_DIR, 'favicon.svg');
    if (!fs.existsSync(iconPath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(iconPath);
  });

  // Safely serve downloaded movie thumbnails from confined public/uploads/thumbs directory
  app.get('/uploads/thumbs/:filename', (req, res) => {
    const filename = path.basename(String(req.params.filename || ''));
    if (!/^[a-zA-Z0-9._-]{4,120}$/.test(filename)) {
      res.status(400).end();
      return;
    }
    const resolved = path.resolve(THUMBS_UPLOAD_DIR, filename);
    if (!resolved.startsWith(THUMBS_UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=604800');
    res.sendFile(resolved);
  });

  // Safely serve uploaded cast portraits from confined public/uploads/cast directory
  app.get('/uploads/cast/:filename', (req, res) => {
    const filename = path.basename(String(req.params.filename || ''));
    if (!/^[a-zA-Z0-9._-]{4,120}$/.test(filename)) {
      res.status(400).end();
      return;
    }
    const resolved = path.resolve(CAST_UPLOAD_DIR, filename);
    if (!resolved.startsWith(CAST_UPLOAD_DIR + path.sep) || !fs.existsSync(resolved)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Cache-Control', 'public, max-age=86400');
    res.sendFile(resolved);
  });

  async function resolveStoredAdminHash(): Promise<string> {
    const mem = getInMemoryAdminHash();
    if (mem) return mem;
    const row = await getAdminSetting('admin_password_hash');
    if (row?.setting_value) {
      setInMemoryAdminHash(row.setting_value);
      return row.setting_value;
    }
    return '';
  }

  async function resolveStoredAdminAccount() {
    const mem = getInMemoryAdminAccount();
    if (mem) return mem;
    const row = await getAdminSetting('admin_account_profile');
    if (row?.setting_value) {
      const parsed = parseAdminAccountSetting(row.setting_value);
      if (parsed) {
        setInMemoryAdminAccount(parsed);
        return parsed;
      }
    }
    return null;
  }

  function requireAdminAuth(
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) {
    const token = extractBearerToken(String(req.headers.authorization || ''));
    const session = verifyAdminSessionToken(token);
    if (!session) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    next();
  }

  // Dynamic robots.txt
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain; charset=utf-8').send(buildRobotsTxt());
  });

  // Dynamic split sitemap index
  app.get('/sitemap.xml', (_req, res) => {
    res.type('application/xml; charset=utf-8').send(buildSitemapIndexXml());
  });

  app.get('/sitemaps/:segment', async (req, res) => {
    const type = String(req.params.segment || '').replace(/\.xml$/, '');
    if (!['pages', 'channels', 'movies', 'guides', 'cast', 'lists'].includes(type)) {
      res.status(404).type('text/plain').send('Sitemap segment not found');
      return;
    }

    try {
      const siteUrl = getSiteUrl();
      const rows = await getSitemapEntities(type);
      const prefix =
        type === 'channels'
          ? 'channel'
          : type === 'movies'
            ? 'movie'
            : type === 'cast'
              ? 'cast'
              : 'lists';
      const urls = rows.map((row: { slug?: string; path?: string; updated_at?: string }) => ({
        loc:
          row.path !== undefined
            ? row.path
              ? `${siteUrl}/${row.path}`
              : `${siteUrl}/`
            : `${siteUrl}/${prefix}/${row.slug}`,
        lastmod: row.updated_at ? new Date(row.updated_at).toISOString() : undefined,
      }));
      res.type('application/xml; charset=utf-8').send(buildUrlsetXml(urls));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to build sitemap';
      res.status(500).type('text/plain').send(message);
    }
  });

  // API Routes
  app.get('/api/home', async (_req, res) => {
    try {
      const [channels, movies, castMembers, lists] = await Promise.all([
        getActiveChannels(),
        getAllMovies(24),
        getAllCastMembers(),
        getCuratedLists(),
      ]);
      res.json({
        leadMovie: movies[0] || null,
        secondaryFeatures: movies.slice(1, 4),
        recentMovies: movies.slice(4, 10),
        channels,
        featuredCast: castMembers.slice(0, 6),
        lists,
        totals: {
          channels: channels.length,
          movies: movies.length,
          cast: castMembers.length,
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load catalog';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/channels', async (_req, res) => {
    try {
      const channels = await getActiveChannels();
      res.json({ channels });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load channels';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/channels/:slug', async (req, res) => {
    try {
      const channel = await getChannelBySlug(req.params.slug);
      if (!channel) {
        res.status(404).json({ error: 'Channel hub not found' });
        return;
      }
      res.json({ channel });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load channel';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/movies', async (_req, res) => {
    try {
      const movies = await getAllMovies(50);
      res.json({ movies });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load movies';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/movies/:slug', async (req, res) => {
    try {
      const movie = await getMovieBySlug(req.params.slug);
      if (!movie) {
        res.status(404).json({ error: 'Movie guide not found' });
        return;
      }
      res.json({ movie });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load movie guide';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/cast', async (_req, res) => {
    try {
      const cast = await getAllCastMembers();
      res.json({ cast });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load cast directory';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/cast/:slug', async (req, res) => {
    try {
      const person = await getCastBySlug(req.params.slug);
      if (!person) {
        res.status(404).json({ error: 'Cast member not found' });
        return;
      }
      res.json({ person });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load cast member';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/lists', async (_req, res) => {
    try {
      const lists = await getCuratedLists();
      res.json({ lists });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load curated lists';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/lists/:slug', async (req, res) => {
    try {
      const list = await getListBySlug(req.params.slug);
      if (!list) {
        res.status(404).json({ error: 'Curated list not found' });
        return;
      }
      res.json({ list });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load list';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/search', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : '';
      const channel = typeof req.query.channel === 'string' ? req.query.channel : '';
      const part = typeof req.query.part === 'string' ? req.query.part : '';
      const results = await searchMovies(q, channel, part);
      const indexable = shouldIndexSearchState({
        query: q,
        channel,
        part,
        resultCount: results.length,
      });
      res.json({ query: q, channel, part, indexable, results });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Search failed';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/ad-config', (_req, res) => {
    res.json({ slots: getAdConfig() });
  });

  app.post('/api/analytics/hit', async (req, res) => {
    try {
      const reqPath = String(req.body?.path || '/');
      const referrer = String(req.body?.referrer || req.headers.referer || '');
      const visitorId = String(req.body?.visitorId || '');
      const userAgent = String(req.headers['user-agent'] || '');
      const country = await resolveCountryFromRequest(req);
      const result = await recordAnalyticsHit({
        path: reqPath,
        referrer,
        visitorId,
        userAgent,
        country,
      });
      res.json(result);
    } catch {
      res.json({ ok: false });
    }
  });

  app.post('/api/contact', async (req, res) => {
    try {
      const name = String(req.body?.name || '').trim();
      const email = String(req.body?.email || '').trim();
      const topic = String(req.body?.topic || 'General Feedback').trim();
      const message = String(req.body?.message || '').trim();
      if (name.length < 2) {
        res.status(400).json({ error: 'Please enter your name.' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'Please enter a valid email address.' });
        return;
      }
      if (message.length < 10) {
        res.status(400).json({ error: 'Please enter a message (at least 10 characters).' });
        return;
      }
      const saved = await saveContactMessage({ name, email, topic, message });
      res.json({ ok: true, id: saved.id });
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Unable to submit message';
      res.status(500).json({ error: msg });
    }
  });

  // Hidden Admin Auth (/control-nwood)
  app.get('/api/control-nwood/auth/status', async (req, res) => {
    try {
      const envPass = getEnvAdminPasscode();
      const [storedHash, adminAccount] = envPass
        ? ['', null]
        : await Promise.all([resolveStoredAdminHash(), resolveStoredAdminAccount()]);
      const token = extractBearerToken(String(req.headers.authorization || ''));
      const session = verifyAdminSessionToken(token);
      res.json({
        authenticated: Boolean(session),
        requiresSetup: !envPass && !storedHash,
        authMode: envPass ? 'env_passcode' : storedHash ? 'claimed_account' : 'unclaimed',
        adminAccount: adminAccount
          ? { name: adminAccount.name, email: adminAccount.email, createdAt: adminAccount.createdAt }
          : null,
        baseConfigured: isBaseConfigured(),
        baseKeyType: getBaseKeyType(),
        geminiConfigured: isGeminiConfigured(),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Auth check failed';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/control-nwood/auth/setup', async (req, res) => {
    try {
      const envPass = getEnvAdminPasscode();
      const existingHash = envPass ? 'env' : await resolveStoredAdminHash();
      if (envPass || existingHash) {
        res.status(409).json({ error: 'Admin account has already been opened.' });
        return;
      }
      const name = String(req.body?.name || '').trim();
      const email = normalizeAdminEmail(req.body?.email || '');
      const password = String(req.body?.password || '');
      if (name.length < 2) {
        res.status(400).json({ error: 'Admin full name must be at least 2 characters.' });
        return;
      }
      if (!isValidAdminEmail(email)) {
        res.status(400).json({ error: 'Please enter a valid admin email address.' });
        return;
      }
      const hash = hashAdminPassword(password);
      const accountProfile = {
        name,
        email,
        createdAt: new Date().toISOString(),
      };
      await saveAdminSetting('admin_password_hash', hash);
      await saveAdminSetting('admin_account_profile', JSON.stringify(accountProfile));
      setInMemoryAdminHash(hash);
      setInMemoryAdminAccount(accountProfile);
      const token = issueAdminSessionToken(accountProfile);
      res.json({ ok: true, token, adminAccount: accountProfile });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to open admin account';
      res.status(400).json({ error: message });
    }
  });

  app.post('/api/control-nwood/auth/login', async (req, res) => {
    try {
      const emailInput = normalizeAdminEmail(req.body?.email || '');
      const password = String(req.body?.password || '');
      const envPass = getEnvAdminPasscode();
      let valid = false;
      let accountProfile = null;
      if (envPass) {
        valid = verifyPlainPasscode(password, envPass);
      } else {
        const [storedHash, storedAccount] = await Promise.all([
          resolveStoredAdminHash(),
          resolveStoredAdminAccount(),
        ]);
        if (!storedHash) {
          res.status(409).json({ error: 'Admin account has not been opened yet.' });
          return;
        }
        accountProfile = storedAccount;
        const emailMatches = !storedAccount?.email || emailInput === storedAccount.email;
        valid = emailMatches && verifyAdminPasswordHash(password, storedHash);
      }
      if (!valid) {
        res.status(401).json({ error: 'Incorrect admin credentials.' });
        return;
      }
      const token = issueAdminSessionToken(accountProfile);
      res.json({ ok: true, token, adminAccount: accountProfile });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sign-in failed';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/control-nwood/auth/reset-claim', requireAdminAuth, async (_req, res) => {
    try {
      await Promise.all([
        deleteAdminSetting('admin_password_hash'),
        deleteAdminSetting('admin_account_profile'),
      ]);
      setInMemoryAdminHash('');
      setInMemoryAdminAccount(null);
      res.json({ ok: true });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to reset admin account';
      res.status(500).json({ error: message });
    }
  });

  // Protected /control-nwood Editorial Studio APIs
  app.get('/api/control-nwood/overview', requireAdminAuth, async (_req, res) => {
    try {
      const [movies, channels, cast, runs, existingTables, contactMessages] = await Promise.all([
        getAllMovies(200),
        getActiveChannels(),
        getAllCastMembers(),
        getSyncRuns(20),
        listBaseTables(),
        getContactMessages(),
      ]);
      const rawBase = (process.env.BASE_API_URL || 'https://base.pookietech.com').replace(/\/+$/, '');
      const queryEndpoint = rawBase.endsWith('/query') ? rawBase : `${rawBase}/query`;
      res.json({
        movies,
        channels,
        cast,
        runs,
        contactMessages,
        slots: getAdConfig(),
        integrations: {
          baseConfigured: isBaseConfigured(),
          baseKeyType: getBaseKeyType(),
          baseTables: existingTables,
          baseUrl: queryEndpoint,
          youtubeConfigured: hasYoutubeApiKey(),
          geminiConfigured: isGeminiConfigured(),
          siteUrl: getSiteUrl(),
        },
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load control studio';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/control-nwood/movies', requireAdminAuth, async (req, res) => {
    try {
      const body = req.body || {};
      const title = String(body.title || '').trim();
      if (!title) {
        res.status(400).json({ error: 'Movie title is required.' });
        return;
      }
      const thumbnailUrl = String(body.thumbnail_url || '').trim();
      if (thumbnailUrl && !isSafeImageUrl(thumbnailUrl)) {
        res.status(400).json({ error: 'Invalid thumbnail image URL.' });
        return;
      }
      const slug = String(body.slug || '').trim() || slugify(title);
      const castEntries = Array.isArray(body.cast)
        ? body.cast
            .filter((c: { name?: string }) => c && String(c.name || '').trim())
            .map((c: { name: string; slug?: string; character_name?: string }) => ({
              name: String(c.name).trim(),
              slug: String(c.slug || '').trim() || slugify(c.name),
              character_name: String(c.character_name || 'Credited Cast').trim(),
            }))
        : undefined;

      const saved = await saveEditorialMovie({
        ...body,
        title,
        slug,
        thumbnail_url: thumbnailUrl,
        cast: castEntries,
      });
      res.json({ ok: true, movie: saved, audit: auditMovieSeo(saved) });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to save movie guide';
      res.status(400).json({ error: message });
    }
  });

  app.delete('/api/control-nwood/movies/:slugOrId', requireAdminAuth, async (req, res) => {
    try {
      const result = await deleteMovieById(req.params.slugOrId);
      res.json({ ok: true, ...result });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to delete movie';
      res.status(400).json({ error: message });
    }
  });

  app.post('/api/control-nwood/cast', requireAdminAuth, async (req, res) => {
    try {
      const body = req.body || {};
      const name = String(body.name || '').trim();
      if (!name) {
        res.status(400).json({ error: 'Cast member name is required.' });
        return;
      }
      const avatarUrl = String(body.avatar_url || '').trim();
      if (avatarUrl && !isSafeImageUrl(avatarUrl)) {
        res.status(400).json({ error: 'Portrait image URL must be http(s) or an uploaded cast path.' });
        return;
      }
      const slug = String(body.slug || '').trim() || slugify(name);
      const person = await updateCastMemberProfile({
        slug,
        name,
        role_notes: String(body.role_notes || ''),
        avatar_url: avatarUrl,
      });
      res.json({ ok: true, person });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to save cast member';
      res.status(400).json({ error: message });
    }
  });

  app.post('/api/control-nwood/cast/upload-avatar', requireAdminAuth, async (req, res) => {
    try {
      const dataUrl = String(req.body?.dataUrl || '').trim();
      const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        res.status(400).json({ error: 'Upload must be a valid JPEG, PNG, or WebP image.' });
        return;
      }
      const mime = match[1];
      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
        res.status(400).json({ error: 'Image must be smaller than 2 MB.' });
        return;
      }

      // Magic-byte signature check
      const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
      const isPng =
        buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
      const isWebp =
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP';

      const ext = isJpeg ? 'jpg' : isPng ? 'png' : isWebp ? 'webp' : '';
      if (!ext || (mime.includes('png') && !isPng) || (mime.includes('webp') && !isWebp)) {
        res.status(400).json({ error: 'Image bytes do not match a valid JPEG, PNG, or WebP file.' });
        return;
      }

      const safeName = `${crypto.randomUUID()}.${ext}`;
      if (isBaseConfigured()) {
        const hostedUrl = await uploadFileToBaseStorage({
          buffer,
          filename: safeName,
          mimeType: mime,
        });
        res.json({ ok: true, avatar_url: hostedUrl });
        return;
      }

      fs.mkdirSync(CAST_UPLOAD_DIR, { recursive: true });
      const targetPath = path.resolve(CAST_UPLOAD_DIR, safeName);
      if (!targetPath.startsWith(CAST_UPLOAD_DIR + path.sep)) {
        res.status(400).json({ error: 'Invalid upload path.' });
        return;
      }
      fs.writeFileSync(targetPath, buffer);
      res.json({ ok: true, avatar_url: `/uploads/cast/${safeName}` });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to upload portrait';
      res.status(500).json({ error: message });
    }
  });

  // Server-side Gemini Editorial AI endpoints
  app.post('/api/control-nwood/ai/generate-guide', requireAdminAuth, async (req, res) => {
    try {
      const movieInput = req.body?.movie;
      if (!movieInput?.title) {
        res.status(400).json({ error: 'Provide a movie title before running AI generation.' });
        return;
      }
      const allMovies = await getAllMovies(30);
      const related = allMovies.filter((m: { slug: string }) => m.slug !== movieInput.slug).slice(0, 6);
      const customNotes = String(req.body?.customNotes || '').trim();
      const generated = await generateFullPseoGuide(movieInput, related, customNotes);

      const candidateMovie = {
        ...movieInput,
        synopsis: generated.synopsis,
        ending_explained: generated.ending_explained,
        pseo: {
          lessons_intro: generated.lessons_intro,
          lessons: generated.lessons,
          cast_portrayals: generated.cast_portrayals,
          term_meanings: generated.term_meanings,
          related_stories_intro: generated.related_stories_intro,
          related_story_links: generated.related_story_links,
        },
      };
      res.json({
        ok: true,
        generated,
        audit: auditMovieSeo(candidateMovie),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gemini guide generation failed';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/control-nwood/ai/generate-section', requireAdminAuth, async (req, res) => {
    try {
      const section = String(req.body?.section || '').trim();
      const movieInput = req.body?.movie;
      if (!movieInput?.title) {
        res.status(400).json({ error: 'Provide a movie title before generating a section.' });
        return;
      }
      const allMovies = await getAllMovies(30);
      const related = allMovies.filter((m: { slug: string }) => m.slug !== movieInput.slug).slice(0, 6);
      const customNotes = String(req.body?.customNotes || '').trim();
      const sectionData = await generateMovieSection({
        section,
        movie: movieInput,
        relatedMovies: related,
        customNotes,
      });
      res.json({ ok: true, section, data: sectionData });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gemini section generation failed';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/control-nwood/ai/define-terms', requireAdminAuth, async (req, res) => {
    try {
      const movieTitle = String(req.body?.movieTitle || '').trim();
      if (!movieTitle) {
        res.status(400).json({ error: 'Movie title is required.' });
        return;
      }
      const terms = await defineMovieTerms({
        movieTitle,
        synopsis: String(req.body?.synopsis || ''),
        channelName: String(req.body?.channelName || ''),
        terms: String(req.body?.terms || ''),
      });
      res.json({ ok: true, terms });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gemini word meaning lookup failed';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/control-nwood/ai/discuss', requireAdminAuth, async (req, res) => {
    try {
      const message = String(req.body?.message || '').trim();
      if (!message) {
        res.status(400).json({ error: 'Enter a question or audit prompt.' });
        return;
      }
      const result = await discussAndAuditMovie({
        movie: req.body?.movie || null,
        message,
        history: Array.isArray(req.body?.history) ? req.body.history : [],
      });
      res.json({ ok: true, ...result });
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Editorial discussion failed';
      res.status(500).json({ error: errMsg });
    }
  });

  app.get('/api/control-nwood/analytics', requireAdminAuth, async (_req, res) => {
    try {
      const analytics = await getAnalyticsSummary();
      res.json({ ok: true, analytics });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to load analytics';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/control-nwood/channels', requireAdminAuth, async (req, res) => {
    try {
      const name = String(req.body?.name || '').trim();
      const handleRaw = String(req.body?.handle || '').trim();
      const youtubeChannelId = String(req.body?.youtube_channel_id || '').trim();
      if (!name || (!handleRaw && !youtubeChannelId)) {
        res.status(400).json({ error: 'Channel name and YouTube @handle or Channel ID are required.' });
        return;
      }
      const handle = handleRaw ? (handleRaw.startsWith('@') ? handleRaw : `@${handleRaw}`) : '';
      const slug = String(req.body?.slug || '').trim() || slugify(name);
      const description =
        String(req.body?.description || '').trim() ||
        `Unofficial fan guide and editorial release archive indexing full-length Nollywood releases published officially on ${name}.`;
      const saved = await upsertChannel({
        slug,
        name,
        handle,
        youtube_channel_id: youtubeChannelId,
        description,
        is_active: req.body?.is_active !== false,
      });
      res.json({ ok: true, channel: saved });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to save channel';
      res.status(400).json({ error: message });
    }
  });

  app.patch('/api/control-nwood/channels/:slug', requireAdminAuth, async (req, res) => {
    try {
      const existing = await getChannelBySlug(req.params.slug);
      if (!existing) {
        res.status(404).json({ error: 'Channel not found.' });
        return;
      }
      const saved = await upsertChannel({
        ...existing,
        is_active: req.body?.is_active !== undefined ? Boolean(req.body.is_active) : existing.is_active,
        handle: req.body?.handle !== undefined ? String(req.body.handle) : existing.handle,
        description: req.body?.description !== undefined ? String(req.body.description) : existing.description,
      });
      res.json({ ok: true, channel: saved });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unable to update channel';
      res.status(400).json({ error: message });
    }
  });

  app.patch('/api/control-nwood/ad-config', requireAdminAuth, (req, res) => {
    try {
      const { slotKey, enabled, zoneId } = req.body || {};
      if (typeof slotKey !== 'string') {
        res.status(400).json({ error: 'slotKey is required' });
        return;
      }
      const slots = updateAdSlot(slotKey, { enabled, zoneId });
      res.json({ slots });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Invalid ad configuration';
      res.status(400).json({ error: message });
    }
  });

  app.post('/api/control-nwood/sync/live', requireAdminAuth, async (req, res) => {
    try {
      const maxPerChannel = Math.min(Math.max(Number(req.body?.maxPerChannel) || 5, 1), 12);
      const result = await runYoutubeSync({ dryRun: false, maxPerChannel, source: 'control_nwood_live' });
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Live sync failed';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/control-nwood/sync/dry-run', requireAdminAuth, async (_req, res) => {
    try {
      const result = await runYoutubeSync({ dryRun: true, maxPerChannel: 6, source: 'control_nwood_dry_run' });
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Dry-run failed';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/control-nwood/sync/bootstrap', requireAdminAuth, async (req, res) => {
    try {
      const tables = await initBaseTables();
      const seededChannels = [];
      for (const ch of INITIAL_CHANNELS) {
        const saved = await upsertChannel(ch);
        seededChannels.push({ slug: saved.slug, name: saved.name, handle: saved.handle });
      }
      const shouldSync = req.body?.runSync !== false;
      const maxPerChannel = Math.min(Math.max(Number(req.body?.maxPerChannel) || 4, 1), 12);
      const syncResult = shouldSync
        ? await runYoutubeSync({ dryRun: false, maxPerChannel, source: 'control_nwood_bootstrap' })
        : null;
      res.json({ ok: true, tables, seededChannels, sync: syncResult });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Bootstrap failed';
      res.status(500).json({ error: message });
    }
  });

  // Cron/Webhook ingestion endpoint protected by CRON_SECRET
  app.post('/api/cron/sync', async (req, res) => {
    const authHeader = String(req.headers.authorization || '');
    const expectedSecret = (process.env.CRON_SECRET || '').trim();
    if (!verifyBearerToken(authHeader, expectedSecret)) {
      res.status(401).json({ error: 'Unauthorized cron trigger' });
      return;
    }

    try {
      const dryRun = req.query.dryRun === 'true';
      const result = await runYoutubeSync({ dryRun, source: 'cron_webhook' });
      res.json(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Sync webhook failed';
      res.status(500).json({ error: message });
    }
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'custom',
    });
    app.use(vite.middlewares);

    app.use('*', async (req, res, next) => {
      try {
        const url = req.originalUrl;
        const ua = String(req.headers['user-agent'] || '');
        if (detectBotName(ua)) {
          recordAnalyticsHit({
            path: url.split('?')[0] || '/',
            referrer: String(req.headers.referer || ''),
            userAgent: ua,
          }).catch(() => {});
        }
        const rawTemplate = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(url, rawTemplate);
        const meta = await resolveSsrMeta(url, req.query as Record<string, unknown>);
        const html = injectSsrHead(transformed, meta);
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.use('*', async (req, res) => {
      const ua = String(req.headers['user-agent'] || '');
      if (detectBotName(ua)) {
        recordAnalyticsHit({
          path: req.originalUrl.split('?')[0] || '/',
          referrer: String(req.headers.referer || ''),
          userAgent: ua,
        }).catch(() => {});
      }
      const rawTemplate = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
      const meta = await resolveSsrMeta(req.originalUrl, req.query as Record<string, unknown>);
      const html = injectSsrHead(rawTemplate, meta);
      res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
    });
  }

  const host = process.env.HOST?.trim();
  const onListen = () => {
    const displayHost = !host || host === '0.0.0.0' ? 'localhost' : host;
    console.log(`Nollywood.top server listening on http://${displayHost}:${PORT}`);

    // Automatic background YouTube sync for new Nov 1, 2026+ full features
    const intervalMinutes = Math.max(Number(process.env.AUTO_SYNC_INTERVAL_MINUTES || 360), 15);
    if (hasYoutubeApiKey()) {
      const runAutoSync = () => {
        runYoutubeSync({ dryRun: false, maxPerChannel: 15, source: 'auto_scheduler' })
          .then((r) => {
            console.log(`[auto-sync] Checked ${r.channelsChecked} channels, processed ${r.itemsImported} features.`);
          })
          .catch((err) => {
            console.warn('[auto-sync] Background sync skipped/error:', err?.message || err);
          });
      };
      setTimeout(runAutoSync, 45_000).unref();
      setInterval(runAutoSync, intervalMinutes * 60_000).unref();
    }
  };
  if (host) {
    app.listen(PORT, host, onListen);
  } else {
    app.listen(PORT, onListen);
  }
}

startServer().catch((err) => {
  console.error('Server boot error:', err);
  process.exit(1);
});
