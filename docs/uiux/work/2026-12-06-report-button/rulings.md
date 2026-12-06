# Rulings by the chief of staff: #386 «بلّغ الفريق التقني»

## Ruling 1 (6 Dec 2026, after the study)

The helper's eight points in `questions.md` ("For the chief of staff to rule") are accepted as recommended:
1. Placement: on a computer a labelled button in the top bar before «English»; on a phone an icon button (44 px) in
   the top bar beside the search, and the full words with «بلاغاتي» in «المزيد». No floating button.
2. A small count on «المزيد», on the top-bar button and on the «بلاغاتي» entry when one of my reports changed.
3. «بلاغاتي» sits at the account end of the menu and the sheet for every role; Management's list «بلاغات الفريق» sits
   in «التقارير والإعداد», with a count on «اليوم». Both add entries to the menu order approved on #293, so the
   picture shows the menu and the sheet says so under "Decided for you".
4. The emergency (shared password) login may report; its reports say «الإدارة (دخول الطوارئ)».
5. A folded line "see what is sent" lists the items in words, with the "never sent" line. No tick to leave items
   out (#385 decided they go with the report).
6. A typed report is kept in the browser if sending fails or the session ends, and handed back after sign-in.
7. Up to 3 screenshots; each can be removed and opened large before sending.
8. «بلاغاتي» shows open reports first; fixed ones under a chip; the person cannot delete a report.

## Ruling 2 (build notes that come from the study, not design decisions)

- "Last actions" go as labels only (what was done and where, refusals with their reason): never typed values,
  customers' names, phones, amounts or the person's IP.
- The page address is stripped of any one-time token before it is saved.
- The form says in one line that a screenshot shows whatever is on the screen, so the person can crop or skip it.
- The report routes need a right every login holds; today a route not listed is Management-only.
- The dashboard has no paste-an-image handler and no bell today; both are new work for the builder.

## Ruling 3 (6 Dec 2026, on the spec's five open points)

All accepted as recommended: the screenshot may be cropped with Review's crop dialog if the design-system specialist
confirms it fits (otherwise remove and re-add only); the «اليوم» card sits in «محتاج منك دلوقتي» only when a report
stops someone's work, and among the quiet numbers otherwise; the limits (letters, pictures, size, how many reports in
how many minutes) are the main chat's to set, the spec's numbers are proposals; the person has no reply box until
team messaging (#384) and uses «ابعت بلاغ جديد عن ده»; «فيه رد» also covers a fault answered but not yet fixed, and
«اتصلح» shows only when the fix is live. Kind and "is it stopping your work?" are both required with nothing chosen
at the start.

## Ruling 4 (6 Dec 2026, on `ds.md`)

- `ds.md` is accepted: existing dashboard parts everywhere; one shared part B1 (the answer bubble, lifted from
  «مشاكل العملاء»); the status tag tones as written (neutral «وصل», amber «بنبص عليه», blue «فيه رد», green «اتصلح»,
  red «موقّف الشغل»).
- The form is the dashboard's sheet on both widths: full screen on a phone, a side sheet on a computer (R13 changes
  from a centred dialog).
- No crop inside the form. Each picture has two buttons, open large and remove; `rep.shots.crop` is dropped and the
  warning tells the person to crop the picture in their photos first, or leave it out.
- On a phone the search box uses the short placeholder («دوّر») so the icon button fits at 360 and 320.
- The report icon also sits in the head of the job panel, because the panel covers the top bar and that is where a
  button often "does nothing". Inside a dialog there is no icon: the person closes the dialog and reports; the
  report still names the screen.
- Fields are 16 px so an iPhone does not zoom; the footer must stay above the keyboard (build check on a real
  Android phone and an iPhone).
- On a computer «بلاغاتي» sits at the account end of the side menu, outside the work groups.

## Ruling 5 (6 Dec 2026, after looking at all 24 pictures)

The pictures are accepted, with two fixes and these rulings on the designer's points:
- **Fix 1, the deletion line:** on an open report the card says the rule («الصور والتفاصيل دي بتتمسح بعد ٩٠ يوم من ما
  البلاغ يتقفل», the fold's own sentence); the date («هتتمسح يوم …») shows only once the report is closed. R12-scrolled
  shows report 12, which is open, so it changes; R14 the same if the line shows there.
- **Fix 2, the heading on Management's card:** the person's words are headed «اللي اتكتب في البلاغ» (new key
  `rpl.wrote`, "What the report says"), not «اللي كتبته», which speaks to the writer.
- Order and job numbers are shown as the dashboard shows them today («POD-1007»).
- The failed and refused notes sit in the form's footer so they stay in view; chips wrap; the picture's two buttons
  are icons with spoken names.
- The language, device and browser values and the names of the last actions are data, not interface words: they
  come from the site's own labels (the activity log's). The spec lists them as such, with the two examples.
- R13 is two pictures (the top bar, and the form as the side sheet): accepted. The extra picture `-nomatch` stays in
  the folder and is described in words on the sheet.

## Ruling 6 (6 Dec 2026, after the final review: pass with fixes)

1. **What "closed" means (his answer 77 A: "90 days after the report is fixed or answered").** There is no status
   called closed. The pictures and saved details are deleted 90 days after the report's last answer or its fix,
   whichever is later; a new answer starts the 90 days again. The sentence says exactly that and the word «يتقفل» is
   dropped. The dated line shows once a report is «فيه رد» or «اتصلح».
2. **"Open"** (the «مفتوحة» chip, Management's count, the card on «اليوم») means not yet answered or fixed: «وصل» or
   «بنبص عليه». The red tag «موقّف الشغل» stays until the report is «اتصلح» for a fault, and until «فيه رد» for the
   other kinds.
3. **Sample data:** report numbers rise with time. Report 12 (6 Dec, 12:10) is the newest; the others get lower
   numbers and earlier times.
4. **Neutral Arabic where it is easy** (the UX designer rewords): the stopping answers become «أيوه، الشغل واقف» and
   «لا، الشغل ماشي» or better; the hints and the help line avoid addressing a man only.
5. One word for the fixed status everywhere: «اتصلح» on the tag and on the chip.
6. On Management's list the kind and person selects sit in one row at 360 if they fit, each with a visible label.
7. The letter counter reads in the order `ds.md` gives.
8. The sample "last actions" of report 12 show taps and opens, not a refusal (the fault there is a server error).
Ruled as they are: the computer form's paste hint and fold are below the picture's edge and stay in words; the
English screens stay in words; the restored draft, loading and error states, the other refusals, a fixed report
opened and the computer's «بلاغاتي» stay in words on the sheet.

## Ruling 7 (6 Dec 2026, 17:37 Cairo): the build file's three open points

1. **A report never answered or fixed** keeps its pictures and saved details while it stays open: Management's
   answer 77 A starts the 90 days at the last answer or the fix, so there is nothing to start them. The build file
   says so plainly. It is not a new question for him.
2. **How the tech team writes answers and status changes** has no screen in this design and is the main chat's to
   build (#385: it reads new reports in its hourly check and answers in the dashboard). The build file only fixes
   what the team member and Management see once an answer or a status exists.
3. **The WhatsApp line to Management** names the report's number and the person as the dashboard names them (display
   name and role), no details of the report. It goes only to Management, who already see this on their list.
4. `ux-spec.md` rules 7 and 12 still carry the old stopping words and the old refusal sample: the reviewer brings
   them in line with section 4 and ruling 6.

## Ruling 8 (6 Dec 2026, 17:39 Cairo): after the build file's check

The reviewer's verdict is "ready to post" (`qa-handoff.md`). Its four points are ruled as it recommends: the shared
answer bubble may reuse the «مشاكل العملاء» styles; two check steps need the main chat's own test tools; the links
keep the repository's path; a Management login that reports "stopping my work" still gets the WhatsApp line.
