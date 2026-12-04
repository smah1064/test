# Orchestration scripts (the briefs given to the specialists)

Kept by the chief of staff so the work can be repeated or resumed. Each file is the script of one group of
specialists; the text inside each `agent(...)` call is the brief that specialist received.

| File | Group | Writes |
|---|---|---|
| `process-map.js` | The process: three maps, each checked; merged; drawn; reviewed | `study/process*.md`, `process/` |
| `seed-1.js` | First test data: people, printers and workshops, orders at every stage | `lab/` |
| `seed-2.js` | Final test data: warehouse, money, bills, marketing; proved; published | `lab/` |
| `ledgers.js` | What the owner approved; what is in flight; each attacked and corrected | `study/ledger-*.md` |
| `components-research.js` | The parts map; outside practice; each checked and corrected | `study/components.md`, `study/research.md` |
| `area-audit.js` | One audit per area (`args.ids`), checked on a second copy, corrected | `study/area-*.md`, `ia.md`, `roles-*.md`, `words.md`, `study/verify/` |
| `atlas.js` | Every screen for every role, measured; two visual readings, checked | `lab/atlas.js`, `atlas/`, `study/atlas.md`, `study/visual-*.md` |

The paths under `/tmp/claude-0/…/scratchpad/admin/` are this session's working folders (test data, servers'
data, raw atlas pictures). They are not in the repository; the seed scripts in `lab/` rebuild the data.
