import { z } from 'astro/zod';
import map from '../data/tilesense-courses.json';
import labels from '../data/tilesense-ui.json';
import { pagePath, withBase } from './urls';

export const languages = ['en', 'zh', 'ja', 'zh-tw'] as const;
export const games = ['riichi', 'mcr', 'taiwan'] as const;
export const units = ['basics', 'efficiency', 'advanced', 'defense', 'push', 'calls', 'rules'] as const;
export type Language = (typeof languages)[number];
export type Game = (typeof games)[number];
export type Unit = (typeof units)[number];
export const words = labels;
export const host = 'https://wangrq.cn';
export const heroHand = '123m 789m 12p 67p 34s 55z';
const text = z.string().trim().min(1);
const article = z.object({
  title: text, lead: text, principles: z.array(text).min(1), walkthrough: text,
  pitfall: text, question: text, answer: text,
  notes: z.partialRecord(z.enum(games), text)
});
const topic = z.object({
  id: text, slug: z.string().regex(/^[a-z0-9-]+$/), updated: z.iso.date(),
  diagram: text, taiwanDiagram: text.optional(), related: z.array(text),
  copy: z.record(z.enum(languages), article)
});
const topics = Object.values(import.meta.glob('../content/tilesense/*.json', {eager:true,import:'default'}))
  .map(value => topic.parse(value));
export const routes = Object.fromEntries(games.map(game => {
  const lessons = map.routes[game].map((id,index) => {
    const entry = map.lessons[id as keyof typeof map.lessons];
    const lesson = topics.find(x => x.id === id);
    if (!lesson) throw new Error('Missing TileSense lesson '+id);
    return {...lesson, ...entry, unit:z.enum(units).parse(entry.unit), number:index+1,
      diagram:game === 'taiwan' ? lesson.taiwanDiagram ?? lesson.diagram : lesson.diagram};
  });
  if (new Set(lessons.map(l=>l.slug)).size !== lessons.length) throw new Error('Duplicate slug in '+game);
  return [game, lessons] as const;
})) as Record<Game, (z.infer<typeof topic> & {unit:Unit;number:number;free:boolean;names:Record<Language,string>})[]>;
export type Lesson = (typeof routes)[Game][number];
export function path(lang: Language,game:Game,lesson?:Lesson) {
  return pagePath(lang,'tilesense')+'learn/'+game+'/'+(lesson ? lesson.slug+'/' : '');
}
export function link(lang:Language,game:Game,lesson?:Lesson) {
  return withBase(path(lang,game,lesson));
}
export function level(lang: Language, unit: Unit) {
  const t=words[lang];
  return unit==='basics' ? t.beginner : unit==='efficiency' ? t.mid : t.advancedLevel;
}
export function numbered(n:number) {return n.toString().padStart(2,'0')}
export function ruleIntro(lang:Language,game:Game) {
  const t=words[lang];
  return {riichi:t.aboutRiichi,mcr:t.aboutMcr,taiwan:t.aboutTaiwan}[game];
}
export function tileGroups(hand:string) {
  return hand.split(' ').map(group => {
    if(!/^(?:[1-9]+[mps]|[1-7]+z)$/.test(group)) throw new Error('Invalid tile notation: '+hand);
    return group.slice(0,-1).split('').map(digit=>digit+group.slice(-1));
  });
}
export function tileName(code:string,lang:Language) {
  const i=Number(code[0])-1;
  const suit='mps'.indexOf(code[1]);
  if(suit<0) return {
    en:['East','South','West','North','White dragon','Green dragon','Red dragon'],
    ja:['東','南','西','北','白','發','中'],zh:['东','南','西','北','白','发','中'],
    'zh-tw':['東','南','西','北','白','發','中']
  }[lang][i];
  if(lang==='en') return code[0]+' '+['characters','dots','bamboo'][suit];
  return (lang==='ja'?code[0]:'一二三四五六七八九'[i])+({zh:'万筒条',ja:'萬筒索','zh-tw':'萬筒條'}[lang][suit]);
}
