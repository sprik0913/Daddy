#!/usr/bin/env python3
"""Compile content/devo/*.txt (the daily devotional, one per plan reading) into data/devo.json.
Each entry is keyed by the reading exactly as written in data/plans.json, so it works in any plan that has
that reading. The key verse is validated against the WEB and its WEB text attached for offline use; the app
shows it in the man's chosen translation when online."""
import glob, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_study as S
plans = json.load(open(os.path.join(S.ROOT, 'data/plans.json'), encoding='utf-8'))
READS = {w[d] for k in plans for w in plans[k] for d in ('sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday')}
out, cur = {}, None
for path in sorted(glob.glob(os.path.join(S.ROOT, 'content/devo/*.txt'))):
    for n, raw in enumerate(open(path, encoding='utf-8'), 1):
        line = raw.rstrip('\n'); where = f'{os.path.basename(path)}:{n}'
        if not line.strip() or (line.startswith('#') and not line.startswith('## ')): continue
        if line.startswith('## '):
            key = line[3:].strip()
            if key not in READS: S.problems.append(f'{where}: "{key}" is not a reading in plans.json')
            if key in out: S.problems.append(f'{where}: {key} written twice')
            cur = out.setdefault(key, {'p': []}); continue
        k, _, v = line.partition(':'); k = k.strip(); v = v.strip()
        if cur is None: S.problems.append(f'{where}: field before entry'); continue
        if k == 'verse':
            r = S.ref(v, where)
            if r: cur['verse'] = r
        elif k == 'p': cur['p'].append(v)
        elif k in ('title', 'prayer', 'issue'): cur[k] = v
        elif k == 'kind': cur['fight'] = v == 'fight'
        elif k == 'help': cur['help'] = v == 'yes'
        elif k == 'out': cur['out'] = [x.strip() for x in v.split('||') if x.strip()]
        else: S.problems.append(f'{where}: unknown field {k!r}')
for key, e in out.items():
    for f in ('title', 'verse', 'prayer', 'issue', 'out'):
        if not e.get(f): S.problems.append(f'{key}: missing {f}')
    if len(e['p']) < 2: S.problems.append(f'{key}: needs at least 2 paragraphs')
if S.problems:
    print('\n'.join(S.problems)); sys.exit(1)
json.dump({'draft': True, 'days': out}, open(os.path.join(S.ROOT, 'data/devo.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
words = sum(len(' '.join(e['p']).split()) for e in out.values())
print(f'devo.json: {len(out)} devotionals ({sum(1 for e in out.values() if e.get("fight"))} name a specific fight), about {words // max(1, len(out))} words each')
