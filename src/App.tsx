import { useEffect, useState } from 'react';
import { RouterProvider, useRouter } from './components/RouterContext';
import { SiteFooter } from './components/SiteFooter';
import { SiteHeader } from './components/SiteHeader';
import { CastDetailPage, CastIndexPage } from './pages/CastPage';
import { ChannelDetailPage, ChannelsIndexPage } from './pages/ChannelPage';
import { ControlNwoodPage } from './pages/ControlNwoodPage';
import { HomePage } from './pages/HomePage';
import { ListDetailPage, ListsIndexPage } from './pages/ListPage';
import { MoviePage } from './pages/MoviePage';
import { PseoGuidePage } from './pages/PseoGuidePage';
import { SearchPage } from './pages/SearchPage';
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
  } else if (cleanPath === '/control-nwood') {
    page = <ControlNwoodPage adConfig={adConfig} onAdConfigUpdated={setAdConfig} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FBF9F5] text-[#181615]">
      <SiteHeader />
      <div className="flex-1">{page}</div>
      <SiteFooter />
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
