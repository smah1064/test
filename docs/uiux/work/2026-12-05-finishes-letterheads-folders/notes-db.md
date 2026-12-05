# Notes, dashboard Lot B (`db-`): plan, Review, forms, messages (issue #340)

UI designer, 5 to 6 Dec 2026. Mock only: nothing here is code for the site. This lot committed, pushed and posted
nothing (the work-in-progress commits in the history are not this lot's).

## Re-shoot the whole lot (one command)

```
cd /home/user/test && S=/tmp/claude-0/s/648517087483/scratchpad/finishes/db/site && . $S/env.sh && \
  DA_BASE=http://127.0.0.1:4705 DA_SCRATCH=$S NODE_PATH=/opt/node-tools/node_modules \
  node docs/uiux/work/2026-12-05-finishes-letterheads-folders/mock/db-shoot.js
```

- The local copy must be running on port 4705: `bash mock/da-serve.sh $S 4705` (from nothing:
  `bash mock/da-seed.sh <a new scratch folder> 4705`, Lot A's seed, about one minute; then, once, today's real
  messages: `bash mock/db-msg.sh $S 4705`). Stop it with `kill "$(cat $S/server.pid)"` only. **It is stopped now**
  (by its own process number, 6 Dec).
- `node …/db-shoot.js d25 d27` shoots only those frames. With no name it shoots every frame on disk (the seven key
  frames and the ones shot before the change of plan); the four frames never drawn (`skip`) only when named.
- The sign-in words are in `$S/env.sh` only (made at run time by `da-seed.sh`), nowhere in the repository.

## The change of plan (6 Dec, 00:28 Cairo): key screens only

The chief of staff's message: one frame per distinct screen, Arabic at 360, a 1366 or English twin only where the
layout really differs, at most 7, no M1 frames. **One thing in it I could not settle:** it names "the plan card with
pass chips" and "the plan editor" among the key screens, and it says "no M1 frames"; both screens depend on question
M1 (spec 5: everything beyond the default line). I drew the two named screens, marked M1 here, and drew no other M1
frame after the message. If "no M1 frames" was meant strictly, leave d56 and d20 off the sheet: five frames remain.

### The seven key frames (all passed the script, all looked at)

| Frame | Picture | What it shows |
|---|---|---|
| d15 | `img/d15-ar-360.png` | The WhatsApp message to the maker, item A, one maker: today's real text, the new lines in dashed boxes, the legend outside the bubble |
| d25 | `img/d25-ar-360.png` | The open Review card, item A, on a phone: the pill, the checks box with 2 accepted warnings, the passes box (5 numbered lines, marks, coverage), the proof with the facts line, then the picture with its two rows of chips |
| d24 | `img/d24-ar-1366.png` | The same at 1366 (the layout really differs: the aside beside the proof; the list rows with their pills and reasons above it) |
| d31 | `img/d31-ar-360.png` | The «المراجعة» list: the three rows with the job card's pills and the new reason |
| d52 | `img/d52-ar-360.png` (whole) and `img/d52-ar-360-screen.png` (a 640 px phone: the dialog keeps to the screen, the buttons at its foot) | The `checks` field «المشكلة في إيه؟» (8 chips, two on) on #337's dialog, Management: reason, «على حساب مين؟» with #337's words and «علينا إحنا» |
| d56 (**M1**) | `img/d56-ar-360.png` | The plan card, item A in two steps, stacked: each step's kind and passes in its header, step 1 back and checked, step 2 ready to send |
| d20 (**M1**) | `img/d20-ar-360.png` | The plan editor: two steps, the kind «تشطيبات», «على:» and «التشطيبات في المرحلة دي:» tick chips, the “in other steps” line, the error above the buttons |

### Also on disk, shot before the change (not part of the seven; nothing was deleted)

`d16-en-360`, `d17-ar-360`, `d23-ar-360` (M1), `d26-en-360`, `d27-ar-360` (shows the focus ring on a finish chip),
`d28-ar-360`, `d29-en-1366`, `d30-ar-360-1-loading`, `d30-ar-360-2-failed`, `d18-ar-360` (M1), `d19-ar-1366` (M1).
d18 and d19 were in a run already started when the message arrived. All passed the script and were looked at.

### Not drawn, described in words

- **d21** (EN 360, plan editor, no error): as d20 in English; hot foil, holographic ticked in step 2; under step 1 “In
  other steps: Hot foil, holographic (2)”; no error line; the dashboard's focus ring on one pass chip.
- **d59** (AR 360, the plan's biggest case): three steps stacked (printing + 2 passes · 2 passes · 1 pass), each
  header then its box tagged with its step; one box green «رجعت واتفحصت ✓», one blue “sent” with its day, one dimmed
  «مستنية المرحلة ٢ ترجع»; the pass names wrap freely in the headers.
- **d53** (AR 360, Operations, the problem form on a plan's step 2): d52's dialog opened by the step's «فيها مشكلة»;
  chips only for what that step did (its pass, cutting, the count); «إيه اللي هيتعاد؟» as two radios with “From the
  first step” chosen; no «علينا إحنا»; the error «اختار المشكلة في إيه.» above the buttons.
- **d54** (EN 360): d53 in English with one chip on and no error.
- **The other messages** (on disk, see above): d16 is d15 in English; d17 the black folder (no print PDF, a “no
  printing” method line, three passes, the fold guide); d23 the step-2 message (“Already on the sheets…”, “What we
  need from you”, one file).
- **The other Review states** (on disk): d26 the English twin; d27 «التشطيبات بس» with one pass's chip on; d28 / d29
  the black folder (3 lines with two panels' coverage, the black card note over the picture); d30 the picture
  loading (today's spinner + «بنجهّز صور التشطيبات…») and failed («صور التشطيبات ما اتحملتش.» + «جرّب تاني»), the
  passes box whole in both.
- **Never drawn, and no frame in the list either:** the Review card's “partly loaded” state (finish chips off until
  ready) and its empty state (no finish: today's card); the plan editor's other errors (`plan.e.printFirst`,
  `plan.e.passOrder`, `plan.e.finEmpty`); an English plan card.

The code for d21, d53, d54 and d59 is in `db-shoot.js` (marked `skip`) and `db-frames.js`. **Those four were never
run to a picture and never looked at**: treat that code as untested.

## How the frames are made

- **Messages:** today's REAL message text, made by the site's own send on a throwaway copy of the lot's data
  (`mock/db-msg.sh`; the lot's own copy stays unsent), the sample order's facts put in, the spec's 4.3 blocks read
  from the spec file word for word and placed after the method line.
- **Review:** the list's answer is made from the local copy's real items and real proofs (the copy stops nothing for
  review today); the page's own code draws the card, the reasons and the checks; `db-frames.js` adds the pills, the
  facts line, the passes box and the picture (the customer's side's own drawing, `FINISH_ART.draw`).
- **Plan, problem form:** today's real job card and its real dialogs, with a plan put into the item's answer (nothing
  saved); dashboard Lot A's own additions to the job card are linked (`da.css`, `da-frames.js`), not copied; #337's
  dialog rule is linked from its own file (`2026-12-05-remake-which-pieces/mock/pieces-shared.css`), and its words
  `house.paysHouseNoBlank` are read from its table (`handoff-2-management.md`), not typed.
- Files: `mock/db-shoot.js`, `mock/db-frames.js`, `mock/db.css`, `mock/db-msg.sh`, `mock/db-msg.js`.
- Sample numbers (coverage, the 14 pt in the second warning, the pack of 5,000) are samples; none is labelled inside
  a screen.

## Asked of dashboard Lot A

1. **`d-shared.css`, part e (the `checks` field): on a phone the chips showed as empty tick boxes.** `styles.css:578`
   (the shop editor's check button) hides every `span` inside any `.check-chip` at ≤ 820 px, and the field's chips
   carry their words and the finish mark in spans. The script did not catch it (hidden text is not a failure for
   it); I saw it in the first d52. The fix is three lines, now in `db.css` for the dialog and the plan editor only
   (marked there); it belongs in `d-shared.css`. Any other place that puts `D_SHARED.named()` or a `<span>` inside a
   `label.check-chip` on a phone has the same fault.
2. **`.na-chip` has no focus ring** (known gap f covers `label.check-chip` and `label.sc` only). Shown in d27 with
   `.db-focus` (the dashboard's ring) and 4 px of room inside the scrolling line; without the room the line clips
   the ring.
3. **A third maker in the sample data** (`finish-data.js`, the customer's side's Lot A): d59's middle step (two raised
   foils) has nobody but Al Nour to go to, so a three-step plan would visit Al Nour twice.

## For the UX designer (where the pictures differ from the spec, or the spec is silent)

**The problem form (d52)**
1. **No pieces field.** The frames list says “its pieces field”; #337's own rule gives none for one pack (item A is
   one pack of 5,000, item B one pack of 1,000), and no charge line either. Drawn by #337's rule.
2. **Order:** title, «المشكلة في إيه؟», (in a plan: «إيه اللي هيتعاد؟»), reason, «على حساب مين؟». 5.4 says the pieces
   field comes first; #337's order is reason first.
3. On a plan's step the chips would be only what that step did (as the step's check card, 10.1).
4. Whole, the form needs about 790 px of screen at 360: taller than a 640 px phone, so #337's rule is needed, as the
   check said.

**Review (d24, d25, d31)**
5. **Phone order.** The spec says the aside sits above the proof and the buttons follow the passes box. Today's
   phone order is: checks box, proof, decision box, the rest, with the two buttons fixed at the screen's foot
   (`admin-orders.css:307-317`). The passes box takes the checks box's place in that order (one rule), so it is read
   before the proof; the buttons are always in view.
6. **The reasons are hidden on a phone's open card today** (the head keeps the number, the product and the pills).
   The new reason is read on the list row (d31) and at 1366 (d24), not in d25.
7. **«التصميم» is off screen at 360** when «التشطيبات فوق التصميم» is the chosen view (the first pick): the three view
   chips are wider than the line, the chosen one is scrolled into view, and the first chip leaves no edge showing.
   Shorter words or another order would keep a hint.
8. Chips carry names only (no finish mark): the spec's list of the mark's places has no chips, and a chosen chip is
   dark.
9. **«الورق: كارت أسود»** has no key for the label «الورق»: the black card's help line sits under today's colour
   and size row, which already reads «كارت أسود» (d28).
10. Today's method line still says “Paper printing. Use the PDF with crop marks…” on a black folder (d28, d29).
11. The two accepted warnings use `finish.meter.warn.gloss` and `finish.check.textWarn`; in English a finish's name
    keeps its capital mid-sentence (“A lot of Flat gloss”).
12. The passes box's heading reads «التشطيبات ٥ تشطيبات» (the word twice, by the spec).
13. The list is sorted as today (oldest first: #1042 before #1047); its count word is today's «نسخة».
14. d30 is two files, each the whole card, not two halves of one picture.

**Plan (d56, d20; M1)**
15. A step's header shows its passes in place of today's side name («الأمام»), as Lot A's d22 and d60 do.
16. In the editor a pass chip with its mark and tick box is wide: **one a row at 360** in d20, not one or two; five
    chips are five rows.
17. The default card (d18) has no «قسّم الكمية»: today's rule hides it for one pack.
18. d59's states: “one sent, one back, one waiting” cannot all be open at once in a plan that goes in order; coded
    as step 1 back and checked, step 2 sent, step 3 waiting.

**Messages (d15)**
19. The block sits after the method line (today's gloss line's place); only its two headers are bold.
20. A finish file's line in the files list has no wording in the spec: drawn «{n}. {pass}: link».
21. One file, three names on the black folder: today's label «الفرخ مفرود بعلامات الطي (PDF)», the block's «القطعة
    كلها مفرودة», the send panel's «دليل التقطيع والتطبيق (من غير حبر)».
22. Today's lines «من فضلك اطبعوا…», «طريقة الطباعة», «أماكن الطباعة» still say “print” on a no-ink folder and on a
    finishes-only step.
23. «، ولا على الطيّة» is in the 4.3 block and not in the words table.
24. The step block (d23) has no files' rule, no edge band and no foil line; its real text came from #1042's
    letterhead with #1047's facts put in.

## For the design-system specialist

1. `.na-chip` at desk width is 36 px, today's size and the check's own row; Lot A's script asks 40 px there. Those
   lines are left out of the script's result for d24 and d29 (the run says how many), and said here.
2. The focus ring on `.na-chip` (above, asked of Lot A), and room for it inside `.na-chips` on a phone.
3. One proposed rule: the passes box's place in the phone's order (`db.css`).
4. Plan editor: the passes row and the “in other steps” line take the step's full width, and a hairline closes each
   step (`db.css`, three rules on today's dialog; without the line two steps' chips read as one list).
5. Today's own, seen and not changed: in the plan editor the error note touches the buttons, and the fieldset's
   legend wraps over its border at 360.
6. The WhatsApp bubble is WhatsApp's look (card 21's precedent), not a dashboard part; link colour `#02628f` to
   pass 4.5:1, time stamp 12 px.

## Not checked

- Context7 could not be reached (proxy 403). Nothing here depends on a library beyond the Playwright calls Lot A's
  `da-lib.js` already uses.
- One browser only (Chromium). No screen reader, no real phone. The keyboard was not walked; the focus ring in d27
  is put on by a class, not by a real key press.
- Today's own parts are not judged by the script (only what carries `data-d`), and the script does not see hidden
  text (item 1 under "Asked of dashboard Lot A").
- d21, d53, d54 and d59 were never run.
- The lot was not re-shot in one go after the last changes: each frame was shot after its own last change.
- The dashboard has no dark mode: none drawn.
