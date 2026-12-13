import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { languages,games,routes,path as lessonPath } from '../lib/tilesense';
import { site, locales } from '../data/site';
import { pageUrl, withBase } from '../lib/urls';
import { getAllBrueckentagePaths } from '../lib/brueckentage';

export const GET: APIRoute = async () => {
  const entries = await getCollection('pages');
  const paths = [
    ...locales.map((locale) => pageUrl(locale)),
    ...entries.map(({ data }) => pageUrl(data.locale, data.app, data.kind)),
    ...languages.flatMap(lang => games.flatMap(game => [undefined, ...routes[game]].map(topic => withBase(lessonPath(lang,game,topic))))),
    ...getAllBrueckentagePaths().map((path) => withBase(path)),
  ];
  // The GitHub mirror delegates TileSense indexing to the primary origin.
  const canonicalPaths = paths.filter(p => !p.includes('/apps/tilesense/') || new URL(site.url).hostname === 'wangrq.cn');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${canonicalPaths.map((path) => `<url><loc>${new URL(path, site.url).href}</loc></url>`).join('')}</urlset>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
