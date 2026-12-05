# UX spec 2: the black card and "let our team place the gloss" (#306, second sheet)

UX designer, 5 Dec 2026. Reading and writing only: no code, no server, no live site, no screenshots.
Read: `owner-answers.md` (G3, G4 and "B" of about 05:25), `cards.md`, `ux-spec.md` (§4, §5, §7, §10), `rulings.md`, `ds-check.md` with its addendum, `qa-verdict.md` (finding 28, "For the second sheet"), the research (read only), and the code (§6 of this file).

Numbers in `{…}` are placeholders. Prices in pictures are samples, not quotes (as ruling 3 and 6).

**Time (Management, "B", 5 Dec):** raised gloss adds no extra days for the customer. Nothing in this file shows or promises extra days, for gloss, for the black card or for the team's work. «بينتج مخصوص ليك» stays. The old `gloss.days` line is replaced by `gloss.made` (§4). The only wait this file describes is the customer's own step: she approves the proof, then the order goes to the printer.

---

## A. The matte black card from launch («أسود مطفي»)

### A1. Users and goal
- Customer on a phone (360 px), Arabic first, ordering business cards. Goal: a black card where her name or logo shines, and to see before paying what she will really get.
- She knows paper choices (a row of round swatches), the Print | Gloss switch, the check chip. She does not know the two ways to make a black card.
- Management decides how it is made (F1). Operations sees it on the job like any paper.

### A2. The paper chip and its price
- A fourth swatch on the business-card paper row, after kraft: black. Name «أسود مطفي» / "Matte black" (the row already says «أبيض مطفي»; see question 1). The product's own list, not the shared list: `PAPER_FINISH` is also used by postcards and bookmarks (products.js:2125, :2200), so adding black there would add it to them by accident (question 2).
- **Price: a placeholder `{n}` per pack** (like lamination, products.js:1083-1085). Today a colour swatch carries no price (editor.js:4727 builds it from name and hex only), so the price shows in the line that names the chosen paper: «أسود مطفي +{price}». With `{n}` = 0 nothing shows. The price is Management's, from the printer's quote. The back of a black card is black too, even if she leaves it empty (A4), so the chip price covers both faces and the second-side price is not added on top.
- No "days" text for black. Same time as every card (Management).

### A3. What cannot be chosen with it
| Choice | With black |
|---|---|
| Gloss | Allowed. Black is matte, so it is not greyed (`gloss.tag` goes only on glossy white and kraft). |
| Lamination, gloss on | Same rule as the first sheet: matte is set and included; none and glossy are greyed. Nothing new. |
| Lamination, gloss off | As today (none, matte, glossy). No new rule. Printer's test may add one (question for the printer, not for the pictures). |
| Different colour on each face | Not possible: paper is one choice for the whole card. One help line says so (`black.both`). |
| Size, quantity, sides | Unchanged. |
| Ready designs | Offered as today. Library art that has a light copy uses it on black (`artToSwap`, editor.js:5069); build must check it runs when the paper changes (not verified). |

### A4. Print side on black: what works, what does not (checked in code)
**Already works**
- The canvas takes the paper's colour for surface (editor.js:644). New text and shapes start white on a dark surface (`inkFor`, :645, used at :1813, :1991, :2077).
- The print-edge line turns white .8 and the size label pale on a dark surface (:1043-1044, :1129). The hint on a blank canvas has a light version (:3532).
- Bleed (blue), safe line (green) and red problem outlines are bright enough on black (estimates: about 4:1, 5:1 and 3.7:1; the UI designer and QA confirm).
- A dark word on black already gets a "hardly shows" warning (`check.inkOnColour`, :5696-5754).

**Does not work, or is new**
1. **The black must be printed (way 1).** Today the card's colour is only on the screen. Business cards are not `fullPrint` (products.js:3749-3754) and the "Background" rectangle that carries a dark ground into the print exists only for ready designs on those products (editor.js:2104-2112, :2229-2245). Without it she sees a black card and gets a white one. So choosing black adds a **locked «Background» layer** (black, into the bleed, both faces), shown in the layers list as «خلفية سودا». Choosing another paper removes it, with a toast and undo.
2. A side with nothing on it must still print black on the back (way 1). Today an empty side is not printed (`has()`, :5826).
3. The existing warning says "garment" (`check.inkOnColour`, i18n.js:1144). Cards need their own words (`black.check.ink`).
4. Violet gloss tint is only 2.7:1 on black (ds-check C). The white halo is already required; on black it carries everything (A5).
5. The white default ink is **wrong for the all-black card** (way 2): white does not print there (no white ink on digital printing; confirm with the printer).

### A5. Gloss side on black (light marks)
Requirements for the UI designer (values are theirs, from existing tokens):
- **Tint:** must be told apart from the no-gloss zones **in grey scale at 360 px**. On black both would be white hatching, so: gloss = violet fill raised ({.35} or more) + 1.5 px white halo outline + the sparkle mark; no-gloss zones = white hatch .8 at the opposite angle (finding 28) + its label.
- **Zone labels** («حافة») stay white pills; they read on black.
- **Trim line** white .8 (finding 28). The meter and pill are page chrome, unchanged.
- **Fold band:** not on business cards, so not drawn now. For later (cards that fold): the band is a light flat fill; draw the dash-dot line on the band's side of the edge, not on the black side (`#4a5160` on black is about 2:1; on the band about 6:1).
- **Print ghost** at 50% (addendum): light ink at 50% on black stays readable; dark ink on black is invisible and already has its warning.

### A6. The two ways to make it (decision F1)
| | Way 1: black printed on white card | Way 2: card black all through |
|---|---|---|
| Any design | Yes: light text, photos, colours all print as on screen | No: colours show only faintly; white cannot print; suits gloss-only designs |
| Cut edges | A thin white line may show | Black |
| Blank | None new: white card we already use | A new blank («خامة سادة»), from us or from the printer; stock, recipe, cost |
| Preview matches the print | Yes | Only if the preview shows the faint colours (guarantee: print must match the preview) |
| Gloss | Printer's test (one designer warns about gloss on black) | Same test, and the printer must say gloss sticks on that stock |
| Editor work | Locked black Background layer, one reworded check, one notice | The above plus: no white default ink, a "faint colours" check per side, a preview and proof at the card's real strength |

**Recommendation: way 1 at launch.** Customers can use any design, it needs no new blank and no new stock, and the preview stays true. Way 2 later as its own choice («أسود كامل»), only after a printer tests it and Management decides on the blank. Both are drawn in `b00`; pictures `b01` to `b04` show way 1 and `b00` shows way 2's differences. If Management picks way 2, `b01`, `b02` and `b04` are redrawn (help line, ink warning, faint-colour preview).

### A7. Preview and proof on black
- **Preview (3D and flat):** the card is black; the shine is the white band inside glossed shapes plus the light rim (addendum 3). The dark shadow does not show on black, so the rim and band carry it. It must **not look brighter than a real black gloss** (real spot gloss on black shows mostly as the card moves in the light). One line under it: `black.pv.note`.
- **Proof, three views:** "Artwork" shows the black card with the print (way 1: as printed). "Gloss only" is the usual solid shapes on white. "Gloss over the artwork" is the tint with halo on the black card. Lines: `black.pv.note` and `black.edge` (white edge) in the proof summary. No third tick.
- Way 2 only: "Artwork" is drawn at the faint strength it will really have, with `black.pv.solid`.

### A8. Checks that change on black
| Check | Way 1 | Way 2 |
|---|---|---|
| Dark ink on black (`check.inkOnColour`, warn) | Same logic, new words `black.check.ink` | Same |
| White cut edge | New notice (not a check): `black.edge` under the paper row and on the proof | None |
| Colour print is faint | None | New warn, one line per side + "and {n} more" (`black.check.solid`); white is its own line (`black.check.white`) |
| Gloss checks (size, line, gap, edge, photo, 30% and 50%) | Unchanged | Unchanged |
| Empty side | Prints black: no "blank side" stop for the back | Same |

### A9. States (black card)
| State | Screen | What she sees | What she can do |
|---|---|---|---|
| Default | Sheet | Row of four swatches, white chosen | Tap black |
| Black chosen, gloss off | Sheet, canvas | Name line «أسود مطفي +{price}»; help line (way 1); canvas turns black; toast `black.bgOn` with «تراجع»; layer «خلفية سودا» locked | Design; undo |
| Black chosen, gloss on | Sheet | Nothing greyed because of black; matte lamination included line as before | Go on |
| Black chosen, design already has dark ink | Check chip | Amber, red outline on the word, `black.check.ink` | Change colour |
| Change from black to another paper | Sheet | Toast `black.bgOff` with undo; light ink on white paper gets today's warning | Undo |
| Empty back | Canvas | Back tab shows black; `black.back` under the tabs | Design it or leave it |
| Remove the black layer by hand | Layers | Delete is off; tap shows `black.locked` | Change the paper |
| Sold out black (blank stock) | Sheet | Existing dashed swatch and «خلصان» | Pick another |
| Server refuses black on a product that has none | Cart | Existing `badOption` | Pick another paper |
| Loading | Canvas | Black fills before the layers load (no white flash) | Wait |
| Offline | | Existing request-failed message | Retry |
| Phone set to dark | Page | Page stays light; only the card is black | |
| Biggest case | | 1,000 cards, both faces, long Arabic name glossed: black on both faces, price with thousands separator in Arabic digits, grouped check lines | |

---

## B. "Let our team place the gloss" («سيب فريقنا يحط اللمعة»)

### B1. Users and goal
- Customer who uploaded a finished design as **one picture** or PDF page: she cannot tap its parts (`gloss.onePicture`). Goal: still get raised gloss, without learning the tool, and approve where it goes before it is made.
- Team: **Operations («التشغيل») and Management** (`review.work`, roles.js:78, :149-156). Finance and Warehouse do not see «المراجعة». Goal: place the gloss quickly and get her proof approved.
- The team's time is counted in the price (Management, G4): a flat `{fee}`.

### B2. How the editor knows the design is one picture
Per side, all of these:
1. The side has no text, shape, sticker or drawing: only images.
2. The largest image covers at least `{coverMin}`% of the print area (recommend 60).
3. That image does not count as a logo: it has no transparent background (`gloss.notLogo`). The editor's logo test (`POD_LOGO.logoColours`, editor.js:2358) runs today only for laser products (`logosOnly`, :579); gloss needs it on cards too.
A transparent-background logo is glossable (it can be tapped), so a logo alone is not "one picture". If she adds her own text on top, she can tap it, so that side is no longer one picture and the team choice goes (B6).

### B3. Where the choice shows, and when
- **On the product sheet,** under the gloss chips, a second group «مين يحط اللمعة؟»: «هحطها بنفسي» (default) · «سيب فريقنا يحط اللمعة +{fee}». It shows only when gloss is on and at least one glossed side is one picture.
- **On the Gloss layer,** where she meets the problem: next to `gloss.onePicture`, a button «سيب فريقنا يحط اللمعة» that sets the same choice.
- Hidden otherwise: no group, no trace.
- **Mixed sides:** the choice applies only to sides that are one picture; another glossed side she places herself. The group's help line says which sides.
- The fee is a **flat number per item** (not per pack, not per side): the option takes a plain number price, as `price: 0` does (products.js:1083). Operations does not see amounts (NO_AMOUNTS, app.js:7352); the Review card shows no price.

### B4. Journey (customer, phone 360 px, Arabic)
1. She uploads her card as one picture; chooses gloss «الأمام» in the sheet.
2. The second group appears under the chips. She taps «سيب فريقنا يحط اللمعة»: the price changes at once; a note box opens with the label «قولنا إيه اللي يلمع» and the example.
3. She writes the note (required; limit `{n}` characters, recommend 500; counter shows from 80% of the limit; `dir="auto"`).
4. She closes the sheet. The pill has no «لمعة» half for that side; one line under it says the team will place it (`gloss.team.printNote`). No tint, no meter, no "nothing glossed" warning for that side.
5. «أضف للسلة». With the note empty: no dialog; the editor opens the sheet, scrolls to the note, field message `gloss.team.needNote`, focus in the box.
6. Cart line: «لمعة بارزة 3D · الأمام · فريقنا هيحطها» and the price.
7. Checkout proof: she approves the artwork as every item does, with **one tick** (no gloss views exist yet) and the line `gloss.team.proofLater`. This is the only change to the approved flow (the first sheet shows two ticks on gloss items); nothing is removed.
8. She pays in advance as on every order (transfer). **The team starts after the payment is confirmed** (F5). On the order page, before that, the item says `gloss.team.afterPay`.
9. Team places the gloss (B5). She gets the proof by message and on the order page (existing `item.awaitingHint` and button `item.openProof`, order.html:306-345).
10. The proof page: three views per glossed side, the guide line, the team's note (existing `proofPage.note`), two ticks, «موافق، اطبعوه». She approves, or asks for a change with her words.
11. She approves: the item goes to the printer to be made. We check it on return, pack and ship, as always.
Way back: phone Back closes the sheet; undo covers the choice; turning gloss off keeps the note hidden (like gloss parts, 4.6) and she gets it back if she turns gloss on again.

### B5. Team journey (dashboard)
1. «المراجعة»: the card shows the reason chip `rv.reason.glossTeam`, her note in its own block (`rv.glossTeam.note`, her words, `dir="auto"`, wrapped), the sides, and the existing payment pill (`rvPayPill`, admin.js:4187: «مدفوع» or «مستنية الدفع»).
2. Pill says paid: «عدّل التصميم في المحرر» (existing, `rv.shopEdit`, admin.js:4401-4409, :4823-4826) opens the editor in the shop-edit mode (editor.js:194, :256-258).
3. In the editor the bar says what she wants (`shopEdit.bar` plus `gloss.team.staffNote` with her note). The Gloss layer is open. The team draws **gloss-only shapes and text over the faded picture** (it is one picture: nothing to tap, same as for her). Meter and checks work as for her.
4. «احفظ تعديل إبداع» (`shopEdit.button`) opens the existing dialog (editor.js:8056-8100). Note to her is required (`shopEdit.noteNeeded`). **«اطبعه من غير ما تسأل العميل» is not shown** for these items: her OK on where the gloss goes is the point (F6). Only `shopEdit.send` is shown.
5. Sent: the item becomes "waiting for the customer" (`awaiting_approval`, new proof link, message to her: app.js:1590, :1815-1960, :2073). The card shows the existing `rv.awaitingNote`.
6. She approves: the item leaves «المراجعة» for «الإنتاج», sent to a printer or workshop as usual. She asks for a change: it returns to the team's list with her words (B7 build note). Staff can also approve for her with a note if she confirmed by WhatsApp (existing, unchanged).

### B6. States (screens × states)
| State | Screen | What is shown | What can be done |
|---|---|---|---|
| Not one picture, or gloss off | Sheet | No second group | |
| Choice shown, "myself" | Sheet | Group, default chosen; help line `gloss.team.help` | Choose team |
| Team chosen, note empty | Sheet | Note box open, no error yet | Write |
| Add to cart with empty note | Sheet | Field message `gloss.team.needNote`, focus in box; no dialog | Write |
| Note too long | Sheet | Counter reaches the limit and stops typing (`maxlength`) | Shorten |
| Note sent (in cart) | Cart | Cart line with «فريقنا هيحطها» | Edit, remove |
| Design stops being one picture (she adds text, replaces the picture) | Sheet | Choice goes back to "myself"; toast `gloss.team.reset` with «تراجع»; note kept hidden | Undo |
| One side one picture, other built in the editor | Sheet, canvas | Team sets the first; the other keeps its pill and meter | |
| Turn gloss off with team chosen | Sheet | Off at once, no confirm (nothing is glossed); toast; note kept | Undo |
| Server refuses (not one picture, bad option) | Cart | `badOption`; empty note: new `glossTeamNoteNeeded` | Fix |
| Checkout proof | Proof page | One tick + `gloss.team.proofLater` | Tick, pay |
| Not paid yet | Order page | `gloss.team.afterPay` plus the normal pay box. Unpaid orders are cancelled at the end of the hold as today, with no team time spent | Pay |
| Paid, team working | Order page | `gloss.team.working` | Wait |
| Proof waiting for her | Order page, message, proof page | `item.awaitingHint`, `item.openProof`; proof with three views, note, two ticks | Approve, ask a change |
| Second tick empty | Proof page | `gloss.proof.needOk` | Tick |
| She asks for a change | Proof page | Box `proofPage.comment`; after sending `gloss.team.doneReject` (no "edit it yourself" link) | Wait |
| Change being made | Order page | `gloss.team.working` again, her words shown (`item.yourNote`) | Wait |
| She approves | Proof page, order page | `proofPage.doneApprove` | |
| Proof link replaced by a newer one | Proof page | Existing `proofPage.replaced` | Open the newer |
| Offline | Sheet, proof | Existing request-failed message; the note is kept with the design | Retry |
| Team: no permission | Dashboard | No «المراجعة» tab for Finance and Warehouse | |
| Team: not paid yet | Review card | Pill «مستنية الدفع»; line `rv.glossTeam.waitPay`; edit button works but the line says to wait | Wait |
| Team: stale (design changed while editing) | Editor | Existing `shopEditStale` | Reopen |
| Team: gloss stop | Editor | Same stops as for a customer | Fix |
| Biggest case | Both | 500-character Arabic note with English words and numbers (`<bdi>`), 1,000 cards, both sides; Review card wraps the note, never cuts it | |

**Build notes (not decisions):** today a rejected proof sets `changes_requested` and gives her an edit link (app.js:1664-1689); for these items it must go back to the team's list and give no link. `reviewReasons` (app.js:1384-1401) gets one more reason, `glossTeam`.

### B7. Prepayment
She pays in advance at checkout, the same as every order (Vodafone Cash or InstaPay transfer). The fee is part of that payment. The team starts only after payment is confirmed (F5). No cash on delivery; nothing is made before she approves the proof.

### B8. The wait for her approval
The order goes to the printer after she approves. No days are promised. Whether the customer sees a line about this wait is Management's call (F7); I recommend a plain line with no number.

---

## C. From "Not drawn yet": what is worth drawing on this sheet, in order of need
1. **A ready design with gloss already placed** (library tag, banner, «شغّلها» / «لأ، من غير لمعة»). Most customers meet gloss this way, and it must never be priced silently. Drawn: `c01`.
2. **Turning gloss off when parts already shine; "both sides" to "front"** (confirm, toast, undo). It is the only step that can lose her work. Drawn: `c02`.
3. **The proof's second tick left empty.** It blocks her order and she must know why. Drawn as a frame of `t05`.
4. **A stop on one side while the other side has problems.** She is stopped and must find the other side. Not drawn: wording exists (`gloss.stop.*`, "This side is fine · check: {sides}"); goes on a third sheet.
5. **A design uploaded as one picture without the team's help.** Drawn in `t01` (frame C: the Gloss layer with `gloss.onePicture` and the button).
6. **Changing both sides to front:** frame of `c02`.

---

## D. For the UI designer: pictures for the second sheet (12)
Arabic first; each has an English twin ("en" in place of "ar"). Same sample card as the first sheet. Light only; 44 px targets; text 12 px or more. Prices are samples.

| # | Name | State | Language | Width |
|---|---|---|---|---|
| 1 | `b00-two-ways` | The decision: two cards side by side, the cut edge zoomed. Way 1 (white line at the edge, any design) and way 2 (black edge, faint colours). One line each. No price | Arabic + English | 360 |
| 2 | `b01-black-chip` | Frame A: paper row with the black swatch chosen, name line with price, help line `black.help.print`. Frame B: toast `black.bgOn` with «تراجع» | Arabic + English | 360 |
| 3 | `b02-print-black` | Frame A: Print layer on black, white text, layers list with locked «خلفية سودا», `black.back`. Frame B: dark word on black, red outline, `black.check.ink` | Arabic + English | 360 |
| 4 | `b03-gloss-black` | Gloss layer on black: ghost, tint with halo, no-gloss hatch and «حافة», meter, selected element (the contrast test of A5) | Arabic + English | 360 |
| 5 | `b04-preview-proof-black` | Frame A: 3D preview, shine on black, `black.pv.note`. Frame B: proof page, three views, `black.edge`, two ticks | Arabic + English | 360 |
| 6 | `t01-choice` | Frame A: sheet, second group, team chosen, note typed, fee in the price. Frame B: empty note at «أضف للسلة», field message. Frame C: Gloss layer with `gloss.onePicture` and the team button | Arabic + English | 360 |
| 7 | `t02-canvas-cart` | Frame A: canvas with the pill and `gloss.team.printNote`. Frame B: cart line. Frame C: checkout proof, one tick, `gloss.team.proofLater` | Arabic + English | 360 |
| 8 | `t03-order-page` | Four frames: not paid (`gloss.team.afterPay`), team working, proof waiting (button), she asked a change | Arabic + English | 360 |
| 9 | `t04-team` | Frame A: Review card with the reason chip, her note, paid pill. Frame B: editor in shop-edit with her note in the bar. Frame C: save dialog with only «ابعته للعميل يوافق» | Arabic + English | 1366 |
| 10 | `t05-proof-team` | Frame A: proof, three views, team note, two ticks. Frame B: second tick empty. Frame C: "ask for a change" box and its thanks (no edit link) | Arabic + English | 360 |
| 11 | `c01-ready-design` | Frame A: library tag in the Templates panel. Frame B: banner on open, price shown, two buttons | Arabic + English | 360 |
| 12 | `c02-turn-off` | Frame A: confirm «نقفل اللمعة؟» with the count. Frame B: toast with «تراجع». Frame C: "both sides" to "front" naming the back | Arabic + English | 360 |

---

## 4. Wording (key · English · Arabic)
Egyptian Arabic; «…» in Arabic, “…” in English; Arabic digits through `POD.num`. No "days" text anywhere. Existing keys (`gloss.*` of ux-spec §5, `shopEdit.*`, `proofPage.*`, `item.*`, `rv.*`) are reused as they are, except:

| Key | English | Arabic |
|---|---|---|
| `gloss.made` (replaces `gloss.days`) | Produced for you. | بينتج مخصوص ليك. |
| `gloss.ready.banner` (days part removed) | This design has raised gloss ({price} extra). Turn it on? | التصميم ده معمول فيه لمعة بارزة ({price} زيادة). تشغّلها؟ |
| `black.name` | Matte black | أسود مطفي |
| `black.help.print` | Black printed on white card, then laminated. Any design works. The cut edges may show a thin white line. | بيتطبع أسود على كارت أبيض. أي تصميم ينفع. حواف الكارت بعد القص ممكن يبان فيها خط أبيض رفيع. |
| `black.help.solid` (way 2 only) | A card that is black all through. The edges are black, but printed colours show only faintly. It suits designs made of gloss. | كارت أسود كله من جوه. حوافه سودا، بس الألوان المطبوعة عليه بتبان بالعافية. مناسب للتصميمات اللي كلها لمعة. |
| `black.edge` | The cut edges may show a thin white line. | حواف الكارت ممكن يبان فيها خط أبيض رفيع بعد القص. |
| `black.both` | The paper is the same for both faces. | الورق واحد للوشّين. |
| `black.back` | The back is black too, even if you leave it empty. | ظهر الكارت أسود برضه، حتى لو سبته فاضي. |
| `black.layer` | Black background | خلفية سودا |
| `black.locked` | The black background is part of the black card. Change the paper to remove it. | الخلفية السودا جزء من الكارت الأسود. غيّر الورق لو عايز تشيلها. |
| `black.bgOn` | We added a black background behind your design. | ضفنا خلفية سودا ورا التصميم. |
| `black.bgOff` | We removed the black background because the paper changed. | شيلنا الخلفية السودا لأن الورق اتغيّر. |
| `black.check.ink` | {name} will hardly show on the black card. Pick a light colour, or add an outline. | {name} مش هيبان تقريبًا على الكارت الأسود. اختار لون فاتح، أو ضيف إطار. |
| `black.check.solid` (way 2) | Colours will look much fainter on the all-black card. Gloss shows better. | الألوان هتبان أخف بكتير على الكارت الأسود الكامل. اللمعة هي اللي هتبان أحسن. |
| `black.check.white` (way 2) | White doesn't print on the all-black card. | الأبيض مش بيتطبع على الكارت الأسود الكامل. |
| `black.pv.note` | On a black card the gloss shows when the card moves in the light. This picture is a guide. | على الكارت الأسود اللمعة بتبان لما الكارت يتحرك قدام الضوء. الصورة دي تقريبية. |
| `black.pv.solid` (way 2) | Colours are shown at their real strength on the black card: fainter than on screen. | الألوان هنا بقوتها الحقيقية على الكارت الأسود: أخف من الشاشة. |
| `gloss.team.q` | Who places the gloss? | مين يحط اللمعة؟ |
| `gloss.team.choice.me` | I'll place the gloss myself | هحط اللمعة بنفسي |
| `gloss.team.choice.team` | Let our team place the gloss | سيب فريقنا يحط اللمعة |
| `gloss.team.note` | Tell us what should shine | قولنا إيه اللي يلمع |
| `gloss.team.ph` | For example: the name and the logo only, not the border. | مثلًا: الاسم واللوجو بس، من غير الإطار. |
| `gloss.team.count` | {n} of {max} | {n} من {max} |
| `gloss.team.help` | We place the gloss and send you a proof to approve. Nothing is made before you approve. | هنحط اللمعة ونبعتلك بروفة توافق عليها. مفيش حاجة بتتنفّذ قبل ما توافق. |
| `gloss.team.helpSides` | Only for the sides that are one picture: {sides}. | بس للأوجه اللي صورة واحدة: {sides}. |
| `gloss.team.needNote` | Write what should shine first. | اكتب إيه اللي يلمع الأول. |
| `gloss.team.printNote` | Our team will place the gloss on the {side}. You'll see it in a proof first. | فريقنا هيحط اللمعة على {side}. هتشوفها في بروفة الأول. |
| `gloss.team.cart` | Our team places the gloss | فريقنا هيحط اللمعة |
| `gloss.team.proofLater` | The gloss isn't here yet. We'll send you a second proof once our team has placed it. | اللمعة لسه مش موجودة هنا. هنبعتلك بروفة تانية لما فريقنا يحطها. |
| `gloss.team.afterPay` | Once your transfer is confirmed, our team places the gloss and sends you a proof. | أول ما التحويل يتأكد، فريقنا هيحط اللمعة ويبعتلك بروفة. |
| `gloss.team.working` | Our team is placing your gloss. We'll send you a proof to approve. | فريقنا بيحط اللمعة. هنبعتلك بروفة توافق عليها. |
| `gloss.team.reset` | Your design is no longer one picture, so we gave the gloss back to you. | تصميمك مابقاش صورة واحدة، فرجّعنا اللمعة عليك. |
| `gloss.team.doneReject` | We got your request. Our team will change the gloss and send you a new proof. | وصل طلبك. فريقنا هيعدّل اللمعة ويبعتلك بروفة جديدة. |
| `gloss.team.staffNote` | The customer wants shining: “{note}” | العميل عايز يلمع: «{note}» |
| `rv.reason.glossTeam` | The customer asked our team to place the gloss | العميل طلب إن فريقنا يحط اللمعة |
| `rv.glossTeam.note` | What should shine | إيه اللي يلمع |
| `rv.glossTeam.waitPay` | Not paid yet: start when the transfer is confirmed. | لسه ما اتدفعش: ابدأ لما التحويل يتأكد. |
| `glossTeamNoteNeeded` (server) | Write what should shine when our team places the gloss. | اكتب إيه اللي يلمع لما فريقنا هو اللي يحط اللمعة. |

---

## E. Questions for the chief of staff
1. **Name of the black chip.** You wrote «أسود مط»; the row already says «أبيض مطفي» (products.js:1062). *Recommend «أسود مطفي».* Blocks every black picture.
2. **Which products get black at launch.** *Recommend business cards only*; postcards and bookmarks share `PAPER_FINISH` and would get it by accident; each later with its own picture.
3. **Sample numbers for the pictures.** *Recommend: team fee EGP 100 flat; black chip +EGP 40 per 100 cards (shows the place for a price; 0 is also allowed); both "sample, not a quote".* No days anywhere.
4. **Hold `b02` to `b04` until F1 is answered, or draw way 1?** *Recommend draw way 1 now*; `b00` shows way 2; redraw a few frames only if the owner picks way 2.
5. **The checkout proof with one tick for team items** changes the approved flow a little (adds a variant, removes nothing). *Recommend yes; the build file says it.*

## F. Decisions for Management (yes or no)
1. **Black card made as "black printed on white card" at launch** (any design; the cut edge may show a thin white line; no new blank)? *Recommend yes.* If no: card black all through (new blank, faint colours, gloss-only designs).
2. **Add "card black all through" later as its own choice**, after a printer tests it and you decide on its blank? *Recommend yes, later.*
3. **Team gloss: one flat fee `{fee}` per item** (not per side, not per quantity), counted from staff time? *Recommend yes; review after 30 days with the activity log.*
4. **One change round included in the fee**; more rounds by message? *Recommend yes.*
5. **The team starts only after the payment is confirmed** (prepayment; no staff time on unpaid orders; the 24-hour hold stays)? *Recommend yes.*
6. **"Print without asking the customer" switched off for team-placed gloss** (she must approve where the gloss goes)? *Recommend yes.*
7. **A plain line for the customer about the wait for her approval**, with no number (e.g. «الطلب بيروح للمطبعة بعد ما توافق على البروفة.»)? *Recommend yes; it is her step and the line promises no days.*

---

## 6. What I checked in the code
- Papers and options: `src/products.js:1061-1065` (PAPER_FINISH), `:1072-1094` (bizcards, lamination, sides), `:2125`, `:2200` (shared use), `:3749-3754` (`fullPrint`).
- Dark paper: `public/js/editor.js:644-645`, `:1043-1044`, `:1129`, `:3532`, `:4727`, `:5069-5071`, `:5696-5754`, `:5826`; `public/js/i18n.js:1144`, `:1152`.
- Ground printed edge to edge: `editor.js:2104-2112`, `:2229-2245`.
- Uploads and logo test: `editor.js:578-579`, `:2300-2380`.
- Shop edit: `editor.js:194`, `:256-258`, `:4726`, `:6159`, `:8034`, `:8056-8100`; `public/js/admin.js:4187`, `:4381-4409`, `:4823-4826`; `src/app.js:1384-1401`, `:1442-1453`, `:1590`, `:1638-1690`, `:1815-1960`, `:2073-2081`, `:4900`, `:7352`; `src/roles.js:78`, `:148-156`.
- Order page and proof words: `public/order.html:306-345`; `public/js/i18n-proof.js:129-190`; `public/js/i18n-review.js:117-154`; `public/js/i18n-admin-shipping.js:12-13`; `public/js/i18n.js:1124-1139`, `:2330-2334`.
- Not verified: whether library art swaps to its light copy when the paper changes; the 3D card's look on black (`preview3d.js:15-19`, `:2926-2932`); whether the printer's inks print white (no).
- No conflict with `CLAUDE.md`: no printing in house (a printer makes it; we check, pack and ship); prepayment only; nothing made before her approval; «مورد» not used; a black all-through card is a new blank («خامة سادة»), never "material"; picture first, code after approval.

---

## Changes after the first drawing, 5 Dec

Rules kept: no days, no numbers of days, «بينتج مخصوص ليك.» unchanged, no printing in house. Where this section and the text above differ, this section wins.

### 1. c02c: "Both sides" to "Front" with gloss on the back
The title differs from c02a: the gloss is not turned off, only the back's. The buttons say what will happen, so nobody has to guess. Same pattern as c02a (a confirm with a primary action and «سيبها»), same toast pattern (`gloss.off.done`) after it.

| Key | English | Arabic |
|---|---|---|
| `gloss.front.title` | Remove the back's gloss? | نشيل لمعة الوش الخلفي؟ |
| `gloss.front.body.one` | The gloss on the back (1 part) leaves your order but is kept. Choose “Both sides” again and it comes back as it was. The front's gloss and the matte paper and lamination stay. The price becomes {price}. | اللمعة على الوش الخلفي (حاجة واحدة) هتتشال من طلبك بس هنحتفظ بيها. لو رجّعت «الوجهين» هترجع زي ما كانت. لمعة الوش الأمامي والورق والسلوفان المط هيفضلوا زي ما هم. السعر هيبقى {price}. |
| `gloss.front.body.two` | (English `.other`) The gloss on the back ({n} parts)… | …على الوش الخلفي (حاجتين)… |
| `gloss.front.body.few` | (same, `.other`) | …على الوش الخلفي ({n} حاجات)… |
| `gloss.front.body.many` | (same, `.other`) | …على الوش الخلفي ({n} حاجة)… |
| `gloss.front.confirm` | Remove the back's gloss | شيل لمعة الوش الخلفي |
| `gloss.off.keep` (existing) | Keep it | سيبها |
| `gloss.front.done` (toast, with «تراجع») | The back's gloss is removed. We keep it if you choose “Both sides” again. | لمعة الوش الخلفي اتشالت. هنفتكرها لو اخترت «الوجهين» تاني. |

Sentence rest is as the designer wrote it. The first drawing's body («هتتشال من طلبك…») stays; it gains the last sentence about the price and names the front. The toast is not drawn; it is the same frame as c02b with this text.

### 2. F7: the plain line about the wait (shown only if Management says yes; recommended yes)
One key, no number, no days: `gloss.team.waitApprove`
- English: Your order goes to the printer or workshop after you approve the proof.
- Arabic: الطلب بيروح للمطبعة أو الورشة بعد ما توافق على البروفة.

Where, exactly: **t03c** (order page, proof waiting), under the item's state box and above the button «راجع البروفة ووافق عليها»; and **t05a** (proof page), one line under the team's note and above the first tick. Nowhere else: not t01, not t02b, not t02c (the proof does not exist yet there), not t03a, t03b, t03d. Draw it on t03c and t05a now (recommended); if Management says no, remove the line.

### 3. The Review card's decision box for a team item (t04a)
Existing pattern: a button that cannot be used stays on the card, **disabled, with its reason beside it** in small muted text (`public/js/admin.js:1711`: `disabled title=… ` plus `<span class="muted small">`). The box today builds the approve button at `admin.js:4392`.

| Item state | «وافق على الطباعة» | «اطلب تعديلات من العميل» | Other |
|---|---|---|---|
| Review, the gloss not yet placed or sent (t04a) | Shown, **disabled**, reason line `rv.glossTeam.noApprove` | Shown | «عدّل التصميم في المحرر» is the main action; the help line is the team variant below |
| Waiting for her (`awaiting_approval`) | Existing behaviour: allowed only with a note saying how she confirmed (`rv.awaitingNote`; app.js:1735-1744). That is her OK, not ours | Shown | `rv.awaitingNote` |
| She asked a change (`changes_requested`) | Disabled, same reason line | Shown | Her words in the card (existing) |
| She approved | The item has left «المراجعة» for «الإنتاج» (queued); the box is not shown. If it is ever sent back to Review, the box is the normal one | | |

The server must refuse approval too (new error `glossTeamNotYet`), not only the screen.

| Key | English | Arabic |
|---|---|---|
| `rv.glossTeam.noApprove` | The customer hasn't seen the gloss yet. Place it and send the proof first. | العميل لسه ما شافش اللمعة. حطها وابعتله البروفة الأول. |
| `rv.shopEditHelpGloss` (replaces `rv.shopEditHelp` for these items) | Opens the customer's design in a new tab. When you save, send it to the customer to approve. | بيفتح تصميم العميل في تاب جديد. لما تحفظ، ابعته للعميل يوافق عليه. |
| `shopEdit.noteLabelGloss` (replaces `shopEdit.noteLabel` in the dialog, t04c) | What you changed (for the customer) | غيّرت إيه (للعميل) |
| `glossTeamNotYet` (server) | The customer hasn't approved the gloss yet. Send the proof first. | العميل لسه ما وافقش على اللمعة. ابعتله البروفة الأول. |

### 4. The English chip on the 360 px row
The row's own question already says it (`gloss.team.q`, «Who places the gloss?»), so the chips can be short. The owner's words stay on the help line, the cart line and the Gloss-layer button.

| Key | English | Arabic |
|---|---|---|
| `gloss.team.choice.me` | I'll place it | هحطها بنفسي |
| `gloss.team.choice.team` | Our team places it +EGP 100 | سيب فريقنا يحط اللمعة +١٠٠ ج.م. |

The Arabic chip stays as the owner said it (two lines, 44 px, already fits). Keep the two columns. The English chip is one to two lines at 360; if the designer still gets three, make only that row one column in both languages so the twins match. The button on the Gloss layer (t01c) keeps «سيب فريقنا يحط اللمعة» / "Let our team place the gloss" (full width, fits).

### 5. Order page lines for a team item (replace the hidden «هنبدأ فيه قريب» / «الطباعة هتبدأ قريب»)
The existing order-level lines (`item.queued`, `pay.printingSoon`, `track.placed.hint`: i18n.js:1483, :2058; i18n-aftercare.js:31) say printing is near, which is not true until she approves. A team item shows its own item line, its own order line, and **no tracking card** until she approves (then the normal ones come back).

| Frame | Item line (replaces «هنبدأ فيه قريب») | Order line (replaces the printing-soon line) |
|---|---|---|
| t03a not paid | `gloss.team.afterPay` (spec above) | `gloss.team.placed.pay`: We've got your order. Our team starts on the gloss once your transfer is confirmed. / استلمنا طلبك. فريقنا هيبدأ في اللمعة أول ما التحويل يتأكد. |
| t03b team working | `gloss.team.item.working`: Our team is placing the gloss / فريقنا بيحط اللمعة | `gloss.team.placed.work`: We've got your order. Our team is placing the gloss first. / استلمنا طلبك. فريقنا بيحط اللمعة الأول. |
| t03c proof waiting | `gloss.team.item.proof`: A proof is waiting for you / في بروفة مستنياك | `gloss.team.placed.proof`: Check the proof and approve it. / راجع البروفة ووافق عليها. (then, if F7 is yes, `gloss.team.waitApprove` under it) |
| t03d change asked | `gloss.team.item.change`: Our team is changing the gloss / فريقنا بيعدّل اللمعة | `gloss.team.placed.change`: We got your request. A new proof is coming. / وصل طلبك. هنبعتلك بروفة جديدة. |

The state box inside each frame keeps its existing text (`gloss.team.working`, `item.awaitingHint`, `item.yourNote` with `gloss.team.doneReject`). Build note: `proofStateHtml` (order.html:306-345) and the order-level lines need a team-item variant; this table is that variant.

### What the designers must change, picture by picture
| Picture | Change |
|---|---|
| `c02c` ar/en | Title, body (add the front sentence and the price line), the first button, per §1. Second button «سيبها» / "Keep it" unchanged. Not the same title as c02a |
| `t01a`, `t01b` ar/en | Chips: English «I'll place it» / «Our team places it +EGP 100»; Arabic unchanged. Keep two columns |
| `t01c` | No change |
| `t02a`, `t02b`, `t02c` | No change (no F7 line here) |
| `t03a` to `t03d` ar/en | Show the item line and order line of §5 in place of the hidden ones; no tracking card; the pay box in t03a stays shortened |
| `t03c` | Also the F7 line of §2, above the button |
| `t04a` ar/en | «وافق على الطباعة» disabled with `rv.glossTeam.noApprove` beside it; help line `rv.shopEditHelpGloss`; «اطلب تعديلات من العميل» unchanged |
| `t04b` | No change |
| `t04c` ar/en | Label `shopEdit.noteLabelGloss`; still only «ابعته للعميل يوافق» and «إلغاء» |
| `t05a` ar/en | The F7 line under the team's note, above the first tick |
| `t05b`, `t05c`, `t05d` | No change |
| Other pictures (`b*`, `c01*`, `c02a`, `c02b`) | No change |
