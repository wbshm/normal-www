import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import config from '../astro.config.mjs';

const root = new URL('../dist/', import.meta.url);
const base = config.base?.replace(/\/$/, '');
const origin = config.site;
const siteConfig = await readFile(new URL('../src/data/site.ts', import.meta.url), 'utf8');
const siteName = siteConfig.match(/name:\s*['"]([^'"]+)['"]/)?.[1];
const publicEmail = siteConfig.match(/email:\s*['"]([^'"]+)['"]/)?.[1];
assert(typeof base === 'string' && origin, 'Verification requires explicit site and base configuration.');
assert(publicEmail, 'Verification requires the public support email.');
assert(siteName, 'Verification requires the public site name.');
const files = await readdir(root, { recursive: true });
const htmlFiles = files.filter((file) => file.endsWith('.html'));
const sitemap = await readFile(new URL('sitemap.xml', root), 'utf8');
const isMainSite = new URL(origin).hostname === 'wangrq.cn';
const umamiSource = 'https://cloud.umami.is/script.js';
const languageTags = { en: 'en', zh: 'zh-CN', de: 'de', ja: 'ja', 'zh-tw': 'zh-TW' };
const prefixFor = (locale) => locale === 'en' ? '' : `${locale}/`;
const storeAppId = (url) => new URL(url).pathname.match(/\/id(\d+)\/?$/)?.[1];
const appPageKinds = ['overview', 'privacy', 'support'];
const policyRoutes = [
  { prefix: '', locale: 'en' },
  { prefix: 'zh/', locale: 'zh-CN' },
  { prefix: 'ja/', locale: 'ja' },
  { prefix: 'zh-tw/', locale: 'zh-TW' },
].map(({ prefix, locale }) => ({
  locale,
  file: `${prefix}apps/tilesense/privacy/index.html`,
  path: `${base}/${prefix}apps/tilesense/privacy/`,
}));
const primaryUrl = path => path.includes('/apps/tilesense/')
  ? new URL(path.slice(base.length), 'https://wangrq.cn').href
  : new URL(path, origin).href;
let checkedLinks = 0;
const decode = (value) => value.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
const attributes = (tag) => Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map((match) => [match[1], decode(match[2])]));

function verifyScripts(html, label) {
  const scripts = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
  const hasGallery = html.includes('data-screenshot-gallery');
  const hasCourse = html.includes('data-directory=') && html.includes('<body data-tilesense');
  const hasPlanner = html.includes('data-bridge-planner');
  const expectsUmami = isMainSite && label !== '404.html';
  const executable = [];
  let umamiCount = 0;
  for (const script of scripts) {
    const attrs = attributes(script[1]);
    if (attrs.type === 'application/ld+json') {
      assert(!attrs.src, `${label}: JSON-LD script must not load an external src.`);
      const schema = JSON.parse(script[2]);
      assert(hasPlanner || (html.includes('data-course=') && ['LearningResource','Course','BreadcrumbList'].includes(schema['@type'])) ||
        ((html.includes('class="product-hero"') || html.includes('class="ts-hero"')) && schema['@type'] === 'SoftwareApplication'), `${label}: unexpected structured data.`);
      continue;
    }
    if (attrs.src === umamiSource) {
      umamiCount++;
      assert(/\sdefer(?:\s|=|$)/.test(script[1]), `${label}: Umami must load with defer.`);
      assert.match(attrs['data-website-id'] ?? '', /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i, `${label}: invalid Umami website ID.`);
      assert.equal(attrs['data-domains'], 'wangrq.cn', `${label}: Umami must be limited to the main domain.`);
      assert.equal(attrs['data-exclude-search'], 'true', `${label}: Umami must exclude query strings.`);
      assert.equal(attrs['data-exclude-hash'], 'true', `${label}: Umami must exclude URL fragments.`);
      assert.equal(script[2].trim(), '', `${label}: unexpected Umami inline script.`);
      continue;
    }
    executable.push({ attrs, body: script[2] });
  }
  assert.equal(umamiCount, expectsUmami ? 1 : 0, `${label}: unexpected number of Umami scripts.`);
  const expectedCount = (hasGallery ? 1 : 0) + (hasPlanner ? 1 : 0) + (hasCourse ? 1 : 0);
  assert.equal(executable.length, expectedCount, `${label}: unexpected number of client scripts.`);
  const allowedSources = new Set([
    ...(hasGallery ? [`${base}/scripts/screenshot-lightbox.js`] : []),
    ...(hasCourse ? [`${base}/scripts/tilesense-learn.js`] : []),
    ...(hasPlanner ? [`${base}/scripts/brueckentage-planner.js`] : []),
  ]);
  for (const { attrs, body } of executable) {
    assert.equal(attrs.type, 'module', `${label}: client scripts must use type="module".`);
    assert(allowedSources.has(attrs.src), `${label}: unexpected client script ${attrs.src}.`);
    assert.equal(body.trim(), '', `${label}: unexpected inline script.`);
  }
}

function verifyAlternates(html, file, routes) {
  const alternates = [...html.matchAll(/<link\b[^>]*>/g)].map((match) => attributes(match[0])).filter((link) => link.rel === 'alternate');
  const expected = [...routes, { locale: 'x-default', path: routes.find((route) => route.locale === 'en').path }];
  assert.equal(alternates.length, expected.length, `${file}: incorrect number of language alternates.`);
  for (const target of expected) {
    assert(alternates.some((link) => link.hreflang === target.locale && link.href === primaryUrl(target.path)), `${file}: incorrect ${target.locale} alternate.`);
  }
  const anchors = [...html.matchAll(/<a\b[^>]*>/g)].map((match) => attributes(match[0]));
  for (const target of routes.filter((route) => route.file !== file)) {
    assert(anchors.some((link) => link.hreflang === target.locale && new URL(link.href, origin).pathname === target.path), `${file}: missing ${target.locale} language switch.`);
  }
}

for (const file of htmlFiles) {
  const html = await readFile(new URL(file, root), 'utf8');
  const logicalPath = file === 'index.html' ? '/' : file.endsWith('/index.html') ? `/${file.slice(0, -10)}` : `/${file}`;
  const url = new URL(`${base}${logicalPath}`, origin);
  assert.equal((html.match(/<h1(?:\s|>)/g) ?? []).length, 1, `${file}: expected exactly one h1.`);
  verifyScripts(html, file);
  assert(!/href=""|src=""|Lorem ipsum|TODO|example\.com|\[(?:你的名字|你的邮箱|Your (?:name|email)|あなたの名前|あなたのメールアドレス)\]/.test(html), `${file}: empty or placeholder content.`);
  const expectedLocale = languageTags[file.split('/')[0]] ?? languageTags.en;
  assert(html.includes(`<html lang="${expectedLocale}"`), `${file}: document language must be ${expectedLocale}.`);
  assert(/name="description"\s+content="[^"]+"/.test(html), `${file}: description is required.`);
  const isBridgePage = html.includes('data-bridge-planner');
  if (file !== '404.html') {
    assert(html.includes(`rel="canonical" href="${primaryUrl(url.pathname)}"`), `${file}: canonical URL mismatch.`);
    assert.equal(sitemap.includes(`<loc>${url.href}</loc>`), url.href === primaryUrl(url.pathname), `${file}: incorrect sitemap membership.`);
    const requiredLangs = isBridgePage ? ['de', 'en', 'x-default'] : ['en', 'zh-CN', 'x-default'];
    for (const lang of requiredLangs) {
      assert(html.includes(`hreflang="${lang}"`), `${file}: missing ${lang} alternate.`);
    }
  }
  const references = [...html.matchAll(/<(?:a|link|img|script)\b[^>]*?\b(?:href|src)="([^"]+)"/g)].map((match) => match[1]);
  for (const match of html.matchAll(/<(?:img|source)\b[^>]*?\bsrcset="([^"]+)"/g)) {
    references.push(...match[1].split(',').map((candidate) => candidate.trim().split(/\s+/)[0]));
  }
  for (const reference of references) {
    const href = decode(reference);
    const target = new URL(href, url);
    if (target.origin !== new URL(origin).origin) continue;
    assert(target.pathname.startsWith(`${base}/`), `${file}: link escapes deployment base: ${href}`);
    const relative = decodeURIComponent(target.pathname.slice(base.length + 1));
    const targetFile = target.pathname.endsWith('/') ? `${relative}index.html` : relative;
    await stat(new URL(targetFile, root)).catch(() => assert.fail(`${file}: missing link or asset ${href}`));
    if (target.hash && targetFile.endsWith('.html')) {
      const targetHtml = await readFile(new URL(targetFile, root), 'utf8');
      const id = decodeURIComponent(target.hash.slice(1));
      assert(targetHtml.includes(`id="${id}"`), `${file}: missing anchor ${href}`);
    }
    checkedLinks++;
  }
}

const apps = JSON.parse(await readFile(new URL('../src/data/apps.json', import.meta.url), 'utf8'));
const catalogApps = apps.filter((app) => app.category === 'tool' && app.status !== 'archived');
const bridgeYears = [2027, 2028];
const bridgeStates = [
  { de: 'baden-wuerttemberg', en: 'baden-wuerttemberg' },
  { de: 'bayern', en: 'bavaria' },
  { de: 'berlin', en: 'berlin' },
  { de: 'brandenburg', en: 'brandenburg' },
  { de: 'bremen', en: 'bremen' },
  { de: 'hamburg', en: 'hamburg' },
  { de: 'hessen', en: 'hesse' },
  { de: 'mecklenburg-vorpommern', en: 'mecklenburg-western-pomerania' },
  { de: 'niedersachsen', en: 'lower-saxony' },
  { de: 'nordrhein-westfalen', en: 'north-rhine-westphalia' },
  { de: 'rheinland-pfalz', en: 'rhineland-palatinate' },
  { de: 'saarland', en: 'saarland' },
  { de: 'sachsen', en: 'saxony' },
  { de: 'sachsen-anhalt', en: 'saxony-anhalt' },
  { de: 'schleswig-holstein', en: 'schleswig-holstein' },
  { de: 'thueringen', en: 'thuringia' },
];
const bridgePairs = bridgeYears.flatMap((year) => [
  [
    { locale: 'de', file: `de/apps/dayweave/brueckentage-${year}/index.html`, path: `${base}/de/apps/dayweave/brueckentage-${year}/` },
    { locale: 'en', file: `apps/dayweave/bridge-days-${year}/index.html`, path: `${base}/apps/dayweave/bridge-days-${year}/` },
  ],
  ...bridgeStates.map((st) => [
    { locale: 'de', file: `de/apps/dayweave/brueckentage-${year}/${st.de}/index.html`, path: `${base}/de/apps/dayweave/brueckentage-${year}/${st.de}/` },
    { locale: 'en', file: `apps/dayweave/bridge-days-${year}/${st.en}/index.html`, path: `${base}/apps/dayweave/bridge-days-${year}/${st.en}/` },
  ]),
]);
const { routes: curricula, lessons: lessonInfo } = JSON.parse(await readFile(new URL('../src/data/tilesense-courses.json', import.meta.url), 'utf8'));
const localeKeys = ['en','zh','ja','zh-tw'];
function verifyCourseMenu(html,count,file) {
  const menu = html.match(/<aside class="ts-toc">([\s\S]*?)<\/aside>/)?.[1];
  assert(menu && !html.includes('class="ts-entry"'),file+' must have one nested course menu');
  assert.equal((menu.match(/class="ts-lesson-link"/g)??[]).length,count,file);
  assert.equal((menu.match(/<details class="ts-unit"/g)??[]).length,7,file);
  assert.equal((menu.match(/aria-current="page"/g)??[]).length,1,file);
  assert.equal((html.match(/<article class="ts-body"/g)??[]).length,1,file);
  assert(html.includes('class="ts-lesson-title"'),file);
}
let learningPageCount = 0;
for (const [game, count, free] of [['riichi',34,9],['mcr',35,7],['taiwan',35,10]]) {
  const ids = curricula[game];
  assert.equal(new Set(ids).size, count, game);
  assert.equal(ids.filter(id => lessonInfo[id].free).length, free, game);
  assert.equal(new Set(ids.map(id => lessonInfo[id].unit)).size, 7, game);
  const lessons = await Promise.all(ids.map(async id => JSON.parse(await readFile(new URL('../src/content/tilesense/'+id+'.json',import.meta.url),'utf8'))));
  const slugs = new Set(lessons.map(l => l.slug));
  assert.equal(slugs.size, count);
  for (const lesson of [null,...lessons]) {
    const routes = localeKeys.map(key => {
      const dir = prefixFor(key)+'apps/tilesense/learn/'+game+'/'+(lesson ? lesson.slug+'/' : '');
      return {key,locale:languageTags[key],path:base+'/'+dir,file:dir+'index.html'};
    });
    for (const {file,key,path} of routes) {
      learningPageCount++;
      const html = await readFile(new URL(file,root),'utf8');
      verifyAlternates(html,file,routes);
      const schemas = [...html.matchAll(/<script type="application\/ld\+json">(.+?)<\/script>/gs)].map(m => JSON.parse(m[1]));
      assert(schemas.some(x=>x['@type']==='BreadcrumbList'), file);
      const data = schemas.find(x=>x['@type']===(lesson?'LearningResource':'Course'));
      assert.equal(data?.url,primaryUrl(path),file);
      assert.equal(data?.isAccessibleForFree,true,file);
      const card = new URL(data.image);
      assert.equal(card.origin,'https://wangrq.cn');
      await stat(new URL(card.pathname.slice(1),root));
      assert.equal((html.match(/class="ts-unit"/g)??[]).length,7,file);
      assert.equal((html.match(/data-game="/g)??[]).length,3,file);
      verifyCourseMenu(html,count,file);
      if (!lesson) {
        assert.equal(data.hasPart.length,count,file);
        assert(html.includes('data-mode="catalog"') && html.includes('data-lesson="'+ids[0]+'"'),file);
        continue;
      }
      assert.equal((html.match(/data-choice="right"/g)??[]).length,1,file);
      assert(html.includes('data-choice="wrong"'),file);
      assert.equal(html.includes('data-discards='),lesson.slug==='partials',file);
      const steps = attributes(html.match(/<div class="ts-board"[^>]*>/)?.[0] ?? '')['data-steps'];
      if (lesson.slug!=='partials') {
        assert(steps, file+' lacks a tile exercise');
        const sequence = JSON.parse(steps);
        assert(sequence.length>=2 && ['tile','group'].includes(sequence[0].type),file);
        for (const [i,step] of sequence.entries()) {
          assert(step.prompt && step.reason && step.answer.length,file);
          if (step.options) assert(html.includes('data-pool="'+i+'"'),file);
          if (step.diagram!==sequence[0].diagram) assert(html.includes('data-stage="'+i+'"'),file);
        }
      }
      assert.equal(html.includes('class="ts-counter"'),lesson.slug==='ukeire',file);
      assert.equal(data.name,lesson.copy[key].title,file);
      const body = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/)?.[1];
      assert(body && body.includes('class="ts-quiz"') && /<details>\s*<summary>/.test(body),file);
      assert(body.includes('data-hand="') && body.includes('class="ts-tile"'),file);
      assert(body.includes('class="ts-links"') && lesson.related.every(slug=>slugs.has(slug)),file);
      assert.equal(html.includes('ct=tilesense_web_ja'),key==='ja',file);
      const index = ids.indexOf(lesson.id);
      assert.equal(html.includes('rel="prev"'),index>0,file);
      assert.equal(html.includes('rel="next"'),index<count-1,file);
    }
  }
}
assert.equal(learningPageCount,428);
for (const kind of ['privacy','support']) {
  const html = await readFile(new URL('zh/apps/tilesense/'+kind+'/index.html',root),'utf8');
  for(const id of ['zh','en','ja','zh-hant']) assert(html.includes('id="'+id+'"'),kind+' '+id);
}
const appPageCount = apps.reduce((count, app) => count + Object.keys(app.locales).length * appPageKinds.length, 0);
const bridgePageCount = bridgePairs.length * 2;
assert.equal(htmlFiles.length, 3 + appPageCount + learningPageCount + bridgePageCount, 'Expected two homepages, three pages per app language, the TileSense courses, Dayweave bridge-day pages, and a 404 page.');
for (const pair of bridgePairs) {
  for (const route of pair) {
    const html = await readFile(new URL(route.file, root), 'utf8');
    verifyAlternates(html, route.file, pair);
    assert(html.includes('name="apple-itunes-app" content="app-id=6836203431"'), `${route.file}: missing Smart App Banner meta tag.`);
    assert(html.includes('id6836203431'), `${route.file}: missing Dayweave App Store link.`);
  }
}
for (const app of apps) {
  const appLocales = Object.keys(app.locales);
  for (const [locale, translation] of Object.entries(app.locales)) {
    const prefix = prefixFor(locale);
    const productFile = `${prefix}apps/${app.slug}/index.html`;
    const product = await readFile(new URL(productFile, root), 'utf8');
    const home = locale === 'en' || locale === 'zh' ? await readFile(new URL(`${prefix}index.html`, root), 'utf8') : undefined;
    if (app.slug === 'dayweave') {
      const plannerNav = product.match(/<nav\b[^>]*aria-labelledby="product-planner-label"[^>]*>([\s\S]*?)<\/nav>/)?.[1];
      assert(plannerNav, `${productFile}: missing web planner navigation.`);
      const plannerLinks = [...plannerNav.matchAll(/<a\b[^>]*>/g)].map(([tag]) => {
        const { href, hreflang } = attributes(tag);
        return { href, hreflang };
      });
      const plannerLocale = locale === 'de' ? 'de' : 'en';
      const plannerPath = plannerLocale === 'de' ? '/de/apps/dayweave/brueckentage-' : '/apps/dayweave/bridge-days-';
      assert.deepEqual(plannerLinks, bridgeYears.map((year) => ({
        href: `${base}${plannerPath}${year}/`,
        hreflang: plannerLocale,
      })), `${productFile}: incorrect web planner links.`);
    }
    if (app.slug==='tilesense') verifyCourseMenu(product,34,productFile);
    if (app.status === 'available') {
      const url = translation.storefront?.url ?? app.appStoreUrl;
      const id = storeAppId(app.appStoreUrl);
      assert(id && storeAppId(url) === id, `${productFile}: localized store must point to the same App ID.`);
      assert(product.includes(`href="${url}"`) && product.includes(`"downloadUrl":"${url}"`), `${productFile}: incorrect product or metadata download link.`);
    }
    assert.equal((product.match(/<figure>/g) ?? []).length, app.screenshots.length, `${app.slug}: screenshot count mismatch.`);
    assert(!product.includes('screenshots-hint'), `${app.slug}/${locale}: redundant screenshot instructions must not be rendered.`);
    assert.equal((product.match(/class="screenshot-note"/g) ?? []).length, translation.screenshotNote ? 1 : 0, `${app.slug}/${locale}: only app-specific screenshot notices should be rendered.`);
    assert(!home?.includes('class="preview-note"'), `${locale}: homepage screenshots must not repeat the app tagline.`);
    for (const shot of app.screenshots) {
      const source = typeof shot.src === 'string' ? shot.src : shot.src[locale] ?? shot.src.en;
      assert(product.includes(`src="${base}${source}"`), `${app.slug}/${locale}: localized screenshot missing: ${source}`);
      assert(product.includes(`href="${base}${source}"`), `${app.slug}/${locale}: full-size screenshot link missing: ${source}`);
      if (typeof shot.src !== 'string') {
        for (const otherSource of Object.values(shot.src)) {
          if (otherSource !== source) assert(!product.includes(`src="${base}${otherSource}"`), `${app.slug}/${locale}: screenshot from the wrong language.`);
        }
      }
    }
    for (const kind of appPageKinds) {
      const suffix = kind === 'overview' ? '' : `${kind}/`;
      const file = `${prefix}apps/${app.slug}/${suffix}index.html`;
      const content = kind === 'overview' ? product : await readFile(new URL(file, root), 'utf8');
      const routes = appLocales.map((language) => {
        const path = `${prefixFor(language)}apps/${app.slug}/${suffix}`;
        return { locale: languageTags[language], path: `${base}/${path}`, file: `${path}index.html` };
      });
      if (app.slug !== 'tilesense' || kind !== 'privacy') verifyAlternates(content, file, routes);
      if (kind === 'overview') continue;
      assert(content.includes(publicEmail), `${app.slug}/${kind}: public contact missing.`);
      if (kind === 'privacy') assert(content.includes('<time datetime='), `${app.slug}: policy effective date missing.`);
      if (app.slug === 'mapleoath' && kind === 'privacy') {
        assert(content.includes('<time datetime="2026-11-15"'), 'MapleOath policies must preserve the supplied update date.');
        assert.equal((content.match(/<h2(?:\s|>)/g) ?? []).length, 7, 'MapleOath policy must preserve all seven supplied sections.');
        const article = content.match(/<article\b[^>]*>([\s\S]*?)<\/article>/)?.[1];
        assert(article?.includes(`mailto:${publicEmail}`), 'MapleOath policy body must include the support email.');
        assert(!/to be added|发布前补上/.test(content), 'MapleOath policy must not contain the draft contact placeholder.');
      }
    }
  }
}

const policyDates = new Set();
for (const route of policyRoutes) {
  const html = await readFile(new URL(route.file, root), 'utf8');
  verifyAlternates(html, route.file, policyRoutes);
  assert.equal((html.match(/<h2(?:\s|>)/g) ?? []).length, 8, `${route.file}: expected eight policy sections.`);
  const article = html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/)?.[1];
  assert(article?.includes(publicEmail), `${route.file}: policy body must include the public contact email.`);
  const date = html.match(/<time\s+datetime="([^"]+)"/)?.[1];
  assert(date, `${route.file}: policy effective date missing.`);
  policyDates.add(date);
}
assert.deepEqual([...policyDates], ['2026-11-03'], 'TileSense policies must share the agreed effective date.');
for (const prefix of ['', 'zh/']) {
  const home = await readFile(new URL(`${prefix}index.html`, root), 'utf8');
  const footer = home.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)?.[1];
  assert(footer?.includes(`href="mailto:${publicEmail}`), `${prefix || 'en/'} homepage: footer support email missing.`);
  assert(home.includes('id="about"') && home.includes('id="apps"'), 'Both studio navigation destinations must exist.');
  assert(!/\b(?:games?|puzzles?)\b|游戏|弹球/i.test(home), 'Homepage copy and metadata must describe the tool catalog.');
  assert(footer?.includes('href="https://beian.miit.gov.cn/"') && footer.includes('闽ICP备2025110219号-2'), `${prefix || 'en/'} homepage: required ICP filing link missing.`);
  assert(home.includes(`href="${base}/${prefix}apps/tilesense/privacy/"`), `${prefix || 'en/'} homepage: TileSense policy entry missing.`);
  const standaloneCards = [...home.matchAll(/<article class="policy-card">([\s\S]*?)<\/article>/g)];
  assert(!standaloneCards.some((match) => match[1].includes('/apps/tilesense/')), `${prefix || 'en/'} homepage: TileSense must use the shared app card instead of a standalone policy card.`);
  const cards = [...home.matchAll(/<article\b([^>]*)>([\s\S]*?)<\/article>/g)].map((m) => ({ attrs: attributes(m[1]), body: m[2] })).filter((c) => c.attrs['data-app']);
  assert.deepEqual(cards.map((c) => c.attrs['data-app']).sort(), catalogApps.map((app) => app.slug).sort(), 'Only catalog products should have cards.');
  const featured = catalogApps.find((app) => app.featured);
  assert.deepEqual(cards.filter((c) => c.attrs.class.split(' ').includes('featured-card')).map((c) => c.attrs['data-app']), featured ? [featured.slug] : []);
  for (const app of apps) {
    const href = `${base}/${prefix}apps/${app.slug}/`;
    if (!catalogApps.includes(app)) {
      assert(!home.includes(href) && !home.includes(`/images/${app.slug}/`), `${app.slug}: hidden product promoted on homepage.`);
      continue;
    }
    const card = cards.find((c) => c.attrs['data-app'] === app.slug);
    assert(card.body.includes(`href="${href}"`) && card.body.includes(`data-status="${app.status}"`), `${app.slug}: missing details or release status.`);
    const locale = prefix ? 'zh' : 'en';
    const selectedShots = app.screenshots.filter((shot) => shot.showcase);
    const showcase = selectedShots.length ? selectedShots : app.screenshots.slice(0, 2);
    const expectedImages = showcase.map((shot) => {
      const source = (shot.excerpt ?? shot).src;
      return base + (typeof source === 'string' ? source : source[locale] ?? source.en);
    });
    const previewImages = [...card.body.matchAll(/<img\b[^>]*>/g)]
      .map(([tag]) => attributes(tag))
      .filter((img) => img.class === 'preview-piece')
      .map((img) => img.src);
    assert.deepEqual(previewImages, expectedImages, `${app.slug}/${locale}: incorrect showcase images or order.`);
    const storeLinks = [...card.body.matchAll(/href="(https:\/\/apps\.apple\.com\/[^"]+)"/g)].map((m) => m[1]);
    const storeUrl = app.locales[locale].storefront?.url ?? app.appStoreUrl;
    assert.deepEqual(storeLinks, app.status === 'available' ? [storeUrl] : [], `${app.slug}: incorrect download action.`);
    for (const kind of ['privacy', 'support']) assert(footer.includes(`href="${href}${kind}/"`), `${app.slug}: footer ${kind} link missing.`);
  }
  const product = await readFile(new URL(`${prefix}apps/tilesense/index.html`, root), 'utf8');
  assert(product.includes('class="ts-hero"') && product.includes('class="product-story prose"') && product.includes('learn/riichi/partials/'), 'TileSense learning entry points missing.');
  assert.equal((product.match(/<figure>/g) ?? []).length, apps.find((app) => app.slug === 'tilesense').screenshots.length, 'TileSense must show its actual screenshots.');
  assert(product.includes(`href="${base}/${prefix}apps/tilesense/support/"`), 'TileSense product page: support link missing.');
}
const japanesePolicy = await readFile(new URL('ja/apps/tilesense/privacy/index.html', root), 'utf8');
assert(japanesePolicy.includes(`href="${base}/ja/apps/tilesense/"`), 'Japanese policy must link back to the Japanese product page.');

if (process.env.SITE_ORIGIN) {
  const publicOrigin = new URL(process.env.SITE_ORIGIN);
  const checkPaths = [...htmlFiles.filter((file) => file !== '404.html').map((file) => file === 'index.html' ? '/' : `/${file.slice(0, -10)}`), '/sitemap.xml', '/robots.txt'];
  for (const path of checkPaths) {
    const url = new URL(`${base}${path}`, publicOrigin);
    const response = await fetch(url);
    assert(response.ok, `${url.href}: HTTP ${response.status}`);
    const content = await response.text();
    if (!path.endsWith('.xml') && !path.endsWith('.txt')) {
      const localHtml = await readFile(new URL(`${path.slice(1)}index.html`, root), 'utf8');
      const expectedTitle = localHtml.match(/<title>[^<]+<\/title>/)?.[0];
      assert(expectedTitle && content.includes(expectedTitle), `${url.href}: unexpected deployment page title.`);
      verifyScripts(content, url.href);
    }
    console.log(`HTTP ${response.status} ${url.href}`);
  }
}
console.log(`Verified ${htmlFiles.length} HTML pages, ${checkedLinks} local links/assets, canonical URLs, language alternates, policy contacts, dates, bridge-day pages, and sitemap.`);
