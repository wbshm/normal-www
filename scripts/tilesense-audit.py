"""Optional offline release check. Build and CI never need a checkout of the iOS app."""
import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONTENT = ROOT / 'src/content/tilesense'


def load(path):
    return json.loads(path.read_text())


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('ma', type=Path, help='Ma checkout with fresh product docs')
    args = parser.parse_args()
    sys.path.insert(0, str(args.ma / 'reference'))
    import mahjong_ref as ref

    catalog = load(args.ma / 'docs/product/catalog.json')
    curriculum = load(ROOT / 'src/data/tilesense-courses.json')
    assert catalog['snapshot']['source_digest'] == curriculum['digest'], 'Review App snapshot changes'
    assert curriculum['routes'] == catalog['routes']
    assert curriculum['version'] == catalog['snapshot']['version']
    lesson_titles = dict(re.findall(r'CourseLesson\(id: "([^"]+)", title: "([^"]+)"',
                                    (args.ma / 'TileSense/Learn/LearnView.swift').read_text()))
    messages = load(args.ma / 'TileSense/Localizable.xcstrings')['strings']
    articles = {p.stem: load(p) for p in CONTENT.glob('*.json')}
    assert set(articles) == set(curriculum['lessons'])
    for key, item in curriculum['lessons'].items():
        source = catalog['lessons'][key]
        assert (source['unit'], source['free']) == (item['unit'], item['free']), key
        assert key == articles[key]['id']
        for lang, code in [('zh','zh-Hans'),('zh-tw','zh-Hant'),('ja','ja'),('en','en')]:
            title = lesson_titles[key]
            entry = messages.get(title, {}).get('localizations', {}).get(code)
            assert item['names'][lang] == (entry['stringUnit']['value'] if entry else title), key

    activities = load(ROOT / 'src/data/tilesense-drills.json')
    assert set(activities) == set(articles) - {'efficiency.partials', 'taiwan.partials'}

    # Check original web examples. Discard results include the just-discarded tile as visible.
    for game, ids in curriculum['routes'].items():
        mcr = game == 'mcr'
        tw = game == 'taiwan'
        rules = ref.Rules(seven_pairs_allow_quads=mcr, honors_and_knitted=mcr,
                          knitted_straight=mcr, seven_pairs_triplet=tw)

        def diagram(key):
            article = articles[key]
            hand = article.get('taiwanDiagram',article['diagram']) if tw else article['diagram']
            return ref.parse(hand.replace(' ',''))

        def discards(key, seen=''):
            return {ref.tile_name(o.discard): (o.shanten, o.ukeire.total)
                    for o in ref.analyze_discards(diagram(key),rules,ref.parse(seen))}

        def draws(key, seen=''):
            result = ref.ukeire(diagram(key),rules,ref.parse(seen))
            return {ref.tile_name(t): n for t,n in result.remaining.items() if n}

        def check_activity(key):
            # An edit describes the entire step relative to the original pictured groups.
            source = articles[key]
            hand = source.get('taiwanDiagram',source['diagram']) if tw else source['diagram']
            for i, step in enumerate(activities.get(key, [])):
                edits = step.get('replace', {})
                assert set(edits).issubset(hand.split()), (game,key,i)
                stage = ref.parse(''.join(edits.get(g,g) for g in hand.split()))
                assert max(stage) <= 4, (game,key,i)
                assert all(t['prompt'] and t['reason'] for t in step['copy'].values())
                if step['type'] == 'draw' and key in (
                        'basics.flow','efficiency.shanten','taiwan.shanten','efficiency.ukeire',
                        'taiwan.ukeire','efficiency.complex','taiwan.complex','efficiency.test',
                        'advanced.iishanten','riichi.furiten','rules.pairs','taiwan.firstwin'):
                    if key=='efficiency.shanten':
                        assert sum(stage)==13
                    if key=='efficiency.complex':
                        # Local five-tile shape. Fix the pair so both groups must form sets.
                        stage = ref.parse('23456s55z')
                        assert hand=='23456s'
                    assert sum(stage)%3==1,(game,key,i)
                    result = ref.ukeire(stage,rules)
                    assert {ref.tile_name(t) for t in result.tiles} == set(step['answer']), (game,key,i)
                if key in ('calls.when','taiwan.calls') and i == 1:
                    assert sum(stage) == (17 if tw else 14)
                    stage[ref.parse('4z').index(1)] -= 1
                    assert {ref.tile_name(t) for t in ref.ukeire(stage,rules).tiles} == {'2s','5s'}
                if key=='riichi.pairs' and i==1:
                    assert sum(stage)==14 and sum(n>0 for n in stage)==6
                if key=='taiwan.flow' and i==1:
                    assert sum(stage)==17

        for key in ids:
            check_activity(key)
            tiles = diagram(key)
            assert max(tiles) <= 4
            if key != 'basics.tiles' and sum(tiles) >= 13:
                assert sum(tiles) in ((16,17) if tw else (13,14)), (game,key)
            if key in ('riichi.scoring','riichi.yaku','mcr.knitted','mcr.patterns',
                       'mcr.combo','rules.guobiao','taiwan.tai','taiwan.ligu'):
                assert ref.is_complete(tiles,rules), key
            if game != 'riichi' and key in curriculum['routes']['riichi']:
                for copy in articles[key]['copy'].values():
                    assert copy['notes'].get(game), (key,game)
        prefix = 'taiwan.' if tw else 'efficiency.'
        partials = discards(prefix+'partials')
        # Verify every selectable discard on the web board, including the Taiwan extra set.
        table = load(ROOT / 'src/data/tilesense-discards.json')
        tiles = diagram(prefix+'partials')
        for option in ref.analyze_discards(tiles,rules):
            cut = ref.tile_name(option.discard)
            shanten, names = table[cut]
            assert shanten == option.shanten, (game,cut)
            actual = {ref.tile_name(i):n for i,n in option.ukeire.remaining.items() if n}
            shown = {ref.tile_name(i):4-tiles[i] for i in range(len(tiles)) if ref.tile_name(i) in names.split()}
            assert actual == shown and len(actual) == len(names.split()), (game,cut)
        assert partials['1p'] == partials['2p'] == (1,16)
        assert partials['6p'] == (1,12)
        assert discards(prefix+'partials','555p')['1p'] == (1,13)
        assert discards(prefix+'partials','8888p')['1p'] == (1,12)
        assert draws(prefix+'ukeire','114s') == {'1s':2,'4s':3}
        assert draws(prefix+'ukeire','1144s') == {'1s':2,'4s':2}
        assert draws('advanced.iishanten') == {'2p':4,'5p':4,'7s':4}
        assert draws('advanced.test','22255p') == {'2p':1,'5p':2,'7s':4}
        assert sum(draws('efficiency.test','11s').values()) == 14
        assert discards('calls.after')['1z'] == (0,8)
        if tw:
            assert discards('taiwan.firstwin')['1z'] == (0,4)
            assert discards('taiwan.melds')['4z'] == (0,7)
            assert draws('taiwan.complex','447s') == {'1s':4,'4s':1,'7s':3}
        elif mcr:
            assert len(draws('rules.pairs')) == 13
        else:
            assert draws('riichi.furiten') == {'3s':4,'6s':4}
            assert draws('riichi.pairs') == {'5z':3}
    assert 30*2**4 == 480
    assert [(480*m+99)//100*100 for m in (4,6)] == [2000,2900]
    assert [4000*20//100-6000*p//100 for p in (10,15)] == [200,-100]
    assert [5000*p//100-8000*8//100 for p in (10,15)] == [-140,110]
    assert [30+n*10 for n in (1,4)] == [40,70]
    print('Verified curriculum, localized map names, app access, diagrams and worked examples.')


if __name__ == '__main__':
    main()
