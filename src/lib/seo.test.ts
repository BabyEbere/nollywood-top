import test from 'node:test';
import assert from 'node:assert/strict';
import {
  auditMovieSeo,
  buildMovieJsonLd,
  buildOfficialChannelUrl,
  buildOfficialYoutubeEmbedUrl,
  buildPseoSpokeJsonLd,
  buildRobotsTxt,
  buildSitemapIndexXml,
  buildUrlsetXml,
  parsePseoData,
  safeJsonLdStringify,
  shouldIndexSearchState,
  toIsoDuration,
} from './seo.js';

test('toIsoDuration formats hours, minutes, and seconds per ISO-8601', () => {
  assert.equal(toIsoDuration(6480), 'PT1H48M');
  assert.equal(toIsoDuration(3665), 'PT1H1M5S');
  assert.equal(toIsoDuration(0), 'PT0S');
});

test('buildMovieJsonLd emits Movie, VideoObject, BreadcrumbList, and FAQPage schemas', () => {
  const blocks = buildMovieJsonLd(
    {
      slug: 'lanterns-over-victoria-island',
      title: 'Lanterns Over Victoria Island',
      youtube_video_id: 'dQw4w9WgXcQ',
      channel_name: 'Ruth Kadiri TV',
      channel_slug: 'ruth-kadiri-tv',
      release_date: '2026-12-18',
      published_at: '2026-12-18T17:00:00Z',
      duration_seconds: 6480,
      thumbnail_url: '/src/assets/images/still.jpg',
      synopsis: 'An architectural restorer returns to Lagos.',
      part_info: 'Full Feature',
      cast: [{ name: 'Ruth Kadiri', slug: 'ruth-kadiri' }],
    },
    'https://nollywood.top'
  );

  const types = blocks.map((b) => b['@type']);
  assert.deepEqual(types, ['Movie', 'VideoObject', 'BreadcrumbList', 'FAQPage']);
  assert.equal(blocks[0].url, 'https://nollywood.top/movie/lanterns-over-victoria-island');
  assert.equal(blocks[1].embedUrl, 'https://www.youtube.com/embed/dQw4w9WgXcQ');
  assert.equal(blocks[2].itemListElement?.length, 3);
  assert.equal(blocks[3].mainEntity?.length, 3);
});

test('safeJsonLdStringify neutralizes closing script tags against XSS', () => {
  const serialized = safeJsonLdStringify({ title: '</script><script>alert(1)</script>' });
  assert.equal(serialized.includes('</script>'), false);
  assert.equal(serialized.includes('\\u003c/script\\u003e'), true);
});

test('shouldIndexSearchState enforces noindex on empty, zero-result, or filtered states', () => {
  assert.equal(shouldIndexSearchState({ query: '', resultCount: 10 }), false);
  assert.equal(shouldIndexSearchState({ query: 'ikoyi', resultCount: 0 }), false);
  assert.equal(shouldIndexSearchState({ query: 'ikoyi', channel: 'ruth-kadiri-tv', resultCount: 3 }), false);
  assert.equal(shouldIndexSearchState({ query: 'ikoyi', part: 'multipart', resultCount: 2 }), false);
  assert.equal(shouldIndexSearchState({ query: 'ikoyi', resultCount: 2 }), true);
});

test('sitemap index, urlset, and robots.txt emit valid escaped output including guides and /control-nwood disallow', () => {
  const indexXml = buildSitemapIndexXml('https://nollywood.top');
  assert.match(indexXml, /\/sitemaps\/channels\.xml/);
  assert.match(indexXml, /\/sitemaps\/movies\.xml/);
  assert.match(indexXml, /\/sitemaps\/cast\.xml/);
  assert.match(indexXml, /\/sitemaps\/lists\.xml/);
  assert.match(indexXml, /\/sitemaps\/guides\.xml/);

  const urlsetXml = buildUrlsetXml([
    { loc: 'https://nollywood.top/movie/a&b', lastmod: '2026-12-26T00:00:00Z' },
  ]);
  assert.match(urlsetXml, /a&amp;b/);

  const robots = buildRobotsTxt('https://nollywood.top');
  assert.match(robots, /Disallow: \/api\//);
  assert.match(robots, /Disallow: \/control-nwood/);
  assert.match(robots, /Sitemap: https:\/\/nollywood\.top\/sitemap\.xml/);
});

test('official YouTube URL builders validate IDs and handles strictly', () => {
  assert.equal(
    buildOfficialYoutubeEmbedUrl('dQw4w9WgXcQ'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1'
  );
  assert.equal(buildOfficialYoutubeEmbedUrl('javascript:alert(1)'), '');
  assert.equal(
    buildOfficialChannelUrl({ handle: '@RuthKadiri247' }),
    'https://www.youtube.com/@RuthKadiri247'
  );
  assert.equal(
    buildOfficialChannelUrl({ handle: 'javascript:alert(1)' }),
    'https://www.youtube.com'
  );
});

test('auditMovieSeo evaluates 1,000+ word SEO readiness across all pSEO modules', () => {
  const longText = Array(180).fill('Nollywood cinema storytelling insight').join(' ');
  const movie = {
    slug: 'sample-movie',
    title: 'Sample Movie',
    synopsis: longText,
    ending_explained: longText,
    pseo: parsePseoData({
      pseo: {
        lessons_intro: longText,
        lessons: [
          { title: 'Trust in family', takeaway: 'Protect boundaries.', scene_context: 'Family loyalty requires candor.' },
          { title: 'Financial transparency', takeaway: 'Verify commitments.', scene_context: 'Hidden debts fracture marriages.' },
          { title: 'Redemption', takeaway: 'Own mistakes early.', scene_context: 'Accountability repairs broken bonds.' },
        ],
        term_meanings: [
          {
            term: 'Ifeoma',
            category: 'Character Name',
            language_origin: 'Igbo',
            literal_meaning: 'Good thing',
            movie_meaning: 'Reflects her steady integrity in the third act.',
          },
          {
            term: 'Wahala',
            category: 'Cultural Phrase',
            language_origin: 'Nigerian Pidgin',
            literal_meaning: 'Trouble or upheaval',
            movie_meaning: 'Highlights the escalating family dispute.',
          },
        ],
        cast_portrayals: [
          {
            actor_name: 'Ruth Kadiri',
            actor_slug: 'ruth-kadiri',
            character_name: 'Ifeoma',
            role_summary: 'Anchored emotional restraint.',
            performance_notes: 'The veranda confrontation.',
          },
        ],
        related_stories_intro: 'Readers drawn to marital drama can explore these titles next.',
        related_story_links: [
          {
            title: 'Second Chance in Lekki',
            movie_slug: 'second-chance-in-lekki',
            connection: 'Shares themes of marital honesty.',
          },
        ],
        crew: {
          director: 'Omoni Oboli',
          story_writer: 'Ruth Kadiri',
          script_writer: 'Ruth Kadiri',
          producer: 'Bimbo Ademoye',
          crew_notes: '',
        },
      },
    }),
  };

  const audit = auditMovieSeo(movie);
  assert.equal(audit.totalWords >= 1000, true);
  assert.equal(audit.checks.wordCountTargetMet, true);
  assert.equal(audit.checks.hasCrewCredits, true);
  assert.equal(audit.score, 100);
});

test('buildPseoSpokeJsonLd emits Article and BreadcrumbList schemas', () => {
  const blocks = buildPseoSpokeJsonLd(
    {
      movie: {
        slug: 'sample-movie',
        title: 'Sample Movie',
        thumbnail_url: 'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
        published_at: '2026-12-20T12:00:00Z',
      },
      spokeType: 'lessons',
      canonicalPath: '/movie/sample-movie/lessons',
      headline: 'What to Learn from Sample Movie',
      description: 'Key lessons and moral themes from Sample Movie.',
    },
    'https://nollywood.top'
  );
  assert.deepEqual(
    blocks.map((b) => b['@type']),
    ['Article', 'BreadcrumbList']
  );
  assert.equal(blocks[0].url, 'https://nollywood.top/movie/sample-movie/lessons');
  assert.equal(blocks[1].itemListElement?.length, 3);
});

