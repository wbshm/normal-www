import { z } from 'astro/zod';
import rawApps from '../data/apps.json';
import { productLocales, type ProductLocale } from '../data/site';
import { withBase } from './urls';

const storeUrl = z.url().startsWith('https://apps.apple.com/');
const translation = z.object({
  name: z.string().min(1),
  tagline: z.string().min(1),
  cardPitch: z.string().min(1).optional(),
  description: z.string().min(1),
  categoryLabel: z.string().min(1).optional(),
  storefront: z.object({
    url: storeUrl,
    label: z.string().min(1).optional(),
    shortLabel: z.string().min(1).optional(),
  }).optional(),
  highlights: z.array(z.string().min(1)).min(1),
  screenshotNote: z.string().optional(),
});
const localAsset = z.string().regex(/^\/images\/[^?#]+$/, 'Use a local /images/ asset path');
const localizedAsset = z.union([localAsset, z.object({ en: localAsset, zh: localAsset.optional(), de: localAsset.optional(), ja: localAsset.optional(), 'zh-tw': localAsset.optional() })]);
const appSchema = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  category: z.enum(['game', 'tool']),
  status: z.enum(['coming-soon', 'available', 'archived']),
  icon: localAsset,
  smallIcon: localAsset.optional(),
  featured: z.boolean().default(false),
  previewLayout: z.enum(['fan', 'stepped', 'prints', 'analysis', 'calendar']).default('fan'),
  screenshots: z.array(z.object({
    src: localizedAsset,
    showcase: z.boolean().optional(),
    excerpt: z.object({ src: localizedAsset, width: z.number().int().positive(), height: z.number().int().positive() }).optional(),
    en: z.string(),
    zh: z.string(),
    de: z.string().optional(), ja: z.string().optional(), 'zh-tw': z.string().optional(),
    width: z.number().int().positive().default(780),
    height: z.number().int().positive().default(1688),
    previewWidth: z.number().int().positive().optional(),
  })),
  screenshotStyle: z.enum(['screen', 'poster']).default('screen'),
  appStoreUrl: storeUrl.optional(),
  platform: z.string().min(1),
  requirement: z.string().min(1),
  accent: z.string().regex(/^#[a-fA-F0-9]{6}$/),
  locales: z.object({ en: translation, zh: translation, de: translation.optional(), ja: translation.optional(), 'zh-tw': translation.optional() }),
}).refine((app) => app.status !== 'available' || Boolean(app.appStoreUrl), {
  message: 'Available apps require a verified App Store URL.',
  path: ['appStoreUrl'],
});

export const apps = z.array(appSchema).parse(rawApps);
if (new Set(apps.map((app) => app.slug)).size !== apps.length) {
  throw new Error('App slugs must be unique permanent identifiers.');
}
export type App = (typeof apps)[number];

export const catalogApps = apps.filter((app) => app.category === 'tool' && app.status !== 'archived');
export const featuredApp = catalogApps.find((app) => app.featured);

export function appLocales(app: App): ProductLocale[] {
  return productLocales.filter((locale) => app.locales[locale]);
}

export function storeUrlFor(app: App, locale: ProductLocale): string | undefined {
  return app.locales[locale]?.storefront?.url ?? app.appStoreUrl;
}

export function screenshotSource(shot: { src: z.infer<typeof localizedAsset> }, locale: ProductLocale): string {
  return typeof shot.src === 'string' ? shot.src : shot.src[locale] ?? shot.src.en;
}

export function showcaseScreenshots(app: App): App['screenshots'] {
  const selected = app.screenshots.filter((shot) => shot.showcase);
  return selected.length ? selected : app.screenshots.slice(0, 2);
}

export function screenshotSrcset(shot: App['screenshots'][number], locale: ProductLocale): string | undefined {
  if (!shot.previewWidth) return;
  const original = withBase(screenshotSource(shot, locale));
  const preview = original.replace(/\.[^./]+$/, `-${shot.previewWidth}.webp`);
  return `${preview} ${shot.previewWidth}w, ${original} ${shot.width}w`;
}
