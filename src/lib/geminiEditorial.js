// Server-side Gemini Editorial & pSEO Intelligence Engine for Nollywood.top (/control-nwood).
// Uses the official @google/genai SDK via ai.interactions.create() with `gemini-3.5-flash-lite`.
// Never import this module in browser/client code.

import { GoogleGenAI } from '@google/genai';

const EDITORIAL_MODEL = 'gemini-3.5-flash-lite';

let cachedAi = null;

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
  const contextHeader = movie
    ? [
        `ACTIVE MOVIE IN EDITOR:`,
        `Title: ${movie.title}`,
        `Channel: ${movie.channel_name || 'Nollywood Channel'}`,
        `Cast: ${(movie.cast || []).map((c) => `${c.name} (${c.character_name || 'Cast'})`).join(', ') || 'None credited yet'}`,
        `Synopsis: ${String(movie.synopsis || '').slice(0, 900)}`,
        `Ending Explained: ${String(movie.ending_explained || '').slice(0, 600)}`,
        `Current Word Count: ${movie.word_count || 0} words (Target: 1,000+ words)`,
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
        'You are the Editorial Audit & Nollywood Story Advisor inside the Nollywood.top admin desk. Help the editor audit movie pages for 1,000+ word SEO completeness, discuss themes and plot arcs, unpack Nigerian/Igbo/Yoruba/Pidgin words and character names, and suggest concrete prose ready to paste into the movie guide. Be direct, insightful, and never use emojis.',
      generation_config: { thinking_level: 'minimal' },
      store: false,
    })
  );

  return {
    reply: (interaction.output_text || '').trim(),
    model: EDITORIAL_MODEL,
  };
}
