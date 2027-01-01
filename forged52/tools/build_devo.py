#!/usr/bin/env python3
"""Compile content/devo/*.txt (the daily devotional, one per plan reading) into data/devo.json.
Each entry is keyed by the reading exactly as written in data/plans.json, so it works in any plan that has
that reading. The key verse is validated against the WEB and its WEB text attached for offline use; the app
shows it in the man's chosen translation when online.

Every entry names one of the 50 foundational topics (content/devo/topics.txt). The build keeps the rotation
honest: no topic past 8 in a plan, no key verse reused within a topic, and a coverage report in
docs/DEVO-TOPICS.md showing which topics are thin so the next batch can pick them."""
import glob, json, os, sys
from collections import defaultdict
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_study as S
DAYS = ('sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday')
plans = json.load(open(os.path.join(S.ROOT, 'data/plans.json'), encoding='utf-8'))
WHERE = defaultdict(list)   # reading -> [(plan, day)]
for k in plans:
    for w in plans[k]:
        for i, d in enumerate(DAYS): WHERE[w[d]].append((k, (w['week'] - 1) * 7 + i + 1))

TOPICS = {}
for n, raw in enumerate(open(os.path.join(S.ROOT, 'content/devo/topics.txt'), encoding='utf-8'), 1):
    if not raw.strip() or raw.startswith('#'): continue
    num, sec, name, why = [x.strip() for x in raw.split('|')]
    TOPICS[int(num)] = {'s': sec, 'n': name, 'w': why}

out, cur = {}, None
for path in sorted(glob.glob(os.path.join(S.ROOT, 'content/devo/batch*.txt'))):
    for n, raw in enumerate(open(path, encoding='utf-8'), 1):
        line = raw.rstrip('\n'); where = f'{os.path.basename(path)}:{n}'
        if not line.strip() or (line.startswith('#') and not line.startswith('## ')): continue
        if line.startswith('## '):
            key = line[3:].strip()
            if key not in WHERE: S.problems.append(f'{where}: "{key}" is not a reading in plans.json')
            if key in out: S.problems.append(f'{where}: {key} written twice')
            cur = out.setdefault(key, {'p': []}); continue
        k, _, v = line.partition(':'); k = k.strip(); v = v.strip()
        if cur is None: S.problems.append(f'{where}: field before entry'); continue
        if k == 'verse':
            r = S.ref(v, where)
            if r: cur['verse'] = r
        elif k == 'topic':
            if not v.isdigit() or int(v) not in TOPICS: S.problems.append(f'{where}: topic must be 1-50')
            else: cur['topic'] = int(v)
        elif k == 'p': cur['p'].append(v)
        elif k in ('title', 'prayer', 'issue'): cur[k] = v
        elif k == 'kind': cur['fight'] = v == 'fight'
        elif k == 'help': cur['help'] = v == 'yes'
        elif k == 'out': cur['out'] = [x.strip() for x in v.split('||') if x.strip()]
        else: S.problems.append(f'{where}: unknown field {k!r}')

# hit layer: a harder title, the hook and the pull-quote line for every devotional
cur = None
for n, raw in enumerate(open(os.path.join(S.ROOT, 'content/devo/hit.txt'), encoding='utf-8'), 1):
    line = raw.rstrip('\n'); where = f'hit.txt:{n}'
    if not line.strip() or (line.startswith('#') and not line.startswith('## ')): continue
    if line.startswith('## '):
        key = line[3:].strip(); cur = out.get(key)
        if cur is None: S.problems.append(f'{where}: no devotional for "{key}"')
        continue
    k, _, v = line.partition(':'); k = k.strip(); v = v.strip()
    if cur is None: continue
    if k in ('title', 'hook', 'line'): cur[k] = v
    else: S.problems.append(f'{where}: unknown field {k!r}')
for key, e in out.items():
    for f in ('hook', 'line'):
        if not e.get(f): S.problems.append(f'{key}: missing {f} in hit.txt')

# growth layer: "The challenge" and "Hungry for more?" for every devotional
cur = None
for n, raw in enumerate(open(os.path.join(S.ROOT, 'content/devo/grow.txt'), encoding='utf-8'), 1):
    line = raw.rstrip('\n'); where = f'grow.txt:{n}'
    if not line.strip() or (line.startswith('#') and not line.startswith('## ')): continue
    if line.startswith('## '):
        key = line[3:].strip(); cur = out.get(key)
        if cur is None: S.problems.append(f'{where}: no devotional for "{key}"')
        continue
    k, _, v = line.partition(':'); k = k.strip(); v = v.strip()
    if cur is None: continue
    if k == 'push': cur['push'] = v
    elif k == 'more':
        r, _, why = v.partition('|'); x = S.ref(r.strip(), where)
        if x: cur['more'] = {**x, 'why': why.strip()}
    else: S.problems.append(f'{where}: unknown field {k!r}')
for key, e in out.items():
    if not e.get('push') or not e.get('more'): S.problems.append(f'{key}: needs a challenge (push) and a go-deeper passage (more) in grow.txt')

seen = {}
count = defaultdict(lambda: defaultdict(list))   # plan -> topic -> [(day, key)]
for key, e in out.items():
    for f in ('title', 'topic', 'verse', 'prayer', 'out'):
        if not e.get(f): S.problems.append(f'{key}: missing {f}')
    if len(e['p']) < 2: S.problems.append(f'{key}: needs at least 2 paragraphs')
    if e.get('fight') and not e.get('issue'): S.problems.append(f'{key}: a fight needs an issue naming it')
    if not e.get('topic') or not e.get('verse'): continue
    v = e['verse']; vk = (e['topic'], v['u'], v['c'], v['a'])
    if vk in seen: S.problems.append(f'{key}: key verse already used for topic {e["topic"]} by {seen[vk]}; pick another passage')
    seen[vk] = key
    for plan, day in WHERE[key]: count[plan][e['topic']].append((day, key))
for plan, tops in count.items():
    for t, xs in tops.items():
        if len(xs) > 8: S.problems.append(f'{plan}: topic {t} ({TOPICS[t]["n"]}) used {len(xs)} times; the most is 8')
if S.problems:
    print('\n'.join(S.problems)); sys.exit(1)

json.dump({'draft': True, 'topics': {n: [t['s'], t['n']] for n, t in TOPICS.items()}, 'days': out},
          open(os.path.join(S.ROOT, 'data/devo.json'), 'w'), ensure_ascii=False, separators=(',', ':'))

# Coverage report for the writers.
L = ['# Devotional topic coverage', '',
     'Generated by `tools/build_devo.py`. Each plan has 364 readings, so each of the 50 topics should land about 7 or 8 times per plan, every time on a different passage. Pick the thinnest topics for the next batch.', '']
for plan in ('topical', 'chrono'):
    done = sum(len(x) for x in count[plan].values())
    L += [f'## {plan.capitalize()} plan: {done} of 364 written', '', '| # | Topic | Count | Days |', '|---|---|---|---|']
    for t, info in TOPICS.items():
        xs = sorted(count[plan].get(t, []))
        L.append(f'| {t} | {info["n"]} | {len(xs)} | {", ".join(f"{d} {k}" for d, k in xs)} |')
    L.append('')
open(os.path.join(S.ROOT, 'docs/DEVO-TOPICS.md'), 'w').write('\n'.join(L))

words = sum(len(' '.join(e['p']).split()) for e in out.values())
used = len({e['topic'] for e in out.values()})
print(f'devo.json: {len(out)} devotionals across {used} of 50 topics ({sum(1 for e in out.values() if e.get("fight"))} name a specific fight), about {words // max(1, len(out))} words each')
