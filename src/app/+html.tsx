import { ScrollViewStyleReset, useServerDocumentContext } from 'expo-router/html';
import type { PropsWithChildren } from 'react';

import { metaFor } from '../seo/meta';
import { SITE_NAME, SITE_URL } from '../site';

/**
 * The HTML shell of every page in the static web build. It runs at build time in Node, so each page
 * arrives with its title, description, canonical address, social card and structured data already
 * in place for search engines and link previews.
 */
export default function Root({ children, pathname }: PropsWithChildren<{ pathname?: string }>) {
  const { headNodes, bodyNodes, htmlAttributes, bodyAttributes } = useServerDocumentContext();
  const m = metaFor(pathname ?? '/');
  const full = m ? (m.title.startsWith(SITE_NAME) ? m.title : `${m.title} · ${SITE_NAME}`) : SITE_NAME;
  const url = m ? SITE_URL + (m.path === '/' ? '/' : m.path) : undefined;
  return (
    <html lang="en" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <meta name="theme-color" content="#f8f8f7" />
        {m && (
          <>
            <title>{full}</title>
            <meta name="description" content={m.description} />
            <link rel="canonical" href={url} />
            {m.noindex && <meta name="robots" content="noindex" />}
            <meta property="og:type" content="website" />
            <meta property="og:site_name" content={SITE_NAME} />
            <meta property="og:title" content={full} />
            <meta property="og:description" content={m.description} />
            <meta property="og:url" content={url} />
            <meta property="og:image" content={m.image} />
            <meta property="og:image:width" content="1200" />
            <meta property="og:image:height" content="630" />
            <meta name="twitter:card" content="summary_large_image" />
            {m.jsonLd.map((j, i) => (
              <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({ '@context': 'https://schema.org', ...j }).replace(/</g, '\\u003c') }} />
            ))}
          </>
        )}
        <ScrollViewStyleReset />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
