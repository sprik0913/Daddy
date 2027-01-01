#!/usr/bin/env python3
"""Compile content/timeline/timeline.txt into data/timeline.json: the Adam-to-Joseph genealogy (years after
creation, computed from the ages in Genesis 5 and 11) and the lanes of the Abraham-to-today chart.
Every reference is validated against the bundled WEB."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_study as S

gen, facts, lanes, items, wfacts, nations, pics, cards, cain = [], [], [], [], [], [], [], [], []
yr_any = lambda v: ('A', int(v[1:])) if v.startswith('A') else (None, int(v))
born = {}
yr = lambda v: (int(v.lstrip('~')), v.startswith('~'))
for n, raw in enumerate(open(os.path.join(S.ROOT, 'content/timeline/timeline.txt'), encoding='utf-8'), 1):
    line = raw.rstrip('\n'); where = f'timeline.txt:{n}'
    if not line.strip() or line.startswith('#'): continue
    kind, _, rest = line.partition(':'); parts = [x.strip() for x in rest.split('|')]
    if kind == 'gen':
        name, father, age, life, refs, note = (parts + [''] * 6)[:6]
        if father != '-' and father not in born: S.problems.append(f'{where}: father {father} not defined yet'); continue
        b = 0 if father == '-' else born[father] + int(age); born[name] = b
        gen.append({'n': name, 'f': None if father == '-' else father, 'b': b, 'd': b + int(life), 'life': int(life), 'refs': S.refs(refs, where, text=False), 'note': note})
    elif kind == 'fact':
        text, refs = (parts + [''])[:2]; facts.append({'t': text, 'refs': S.refs(refs, where, text=False)})
    elif kind == 'lane':
        lanes.append({'id': parts[0], 't': parts[1]})
    elif kind == 'item':
        lane, a, b, title, note, refs, *extra = parts + ['']
        if lane not in {l['id'] for l in lanes}: S.problems.append(f'{where}: unknown lane {lane}'); continue
        (s, ap), (e, _) = yr(a), yr(b)
        if e < s: S.problems.append(f'{where}: ends before it starts')
        it = {'l': lane, 's': s, 'e': e, 't': title, 'note': note, 'refs': S.refs(refs, where, text=False)}
        if ap: it['ap'] = 1
        for x in extra:
            if x in ('good', 'evil'): it['j'] = x
            elif x.startswith('ic='): it['ic'] = x[3:]
            elif x: S.problems.append(f'{where}: unknown extra {x}')
        items.append(it)
    elif kind == 'wfact':
        y, text, refs = (parts + ['', ''])[:3]; a, v = yr_any(y); f = {'y': v, 't': text, 'refs': S.refs(refs, where, text=False)}
        if a: f['am'] = 1
        wfacts.append(f)
    elif kind == 'nation':
        nations.append({'id': parts[0], 't': parts[1], 'c': parts[2], 'segs': []})
    elif kind == 'seg':
        n, a, b, name, note = (parts + [''] * 5)[:5]; nat = next((x for x in nations if x['id'] == n), None)
        if not nat: S.problems.append(f'{where}: unknown nation {n}'); continue
        if int(b) < int(a): S.problems.append(f'{where}: ends before it starts')
        nat['segs'].append({'s': int(a), 'e': int(b), 't': name, 'note': note})
    elif kind == 'pic':
        y, pic, cap, refs = (parts + [''] * 4)[:4]; a, v = yr_any(y); p = {'y': v, 'p': pic, 't': cap, 'refs': S.refs(refs, where, text=False)}
        if a: p['am'] = 1
        pics.append(p)
    elif kind == 'card':
        y, title, text, refs = (parts + [''] * 4)[:4]; a, v = yr_any(y); c = {'y': v, 't': title, 'x': text, 'refs': S.refs(refs, where, text=False)}
        if a: c['am'] = 1
        cards.append(c)
    elif kind == 'cain':
        n, f, note, refs = (parts + [''] * 4)[:4]; cain.append({'n': n, 'f': f, 'note': note, 'refs': S.refs(refs, where, text=False)})
    else: S.problems.append(f'{where}: unknown line')
if S.problems:
    print('\n'.join(S.problems)); sys.exit(1)
json.dump({'draft': True, 'gen': gen, 'facts': facts, 'lanes': lanes, 'items': items, 'wfacts': wfacts, 'nations': nations, 'pics': pics, 'cards': cards, 'cain': cain, 'abraham': {'am': born['Abraham'], 'bc': -2166}}, open(os.path.join(S.ROOT, 'data/timeline.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'timeline.json: {len(gen)} generations (Adam to Joseph, {gen[-1]["d"]} years), {len(items)} items in {len(lanes)} lanes')
