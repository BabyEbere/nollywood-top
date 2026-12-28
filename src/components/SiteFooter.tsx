import { ArrowUpRight, Droplets, Moon, Sun } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from './RouterContext';

interface Ripple {
  id: number;
  x: number;
  y: number;
}

function useLagosClock() {
  const [time, setTime] = useState('');

  useEffect(() => {
    const update = () => {
      try {
        setTime(
          new Intl.DateTimeFormat('en-NG', {
            timeZone: 'Africa/Lagos',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true,
          }).format(new Date())
        );
      } catch {
        setTime('');
      }
    };
    update();
    const timer = setInterval(update, 30000);
    return () => clearInterval(timer);
  }, []);

  return time;
}

export function SiteFooter() {
  const footerRef = useRef<HTMLDivElement>(null);
  const [darkGlass, setDarkGlass] = useState(false);
  const [pointer, setPointer] = useState({ x: 50, y: 20, active: false });
  const [ripples, setRipples] = useState<Ripple[]>([]);
  const lagosTime = useLagosClock();

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = footerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setPointer({ x, y, active: true });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = footerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const id = Date.now() + Math.random();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setRipples((prev) => [...prev.slice(-3), { id, x, y }]);
    setTimeout(() => {
      setRipples((prev) => prev.filter((r) => r.id !== id));
    }, 950);
  };

  return (
    <footer className="mt-16 pb-10 px-4 sm:px-6 lg:px-8">
      <div
        ref={footerRef}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setPointer((prev) => ({ ...prev, active: false }))}
        onPointerDown={handlePointerDown}
        className={`liquid-footer mx-auto max-w-6xl rounded-[32px] p-6 sm:p-10 transition-colors duration-300 ${
          darkGlass ? 'liquid-footer-dark text-[#EDE5DB]' : 'text-[#181615]'
        }`}
      >
        {/* Specular liquid light following cursor */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: pointer.active ? 1 : 0.45,
            background: darkGlass
              ? `radial-gradient(520px circle at ${pointer.x}% ${pointer.y}%, rgba(255,255,255,0.14), transparent 55%)`
              : `radial-gradient(520px circle at ${pointer.x}% ${pointer.y}%, rgba(255,255,255,0.68), transparent 55%)`,
          }}
        />

        {/* Ambient floating liquid glass droplets */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-10 right-16 h-36 w-36 rounded-full border border-white/50 bg-white/25 blur-sm"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-12 left-10 h-20 w-20 rounded-full border border-white/45 bg-emerald-900/10 blur-[2px]"
        />

        {/* Click ripples */}
        {ripples.map((r) => (
          <span
            key={r.id}
            aria-hidden="true"
            className="animate-liquid-ripple pointer-events-none absolute h-24 w-24 rounded-full border border-white/70 bg-white/15"
            style={{ left: r.x, top: r.y }}
          />
        ))}

        {/* Top bar: brand pill + Lagos clock + liquid glass tone switch */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-current/10 pb-6">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/"
              className="glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 font-serif text-base font-bold text-[#181615]"
            >
              <Droplets className="h-4 w-4 text-[#14532D]" aria-hidden="true" />
              Nollywood.top
            </Link>
            {lagosTime && (
              <span
                className={`rounded-full border px-3 py-1 font-mono text-xs tabular-nums ${
                  darkGlass
                    ? 'border-white/15 bg-white/8 text-[#EDE5DB]/80'
                    : 'border-white/75 bg-white/45 text-[#5C564F]'
                }`}
              >
                Lagos · {lagosTime} WAT
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setDarkGlass((prev) => !prev)}
            aria-pressed={darkGlass}
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-all ${
              darkGlass
                ? 'border-white/20 bg-white/10 text-[#EDE5DB] hover:bg-white/20'
                : 'border-white/80 bg-white/60 text-[#181615] hover:bg-white/85'
            }`}
          >
            {darkGlass ? (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                Light glass
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                Dark glass
              </>
            )}
          </button>
        </div>

        {/* Main Liquid Glass Grid */}
        <div className="relative z-10 mt-8 grid gap-6 lg:grid-cols-12">
          {/* Editorial Lead */}
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <h2 className="font-serif text-3xl font-semibold leading-[1.12] tracking-tight sm:text-4xl">
                Cinema guides that
                <br />
                stay with you.
              </h2>
              <p
                className={`mt-4 max-w-md text-sm leading-relaxed ${
                  darkGlass ? 'text-[#EDE5DB]/75' : 'text-[#5C564F]'
                }`}
              >
                Independent Nollywood movie discovery hub, cast archive, and editorial plot guide. Every channel page
                is an unofficial fan guide indexing official YouTube releases without re-hosting video files.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/lists/trending-this-week"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#14532D] px-4 py-2 text-xs font-medium text-[#FBF9F5] shadow-[0_10px_24px_-8px_rgba(20,83,45,0.55)] transition-transform hover:-translate-y-0.5 hover:bg-[#0F3F22]"
              >
                Explore Trending
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              <Link
                to="/search"
                className={`inline-flex items-center rounded-full border px-4 py-2 text-xs font-medium transition-colors ${
                  darkGlass
                    ? 'border-white/20 bg-white/10 text-[#EDE5DB] hover:bg-white/20'
                    : 'border-white/80 bg-white/60 text-[#181615] hover:bg-white/85'
                }`}
              >
                Search Index
              </Link>
            </div>
          </div>

          {/* Liquid Glass Sheets */}
          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-7">
            <div className="liquid-sheet rounded-2xl p-6">
              <h3
                className={`font-sans text-xs font-semibold uppercase tracking-widest ${
                  darkGlass ? 'text-[#EDE5DB]/65' : 'text-[#5C564F]'
                }`}
              >
                Directory
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm font-medium">
                <li>
                  <Link to="/channels" className="inline-flex items-center gap-1 hover:underline underline-offset-4">
                    Channel Hubs
                  </Link>
                </li>
                <li>
                  <Link to="/cast" className="inline-flex items-center gap-1 hover:underline underline-offset-4">
                    Cast Archive
                  </Link>
                </li>
                <li>
                  <Link to="/lists" className="inline-flex items-center gap-1 hover:underline underline-offset-4">
                    Curated Lists
                  </Link>
                </li>
                <li>
                  <Link to="/search" className="inline-flex items-center gap-1 hover:underline underline-offset-4">
                    Search Movie Guides
                  </Link>
                </li>
              </ul>
            </div>

            <div className="liquid-sheet rounded-2xl p-6">
              <h3
                className={`font-sans text-xs font-semibold uppercase tracking-widest ${
                  darkGlass ? 'text-[#EDE5DB]/65' : 'text-[#5C564F]'
                }`}
              >
                About, Legal &amp; Crawlers
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm font-medium">
                <li>
                  <Link to="/about" className="inline-flex items-center gap-1 hover:underline underline-offset-4">
                    About Nollywood.top
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="inline-flex items-center gap-1 hover:underline underline-offset-4">
                    Contact Us
                  </Link>
                </li>
                <li>
                  <Link to="/privacy" className="inline-flex items-center gap-1 hover:underline underline-offset-4">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="inline-flex items-center gap-1 hover:underline underline-offset-4">
                    Terms of Use
                  </Link>
                </li>
                <li>
                  <Link to="/sitemap" className="inline-flex items-center gap-1 hover:underline underline-offset-4">
                    HTML Sitemap &amp; All URLs
                  </Link>
                </li>
                <li>
                  <a href="/sitemap.xml" className="inline-flex items-center gap-1 hover:underline underline-offset-4">
                    Sitemap Index (XML)
                  </a>
                </li>
                <li>
                  <a href="/robots.txt" className="inline-flex items-center gap-1 hover:underline underline-offset-4">
                    Robots Policy
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Oversized Liquid-Glass Display Wordmark */}
        <div
          aria-hidden="true"
          className="relative z-10 mt-10 select-none overflow-hidden pt-2 text-center"
        >
          <p className="liquid-wordmark font-serif text-[clamp(2.4rem,8vw,6.2rem)] font-bold leading-none tracking-tight">
            NOLLYWOOD.TOP
          </p>
        </div>

        {/* Bottom Legal & Compliance Strip */}
        <div
          className={`relative z-10 mt-6 flex flex-col gap-2 border-t border-current/10 pt-5 text-xs sm:flex-row sm:items-center sm:justify-between ${
            darkGlass ? 'text-[#EDE5DB]/65' : 'text-[#5C564F]'
          }`}
        >
          <p>Nollywood.top — Unofficial editorial guide. All trademarks belong to their respective creators.</p>
          <p>Official YouTube embeds only · Backed by Base by PookieTech</p>
        </div>
      </div>
    </footer>
  );
}
