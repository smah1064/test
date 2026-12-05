# #306 raised gloss: the chief of staff's rulings on the team's questions

5 Dec 2026, 03:32 Cairo. These are the team's readings, not Management's decisions. Each one is said on the sheet he reads.

1. **Fold band on a one-panel folded cover:** drawn as 6 mm from the fold edge, labelled "Fold"; the other three edges at the edge margin. The number stays a value the printer's test may change.
2. **Pearl shimmer paper:** greyed out with gloss on, like glossy white, until the printer says it works. Neither #306 nor the research covers it, so the sheet says it is our reading, and the build file asks the Research chat to confirm.
3. **Prices in the pictures:** sample numbers that sit inside the research's own range (about EGP 105 to 190 per 100 business cards): 100 business cards Front +120, both sides +160; folded cards, 25 cards, Cover +90; 3 working days. The sheet's text says "sample numbers, not a quote". The label is in the sheet's text, never drawn inside the screen.
4. **Folded product for the first picture:** `foldedcards` (it has a side that takes gloss and one that cannot, and papers to grey out).
5. **Where the issue and the research differ** (UX spec §6): nothing is picked. The pictures use the issue's numbers as placeholders; the list goes to the Research chat with the build file, only with Management's OK to send.

## After the consistency check and the QA verdict (5 Dec, 04:26 Cairo)

The QA verdict was **fail, fixable in one redraw round** (`qa-verdict.md`, 36 findings); the consistency check was **consistent with fixes** (`ds-consistency.md`). Rulings for the redraw:

6. **Sample prices raised (replaces the numbers of ruling 3).** The gloss price includes matte lamination (EGP 60 today on business cards), so +120 / +160 left the gloss itself below the research's range. New samples: 100 business cards, **Front +180, both sides +230**; total with both sides designed and gloss on both sides: 200 + 230 = **430**. Folded cards stay: base 480, **Cover +90**, total 570 (the research gives no range for 25 folded cards; the sheet says it is a sample). Days stay 3.
7. **Fold band:** 6 mm from the fold edge at the canvas's true scale, and it must read as different from the edge margin at a glance. The design-system specialist defines its one look (existing tokens only) in an addendum to `ds-check.md`; both designers follow it.
8. **Print ghost under the Gloss layer:** one value on every picture; the design-system specialist confirms it in the addendum (readable small print is the test).
9. **Proof:** "Gloss only" shows solid shapes (the whole shape shines); "Gloss over the artwork" uses the editor's tint; the sides stack in one column when a gloss proof shows. The addendum records this so it is no longer a difference from `ds-check.md`.
10. **New state:** "gloss on, nothing glossed yet" is drawn as a new frame `g02c` (#306 point 10). **New check:** gloss over a photo is a stop; the UX designer adds its wording.
11. **Every "must fix" and "should fix" of `qa-verdict.md` and every "must fix before Management sees it" of `ds-consistency.md` is done in this round.** Where the two files disagree, this file wins, then the addendum.

## Second sheet: the black card and "let our team place the gloss" (5 Dec, 05:27 Cairo)

Management's decisions behind it: a matte black card from launch; yes to "let our team place the gloss"; gloss adds no extra days (`owner-answers.md`). Rulings on the UX designer's questions (`ux-spec-2.md`), all the team's readings until he says yes on the sheet:

12. **The chip's name:** «أسود مطفي» / "Matte black", to match the page's own «أبيض مطفي». The first sheet's text said «أسود مط»; the second sheet says the name follows the page.
13. **Black on business cards only** for now. The paper list is shared with postcards and bookmarks in the code; the build file must say the black chip shows on business cards only.
14. **Sample numbers on the pictures:** the team's fee EGP 100 flat per item; black +EGP 40 per 100 cards. Samples, said so in the sheet's text, never drawn as a label inside a screen.
15. **Draw the first way now** (black printed on white card); the way to make it is still his decision on the sheet (F1, F2), with both answers described.
16. **A team item's checkout proof has one tick;** the second tick (the gloss) comes on the proof she approves after the team places it.
17. **No days are promised anywhere** (his "B"). The wait for her approval of the team's proof is his decision on the sheet (F7).
18. **The computer panel's heading** follows the approved pictures in each language: Arabic «لمعة الوش الأمامي» / «لمعة الوش الخلفي» / «لمعة الغلاف», English "Front gloss" and its like. The checker raised the difference from the spec's «لمعة الأمام» (5 Dec, 05:37 Cairo); the pictures are what Management said yes to, so they win, and the build file already says so.
