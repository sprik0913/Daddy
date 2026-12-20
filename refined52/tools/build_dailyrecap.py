#!/usr/bin/env python3
"""Compile content/recap/*.txt (Daily Recap, one entry per chapter) and content/recap/days/*.txt (one recap for
a whole day's reading, keyed by the reading exactly as written in data/plans.json) into data/dailyrecap.json.
Two formats: the original (story, god, jesus, takeaway, ask) and the deep format (story, thread, god, jesus,
real, line, ask, do). Validates each chapter, each cross-reference in "thread" against the WEB, duplicates
and completeness."""
import glob, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_study as S
W = S.WEB
plans = json.load(open(os.path.join(S.ROOT, 'data/plans.json'), encoding='utf-8'))
READS = {w[d] for k in plans for w in plans[k] for d in ('sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday')}

def chapter_key(key, where):
    u, _, c = key.partition('.')
    if u not in W or not c.isdigit() or int(c) > len(W[u]): S.problems.append(f'{where} no such chapter {key}')

def day_key(key, where):
    if key not in READS: S.problems.append(f'{where} "{key}" is not a reading in plans.json')

def parse(pattern, check):
    out, cur = {}, None
    for path in sorted(glob.glob(os.path.join(S.ROOT, pattern))):
        for n, raw in enumerate(open(path, encoding='utf-8'), 1):
            line = raw.rstrip('\n'); where = f'{os.path.basename(path)}:{n}'
            if not line.strip() or (line.startswith('#') and not line.startswith('## ')): continue
            if line.startswith('## '):
                key = line[3:].strip(); check(key, where)
                if key in out: S.problems.append(f'{where} {key} written twice')
                cur = out.setdefault(key, {}); continue
            k, _, v = line.partition(':'); k = k.strip(); v = v.strip()
            if cur is None: S.problems.append(f'{where} field before entry'); continue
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
    return out

out = parse('content/recap/*.txt', chapter_key)
days = parse('content/recap/days/*.txt', day_key)
if S.problems: print('\n'.join(S.problems)); sys.exit(1)
json.dump({'draft': True, 'chapters': out, 'days': days}, open(os.path.join(S.ROOT, 'data/dailyrecap.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
deepN = sum(1 for v in out.values() if 'real' in v)
print(f'dailyrecap.json: {len(out)} of 1189 chapters ({deepN} in the deep format), {len(days)} whole-day recaps')
