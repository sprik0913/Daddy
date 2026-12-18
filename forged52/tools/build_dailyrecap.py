#!/usr/bin/env python3
"""Compile content/recap/*.txt (Daily Recap, one entry per chapter) into data/dailyrecap.json.
Two formats: the original (story, god, jesus, takeaway, ask) and the deep format (story, thread, god, jesus,
real, line, ask, do). Validates each chapter, each cross-reference in "thread" against the WEB, duplicates
and completeness."""
import glob, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_study as S
W = S.WEB
out, cur = {}, None
for path in sorted(glob.glob(os.path.join(S.ROOT, 'content/recap/*.txt'))):
    for n, raw in enumerate(open(path, encoding='utf-8'), 1):
        line = raw.rstrip('\n'); where = f'{os.path.basename(path)}:{n}'
        if not line.strip() or (line.startswith('#') and not line.startswith('## ')): continue
        if line.startswith('## '):
            key = line[3:].strip(); u, _, c = key.partition('.')
            if u not in W or not c.isdigit() or int(c) > len(W[u]): S.problems.append(f'{where} no such chapter {key}')
            if key in out: S.problems.append(f'{where} {key} written twice')
            cur = out.setdefault(key, {}); continue
        k, _, v = line.partition(':'); k = k.strip(); v = v.strip()
        if cur is None: S.problems.append(f'{where} field before chapter'); continue
        if k == 'thread':
            items = []
            for part in v.split('||'):
                ref, _, why = part.strip().partition(' — ')
                r = S.ref(ref.strip(), f'{where} thread')
                if r and why.strip(): items.append({'u': r['u'], 'c': r['c'], 'a': r['a'], 'label': r['label'], 'why': why.strip()})
                elif r: S.problems.append(f'{where} thread entry needs " — why": {part.strip()[:40]}')
            cur['thread'] = items
        elif k == 'ask': cur['ask'] = [x.strip() for x in v.split('||') if x.strip()]
        elif k in ('story', 'god', 'jesus', 'takeaway', 'real', 'line', 'do'): cur[k] = v
        else: S.problems.append(f'{where} unexpected field {k!r}')
for k, v in out.items():
    deep = 'real' in v or 'thread' in v
    need = ['story', 'thread', 'god', 'jesus', 'real', 'line', 'ask', 'do'] if deep else ['story', 'god', 'jesus', 'takeaway', 'ask']
    for f in need:
        if not v.get(f): S.problems.append(f'{k}: missing {f}')
    if not deep: v['line'] = v.pop('takeaway', '')
if S.problems: print('\n'.join(S.problems)); sys.exit(1)
json.dump({'draft': True, 'chapters': out}, open(os.path.join(S.ROOT, 'data/dailyrecap.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
deepN = sum(1 for v in out.values() if 'real' in v)
print(f'dailyrecap.json: {len(out)} of 1189 chapters ({deepN} in the deep format)')
