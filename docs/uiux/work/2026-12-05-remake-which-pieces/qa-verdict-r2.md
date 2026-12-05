# Design QA: R2, names lists and photo sets (#337, frames r20–r29)

QA reviewer, UI/UX account, 5 Dec 2026, evening.

**What I read:** ux-spec §11 (with "Changes after the design-system check" and "Wording after the frames"), ds-check R2,
ds-consistency "R2 frames", rulings 18–20, owner-answers.md, notes-G "R2b fix round", notes-F R2, CLAUDE.md.

**What I opened:** all 33 frames r20–r29, from contact sheets and then zoomed.

**How I measured:** Playwright (Chromium, 360 × 780) on the shared `pieces-shared.css/js` with the dashboard CSS, using a
60-name `buildTicks` dialog in my own scratch page. I did not start a server and did not touch the working tree, src/,
public/ or /g-data-r2.

Context7 was unavailable (proxy 403); it was not needed.

## Verdict: PASS WITH FIXES

The journeys hold on both sides:
- She ticks names or photos.
- Management gets her ticks filled in, a search and one note.
- The check, the queue row, the band and the maker's message carry only those names or photos.

Every state in §11.4 is drawn: none ticked, all, same name twice, long name, 60 rows with «اعرض ١٠ كمان», failed thumbnail,
no match. The owner's rules hold:
- «المطبعة/الورشة» is used for the maker.
- There is no «مورد» and no amount for Operations.
- Paper items use the radio label without the spoiled-blank clause («تتعاد ببلاش» only), per §10.9.
- There is no in-house printing, and prepayment only is untouched.

The two must-fixes are about wording; the layout needs no redesign.

**Measured at 360:**
- Nothing goes sideways: page 360, dialog 328/328, no console errors.
- Every target is at least 44 px: tick rows 51 px (71 px for a two-line name), the whole row is the label, search 288 × 44,
  «كلهم فيهم المشكلة» 139 × 44, «شيل الكل» 60 × 44, «اعرض كمان» 262 × 44.
- «شيل الكل» is `--ink` on `#eceef3`, 15:1.
- There is one focus ring, the row's (r29-more, `.ap-tick:has(input:focus)`).
- The photo details read «١٣ × ١٨ سم، ٣ نسخ»: an Arabic comma, no «·» beside Arabic digits. The code uses « · » only in
  English.
- «أسماء» is used in every frame and mock line; «أسامي» appears only in a comment in `f-r23.js`.

## Issues

| # | Frame, place | Problem, and what it should be | Severity | Who |
|---|---|---|---|---|
| 1 | r25-ar-360, r25-end, r29-thumb: the hint «العميل اختار: الصور ٧، ١٢ (نسختين)» | «(نسختين)» is the **total** of her copies (1 + 1), but it sits right after «١٢». Everywhere else (the note's list, `listOf`, spec §11.2's card example «الصور: ٧، ١٢ (نسختين)») a bracket after a photo number means **that photo's** copies. So Management reads "photo 12, two copies" and then sees photo 12's stepper at 1 of 3. One rule everywhere: **copies follow a photo only when more than 1, as «١٢ (نسختين)»; the total copies appear only in Management's total line.** Here the hint becomes «العميل اختار: الصور ٧، ١٢». `photosPick()` builds it the same way as `listOf`. | must fix | UX designer (rule and spec §11.2/§11.3 words), designer G (`photosPick`, re-shoot r25 ×2 and r29-thumb) |
| 2 | ux-spec §11.5 and "Wording after the frames" | The key tables still say «أسامي»: `help.whichNames`, `help.namesGone`, `help.namesLabel`, `remake.namesLine`, `T.redoNames`, `file.redoNames`, `remake.whichNames`, and `remake.checkNames.few` «الـ{n} أسامي». Ruling 20 says «أسماء» everywhere, and the main chat builds from these tables. Change every one to «أسماء» / «الأسماء» («الـ{n} أسماء»). | must fix | UX designer |
| 3 | Build note (§11.7), question 2 | Management's ticks and copies **are pre-filled from hers** (`buildTicks` takes her pick, `{7:1, 12:1}`): photo 12 shows 1 because she chose 1, not because ticks start at 1. Say it in one line: «Management's step opens with her names and photos ticked and her copies set; a photo Management ticks newly (or at the check) starts at 1 copy (ruling 18 f).» That is the right behaviour: she saw the print, and Management changes it only when they disagree. With issue 1 fixed, nothing on screen contradicts it. | must fix (one line) | UX designer |
| 4 | r22-ar-360 (her «اخترت صورتين من ٣٦: ٧، ١٢») against r25 (Management's «هتتعمل تاني: صورتين (نسختين) من ٣٦ (٧، ١٢)») | Question 1: both count **photos** the same way («صورتين من ٣٦») and list the same numbers. Hers says nothing of copies, which is right for 1 each. Under issue 1's rule, a photo she chose with 2 copies shows «١٢ (نسختين)» on both sides. No other change. | note (fixed by #1) | — |
| 5 | r29-long-ar-360, the note «(منى سامي، يوسف عادل، عبد / الرحمن محمد إبراهيم السيد الشرقاوي)» | A name breaks in the middle («عبد» / «الرحمن»). `.ap-chosen-list bdi { overflow-wrap:anywhere }` lets any name break anywhere, which I reproduced in Playwright. Make each name `white-space:nowrap` and allow a break only inside a name longer than the line, so the long name starts on its own line. The same applies to the queue line. | should fix | designer G |
| 6 | r21-en-360, r21-scrolled: the chosen line | The Arabic names are joined with a Latin ", " inside a right-to-left run, so the comma sticks to the wrong name and the space sits on the wrong side («يوسف عادل ,منى سامي»). Join the Arabic names with «، » (the names' own script), or give each name its own isolate with the separator outside. | should fix | designer G |
| 7 | r23-ar-360 | Two moments in one frame. Her report card stops at «اتبعتت» (sent, 4:37 pm; «بنراجعها» and «اتحلت» empty), yet the item below says «بنعمل تاني: …». The report should be at its «بتتعمل تاني» step, as r12-report shows. Keep the caption «عينة: ٧ أسماء». | should fix | designer F |
| 8 | r22-ar-360: the failed thumbnail on **photo 9** | Spec §11.8 and G's r29-thumb use **photo 21**. Use one sample. | should fix | designer F |
| 9 | r27-end-ar-360 | Byte-identical to r27-ar-360 (same md5). Remove it, or shoot the dialog's foot. | should fix | designer G |
| 10 | r29-longoff vs r29-long | The long name fits in two lines, so "two lines then «…»" never shows. The clamp state is not really drawn. It is only for the build file: say so in the notes, or use a 60-character sample. | note | designer G |
| 11 | r26 (question 3): names «المشكلة: الطباعة مش زي التصميم», photos «المشكلة: وصلت مكسورة أو فيها عيب» | Honest. §11.8 has two reports of two kinds (names faint → "print"; photos scratched → "damaged"). Each message gives its report's **kind words only**, never her note, as ruling 19b and r14 require. Her note shows only in the team's row and band (r28), which is right. | note | — |
| 12 | r28-row-ar-360 (question 4) | Otherwise it is the live row, in the same order as today and r13: the amber redo line, then «طباعة Cairo Print House،», then the reason line, the chips (×٢) and today's two buttons. Only the «، » after the amber span is gone, because the names sit on their own line. Accept it. The line still ends visibly, and a comma at the start of the next line would be worse. | note | — |
| 13 | Question 6, the 200-name gap | No frame promises more than 200: the biggest list drawn is 60. But **every Management frame (r24, r25, r27, r28) shows names of an item already delivered**, and today the dashboard gets **no** names once an item has shipped, not merely the first 200. The build note must say "all names of a shipped item, up to the list's 1,000" (§11.7 says it; handoff.md has no R2 part yet). The search over all rows and «اعرض {n} كمان» depend on it. | note (build note) | UX designer |
| 14 | r26-names-en-360: «(2 of 60): منى / سامي, يوسف عادل» | The phone wraps a name inside the WhatsApp text. That is the reader's app, not ours. Nothing to fix. | note | — |
| 15 | r24-ar-1366 | The charge line is out of view at 1366 (below the radios). r24-end-ar-360 shows it. Fine for the build file; don't put r24-1366 on the sheet for the charge. | note | — |

## Answers to the six points
1. **Copies wording:** the photos are counted the same on both sides. Copies are not said the same way yet: issue 1 fixes
   it with one rule (per-photo copies only when more than 1; totals only in Management's total).
2. **Pre-fill:** Management's ticks and copies already pre-fill from her pick. The confusion comes only from the hint's
   «(نسختين)» (issue 1). Keep pre-fill. The build note says "start at 1" only for a photo Management ticks newly
   (issue 3).
3. **Two problem kinds:** honest to §11.8 and ruling 19b (issue 11).
4. **The queue row:** still the live row apart from the dropped separator, which is accepted (issue 12).
5. **The detail checks:**
   - No « · » beside Arabic digits.
   - «أسماء» in every frame, but the spec tables still say «أسامي» (issue 2).
   - «شيل الكل» is 15:1.
   - There is one focus ring.
   - A name breaks mid-name in the note (issue 5) and the Latin comma lands on the wrong side in English (issue 6).
6. **The 200-name gap:** no frame promises more than 200, but the frames rely on names of delivered items (issue 13).

## Re-confirmation after the fix round (5 Dec 2026)

**Verdict: pass.** Every must-fix, the build-note point and the five should-fixes are fixed in the frames and the spec, and nothing around them broke. Nothing is left to fix. Two notes stay notes.

How I checked: I opened the re-shot frames r20–r29 (33 files) side by side and zoomed on the hints, the brackets and the maker's photo line. I also grepped the spec.

**Must-fix and build note**
1. Issue 1, the hint copies rule: met. r25 and r29-thumb both read «العميل اختار: الصور ٧، ١٢», with no copies. The copies show only per photo («٣ نسخ» under photo 12) and in Management's total line «صورتين (نسختين) من ٣٦ (٧، ١٢)». This matches spec §11 "Copies rule".
2. Issue 2, «أسماء» in the tables: met. `grep -c أسامي ux-spec.md` = 0.
3. Issue 3, the build note: met. §11 "For the build note" carries the pre-fill from her pick, the "starts at 1" rule (only for a photo Management ticks newly, and at the check), and the names gap (none after shipping, the first 200 before).

**Should-fixes**
- Issue 5: met. In r29-long, «عبد الرحمن محمد إبراهيم السيد الشرقاوي» starts its own line, the brackets sit on the first and last name, and nothing breaks mid-name.
- Issue 6: met. In r21-en-360-scrolled the line reads «يوسف عادل، منى سامي».
- Issue 7: met. r23 shows the three steps ending at «بتتعمل تاني» (4:37, 4:52, 5:10 pm).
- Issue 8: met. The failed thumbnail is photo 21 (r22-ar-360-scrolled). Photo 12 is at 1 of 3 (r22-ar-360), and photo 30 «نسختين» is unticked (r22-ar-360-unticked).
- Issue 9: met. r27-end is now a 720 × 1280 shot (360 × 640 at 2x) with its own content, and its checksum differs from r27.

**Ruling 21f (r26)**
- Arabic: «الصور اللي تتعاد بس: ٧ (١٠ × ١٥ سم)، ١٢ (١٣ × ١٨ سم).»
- English: "Only these photos are remade: 7 (10 × 15 cm), 12 (13 × 18 cm)."
- In both languages the bracket gives the size only, and neither has «×١». The «×١» left in the spec belongs to the R1 size lines («أسود M ×١») and is correct there.

**Nothing broke**
- Bare photo numbers «٧، ١٢» take the line's direction in r22, r25 and r29.
- The names' inline boxes hold in r29-long.
- r28's queue line reads «يتعاد: اسمين من ٦٠ (منى سامي، يوسف عادل)».

**Notes (no owner action)**
- In r26-photos-ar-360, WhatsApp wraps the last bracket so that «سم).» falls on the next line.
- In r26-names-en-360 (issue 14), WhatsApp also wraps between «منى» and «سامي».
- The phone wraps this plain text, so the design can't control it.

Context7 was not needed (it is unreachable through the proxy in this session).
