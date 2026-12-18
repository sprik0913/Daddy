#!/usr/bin/env python3
"""Compile content/track/*.txt (the FORGE discipleship track) into data/track.json.
Every focus passage and cross-reference is validated against the bundled WEB; WEB text is attached to the
focus passage for offline reading (the app shows NLT/CSB/NIV online when chosen)."""
import glob, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_study as S

PHASES = [
    (1, 'The Foundation', 'Who Jesus is, the gospel, your new identity and what it means to follow him.'),
    (2, 'Knowing God', 'The character of God: holy, just, merciful, faithful, sovereign and near.'),
    (3, 'Walking in the Spirit', 'The Holy Spirit: who he is, his fruit, his gifts, conviction and guidance.'),
    (4, 'The Secret Place', 'Prayer, Scripture, fasting, worship and time alone with God.'),
    (5, 'The Refining', 'Sin, temptation, repentance, suffering and how God shapes a man.'),
    (6, 'The Husband', 'Sacrificial love, communication, intimacy, conflict and spiritual leadership.'),
    (7, 'The Father', 'Presence, patience, discipline and passing faith to the next generation.'),
    (8, 'The Kingdom Builder', 'Work, business, money, generosity and ambition under Christ.'),
    (9, 'The Warrior', 'Pride, anger, lust, addiction, spiritual warfare and lukewarm faith.'),
    (10, 'The Servant', 'Humility, forgiveness, compassion and serving like Jesus.'),
    (11, 'The Brother', 'Accountability, confession, friendship and discipling other men.'),
    (12, 'The Witness', 'The gospel, your story, and living your faith in public.'),
    (13, 'The Legacy', 'Finishing well, generational faithfulness and eternity.'),
]
weeks, cur, lesson = [], None, None
for path in sorted(glob.glob(os.path.join(S.ROOT, 'content/track/*.txt'))):
    for n, raw in enumerate(open(path, encoding='utf-8'), 1):
        line = raw.rstrip('\n')
        if not line.strip() or (line.startswith('#') and not line.startswith('## ')):
            continue
        if line.startswith('=== week'):
            _, num, title, big = [x.strip() for x in line.split('|')]
            cur = {'week': int(num), 'phase': (int(num) - 1) // 4 + 1, 'title': title, 'big': big, 'lessons': []}; weeks.append(cur); continue
        if line.startswith('## '):
            i, t = [x.strip() for x in line[3:].split('|', 1)]
            lesson = {'id': i, 'title': t}; cur['lessons'].append(lesson); continue
        k, _, v = line.partition(':'); k = k.strip(); v = v.strip()
        where = f'{os.path.basename(path)}:{n} {lesson["id"] if lesson else ""}'
        if k == 'focus': lesson['focus'] = S.ref(v, where)
        elif k == 'xrefs': lesson['xrefs'] = S.refs(v, where, False)
        elif k == 'thread':
            items = []
            for part in v.split('||'):
                ref, _, why = part.strip().partition(' — ')
                r = S.ref(ref.strip(), where + ' thread')
                if r and why.strip(): items.append({'u': r['u'], 'c': r['c'], 'a': r['a'], 'label': r['label'], 'why': why.strip()})
                elif r: S.problems.append(f'{where} thread entry needs " — why": {part.strip()[:40]}')
            lesson['thread'] = items
        elif k in ('reflect',): lesson[k] = [x.strip() for x in v.split('||') if x.strip()]
        elif k in ('observe', 'teach', 'jesus', 'real', 'line', 'execute', 'pray'): lesson[k] = v
        else: S.problems.append(f'{where}: unknown field {k!r}')
need = ['focus', 'observe', 'teach', 'jesus', 'thread', 'real', 'line', 'reflect', 'execute', 'pray']
for w in weeks:
    if len(w['lessons']) != 7: S.problems.append(f'week {w["week"]}: {len(w["lessons"])} lessons')
    for l in w['lessons']:
        for k in need:
            if not l.get(k): S.problems.append(f'{l["id"]}: missing {k}')
if S.problems:
    print('\n'.join(S.problems)); sys.exit(1)
out = {'draft': True, 'phases': [{'n': n, 'name': a, 'about': b, 'weeks': [4 * n - 3, 4 * n]} for n, a, b in PHASES], 'weeks': weeks}
json.dump(out, open(os.path.join(S.ROOT, 'data/track.json'), 'w'), ensure_ascii=False, separators=(',', ':'))
print(f'track.json: {len(weeks)} weeks, {sum(len(w["lessons"]) for w in weeks)} lessons, {os.path.getsize(os.path.join(S.ROOT, "data/track.json")) // 1024} KB')
