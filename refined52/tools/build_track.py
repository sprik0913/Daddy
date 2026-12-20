#!/usr/bin/env python3
"""Compile content/track/*.txt (the REFINE discipleship track) into data/track.json.
Every focus passage and cross-reference is validated against the bundled WEB; WEB text is attached to the
focus passage for offline reading (the app shows NLT/CSB/NIV online when chosen)."""
import glob, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import build_study as S

PHASES = [
    (1, 'Who Jesus Really Is', 'Who Jesus is, the gospel, your new identity in him and what following him means.'),
    (2, 'Salvation, Grace and Repentance', 'What Jesus saved you from and for, living under grace, and the daily turn of repentance.'),
    (3, 'The Holy Spirit', 'Who the Spirit is, how he convicts, guides and changes you, and how to keep in step with him.'),
    (4, 'Prayer, Worship and Intimacy with God', 'Silence, listening, praying Scripture, worship and the secret place.'),
    (5, 'Sin, Temptation and Spiritual Warfare', 'Anxiety, bitterness, comparison, hidden sin, the enemy’s lies and how women actually get free.'),
    (6, 'Surrender, Obedience and Suffering', 'Open hands, costly obedience, and trusting God when life falls apart.'),
    (7, 'Biblical Marriage', 'Loving, honoring and encouraging your husband: respect, honesty, intimacy and repair.'),
    (8, 'Biblical Motherhood', 'Raising children to know Jesus, not just to behave: presence, patience and passing on faith.'),
    (9, 'Work, Wealth and Stewardship', 'Work as worship, money under God, generosity and ambition without idolatry.'),
    (10, 'Humility, Character and Integrity', 'Who you are when no one is watching: a gentle and quiet spirit that is strong in the Lord.'),
    (11, 'Sisterhood and Accountability', 'Confession, real friendship, and women who sharpen one another.'),
    (12, 'Evangelism and Making Disciples', 'Telling your story, sharing the gospel and investing in younger women (Titus 2).'),
    (13, 'Living Fully for the Kingdom', 'Finishing well, eternity, and a life spent on what lasts.'),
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
