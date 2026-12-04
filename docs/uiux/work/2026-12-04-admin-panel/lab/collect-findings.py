#!/usr/bin/env python3
"""Collect every finding of the study's reports into one table (study/findings-all.md).
No judgement here: rows are copied as written; the cross-check verdicts are added beside them."""
import re, json, sys, os, glob
T = '/home/user/test/docs/uiux/work/2026-12-04-admin-panel'
REPORTS = [('WD','study/words.md'),('OR','study/area-orders.md'),('PR','study/area-production.md'),
           ('DO','study/day-ops.md'),('DF','study/day-office.md'),('WH','study/area-warehouse.md'),
           ('MO','study/area-money.md'),('BK','study/area-books.md'),('BO','study/area-backoffice.md'),
           ('IA','study/ia.md'),('VS','study/visual.md')]
def cells(line):
    parts = re.split(r'(?<!\\)\|', line.strip())
    if parts and parts[0].strip() == '': parts = parts[1:]
    if parts and parts[-1].strip() == '': parts = parts[:-1]
    return [p.strip() for p in parts]
verdicts = {}
for f in sys.argv[1:]:
    try:
        d = json.load(open(f)); r = d.get('result', d)
        if isinstance(r, str): r = json.loads(r)
        for part in r.get('parts', []):
            for v in part.get('verdicts', []):
                verdicts[v['id'].strip()] = v
    except Exception as e:
        print('skip', f, e, file=sys.stderr)
rows = []; counts = {}
for code, path in REPORTS:
    p = os.path.join(T, path)
    if not os.path.exists(p): counts[code] = 'missing'; continue
    n = 0
    for line in open(p, encoding='utf-8'):
        m = re.match(r'^\|\s*\**(' + code + r'-\d+)\**\s*\|', line)
        if not m: continue
        c = cells(line)
        c[0] = m.group(1)
        if len(c) < 10: c += [''] * (10 - len(c))
        if len(c) > 10: c = c[:9] + [' / '.join(c[9:])]
        rows.append((code, path, c)); n += 1
    counts[code] = n
sev_order = {'high': 0, 'medium': 1, 'low': 2}
def sev(c):
    s = c[6].lower()
    for k in sev_order:
        if k in s: return k
    return 'low'
out = ['# Every finding of the study, in one table', '',
       'Made by `lab/collect-findings.py` from the reports\' own tables: nothing is reworded. The last two columns come from',
       'the cross-checks (`study/verify/audits-x*.md`): a second specialist tried to refute every high finding and every',
       'reported fault. An empty cell means the finding was not cross-checked (medium and low findings were not).', '',
       'Counts: ' + ', '.join(f'{k} {v}' for k, v in counts.items()) + f'. Total {len(rows)}.', '',
       '| id | screen / part | kind | what | evidence | roles | severity | effort | changes what he approved? | proposal | cross-check | severity after |',
       '|---|---|---|---|---|---|---|---|---|---|---|---|']
rows.sort(key=lambda r: (sev_order[sev(r[2])], r[0], int(r[2][0].split('-')[1])))
for code, path, c in rows:
    v = verdicts.get(c[0])
    cc = ''; sa = ''
    if v:
        cc = v['verdict'] + (': ' + v['note'].replace('|', '/') if v.get('note') else '') + (' (same as ' + v['sameAs'] + ')' if v.get('sameAs') else '')
        sa = v.get('severity', '')
    out.append('| ' + ' | '.join(c + [cc, sa]) + ' |')
open(os.path.join(T, 'study/findings-all.md'), 'w', encoding='utf-8').write('\n'.join(out) + '\n')
by = {}
for code, path, c in rows: by.setdefault(sev(c), 0); by[sev(c)] += 1
print(counts, len(rows), by, 'cross-checked:', sum(1 for _,_,c in rows if c[0] in verdicts))
