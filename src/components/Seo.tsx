import Head from 'expo-router/head';

import { SITE_NAME, SITE_URL } from '../site';

/**
 * Keeps the browser tab title in step as the reader moves between pages. The static web build
 * writes each page's full head (description, canonical link, social card and structured data) from
 * its address in src/app/+html.tsx, so search engines see it before any JavaScript runs. The other
 * props document what a page is about and are kept so screens describe themselves in one place.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function Seo({ title }: { title: string; description: string; path: string; image?: string; jsonLd?: object[]; noindex?: boolean }) {
  const full = title === SITE_NAME ? title : `${title} · ${SITE_NAME}`;
  return (
    <Head>
      <title>{full}</title>
    </Head>
  );
}

export const crumbs = (items: [string, string][]) => ({
  '@type': 'BreadcrumbList',
  itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE_URL + path })),
});
