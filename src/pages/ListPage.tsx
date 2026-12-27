import { useEffect, useState } from 'react';
import { HeadMeta } from '../components/HeadMeta';
import { MovieCard } from '../components/MovieCard';
import { Link } from '../components/RouterContext';
import type { CuratedList } from '../types';

export function ListsIndexPage() {
  const [lists, setLists] = useState<CuratedList[]>([]);

  useEffect(() => {
    let active = true;
    fetch('/api/lists')
      .then((res) => res.json())
      .then((payload) => {
        if (active) setLists(payload.lists || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return (
    <>
      <HeadMeta
        title="Curated Nollywood Movie Lists | Nollywood.top"
        description="Editorial Nollywood watchlists ranked by viewership, recent YouTube releases, multi-part sagas, and complete plot guides."
        canonicalPath="/lists"
      />
      <main className="mx-auto max-w-6xl px-4 pt-10 pb-6 sm:px-6 lg:px-8">
        <header className="border-b border-[#E6E1D8] pb-8">
          <div className="max-w-3xl">
            <p className="text-xs font-medium tracking-wide text-[#854D0E]">
              Editorial Collections
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold text-[#181615]">
              Curated Nollywood Lists
            </h1>
            <p className="mt-3 text-base leading-relaxed text-[#5C564F]">
              Thematic collections indexing full-length official YouTube releases with verified cast credits and ending
              breakdowns.
            </p>
          </div>
        </header>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          {lists.map((list, idx) => (
            <Link
              key={list.slug}
              to={`/lists/${list.slug}`}
              className="group rounded-md border border-[#E6E1D8] bg-[#F2EFE9]/50 p-7 transition-colors duration-150 hover:border-[#14532D]/40 hover:bg-[#F2EFE9]"
            >
              <p className="font-mono text-xs text-[#854D0E] tabular-nums">
                Collection {String(idx + 1).padStart(2, '0')}
              </p>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-[#181615] group-hover:text-[#14532D]">
                {list.title}
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-[#5C564F]">{list.subtitle}</p>
              <span className="mt-5 inline-block text-sm font-medium text-[#14532D] group-hover:underline underline-offset-4">
                Explore Collection
              </span>
            </Link>
          ))}
        </div>
      </main>
    </>
  );
}

export function ListDetailPage({ slug }: { slug: string }) {
  const [list, setList] = useState<CuratedList | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    let active = true;
    setList(null);
    setNotFound(false);

    fetch(`/api/lists/${encodeURIComponent(slug)}`)
      .then((res) => {
        if (res.status === 404) {
          if (active) setNotFound(true);
          return null;
        }
        return res.json();
      })
      .then((payload) => {
        if (active && payload?.list) setList(payload.list);
      })
      .catch(() => {
        if (active) setNotFound(true);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (notFound) {
    return (
      <>
        <HeadMeta
          title="List Not Found | Nollywood.top"
          description="Requested curated Nollywood list was not found."
          canonicalPath={`/lists/${slug}`}
          robots="noindex, follow"
        />
        <main className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
          <h1 className="font-serif text-3xl font-semibold text-[#181615]">Curated List Not Found</h1>
          <Link to="/lists" className="mt-4 inline-block text-sm font-medium text-[#14532D] underline">
            Browse all curated lists
          </Link>
        </main>
      </>
    );
  }

  if (!list) {
    return (
      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="h-64 animate-pulse rounded-md bg-[#F2EFE9]" />
      </main>
    );
  }

  return (
    <>
      <HeadMeta
        title={`${list.title} | Nollywood.top`}
        description={list.subtitle.slice(0, 158)}
        canonicalPath={`/lists/${list.slug}`}
      />
      <main className="mx-auto max-w-6xl px-4 pt-8 pb-6 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-5 text-xs text-[#5C564F]">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link to="/" className="hover:text-[#181615] hover:underline underline-offset-4">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link to="/lists" className="hover:text-[#181615] hover:underline underline-offset-4">
                Curated Lists
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-[#181615] font-medium">
              {list.title}
            </li>
          </ol>
        </nav>

        <header className="border-b border-[#E6E1D8] pb-8">
          <div className="max-w-3xl">
            <p className="text-xs font-medium tracking-wide text-[#854D0E]">
              Curated Collection · {list.movies?.length || 0} Indexed Releases
            </p>
            <h1 className="mt-2 font-serif text-4xl font-semibold text-[#181615]">{list.title}</h1>
            <p className="mt-3 text-base leading-relaxed text-[#3F3A35]">{list.subtitle}</p>
          </div>
        </header>

        <div className="mt-8 grid gap-8 md:grid-cols-3">
          {(list.movies || []).map((movie, idx) => (
            <MovieCard key={movie.slug} movie={movie} rankIndex={idx + 1} />
          ))}
        </div>
      </main>
    </>
  );
}
