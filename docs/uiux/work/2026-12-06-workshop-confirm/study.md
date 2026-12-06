# Study: a printer or workshop confirms a job itself (#353)

Read only. Task 2026-12-06-workshop-confirm. "Read" = I opened the code or doc. File names only where they help.

## 1. Today, from "send" to "received and checked"

| # | What happens | Who moves it | Where I read it |
|---|---|---|---|
| 1 | The piece waits in «مستني يتبعت» (status `queued`). Only a paid, not cancelled order can be sent. | the system | app.js `dtfOpen`/`sendCheck` comments |
| 2 | **Send panel:** pick the printer or workshop (the product's list, #143, with price, jobs out, on-time %), channel (WhatsApp or e-mail), the agreed day (typed by hand each time, not in the past), «محتاج عينة» yes/no, a note, blanks slip. Several pieces: one WhatsApp message, one agreed day, WhatsApp only, and only for pieces not already out (#286). | a team member | app.js POST `/items/:id/send`, `/send-many` |
| 3 | The job gets a **trip**: `state: away`, `step: sent`, `due`, a story (`log`, last 80 lines, each with who and when). The piece becomes `printing` («بنجهّزه» for the customer). A plan's step N gets its own trip. | the send | `sendRecord` |
| 4 | **WhatsApp:** the site only builds a wa.me link; the team member opens it and presses Send in WhatsApp. The site cannot know it was really sent or read. **E-mail:** sent by the site; files attached if under 10 MB. | the team member | `whatsapp`/`emailTo` |
| 5 | The message holds: order number, product, size/colour, method, quantity, agreed day, note, express and sample lines, and the file links (signed, 30 days). I did not find the customer's name in it (I read the line builder only in part). | - | dispatch.js `whatsappText` |
| 6 | After talking to them, the team moves the step by hand: «اتبعتت» → «استلموها» → «شغالين» → «جاهزة للاستلام». Same word list the job card already has. If «محتاج عينة»: working, ready and back are blocked until a sample photo (added by the team) is checked as fine. | any signed-in team member | `house-step`, `sampleWaits` |
| 7 | «رجعت» (`house-back`) → `state: back`. If our blanks are at that house, the storekeeper's count comes first. | the team | `house-back` |
| 8 | The check: «سليمة ✓» or «فيه مشكلة: يتعاد» (remake, house pays by default). A planned piece is finished when every job is checked. | the team | i18n `hj.a.ok`, plan notes |

**Late today:** red only. `late` = still away, step not «جاهزة», agreed day before today; it counts in `houseLate` on «اليوم» and sorts first in «عند المطابع والورش». «جاهزة للاستلام» stops it counting as late. There is also a count for "agreed day after the customer's day" (#123) and for "sample arrived". Nothing exists before the agreed day passes, which is exactly the 4-day failure.

**Roles:** Management = role `owner`; Operations sends and checks. The step routes use the general admin gate; I did not read which per-role permission each needs.

## 2. What exists and this feature should reuse
- **The three taps already exist as steps** (`received`, `working`, `ready`) with words: «مستني تأكيدهم» (`hj.st.sent`), «استلموها», «شغالين», «جاهزة للاستلام», and log lines «أكدوا الاستلام» etc. The workshop's page calls the same step change.
- **The timeline log already records who** (`by`); a workshop's tap needs one more kind of "who".
- **Link pattern A, stateless:** `/dl/:token` = signed (HMAC), expires, `noindex`, rate-limited, bad link = «linkExpired». **Link pattern B, stored:** the customer proof link is a random token on the item, no expiry, `noindex`. Both are public with no account. A per-job link would copy A or B.
- **The wa.me builder** and a «واتساب» button on each house header (`hj.wa`) with the house's number, already checked (`whatsappDigits`).
- **Late pill, `houseLate`, `houseAfterCustomer`, the «اليوم» counts, the job-card row and its pills**: amber and red are new colours on existing places.
- **`businessDaysAfter`** treats **Friday and Saturday** as the weekend (customer delivery days). `finToday()` is the Cairo day.
- **The product's makers list** (`/items/:id/printers`) gives the "another printer or workshop" suggestion: same kind of work, price, jobs out, on-time %, last job.
- **Houses' record** (on time %, average days) can be fed by the new taps.

## 3. What does not exist
- Any public page for a printer or workshop; any token for one job or one message.
- A clock: "end of the working day", a cut-off hour, public holidays in production rules (I found holidays only for marketing; not checked further).
- Amber, «مستنيين تأكيد» as a separate alert, a no-news list, a red state for Management only, any alert aimed at Management alone.
- «مش هنلحق» in any form. A way for a workshop to say a reason.
- Any message or e-mail to Management about a job (I did not read `notify.js` for this; the dashboard only counts).
- A reminder button on each job row (only on the house header).
- A "last news" date: it can be read from the last line of the job's story (sent, step, note, sample), not stored on its own.

## 4. Edge cases the design must cover
1. **Several jobs in one message** (#286, up to several orders): today each piece has its own trip and the message holds all links. One page per message or one per job (question 41).
2. **A work plan's steps:** each job of each step is a separate trip and may go to a different maker; step 2 only starts after step 1 is checked. A page must say which step and part ("step 2 of 3, part: back").
3. **Sent again** (corrected file) keeps the story and samples, resets step to «اتبعتت»: the old link must either follow the newest send or stop working.
4. **Moved to another maker:** the first trip is kept as "moved". The first maker's link must stop; their page must say "this job moved" and show nothing.
5. **A remake:** a new trip after a bad check; new link, new agreed day.
6. **Sent by e-mail:** the link goes in the e-mail; the same page. The e-mail has no one-tap reminder (no wa.me); the reminder then needs a WhatsApp number or an e-mail option.
7. **The link forwarded:** anyone holding it can tap. So: no personal data on the page, no money, the agreed day can never move, nothing taps backwards after the job is back, every tap logged with time.
8. **A workshop with no smartphone data:** the page must be small (no big images, loads under a slow connection, works without sign-in, no app); a printed/typed fallback is the phone call as today, and the team can still tap for them (marked "by the team after a call").
9. **Friday and Saturday, holidays:** "same working day" and "next morning" must skip them; a job sent Thursday evening is amber on Sunday morning. The agreed day itself may fall on a weekend: the rule "on or before" still holds.
10. **The page opened after the job came back** (or the order was cancelled): a calm read-only line, no buttons. A cancelled order's job still out stays the shop's to follow (#120): the page says "stop, order cancelled" only if Management wants that (not asked: designer's call below).
11. **Sample wanted** («محتاج عينة»): «شغالين» and «جاهزة» are blocked today until the team checks the photo. The workshop's taps must follow the same block or say why.
12. **A tap undone** (wrong button): today the team can put a step back; the workshop needs a short undo.
13. **Two taps at once / old page open:** the server answers "job moved" (409 `jobMoved`); the page shows the true state.
14. **A date "on or before the agreed day":** the picker must refuse a later day on the page and on the server. The agreed day stays Management's and the team's.

## 5. What I read, and what I did not
**Read:** CLAUDE.md; the brief, source issue, owner answers; writing guide; lean rules; no-inhouse plan; `src/dispatch.js` (links, house cleaning, message text); in `src/app.js` the send, send-many, house-step/back/plan/note/sample, house-jobs, «اليوم» counts, proof link, `/dl/` routes; `src/products.js` business days; `src/roles.js` role names; the job-card words file (in part).
**Not read / not checked:** Context7 (proxy 403, not needed for this study); the per-role permissions on each step route; `src/notify.js` (owner alerts, e-mail to Management); the front end that draws the job card and «اليوم» (admin.js, only the late helpers); the line builder in dispatch for customer data (only partly); public holidays; issue #353's other comments (none exist: REST check) and other recent issues (GitHub GraphQL blocked, only the REST comments of #353 read); a live walk with Playwright (not needed for a study).
