import {
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Film,
  Lock,
  MessageSquare,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import { type ChangeEvent, type FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { CastAvatar } from '../components/CastAvatar';
import { HeadMeta } from '../components/HeadMeta';
import { Link } from '../components/RouterContext';
import { auditMovieSeo, emptyPseoData, parsePseoData } from '../lib/seo.js';
import type {
  AdConfigMap,
  AdSlotSetting,
  CastMember,
  Channel,
  Movie,
  MoviePseoData,
  SyncRun,
} from '../types';

interface ControlNwoodPageProps {
  adConfig: AdConfigMap | null;
  onAdConfigUpdated: (next: AdConfigMap) => void;
}

interface IntegrationsInfo {
  baseConfigured: boolean;
  baseKeyType?: string;
  baseUrl: string;
  youtubeConfigured: boolean;
  geminiConfigured?: boolean;
  siteUrl: string;
}

interface EditableCastCredit {
  name: string;
  slug: string;
  character_name: string;
  avatar_url?: string;
}

interface EditableMovieDraft {
  id?: number | string;
  youtube_video_id: string;
  channel_id: string;
  slug: string;
  title: string;
  release_date: string;
  duration_seconds: number;
  thumbnail_url: string;
  synopsis: string;
  ending_explained: string;
  part_info: string;
  views_snapshot: number;
  editorial_locked: boolean;
  cast: EditableCastCredit[];
  pseo: MoviePseoData;
}

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
}

function slugifyClient(input: string): string {
  return String(input || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);
}

function movieToDraft(movie: Movie): EditableMovieDraft {
  return {
    id: movie.id,
    youtube_video_id: movie.youtube_video_id || '',
    channel_id: String(movie.channel_id || ''),
    slug: movie.slug || '',
    title: movie.title || '',
    release_date: movie.release_date || '',
    duration_seconds: Number(movie.duration_seconds || 0),
    thumbnail_url: movie.thumbnail_url || '',
    synopsis: movie.synopsis || '',
    ending_explained: movie.ending_explained || '',
    part_info: movie.part_info || 'Full Feature',
    views_snapshot: Number(movie.views_snapshot || 0),
    editorial_locked: movie.editorial_locked !== false,
    cast: (movie.cast || []).map((c) => ({
      name: c.name,
      slug: c.slug,
      character_name: c.character_name || 'Credited Cast',
      avatar_url: c.avatar_url || '',
    })),
    pseo: parsePseoData(movie),
  };
}

function createBlankDraft(defaultChannelId: string): EditableMovieDraft {
  return {
    youtube_video_id: '',
    channel_id: defaultChannelId,
    slug: '',
    title: '',
    release_date: new Date().toISOString().slice(0, 10),
    duration_seconds: 5400,
    thumbnail_url: '',
    synopsis: '',
    ending_explained: '',
    part_info: 'Full Feature',
    views_snapshot: 0,
    editorial_locked: true,
    cast: [],
    pseo: emptyPseoData(),
  };
}

export function ControlNwoodPage({ adConfig, onAdConfigUpdated }: ControlNwoodPageProps) {
  // Session token held strictly in React JS memory (never localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string>('');
  const [authChecked, setAuthChecked] = useState(false);
  const [requiresSetup, setRequiresSetup] = useState(false);
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirm, setAuthConfirm] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  // Studio data
  const [activeTab, setActiveTab] = useState<'movies' | 'cast' | 'ops'>('movies');
  const [loading, setLoading] = useState(false);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [castDirectory, setCastDirectory] = useState<CastMember[]>([]);
  const [runs, setRuns] = useState<SyncRun[]>([]);
  const [integrations, setIntegrations] = useState<IntegrationsInfo | null>(null);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Movie editor state
  const [movieSearch, setMovieSearch] = useState('');
  const [draft, setDraft] = useState<EditableMovieDraft | null>(null);
  const [savingMovie, setSavingMovie] = useState(false);
  const [aiNotes, setAiNotes] = useState('');
  const [generatingGuide, setGeneratingGuide] = useState(false);
  const [customTermsInput, setCustomTermsInput] = useState('');
  const [definingTerms, setDefiningTerms] = useState(false);

  // Add cast to movie controls
  const [selectedExistingActorSlug, setSelectedExistingActorSlug] = useState('');
  const [newActorNameForMovie, setNewActorNameForMovie] = useState('');
  const [newCharacterForMovie, setNewCharacterForMovie] = useState('');

  // AI Discussion / Audit Chat
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatSending, setChatSending] = useState(false);

  // Cast Directory editor state
  const [castSearch, setCastSearch] = useState('');
  const [editingCast, setEditingCast] = useState<{
    slug: string;
    name: string;
    role_notes: string;
    avatar_url: string;
    isNew?: boolean;
  } | null>(null);
  const [savingCast, setSavingCast] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  // Ops state
  const [zoneDrafts, setZoneDrafts] = useState<Record<string, string>>({});
  const [dryRunning, setDryRunning] = useState(false);
  const [liveSyncing, setLiveSyncing] = useState(false);

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    }),
    [authToken]
  );

  // Check initial auth state
  useEffect(() => {
    fetch('/api/control-nwood/auth/status')
      .then((res) => res.json())
      .then((payload) => {
        setRequiresSetup(Boolean(payload.requiresSetup));
        setAuthChecked(true);
      })
      .catch(() => setAuthChecked(true));
  }, []);

  useEffect(() => {
    if (!adConfig) return;
    const nextDrafts: Record<string, string> = {};
    Object.values(adConfig).forEach((slot) => {
      nextDrafts[slot.key] = slot.zoneId || '';
    });
    setZoneDrafts(nextDrafts);
  }, [adConfig]);

  const loadOverview = useCallback(
    async (tokenOverride?: string, preserveSelectedSlug?: string) => {
      const token = tokenOverride || authToken;
      if (!token) return;
      setLoading(true);
      try {
        const res = await fetch('/api/control-nwood/overview', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.status === 401) {
          setAuthToken('');
          return;
        }
        const payload = await res.json();
        if (!res.ok) throw new Error(payload.error || 'Unable to load editorial overview');
        const loadedMovies: Movie[] = payload.movies || [];
        const loadedChannels: Channel[] = payload.channels || [];
        const loadedCast: CastMember[] = payload.cast || [];
        setMovies(loadedMovies);
        setChannels(loadedChannels);
        setCastDirectory(loadedCast);
        setRuns(payload.runs || []);
        setIntegrations(payload.integrations || null);
        if (payload.slots) onAdConfigUpdated(payload.slots);

        if (loadedMovies.length > 0) {
          const targetSlug = preserveSelectedSlug || draft?.slug || loadedMovies[0].slug;
          const match = loadedMovies.find((m) => m.slug === targetSlug) || loadedMovies[0];
          setDraft(movieToDraft(match));
        } else if (!draft) {
          setDraft(createBlankDraft(String(loadedChannels[0]?.id || '')));
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load control studio');
      } finally {
        setLoading(false);
      }
    },
    [authToken, draft, onAdConfigUpdated]
  );

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (requiresSetup) {
      if (authPassword.length < 6) {
        setAuthError('Password must be at least 6 characters.');
        return;
      }
      if (authPassword !== authConfirm) {
        setAuthError('Passwords do not match.');
        return;
      }
    }
    setAuthBusy(true);
    try {
      const endpoint = requiresSetup
        ? '/api/control-nwood/auth/setup'
        : '/api/control-nwood/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password: authPassword }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Authentication failed');
      setAuthToken(payload.token);
      setRequiresSetup(false);
      setAuthPassword('');
      setAuthConfirm('');
      await loadOverview(payload.token);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setAuthBusy(false);
    }
  };

  const castBySlug = useMemo(() => {
    const map = new Map<string, CastMember>();
    castDirectory.forEach((c) => map.set(c.slug, c));
    return map;
  }, [castDirectory]);

  const liveAudit = useMemo(() => {
    if (!draft) return null;
    const channelObj = channels.find((c) => String(c.id) === String(draft.channel_id));
    return auditMovieSeo({
      ...draft,
      channel_name: channelObj?.name || 'Nollywood Channel',
    });
  }, [draft, channels]);

  const filteredMovies = useMemo(() => {
    const q = movieSearch.trim().toLowerCase();
    if (!q) return movies;
    return movies.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        m.channel_name.toLowerCase().includes(q) ||
        m.slug.toLowerCase().includes(q)
    );
  }, [movies, movieSearch]);

  const filteredCast = useMemo(() => {
    const q = castSearch.trim().toLowerCase();
    if (!q) return castDirectory;
    return castDirectory.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        String(c.role_notes || '').toLowerCase().includes(q)
    );
  }, [castDirectory, castSearch]);

  const handleSaveMovie = async () => {
    if (!draft) return;
    setSavingMovie(true);
    setErrorMsg('');
    setFeedback('');
    try {
      const res = await fetch('/api/control-nwood/movies', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          ...draft,
          slug: draft.slug.trim() || slugifyClient(draft.title),
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Unable to save movie');
      setFeedback(
        `Saved "${payload.movie.title}" (${payload.audit?.totalWords || 0} words · SEO Score ${payload.audit?.score || 0}%).`
      );
      await loadOverview(authToken, payload.movie.slug);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save movie');
    } finally {
      setSavingMovie(false);
    }
  };

  const handleDeleteMovie = async () => {
    if (!draft?.slug) return;
    setErrorMsg('');
    setFeedback('');
    try {
      const res = await fetch(`/api/control-nwood/movies/${encodeURIComponent(draft.slug)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Unable to delete movie');
      setFeedback(`Removed "${draft.title}" from the catalog.`);
      setDraft(null);
      await loadOverview(authToken);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete movie');
    }
  };

  const handleGenerateAiGuide = async () => {
    if (!draft?.title.trim()) {
      setErrorMsg('Enter a movie title first before generating the pSEO guide.');
      return;
    }
    setGeneratingGuide(true);
    setErrorMsg('');
    setFeedback('');
    try {
      const channelObj = channels.find((c) => String(c.id) === String(draft.channel_id));
      const res = await fetch('/api/control-nwood/ai/generate-guide', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          movie: {
            ...draft,
            channel_name: channelObj?.name || 'Nollywood Channel',
          },
          customNotes: aiNotes,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'AI guide generation failed');

      const g = payload.generated;
      setDraft((prev) => {
        if (!prev) return prev;
        // Merge character names into existing cast credits if matched
        const mergedCast = [...prev.cast];
        for (const p of g.cast_portrayals || []) {
          const actorSlug = slugifyClient(p.actor_name);
          const idx = mergedCast.findIndex((c) => c.slug === actorSlug);
          if (idx >= 0) {
            if (!mergedCast[idx].character_name || mergedCast[idx].character_name === 'Credited Cast') {
              mergedCast[idx] = { ...mergedCast[idx], character_name: p.character_name };
            }
          } else if (p.actor_name) {
            const known = castBySlug.get(actorSlug);
            mergedCast.push({
              name: known?.name || p.actor_name,
              slug: actorSlug,
              character_name: p.character_name || 'Credited Cast',
              avatar_url: known?.avatar_url || '',
            });
          }
        }
        return {
          ...prev,
          synopsis: g.synopsis || prev.synopsis,
          ending_explained: g.ending_explained || prev.ending_explained,
          editorial_locked: true,
          cast: mergedCast,
          pseo: {
            lessons_intro: g.lessons_intro || '',
            lessons: Array.isArray(g.lessons) ? g.lessons : [],
            cast_portrayals: (g.cast_portrayals || []).map(
              (cp: {
                actor_name: string;
                character_name: string;
                role_summary: string;
                performance_notes: string;
              }) => ({
                ...cp,
                actor_slug: slugifyClient(cp.actor_name),
              })
            ),
            term_meanings: Array.isArray(g.term_meanings) ? g.term_meanings : [],
            related_stories_intro: g.related_stories_intro || '',
            related_story_links: Array.isArray(g.related_story_links) ? g.related_story_links : [],
          },
        };
      });
      setFeedback(
        `AI generated ${payload.audit?.totalWords || 0} editorial words across synopsis, lessons, actor portrayals, word meanings, and related stories. Review and click Save Movie Guide to publish.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI guide generation failed');
    } finally {
      setGeneratingGuide(false);
    }
  };

  const handleDefineTerms = async () => {
    if (!draft?.title.trim()) {
      setErrorMsg('Select or enter a movie title first.');
      return;
    }
    setDefiningTerms(true);
    setErrorMsg('');
    setFeedback('');
    try {
      const channelObj = channels.find((c) => String(c.id) === String(draft.channel_id));
      const res = await fetch('/api/control-nwood/ai/define-terms', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          movieTitle: draft.title,
          synopsis: draft.synopsis,
          channelName: channelObj?.name || '',
          terms: customTermsInput,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Word meaning extraction failed');
      const incoming = Array.isArray(payload.terms) ? payload.terms : [];
      setDraft((prev) => {
        if (!prev) return prev;
        const existingTerms = new Set(prev.pseo.term_meanings.map((t) => t.term.toLowerCase()));
        const uniqueNew = incoming.filter(
          (t: { term?: string }) => t.term && !existingTerms.has(t.term.toLowerCase())
        );
        return {
          ...prev,
          pseo: {
            ...prev.pseo,
            term_meanings: [...prev.pseo.term_meanings, ...uniqueNew],
          },
        };
      });
      setCustomTermsInput('');
      setFeedback(`Added ${incoming.length} word & character name meanings to this movie guide.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to define terms');
    } finally {
      setDefiningTerms(false);
    }
  };

  const handleSendChat = async (e?: FormEvent, presetPrompt?: string) => {
    if (e) e.preventDefault();
    const message = (presetPrompt ?? chatInput).trim();
    if (!message || chatSending) return;
    setChatInput('');
    const nextHistory: ChatMessage[] = [...chatMessages, { role: 'user', text: message }];
    setChatMessages(nextHistory);
    setChatSending(true);
    try {
      const channelObj = channels.find((c) => String(c.id) === String(draft?.channel_id));
      const res = await fetch('/api/control-nwood/ai/discuss', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          movie: draft
            ? {
                ...draft,
                channel_name: channelObj?.name || '',
                word_count: liveAudit?.totalWords || 0,
              }
            : null,
          message,
          history: chatMessages,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'AI discussion error');
      setChatMessages([...nextHistory, { role: 'assistant', text: payload.reply || '' }]);
    } catch (err) {
      setChatMessages([
        ...nextHistory,
        {
          role: 'assistant',
          text: err instanceof Error ? `Error: ${err.message}` : 'Unable to reach AI advisor.',
        },
      ]);
    } finally {
      setChatSending(false);
    }
  };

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
    if (draft.cast.some((c) => c.slug === slug)) {
      setErrorMsg(`${name} is already credited on this movie.`);
      return;
    }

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
    setErrorMsg('');
  };

  const handleUploadAvatarFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingCast) return;
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Portrait image must be under 2 MB.');
      return;
    }
    setUploadingAvatar(true);
    setErrorMsg('');
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read image file'));
        reader.readAsDataURL(file);
      });
      const res = await fetch('/api/control-nwood/cast/upload-avatar', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ dataUrl }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Upload failed');
      setEditingCast((prev) => (prev ? { ...prev, avatar_url: payload.avatar_url } : prev));
      setFeedback('Portrait uploaded. Click Save Cast Profile to apply across every movie.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload portrait');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSaveCastProfile = async () => {
    if (!editingCast?.name.trim()) return;
    setSavingCast(true);
    setErrorMsg('');
    setFeedback('');
    try {
      const slug = editingCast.slug.trim() || slugifyClient(editingCast.name);
      const res = await fetch('/api/control-nwood/cast', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          slug,
          name: editingCast.name.trim(),
          role_notes: editingCast.role_notes.trim(),
          avatar_url: editingCast.avatar_url.trim(),
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Unable to save cast member');
      setFeedback(
        `Saved ${payload.person.name}. Their portrait now reuses automatically on every movie where they are credited.`
      );
      setEditingCast({
        slug: payload.person.slug,
        name: payload.person.name,
        role_notes: payload.person.role_notes || '',
        avatar_url: payload.person.avatar_url || '',
      });
      await loadOverview(authToken);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save cast member');
    } finally {
      setSavingCast(false);
    }
  };

  const handleSaveSlot = async (slot: AdSlotSetting, nextEnabled: boolean, nextZoneId: string) => {
    setErrorMsg('');
    setFeedback('');
    try {
      const res = await fetch('/api/control-nwood/ad-config', {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({
          slotKey: slot.key,
          enabled: nextEnabled,
          zoneId: nextZoneId,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Unable to update ad slot');
      onAdConfigUpdated(payload.slots);
      setFeedback(`Updated ${slot.label} placement settings.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save placement');
    }
  };

  const handleRunSync = async (mode: 'dry-run' | 'live') => {
    if (mode === 'dry-run') setDryRunning(true);
    else setLiveSyncing(true);
    setErrorMsg('');
    setFeedback('');
    try {
      const res = await fetch(`/api/control-nwood/sync/${mode}`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ maxPerChannel: 5 }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Sync failed');
      setFeedback(
        mode === 'live'
          ? `Synced ${payload.itemsImported} releases across ${payload.channelsChecked} active channels.`
          : `Dry-run checked ${payload.channelsChecked} channels (${payload.itemsImported} features).`
      );
      await loadOverview(authToken);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setDryRunning(false);
      setLiveSyncing(false);
    }
  };

  // Auth Gate View
  if (!authChecked) {
    return (
      <main className="mx-auto max-w-md px-4 py-20">
        <div className="h-48 animate-pulse rounded-md bg-[#F2EFE9]" />
      </main>
    );
  }

  if (!authToken) {
    return (
      <>
        <HeadMeta
          title="Editorial Control Studio | Nollywood.top"
          description="Private editorial studio for Nollywood.top."
          canonicalPath="/control-nwood"
          robots="noindex, nofollow"
        />
        <main className="mx-auto max-w-md px-4 py-16 sm:px-6">
          <div className="rounded-md border border-[#E6E1D8] bg-[#FBF9F5] p-8 shadow-sm">
            <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-[#854D0E]">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Private Editorial Access</span>
            </div>
            <h1 className="mt-3 font-serif text-3xl font-semibold text-[#181615]">
              {requiresSetup ? 'Claim Editorial Studio' : 'Control Nwood Sign In'}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#5C564F]">
              {requiresSetup
                ? 'Set your first-run admin password to lock /control-nwood. You can also override it anytime via ADMIN_PASSCODE in Secrets.'
                : 'Enter your editorial password to manage 1,000+ word pSEO guides, AI audits, reusable cast portraits, and sync controls.'}
            </p>

            {authError && (
              <div
                role="alert"
                className="mt-4 rounded-md border border-[#9A3412]/30 bg-[#9A3412]/5 px-3.5 py-2.5 text-xs text-[#9A3412]"
              >
                {authError}
              </div>
            )}

            <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
              <div>
                <label htmlFor="admin-password" className="block text-xs font-medium text-[#181615]">
                  {requiresSetup ? 'Create Admin Password (min 6 chars)' : 'Admin Password'}
                </label>
                <input
                  id="admin-password"
                  type="password"
                  required
                  minLength={6}
                  autoComplete={requiresSetup ? 'new-password' : 'current-password'}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="mt-1.5 w-full rounded-md border border-[#E6E1D8] bg-white px-3.5 py-2.5 text-sm text-[#181615] focus-visible:outline-2 focus-visible:outline-[#14532D]"
                />
              </div>

              {requiresSetup && (
                <div>
                  <label htmlFor="admin-confirm" className="block text-xs font-medium text-[#181615]">
                    Confirm Admin Password
                  </label>
                  <input
                    id="admin-confirm"
                    type="password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    value={authConfirm}
                    onChange={(e) => setAuthConfirm(e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-[#E6E1D8] bg-white px-3.5 py-2.5 text-sm text-[#181615] focus-visible:outline-2 focus-visible:outline-[#14532D]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="w-full min-h-11 rounded-md bg-[#14532D] px-4 py-2.5 text-sm font-medium text-[#FBF9F5] transition-colors hover:bg-[#0F3F22] disabled:opacity-60"
              >
                {authBusy
                  ? 'Verifying...'
                  : requiresSetup
                    ? 'Claim Admin Password & Enter Studio'
                    : 'Enter Control Studio'}
              </button>
            </form>
          </div>
        </main>
      </>
    );
  }

  const slotsList = adConfig ? Object.values(adConfig) : [];

  return (
    <>
      <HeadMeta
        title="Editorial Control Studio | Nollywood.top"
        description="Private Nollywood.top editorial desk for 1,000+ word pSEO guides, AI auditing, reusable cast portraits, and YouTube sync."
        canonicalPath="/control-nwood"
        robots="noindex, nofollow"
      />

      <main className="mx-auto max-w-7xl px-4 pt-8 pb-12 sm:px-6 lg:px-8">
        {/* Studio Header */}
        <header className="flex flex-col gap-5 border-b border-[#E6E1D8] pb-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-[#854D0E]">
              /control-nwood · Editorial Command Studio
            </p>
            <h1 className="mt-1.5 font-serif text-3xl font-semibold text-[#181615] sm:text-4xl">
              Nollywood.top pSEO &amp; AI Editorial Desk
            </h1>
            <p className="mt-1.5 text-sm text-[#5C564F]">
              Add or edit movies, audit 1,000+ word pSEO guides with AI, unpack character names &amp; Nigerian word
              meanings, and manage reusable cast portraits.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('movies')}
              className={`inline-flex min-h-10 items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === 'movies'
                  ? 'bg-[#14532D] text-[#FBF9F5]'
                  : 'border border-[#E6E1D8] bg-[#FBF9F5] text-[#181615] hover:bg-[#F2EFE9]'
              }`}
            >
              <Film className="h-4 w-4" aria-hidden="true" />
              Movies &amp; pSEO ({movies.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('cast')}
              className={`inline-flex min-h-10 items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === 'cast'
                  ? 'bg-[#14532D] text-[#FBF9F5]'
                  : 'border border-[#E6E1D8] bg-[#FBF9F5] text-[#181615] hover:bg-[#F2EFE9]'
              }`}
            >
              <Users className="h-4 w-4" aria-hidden="true" />
              Cast Portraits ({castDirectory.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ops')}
              className={`inline-flex min-h-10 items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                activeTab === 'ops'
                  ? 'bg-[#14532D] text-[#FBF9F5]'
                  : 'border border-[#E6E1D8] bg-[#FBF9F5] text-[#181615] hover:bg-[#F2EFE9]'
              }`}
            >
              <Settings className="h-4 w-4" aria-hidden="true" />
              Sync &amp; Monetag
            </button>
            <button
              type="button"
              onClick={() => setAuthToken('')}
              className="min-h-10 rounded-md border border-[#E6E1D8] px-3.5 py-2 text-xs font-medium text-[#5C564F] hover:bg-[#F2EFE9] hover:text-[#181615]"
            >
              Sign Out
            </button>
          </div>
        </header>

        {feedback && (
          <div
            role="status"
            className="mt-5 rounded-md border border-[#14532D]/30 bg-[#14532D]/5 px-4 py-3 text-sm text-[#14532D]"
          >
            {feedback}
          </div>
        )}
        {errorMsg && (
          <div
            role="alert"
            className="mt-5 rounded-md border border-[#9A3412]/30 bg-[#9A3412]/5 px-4 py-3 text-sm text-[#9A3412]"
          >
            {errorMsg}
          </div>
        )}

        {/* TAB 1: MOVIES & 1,000+ WORD pSEO STUDIO */}
        {activeTab === 'movies' && (
          <div className="mt-6 grid gap-8 lg:grid-cols-12">
            {/* Left Rail: Movie Catalog Picker */}
            <aside className="lg:col-span-4 xl:col-span-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-[#5C564F]">
                  Movie Catalog
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    setDraft(createBlankDraft(String(channels[0]?.id || '')));
                    setChatMessages([]);
                    setFeedback('');
                    setErrorMsg('');
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-[#14532D] px-3 py-1.5 text-xs font-medium text-[#FBF9F5] hover:bg-[#0F3F22]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  New Movie
                </button>
              </div>

              <div className="relative mt-3">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#8A8279]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={movieSearch}
                  onChange={(e) => setMovieSearch(e.target.value)}
                  placeholder="Filter movies..."
                  aria-label="Filter movies in catalog"
                  className="w-full rounded-md border border-[#E6E1D8] bg-white py-2 pr-3 pl-9 text-xs text-[#181615] placeholder:text-[#8A8279]"
                />
              </div>

              <div className="mt-3 max-h-[760px] divide-y divide-[#E6E1D8] overflow-y-auto rounded-md border border-[#E6E1D8] bg-white">
                {loading && movies.length === 0 ? (
                  <p className="p-4 text-xs text-[#5C564F]">Loading catalog...</p>
                ) : (
                  filteredMovies.map((m) => {
                    const selected = draft?.slug === m.slug;
                    const wc = m.word_count || 0;
                    return (
                      <button
                        key={m.slug}
                        type="button"
                        onClick={() => {
                          setDraft(movieToDraft(m));
                          setChatMessages([]);
                          setErrorMsg('');
                          setFeedback('');
                        }}
                        className={`w-full px-3.5 py-3 text-left transition-colors ${
                          selected ? 'bg-[#14532D]/10' : 'hover:bg-[#F2EFE9]/60'
                        }`}
                      >
                        <p className="line-clamp-2 text-xs font-semibold text-[#181615]">{m.title}</p>
                        <div className="mt-1.5 flex items-center justify-between gap-2 font-mono text-[11px]">
                          <span className="truncate text-[#5C564F]">{m.channel_name}</span>
                          <span
                            className={`shrink-0 font-medium tabular-nums ${
                              wc >= 1000 ? 'text-[#14532D]' : 'text-[#854D0E]'
                            }`}
                          >
                            {wc.toLocaleString()}w
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </aside>

            {/* Right Main Column: Comprehensive Movie & pSEO Editor */}
            <section className="lg:col-span-8 xl:col-span-9">
              {!draft ? (
                <div className="rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/40 p-10 text-center text-sm text-[#5C564F]">
                  Select a movie on the left or click New Movie to begin editing.
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Live SEO Word Count & AI Action Bar */}
                  <div className="rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/55 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-widest text-[#5C564F]">
                          Live pSEO Depth Audit (1,000+ Word Target)
                        </p>
                        <div className="mt-1 flex flex-wrap items-baseline gap-3">
                          <span
                            className={`font-mono text-2xl font-semibold tabular-nums ${
                              (liveAudit?.totalWords || 0) >= 1000
                                ? 'text-[#14532D]'
                                : 'text-[#854D0E]'
                            }`}
                          >
                            {(liveAudit?.totalWords || 0).toLocaleString()} words
                          </span>
                          <span className="font-mono text-xs text-[#5C564F]">
                            SEO Readiness: {liveAudit?.score || 0}%
                          </span>
                          {draft.slug && (
                            <Link
                              to={`/movie/${draft.slug}`}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#14532D] hover:underline"
                            >
                              Preview Live Page
                              <ExternalLink className="h-3 w-3" aria-hidden="true" />
                            </Link>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => setChatOpen((v) => !v)}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-md border border-[#E6E1D8] bg-white px-3.5 py-2 text-xs font-medium text-[#181615] hover:bg-[#F2EFE9]"
                        >
                          <MessageSquare className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
                          {chatOpen ? 'Hide AI Movie Talk' : 'Talk & Audit with AI'}
                        </button>
                        <button
                          type="button"
                          disabled={generatingGuide}
                          onClick={handleGenerateAiGuide}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-[#854D0E] px-4 py-2 text-xs font-medium text-[#FBF9F5] hover:bg-[#6E3E0B] disabled:opacity-60"
                        >
                          <Sparkles
                            className={`h-3.5 w-3.5 ${generatingGuide ? 'animate-pulse' : ''}`}
                            aria-hidden="true"
                          />
                          {generatingGuide
                            ? 'Writing 1,150+ Words...'
                            : 'Generate 1,150+ Word pSEO Guide (AI)'}
                        </button>
                        <button
                          type="button"
                          disabled={savingMovie}
                          onClick={handleSaveMovie}
                          className="inline-flex min-h-10 items-center gap-1.5 rounded-md bg-[#14532D] px-4 py-2 text-xs font-medium text-[#FBF9F5] hover:bg-[#0F3F22] disabled:opacity-60"
                        >
                          <Save className="h-3.5 w-3.5" aria-hidden="true" />
                          {savingMovie ? 'Saving...' : 'Save Movie Guide'}
                        </button>
                      </div>
                    </div>

                    {/* SEO Checklist Strip */}
                    {liveAudit && (
                      <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#E6E1D8] pt-3 text-xs sm:grid-cols-4">
                        {[
                          { label: '1,000+ Words', ok: liveAudit.checks.wordCountTargetMet },
                          { label: 'What to Learn (3+)', ok: liveAudit.checks.hasLessons },
                          { label: 'Word / Name Meanings', ok: liveAudit.checks.hasTermMeanings },
                          { label: 'Cast Portrayals', ok: liveAudit.checks.hasCastPortrayals },
                        ].map((item) => (
                          <div
                            key={item.label}
                            className={`flex items-center gap-1.5 font-mono text-[11px] ${
                              item.ok ? 'text-[#14532D]' : 'text-[#854D0E]'
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{item.label}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Optional Custom AI Angle Input */}
                    <div className="mt-3">
                      <label htmlFor="ai-notes" className="sr-only">
                        Optional AI editorial notes or story angle
                      </label>
                      <input
                        id="ai-notes"
                        type="text"
                        value={aiNotes}
                        onChange={(e) => setAiNotes(e.target.value)}
                        placeholder="Optional guidance for AI generator (e.g. emphasize Igbo family inheritance themes, mention Emmy's sacrifice...)"
                        className="w-full rounded-md border border-[#E6E1D8] bg-white px-3 py-2 text-xs text-[#181615] placeholder:text-[#8A8279]"
                      />
                    </div>
                  </div>

                  {/* Interactive AI Movie Discussion & Audit Panel */}
                  {chatOpen && (
                    <div className="rounded-md border border-[#14532D]/30 bg-white p-5">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E6E1D8] pb-3">
                        <div>
                          <h3 className="font-serif text-lg font-semibold text-[#181615]">
                            Editorial Movie Discussion &amp; SEO Audit AI
                          </h3>
                          <p className="text-xs text-[#5C564F]">
                            Talk through plot twists, audit thin paragraphs, or ask what specific Nigerian words or
                            character names mean in this movie.
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              handleSendChat(
                                undefined,
                                'Audit this movie guide for SEO gaps and tell me the top 3 sections to expand past 1,000 words.'
                              )
                            }
                            className="rounded border border-[#E6E1D8] px-2.5 py-1 text-[11px] font-medium text-[#181615] hover:bg-[#F2EFE9]"
                          >
                            Run SEO Audit
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleSendChat(
                                undefined,
                                'Pick out 5 important character names or Nigerian cultural terms from this film and explain their meanings.'
                              )
                            }
                            className="rounded border border-[#E6E1D8] px-2.5 py-1 text-[11px] font-medium text-[#181615] hover:bg-[#F2EFE9]"
                          >
                            Pick Words &amp; Meanings
                          </button>
                        </div>
                      </div>

                      <div className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
                        {chatMessages.length === 0 ? (
                          <p className="text-xs text-[#5C564F]">
                            Start a conversation about <strong>{draft.title || 'this movie'}</strong>. Ask for plot
                            critique, character analysis, Yoruba/Igbo/Pidgin word meanings, or moral lessons.
                          </p>
                        ) : (
                          chatMessages.map((msg, idx) => (
                            <div
                              key={idx}
                              className={`rounded-md p-3 text-xs leading-relaxed whitespace-pre-wrap ${
                                msg.role === 'user'
                                  ? 'ml-8 bg-[#14532D] text-[#FBF9F5]'
                                  : 'mr-4 border border-[#E6E1D8] bg-[#FBF9F5] text-[#181615]'
                              }`}
                            >
                              {msg.text}
                            </div>
                          ))
                        )}
                      </div>

                      <form onSubmit={handleSendChat} className="mt-3 flex gap-2">
                        <input
                          type="text"
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          placeholder="Ask AI to audit this movie, explain a character name, or discuss the ending..."
                          className="flex-1 rounded-md border border-[#E6E1D8] bg-[#FBF9F5] px-3 py-2 text-xs text-[#181615]"
                        />
                        <button
                          type="submit"
                          disabled={chatSending}
                          className="inline-flex items-center gap-1.5 rounded-md bg-[#14532D] px-4 py-2 text-xs font-medium text-[#FBF9F5] hover:bg-[#0F3F22] disabled:opacity-60"
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          {chatSending ? 'Thinking...' : 'Send'}
                        </button>
                      </form>
                    </div>
                  )}

                  {/* Core Metadata Form */}
                  <div className="rounded-md border border-[#E6E1D8] bg-white p-5">
                    <h3 className="font-serif text-lg font-semibold text-[#181615]">
                      1. Core Release Metadata
                    </h3>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-[#5C564F]">Movie Title</label>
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
                          className="mt-1 w-full rounded-md border border-[#E6E1D8] px-3 py-2 text-sm text-[#181615]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#5C564F]">URL Slug</label>
                        <input
                          type="text"
                          value={draft.slug}
                          onChange={(e) => setDraft({ ...draft, slug: e.target.value })}
                          className="mt-1 w-full rounded-md border border-[#E6E1D8] px-3 py-2 font-mono text-xs text-[#181615]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#5C564F]">Channel Hub</label>
                        <select
                          value={draft.channel_id}
                          onChange={(e) => setDraft({ ...draft, channel_id: e.target.value })}
                          className="mt-1 w-full rounded-md border border-[#E6E1D8] bg-white px-3 py-2 text-sm text-[#181615]"
                        >
                          {channels.map((ch) => (
                            <option key={ch.slug} value={String(ch.id)}>
                              {ch.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#5C564F]">
                          Official YouTube Video ID (11 chars)
                        </label>
                        <input
                          type="text"
                          value={draft.youtube_video_id}
                          onChange={(e) => setDraft({ ...draft, youtube_video_id: e.target.value })}
                          placeholder="e.g. 5QGE4nV3Li8"
                          className="mt-1 w-full rounded-md border border-[#E6E1D8] px-3 py-2 font-mono text-xs text-[#181615]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#5C564F]">Thumbnail URL</label>
                        <input
                          type="url"
                          value={draft.thumbnail_url}
                          onChange={(e) => setDraft({ ...draft, thumbnail_url: e.target.value })}
                          placeholder="https://i.ytimg.com/vi/.../maxresdefault.jpg"
                          className="mt-1 w-full rounded-md border border-[#E6E1D8] px-3 py-2 font-mono text-xs text-[#181615]"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-[#5C564F]">Release Date</label>
                        <input
                          type="date"
                          value={draft.release_date}
                          onChange={(e) => setDraft({ ...draft, release_date: e.target.value })}
                          className="mt-1 w-full rounded-md border border-[#E6E1D8] px-3 py-2 font-mono text-xs text-[#181615]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-[#5C564F]">Part / Format</label>
                          <input
                            type="text"
                            value={draft.part_info}
                            onChange={(e) => setDraft({ ...draft, part_info: e.target.value })}
                            className="mt-1 w-full rounded-md border border-[#E6E1D8] px-3 py-2 text-xs text-[#181615]"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-[#5C564F]">Runtime (sec)</label>
                          <input
                            type="number"
                            value={draft.duration_seconds}
                            onChange={(e) =>
                              setDraft({ ...draft, duration_seconds: Number(e.target.value || 0) })
                            }
                            className="mt-1 w-full rounded-md border border-[#E6E1D8] px-3 py-2 font-mono text-xs text-[#181615]"
                          />
                        </div>
                      </div>
                    </div>

                    <label className="mt-4 inline-flex items-center gap-2 text-xs text-[#181615]">
                      <input
                        type="checkbox"
                        checked={draft.editorial_locked}
                        onChange={(e) => setDraft({ ...draft, editorial_locked: e.target.checked })}
                        className="h-4 w-4 accent-[#14532D]"
                      />
                      <span>
                        Lock editorial content (prevents automated YouTube sync from overwriting your synopsis &amp;
                        pSEO sections)
                      </span>
                    </label>
                  </div>

                  {/* Synopsis & Ending Explained */}
                  <div className="rounded-md border border-[#E6E1D8] bg-white p-5 space-y-4">
                    <h3 className="font-serif text-lg font-semibold text-[#181615]">
                      2. Full Plot Synopsis &amp; Ending Explained
                    </h3>
                    <div>
                      <label className="block text-xs font-medium text-[#5C564F]">
                        Plot Synopsis (multi-paragraph, target 300+ words)
                      </label>
                      <textarea
                        rows={7}
                        value={draft.synopsis}
                        onChange={(e) => setDraft({ ...draft, synopsis: e.target.value })}
                        className="mt-1 w-full rounded-md border border-[#E6E1D8] px-3 py-2.5 text-sm leading-relaxed text-[#181615]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5C564F]">
                        Ending Explained &amp; Thematic Breakdown (target 220+ words)
                      </label>
                      <textarea
                        rows={6}
                        value={draft.ending_explained}
                        onChange={(e) => setDraft({ ...draft, ending_explained: e.target.value })}
                        className="mt-1 w-full rounded-md border border-[#E6E1D8] px-3 py-2.5 text-sm leading-relaxed text-[#181615]"
                      />
                    </div>
                  </div>

                  {/* Cast & Reusable Portraits + "What Actor Portrayed" */}
                  <div className="rounded-md border border-[#E6E1D8] bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-lg font-semibold text-[#181615]">
                          3. Cast Credits &amp; What Each Actor Portrayed
                        </h3>
                        <p className="text-xs text-[#5C564F]">
                          Portraits are pulled automatically from the Cast Directory — upload once and reuse across
                          every film.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab('cast')}
                        className="text-xs font-medium text-[#14532D] hover:underline"
                      >
                        Manage Cast Portraits
                      </button>
                    </div>

                    {/* Credited cast list */}
                    <div className="mt-4 space-y-2.5">
                      {draft.cast.map((credit, idx) => {
                        const shared = castBySlug.get(credit.slug);
                        const avatarUrl = shared?.avatar_url || credit.avatar_url || '';
                        return (
                          <div
                            key={`${credit.slug}-${idx}`}
                            className="flex flex-wrap items-center gap-3 rounded-md border border-[#E6E1D8] bg-[#FBF9F5] p-3"
                          >
                            <CastAvatar name={credit.name} avatarUrl={avatarUrl} size="sm" />
                            <div className="min-w-[140px] flex-1">
                              <p className="text-xs font-semibold text-[#181615]">{credit.name}</p>
                              <p className="font-mono text-[11px] text-[#5C564F]">
                                /movie/{draft.slug || 'slug'}/cast/{credit.slug}
                              </p>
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
                              className="w-48 rounded-md border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs text-[#181615]"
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
                              className="rounded p-1.5 text-[#9A3412] hover:bg-[#9A3412]/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {/* Add actor row */}
                    <div className="mt-4 grid gap-2.5 border-t border-[#E6E1D8] pt-4 sm:grid-cols-12">
                      <select
                        value={selectedExistingActorSlug}
                        onChange={(e) => {
                          setSelectedExistingActorSlug(e.target.value);
                          if (e.target.value) setNewActorNameForMovie('');
                        }}
                        className="rounded-md border border-[#E6E1D8] bg-white px-2.5 py-2 text-xs text-[#181615] sm:col-span-4"
                      >
                        <option value="">Pick existing actor (reuses portrait)...</option>
                        {castDirectory.map((c) => (
                          <option key={c.slug} value={c.slug}>
                            {c.name} {c.avatar_url ? '(Has portrait)' : ''}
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
                        placeholder="...or type new actor name"
                        className="rounded-md border border-[#E6E1D8] px-2.5 py-2 text-xs text-[#181615] sm:col-span-3"
                      />
                      <input
                        type="text"
                        value={newCharacterForMovie}
                        onChange={(e) => setNewCharacterForMovie(e.target.value)}
                        placeholder="Character name (e.g. Emmy)"
                        className="rounded-md border border-[#E6E1D8] px-2.5 py-2 text-xs text-[#181615] sm:col-span-3"
                      />
                      <button
                        type="button"
                        onClick={handleAddCastToMovie}
                        className="rounded-md bg-[#14532D] px-3 py-2 text-xs font-medium text-[#FBF9F5] hover:bg-[#0F3F22] sm:col-span-2"
                      >
                        Add Credit
                      </button>
                    </div>

                    {/* Detailed Cast Portrayal Analyses (pSEO spoke copy) */}
                    {draft.pseo.cast_portrayals.length > 0 && (
                      <div className="mt-5 space-y-3 border-t border-[#E6E1D8] pt-4">
                        <p className="text-xs font-semibold uppercase tracking-widest text-[#5C564F]">
                          Detailed Portrayal Guides (&ldquo;What Actor Portrayed Character in Movie&rdquo;)
                        </p>
                        {draft.pseo.cast_portrayals.map((cp, idx) => (
                          <div key={idx} className="rounded-md border border-[#E6E1D8] bg-[#FBF9F5] p-3.5 space-y-2">
                            <div className="grid gap-2 sm:grid-cols-2">
                              <input
                                type="text"
                                value={cp.actor_name}
                                onChange={(e) => {
                                  const next = [...draft.pseo.cast_portrayals];
                                  next[idx] = {
                                    ...next[idx],
                                    actor_name: e.target.value,
                                    actor_slug: slugifyClient(e.target.value),
                                  };
                                  setDraft({ ...draft, pseo: { ...draft.pseo, cast_portrayals: next } });
                                }}
                                placeholder="Actor name"
                                className="rounded border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs font-medium"
                              />
                              <input
                                type="text"
                                value={cp.character_name}
                                onChange={(e) => {
                                  const next = [...draft.pseo.cast_portrayals];
                                  next[idx] = { ...next[idx], character_name: e.target.value };
                                  setDraft({ ...draft, pseo: { ...draft.pseo, cast_portrayals: next } });
                                }}
                                placeholder="Character name"
                                className="rounded border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs"
                              />
                            </div>
                            <textarea
                              rows={2}
                              value={cp.role_summary}
                              onChange={(e) => {
                                const next = [...draft.pseo.cast_portrayals];
                                next[idx] = { ...next[idx], role_summary: e.target.value };
                                setDraft({ ...draft, pseo: { ...draft.pseo, cast_portrayals: next } });
                              }}
                              placeholder="What the character represents in the story..."
                              className="w-full rounded border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs"
                            />
                            <textarea
                              rows={2}
                              value={cp.performance_notes}
                              onChange={(e) => {
                                const next = [...draft.pseo.cast_portrayals];
                                next[idx] = { ...next[idx], performance_notes: e.target.value };
                                setDraft({ ...draft, pseo: { ...draft.pseo, cast_portrayals: next } });
                              }}
                              placeholder="Performance & acting notes..."
                              className="w-full rounded border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* pSEO Module: What to Learn from (Movie) */}
                  <div className="rounded-md border border-[#E6E1D8] bg-white p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-lg font-semibold text-[#181615]">
                          4. What to Learn from {draft.title || 'This Movie'}
                        </h3>
                        <p className="font-mono text-[11px] text-[#5C564F]">
                          Dedicated pSEO spoke: /movie/{draft.slug || 'slug'}/lessons
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            pseo: {
                              ...draft.pseo,
                              lessons: [
                                ...draft.pseo.lessons,
                                { title: '', takeaway: '', scene_context: '' },
                              ],
                            },
                          })
                        }
                        className="inline-flex items-center gap-1 rounded border border-[#E6E1D8] px-2.5 py-1.5 text-xs font-medium text-[#181615] hover:bg-[#F2EFE9]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add Lesson
                      </button>
                    </div>

                    <textarea
                      rows={3}
                      value={draft.pseo.lessons_intro}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          pseo: { ...draft.pseo, lessons_intro: e.target.value },
                        })
                      }
                      placeholder="Editorial overview explaining the central moral and life lessons viewers take away from this movie..."
                      className="w-full rounded-md border border-[#E6E1D8] px-3 py-2 text-xs leading-relaxed text-[#181615]"
                    />

                    <div className="space-y-3">
                      {draft.pseo.lessons.map((lesson, idx) => (
                        <div key={idx} className="rounded-md border border-[#E6E1D8] bg-[#FBF9F5] p-3.5 space-y-2">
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
                              className="flex-1 rounded border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs font-semibold"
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
                              className="rounded p-1.5 text-[#9A3412] hover:bg-[#9A3412]/10"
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
                            placeholder="Core takeaway & real-world insight..."
                            className="w-full rounded border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs"
                          />
                          <input
                            type="text"
                            value={lesson.scene_context}
                            onChange={(e) => {
                              const next = [...draft.pseo.lessons];
                              next[idx] = { ...next[idx], scene_context: e.target.value };
                              setDraft({ ...draft, pseo: { ...draft.pseo, lessons: next } });
                            }}
                            placeholder="How this plays out in the movie's plot..."
                            className="w-full rounded border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* pSEO Module: Character Names & Word Meanings */}
                  <div className="rounded-md border border-[#E6E1D8] bg-white p-5 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-serif text-lg font-semibold text-[#181615]">
                          5. What Character Names &amp; Story Words Mean
                        </h3>
                        <p className="font-mono text-[11px] text-[#5C564F]">
                          Dedicated pSEO spoke: /movie/{draft.slug || 'slug'}/meaning
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            pseo: {
                              ...draft.pseo,
                              term_meanings: [
                                ...draft.pseo.term_meanings,
                                {
                                  term: '',
                                  category: 'Character Name',
                                  language_origin: 'Igbo / Yoruba / Nigerian English',
                                  literal_meaning: '',
                                  movie_meaning: '',
                                },
                              ],
                            },
                          })
                        }
                        className="inline-flex items-center gap-1 rounded border border-[#E6E1D8] px-2.5 py-1.5 text-xs font-medium text-[#181615] hover:bg-[#F2EFE9]"
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add Term
                      </button>
                    </div>

                    {/* AI Word / Name Picker */}
                    <div className="flex flex-wrap gap-2 rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/50 p-3">
                      <input
                        type="text"
                        value={customTermsInput}
                        onChange={(e) => setCustomTermsInput(e.target.value)}
                        placeholder="Type specific words/names (e.g. Okosisi, Emmy, Ikoyi) or leave blank to auto-pick from this movie..."
                        className="min-w-[220px] flex-1 rounded border border-[#E6E1D8] bg-white px-3 py-1.5 text-xs text-[#181615]"
                      />
                      <button
                        type="button"
                        disabled={definingTerms}
                        onClick={handleDefineTerms}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#14532D] px-3.5 py-1.5 text-xs font-medium text-[#FBF9F5] hover:bg-[#0F3F22] disabled:opacity-60"
                      >
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        {definingTerms ? 'Defining...' : 'Pick & Define Words (AI)'}
                      </button>
                    </div>

                    <div className="space-y-3">
                      {draft.pseo.term_meanings.map((item, idx) => (
                        <div key={idx} className="rounded-md border border-[#E6E1D8] bg-[#FBF9F5] p-3.5 space-y-2">
                          <div className="grid gap-2 sm:grid-cols-12">
                            <input
                              type="text"
                              value={item.term}
                              onChange={(e) => {
                                const next = [...draft.pseo.term_meanings];
                                next[idx] = { ...next[idx], term: e.target.value };
                                setDraft({ ...draft, pseo: { ...draft.pseo, term_meanings: next } });
                              }}
                              placeholder="Word or Character Name"
                              className="rounded border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs font-semibold sm:col-span-4"
                            />
                            <input
                              type="text"
                              value={item.category}
                              onChange={(e) => {
                                const next = [...draft.pseo.term_meanings];
                                next[idx] = { ...next[idx], category: e.target.value };
                                setDraft({ ...draft, pseo: { ...draft.pseo, term_meanings: next } });
                              }}
                              placeholder="Category (Character Name / Title Term)"
                              className="rounded border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs sm:col-span-3"
                            />
                            <input
                              type="text"
                              value={item.language_origin}
                              onChange={(e) => {
                                const next = [...draft.pseo.term_meanings];
                                next[idx] = { ...next[idx], language_origin: e.target.value };
                                setDraft({ ...draft, pseo: { ...draft.pseo, term_meanings: next } });
                              }}
                              placeholder="Origin (e.g. Igbo)"
                              className="rounded border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs sm:col-span-4"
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
                              className="flex items-center justify-center rounded p-1.5 text-[#9A3412] hover:bg-[#9A3412]/10 sm:col-span-1"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                          <input
                            type="text"
                            value={item.literal_meaning}
                            onChange={(e) => {
                              const next = [...draft.pseo.term_meanings];
                              next[idx] = { ...next[idx], literal_meaning: e.target.value };
                              setDraft({ ...draft, pseo: { ...draft.pseo, term_meanings: next } });
                            }}
                            placeholder="Literal / cultural meaning..."
                            className="w-full rounded border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs"
                          />
                          <textarea
                            rows={2}
                            value={item.movie_meaning}
                            onChange={(e) => {
                              const next = [...draft.pseo.term_meanings];
                              next[idx] = { ...next[idx], movie_meaning: e.target.value };
                              setDraft({ ...draft, pseo: { ...draft.pseo, term_meanings: next } });
                            }}
                            placeholder="What this name or word signifies inside the movie..."
                            className="w-full rounded border border-[#E6E1D8] bg-white px-2.5 py-1.5 text-xs"
                          />
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* pSEO Module: Other Movie Stories Related to (Movie) */}
                  <div className="rounded-md border border-[#E6E1D8] bg-white p-5 space-y-3">
                    <div>
                      <h3 className="font-serif text-lg font-semibold text-[#181615]">
                        6. Other Movie Stories Related to {draft.title || 'This Movie'}
                      </h3>
                      <p className="font-mono text-[11px] text-[#5C564F]">
                        Dedicated pSEO spoke: /movie/{draft.slug || 'slug'}/related
                      </p>
                    </div>
                    <textarea
                      rows={4}
                      value={draft.pseo.related_stories_intro}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          pseo: { ...draft.pseo, related_stories_intro: e.target.value },
                        })
                      }
                      placeholder="Explain which other Nollywood movie stories share themes, cast chemistry, or moral tension with this title..."
                      className="w-full rounded-md border border-[#E6E1D8] px-3 py-2 text-xs leading-relaxed text-[#181615]"
                    />
                  </div>

                  {/* Bottom Save / Delete Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E6E1D8] pt-4">
                    {draft.id ? (
                      <button
                        type="button"
                        onClick={handleDeleteMovie}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[#9A3412]/30 px-3.5 py-2 text-xs font-medium text-[#9A3412] hover:bg-[#9A3412]/5"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete Movie
                      </button>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      disabled={savingMovie}
                      onClick={handleSaveMovie}
                      className="inline-flex min-h-11 items-center gap-2 rounded-md bg-[#14532D] px-6 py-2.5 text-sm font-medium text-[#FBF9F5] hover:bg-[#0F3F22] disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" aria-hidden="true" />
                      {savingMovie ? 'Saving to Base...' : 'Save Movie Guide & Publish pSEO Pages'}
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: CAST DIRECTORY & REUSABLE PORTRAITS */}
        {activeTab === 'cast' && (
          <div className="mt-6 grid gap-8 lg:grid-cols-12">
            <aside className="lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-xs font-semibold uppercase tracking-widest text-[#5C564F]">
                  Reusable Cast Directory
                </h2>
                <button
                  type="button"
                  onClick={() =>
                    setEditingCast({ slug: '', name: '', role_notes: '', avatar_url: '', isNew: true })
                  }
                  className="inline-flex items-center gap-1 rounded-md bg-[#14532D] px-3 py-1.5 text-xs font-medium text-[#FBF9F5] hover:bg-[#0F3F22]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  Add Actor
                </button>
              </div>
              <input
                type="search"
                value={castSearch}
                onChange={(e) => setCastSearch(e.target.value)}
                placeholder="Search actors..."
                className="mt-3 w-full rounded-md border border-[#E6E1D8] bg-white px-3 py-2 text-xs text-[#181615]"
              />
              <div className="mt-3 max-h-[640px] divide-y divide-[#E6E1D8] overflow-y-auto rounded-md border border-[#E6E1D8] bg-white">
                {filteredCast.map((person) => (
                  <button
                    key={person.slug}
                    type="button"
                    onClick={() =>
                      setEditingCast({
                        slug: person.slug,
                        name: person.name,
                        role_notes: person.role_notes || '',
                        avatar_url: person.avatar_url || '',
                      })
                    }
                    className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                      editingCast?.slug === person.slug ? 'bg-[#14532D]/10' : 'hover:bg-[#F2EFE9]/60'
                    }`}
                  >
                    <CastAvatar name={person.name} avatarUrl={person.avatar_url} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-[#181615]">{person.name}</p>
                      <p className="font-mono text-[11px] text-[#5C564F]">
                        {person.credit_count || 0} movies ·{' '}
                        {person.avatar_url ? 'Portrait set (reused)' : 'No portrait yet'}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </aside>

            <section className="lg:col-span-7">
              {!editingCast ? (
                <div className="rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/40 p-10 text-center text-sm text-[#5C564F]">
                  Select any actor on the left (or click Add Actor) to upload or link a single reusable portrait
                  image. Once saved, every movie crediting that actor uses the same portrait automatically.
                </div>
              ) : (
                <div className="rounded-md border border-[#E6E1D8] bg-white p-6 space-y-5">
                  <div className="flex items-center gap-5">
                    <CastAvatar
                      name={editingCast.name || 'Actor'}
                      avatarUrl={editingCast.avatar_url}
                      size="xl"
                    />
                    <div>
                      <h2 className="font-serif text-2xl font-semibold text-[#181615]">
                        {editingCast.name || 'New Cast Member'}
                      </h2>
                      <p className="mt-1 text-xs text-[#5C564F]">
                        Upload or paste one portrait photo here. Whenever this actor appears in any existing or
                        future movie, Nollywood.top automatically displays this exact image.
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-medium text-[#5C564F]">Actor Name</label>
                      <input
                        type="text"
                        value={editingCast.name}
                        onChange={(e) =>
                          setEditingCast({
                            ...editingCast,
                            name: e.target.value,
                            slug: editingCast.isNew ? slugifyClient(e.target.value) : editingCast.slug,
                          })
                        }
                        className="mt-1 w-full rounded-md border border-[#E6E1D8] px-3 py-2 text-sm text-[#181615]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5C564F]">Slug</label>
                      <input
                        type="text"
                        value={editingCast.slug}
                        onChange={(e) => setEditingCast({ ...editingCast, slug: e.target.value })}
                        className="mt-1 w-full rounded-md border border-[#E6E1D8] px-3 py-2 font-mono text-xs text-[#181615]"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 rounded-md border border-[#E6E1D8] bg-[#FBF9F5] p-4">
                    <label className="block text-xs font-semibold text-[#181615]">
                      Reusable Portrait Image (Upload or HTTPS URL)
                    </label>
                    <div className="flex flex-wrap items-center gap-3">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-[#14532D] bg-white px-3.5 py-2 text-xs font-medium text-[#14532D] hover:bg-[#14532D]/5">
                        <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{uploadingAvatar ? 'Uploading...' : 'Upload Portrait (JPG / PNG / WebP)'}</span>
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleUploadAvatarFile}
                          className="sr-only"
                        />
                      </label>
                      {editingCast.avatar_url && (
                        <button
                          type="button"
                          onClick={() => setEditingCast({ ...editingCast, avatar_url: '' })}
                          className="text-xs text-[#9A3412] hover:underline"
                        >
                          Clear Portrait
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={editingCast.avatar_url}
                      onChange={(e) => setEditingCast({ ...editingCast, avatar_url: e.target.value })}
                      placeholder="https://... or /uploads/cast/..."
                      className="w-full rounded-md border border-[#E6E1D8] bg-white px-3 py-2 font-mono text-xs text-[#181615]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-[#5C564F]">
                      Bio &amp; Notable Role Notes
                    </label>
                    <textarea
                      rows={4}
                      value={editingCast.role_notes}
                      onChange={(e) => setEditingCast({ ...editingCast, role_notes: e.target.value })}
                      placeholder="Brief career overview and signature Nollywood character archetypes..."
                      className="mt-1 w-full rounded-md border border-[#E6E1D8] px-3 py-2 text-sm text-[#181615]"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    {editingCast.slug && !editingCast.isNew ? (
                      <Link
                        to={`/cast/${editingCast.slug}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#14532D] hover:underline"
                      >
                        View Public Cast Page
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      disabled={savingCast}
                      onClick={handleSaveCastProfile}
                      className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#14532D] px-5 py-2 text-sm font-medium text-[#FBF9F5] hover:bg-[#0F3F22] disabled:opacity-60"
                    >
                      <Save className="h-4 w-4" aria-hidden="true" />
                      {savingCast ? 'Saving...' : 'Save Cast Profile'}
                    </button>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 3: SYNC PIPELINE & MONETAG SETTINGS */}
        {activeTab === 'ops' && (
          <div className="mt-6 space-y-10">
            {integrations && (
              <section className="grid gap-6 border-b border-[#E6E1D8] pb-8 sm:grid-cols-4">
                <div>
                  <h2 className="text-xs font-semibold tracking-wide text-[#5C564F]">
                    Base by PookieTech
                  </h2>
                  <p className="mt-1.5 text-sm font-medium text-[#181615]">
                    {integrations.baseConfigured
                      ? integrations.baseKeyType === 'publishable'
                        ? 'Connected (Publishable Key)'
                        : 'Connected (Secret Key)'
                      : 'Seeded Preview Mode'}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#5C564F] break-all">
                    {integrations.baseUrl}
                  </p>
                </div>
                <div>
                  <h2 className="text-xs font-semibold tracking-wide text-[#5C564F]">
                    YouTube Data API v3
                  </h2>
                  <p className="mt-1.5 text-sm font-medium text-[#181615]">
                    {integrations.youtubeConfigured ? 'Configured for live sync' : 'Dry-run mode'}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#5C564F]">POST /api/cron/sync</p>
                </div>
                <div>
                  <h2 className="text-xs font-semibold tracking-wide text-[#5C564F]">
                    Gemini Editorial AI
                  </h2>
                  <p className="mt-1.5 text-sm font-medium text-[#181615]">
                    {integrations.geminiConfigured
                      ? 'Active (gemini-helium)'
                      : 'Configure in Settings > Secrets'}
                  </p>
                  <p className="mt-1 font-mono text-[11px] text-[#5C564F]">1,000+ word pSEO &amp; audit</p>
                </div>
                <div>
                  <h2 className="text-xs font-semibold tracking-wide text-[#5C564F]">
                    Crawler Sitemaps
                  </h2>
                  <div className="mt-1.5 flex flex-wrap gap-2.5 text-xs">
                    <a href="/sitemap.xml" className="font-medium text-[#14532D] hover:underline">
                      /sitemap.xml
                    </a>
                    <a href="/sitemaps/guides.xml" className="font-medium text-[#14532D] hover:underline">
                      /sitemaps/guides.xml
                    </a>
                    <a href="/robots.txt" className="font-medium text-[#14532D] hover:underline">
                      /robots.txt
                    </a>
                  </div>
                </div>
              </section>
            )}

            {/* Monetag Ad Slots */}
            <section>
              <h2 className="font-serif text-2xl font-semibold text-[#181615]">
                Monetag Ad-Slot Placements
              </h2>
              <div className="mt-4 divide-y divide-[#E6E1D8] border-y border-[#E6E1D8]">
                {slotsList.map((slot) => (
                  <div key={slot.key} className="grid gap-4 py-4 md:grid-cols-12 md:items-center">
                    <div className="md:col-span-5">
                      <div className="flex items-baseline gap-2.5">
                        <h3 className="font-medium text-[#181615]">{slot.label}</h3>
                        <span className="font-mono text-xs text-[#5C564F]">
                          {slot.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[#5C564F]">{slot.description}</p>
                    </div>
                    <div className="md:col-span-4">
                      <input
                        type="text"
                        value={zoneDrafts[slot.key] ?? ''}
                        onChange={(e) =>
                          setZoneDrafts((prev) => ({ ...prev, [slot.key]: e.target.value }))
                        }
                        placeholder={
                          slot.recommendedForLaunch ? 'Monetag Zone ID' : 'Disabled during launch'
                        }
                        disabled={!slot.recommendedForLaunch}
                        className="w-full rounded-md border border-[#E6E1D8] bg-white px-3 py-2 font-mono text-xs disabled:bg-[#F2EFE9]"
                      />
                    </div>
                    <div className="flex items-center gap-2 md:col-span-3 md:justify-end">
                      {slot.recommendedForLaunch ? (
                        <>
                          <button
                            type="button"
                            onClick={() =>
                              handleSaveSlot(slot, !slot.enabled, zoneDrafts[slot.key] ?? '')
                            }
                            className={`min-h-10 rounded-md px-4 py-2 text-xs font-medium ${
                              slot.enabled
                                ? 'border border-[#E6E1D8] bg-white text-[#181615]'
                                : 'bg-[#14532D] text-[#FBF9F5]'
                            }`}
                          >
                            {slot.enabled ? 'Disable' : 'Enable'}
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              handleSaveSlot(slot, slot.enabled, zoneDrafts[slot.key] ?? '')
                            }
                            className="min-h-10 rounded-md border border-[#E6E1D8] px-3 py-2 text-xs font-medium text-[#181615] hover:bg-[#F2EFE9]"
                          >
                            Save Zone
                          </button>
                        </>
                      ) : (
                        <span className="font-mono text-xs text-[#5C564F]">Locked off for launch</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Sync Runs */}
            <section>
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="font-serif text-2xl font-semibold text-[#181615]">
                    YouTube Sync Pipeline &amp; Run History
                  </h2>
                  <p className="mt-1 text-xs text-[#5C564F]">
                    Locked editorial guides are never overwritten during live YouTube syncs.
                  </p>
                </div>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={dryRunning || liveSyncing}
                    onClick={() => handleRunSync('dry-run')}
                    className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#E6E1D8] bg-white px-4 py-2 text-xs font-medium text-[#181615] hover:bg-[#F2EFE9] disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${dryRunning ? 'animate-spin' : ''}`} />
                    {dryRunning ? 'Checking...' : 'Run Dry-Run'}
                  </button>
                  <button
                    type="button"
                    disabled={dryRunning || liveSyncing}
                    onClick={() => handleRunSync('live')}
                    className="inline-flex min-h-10 items-center gap-2 rounded-md bg-[#14532D] px-4 py-2 text-xs font-medium text-[#FBF9F5] hover:bg-[#0F3F22] disabled:opacity-60"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${liveSyncing ? 'animate-spin' : ''}`} />
                    {liveSyncing ? 'Syncing...' : 'Run Live YouTube Sync'}
                  </button>
                </div>
              </div>

              <div className="mt-5 overflow-x-auto border-y border-[#E6E1D8]">
                <table className="w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E6E1D8] uppercase tracking-widest text-[#5C564F]">
                      <th className="py-3 pr-4 font-medium">Run ID</th>
                      <th className="py-3 pr-4 font-medium">Source</th>
                      <th className="py-3 pr-4 font-medium">Status</th>
                      <th className="py-3 pr-4 font-medium">Imported</th>
                      <th className="py-3 font-medium">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E1D8]/70">
                    {runs.map((run) => (
                      <tr key={String(run.id)}>
                        <td className="py-3 pr-4 font-mono text-[#5C564F]">{String(run.id)}</td>
                        <td className="py-3 pr-4 font-mono text-[#181615]">{run.source}</td>
                        <td className="py-3 pr-4 font-medium text-[#14532D]">{run.status}</td>
                        <td className="py-3 pr-4 font-mono tabular-nums">{run.items_imported}</td>
                        <td className="py-3 font-mono text-[#5C564F]">
                          {new Date(run.ran_at).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        )}
      </main>
    </>
  );
}
