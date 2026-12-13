const studioIconRevision = '774e7680';

export const site = {
  name: '啵啵的猫粮计划',
  icon: `/favicon.png?v=${studioIconRevision}`,
  tabIcon: `/favicon.svg?v=${studioIconRevision}`,
  mark: `/images/studio/bobo.svg?v=${studioIconRevision}`,
  developer: '啵啵的猫粮计划',
  email: 'wrq142857@gmail.com',
  icpFilingNumber: '闽ICP备2025110219号-2',
  url: import.meta.env.SITE,
} as const;

export const locales = ['en', 'zh'] as const;
export type Locale = (typeof locales)[number];
export const productLocales = [...locales, 'de', 'ja', 'zh-tw'] as const;
export type ProductLocale = (typeof productLocales)[number];
export const contentLocales = productLocales;
export type ContentLocale = (typeof contentLocales)[number];
export const languageInfo = {
  en: { tag: 'en', label: 'EN', read: 'Read this page in English', date: 'en-GB', og: 'en_US' },
  zh: { tag: 'zh-CN', label: '中文', read: '用中文阅读此页', date: 'zh-CN', og: 'zh_CN' },
  de: { tag: 'de', label: 'DE', read: 'Diese Seite auf Deutsch lesen', date: 'de-DE', og: 'de_DE' },
  'zh-tw': { tag: 'zh-TW', label: '繁中', read: '閱讀繁體中文版', date: 'zh-TW', og: 'zh_TW' },
  ja: { tag: 'ja', label: '日本語', read: 'このページを日本語で読む', date: 'ja-JP', og: 'ja_JP' },
} as const;
export const kinds = ['overview', 'privacy', 'support'] as const;
export type PageKind = (typeof kinds)[number];

export function homeLocaleFor(locale: ContentLocale): Locale {
  return locale === 'zh' || locale === 'zh-tw' ? 'zh' : 'en';
}

export function productLocaleFor(locale: ContentLocale): ProductLocale {
  return locale;
}
