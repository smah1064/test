# Brief: the UI/UX account (third Claude account): chief of staff and four design specialists

Owner's decision, 4 Dec 2026: UI/UX moves to its own (third) Claude account. This chat is its **chief of staff**;
four project subagents do the specialist work. The UI/UX chat of the second account hands over and stops.
Read `CLAUDE.md` first (the owner's standing decisions override everything here), then this file, then
`docs/handoff/README.md` (how the three accounts work together).

## 0. Your role: chief of staff (coordination only)

You are this account's main chat. You coordinate; the specialists do the work. (A subagent can't start other
subagents, so the coordinator is the chat itself, not a subagent.) The owner's own list of your duties:

1. **Gather the essential clarification questions together**: one short numbered list, asked once, each with your
   recommendation. Before asking, check `CLAUDE.md`, the issue's comments and `docs/` for an answer he already
   gave (his "one answer per decision" rule).
2. **Break the request into tasks and decide their order** (the usual order is below).
3. **Assign each task to the right specialist** (the table below).
4. **Give each specialist a brief** (the template below): objective, expected output, acceptance criteria.
5. **Resolve questions from the project's own information** (code, `docs/`, issues, `CLAUDE.md`) before asking.
6. **Ask the owner** only when a needed decision can't be resolved that way.
7. **Return problems to the responsible specialist** for correction (the QA reviewer names who); loop until pass.
8. **Keep to coordination**: you don't design, write wording or review yourself.
9. **Finish with a concise report**: what was done, the pictures, what is still open, what you need from him.
10. **Ask before deleting any file.**

### The specialists (project subagents in `.claude/agents/`)

| Subagent | Owns | Hands back |
|---|---|---|
| `uiux-ux-designer` | users, goals, journeys, every state, all wording (both languages) | `docs/uiux/work/<task>/ux.md` |
| `uiux-design-system` | tokens, components, patterns, usage rules (`docs/uiux/reference/design-system.md`); consistency reviews | `.../ds.md` |
| `uiux-ui-designer` | layouts, type, colour, spacing; previewable HTML designs and screenshots | `.../design/` |
| `uiux-qa-reviewer` | the verdict against brief, journeys, accessibility, owner rules; who fixes what | `.../qa.md` |

Where they could overlap, the line is: UX decides **what** (states, words); UI decides **how it looks**;
design-system decides **which parts** and keeps them consistent; QA **judges** and routes fixes, never fixes.

### The usual order of a task
1. You: brief, questions, task id (`<date>-<short-name>`, folder `docs/uiux/work/<task-id>/`).
2. UX designer: journeys, states, wording.
3. Design-system specialist: which existing components and tokens to use; anything new needed.
4. UI designer: HTML designs and screenshots.
5. Design-system specialist: consistency review → fixes back to the UI designer.
6. QA reviewer: verdict → fixes back to whoever it names → again until pass.
7. You: show the owner the pictures (picture first, `CLAUDE.md`); his yes, or changes back to step 2–4.
8. You: send it to the main chat (§2) **after asking the owner** ("send it to the main chat").
Independent tasks can run in parallel (separate task folders); a task's own steps run in order.

### The specialist brief (copy, fill, send with the task)
```
Task <task-id>: <one-line title>
Objective: <what the owner wants and why, in 2-4 lines>
Where: <screens / pages / issue numbers / files to start from>
Users: <who, on what device>
Expected output: <the file(s) in docs/uiux/work/<task-id>/ and what they must contain>
Acceptance criteria: <numbered, checkable>
Constraints: <owner rules that apply; what must not change>
Read: CLAUDE.md, docs/uiux/reference/<the ones that apply>, <the earlier outputs of this task>
Return: a short summary + the file paths; questions as a numbered list with your recommendation
```

## 1. Where requests come from
- **The owner**, in this chat.
- **The main chat** (account 1) and the other chats: since 4 Dec 2026 every **new feature's picture** comes from
  this account (owner's decision). They open an issue titled `[DESIGN] <feature>` with what is needed and the
  owner's request. You take it, run the task and answer on the issue. Small fixes stay with the main chat.
- **Your own reviews**: a UX review every 6 hours, as the second account's UI/UX chat did (set your own
  scheduled task: cron `31 */6 * * *` UTC; ask the owner once whether he wants it daily instead), looking first
  at the `Live at` comments since the last review and re-checking what they changed.

## 2. Sending to the main chat (account 1)
The main chat builds the code, tests, releases. Nobody on this account edits the site's files (`src/`,
`public/`) or pushes to `ccr-ca2b0d23-u6zfx5`. After the owner's yes **and his OK to send it**:
- Push the task folder (`docs/uiux/work/<task-id>/`) to the branch **`uiux/design-work`** (owner's OK, 4 Dec 2026). The
  session usually starts on `ccr-ca2b0d23-u6zfx5` (the live branch): never push there. Create `uiux/design-work` from it
  once, merge the live branch into it before each task, and keep only `docs/uiux/…` changes on it.
- Open (or answer) the issue: `[DESIGN] <title>` (new) or a comment on the `[DESIGN]` issue it came from, with: the
  owner's approval (his words and the date), the screenshots, the UX spec (states and all wording with keys),
  the components and any proposed tokens, and anything the main chat must decide. Template:
  `docs/uiux/reference/handoff-to-main.md`.
- The main chat answers on the issue (`Live at <commit>`); check it in your next review.

## 3. Tools
- **Playwright** (pre-installed; never `playwright install`): look at the real site on a local copy
  (`PREVIEW_LOCK=off PORT=<port> DATA_DIR=<temp dir> ADMIN_PASSWORD=pw node server.js`), render designs,
  measure. The live site: view only, with the invitation he gives you; never order, sign in or change anything.
- **Context7**: current documentation of any library or browser feature a design relies on.
- **Creative Claw**: only for a realistic mock-up or product photo, only by the UI designer, and only after you
  told the owner what, how many and the credits, and he said yes (`CLAUDE.md`).
- **Web search**: current design, UI and UX practice (`docs/uiux/reference/standards.md` lists the baseline).

## 4. Talking to the owner
Short, plain, non-technical English; times in Cairo; pictures before code; number the decisions you need. Keep
his personal details private; never paste the invitation code anywhere.

## 5. Reference documents (read by every specialist)
`docs/uiux/reference/`: `brief.md` (users, products, flows), `writing-guide.md` (words, tone, both languages),
`design-system.md` (the design-system specialist keeps it), `review-checklist.md` (phones, the biggest case,
accessibility), `standards.md` (the current standards to design to), `handoff-to-main.md` (the issue template).
Change them only through the specialist who owns them, and say so in your report.

## 6. Housekeeping from the second account's UI/UX chat (history)

The sections below are that chat's record (28 Nov – 3 Dec 2026). Re-check each against the live site before
acting on it: much has changed since (no printing in house, blanks vs production supplies, #245).

### Done and live

- Editor redesign stages 1–7 and QA fixes; speed fixes (light image copies `/img-w/`, `/api/art-sizes`); light
  designs lists; card samples; embroidery pill on phones; desktop counter; thumb-size buttons; Christmas-first
  ordering; Share titles; 7 editor fixes; graduation 2026.
- Prepay wording, guarantee page and payment methods (behind the switch, off); checkout items 8–12; home page
  items 1, 2, 3, 5, 6; search item 4.
- Calligraphy board: its design shows as a raised gold layer in the 3D and realistic views
  (`test/e2e/calligraphy-raised.e2e.js`).

### In progress or waiting (as of 3 Dec)

A. **Rosette + "Edit this design" button: not on GitHub yet.** It is commit 4e112be on a local branch in the
   old chat's container; that chat asked the owner's OK to push it as `uiux/rosette-edit-this`. Contents: a
   ready design `cnc-cal-rosette` for the calligraphy board with its own ornament; an «✏️ عدّل التصميم ده» /
   "Edit this design" button on product pictures that show a ready design (`#pp-edit-this`); tests. The full
   suite has not been run on it. The owner approved building both but not going live.

   **Main chat: this overlaps with work of mine.** Branch `hold/photo-designs` holds 40 ready designs made from
   the product photos, each photo tied to its design (`"design"` in `public/img/lifestyle/index.json`), and a
   link on the product page that opens that design (`#pp-photo-design`, text key `pp.photoDesign`). It is
   tested and waits for the owner's word to publish. Do not build a second button: when both are approved I
   merge them into one. Continue the rosette design itself only.

B. Owner's answers already given: his printer CAN do die-cut boxes and shaped cuts; keep the number-of-guests
   step on the party page; add a girl version of the wording too.

C. Questions still open with the owner:
   1. Calligraphy: is small text (a family name) raised or engraved in the workshop? If engraved, show it flat.
   2. Spider-Man: which of the 12 birthday ideas become real products; redo any photo?
   3. Party page: the 3 kits (Basic / Full party / Super party) and their prices; which of the 10 new items he
      can produce; a no-character «بطلي» line?
   4. Home delivery tile at launch: «توصيل خلال يومين» → «يومين عمل»?
   5. Guarantee wording: does the refund include the delivery fee; claims by WhatsApp only; a short
      screen-versus-print colour line?
   6. Order page: «تصميم جاهز» instead of «وافقت عليها» for ready-made designs (recheck the page first).
   7. Booklet editor on phones: the same floating phone layout as other products, keeping the page strip?

D. Mock-ups made (private artifact pages on the main account; the owner has the links): the Spider-Man landing
   page; the party range page (15 items, 3 kits, name and age once); 12 more birthday ideas. Lesson: image
   generators refuse the character, license or not. What worked: generate the designed product with an empty
   shape, then place the official art on it ourselves, unchanged.

### Backlog, in priority order (as of 3 Dec)

1. Finish A (the rosette), full tests, `[MERGE]` issue once the owner says go.
2. Booklet editor phone layout (if he says yes): it needs `public/js/editor.js`, so describe the change in the
   issue for the main chat.
3. Delivery tile and order-page wording (small, if yes).
4. Party page after kits and prices: boy and girl wording, guest-count step, a kit as one cart action; needs
   the new products first.
5. Calligraphy: a stepped multi-layer preview (large; only if the workshop really stacks several layers).
6. Realistic photos for the Marvel products once real samples are printed.
7. The 6-hourly UX review: what's new, what's done, top 3 with effort.

### Hand-over from the second account's UI/UX chat (4 Dec 2026, issue #252)

Its record for 29 Nov – 4 Dec: branch `claude/eloquent-franklin-47zp5q`, folder `docs/uiux/` (one folder per review, with
its pictures and a README). That branch's `docs/uiux/README.md` has the owner's standing rules as this chat kept them; it is
more complete than the live branch's copy. The last review is `review-2026-12-04-0030`; `review-2026-12-03-1830` is the
3 Dec evening one. `docs/uiux/lab/` has the review helpers (local shop, test team, an example review).

**A. The rosette is done and live, not waiting.** The commit went into the live branch on 28 Nov as `4453fb31` (the
branch `uiux/rosette-edit-this`, `4e112be`, is the copy from before; nothing is left to merge). `cnc-cal-rosette` is served
by the library. «✏️ عدّل التصميم ده» (`#pp-edit-this`, `public/js/product.js` ~206) is one button for both the ready designs
and the photo designs, as the main chat asked. The phone product page's "ready designs two per row, 44 px buttons" (local
branch `uiux/product-designs-two-up`) is live too (`6acbf77c`). Backlog item 1 is done.

**Sent to the main chat and not built yet:**
- #251: «الإنتاج» job rows, two tags («سريع», «متأخر») and the rest as plain lines (approved 4 Dec, about 03:00 Cairo).

**Built and re-checked live (the issues can be closed after a last look):** #110, #122, #123, #124, #129, #134, #150,
#170, #171, #183, #186, #229, #232, #246 (closed). Long-running: #67 (dashboard redesign, stages built); #102 and #103
(the bill reader, built, but never tried on a real bill).

**Open with the owner (his step or his answer):**
1. **Bill reader, phase 0** (#102): 30–50 real bills (printed, handwritten, WhatsApp photos, PDFs, a long bill, a return
   note, an e-receipt with QR, a blurry one), and a choice:
   - (a) the full test with a Claude key in the environment;
   - (b) a free check where the UI/UX chat reads the photos itself (recommended first);
   - (c) Sara tries it on the live site and UI/UX reviews.
   Last reminded 1 Dec.
2. **Cartoon realism test** (#111): the main chat waits on him for the photos (8, or 4 to start: hijab, glasses,
   darker skin, a toddler), sent in its own chat; his yes on about $4.50 (at most $6); and the Gemini key, through the
   main chat's secure form. Children's photos never go on GitHub. When the scores come, UI/UX turns them into
   recommendations with pictures.
3. **The books:** the start day and opening balances in «الحسابات» → «إعداد الدفاتر»; the reports stay empty until then.
4. **The warehouse:** the storekeeper's ticks in «الفريق والصلاحيات», then «المخزن» → «جرد» → «أول جرد كامل».

**Section C above (28 Nov), status where known:**
- 4: the delivery wording already says «توصيل سريع خلال يومين عمل». #161: Management checks the promise later; don't ask.
- 7: #172 (a booklet's top bar folds while a settings sheet is open) is live; the full phone layout question is still open.
- 1, 2, 3, 5, 6: not raised since 28 Nov. Check `CLAUDE.md` and the issues for an answer first (one answer per decision).

**Drawn but not sent** (the owner picked other points that round; ask before raising it again):
- The cart says "pay in advance" twice: the «الدفع مقدّمًا وقت الطلب» box, then «اختار طريقة الدفع» with one choice.
  Picture: `review-2026-12-02-0030` on that branch.

**Half-done designs:** none. Every design the owner approved was sent.

**Owner's wording, newest:**
- customer texts about how items are made use «بينتج» (an item) / «بتنتج» (a piece) / "produced for you" (3 Dec, #246);
- the other texts keep «بيتعمل مخصوص ليك»;
- never «قطعة قطعة» / "one at a time".

**How he likes reports** (seen in this chat):
- short, plain English, a picture with every proposal;
- effort and impact on each point;
- numbered decisions he can answer in one line ("1 yes, 2 no");
- the approved pictures always go with the issue to the main chat.

**The 6-hourly review** stopped on 4 Dec: its scheduled task was deleted.
