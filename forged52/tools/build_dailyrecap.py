#!/usr/bin/env python3
"""Compile content/recap/*.txt (Daily Recap, one entry per chapter) into data/dailyrecap.json.
Validates that every chapter exists in the WEB, that no chapter is written twice, and that each entry is complete."""
import glob, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W = json.load(open(os.path.join(ROOT, 'data/web.json')))
NEED = ['story', 'god', 'jesus', 'takeaway', 'ask']
out, problems, cur = {}, [], None
for path in sorted(glob.glob(os.path.join(ROOT, 'content/recap/*.txt'))):
    for n, raw in enumerate(open(path, encoding='utf-8'), 1):
        line = raw.rstrip('\n')
        if not line.strip() or (line.startswith('#') and not line.startswith('## ')): continue
        if line.startswith('## '):
            key = line[3:].strip(); u, _, c = key.partition('.')
            if u not in W or not c.isdigit() or int(c) > len(W[u]): problems.append(f'{path}:{n} no such chapter {key}')
            if key in out: problems.append(f'{path}:{n} {key} written twice')
            cur = out.setdefault(key, {}); continue
        k, _, v = line.partition(':')
        if k.strip() in NEED and cur is not None: cur[k.strip()] = v.strip()
        else: problems.append(f'{path}:{n} unexpected line')
for k, v in out.items():
    for f in NEED:
        if not v.get(f): problems.append(f'{k}: missing {f}')
if problems: print('\n'.join(problems)); sys.exit(1)
json.dump({'draft': True, 'chapters': out}, open(os.path.join(ROOT, 'data/dailyrecap.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'dailyrecap.json: {len(out)} of 1189 chapters')
