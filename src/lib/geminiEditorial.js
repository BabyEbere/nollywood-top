// Server-side Gemini Editorial & pSEO Intelligence Engine for Nollywood.top (/control-nwood).
// Uses the official @google/genai SDK via ai.interactions.create() with `gemini-4-helium` (configurable via GEMINI_MODEL).
// Never import this module in browser/client code.

import { GoogleGenAI } from '@google/genai';

const EDITORIAL_MODEL = (process.env.GEMINI_MODEL || '').trim() || 'gemini-4-helium';

const HUMAN_WRITER_RULES = [
  'You write like a real Nigerian movie reviewer talking plainly to a reader—clear, everyday English, short-to-medium sentences, concrete plot facts.',
  'BANNED AI WORDS (NEVER USE): labyrinthine, visceral, cathartic, tapestry, meditation, nuanced, devastating, profound, navigating, turbulent waters, spiritual bankruptcy, testament, claws its way, structural forces, evocative, poignant, poignant reminder, intricate, delve, meticulous, meticulously, underscores, collides, breathtaking, reckoning.',
  'STRICT FACTUALITY: Only state plot events, character names, directors, story writers, script writers, producers, and crew that appear in the VERIFIED SOURCES or movie context provided. If something is NOT found in the sources, DO NOT guess or fill it in—leave empty string "" or state clearly that it is not listed.',
  'Never use emojis.',
].join('\n');

let cachedAi = null;

/**
 * Fetches real online facts for a movie:
 * 1. Official YouTube snippet/description via YouTube Data API v3 (by ID, or searching by title + channel).
 * 2. Wikipedia API (en.wikipedia.org/w/api.php) search + plain-text article extract (Cast, Plot, Production, Reception).
 */
export async function fetchOnlineMovieContext({ title, channelName = '', youtubeVideoId = '' }) {
  const sections = [];

  const ytKey = (process.env.YOUTUBE_API_KEY || '').trim();
  let resolvedVideoId = String(youtubeVideoId || '').trim();

  if (ytKey && !ytKey.startsWith('<')) {
    if (!/^[a-zA-Z0-9_-]{11}$/.test(resolvedVideoId)) {
      try {
        const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=2&q=${encodeURIComponent(
          `${title} ${channelName}`.trim()
        )}&key=${encodeURIComponent(ytKey)}`;
        const sRes = await fetch(searchUrl, { signal: AbortSignal.timeout(4500) });
        if (sRes.ok) {
          const sJson = await sRes.json();
          const candidateId = sJson?.items?.[0]?.id?.videoId;
          if (candidateId) resolvedVideoId = candidateId;
        }
      } catch {
        // fail open
      }
    }

    if (/^[a-zA-Z0-9_-]{11}$/.test(resolvedVideoId)) {
      try {
        const ytUrl = `https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${encodeURIComponent(
          resolvedVideoId
        )}&key=${encodeURIComponent(ytKey)}`;
        const res = await fetch(ytUrl, { signal: AbortSignal.timeout(4500) });
        if (res.ok) {
          const json = await res.json();
          const snippet = json?.items?.[0]?.snippet;
          if (snippet) {
            sections.push(
              `OFFICIAL YOUTUBE DESCRIPTION (${snippet.title || title} · ${snippet.channelTitle || channelName}):\n${String(
                snippet.description || ''
              ).slice(0, 2400)}`
            );
          }
        }
      } catch {
        // fail open
      }
    }
  }

  try {
    const wpSearchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      `${title} Nigerian film`
    )}&format=json`;
    const searchRes = await fetch(wpSearchUrl, {
      headers: { 'User-Agent': 'NollywoodTop/1.0 (editorial-fact-check)' },
      signal: AbortSignal.timeout(4500),
    });
    if (searchRes.ok) {
      const searchJson = await searchRes.json();
      const hits = searchJson?.query?.search || [];
      const normalizedTitle = String(title || '').trim().toLowerCase();
      const bestHit =
        hits.find((h) => String(h.title || '').trim().toLowerCase() === normalizedTitle) ||
        hits.find((h) => String(h.title || '').toLowerCase().includes(normalizedTitle)) ||
        null;

      if (bestHit?.title) {
        const extractUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&titles=${encodeURIComponent(
          bestHit.title
        )}&format=json`;
        const extRes = await fetch(extractUrl, {
          headers: { 'User-Agent': 'NollywoodTop/1.0 (editorial-fact-check)' },
          signal: AbortSignal.timeout(4500),
        });
        if (extRes.ok) {
          const extJson = await extRes.json();
          const pages = Object.values(extJson?.query?.pages || {});
          const extract = String(pages[0]?.extract || '').trim();
          if (extract) {
            sections.push(`WIKIPEDIA ARTICLE (${bestHit.title}):\n${extract.slice(0, 3500)}`);
          }
        }
      }
    }
  } catch {
    // fail open
  }

  return sections.join('\n\n');
}

export function isGeminiConfigured() {
  const key = (process.env.GEMINI_API_KEY || '').trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY' && !key.startsWith('<'));
}

function getAiClient() {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!isGeminiConfigured()) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Check your AI Studio Settings > Secrets panel.'
    );
  }
  if (!cachedAi) {
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAi;
}

async function runWithRetry(fn, retries = 2) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await fn();
    } catch (err) {
      lastError = err;
      const status = err?.status || err?.statusCode || 0;
      if (status === 400 || status === 401 || status === 403 || status === 404) {
        throw err;
      }
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

function safeParseJson(rawText, fallbackError = 'Gemini returned an unreadable JSON payload') {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    throw new Error(fallbackError);
  }
}

/**
 * Generates a comprehensive 1,150+ word programmatic SEO (pSEO) editorial package for a movie:
 * - Rich multi-paragraph synopsis (300+ words)
 * - Ending explained & thematic breakdown (220+ words)
 * - "What to learn from <movie>" essay + structured lessons (260+ words)
 * - "What <actor> portrayed (<character>) in <movie>" analyses (220+ words)
 * - "What <character name / cultural word> means in <movie>" glossary (220+ words)
 * - "Other Movie Stories related to <movie>" editorial comparisons
 */
export async function generateFullPseoGuide(movie, relatedMovies = [], customNotes = '') {
  const ai = getAiClient();
  const castList = (movie.cast || [])
    .map((c) => `${c.name} (as ${c.character_name || 'Credited Cast'})`)
    .join(', ');
  const relatedList = (relatedMovies || [])
    .slice(0, 5)
    .map((m) => `- ${m.title} [slug: ${m.slug}] on ${m.channel_name}`)
    .join('\n');

  const prompt = [
    `Write a publication-grade, deeply researched Nollywood editorial & programmatic SEO guide for the movie:`,
    `Title: ${movie.title}`,
    `Official YouTube Channel: ${movie.channel_name || 'Nollywood YouTube Channel'}`,
    `Release Date: ${movie.release_date || 'Recent'}`,
    `Format / Part Info: ${movie.part_info || 'Full Feature'}`,
    `Known Cast: ${castList || 'Use credited actors mentioned in title/description if present'}`,
    `Existing Synopsis / YouTube Description: ${movie.synopsis || 'None yet'}`,
    `Existing Ending Notes: ${movie.ending_explained || 'None yet'}`,
    customNotes ? `Editor Custom Notes / Angles to Include: ${customNotes}` : '',
    relatedList ? `Related Movies in Catalog:\n${relatedList}` : '',
    '',
    'REQUIREMENTS (STRICT):',
    '1. Total combined prose across all sections MUST exceed 1,150 words so the guide clears the 1,000-word SEO depth threshold with zero fluff or filler.',
    '2. Write in authoritative, crisp literary film-journalism prose (no emojis, no hype buzzwords, no "in this article we will discuss").',
    '3. Keep legal compliance: refer to the movie as an official YouTube release indexed by an unofficial fan guide.',
    '4. For `term_meanings`, pick out 4 to 6 meaningful character names, Nigerian/Igbo/Yoruba/Pidgin words, title words, or cultural concepts tied to the film and explain their language origin, literal meaning, and narrative significance in this movie.',
    '5. For `cast_portrayals`, provide detailed character & performance breakdowns explaining what each actor portrayed in the movie (include concrete character names if known or derived from the plot).',
    '6. For `lessons`, produce an essay intro plus 5 distinct moral, family, or relationship lessons ("What to learn from <movie>").',
    '7. For `related_stories_intro` and `related_story_links`, explain thematic bridges to related Nollywood movie stories from the catalog above.',
  ]
    .filter(Boolean)
    .join('\n');

  const schema = {
    type: 'object',
    properties: {
      synopsis: {
        type: 'string',
        description:
          'Rich multi-paragraph plot synopsis (at least 300 words, separated by double newlines).',
      },
      ending_explained: {
        type: 'string',
        description:
          'Deep ending explanation and thematic breakdown (at least 220 words, separated by double newlines).',
      },
      lessons_intro: {
        type: 'string',
        description:
          'Editorial overview of what viewers can learn from the movie (at least 100 words).',
      },
      lessons: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            title: { type: 'string' },
            takeaway: { type: 'string' },
            scene_context: { type: 'string' },
          },
          required: ['title', 'takeaway', 'scene_context'],
        },
      },
      cast_portrayals: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            actor_name: { type: 'string' },
            character_name: { type: 'string' },
            role_summary: { type: 'string' },
            performance_notes: { type: 'string' },
          },
          required: ['actor_name', 'character_name', 'role_summary', 'performance_notes'],
        },
      },
      term_meanings: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            term: { type: 'string' },
            category: { type: 'string' },
            language_origin: { type: 'string' },
            literal_meaning: { type: 'string' },
            movie_meaning: { type: 'string' },
          },
          required: ['term', 'category', 'language_origin', 'literal_meaning', 'movie_meaning'],
        },
      },
      related_stories_intro: {
        type: 'string',
        description:
          'Editorial guide comparing this movie to other Nollywood movie stories (at least 120 words).',
      },
      related_story_links: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            movie_slug: { type: 'string' },
            title: { type: 'string' },
            connection: { type: 'string' },
          },
          required: ['movie_slug', 'title', 'connection'],
        },
      },
    },
    required: [
      'synopsis',
      'ending_explained',
      'lessons_intro',
      'lessons',
      'cast_portrayals',
      'term_meanings',
      'related_stories_intro',
      'related_story_links',
    ],
  };

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model: EDITORIAL_MODEL,
      input: prompt,
      system_instruction:
        'You are the Senior Nollywood Film Critic and Programmatic SEO Editor for Nollywood.top. You write authoritative, culturally fluent Nigerian cinema criticism with deep knowledge of Igbo, Yoruba, Hausa, and Nigerian Pidgin names, proverbs, family dynamics, and modern Lagos/Asaba storytelling. Never use emojis or generic AI filler.',
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
      store: false,
    })
  );

  return safeParseJson(interaction.output_text, 'Unable to parse generated pSEO guide JSON');
}

/**
 * Generates a single grounded editorial section at a time using online + YouTube context,
 * written in plain human English and leaving unverified facts blank instead of guessing.
 * Supported sections: 'crew' | 'synopsis' | 'ending_explained' | 'lessons' | 'cast_portrayals' | 'term_meanings' | 'related_stories'
 */
export async function generateMovieSection({ section, movie, relatedMovies = [], customNotes = '' }) {
  const ai = getAiClient();
  const onlineContext = await fetchOnlineMovieContext({
    title: movie.title,
    channelName: movie.channel_name || '',
    youtubeVideoId: movie.youtube_video_id || '',
  });
  const actorNamesOnly = (movie.cast || []).map((c) => c.name).join(', ');
  const relatedList = (relatedMovies || [])
    .slice(0, 6)
    .map((m) => `- ${m.title} [slug: ${m.slug}] on ${m.channel_name || 'Nollywood'}`)
    .join('\n');
  const crew = movie.pseo?.crew || {};

  const sharedContext = [
    `Title: ${movie.title}`,
    `Official YouTube Channel: ${movie.channel_name || 'Nollywood YouTube Channel'}`,
    `Release Date: ${movie.release_date || 'Recent'}`,
    `Format / Part Info: ${movie.part_info || 'Full Feature'}`,
    `Credited Actors: ${actorNamesOnly || 'See verified sources below'}`,
    crew.director || crew.story_writer || crew.script_writer || crew.producer
      ? `Current Crew: Director=${crew.director || 'Unknown'}, Story=${crew.story_writer || 'Unknown'}, Script=${crew.script_writer || 'Unknown'}, Producer=${crew.producer || 'Unknown'}`
      : '',
    section !== 'synopsis' && section !== 'crew' && movie.synopsis
      ? `Verified Synopsis:\n${String(movie.synopsis).slice(0, 1400)}`
      : '',
    onlineContext
      ? `\nVERIFIED ONLINE & YOUTUBE SOURCES (TRUST THESE OVER EVERYTHING ELSE):\n${onlineContext}`
      : '\nVERIFIED ONLINE SOURCES: None found.',
    customNotes ? `Editor Instructions: ${customNotes}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  let sectionPrompt = '';
  let schema = null;

  if (section === 'crew') {
    sectionPrompt = `${sharedContext}\n\nExtract ONLY verified crew credits found in the VERIFIED ONLINE & YOUTUBE SOURCES above (Director, Story Writer, Script Writer / Screenplay, Producer, and brief factual Crew Notes). If any role is NOT explicitly named in the sources above, return an empty string "" for that field—DO NOT guess or invent names.`;
    schema = {
      type: 'object',
      properties: {
        director: { type: 'string' },
        story_writer: { type: 'string' },
        script_writer: { type: 'string' },
        producer: { type: 'string' },
        crew_notes: { type: 'string' },
      },
      required: ['director', 'story_writer', 'script_writer', 'producer', 'crew_notes'],
    };
  } else if (section === 'synopsis') {
    sectionPrompt = `${sharedContext}\n\nWrite ONLY the plot synopsis in plain, clear human English (180-280 words, separated by double newlines). Mention the official YouTube channel and verified director/cast if known. Only include plot details supported by the sources above—if plot details are limited, keep it concise and honest instead of inventing scenes.`;
    schema = {
      type: 'object',
      properties: { synopsis: { type: 'string' } },
      required: ['synopsis'],
    };
  } else if (section === 'ending_explained') {
    sectionPrompt = `${sharedContext}\n\nWrite ONLY the Ending Explained section in plain human English (150-240 words, separated by double newlines) based strictly on the Current Synopsis and VERIFIED SOURCES above. Do not invent plot twists that are not in the sources.`;
    schema = {
      type: 'object',
      properties: { ending_explained: { type: 'string' } },
      required: ['ending_explained'],
    };
  } else if (section === 'lessons') {
    sectionPrompt = `${sharedContext}\n\nWrite ONLY the "What to learn from ${movie.title}" section in plain, natural human English: a short intro (70-110 words) plus 4-5 practical lessons grounded in the verified story.`;
    schema = {
      type: 'object',
      properties: {
        lessons_intro: { type: 'string' },
        lessons: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              takeaway: { type: 'string' },
              scene_context: { type: 'string' },
            },
            required: ['title', 'takeaway', 'scene_context'],
          },
        },
      },
      required: ['lessons_intro', 'lessons'],
    };
  } else if (section === 'cast_portrayals') {
    sectionPrompt = `${sharedContext}\n\nExtract ONLY verified actor-to-character pairs from the VERIFIED ONLINE & YOUTUBE SOURCES above (plus any Credited Actors). Write character portrayal notes in plain, everyday English. If a character name is NOT in the verified sources, use "Credited Cast" instead of guessing.`;
    schema = {
      type: 'object',
      properties: {
        cast_portrayals: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              actor_name: { type: 'string' },
              character_name: { type: 'string' },
              role_summary: { type: 'string' },
              performance_notes: { type: 'string' },
            },
            required: ['actor_name', 'character_name', 'role_summary', 'performance_notes'],
          },
        },
      },
      required: ['cast_portrayals'],
    };
  } else if (section === 'term_meanings') {
    sectionPrompt = `${sharedContext}\n\nPick 3-5 real character names, Nigerian (Igbo, Yoruba, Hausa, Pidgin) words, or title words directly present in this movie's title, cast, or verified synopsis, and explain them in plain everyday English.`;
    schema = {
      type: 'object',
      properties: {
        term_meanings: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              term: { type: 'string' },
              category: { type: 'string' },
              language_origin: { type: 'string' },
              literal_meaning: { type: 'string' },
              movie_meaning: { type: 'string' },
            },
            required: ['term', 'category', 'language_origin', 'literal_meaning', 'movie_meaning'],
          },
        },
      },
      required: ['term_meanings'],
    };
  } else if (section === 'related_stories') {
    sectionPrompt = `${sharedContext}\n\nAvailable Catalog Movies (USE ONLY THESE EXACT SLUGS AND TITLES):\n${relatedList || 'None'}\n\nWrite ONLY the Related Movie Stories intro (80-120 words) in plain human English and pick matching links using ONLY exact movie_slug and title values from the catalog list above.`;
    schema = {
      type: 'object',
      properties: {
        related_stories_intro: { type: 'string' },
        related_story_links: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              movie_slug: { type: 'string' },
              title: { type: 'string' },
              connection: { type: 'string' },
            },
            required: ['movie_slug', 'title', 'connection'],
          },
        },
      },
      required: ['related_stories_intro', 'related_story_links'],
    };
  } else {
    throw new Error(`Unsupported AI section: ${section}`);
  }

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model: EDITORIAL_MODEL,
      input: sectionPrompt,
      system_instruction: HUMAN_WRITER_RULES,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
      store: false,
    })
  );

  return safeParseJson(interaction.output_text, `Unable to parse AI response for section "${section}"`);
}

/**
 * Picks out specific words, character names, Nigerian cultural terms, or title concepts from a movie
 * and explains their linguistic origin, literal meaning, and dramatic role inside the movie.
 */
export async function defineMovieTerms({ movieTitle, synopsis = '', channelName = '', terms = '' }) {
  const ai = getAiClient();
  const prompt = [
    `Analyze the Nollywood movie "${movieTitle}" (${channelName || 'YouTube release'}).`,
    synopsis ? `Plot context: ${synopsis.slice(0, 1200)}` : '',
    terms
      ? `Specifically define and unpack these words / character names / concepts requested by the editor: ${terms}`
      : `Automatically pick out 5 important character names, title words, Nigerian/Igbo/Yoruba/Pidgin terms, or symbolic motifs from this movie and explain what each means in the story.`,
    'Return structured JSON with accurate etymology/cultural origin, literal meaning, and how each term or name functions in the movie. Zero emojis.',
  ]
    .filter(Boolean)
    .join('\n');

  const schema = {
    type: 'object',
    properties: {
      terms: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            term: { type: 'string' },
            category: { type: 'string' },
            language_origin: { type: 'string' },
            literal_meaning: { type: 'string' },
            movie_meaning: { type: 'string' },
          },
          required: ['term', 'category', 'language_origin', 'literal_meaning', 'movie_meaning'],
        },
      },
    },
    required: ['terms'],
  };

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model: EDITORIAL_MODEL,
      input: prompt,
      system_instruction:
        'You are a Nigerian cultural linguist and Nollywood film scholar. Explain Igbo, Yoruba, Hausa, Pidgin, and English character names and thematic words with cultural precision and zero filler.',
      generation_config: { thinking_level: 'minimal' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
      store: false,
    })
  );

  const parsed = safeParseJson(interaction.output_text, 'Unable to parse word meanings JSON');
  return Array.isArray(parsed?.terms) ? parsed.terms : [];
}

/**
 * Editorial discussion & SEO audit partner for /control-nwood.
 * Allows the editor to talk about a movie, audit word depth & pSEO gaps, pick words/meanings,
 * or brainstorm new story angles in stateless multi-turn conversation.
 */
export async function discussAndAuditMovie({ movie, message, history = [] }) {
  const ai = getAiClient();
  const safeHistory = Array.isArray(history) ? history.slice(-8) : [];
  const pseo = movie?.pseo || {};
  const audit = movie?.audit || null;
  const contextHeader = movie
    ? [
        `ACTIVE MOVIE IN EDITOR (AUTHORITATIVE DATA):`,
        `Title: ${movie.title}`,
        `Channel: ${movie.channel_name || 'Nollywood Channel'}`,
        `Cast (${(movie.cast || []).length}): ${(movie.cast || []).map((c) => `${c.name} (${c.character_name || 'Cast'})`).join(', ') || 'None credited yet'}`,
        `Synopsis (${String(movie.synopsis || '').split(/\s+/).filter(Boolean).length} words): ${String(movie.synopsis || '').slice(0, 1200) || '(empty)'}`,
        `Ending Explained (${String(movie.ending_explained || '').split(/\s+/).filter(Boolean).length} words): ${String(movie.ending_explained || '').slice(0, 900) || '(empty)'}`,
        `pSEO Sections Present:`,
        `- Lessons Intro: ${pseo.lessons_intro ? 'Present' : 'Empty'} | Lessons Count: ${Array.isArray(pseo.lessons) ? pseo.lessons.length : 0}`,
        `- Cast Portrayals Count: ${Array.isArray(pseo.cast_portrayals) ? pseo.cast_portrayals.length : 0}`,
        `- Term Meanings Count: ${Array.isArray(pseo.term_meanings) ? pseo.term_meanings.length : 0}`,
        `- Related Stories Intro: ${pseo.related_stories_intro ? 'Present' : 'Empty'} | Related Links Count: ${Array.isArray(pseo.related_story_links) ? pseo.related_story_links.length : 0}`,
        audit
          ? `Computed SEO Audit: ${audit.totalWords} / ${audit.targetWords} words (${audit.score}% readiness) | Checks: ${JSON.stringify(audit.checks)}`
          : `Current Word Count: ${movie.word_count || 0} words (Target: 1,000+ words)`,
      ].join('\n')
    : 'No specific movie selected; assist with Nollywood.top editorial & pSEO strategy.';

  const transcript = safeHistory
    .map((m) => `${m.role === 'assistant' ? 'Editorial AI' : 'Editor'}: ${String(m.text || '')}`)
    .join('\n\n');

  const combinedInput = [
    contextHeader,
    transcript ? `\nPRIOR DISCUSSION:\n${transcript}` : '',
    `\nEDITOR MESSAGE:\n${String(message || '').trim()}`,
  ]
    .filter(Boolean)
    .join('\n');

  const interaction = await runWithRetry(() =>
    ai.interactions.create({
      model: EDITORIAL_MODEL,
      input: combinedInput,
      system_instruction:
        'You are the Editorial Audit & Nollywood Story Advisor inside the Nollywood.top admin desk. Base every audit claim strictly on the AUTHORITATIVE DATA provided above—never claim a section is missing if its count/status is non-zero, and never invent plot points or cast members. Help the editor improve one section at a time toward the 1,000+ word SEO target. Be direct, accurate, and never use emojis.',
      generation_config: { thinking_level: 'minimal' },
      store: false,
    })
  );

  return {
    reply: (interaction.output_text || '').trim(),
    model: EDITORIAL_MODEL,
  };
}
