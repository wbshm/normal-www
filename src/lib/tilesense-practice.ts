import choices from '../data/tilesense-choices.json';
import discards from '../data/tilesense-discards.json';
import drills from '../data/tilesense-drills.json';
import labels from '../data/tilesense-practice.json';
import { tileGroups, tileName, words, type Language } from './tilesense';

export const ui = labels;

// Each row contains the solution first, then distractors. Keep order stable across translations.
export function options(id: string, lang: Language) {
  const row = choices[id as keyof typeof choices];
  if (!row || row.length < 2 || new Set(row).size !== row.length) throw new Error('Invalid quiz: '+id);
  const entries = row.map((code,i) => {
    const hand = /^(?:[1-9]+[mpsz] ?)+$/.test(code) ? code : undefined;
    const label = labels[lang][code as keyof typeof labels.en] ?? code;
    if (!hand && !/^[+−0-9 →]+$/.test(code) && !(code in labels[lang])) throw new Error('Missing choice '+code);
    return { hand, label, correct:i===0 };
  });
  if (row.includes('yes') && row.includes('no')) return entries.sort((a,b)=>Number(b.label===labels[lang].yes)-Number(a.label===labels[lang].yes));
  const offset = [...id].reduce((sum,c)=>sum+c.charCodeAt(0),0) % entries.length;
  return [...entries.slice(offset), ...entries.slice(0,offset)];
}

// This small table applies only to the two fixed partials examples, with no other exposed tiles.
// The discarded copy remains visible, so use the original hand to count unseen copies.
export function outcomes(hand: string, lang: Language) {
  const t = words[lang], x = ui[lang];
  const tiles = tileGroups(hand).flat();
  return Object.fromEntries([...new Set(tiles)].map(code => {
    const [shanten, draws] = discards[code as keyof typeof discards];
    const remaining = String(draws).split(' ').map(key=>({
      name:tileName(key,lang), count:4-tiles.filter(v=>v===key).length
    }));
    const total = remaining.reduce((sum,d)=>sum+d.count,0);
    return [code, {
      stats:[t.cut+' '+tileName(code,lang),t.distance+' '+shanten,t.count+' '+total].join(' · '),
      draws:remaining.map(d=>d.name+' × '+d.count).join('  /  '),
      reason:shanten!==1 ? x.back : total===16 ? x.best : x.narrow
    }];
  }));
}

// A route may add a fixed set to the shared diagram. Match by tile code, never by index.
export function sequence(id:string, hand:string, lang:Language) {
  const steps = drills[id as keyof typeof drills];
  if (!steps?.length) throw new Error('Missing board activity: '+id);
  const t = ui[lang];
  const kinds = {
    tile: [t.onBoard,t.wrongTile], group: [t.inGroups,t.wrongGroup],
    draw: [t.newDraw,t.wrongTile], number: [t.compute,t.wrongNumber]
  };
  return steps.map((step,i) => {
    const {type,answer,copy} = step;
    const options = 'choices' in step ? step.choices : undefined;
    const edits:Record<string,string> = 'replace' in step ? step.replace ?? {} : {};
    const diagram = hand.split(' ').map(g=>edits[g] ?? g).filter(Boolean).join(' ');
    const available = type==='tile' ? tileGroups(diagram).flat() : type==='group' ? diagram.split(' ') : options;
    if (!(type in kinds) || !available || !answer.length || new Set(answer).size!==answer.length ||
        answer.some(code=>!available.includes(code)) || !copy[lang]?.prompt || !copy[lang]?.reason ||
        (i===0 && options) || (options && new Set(options).size!==options.length)) {
      throw new Error('Invalid board activity: '+id+' / '+i);
    }
    const [label,miss] = kinds[type as keyof typeof kinds];
    return {type,answer,options,label,miss,diagram,...copy[lang]};
  });
}
