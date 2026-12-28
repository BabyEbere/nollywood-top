import { type ChangeEvent, type FormEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from '../components/RouterContext';
import { auditMovieSeo } from '../lib/seo.js';
import type { AdConfigMap, AdSlotSetting, CastMember, Channel, Movie, SyncRun } from '../types';
import { ControlAiDrawer, ControlColourSkyModal } from './control/ControlAiDrawer';
import { ControlAuthGate } from './control/ControlAuthGate';
import { ControlAnalyticsPage } from './control/ControlAnalyticsPage';
import { ControlCastPage } from './control/ControlCastPage';
import { ControlInboxPage } from './control/ControlInboxPage';
import { ControlMoviesPage } from './control/ControlMoviesPage';
import { ControlOpsPage } from './control/ControlOpsPage';
import { ControlOverviewPage } from './control/ControlOverviewPage';
import { ControlSidebar } from './control/ControlSidebar';
import { ControlTopbar } from './control/ControlTopbar';
import {
  ACCENT_MAP,
  createBlankDraft,
  movieToDraft,
  slugifyClient,
  type AccentTheme,
  type AnalyticsSummary,
  type ChatMessage,
  type ContactSubmission,
  type ControlRoute,
  type EditableMovieDraft,
  type IntegrationsInfo,
  type SkyMode,
} from './control/types';

const TOKEN_STORAGE_KEY = 'nollywood_control_token';

interface ControlNwoodPageProps {
  adConfig: AdConfigMap | null;
  onAdConfigUpdated: (next: AdConfigMap) => void;
}

function getStoredToken(): string {
  try {
    return window.localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

function persistToken(token: string) {
  try {
    if (token) {
      window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      window.localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function ControlNwoodPage({ adConfig, onAdConfigUpdated }: ControlNwoodPageProps) {
  const { pathname, navigate } = useRouter();
  const [authToken, setAuthTokenState] = useState<string>(() => getStoredToken());
  const [authChecked, setAuthChecked] = useState(false);
  const [requiresSetup, setRequiresSetup] = useState(false);
  const [authMode, setAuthMode] = useState<'env_passcode' | 'claimed_account' | 'unclaimed'>('unclaimed');
  const [adminAccount, setAdminAccount] = useState<{ name: string; email: string; createdAt?: string } | null>(null);
  const [baseStatus, setBaseStatus] = useState<{ configured: boolean; keyType: string }>({
    configured: false,
    keyType: 'unconfigured',
  });
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirm, setAuthConfirm] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState('');

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [accentTheme, setAccentTheme] = useState<AccentTheme>('plum');
  const [skyMode, setSkyMode] = useState<SkyMode>('stars');
  const [colourSkyOpen, setColourSkyOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] = useState(false);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [castDirectory, setCastDirectory] = useState<CastMember[]>([]);
  const [runs, setRuns] = useState<SyncRun[]>([]);
  const [contactMessages, setContactMessages] = useState<ContactSubmission[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(false);
  const [integrations, setIntegrations] = useState<IntegrationsInfo | null>(null);
  const [feedback, setFeedback] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const [movieSearch, setMovieSearch] = useState('');
  const [draft, setDraft] = useState<EditableMovieDraft | null>(null);
  const [savingMovie, setSavingMovie] = useState(false);
  const [generatingSection, setGeneratingSection] = useState('');
  const [aiNotes, setAiNotes] = useState('');
  const [customTermsInput, setCustomTermsInput] = useState('');
  const [definingTerms, setDefiningTerms] = useState(false);

  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatSending, setChatSending] = useState(false);

  const [editingCast, setEditingCast] = useState<{
    slug: string;
    name: string;
    role_notes: string;
    avatar_url: string;
    isNew?: boolean;
  } | null>(null);
  const [savingCast, setSavingCast] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const [zoneDrafts, setZoneDrafts] = useState<Record<string, string>>({});
  const [dryRunning, setDryRunning] = useState(false);
  const [liveSyncing, setLiveSyncing] = useState(false);

  const setAuthToken = useCallback((token: string) => {
    persistToken(token);
    setAuthTokenState(token);
  }, []);

  const activeRoute: ControlRoute = useMemo(() => {
    const clean = pathname.replace(/\/+$/, '');
    if (clean === '/control-nwood/movies') return 'movies';
    if (clean === '/control-nwood/cast') return 'cast';
    if (clean === '/control-nwood/inbox') return 'inbox';
    if (clean === '/control-nwood/analytics') return 'analytics';
    if (clean === '/control-nwood/ops') return 'ops';
    return 'overview';
  }, [pathname]);

  const navigateControl = useCallback(
    (route: ControlRoute) => {
      const target = route === 'overview' ? '/control-nwood' : `/control-nwood/${route}`;
      navigate(target);
    },
    [navigate]
  );

  const authHeaders = useCallback(
    () => ({
      'Content-Type': 'application/json',
      Authorization: `Bearer ${authToken}`,
    }),
    [authToken]
  );

  const loadAnalytics = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride || authToken;
      if (!token) return;
      setLoadingAnalytics(true);
      try {
        const res = await fetch('/api/control-nwood/analytics', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const payload = await res.json();
          if (payload?.analytics) setAnalytics(payload.analytics);
        }
      } catch {
        // ignore
      } finally {
        setLoadingAnalytics(false);
      }
    },
    [authToken]
  );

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
        setMovies(loadedMovies);
        setChannels(loadedChannels);
        setCastDirectory(payload.cast || []);
        setRuns(payload.runs || []);
        setContactMessages(payload.contactMessages || []);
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
      loadAnalytics(token);
    },
    [authToken, draft, loadAnalytics, onAdConfigUpdated, setAuthToken]
  );

  useEffect(() => {
    const stored = getStoredToken();
    fetch('/api/control-nwood/auth/status', {
      headers: stored ? { Authorization: `Bearer ${stored}` } : {},
    })
      .then((res) => res.json())
      .then((payload) => {
        setRequiresSetup(Boolean(payload.requiresSetup));
        if (payload.authMode) setAuthMode(payload.authMode);
        if (payload.adminAccount) {
          setAdminAccount(payload.adminAccount);
          setAuthEmail(payload.adminAccount.email || '');
        }
        setBaseStatus({
          configured: Boolean(payload.baseConfigured),
          keyType: String(payload.baseKeyType || 'unconfigured'),
        });
        if (stored && !payload.authenticated) {
          setAuthToken('');
        } else if (stored && payload.authenticated) {
          loadOverview(stored);
        }
        setAuthChecked(true);
      })
      .catch(() => setAuthChecked(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!adConfig) return;
    const nextDrafts: Record<string, string> = {};
    Object.values(adConfig).forEach((slot) => {
      nextDrafts[slot.key] = slot.zoneId || '';
    });
    setZoneDrafts(nextDrafts);
  }, [adConfig]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const globalSearchMatches = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const movieHits = movies
      .filter((m) => m.title.toLowerCase().includes(q) || m.channel_name.toLowerCase().includes(q))
      .slice(0, 5)
      .map((m) => ({ type: 'movie' as const, label: m.title, sub: m.channel_name, movie: m }));
    const castHits = castDirectory
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 3)
      .map((c) => ({ type: 'cast' as const, label: c.name, sub: `${c.credit_count || 0} credits`, cast: c }));
    return [...movieHits, ...castHits];
  }, [globalQuery, movies, castDirectory]);

  const editorialAlerts = useMemo(() => {
    const alerts: Array<{ id: string; title: string; detail: string; action: () => void }> = [];
    const draftMovies = movies.filter((m) => (m.word_count || 0) < 1000);
    if (draftMovies.length > 0) {
      alerts.push({
        id: 'low-words',
        title: `${draftMovies.length} guides below 1,000 words`,
        detail: `Start with "${draftMovies[0].title}" (${draftMovies[0].word_count || 0}w)`,
        action: () => {
          setDraft(movieToDraft(draftMovies[0]));
          navigateControl('movies');
          setNotificationsOpen(false);
        },
      });
    }
    if (integrations?.baseKeyType !== 'secret') {
      alerts.push({
        id: 'base-key',
        title: `Base DB using ${integrations?.baseKeyType || 'preview'} key`,
        detail: 'Set pkdb_sec_* in .env for persistent table writes.',
        action: () => {
          navigateControl('ops');
          setNotificationsOpen(false);
        },
      });
    }
    const missingPortraits = castDirectory.filter((c) => !c.avatar_url).length;
    if (missingPortraits > 0) {
      alerts.push({
        id: 'portraits',
        title: `${missingPortraits} cast profiles missing portraits`,
        detail: 'Upload reusable portraits in Cast Directory.',
        action: () => {
          navigateControl('cast');
          setNotificationsOpen(false);
        },
      });
    }
    return alerts;
  }, [movies, integrations, castDirectory, navigateControl]);

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (requiresSetup) {
      if (authName.trim().length < 2) {
        setAuthError('Enter your full name (at least 2 characters).');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(authEmail.trim())) {
        setAuthError('Enter a valid admin email address.');
        return;
      }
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
      const bodyPayload = requiresSetup
        ? { name: authName.trim(), email: authEmail.trim(), password: authPassword }
        : { email: authEmail.trim(), password: authPassword };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Authentication failed');
      setAuthToken(payload.token);
      if (payload.adminAccount) setAdminAccount(payload.adminAccount);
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
      setFeedback(`Saved "${payload.movie.title}" (${payload.audit?.totalWords || 0} words).`);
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
        headers: authHeaders(),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Unable to delete movie');
      setFeedback(`Deleted "${draft.title}".`);
      setDraft(null);
      await loadOverview(authToken);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to delete movie');
    }
  };

  const handleGenerateSection = async (
    section:
      | 'crew'
      | 'synopsis'
      | 'ending_explained'
      | 'lessons'
      | 'cast_portrayals'
      | 'term_meanings'
      | 'related_stories'
  ) => {
    if (!draft?.title.trim()) {
      setErrorMsg('Enter a movie title first.');
      return;
    }
    setGeneratingSection(section);
    setErrorMsg('');
    setFeedback('');
    try {
      const channelObj = channels.find((c) => String(c.id) === String(draft.channel_id));
      const res = await fetch('/api/control-nwood/ai/generate-section', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          section,
          movie: { ...draft, channel_name: channelObj?.name || 'Nollywood Channel' },
          customNotes: aiNotes,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'AI section generation failed');
      const d = payload.data || {};
      setDraft((prev) => {
        if (!prev) return prev;
        if (section === 'crew') {
          return {
            ...prev,
            editorial_locked: true,
            pseo: {
              ...prev.pseo,
              crew: {
                director: d.director || prev.pseo.crew?.director || '',
                story_writer: d.story_writer || prev.pseo.crew?.story_writer || '',
                script_writer: d.script_writer || prev.pseo.crew?.script_writer || '',
                producer: d.producer || prev.pseo.crew?.producer || '',
                crew_notes: d.crew_notes || prev.pseo.crew?.crew_notes || '',
              },
            },
          };
        }
        if (section === 'synopsis') return { ...prev, synopsis: d.synopsis || prev.synopsis, editorial_locked: true };
        if (section === 'ending_explained') {
          return { ...prev, ending_explained: d.ending_explained || prev.ending_explained, editorial_locked: true };
        }
        if (section === 'lessons') {
          return {
            ...prev,
            editorial_locked: true,
            pseo: {
              ...prev.pseo,
              lessons_intro: d.lessons_intro || prev.pseo.lessons_intro,
              lessons: Array.isArray(d.lessons) ? d.lessons : prev.pseo.lessons,
            },
          };
        }
        if (section === 'cast_portrayals') {
          const portrayals = Array.isArray(d.cast_portrayals) ? d.cast_portrayals : [];
          const updatedCast = [...prev.cast];
          for (const cp of portrayals) {
            const actorSlug = slugifyClient(cp.actor_name);
            if (!actorSlug) continue;
            const idx = updatedCast.findIndex((c) => c.slug === actorSlug);
            if (idx >= 0 && cp.character_name && cp.character_name !== 'Credited Cast') {
              updatedCast[idx] = { ...updatedCast[idx], character_name: cp.character_name };
            } else if (idx < 0) {
              updatedCast.push({
                name: cp.actor_name,
                slug: actorSlug,
                character_name: cp.character_name || 'Credited Cast',
              });
            }
          }
          return {
            ...prev,
            cast: updatedCast,
            editorial_locked: true,
            pseo: {
              ...prev.pseo,
              cast_portrayals: portrayals.map((cp: { actor_name: string; character_name: string; role_summary: string; performance_notes: string }) => ({
                ...cp,
                actor_slug: slugifyClient(cp.actor_name),
              })),
            },
          };
        }
        if (section === 'term_meanings') {
          return {
            ...prev,
            editorial_locked: true,
            pseo: {
              ...prev.pseo,
              term_meanings: Array.isArray(d.term_meanings) ? d.term_meanings : prev.pseo.term_meanings,
            },
          };
        }
        if (section === 'related_stories') {
          return {
            ...prev,
            editorial_locked: true,
            pseo: {
              ...prev.pseo,
              related_stories_intro: d.related_stories_intro || prev.pseo.related_stories_intro,
              related_story_links: Array.isArray(d.related_story_links)
                ? d.related_story_links
                : prev.pseo.related_story_links,
            },
          };
        }
        return prev;
      });
      setFeedback(`Generated "${section.replace('_', ' ')}" grounded in your movie data.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'AI section generation failed');
    } finally {
      setGeneratingSection('');
    }
  };

  const handleDefineTerms = async () => {
    if (!draft?.title.trim()) {
      setErrorMsg('Enter a movie title first.');
      return;
    }
    setDefiningTerms(true);
    setErrorMsg('');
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
      if (!res.ok) throw new Error(payload.error || 'Unable to define terms');
      const incoming = Array.isArray(payload.terms) ? payload.terms : [];
      setDraft((prev) =>
        prev
          ? {
              ...prev,
              pseo: {
                ...prev.pseo,
                term_meanings: [...prev.pseo.term_meanings, ...incoming],
              },
            }
          : prev
      );
      setCustomTermsInput('');
      setFeedback(`Added ${incoming.length} word & character name meanings.`);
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
      const audit = draft
        ? auditMovieSeo({ ...draft, channel_name: channelObj?.name || 'Nollywood Channel' })
        : null;
      const res = await fetch('/api/control-nwood/ai/discuss', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          movie: draft
            ? {
                ...draft,
                channel_name: channelObj?.name || '',
                word_count: audit?.totalWords || 0,
                audit,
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

  const handleUploadAvatarFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !editingCast) return;
    if (file.size > 2 * 1024 * 1024) {
      setErrorMsg('Portrait image must be smaller than 2 MB.');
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
      setEditingCast({ ...editingCast, avatar_url: payload.avatar_url });
      setFeedback('Portrait uploaded. Click Save Cast Profile to apply.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to upload portrait');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleSaveCastProfile = async () => {
    if (!editingCast?.name.trim()) {
      setErrorMsg('Actor name is required.');
      return;
    }
    setSavingCast(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/control-nwood/cast', {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          name: editingCast.name.trim(),
          slug: editingCast.slug.trim() || slugifyClient(editingCast.name),
          role_notes: editingCast.role_notes,
          avatar_url: editingCast.avatar_url,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Unable to save cast profile');
      setFeedback(`Saved cast profile for ${payload.person.name}.`);
      setEditingCast({
        slug: payload.person.slug,
        name: payload.person.name,
        role_notes: payload.person.role_notes || '',
        avatar_url: payload.person.avatar_url || '',
      });
      await loadOverview(authToken);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save cast profile');
    } finally {
      setSavingCast(false);
    }
  };

  const handleUpdateSlot = async (
    slotKey: AdSlotSetting['key'],
    patch: { enabled?: boolean; zoneId?: string }
  ) => {
    setErrorMsg('');
    try {
      const res = await fetch('/api/control-nwood/ad-config', {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ slotKey, ...patch }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Failed to update slot');
      onAdConfigUpdated(payload.slots);
      setFeedback(`Updated ${slotKey} ad-slot configuration.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update ad slot');
    }
  };

  const handleRunSync = async (mode: 'dry-run' | 'live') => {
    setErrorMsg('');
    setFeedback('');
    if (mode === 'dry-run') setDryRunning(true);
    else setLiveSyncing(true);
    try {
      const res = await fetch(
        mode === 'live' ? '/api/control-nwood/sync/live' : '/api/control-nwood/sync/dry-run',
        { method: 'POST', headers: authHeaders(), body: JSON.stringify({ maxPerChannel: 12 }) }
      );
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error || 'Sync failed');
      setFeedback(
        mode === 'live'
          ? `Synced ${payload.itemsImported} releases across ${payload.channelsChecked} channels.`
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

  if (!authChecked) {
    return (
      <main className="mx-auto max-w-md px-4 py-20">
        <div className="admin-v40-card h-56 animate-pulse rounded-[28px]" />
      </main>
    );
  }

  if (!authToken) {
    return (
      <ControlAuthGate
        requiresSetup={requiresSetup}
        authMode={authMode}
        adminAccount={adminAccount}
        baseStatus={baseStatus}
        authName={authName}
        setAuthName={setAuthName}
        authEmail={authEmail}
        setAuthEmail={setAuthEmail}
        authPassword={authPassword}
        setAuthPassword={setAuthPassword}
        authConfirm={authConfirm}
        setAuthConfirm={setAuthConfirm}
        authBusy={authBusy}
        authError={authError}
        onSubmit={handleAuthSubmit}
      />
    );
  }

  const accentStyle = ACCENT_MAP[accentTheme];
  const slotsList = adConfig ? Object.values(adConfig) : [];
  const seoReadyCount = movies.filter((m) => (m.word_count || 0) >= 1000).length;
  const draftCount = movies.length - seoReadyCount;
  const todayLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
    .format(new Date())
    .toUpperCase();
  const adminFirstName = (adminAccount?.name || 'Editor').split(' ')[0];

  return (
    <div data-accent={accentTheme} className="admin-v40-shell relative overflow-x-hidden">
      {skyMode === 'stars' && (
        <div aria-hidden="true" className="admin-v40-stars pointer-events-none fixed inset-0 z-0 opacity-75" />
      )}
      {skyMode === 'aurora' && (
        <div
          aria-hidden="true"
          className="admin-v40-aurora pointer-events-none fixed inset-0 z-0"
          style={{
            background: `radial-gradient(900px 420px at 30% 18%, ${accentStyle.swatch}28, transparent 65%), radial-gradient(700px 380px at 78% 22%, rgba(240,180,0,0.16), transparent 65%)`,
          }}
        />
      )}

      <div className="relative z-10 mx-auto max-w-[1480px] px-3 py-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-5 lg:flex-row">
          <ControlSidebar
            activeRoute={activeRoute}
            onNavigateRoute={navigateControl}
            collapsed={sidebarCollapsed}
            onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
            moviesCount={movies.length}
            draftCount={draftCount}
            castCount={castDirectory.length}
            inboxCount={contactMessages.length}
            runsCount={runs.length}
            seoReadyCount={seoReadyCount}
            integrations={integrations}
            adminAccount={adminAccount}
            onFocusSearch={() => searchInputRef.current?.focus()}
            onNewMovie={() => {
              navigateControl('movies');
              setDraft(createBlankDraft(String(channels[0]?.id || '')));
              setChatMessages([]);
            }}
            onFilterDrafts={() => {
              navigateControl('movies');
              const firstDraft = movies.find((m) => (m.word_count || 0) < 1000);
              if (firstDraft) setDraft(movieToDraft(firstDraft));
            }}
            onOpenAi={() => setChatOpen(true)}
            onExportCatalog={() => {
              const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), movies }, null, 2)], {
                type: 'application/json',
              });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `nollywood-catalog-${new Date().toISOString().slice(0, 10)}.json`;
              a.click();
              URL.revokeObjectURL(url);
              setFeedback(`Exported ${movies.length} movie guides as JSON.`);
            }}
            onRunDrySync={() => handleRunSync('dry-run')}
            onSignOut={() => setAuthToken('')}
          />

          <main className="admin-v40-workspace min-w-0 flex-1 space-y-5">
            <ControlTopbar
              activeRoute={activeRoute}
              accentStyle={accentStyle}
              searchInputRef={searchInputRef}
              globalQuery={globalQuery}
              onGlobalQueryChange={setGlobalQuery}
              globalSearchMatches={globalSearchMatches}
              onSelectSearchHit={(hit) => {
                if (hit.type === 'movie' && hit.movie) {
                  setDraft(movieToDraft(hit.movie));
                  navigateControl('movies');
                } else if (hit.type === 'cast' && hit.cast) {
                  setEditingCast({
                    slug: hit.cast.slug,
                    name: hit.cast.name,
                    role_notes: hit.cast.role_notes || '',
                    avatar_url: hit.cast.avatar_url || '',
                  });
                  navigateControl('cast');
                }
                setGlobalQuery('');
              }}
              onOpenColourSky={() => setColourSkyOpen(true)}
              onToggleAi={() => setChatOpen((v) => !v)}
              notificationsOpen={notificationsOpen}
              onToggleNotifications={() => setNotificationsOpen((v) => !v)}
              onCloseNotifications={() => setNotificationsOpen(false)}
              editorialAlerts={editorialAlerts}
            />

            {feedback && (
              <div
                role="status"
                className="admin-v40-card rounded-2xl border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-200"
              >
                {feedback}
              </div>
            )}
            {errorMsg && (
              <div
                role="alert"
                className="admin-v40-card rounded-2xl border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-200"
              >
                {errorMsg}
              </div>
            )}

            {activeRoute === 'overview' && (
              <ControlOverviewPage
                adminFirstName={adminFirstName}
                todayLabel={todayLabel}
                accentStyle={accentStyle}
                movies={movies}
                channels={channels}
                castDirectory={castDirectory}
                runs={runs}
                slotsList={slotsList}
                integrations={integrations}
                dryRunning={dryRunning}
                onRunDrySync={() => handleRunSync('dry-run')}
                onNewMovie={() => {
                  navigateControl('movies');
                  setDraft(createBlankDraft(String(channels[0]?.id || '')));
                  setChatMessages([]);
                }}
                onEditMovie={(m) => {
                  setDraft(movieToDraft(m));
                  navigateControl('movies');
                }}
              />
            )}

            {activeRoute === 'movies' && (
              <ControlMoviesPage
                accentStyle={accentStyle}
                loading={loading}
                movies={movies}
                channels={channels}
                castDirectory={castDirectory}
                draft={draft}
                setDraft={setDraft}
                movieSearch={movieSearch}
                setMovieSearch={setMovieSearch}
                savingMovie={savingMovie}
                generatingSection={generatingSection}
                definingTerms={definingTerms}
                aiNotes={aiNotes}
                setAiNotes={setAiNotes}
                customTermsInput={customTermsInput}
                setCustomTermsInput={setCustomTermsInput}
                onSelectMovie={(m) => {
                  setDraft(movieToDraft(m));
                  setChatMessages([]);
                }}
                onNewMovie={() => {
                  setDraft(createBlankDraft(String(channels[0]?.id || '')));
                  setChatMessages([]);
                }}
                onSaveMovie={handleSaveMovie}
                onDeleteMovie={handleDeleteMovie}
                onOpenAiChat={() => setChatOpen(true)}
                onGenerateSection={handleGenerateSection}
                onDefineTerms={handleDefineTerms}
                onNavigateToCast={() => navigateControl('cast')}
              />
            )}

            {activeRoute === 'cast' && (
              <ControlCastPage
                accentStyle={accentStyle}
                castDirectory={castDirectory}
                editingCast={editingCast}
                setEditingCast={setEditingCast}
                savingCast={savingCast}
                uploadingAvatar={uploadingAvatar}
                onUploadAvatarFile={handleUploadAvatarFile}
                onSaveCastProfile={handleSaveCastProfile}
              />
            )}

            {activeRoute === 'inbox' && (
              <ControlInboxPage accentStyle={accentStyle} messages={contactMessages} />
            )}

            {activeRoute === 'analytics' && (
              <ControlAnalyticsPage
                accentStyle={accentStyle}
                analytics={analytics}
                loading={loadingAnalytics}
                onRefresh={() => loadAnalytics()}
              />
            )}

            {activeRoute === 'ops' && (
              <ControlOpsPage
                accentStyle={accentStyle}
                integrations={integrations}
                channels={channels}
                onAddChannel={async (input) => {
                  setErrorMsg('');
                  const res = await fetch('/api/control-nwood/channels', {
                    method: 'POST',
                    headers: authHeaders(),
                    body: JSON.stringify(input),
                  });
                  const payload = await res.json();
                  if (!res.ok) {
                    setErrorMsg(payload.error || 'Unable to add channel');
                    return;
                  }
                  setFeedback(`Added channel "${payload.channel.name}".`);
                  await loadOverview(authToken);
                }}
                onToggleChannel={async (ch) => {
                  setErrorMsg('');
                  const res = await fetch(`/api/control-nwood/channels/${encodeURIComponent(ch.slug)}`, {
                    method: 'PATCH',
                    headers: authHeaders(),
                    body: JSON.stringify({ is_active: ch.is_active === false }),
                  });
                  const payload = await res.json();
                  if (!res.ok) {
                    setErrorMsg(payload.error || 'Unable to update channel');
                    return;
                  }
                  setFeedback(`${payload.channel.name} is now ${payload.channel.is_active ? 'active' : 'paused'}.`);
                  await loadOverview(authToken);
                }}
                slotsList={slotsList}
                zoneDrafts={zoneDrafts}
                setZoneDrafts={setZoneDrafts}
                onUpdateSlot={handleUpdateSlot}
                runs={runs}
                dryRunning={dryRunning}
                liveSyncing={liveSyncing}
                onRunSync={handleRunSync}
              />
            )}
          </main>
        </div>
      </div>

      <ControlColourSkyModal
        open={colourSkyOpen}
        onClose={() => setColourSkyOpen(false)}
        accentTheme={accentTheme}
        onSelectAccent={setAccentTheme}
        skyMode={skyMode}
        onSelectSky={setSkyMode}
      />

      <ControlAiDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        movieTitle={draft?.title}
        accentStyle={accentStyle}
        messages={chatMessages}
        onClearMessages={() => setChatMessages([])}
        chatInput={chatInput}
        setChatInput={setChatInput}
        sending={chatSending}
        onSend={handleSendChat}
      />
    </div>
  );
}
