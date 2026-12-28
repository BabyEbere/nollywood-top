import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  MessageSquare,
  Plus,
  Save,
  Search,
  Sparkles,
  Trash2,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { CastAvatar } from '../../components/CastAvatar';
import { Link } from '../../components/RouterContext';
import { auditMovieSeo } from '../../lib/seo.js';
import type { CastMember, Channel, Movie } from '../../types';
import {
  createBlankDraft,
  movieToDraft,
  slugifyClient,
  type AccentConfig,
  type EditableMovieDraft,
} from './types';

type EditorSubTab = 'basics' | 'prose' | 'pseo' | 'related';

interface ControlMoviesPageProps {
  accentStyle: AccentConfig;
  loading: boolean;
  movies: Movie[];
  channels: Channel[];
  castDirectory: CastMember[];
  draft: EditableMovieDraft | null;
  setDraft: React.Dispatch<React.SetStateAction<EditableMovieDraft | null>>;
  movieSearch: string;
  setMovieSearch: (q: string) => void;
  savingMovie: boolean;
  generatingSection: string;
  definingTerms: boolean;
  aiNotes: string;
  setAiNotes: (v: string) => void;
  customTermsInput: string;
  setCustomTermsInput: (v: string) => void;
  onSelectMovie: (m: Movie) => void;
  onNewMovie: () => void;
  onSaveMovie: () => void;
  onDeleteMovie: () => void;
  onOpenAiChat: () => void;
  onGenerateSection: (
    section:
      | 'crew'
      | 'synopsis'
      | 'ending_explained'
      | 'lessons'
      | 'cast_portrayals'
      | 'term_meanings'
      | 'related_stories'
  ) => void;
  onDefineTerms: () => void;
  onNavigateToCast: () => void;
}

export function ControlMoviesPage({
  accentStyle,
  loading,
  movies,
  channels,
  castDirectory,
  draft,
  setDraft,
  movieSearch,
  setMovieSearch,
  savingMovie,
  generatingSection,
  definingTerms,
  aiNotes,
  setAiNotes,
  customTermsInput,
  setCustomTermsInput,
  onSelectMovie,
  onNewMovie,
  onSaveMovie,
  onDeleteMovie,
  onOpenAiChat,
  onGenerateSection,
  onDefineTerms,
  onNavigateToCast,
}: ControlMoviesPageProps) {
  const [subTab, setSubTab] = useState<EditorSubTab>('basics');
  const [catalogFilter, setCatalogFilter] = useState<'all' | 'drafts' | 'ready'>('all');
  const [selectedExistingActorSlug, setSelectedExistingActorSlug] = useState('');
  const [newActorNameForMovie, setNewActorNameForMovie] = useState('');
  const [newCharacterForMovie, setNewCharacterForMovie] = useState('');

  const castBySlug = useMemo(() => {
    const map = new Map<string, CastMember>();
    castDirectory.forEach((c) => map.set(c.slug, c));
    return map;
  }, [castDirectory]);

  const filteredMovies = useMemo(() => {
    const q = movieSearch.trim().toLowerCase();
    return movies.filter((m) => {
      const wc = m.word_count || 0;
      if (catalogFilter === 'drafts' && wc >= 1000) return false;
      if (catalogFilter === 'ready' && wc < 1000) return false;
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) ||
        m.channel_name.toLowerCase().includes(q) ||
        m.slug.toLowerCase().includes(q)
      );
    });
  }, [movies, movieSearch, catalogFilter]);

  const liveAudit = useMemo(() => {
    if (!draft) return null;
    const channelObj = channels.find((c) => String(c.id) === String(draft.channel_id));
    return auditMovieSeo({
      ...draft,
      channel_name: channelObj?.name || 'Nollywood Channel',
    });
  }, [draft, channels]);

  const handleAddCastToMovie = () => {
    if (!draft) return;
    let name = '';
    let slug = '';
    let avatar_url = '';

    if (selectedExistingActorSlug) {
      const found = castBySlug.get(selectedExistingActorSlug);
      if (found) {
        name = found.name;
        slug = found.slug;
        avatar_url = found.avatar_url || '';
      }
    } else if (newActorNameForMovie.trim()) {
      name = newActorNameForMovie.trim();
      slug = slugifyClient(name);
      const found = castBySlug.get(slug);
      avatar_url = found?.avatar_url || '';
    }
    if (!name || !slug) return;

    const already = draft.cast.some((c) => c.slug === slug);
    if (already) return;

    setDraft({
      ...draft,
      cast: [
        ...draft.cast,
        {
          name,
          slug,
          character_name: newCharacterForMovie.trim() || 'Credited Cast',
          avatar_url,
        },
      ],
    });
    setSelectedExistingActorSlug('');
    setNewActorNameForMovie('');
    setNewCharacterForMovie('');
  };

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Catalog Picker */}
      <aside className="lg:col-span-4">
        <div className="admin-v40-card rounded-[24px] p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-lg font-semibold text-[#F4EFF4]">
              Movie Catalog ({filteredMovies.length})
            </h2>
            <button
              type="button"
              onClick={onNewMovie}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold ${accentStyle.bg}`}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New
            </button>
          </div>

          {/* Filter Pills */}
          <div className="mt-3 flex gap-1.5">
            {[
              { id: 'all' as const, label: 'All' },
              { id: 'drafts' as const, label: 'Needs 1,000w' },
              { id: 'ready' as const, label: 'Ready' },
            ].map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setCatalogFilter(f.id)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  catalogFilter === f.id
                    ? accentStyle.bg
                    : 'border border-white/12 bg-white/5 text-[#F4EFF4]/70 hover:bg-white/10'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="relative mt-3">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#F4EFF4]/45"
              aria-hidden="true"
            />
            <input
              type="search"
              value={movieSearch}
              onChange={(e) => setMovieSearch(e.target.value)}
              placeholder="Filter catalog..."
              className="w-full rounded-xl py-2 pr-3 pl-8 text-xs"
            />
          </div>

          <div className="mt-3 max-h-[620px] divide-y overflow-y-auto rounded-2xl border border-white/10">
            {loading && movies.length === 0 ? (
              <p className="p-4 text-xs text-[#F4EFF4]/60">Loading catalog...</p>
            ) : filteredMovies.length === 0 ? (
              <p className="p-4 text-xs text-[#F4EFF4]/60">No matching movies.</p>
            ) : (
              filteredMovies.map((m) => {
                const selected = draft?.slug === m.slug;
                const wc = m.word_count || 0;
                return (
                  <button
                    key={m.slug}
                    type="button"
                    onClick={() => onSelectMovie(m)}
                    className={`w-full px-3.5 py-3 text-left transition-colors ${
                      selected ? 'bg-white/12' : 'hover:bg-white/6'
                    }`}
                  >
                    <p className="line-clamp-2 text-xs font-semibold text-[#F4EFF4]">{m.title}</p>
                    <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-[11px]">
                      <span className="truncate text-[#F4EFF4]/55">{m.channel_name}</span>
                      <span className={wc >= 1000 ? 'text-emerald-300' : 'text-[#F0B400]'}>
                        {wc.toLocaleString()}w
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      </aside>

      {/* Right Clean Step-Tabbed Editor */}
      <section className="lg:col-span-8">
        {!draft ? (
          <div className="admin-v40-card rounded-[24px] p-12 text-center text-sm text-[#F4EFF4]/60">
            Select a movie from the catalog or click New to start editing.
          </div>
        ) : (
          <div className="space-y-5">
            {/* Compact Live SEO Audit Bar */}
            <div className="admin-v40-card rounded-[24px] p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-widest text-[#F4EFF4]/55">
                    Live SEO Depth Audit
                  </p>
                  <div className="mt-1 flex flex-wrap items-baseline gap-3">
                    <span
                      className={`font-serif text-3xl font-semibold tabular-nums ${
                        (liveAudit?.totalWords || 0) >= 1000 ? 'text-emerald-300' : 'text-[#F0B400]'
                      }`}
                    >
                      {(liveAudit?.totalWords || 0).toLocaleString()} words
                    </span>
                    <span className="font-mono text-xs text-[#F4EFF4]/65">
                      Readiness: {liveAudit?.score || 0}%
                    </span>
                    {draft.slug && (
                      <Link
                        to={`/movie/${draft.slug}`}
                        className={`inline-flex items-center gap-1 text-xs font-medium hover:underline ${accentStyle.text}`}
                      >
                        Preview Live
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenAiChat}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-white/15 bg-white/8 px-3.5 py-2 text-xs font-medium text-[#F4EFF4] hover:bg-white/14"
                  >
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    Audit with AI
                  </button>
                  <button
                    type="button"
                    disabled={savingMovie}
                    onClick={onSaveMovie}
                    className={`inline-flex min-h-10 items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-60 ${accentStyle.bg}`}
                  >
                    <Save className="h-3.5 w-3.5" aria-hidden="true" />
                    {savingMovie ? 'Saving...' : 'Save Guide'}
                  </button>
                </div>
              </div>

              {liveAudit && (
                <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/10 pt-3 sm:grid-cols-4">
                  {[
                    { label: '1,000+ Words', ok: liveAudit.checks.wordCountTargetMet },
                    { label: 'Rich Synopsis', ok: liveAudit.checks.hasRichSynopsis },
                    { label: 'Ending Notes', ok: liveAudit.checks.hasEndingBreakdown },
                    { label: 'Lessons (3+)', ok: liveAudit.checks.hasLessons },
                    { label: 'Word Meanings', ok: liveAudit.checks.hasTermMeanings },
                    { label: 'Cast Roles', ok: liveAudit.checks.hasCastPortrayals },
                    { label: 'Crew Credits', ok: liveAudit.checks.hasCrewCredits },
                    { label: 'Related Stories', ok: liveAudit.checks.hasRelatedStories },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`flex items-center gap-1.5 font-mono text-[11px] ${
                        item.ok ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {item.ok ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      ) : (
                        <XCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      )}
                      <span>{item.label}</span>
                    </div>
                  ))}
                </div>
              )}

              <input
                type="text"
                value={aiNotes}
                onChange={(e) => setAiNotes(e.target.value)}
                placeholder="Optional AI editorial guidance (e.g. emphasize family inheritance themes)..."
                className="mt-3 w-full rounded-xl px-3 py-2 text-xs"
              />
            </div>

            {/* Clean 4-Step Sub-Tabs */}
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'basics' as const, label: '1. Basics & Cast' },
                { id: 'prose' as const, label: '2. Synopsis & Ending' },
                { id: 'pseo' as const, label: '3. Lessons & Meanings' },
                { id: 'related' as const, label: '4. Related & Actions' },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSubTab(t.id)}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-all ${
                    subTab === t.id
                      ? 'bg-white text-[#141414] shadow-sm'
                      : 'border border-white/12 bg-white/6 text-[#F4EFF4]/75 hover:bg-white/12'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* SUB-TAB 1: BASICS & CAST */}
            {subTab === 'basics' && (
              <div className="space-y-5">
                <div className="admin-v40-card rounded-[24px] p-6 space-y-4">
                  <h3 className="font-serif text-lg font-semibold text-[#F4EFF4]">Movie Metadata</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs text-[#F4EFF4]/65">Title *</label>
                      <input
                        type="text"
                        value={draft.title}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            title: e.target.value,
                            slug: draft.id ? draft.slug : slugifyClient(e.target.value),
                          })
                        }
                        className="mt-1 w-full rounded-xl px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#F4EFF4]/65">URL Slug</label>
                      <input
                        type="text"
                        value={draft.slug}
                        onChange={(e) => setDraft({ ...draft, slug: slugifyClient(e.target.value) })}
                        className="mt-1 w-full rounded-xl px-3 py-2 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#F4EFF4]/65">YouTube Channel</label>
                      <select
                        value={draft.channel_id}
                        onChange={(e) => setDraft({ ...draft, channel_id: e.target.value })}
                        className="mt-1 w-full rounded-xl px-3 py-2 text-sm"
                      >
                        {channels.map((ch) => (
                          <option key={String(ch.id)} value={String(ch.id)}>
                            {ch.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs text-[#F4EFF4]/65">YouTube Video ID</label>
                      <input
                        type="text"
                        value={draft.youtube_video_id}
                        onChange={(e) => setDraft({ ...draft, youtube_video_id: e.target.value })}
                        placeholder="e.g. dQw4w9WgXcQ"
                        className="mt-1 w-full rounded-xl px-3 py-2 font-mono text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#F4EFF4]/65">Release Date</label>
                      <input
                        type="date"
                        value={draft.release_date}
                        onChange={(e) => setDraft({ ...draft, release_date: e.target.value })}
                        className="mt-1 w-full rounded-xl px-3 py-2 font-mono text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs text-[#F4EFF4]/65">Part / Format</label>
                        <input
                          type="text"
                          value={draft.part_info}
                          onChange={(e) => setDraft({ ...draft, part_info: e.target.value })}
                          className="mt-1 w-full rounded-xl px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-[#F4EFF4]/65">Runtime (sec)</label>
                        <input
                          type="number"
                          value={draft.duration_seconds}
                          onChange={(e) =>
                            setDraft({ ...draft, duration_seconds: Number(e.target.value || 0) })
                          }
                          className="mt-1 w-full rounded-xl px-3 py-2 font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>
                  <label className="inline-flex items-center gap-2 text-xs text-[#F4EFF4]/80">
                    <input
                      type="checkbox"
                      checked={draft.editorial_locked}
                      onChange={(e) => setDraft({ ...draft, editorial_locked: e.target.checked })}
                      className="h-4 w-4 accent-[#E898C8]"
                    />
                    <span>Lock editorial content against YouTube sync overwrites</span>
                  </label>
                </div>

                {/* Director, Writers, Producer & Crew Card */}
                <div className="admin-v40-card rounded-[24px] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-serif text-lg font-semibold text-[#F4EFF4]">
                        Director, Writers, Producer &amp; Crew
                      </h3>
                      <p className="font-mono text-[11px] text-[#F4EFF4]/55">
                        /movie/{draft.slug || 'slug'}/crew · Leave blank if unverified
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={Boolean(generatingSection)}
                      onClick={() => onGenerateSection('crew')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold disabled:opacity-60 ${accentStyle.bg}`}
                    >
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      {generatingSection === 'crew'
                        ? 'Searching Online...'
                        : 'AI Lookup Crew (Online + YT)'}
                    </button>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs text-[#F4EFF4]/65">Director</label>
                      <input
                        type="text"
                        value={draft.pseo.crew?.director || ''}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            pseo: {
                              ...draft.pseo,
                              crew: {
                                director: e.target.value,
                                story_writer: draft.pseo.crew?.story_writer || '',
                                script_writer: draft.pseo.crew?.script_writer || '',
                                producer: draft.pseo.crew?.producer || '',
                                crew_notes: draft.pseo.crew?.crew_notes || '',
                              },
                            },
                          })
                        }
                        placeholder="Leave blank if not verified"
                        className="mt-1 w-full rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#F4EFF4]/65">Story Writer</label>
                      <input
                        type="text"
                        value={draft.pseo.crew?.story_writer || ''}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            pseo: {
                              ...draft.pseo,
                              crew: {
                                director: draft.pseo.crew?.director || '',
                                story_writer: e.target.value,
                                script_writer: draft.pseo.crew?.script_writer || '',
                                producer: draft.pseo.crew?.producer || '',
                                crew_notes: draft.pseo.crew?.crew_notes || '',
                              },
                            },
                          })
                        }
                        placeholder="Leave blank if not verified"
                        className="mt-1 w-full rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#F4EFF4]/65">Script Writer / Screenplay</label>
                      <input
                        type="text"
                        value={draft.pseo.crew?.script_writer || ''}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            pseo: {
                              ...draft.pseo,
                              crew: {
                                director: draft.pseo.crew?.director || '',
                                story_writer: draft.pseo.crew?.story_writer || '',
                                script_writer: e.target.value,
                                producer: draft.pseo.crew?.producer || '',
                                crew_notes: draft.pseo.crew?.crew_notes || '',
                              },
                            },
                          })
                        }
                        placeholder="Leave blank if not verified"
                        className="mt-1 w-full rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-[#F4EFF4]/65">Producer</label>
                      <input
                        type="text"
                        value={draft.pseo.crew?.producer || ''}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            pseo: {
                              ...draft.pseo,
                              crew: {
                                director: draft.pseo.crew?.director || '',
                                story_writer: draft.pseo.crew?.story_writer || '',
                                script_writer: draft.pseo.crew?.script_writer || '',
                                producer: e.target.value,
                                crew_notes: draft.pseo.crew?.crew_notes || '',
                              },
                            },
                          })
                        }
                        placeholder="Leave blank if not verified"
                        className="mt-1 w-full rounded-xl px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#F4EFF4]/65">Additional Crew Notes</label>
                    <textarea
                      rows={2}
                      value={draft.pseo.crew?.crew_notes || ''}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          pseo: {
                            ...draft.pseo,
                            crew: {
                              director: draft.pseo.crew?.director || '',
                              story_writer: draft.pseo.crew?.story_writer || '',
                              script_writer: draft.pseo.crew?.script_writer || '',
                              producer: draft.pseo.crew?.producer || '',
                              crew_notes: e.target.value,
                            },
                          },
                        })
                      }
                      placeholder="DOP, editor, production house (only if verified)..."
                      className="mt-1 w-full rounded-xl px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="admin-v40-card rounded-[24px] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-serif text-lg font-semibold text-[#F4EFF4]">
                      Cast Credits &amp; Portrayals
                    </h3>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={Boolean(generatingSection)}
                        onClick={() => onGenerateSection('cast_portrayals')}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold disabled:opacity-60 ${accentStyle.bg}`}
                      >
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        {generatingSection === 'cast_portrayals' ? 'Writing...' : 'AI Write Portrayals'}
                      </button>
                      <button
                        type="button"
                        onClick={onNavigateToCast}
                        className="text-xs text-[#F4EFF4]/70 hover:underline"
                      >
                        Manage Portraits
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {draft.cast.map((credit, idx) => {
                      const shared = castBySlug.get(credit.slug);
                      return (
                        <div
                          key={`${credit.slug}-${idx}`}
                          className="admin-v40-subcard flex flex-wrap items-center gap-3 rounded-xl p-3"
                        >
                          <CastAvatar
                            name={credit.name}
                            avatarUrl={shared?.avatar_url || credit.avatar_url || ''}
                            size="sm"
                          />
                          <div className="min-w-[140px] flex-1">
                            <p className="text-xs font-semibold text-[#F4EFF4]">{credit.name}</p>
                            <p className="font-mono text-[10px] text-[#F4EFF4]/50">{credit.slug}</p>
                          </div>
                          <input
                            type="text"
                            value={credit.character_name}
                            onChange={(e) => {
                              const next = [...draft.cast];
                              next[idx] = { ...next[idx], character_name: e.target.value };
                              setDraft({ ...draft, cast: next });
                            }}
                            placeholder="Character portrayed"
                            className="w-44 rounded-xl px-2.5 py-1.5 text-xs"
                          />
                          <button
                            type="button"
                            aria-label={`Remove ${credit.name}`}
                            onClick={() =>
                              setDraft({
                                ...draft,
                                cast: draft.cast.filter((_, i) => i !== idx),
                              })
                            }
                            className="rounded-lg p-1.5 text-rose-300 hover:bg-rose-400/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  <div className="grid gap-2 pt-2 sm:grid-cols-12">
                    <select
                      value={selectedExistingActorSlug}
                      onChange={(e) => {
                        setSelectedExistingActorSlug(e.target.value);
                        if (e.target.value) setNewActorNameForMovie('');
                      }}
                      className="rounded-xl px-2.5 py-2 text-xs sm:col-span-4"
                    >
                      <option value="">Pick existing actor...</option>
                      {castDirectory.map((c) => (
                        <option key={c.slug} value={c.slug}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={newActorNameForMovie}
                      onChange={(e) => {
                        setNewActorNameForMovie(e.target.value);
                        if (e.target.value) setSelectedExistingActorSlug('');
                      }}
                      placeholder="...or new actor name"
                      className="rounded-xl px-2.5 py-2 text-xs sm:col-span-3"
                    />
                    <input
                      type="text"
                      value={newCharacterForMovie}
                      onChange={(e) => setNewCharacterForMovie(e.target.value)}
                      placeholder="Character name"
                      className="rounded-xl px-2.5 py-2 text-xs sm:col-span-3"
                    />
                    <button
                      type="button"
                      onClick={handleAddCastToMovie}
                      className={`rounded-xl px-3 py-2 text-xs font-semibold sm:col-span-2 ${accentStyle.bg}`}
                    >
                      Add
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* SUB-TAB 2: SYNOPSIS & ENDING */}
            {subTab === 'prose' && (
              <div className="admin-v40-card rounded-[24px] p-6 space-y-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold uppercase tracking-widest text-[#F4EFF4]/70">
                      Plot Synopsis (target 300+ words)
                    </label>
                    <button
                      type="button"
                      disabled={Boolean(generatingSection)}
                      onClick={() => onGenerateSection('synopsis')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold disabled:opacity-60 ${accentStyle.bg}`}
                    >
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      {generatingSection === 'synopsis' ? 'Writing...' : 'AI Write Synopsis'}
                    </button>
                  </div>
                  <textarea
                    rows={8}
                    value={draft.synopsis}
                    onChange={(e) => setDraft({ ...draft, synopsis: e.target.value })}
                    className="mt-2 w-full rounded-2xl px-3.5 py-3 text-sm leading-relaxed"
                  />
                </div>

                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold uppercase tracking-widest text-[#F4EFF4]/70">
                      Ending Explained (target 220+ words)
                    </label>
                    <button
                      type="button"
                      disabled={Boolean(generatingSection)}
                      onClick={() => onGenerateSection('ending_explained')}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold disabled:opacity-60 ${accentStyle.bg}`}
                    >
                      <Sparkles className="h-3 w-3" aria-hidden="true" />
                      {generatingSection === 'ending_explained' ? 'Writing...' : 'AI Write Ending'}
                    </button>
                  </div>
                  <textarea
                    rows={7}
                    value={draft.ending_explained}
                    onChange={(e) => setDraft({ ...draft, ending_explained: e.target.value })}
                    className="mt-2 w-full rounded-2xl px-3.5 py-3 text-sm leading-relaxed"
                  />
                </div>
              </div>
            )}

            {/* SUB-TAB 3: LESSONS & WORD MEANINGS */}
            {subTab === 'pseo' && (
              <div className="space-y-5">
                <div className="admin-v40-card rounded-[24px] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-serif text-lg font-semibold text-[#F4EFF4]">
                        What to Learn from {draft.title || 'Movie'}
                      </h3>
                      <p className="font-mono text-[11px] text-[#F4EFF4]/55">
                        /movie/{draft.slug || 'slug'}/lessons
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={Boolean(generatingSection)}
                        onClick={() => onGenerateSection('lessons')}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold disabled:opacity-60 ${accentStyle.bg}`}
                      >
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        {generatingSection === 'lessons' ? 'Writing...' : 'AI Write Lessons'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            pseo: {
                              ...draft.pseo,
                              lessons: [...draft.pseo.lessons, { title: '', takeaway: '', scene_context: '' }],
                            },
                          })
                        }
                        className="rounded-full border border-white/15 bg-white/8 px-3 py-1.5 text-xs text-[#F4EFF4]"
                      >
                        + Add Lesson
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={3}
                    value={draft.pseo.lessons_intro}
                    onChange={(e) =>
                      setDraft({ ...draft, pseo: { ...draft.pseo, lessons_intro: e.target.value } })
                    }
                    placeholder="Editorial overview of moral lessons..."
                    className="w-full rounded-xl px-3 py-2 text-xs"
                  />

                  <div className="space-y-2.5">
                    {draft.pseo.lessons.map((lesson, idx) => (
                      <div key={idx} className="admin-v40-subcard rounded-xl p-3 space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={lesson.title}
                            onChange={(e) => {
                              const next = [...draft.pseo.lessons];
                              next[idx] = { ...next[idx], title: e.target.value };
                              setDraft({ ...draft, pseo: { ...draft.pseo, lessons: next } });
                            }}
                            placeholder={`Lesson #${idx + 1} title`}
                            className="flex-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold"
                          />
                          <button
                            type="button"
                            aria-label="Remove lesson"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                pseo: {
                                  ...draft.pseo,
                                  lessons: draft.pseo.lessons.filter((_, i) => i !== idx),
                                },
                              })
                            }
                            className="rounded p-1.5 text-rose-300 hover:bg-rose-400/15"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={lesson.takeaway}
                          onChange={(e) => {
                            const next = [...draft.pseo.lessons];
                            next[idx] = { ...next[idx], takeaway: e.target.value };
                            setDraft({ ...draft, pseo: { ...draft.pseo, lessons: next } });
                          }}
                          placeholder="Takeaway..."
                          className="w-full rounded-lg px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div className="admin-v40-card rounded-[24px] p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-serif text-lg font-semibold text-[#F4EFF4]">
                        Character Names &amp; Cultural Word Meanings
                      </h3>
                      <p className="font-mono text-[11px] text-[#F4EFF4]/55">
                        /movie/{draft.slug || 'slug'}/meaning
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={customTermsInput}
                      onChange={(e) => setCustomTermsInput(e.target.value)}
                      placeholder="Optional terms/names (e.g. Okosisi, Amara)..."
                      className="min-w-[200px] flex-1 rounded-xl px-3 py-2 text-xs"
                    />
                    <button
                      type="button"
                      disabled={definingTerms}
                      onClick={onDefineTerms}
                      className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-60 ${accentStyle.bg}`}
                    >
                      <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      {definingTerms ? 'Defining...' : 'Pick & Define Words (AI)'}
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {draft.pseo.term_meanings.map((item, idx) => (
                      <div key={idx} className="admin-v40-subcard rounded-xl p-3 space-y-2">
                        <div className="grid gap-2 sm:grid-cols-12">
                          <input
                            type="text"
                            value={item.term}
                            onChange={(e) => {
                              const next = [...draft.pseo.term_meanings];
                              next[idx] = { ...next[idx], term: e.target.value };
                              setDraft({ ...draft, pseo: { ...draft.pseo, term_meanings: next } });
                            }}
                            placeholder="Term"
                            className="rounded-lg px-2.5 py-1.5 text-xs font-semibold sm:col-span-4"
                          />
                          <input
                            type="text"
                            value={item.language_origin}
                            onChange={(e) => {
                              const next = [...draft.pseo.term_meanings];
                              next[idx] = { ...next[idx], language_origin: e.target.value };
                              setDraft({ ...draft, pseo: { ...draft.pseo, term_meanings: next } });
                            }}
                            placeholder="Origin"
                            className="rounded-lg px-2.5 py-1.5 text-xs sm:col-span-7"
                          />
                          <button
                            type="button"
                            aria-label="Remove term"
                            onClick={() =>
                              setDraft({
                                ...draft,
                                pseo: {
                                  ...draft.pseo,
                                  term_meanings: draft.pseo.term_meanings.filter((_, i) => i !== idx),
                                },
                              })
                            }
                            className="flex items-center justify-center rounded p-1.5 text-rose-300 hover:bg-rose-400/15 sm:col-span-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                        <textarea
                          rows={2}
                          value={item.movie_meaning}
                          onChange={(e) => {
                            const next = [...draft.pseo.term_meanings];
                            next[idx] = { ...next[idx], movie_meaning: e.target.value };
                            setDraft({ ...draft, pseo: { ...draft.pseo, term_meanings: next } });
                          }}
                          placeholder="Narrative meaning in the movie..."
                          className="w-full rounded-lg px-2.5 py-1.5 text-xs"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* SUB-TAB 4: RELATED STORIES & DELETE */}
            {subTab === 'related' && (
              <div className="admin-v40-card rounded-[24px] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-[#F4EFF4]">
                      Related Movie Stories
                    </h3>
                    <p className="font-mono text-[11px] text-[#F4EFF4]/55">
                      /movie/{draft.slug || 'slug'}/related
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(generatingSection)}
                    onClick={() => onGenerateSection('related_stories')}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold disabled:opacity-60 ${accentStyle.bg}`}
                  >
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    {generatingSection === 'related_stories' ? 'Writing...' : 'AI Write Related'}
                  </button>
                </div>

                <textarea
                  rows={5}
                  value={draft.pseo.related_stories_intro}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      pseo: { ...draft.pseo, related_stories_intro: e.target.value },
                    })
                  }
                  placeholder="Compare this release to related Nollywood stories in your catalog..."
                  className="w-full rounded-xl px-3 py-2.5 text-sm"
                />

                {draft.id && (
                  <div className="border-t border-white/10 pt-4">
                    <button
                      type="button"
                      onClick={onDeleteMovie}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/35 bg-rose-500/10 px-4 py-2 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete Movie Guide
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

export { createBlankDraft, movieToDraft };

