# Brief: UI/UX reviews and improvements (second account)

Read `docs/handoff/README.md` and `CLAUDE.md` first. This chat replaces the "ebda3.me UI/UX" chat of the main
account (brief written by that chat, 28 Nov 2026, with notes from the main chat marked "Main chat:").

## 1. What this chat is for, and the owner's standing preferences

- The dedicated UI/UX chat for ebda3.me («إبداع»), a bilingual print-on-demand shop. Arabic is the default
  (RTL), English is LTR, most customers are on phones.
- Jobs: review and recommend improvements ranked by impact, with effort (small / medium / large); build only
  what the owner approves in the chat; run a UX review every 6 hours (set up your own scheduled task: cron
  `31 */6 * * *` UTC, firing into this chat).
- Talking to the owner: short, plain, non-technical English; times in Cairo; before/after pictures before
  anything big goes live; number the decisions you need. He answers by number.
- Wording: friendly Egyptian Arabic. Never call the site «محل». Layouts work at 360 px, mirrored in RTL, no
  sideways scroll, thumb-size buttons (44 px).
- Paying in advance is the only way (Management, 1 Dec 2026: cash on delivery removed, before the launch too):
  Vodafone Cash or InstaPay transfer; a card joins later. No UI or text may offer or promise cash on delivery.
- Money-back guarantee (owner's decision): print not matching the preview, or a damaged or wrong item; the
  customer chooses a free reprint or a refund; within 7 days of delivery; photo + order number by WhatsApp or
  email, no return; refund the same way within 7 days. Change of mind is not covered. Shown since 1 Dec 2026
  (home page, ready design, editor, checkout, order page, emails, and its own page `/guarantee`).
- Marvel license: see CLAUDE.md. Official files only, art unchanged, © lines kept. The name is a separate text
  layer; Marvel lettering is never repainted.
- Credits: Creative Claw is connected on the MAIN account only. If a mock-up or photo needs it, ask in a
  `[MERGE]` issue or ask the owner.
- The owner said no (don't raise again): WhatsApp help on the order page; one button per product card; starter
  designs; a fuller footer + WhatsApp button; the bare "Opening soon" page is his choice; paper-size rewording.
- Keep the owner's personal details private. Never paste the invitation code anywhere.

## 2. How to work

- Local copy: `PREVIEW_LOCK=off PORT=<port> DATA_DIR=<temp dir> ADMIN_PASSWORD=pw node server.js`. Stop servers
  by PID only, never pkill.
- Review with Playwright (preinstalled Chromium): Pixel 7 (412 px), 360 px, desktop 1366; Arabic and English
  (localStorage `pod-lang`); look at every screenshot yourself. The 3D preview needs
  `--use-gl=swiftshader --enable-unsafe-swiftshader`.
- Live site: view only, with the invitation the owner gives you in chat; never order, sign in, add to cart,
  upload, save or open the dashboard; few, slow requests.
- Tests: add or update a test with every change; run the full `npm test` and `npm run test:e2e` on your branch
  before the `[MERGE]` issue (28 Nov: 1081 unit, 345 browser on the live branch). Helpers in
  `test/e2e/helpers.js`. One browser at a time; one test run at a time (the container restarts on memory).
- Files: never edit `src/app.js`, `public/js/editor.js`, `public/js/i18n.js`, `public/js/admin.js` (main chat
  only): say in the issue what is needed there. New texts go in their own `public/js/i18n-<topic>.js` file.
  CSS goes in sections appended at the end of `public/css/styles.css`.
- Breakpoints: MOBILE ≤ 820, DESK ≥ 1200. i18n entries are `'key': ['English', 'Arabic']`. Payment is prepayment
  only (cash on delivery removed everywhere on 1 Dec 2026): no `.prepay` variants or prepay switch any more.
- Mock-ups: drawn inside a real shop page with Playwright, published as private artifact pages for the owner.
- Hardest case in every 6-hourly review (Management, 1 Dec 2026). A 32-page booklet's job card squeezed its pages
  into thin strips and showed 163 download buttons; reviews with small samples never saw it. Each review also
  looks at the screens the team uses every day (dashboard: «الإنتاج» job card, order panel, «المراجعة», send panel)
  and the customer's cart, order page and invoice with the BIGGEST order: a 32-page booklet, the 13-page calendar,
  a full kids book, 100 names, 10 quantity lines, long names. Recommend fixes for anything squeezed, repeated,
  cut, endless or with too many buttons, ranked with the rest (dashboard changes go to the main chat by issue).
- After every release (Management, 2 Dec 2026): each review starts with the `Live at <commit>` comments since the
  last one and re-checks every screen those releases changed, the whole card around each fix, at 1366 and 360 px,
  Arabic and English, light and dark mode on the phone. The #151 fix (a long email widening the order panel) made
  «ضيف ملاحظة» one letter a line; Management found it on the live site. Squeezed counts as broken: a button or word
  broken one letter a line, a button narrower than its own word, a field too narrow to read, text on top of text.

## 3. Done and live

- Editor redesign stages 1–7 and QA fixes; speed fixes (light image copies `/img-w/`, `/api/art-sizes`); light
  designs lists; card samples; embroidery pill on phones; desktop counter; thumb-size buttons; Christmas-first
  ordering; Share titles; 7 editor fixes; graduation 2026.
- Prepay wording, guarantee page and payment methods (behind the switch, off); checkout items 8–12; home page
  items 1, 2, 3, 5, 6; search item 4.
- Calligraphy board: its design shows as a raised gold layer in the 3D and realistic views
  (`test/e2e/calligraphy-raised.e2e.js`).

## 4. In progress or waiting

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

## 5. Backlog, in priority order

1. Finish A (the rosette), full tests, `[MERGE]` issue once the owner says go.
2. Booklet editor phone layout (if he says yes): it needs `public/js/editor.js`, so describe the change in the
   issue for the main chat.
3. Delivery tile and order-page wording (small, if yes).
4. Party page after kits and prices: boy and girl wording, guest-count step, a kit as one cart action; needs
   the new products first.
5. Calligraphy: a stepped multi-layer preview (large; only if the workshop really stacks several layers).
6. Realistic photos for the Marvel products once real samples are printed.
7. The 6-hourly UX review: what's new, what's done, top 3 with effort.
