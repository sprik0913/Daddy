#!/usr/bin/env python3
"""Compile content/sj/*.txt (Scripture journaling studies) into data/sj.json.
Every passage and write-it-out verse is validated against the bundled WEB; each passage stays inside one
chapter, and the write-it-out verse must sit inside the day's passage. WEB text of the write-it-out verse
is attached for offline use; the app shows the passage in the man's chosen translation when online."""
import glob, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_study as S

series = []
for path in sorted(glob.glob(os.path.join(S.ROOT, 'content/sj/[0-9]*.txt'))):
    name = os.path.basename(path)
    if name.startswith('00'): continue
    cur = {'weeks': []}
    for n, raw in enumerate(open(path, encoding='utf-8'), 1):
        line = raw.rstrip('\n'); where = f'{name}:{n}'
        if not line.strip() or line.startswith('#'): continue
        if line.startswith('== '):
            cur['weeks'].append({'t': line[3:].strip(), 'group': [], 'days': []}); continue
        if line.startswith('group:'):
            cur['weeks'][-1]['group'] = [x.strip() for x in line[6:].split('||') if x.strip()]; continue
        if '|' in line:
            parts = [x.strip() for x in line.split('|')]
            if len(parts) != 5 or not parts[3].startswith('look:') or not parts[4].startswith('ask:'):
                S.problems.append(f'{where}: day needs REF | title | WRITE | look: | ask:'); continue
            r = S.ref(parts[0], where, text=False); w = S.ref(parts[2], where)
            if r and w and (w['u'], w['c']) == (r['u'], r['c']) and not (r['a'] <= w['a'] and w['b'] <= r['b']):
                S.problems.append(f'{where}: write-it-out {parts[2]} is outside the passage {parts[0]}')
            if r and w and (w['u'], w['c']) != (r['u'], r['c']):
                S.problems.append(f'{where}: write-it-out {parts[2]} is in another chapter')
            if not cur['weeks']: S.problems.append(f'{where}: day before any "== week"'); continue
            cur['weeks'][-1]['days'].append({'ref': r, 'title': parts[1], 'write': w, 'look': parts[3][5:].strip(), 'ask': parts[4][4:].strip()})
            continue
        k, _, v = line.partition(':'); k = k.strip()
        if k in ('id', 'title', 'sub', 'tag', 'about', 'color'): cur[k] = v.strip()
        else: S.problems.append(f'{where}: unknown line')
    for f in ('id', 'title', 'sub', 'tag', 'about'):
        if not cur.get(f): S.problems.append(f'{name}: missing {f}')
    if not cur.get('id', '').isalnum(): S.problems.append(f'{name}: id must be letters and numbers only')
    for wk in cur['weeks']:
        if len(wk['group']) < 2: S.problems.append(f'{name}: week "{wk["t"]}" needs a small-group guide')
        if not wk['days']: S.problems.append(f'{name}: week "{wk["t"]}" has no days')
    series.append(cur)
# daily dares and weekly missions (content/sj/dares.txt), matched by study id and order
D, cur = {}, None
for n, raw in enumerate(open(os.path.join(S.ROOT, 'content/sj/dares.txt'), encoding='utf-8'), 1):
    line = raw.rstrip('\n')
    if not line.strip() or line.startswith('# '): continue
    if line.startswith('## '): cur = D.setdefault(line[3:].strip(), []); continue
    if line.startswith('= '): cur.append({'m': line[2:].strip(), 'd': []}); continue
    if line.startswith('- ') and cur: cur[-1]['d'].append(line[2:].strip()); continue
    S.problems.append(f'dares.txt:{n}: unknown line')
for s_ in series:
    wks = D.get(s_.get('id'))
    if not wks: S.problems.append(f'dares.txt: no dares for {s_.get("id")}'); continue
    if len(wks) != len(s_['weeks']): S.problems.append(f'dares.txt: {s_["id"]} has {len(wks)} weeks, study has {len(s_["weeks"])}'); continue
    for wi, (w, x) in enumerate(zip(s_['weeks'], wks)):
        if len(x['d']) != len(w['days']): S.problems.append(f'dares.txt: {s_["id"]} week {wi + 1} has {len(x["d"])} dares for {len(w["days"])} days'); continue
        w['mission'] = x['m']
        for d, t in zip(w['days'], x['d']): d['dare'] = t
ids = [s.get('id') for s in series]
if len(ids) != len(set(ids)): S.problems.append('two series share an id')
if S.problems:
    print('\n'.join(S.problems)); sys.exit(1)
json.dump({'draft': True, 'series': series}, open(os.path.join(S.ROOT, 'data/sj.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
days = sum(len(w['days']) for s in series for w in s['weeks'])
print(f'sj.json: {len(series)} journaling studies, {days} days, {sum(len(s["weeks"]) for s in series)} small-group guides')
