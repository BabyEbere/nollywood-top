import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeHtmlEntities,
  extractDraftCast,
  extractPartInfo,
  isEligibleFeatureVideo,
  mergeMoviePreservingEditorial,
  parseIsoDuration,
  slugify,
} from './youtubeSync.js';

test('parseIsoDuration parses YouTube ISO-8601 durations to seconds', () => {
  assert.equal(parseIsoDuration('PT1H48M10S'), 6490);
  assert.equal(parseIsoDuration('PT52M'), 3120);
  assert.equal(parseIsoDuration('INVALID'), 0);
});

test('extractPartInfo detects multi-part releases and defaults to Full Feature', () => {
  assert.equal(extractPartInfo('THE HEIR OF IKOYI PART 2 - MAURICE SAM'), 'PART 2');
  assert.equal(extractPartInfo('MIDNIGHT VERDICT - OMONI OBOLI'), 'Full Feature');
});

test('extractDraftCast parses actor credits from Nollywood title conventions', () => {
  const cast = extractDraftCast(
    'LANTERNS OVER LAGOS - RUTH KADIRI, MAURICE SAM, NGOZI EZEONU LATEST NOLLYWOOD 2026'
  );
  assert.deepEqual(
    cast.map((c) => c.name),
    ['Ruth Kadiri', 'Maurice Sam', 'Ngozi Ezeonu']
  );
  assert.equal(cast[0].slug, 'ruth-kadiri');
  assert.equal(decodeHtmlEntities('LOVE &amp; PROMISES &#39;26'), "LOVE & PROMISES '26");
});

test('slugify generates clean lowercase URL slugs', () => {
  assert.equal(slugify("The Heir of Ikoyi's Estate!"), 'the-heir-of-ikoyi-s-estate');
});

test('mergeMoviePreservingEditorial never overwrites manually edited summaries or locked titles', () => {
  const existing = {
    title: 'Curated Editorial Title',
    synopsis: 'Human-edited synopsis with detailed character motivations.',
    ending_explained: 'Human-edited ending analysis.',
    part_info: 'Part 1 & 2 Complete',
    views_snapshot: 100000,
    duration_seconds: 6000,
    thumbnail_url: '/old.jpg',
    editorial_locked: true,
  };

  const incoming = {
    title: 'RAW YOUTUBE ALL CAPS TITLE',
    synopsis: 'Auto-imported raw description.',
    ending_explained: 'Placeholder ending note.',
    part_info: 'Full Feature',
    views_snapshot: 250000,
    duration_seconds: 6050,
    thumbnail_url: '/new.jpg',
  };

  const merged = mergeMoviePreservingEditorial(existing, incoming);
  assert.equal(merged.title, 'Curated Editorial Title');
  assert.equal(merged.synopsis, existing.synopsis);
  assert.equal(merged.ending_explained, existing.ending_explained);
  assert.equal(merged.views_snapshot, 250000);
  assert.equal(merged.duration_seconds, 6050);
});

test('isEligibleFeatureVideo enforces Nov 1 2026 cutoff and skips short clips/trailers', () => {
  const fullMovie = {
    snippet: {
      title: 'LOVE IN IKOYI - RUTH KADIRI, MAURICE SAM',
      publishedAt: '2026-11-01T00:00:00Z',
      liveBroadcastContent: 'none',
    },
    contentDetails: { duration: 'PT1H22M' },
  };
  assert.equal(isEligibleFeatureVideo(fullMovie).eligible, true);

  const beforeCutoff = {
    ...fullMovie,
    snippet: { ...fullMovie.snippet, publishedAt: '2026-10-31T23:59:59Z' },
  };
  assert.deepEqual(isEligibleFeatureVideo(beforeCutoff), {
    eligible: false,
    reason: 'before_cutoff',
  });

  const shortClip = {
    ...fullMovie,
    contentDetails: { duration: 'PT8M15S' },
  };
  assert.deepEqual(isEligibleFeatureVideo(shortClip), {
    eligible: false,
    reason: 'short_duration',
  });

  const trailer = {
    ...fullMovie,
    snippet: { ...fullMovie.snippet, title: 'LOVE IN IKOYI OFFICIAL TRAILER #shorts' },
    contentDetails: { duration: 'PT35M' },
  };
  assert.deepEqual(isEligibleFeatureVideo(trailer), {
    eligible: false,
    reason: 'clip_or_promo',
  });
});
