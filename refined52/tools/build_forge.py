#!/usr/bin/env python3
"""Compile content/forge.txt (The Forge challenges) into data/forge.json. Every reference is validated
against the bundled WEB and the exact WEB text is attached, so a challenge can never misquote Scripture.
Also validates the references used by the daily content module (js/core/daily.js) and declarations."""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_study as S  # reuse ref validation (importing builds nothing; main is guarded)

ROOT = S.ROOT
out, cur = [], None
for n, raw in enumerate(open(os.path.join(ROOT, 'content/forge.txt'), encoding='utf-8'), 1):
    line = raw.rstrip('\n')
    if not line.strip() or (line.startswith('#') and not line.startswith('## ')):
        continue
    if line.startswith('## '):
        i, t, cat, color, ic = [x.strip() for x in line[3:].split('|')]
        cur = {'id': i, 'title': t, 'category': cat, 'color': color, 'icon': ic, 'summary': '', 'days': []}; out.append(cur)
    elif line.startswith('summary:'):
        cur['summary'] = line[8:].strip()
    elif line.startswith('day:'):
        parts = [x.strip() for x in line[4:].split('|')]
        if len(parts) != 6: S.problems.append(f'forge line {n}: expected 6 fields, got {len(parts)}'); continue
        title, r, dev, q, act, pr = parts
        ref = S.ref(r, f'forge {cur["id"]} day {len(cur["days"]) + 1}')
        cur['days'].append({'title': title, 'ref': ref, 'devotional': dev, 'reflect': q, 'action': act, 'prayer': pr})
for c in out:
    c['length'] = len(c['days'])
    if c['length'] < 7: S.problems.append(f'{c["id"]}: only {c["length"]} days')

# daily.js references: [USFM, ch, a, b, label] arrays and 'USFM.c.v' strings
daily = open(os.path.join(ROOT, 'js/core/daily.js'), encoding='utf-8').read() + open(os.path.join(ROOT, 'js/core/growthdata.js'), encoding='utf-8').read() + open(os.path.join(ROOT, 'js/core/secretdata.js'), encoding='utf-8').read()
for u, c, a, b in re.findall(r"\['([0-9A-Z]{3})', (\d+), (\d+), (\d+), '", daily):
    S.ref(f'{u}.{c}.{a}-{b}', 'daily.js', text=False)
for r in re.findall(r"'([0-9A-Z]{3}\.\d+\.\d+(?:-\d+)?)'", daily):
    S.ref(r, 'daily.js mission', text=False)

if S.problems:
    print('\n'.join(S.problems)); sys.exit(1)
json.dump({'challenges': out, 'reviewed': False}, open(os.path.join(ROOT, 'data/forge.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'forge.json: {len(out)} challenges, {sum(c["length"] for c in out)} days; daily refs ok')
