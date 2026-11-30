# Tester C (30 Nov 2026, 03:20–03:50 UTC): personalised story book (`storybook`)

Live6 = 1262e0a, local copy, payChoice. A local Gemini stand-in (drawn face; page redraws returned with a small green
mark; failures on demand: 429, 401, 403, 500, hang, SAFETY, blockReason, text only). Synthetic SVG photos only.
Pictures in out/. Findings 1 and 2 checked by the UI/UX chat in src/app.js.

1. HIGH privacy: the child's photo is never deleted when a book order is cancelled. Cleanup (~10906–10928) only takes
   `item.status === 'shipped'`; the unordered-design cleanup skips designs with an orderId (security.js ~816). Order
   cancelled 90 days ago + `app.locals.cleanup()`: face.jpg, face-cartoon.jpg, 12 redrawn pages and PDFs remain. The
   page promises deletion 30 days after shipping or 7 days if not ordered. At launch every unpaid order cancels itself
   (`expireUnpaid` ~5343), so each would keep the photo for ever. Fix: also delete for cancelled orders (e.g. 7 days after cancel).
2. HIGH cost: (a) the 2K cover repaint (`redrawCover` ~3385) has no per-visitor limit: one IP, 15 saves = 19 paid images
   (4 faces + 15 covers); after «today's limit» covers were still painted (out/sheet-limit.png). (b) Page redraws are
   queued at order creation (`queueRedraw` ~4853), before payment: an unpaid transfer order used 11 redraws in 9 s. (c) One
   visitor can use up the shop's daily budget and a paying customer's book pauses («0 من ١٢»). Fix: count the cover in
   the per-visitor limit; start redraws only once paid; keep part of the daily budget for orders.
3. MEDIUM-HIGH: up to 180 s waiting (120 s face + 180 s cover timeouts in Promise.all) while the overlay says «حوالي ٣٠
   ثانية», full-page, no cancel (out/101-still-waiting-105s.desk.ar.png).
4. MEDIUM: every cartoon failure says «جرّب صورة تانية واضحة ووشه قدام الكاميرا» (busy, key refused, 500, SAFETY…);
   `bookResponse` only sends `failed`. No alert to the team when the key fails. No retry button; same photo twice = 2 paid
   calls (no cache). out/20-err-429.*.
5. MEDIUM: key refused after the order → dashboard «خلص (١ من ١٢ صفحة)، ١١ صفحة فضلت زي المعاينة», approval reset, the
   customer gets a "new proof" with nothing changed (`runRedraws`: done if any page). One failed page keeps the pasted face
   among painted ones; only "Redraw pages" (all 12) fixes it. out/70-review-dlim-1017.png.
6. MEDIUM: «ارسم الصفحات تاني» is one click, no question, for any staff role (Operations too): 12 paid images, the customer
   asked to approve again. Operations sees «١٢ من ٠ صفحة» because `withoutAmounts` strips `total` from the progress.
   out/130-ops-redraw-click.desk.ar.png, out/70-queue-data-ahmed.png.
7. MEDIUM: refresh or a later visit loses the made book (photo and design gone; `remember()` keeps answers only); making it
   again spends another of the 4 daily cartoons. out/82-after-refresh.px7.en.png.
8. MEDIUM: crop zoom stops at 4× (a small face can't fill the oval, no warning), no rotate button for photos without EXIF,
   the oval starts between two faces, a photo with no face is accepted. out/sheet-smallface.png, out/sheet-crops.png.
9. MEDIUM (needs the real model): the preview cover is repainted from the real photo, the inside pages from the cartoon
   face, so the cover child may not match the pages; the cartoon's style reference is always the boy cover, also for girls.
10. LOW-MEDIUM (owner decision): no hijab option; girl pictures have pigtails, the oval crops a hijab out; without AI a
   hijabi girl shows uncovered hair (out/sheet-nocons.png). With AI the page prompt repaints "face and hair".
11. LOW: after ordering the parent isn't told why a new approval is needed; after asking for changes the order page says
   «عدّلها بنفسك وابعتها تاني» but books can't be edited by the customer (out/142-order-after-changes.m360.ar.png).
12. LOW: the busy text has no box and runs over the price on phones (out/80-busy.px7.en.png, out/07-busy.m360.ar.png);
   inputs 40 px, page arrows 42 px; the photo line doesn't mention Google when AI is ticked; COD text «ادفع للمندوب كاش».
13. LOW / print questions: the 14-page PDF includes the front cover (p1) and back (p14) and there is also a cover spread
   (cover printed twice? 14 not a multiple of 4); city cut at 24 characters; an emoji in the name prints in colour.
Works well: editor, 14-page flip, RTL, English-only name rule; photo checks (type, 33 MB, blurry warning, EXIF, PNG
transparency); AI opt-in with plain wording, hidden without a key; failures never block the order; double taps guarded;
name on every page; boy/girl swap; redraws in the background, PDF refused (409) until re-approved, then correct; photos not public.
Not tested: the real Gemini (likeness, hijab, glasses, SAFETY on children, real timings), proxy timeouts, shared mobile IPs,
emails/WhatsApp, HEIC on iPhone.
