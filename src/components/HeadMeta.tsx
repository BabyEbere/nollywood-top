import { useEffect } from 'react';
import { safeJsonLdStringify } from '../lib/seo.js';

interface HeadMetaProps {
  title: string;
  description: string;
  canonicalPath?: string;
  robots?: string;
  image?: string;
  jsonLd?: unknown[];
}

function upsertMeta(selector: string, createAttrs: Record<string, string>, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    Object.entries(createAttrs).forEach(([k, v]) => el!.setAttribute(k, v));
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function HeadMeta({
  title,
  description,
  canonicalPath = '/',
  robots = 'index, follow',
  image,
  jsonLd = [],
}: HeadMetaProps) {
  useEffect(() => {
    document.title = title;
    const origin = 'https://nollywood.top';
    const canonical = `${origin}${canonicalPath.startsWith('/') ? canonicalPath : `/${canonicalPath}`}`;
    const defaultImg = `${origin}/src/assets/images/hero_lagos_cinema_still_1798362503489.jpg`;
    const resolvedImage = image
      ? image.startsWith('http')
        ? image
        : `${origin}${image.startsWith('/') ? image : `/${image}`}`
      : defaultImg;

    upsertMeta('meta[name="description"]', { name: 'description' }, description);
    upsertMeta('meta[name="robots"]', { name: 'robots' }, robots);
    upsertMeta('meta[property="og:title"]', { property: 'og:title' }, title);
    upsertMeta('meta[property="og:description"]', { property: 'og:description' }, description);
    upsertMeta('meta[property="og:url"]', { property: 'og:url' }, canonical);
    upsertMeta('meta[property="og:image"]', { property: 'og:image' }, resolvedImage);
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title' }, title);
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description' }, description);
    upsertMeta('meta[name="twitter:image"]', { name: 'twitter:image' }, resolvedImage);

    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', canonical);

    document.head
      .querySelectorAll('script[type="application/ld+json"]')
      .forEach((node) => node.remove());

    jsonLd.forEach((block) => {
      const script = document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-nollywood-jsonld', 'true');
      script.textContent = safeJsonLdStringify(block);
      document.head.appendChild(script);
    });
  }, [title, description, canonicalPath, robots, image, jsonLd]);

  return null;
}
