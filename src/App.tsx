import { useEffect, useState } from 'react';
import { RouterProvider, useRouter } from './components/RouterContext';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { CastDetailPage, CastIndexPage } from './pages/CastPage';
import { ChannelDetailPage, ChannelsIndexPage } from './pages/ChannelPage';
import { ControlNwoodPage } from './pages/ControlNwoodPage';
import { HomePage } from './pages/HomePage';
import { AboutPage, ContactPage, PrivacyPage, TermsPage } from './pages/InfoPages';
import { ListDetailPage, ListsIndexPage } from './pages/ListPage';
import { MoviePage } from './pages/MoviePage';
import { PseoGuidePage } from './pages/PseoGuidePage';
import { SearchPage } from './pages/SearchPage';
import { SitemapPage } from './pages/SitemapPage';
import type { AdConfigMap } from './types';

function AppRoutes() {
  const { pathname } = useRouter();
  const [adConfig, setAdConfig] = useState<AdConfigMap | null>(null);

  useEffect(() => {
    fetch('/api/ad-config')
      .then((res) => res.json())
      .then((payload) => {
        if (payload?.slots) setAdConfig(payload.slots);
      })
      .catch(() => {});
  }, []);

  const cleanPath = pathname.replace(/\/+$/, '') || '/';

  useEffect(() => {
    if (cleanPath === '/control-nwood' || cleanPath.startsWith('/control-nwood/')) return;
    let visitorId = '';
    try {
      visitorId = window.localStorage.getItem('nw_visitor_id') || '';
      if (!visitorId) {
        visitorId =
          typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : `v_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
        window.localStorage.setItem('nw_visitor_id', visitorId);
      }
    } catch {
      visitorId = 'anon';
    }
    fetch('/api/analytics/hit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        path: cleanPath,
        referrer: document.referrer || '',
        visitorId,
      }),
    }).catch(() => {});
  }, [cleanPath]);

  if (cleanPath === '/control-nwood' || cleanPath.startsWith('/control-nwood/')) {
    return (
      <div className="admin-v40-shell min-h-screen">
        <ControlNwoodPage adConfig={adConfig} onAdConfigUpdated={setAdConfig} />
      </div>
    );
  }

  let page = <HomePage />;

  if (cleanPath === '/channels') {
    page = <ChannelsIndexPage />;
  } else if (cleanPath.startsWith('/channel/')) {
    const slug = decodeURIComponent(cleanPath.slice('/channel/'.length));
    page = <ChannelDetailPage slug={slug} />;
  } else if (cleanPath.startsWith('/movie/')) {
    const rest = cleanPath.slice('/movie/'.length);
    const segments = rest.split('/').map((s) => decodeURIComponent(s));
    const slug = segments[0] || '';
    const subRoute = segments[1] || '';
    const subParam = segments[2] || '';

    if (subRoute === 'lessons') {
      page = <PseoGuidePage movieSlug={slug} spokeType="lessons" />;
    } else if (subRoute === 'meaning') {
      page = <PseoGuidePage movieSlug={slug} spokeType="meaning" />;
    } else if (subRoute === 'crew') {
      page = <PseoGuidePage movieSlug={slug} spokeType="crew" />;
    } else if (subRoute === 'related') {
      page = <PseoGuidePage movieSlug={slug} spokeType="related" />;
    } else if (subRoute === 'cast' && subParam) {
      page = <PseoGuidePage movieSlug={slug} spokeType="cast-role" actorSlug={subParam} />;
    } else {
      page = <MoviePage slug={slug} adConfig={adConfig} />;
    }
  } else if (cleanPath === '/cast') {
    page = <CastIndexPage />;
  } else if (cleanPath.startsWith('/cast/')) {
    const slug = decodeURIComponent(cleanPath.slice('/cast/'.length));
    page = <CastDetailPage slug={slug} />;
  } else if (cleanPath === '/lists') {
    page = <ListsIndexPage />;
  } else if (cleanPath.startsWith('/lists/')) {
    const slug = decodeURIComponent(cleanPath.slice('/lists/'.length));
    page = <ListDetailPage slug={slug} />;
  } else if (cleanPath === '/search') {
    page = <SearchPage />;
  } else if (cleanPath === '/about') {
    page = <AboutPage />;
  } else if (cleanPath === '/contact') {
    page = <ContactPage />;
  } else if (cleanPath === '/privacy') {
    page = <PrivacyPage />;
  } else if (cleanPath === '/terms') {
    page = <TermsPage />;
  } else if (cleanPath === '/sitemap') {
    page = <SitemapPage />;
  }

  return (
    <div className="glass-canvas flex min-h-screen flex-col text-[#181615]">
      <div className="relative z-10 flex min-h-screen flex-col">
        <SiteHeader />
        <div className="flex-1">{page}</div>
        <SiteFooter />
      </div>
    </div>
  );
}

export default function App() {
  return (
    <RouterProvider>
      <AppRoutes />
    </RouterProvider>
  );
}
