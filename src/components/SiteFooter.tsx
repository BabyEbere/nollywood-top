import { Link } from './RouterContext';

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-[#E6E1D8] bg-[#F2EFE9]/60">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link to="/" className="font-serif text-xl font-bold text-[#181615]">
              Nollywood.top
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#5C564F]">
              Independent Nollywood movie discovery hub, cast archive, and editorial plot guide. Every channel page is
              an unofficial fan guide indexing official YouTube releases without re-hosting video files.
            </p>
          </div>

          <div className="md:col-span-3">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-widest text-[#5C564F]">
              Directory
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-[#181615]">
              <li>
                <Link to="/channels" className="hover:underline underline-offset-4">
                  Channel Hubs
                </Link>
              </li>
              <li>
                <Link to="/cast" className="hover:underline underline-offset-4">
                  Cast Archive
                </Link>
              </li>
              <li>
                <Link to="/lists" className="hover:underline underline-offset-4">
                  Curated Lists
                </Link>
              </li>
              <li>
                <Link to="/search" className="hover:underline underline-offset-4">
                  Search Movie Guides
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-widest text-[#5C564F]">
              Publishing &amp; Crawlers
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-[#181615]">
              <li>
                <a href="/sitemap.xml" className="hover:underline underline-offset-4">
                  Sitemap Index (XML)
                </a>
              </li>
              <li>
                <a href="/sitemaps/guides.xml" className="hover:underline underline-offset-4">
                  Study &amp; pSEO Guides Sitemap
                </a>
              </li>
              <li>
                <a href="/robots.txt" className="hover:underline underline-offset-4">
                  Robots Policy
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[#E6E1D8] pt-6 text-xs text-[#5C564F] sm:flex-row sm:items-center sm:justify-between">
          <p>Nollywood.top — Unofficial editorial guide. All trademarks belong to their respective creators.</p>
          <p>Official YouTube embeds only · Backed by Base by PookieTech</p>
        </div>
      </div>
    </footer>
  );
}
