// Pure SEO, Schema.org JSON-LD, XML Sitemap, Robots, and Safe URL utilities for Nollywood.top.

export const DEFAULT_SITE_URL = 'https://nollywood.top';

export function getSiteUrl(override) {
  const raw = String(
    override || (typeof process !== 'undefined' ? process.env?.SITE_URL : '') || DEFAULT_SITE_URL
  )
    .trim()
    .replace(/\/+$/, '');
  if (!raw) return DEFAULT_SITE_URL;
  if (/^https?:\/\//i.test(raw)) return raw;
  return `https://${raw}`;
}

export function toIsoDuration(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds || 0)));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `PT${h ? `${h}H` : ''}${m ? `${m}M` : ''}${s || (!h && !m) ? `${s}S` : ''}`;
}

export function formatRuntime(seconds) {
  const total = Math.max(0, Math.floor(Number(seconds || 0)));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m`;
}

export function formatViews(views) {
  const n = Number(views || 0);
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M views`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K views`;
  return `${n} views`;
}

export function isValidYoutubeVideoId(videoId) {
  return /^[a-zA-Z0-9_-]{11}$/.test(String(videoId || ''));
}

export function buildOfficialYoutubeEmbedUrl(videoId) {
  if (!isValidYoutubeVideoId(videoId)) return '';
  return `https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1`;
}

export function buildOfficialYoutubeWatchUrl(videoId) {
  if (!isValidYoutubeVideoId(videoId)) return 'https://www.youtube.com';
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function buildOfficialChannelUrl(channel) {
  const handle = String(channel?.handle || '').trim();
  if (handle && /^@?[a-zA-Z0-9._-]{3,50}$/.test(handle)) {
    return `https://www.youtube.com/${handle.startsWith('@') ? handle : `@${handle}`}`;
  }
  const channelId = String(channel?.youtube_channel_id || '').trim();
  if (channelId && /^[a-zA-Z0-9_-]{10,40}$/.test(channelId)) {
    return `https://www.youtube.com/channel/${channelId}`;
  }
  return 'https://www.youtube.com';
}

export function safeJsonLdStringify(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function shouldIndexSearchState({ query = '', channel = '', part = '', resultCount = 0 } = {}) {
  const cleanQuery = String(query || '').trim();
  const hasFacetFilter = Boolean(String(channel || '').trim() || String(part || '').trim());
  if (!cleanQuery) return false;
  if (hasFacetFilter) return false;
  return Number(resultCount || 0) > 0;
}

export function buildMovieFaqs(movie) {
  const castNames = (movie.cast || []).map((c) => c.name).filter(Boolean);
  return [
    {
      question: `Where can I watch ${movie.title} officially?`,
      answer: `${movie.title} is embedded directly from the official ${movie.channel_name} YouTube channel. Nollywood.top is an unofficial editorial fan guide and does not host or re-upload video files.`,
    },
    {
      question: `Who stars in ${movie.title}?`,
      answer: castNames.length
        ? `Credited cast members include ${castNames.join(', ')}. Full character billing is listed in the cast table on this guide.`
        : `Cast credits for ${movie.title} are indexed in the credits table above.`,
    },
    {
      question: `Is ${movie.title} a full movie or a multi-part release?`,
      answer: `${movie.title} is cataloged as "${movie.part_info || 'Full Feature'}" with a total runtime of ${formatRuntime(movie.duration_seconds)}.`,
    },
  ];
}

export function buildMovieJsonLd(movie, siteUrlOverride) {
  const siteUrl = getSiteUrl(siteUrlOverride);
  const movieUrl = `${siteUrl}/movie/${movie.slug}`;
  const channelUrl = `${siteUrl}/channel/${movie.channel_slug}`;
  const embedUrl = isValidYoutubeVideoId(movie.youtube_video_id)
    ? `https://www.youtube.com/embed/${movie.youtube_video_id}`
    : movieUrl;
  const thumbnailAbs = String(movie.thumbnail_url || '').startsWith('http')
    ? movie.thumbnail_url
    : `${siteUrl}${movie.thumbnail_url || ''}`;
  const faqs = buildMovieFaqs(movie);
  const pseo = parsePseoData(movie);
  const crew = pseo.crew;
  const writerNames = [crew.story_writer, crew.script_writer].filter(Boolean);
  const uniqueWriters = Array.from(new Set(writerNames));

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Movie',
      name: movie.title,
      url: movieUrl,
      image: thumbnailAbs,
      datePublished: movie.release_date || undefined,
      duration: toIsoDuration(movie.duration_seconds),
      description: movie.synopsis,
      director: crew.director ? { '@type': 'Person', name: crew.director } : undefined,
      author:
        uniqueWriters.length > 0
          ? uniqueWriters.map((name) => ({ '@type': 'Person', name }))
          : undefined,
      producer: crew.producer ? { '@type': 'Person', name: crew.producer } : undefined,
      actor: (movie.cast || []).map((member) => ({
        '@type': 'Person',
        name: member.name,
        url: `${siteUrl}/cast/${member.slug}`,
      })),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'VideoObject',
      name: movie.title,
      description: movie.synopsis,
      thumbnailUrl: [thumbnailAbs],
      uploadDate: movie.published_at || movie.release_date || undefined,
      duration: toIsoDuration(movie.duration_seconds),
      embedUrl,
      contentUrl: buildOfficialYoutubeWatchUrl(movie.youtube_video_id),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: movie.channel_name, item: channelUrl },
        { '@type': 'ListItem', position: 3, name: movie.title, item: movieUrl },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    },
  ];
}

export function buildChannelJsonLd(channel, siteUrlOverride) {
  const siteUrl = getSiteUrl(siteUrlOverride);
  const channelUrl = `${siteUrl}/channel/${channel.slug}`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: `${channel.name} — Unofficial Fan Guide`,
      description: channel.description,
      url: channelUrl,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Channels', item: `${siteUrl}/channels` },
        { '@type': 'ListItem', position: 3, name: channel.name, item: channelUrl },
      ],
    },
  ];
}

export function buildCastJsonLd(person, siteUrlOverride) {
  const siteUrl = getSiteUrl(siteUrlOverride);
  const personUrl = `${siteUrl}/cast/${person.slug}`;
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: person.name,
      description: person.role_notes,
      url: personUrl,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: 'Cast Index', item: `${siteUrl}/cast` },
        { '@type': 'ListItem', position: 3, name: person.name, item: personUrl },
      ],
    },
  ];
}

export function countWords(text) {
  const clean = String(text || '').trim();
  if (!clean) return 0;
  return clean.split(/\s+/).filter(Boolean).length;
}

export function emptyPseoData() {
  return {
    lessons_intro: '',
    lessons: [],
    cast_portrayals: [],
    term_meanings: [],
    related_stories_intro: '',
    related_story_links: [],
    crew: {
      director: '',
      story_writer: '',
      script_writer: '',
      producer: '',
      crew_notes: '',
    },
  };
}

export function parsePseoData(movieOrRaw) {
  const fallback = emptyPseoData();
  if (!movieOrRaw) return fallback;
  let parsed = null;
  if (typeof movieOrRaw === 'string') {
    try {
      parsed = JSON.parse(movieOrRaw);
    } catch {
      return fallback;
    }
  } else if (movieOrRaw.pseo && typeof movieOrRaw.pseo === 'object') {
    parsed = movieOrRaw.pseo;
  } else if (typeof movieOrRaw.pseo_json === 'string' && movieOrRaw.pseo_json.trim()) {
    try {
      parsed = JSON.parse(movieOrRaw.pseo_json);
    } catch {
      return fallback;
    }
  } else if (
    typeof movieOrRaw === 'object' &&
    ('lessons' in movieOrRaw ||
      'lessons_intro' in movieOrRaw ||
      'cast_portrayals' in movieOrRaw ||
      'term_meanings' in movieOrRaw ||
      'related_stories_intro' in movieOrRaw ||
      'related_story_links' in movieOrRaw ||
      'crew' in movieOrRaw)
  ) {
    parsed = movieOrRaw;
  }
  if (!parsed || typeof parsed !== 'object') return fallback;

  const rawCrew = parsed.crew && typeof parsed.crew === 'object' ? parsed.crew : {};
  return {
    lessons_intro: String(parsed.lessons_intro || ''),
    lessons: Array.isArray(parsed.lessons) ? parsed.lessons : [],
    cast_portrayals: Array.isArray(parsed.cast_portrayals) ? parsed.cast_portrayals : [],
    term_meanings: Array.isArray(parsed.term_meanings) ? parsed.term_meanings : [],
    related_stories_intro: String(parsed.related_stories_intro || ''),
    related_story_links: Array.isArray(parsed.related_story_links) ? parsed.related_story_links : [],
    crew: {
      director: String(rawCrew.director || ''),
      story_writer: String(rawCrew.story_writer || ''),
      script_writer: String(rawCrew.script_writer || ''),
      producer: String(rawCrew.producer || ''),
      crew_notes: String(rawCrew.crew_notes || ''),
    },
  };
}

export function auditMovieSeo(movie) {
  const pseo = parsePseoData(movie);
  const parts = [
    movie?.synopsis || '',
    movie?.ending_explained || '',
    pseo.lessons_intro,
    ...pseo.lessons.flatMap((l) => [l?.title || '', l?.takeaway || '', l?.scene_context || '']),
    ...pseo.cast_portrayals.flatMap((c) => [
      c?.actor_name || '',
      c?.character_name || '',
      c?.role_summary || '',
      c?.performance_notes || '',
    ]),
    ...pseo.term_meanings.flatMap((t) => [
      t?.term || '',
      t?.language_origin || '',
      t?.literal_meaning || '',
      t?.movie_meaning || '',
    ]),
    pseo.related_stories_intro,
    ...pseo.related_story_links.flatMap((r) => [r?.title || '', r?.connection || '']),
    pseo.crew?.director || '',
    pseo.crew?.story_writer || '',
    pseo.crew?.script_writer || '',
    pseo.crew?.producer || '',
    pseo.crew?.crew_notes || '',
    ...buildMovieFaqs(movie || {}).flatMap((f) => [f.question, f.answer]),
  ];

  const totalWords = countWords(parts.join(' '));
  const checks = {
    wordCountTargetMet: totalWords >= 1000,
    hasRichSynopsis: countWords(movie?.synopsis || '') >= 150,
    hasEndingBreakdown: countWords(movie?.ending_explained || '') >= 100,
    hasLessons: pseo.lessons.length >= 3,
    hasTermMeanings: pseo.term_meanings.length >= 2,
    hasCastPortrayals: pseo.cast_portrayals.length >= 1,
    hasRelatedStories: Boolean(pseo.related_stories_intro || pseo.related_story_links.length > 0),
    hasCrewCredits: Boolean(
      pseo.crew?.director ||
        pseo.crew?.story_writer ||
        pseo.crew?.script_writer ||
        pseo.crew?.producer
    ),
  };

  const passedCount = Object.values(checks).filter(Boolean).length;
  const score = Math.round((passedCount / Object.keys(checks).length) * 100);

  return {
    totalWords,
    targetWords: 1000,
    score,
    checks,
  };
}

/**
 * @param {{ movie: any; spokeType: string; headline: string; description: string; canonicalPath: string; actor?: any }} params
 * @param {string} [siteUrlOverride]
 */
export function buildPseoSpokeJsonLd({ movie, spokeType, headline, description, canonicalPath, actor = null }, siteUrlOverride = '') {
  const siteUrl = getSiteUrl(siteUrlOverride);
  const spokeUrl = `${siteUrl}${canonicalPath}`;
  const movieUrl = `${siteUrl}/movie/${movie.slug}`;
  const thumbnailAbs = String(movie.thumbnail_url || '').startsWith('http')
    ? movie.thumbnail_url
    : `${siteUrl}${movie.thumbnail_url || ''}`;

  const crumbLabel =
    spokeType === 'lessons'
      ? `What to Learn from ${movie.title}`
      : spokeType === 'meaning'
        ? `Names & Word Meanings`
        : spokeType === 'crew'
          ? `Director, Writers & Crew`
          : spokeType === 'cast-role' && actor
            ? `${actor.name} Role Guide`
            : `Related Movie Stories`;

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline,
      description,
      url: spokeUrl,
      image: thumbnailAbs,
      dateModified: movie.updated_at || movie.published_at || undefined,
      about: {
        '@type': 'Movie',
        name: movie.title,
        url: movieUrl,
      },
      publisher: {
        '@type': 'Organization',
        name: 'Nollywood.top',
        url: siteUrl,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
        { '@type': 'ListItem', position: 2, name: movie.title, item: movieUrl },
        { '@type': 'ListItem', position: 3, name: crumbLabel, item: spokeUrl },
      ],
    },
  ];
}

export function buildSitemapIndexXml(siteUrlOverride) {
  const siteUrl = getSiteUrl(siteUrlOverride);
  const segments = ['pages', 'channels', 'movies', 'guides', 'cast', 'lists'];
  const items = segments
    .map((type) => `  <sitemap>\n    <loc>${escapeXml(`${siteUrl}/sitemaps/${type}.xml`)}</loc>\n  </sitemap>`)
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</sitemapindex>\n`;
}

export function buildUrlsetXml(entries) {
  const items = (entries || [])
    .map((entry) => {
      const lastmod = entry.lastmod ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : '';
      return `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>${lastmod}\n  </url>`;
    })
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</urlset>\n`;
}

export function buildRobotsTxt(siteUrlOverride) {
  const siteUrl = getSiteUrl(siteUrlOverride);
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /api/',
    'Disallow: /ops',
    'Disallow: /control-nwood',
    '',
    `Sitemap: ${siteUrl}/sitemap.xml`,
    '',
  ].join('\n');
}
