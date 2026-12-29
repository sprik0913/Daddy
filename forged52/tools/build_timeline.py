#!/usr/bin/env python3
"""Compile content/timeline/timeline.txt into data/timeline.json: the Adam-to-Joseph genealogy (years after
creation, computed from the ages in Genesis 5 and 11) and the lanes of the Abraham-to-today chart.
Every reference is validated against the bundled WEB."""
import json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_study as S

gen, facts, lanes, items, wfacts = [], [], [], [], []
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
        y, text, refs = (parts + ['', ''])[:3]; wfacts.append({'y': int(y), 't': text, 'refs': S.refs(refs, where, text=False)})
    else: S.problems.append(f'{where}: unknown line')
if S.problems:
    print('\n'.join(S.problems)); sys.exit(1)
json.dump({'draft': True, 'gen': gen, 'facts': facts, 'lanes': lanes, 'items': items, 'wfacts': wfacts}, open(os.path.join(S.ROOT, 'data/timeline.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'timeline.json: {len(gen)} generations (Adam to Joseph, {gen[-1]["d"]} years), {len(items)} items in {len(lanes)} lanes')
