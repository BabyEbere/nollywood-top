import { Check, Copy, ExternalLink, FileCode2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { HeadMeta } from '../components/HeadMeta';
import { Link } from '../components/RouterContext';
import type { CastMember, Channel, CuratedList, Movie } from '../types';

const XML_SITEMAPS = [
  {
    label: 'Master Sitemap Index (Submit This to Google Search Console)',
    path: '/sitemap.xml',
    description: 'Indexes all sub-sitemaps automatically.',
  },
  { label: 'Core & Info Pages', path: '/sitemaps/pages.xml', description: 'Home, channels, cast, lists, about, contact, privacy, terms.' },
  { label: 'Channel Hubs', path: '/sitemaps/channels.xml', description: 'All active YouTube creator channel hubs.' },
  { label: 'Movie Guides', path: '/sitemaps/movies.xml', description: 'Every indexed movie guide page.' },
  { label: 'pSEO Spoke Guides', path: '/sitemaps/guides.xml', description: 'Lessons, word meanings, crew, related stories, and cast role guides.' },
  { label: 'Cast Archive', path: '/sitemaps/cast.xml', description: 'Actor filmography and profile pages.' },
  { label: 'Curated Lists', path: '/sitemaps/lists.xml', description: 'Editorial reading lists and collections.' },
];

export function SitemapPage() {
  const [copiedPath, setCopiedPath] = useState('');
  const [channels, setChannels] = useState<Channel[]>([]);
  const [movies, setMovies] = useState<Movie[]>([]);
  const [cast, setCast] = useState<CastMember[]>([]);
  const [lists, setLists] = useState<CuratedList[]>([]);

  useEffect(() => {
    fetch('/api/home')
      .then((r) => r.json())
      .then((data) => {
        setChannels(data.channels || []);
        setLists(data.lists || []);
      })
      .catch(() => {});
    fetch('/api/movies')
      .then((r) => r.json())
      .then((data) => setMovies(data.movies || []))
      .catch(() => {});
    fetch('/api/cast')
      .then((r) => r.json())
      .then((data) => setCast(data.cast || []))
      .catch(() => {});
  }, []);

  const copyUrl = (path: string) => {
    const full = `${window.location.origin}${path}`;
    navigator.clipboard?.writeText(full).catch(() => {});
    setCopiedPath(path);
    setTimeout(() => setCopiedPath(''), 2000);
  };

  return (
    <>
      <HeadMeta
        title="Sitemap & URL Directory — Nollywood.top"
        description="Complete XML sitemaps and HTML directory of all Nollywood.top movie guides, pSEO spokes, channel hubs, cast profiles, and pages."
        canonicalPath="/sitemap"
      />
      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
        {/* XML Sitemaps Hub */}
        <section className="glass-panel rounded-[28px] p-6 sm:p-10">
          <div className="glass-pill inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium uppercase tracking-widest text-[#14532D]">
            <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sitemap Center</span>
          </div>
          <h1 className="mt-3 font-serif text-3xl font-semibold text-[#181615] sm:text-4xl">
            Nollywood.top Sitemaps &amp; Full Directory
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#5C564F]">
            You only need to submit <code className="font-mono text-[#14532D]">/sitemap.xml</code> in Google Search
            Console—Google automatically discovers all sub-sitemaps listed below.
          </p>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            {XML_SITEMAPS.map((item) => (
              <div
                key={item.path}
                className="glass-card flex flex-col justify-between gap-3 rounded-2xl p-4"
              >
                <div>
                  <p className="text-sm font-semibold text-[#181615]">{item.label}</p>
                  <p className="mt-1 font-mono text-xs text-[#14532D]">{item.path}</p>
                  <p className="mt-1 text-xs text-[#5C564F]">{item.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => copyUrl(item.path)}
                    className="glass-pill inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium text-[#181615]"
                  >
                    {copiedPath === item.path ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#14532D]" aria-hidden="true" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        Copy URL
                      </>
                    )}
                  </button>
                  <a
                    href={item.path}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="glass-pill inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-[#14532D]"
                  >
                    Open XML
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* HTML Crawlable Directory */}
        <section className="grid gap-6 md:grid-cols-2">
          <div className="glass-panel rounded-3xl p-6">
            <h2 className="font-serif text-xl font-semibold text-[#181615]">
              Channel Hubs ({channels.length})
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {channels.map((c) => (
                <li key={c.slug}>
                  <Link to={`/channel/${c.slug}`} className="text-[#14532D] hover:underline">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>

            <h2 className="mt-6 font-serif text-xl font-semibold text-[#181615]">
              Curated Lists ({lists.length})
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {lists.map((l) => (
                <li key={l.slug}>
                  <Link to={`/lists/${l.slug}`} className="text-[#14532D] hover:underline">
                    {l.title}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="glass-panel rounded-3xl p-6">
            <h2 className="font-serif text-xl font-semibold text-[#181615]">
              Cast Archive ({cast.length})
            </h2>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
              {cast.map((p) => (
                <li key={p.slug}>
                  <Link to={`/cast/${p.slug}`} className="text-[#14532D] hover:underline">
                    {p.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="glass-panel rounded-3xl p-6">
          <h2 className="font-serif text-xl font-semibold text-[#181615]">
            Movie Guides &amp; pSEO Spokes ({movies.length})
          </h2>
          <div className="mt-4 divide-y divide-black/8">
            {movies.map((m) => (
              <div key={m.slug} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                <Link to={`/movie/${m.slug}`} className="font-medium text-[#181615] hover:text-[#14532D] hover:underline">
                  {m.title}
                </Link>
                <div className="flex flex-wrap gap-3 font-mono text-xs text-[#14532D]">
                  <Link to={`/movie/${m.slug}/lessons`} className="hover:underline">Lessons</Link>
                  <Link to={`/movie/${m.slug}/meaning`} className="hover:underline">Meaning</Link>
                  <Link to={`/movie/${m.slug}/crew`} className="hover:underline">Crew</Link>
                  <Link to={`/movie/${m.slug}/related`} className="hover:underline">Related</Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

