import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Link, useRouter } from './RouterContext';

const NAV_ITEMS = [
  { label: 'Channels', to: '/channels' },
  { label: 'Cast', to: '/cast' },
  { label: 'Lists', to: '/lists' },
  { label: 'Search', to: '/search' },
];

export function SiteHeader() {
  const { pathname } = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-3 z-40 mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
      <div className="glass-nav rounded-2xl px-4 sm:px-6">
        <div className="flex h-16 items-center justify-between gap-8">
          {/* Zone 1: Single-line wordmark */}
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="font-serif text-xl font-bold tracking-tight text-[#181615] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#14532D]"
          >
            Nollywood.top
          </Link>

          {/* Zone 2: 4 clean single-line navigation links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-1.5 rounded-full bg-white/45 p-1 border border-white/70 text-sm font-medium text-[#5C564F]"
          >
            {NAV_ITEMS.map((item) => {
              const active =
                pathname === item.to ||
                (item.to === '/channels' && pathname.startsWith('/channel/')) ||
                (item.to === '/cast' && pathname.startsWith('/cast/')) ||
                (item.to === '/lists' && pathname.startsWith('/lists/'));
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap shrink-0 rounded-full px-3.5 py-1.5 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D] ${
                    active
                      ? 'bg-white text-[#181615] shadow-sm'
                      : 'hover:bg-white/60 hover:text-[#181615]'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA (desktop) + mobile menu toggle */}
          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/lists/trending-this-week"
              className="hidden sm:inline-flex items-center justify-center rounded-full bg-[#14532D] px-4 py-2 text-sm font-medium text-[#FBF9F5] shadow-[0_8px_20px_-6px_rgba(20,83,45,0.5)] transition-all duration-150 hover:bg-[#0F3F22] hover:-translate-y-0.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#14532D]"
            >
              Trending Guides
            </Link>
            <button
              type="button"
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="glass-pill inline-flex h-11 w-11 items-center justify-center rounded-xl text-[#181615] md:hidden focus-visible:outline-2 focus-visible:outline-[#14532D]"
            >
              {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-white/60 py-4 md:hidden"
          >
            <div className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center rounded-xl px-3 text-base font-medium text-[#181615] hover:bg-white/65"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                to="/lists/trending-this-week"
                onClick={() => setMobileOpen(false)}
                className="mt-2 inline-flex min-h-11 items-center justify-center rounded-full bg-[#14532D] px-4 text-sm font-medium text-[#FBF9F5]"
              >
                Trending Guides
              </Link>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
