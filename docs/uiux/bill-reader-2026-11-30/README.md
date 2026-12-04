# Purchase bill reader: photograph a supplier bill, the form fills itself (strategy, 30 Nov 2026)

Overview page for the owner: `overview.html` (published as an artifact). Pictures: `pictures/` (drawn over the real
bill page of live 1262e0a; the bill is a sample made with `sample-bill.html`). Drawing scripts: `draw.js`, `mock.js`, `mock.css`.

Owner's decisions (30 Nov, "1 to 4 yes"):
1. Phase 0 approved: the owner sends 30–50 real bill photos; about $5 of Claude credit to test Opus 5.5 and Haiku 5.5.
2. Only Management and Finance (people with `payables`) use it.
3. A bill showing VAT: its full total, tax included, is the cost; the tax amount goes in the bill's note.
4. Sending bill photos to Claude (Anthropic) to be read: OK.

Design in short: page (camera input `capture="environment"`, upright + shrink to 2,576 px, JPEG, up to 4 pages, PDF as is)
→ `POST /api/admin/bills/read` (payables, size and rate limits, private photo storage, SHA-256 duplicates) → context
(suppliers, their materials and last prices, learned names; cached) → Claude (`claude-opus-5-5` by default, image or PDF
block, `output_config.format` json_schema, 45 s timeout, refusal fallback) → server check (amount-text.js numbers, line
sums vs total, date sanity, IDs exist, duplicates, confidence) → a draft that only fills the form (green read, amber
check) → the existing bill save (limits, stock) → photo on the bill and statement; corrections remembered per supplier.
Sent to the main chat on 30 Nov: phase 1 as issue #102, phases 2 and 3 as issue #103 (owner: "Send main chat later phases as well"). Phase 0 still waits for the photos and a Claude key. Open point for the owner: confirm the privacy-page line before customers' transfer screenshots are read (phase 3c).
