# Build file for the main chat: finishes on letterheads and folders, the customer's side outside the editor (#340)

**For:** the main chat (account 1). **Its pair:** `handoff-editor-1.md` and `handoff-editor-2.md` (for the «editor»
chat: everything inside the editor and the preview). The dashboard's side is another file.
**Branch:** `uiux/design-work`. **Folder:** `docs/uiux/work/2026-12-05-finishes-letterheads-folders/` (the specs
`ux-spec-customer.md`, `names.md` and the plan `docs/finishes/plan.md` are the long version).
**Pictures:** under `img/` in that folder. Only the pictures this file names are current; do not use the others.
**Written:** 6 Dec 2026, UX designer, UI/UX account. Nothing here edits `src/` or `public/`.

## 0. Management's approval

6 Dec 2026, 02:43 Cairo time. He was shown the pictures with questions 22 to 34 (each drawn as recommended) and
question 35. His words: **"Yes and do recommended for all"**.

- **The pictures: yes.** The design is approved as drawn. At 02:46 he added: "Send it when finished and checked" (6 Dec 2026). So this file goes to you.
- **22 to 34: as recommended.** The ones this file builds: 22 the names; 27 after payment finishes can move or
  grow to clear a check, none added or removed; 28 matte lamination set on folders, its price inside the finish's;
  29 the finishes list in the cart and the order page (folded past three), the proof and the invoice list every
  finish; 30 the black folder card is a blank («خامة سادة»); 33 finish prices written in from the printer's quote
  for now, a screen later as its own picture. 23 to 26 are the editor's. 31, 32 and 34 are the dashboard's file
  (a reprint charged to the workshop that spoiled it; every order with a finish and every black folder stops at
  «المراجعة»; a finish may be done at a different printer or workshop).
- **35: yes**: the DPI badge fault is reported as #361; the «حافة» tag is in the «editor» files (#306's switched-off code).
- His standing words of 5 Dec (CLAUDE.md, "Finishes on paper"): letterheads and folders only; flat spot UV, raised
  gloss, raised foil in 5 colours, hot foil in those 5 plus white; mixed on one design; each priced on its own;
  **from 1,000 copies only**; no finishes and no black paper on business cards, folded cards or any other product;
  black paper is a real black card, **on folders only**, no ink on it; "let our team place it" removed everywhere.

## 1. Read this first

1. **Built switched off until tested** (CLAUDE.md, the plan). One switch, off in production: no row, no pill, no
   black swatch, no packs of 1,000 and more, no finish on any page, no finish line anywhere. It **replaces #306's
   raised-gloss plans wherever they differ**. The switch's name is renamed for all finishes (`RAISED_GLOSS` in
   `src/gloss.js`, the «editor» chat's file): agree the new name with them.
2. **Who does what.** The «editor» chat builds everything inside the editor: the row in the product sheet, the layer,
   the choosing, the checks, the close-up, the preview, the black card in the editor, and the proof's three views.
   **You build the data and the server** (catalogue, prices, rules, refusals) **and the pages around the editor**
   (cart, order page, proof's text and ticks, invoice, emails). The «editor» chat writes its few lines in your
   shared files as "Wiring (main chat to review)", marked `// ed:`; you review them in its `[MERGE]`.
3. **One finish mark** on every page (16 px, `.finish-mark`): the «editor» chat provides the one script; the cart,
   the proof, the order page and the invoice call it. The cart's colour dot (`.qty-dot`) is not used for a finish.
4. **Prepayment only; nothing printed in house** (CLAUDE.md). A finish is done at a printer or workshop («المطبعة /
   الورشة»); the customer reads «بينتج مخصوص ليك». No cash on delivery anywhere. No word about extra days for a
   finish unless the printer's quote says so.
5. **Facts of today's code the plan found** (for this side): `withOptions` (`src/app.js`, near 4362) joins every
   option's name into the size label with « · »: with five finishes the cart, proof, order page, invoice and
   emails would show one very long line, and a gloss option's name is only its side. The order page and the invoice
   add the printed-sides text to every item (`public/order.html` near 549, `public/js/invoice.js` near 86): a black
   folder has no print. `check.ok` and `proof.st.pass` say «جاهز للطباعة» for every item: a black folder is not
   printed. "Let our team place it" is still in the cart, the order page, the proof page, the words and the
   server: remove it (plan section 3) before anything else here.
6. **Row 21 of the final review.** f47 is the proof page; the cart's picture is `img/f44-ar-360.png` (not re-shot:
   its words and sums are right, 4,900 with four priced lines).

## 2. What to build (numbered parts)

### Part 1. The catalogue: products, packs, papers

| Item | What to build |
|---|---|
| Letterheads «ورق مراسلات (ليترهيد)» | Packs 100, 250, 500 as today **and new 1,000, 2,000, 5,000** (today it stops at 500). Papers white and cream, no lamination. All four finishes allowed from 1,000; hot foil on every paper. |
| Folders «فولدرات شركات» | Packs 25, 50, 100, 250 as today **and new 1,000, 2,000**. Papers matte white, glossy white, kraft **and the new black card** (`paper.blackcard`: a real black card, from 1,000 only, price as a paper «+{price}»). |
| Black card | A **blank** («خامة سادة»: "Blank: black folder card"), counted on its own in the Warehouse chat's stock, not a production supply and never plain «خامات». Foil is the printer's, not ours, unless Management says so. Never «أسود مطفي». |
| Business cards, folded cards, every other product | **No finishes, no black paper.** Remove today's raised gloss, the team fee and «أسود مطفي» from business cards, and raised gloss from folded cards, if not done. |
| Per finish and paper | Data, not guesses: the papers a finish does not go with, the laminations it needs, `maxPasses`, the check numbers. Hot foil goes on every paper of both products; the other three per paper are the printer's test (the pictures show the #306 rule for folders as a sample: 3D raised gloss and raised foil not with glossy white or kraft). |
| The minimum | `{n}` = 1,000, a setting, **the item's total copies** (500 + 500 opens it). |
| «ذهبي» | Product colours say «دهبي» in 19 places; the foil is «ذهبي». Leave the products as they are; a note only. |

Sample packs and prices (every figure is a **sample until the printer's quote**; the pictures say so in the sheet's
text): letterhead 1,000 EGP 1,500; 2,000 EGP 2,700; 5,000 EGP 6,000. Folder 1,000 EGP 12,000; 2,000 EGP 22,000;
black card +2,000 per 1,000.

### Part 2. Finish prices and how the total is made

- **Each finish and each foil colour is its own pass at the printer and its own priced line, per pack.** Price follows
  use: a finish (or a colour) joins the price when its first part gets it and leaves when its last part loses it;
  a second part with the same finish and colour costs nothing more. There is no "switch it on" and no side price.
- **Sample prices:** letterhead at 1,000: flat gloss +600, 3D raised gloss +900, raised foil +1,100 each colour, hot
  foil +800 each colour; at 5,000: +2,200, +3,400, +4,200, +3,000. Folder at 1,000: +1,800, +2,600, +3,200, +2,400.
- **Sums to test with:** letterhead 1,500 + 600 + 900 + 1,100 + 800 = **4,900**; black folder 12,000 + 2,000 (card) +
  2,400 (hot foil gold) + 2,400 (hot foil white) + 2,600 (3D raised gloss) = **21,400**; the order of both **26,300**;
  the biggest letterhead (5,000 sheets, five finishes) 6,000 + 17,000 = **23,000**.
- **Prices come from the printer's quote, written in by hand for now** (Management's yes to question 33): the
  selling prices (and days, only if a quote adds any) are settings you fill in per finish, colour and pack. The
  screen to change them later is its own picture; do not build it now.
- **The server counts the price** from the list of finishes and the quantity; never trust the client's total.
- **Lamination on folders (question 28):** 3D raised gloss, flat gloss and raised foil on a folder need matte
  lamination. The editor sets it on first use; **its price is inside the finish's price, never a second line or
  choice**, until the printer's quote says otherwise. The folder's lamination has no price today for the packs of
  1,000 and 2,000: leave it empty and say «داخل في السعر» («included») on the proof (`gloss.proof.lam`,
  `gloss.proof.lamValue`) and in the list.
- **No days added** for a finish; the line stays «بينتج مخصوص ليك.» (`gloss.days`).

### Part 3. What the server must refuse

On save, add to cart, quote and checkout (the editor's red toast shows the sentence; a stale or hand-made request
meets the same rules):

| Case | Answer (key) |
|---|---|
| Any finish on a product other than letterheads and folders | `finishNotHere` |
| Any finish with fewer than 1,000 copies in total | `finishMin` (with `{n}` = 1,000) |
| A foil colour not in the list (white exists for hot foil only) | `foilColour` |
| The finishes switch is off | `finishOff` |
| A finish that does not go with the paper | `finishPaper` |
| A stop the editor should have caught | `finishCheck` |
| The black card with fewer than 1,000 folders | `blackMin` |
| The black card on any product but folders | `badOption` (existing) |
| An ink layer on the black card (everything on it must be a finish) | `blackInk` |
| Finishes added or removed after payment | no sentence in the spec: open point 1 |
| Anything else | `badOption` (existing) |

A finish list over `maxPasses` (the printer's number, none until given) is a stop the same way.

### Part 4. After payment (question 27)

When the order is paid, its finishes can **move or grow** to clear a check, **none added and none removed**. The
revise link and the team's «عدّل التصميم في المحرر» open the editor in that mode (the editor builds the screen;
`finish.paid` is its line). The server enforces it: the list of finishes of a paid order keeps the same finishes
and colours; only the places and sizes may change; no price changes.

### Part 5. The cart (S8) and the order page (S10)

Under the item's meta line (paper and pack only: «أبيض، ١٬٠٠٠ ورقة», without the finishes) a block «التشطيبات»
(`finish.words`, `.finish-lines`): one line per finish: the finish mark, the name (the pass's full name, a foil with
its colour: `pass.*`), and in the **cart** its price at the line's end (the order page: names only). **More than
three are folded:** the first three, then a 44 px button `finish.more.*` («وواحد كمان», «واتنين كمان»…,
`aria-expanded`); open it shows all lines and the button reads `finish.fewer`, focus stays on it, nothing above it
moves. The item's total is always visible without opening. The fold exists **only here**: the proof and the invoice
never fold.

| State | What she sees |
|---|---|
| No finishes | As today. |
| One to three | The block, no button. |
| Four or more | Three lines, the button; open: all lines. |
| Cart loading | Today's skeleton; the block comes with the item (stored with it), not after a second request. |
| Price changed or a finish no longer offered | Today's price-changed handling; checkout answers `finishOff` with «عدّل». |
| Order page | The same block, names only, folded the same way. Statuses, proof state and dates as today; **no word about days**. |
| Biggest case | 8 items (5,000 letterheads with five finishes next to a black folder with three): each block folds on its own; nothing sideways at 360. |
| Emails | The same names, one per line under the item. |

Pictures: `img/f44-ar-360.png`, `img/f44-ar-360-1-closed.png`, `img/f44-ar-360-2-open.png` (cart); `img/f50-ar-360.png`,
`img/f50-ar-360-2-items-closed.png`, `img/f50-ar-360-3-items-open.png` (order page, both items; the black folder's
line in the "made" words).

### Part 6. The proof page (S9), the text and the two ticks

The proof's three views per side and their chips are drawn by the «editor» chat (`gloss-proof.js`); you build the
rest. Summary rows as today; then a row **«التشطيبات»** across the full width, one line each (mark + full name),
**every finish, never folded** (she signs for them); on a folder using it «السلوفان: مط (داخل في السعر)». The guide
line `finish.pv.note`. The existing tick, then a **second tick** `finish.proof.ok`; empty at «موافق»:
`finish.proof.needOk`, focus on the box. Warnings she accepted keep today's list, with the finish lines.
Their ids: pf.finishText, pf.finishGap, pf.finishMix, pf.finishBig, pf.finishCover, pf.finishWhite, pf.blackPhotos (the same sentences as the editor's checks, numbers as numbers).
Checkout still needs every item's proof approved (two ticks), then payment by transfer as today.

Picture: `img/f47-ar-360.png` (the proof of the letterhead).

### Part 7. The invoice (S11)

The item's row with its total in bold; sub-row 1: paper and pack with its amount («أبيض، ١٬٠٠٠ ورقة»; on black «كارت
أسود، ١٬٠٠٠ فولدر»); then one sub-row per finish (mark + name) with its amount: **every finish, never folded** (a
bill lists every line, and it is printed: the mark prints). The sub-rows add up to the head row. With several pack
lines: today's pack sub-rows first, then a small heading row `invoice.finish.head` and the finish rows (priced for
the total copies). At 360 the quantity and unit columns are hidden as today; name and amount stay on one line, the
name wrapping under itself, never under the amount. No current picture of the invoice (f52, f53 are out of date):
build from these words; the sums are in part 2.

### Part 8. A black folder is made, not printed

In the cart, the proof, the order page, the invoice and the emails every sentence for a black folder takes the
site's own «made» twin (`.make`), as engraved and laser-cut pieces do today: `proof.st.pass.make` «جاهز للتنفيذ»,
`proof.method.make`, `proof.sides.make`, `proof.printFile.make`, `proofPage.intro.make`, `proofPage.approve.make`,
`track.placed.hint.make`, the `item.*.make` lines, `invoice.thanks.make`, `check.ok.make`. The grey line is paper and
pack only («كارت أسود، ١٬٠٠٠ فولدر»): **no «الطباعة: …» line and no sides text**. The proof's method row reads
`black.proof.method`; under the summary `black.proof.note`; the picture «ملف التنفيذ» shows the finishes alone on
white, each in its legend look. A letterhead or a white folder with finishes **is printed** and keeps the print
words. **A mixed order** (a letterhead and a black folder): the order page keeps the print words at the order's
level and puts the "made" words on the black folder's own line (ruling 29 c; the black card has no ink).
No current picture of the black folder's proof (f48, f49); the order page: `img/f50-ar-360.png`.

### Part 9. The words

Numbers through `POD.num`, money through `POD.money`; counted texts in four forms. `{finish}` is a name from
`names.md`. The same words are in `mock/finish-words.js` (reference only; do not copy by hand).

**Names** (`names.md`; the pass names are used on every line of the cart, the proof, the order page, the invoice and
the emails):

| Key | English | Arabic |
|---|---|---|
| `finish.spotuv` | Flat gloss | لمعة مسطّحة |
| `finish.raisedgloss` | 3D raised gloss | لمعة بارزة 3D |
| `finish.raisedfoil` | Raised foil | فويل بارز |
| `finish.hotfoil` | Hot foil | بصمة فويل |
| `finish.withColour` | {finish}, {colour} | {finish} {colour} |
| `foil.colour` | Foil colour | لون الفويل |
| `foil.glitter` | Glitter | جليتر |
| `foil.gold` | Gold | ذهبي |
| `foil.holo` | Holographic | هولوجرام |
| `foil.rosegold` | Rose gold | روز جولد |
| `foil.silver` | Silver | فضي |
| `foil.white` | White | أبيض |
| `paper.blackcard` | Black card | كارت أسود |
| `pass.hotfoil-glitter` | Hot foil, glitter | بصمة فويل جليتر |
| `pass.hotfoil-gold` | Hot foil, gold | بصمة فويل ذهبي |
| `pass.hotfoil-holo` | Hot foil, holographic | بصمة فويل هولوجرام |
| `pass.hotfoil-rosegold` | Hot foil, rose gold | بصمة فويل روز جولد |
| `pass.hotfoil-silver` | Hot foil, silver | بصمة فويل فضي |
| `pass.hotfoil-white` | Hot foil, white | بصمة فويل أبيض |
| `pass.raisedfoil-glitter` | Raised foil, glitter | فويل بارز جليتر |
| `pass.raisedfoil-gold` | Raised foil, gold | فويل بارز ذهبي |
| `pass.raisedfoil-holo` | Raised foil, holographic | فويل بارز هولوجرام |
| `pass.raisedfoil-rosegold` | Raised foil, rose gold | فويل بارز روز جولد |
| `pass.raisedfoil-silver` | Raised foil, silver | فويل بارز فضي |
| `pass.raisedgloss` | 3D raised gloss | لمعة بارزة 3D |
| `pass.spotuv` | Flat gloss | لمعة مسطّحة |

**Words of the cart, proof, order page and invoice:**

| Key | English | Arabic |
|---|---|---|
| `black.proof.method` | Finishes on black card | تشطيبات على كارت أسود |
| `black.proof.note` | Real black card. Nothing is printed in colour on it: what you see is foil and gloss. | كارت أسود حقيقي. مفيش طباعة ألوان عليه: اللي شايفه فويل ولمعة. |
| `finish.fewer` | Show fewer | اعرض أقل |
| `finish.more.few` | and {n} more | و{n} كمان |
| `finish.more.many` | and {n} more | و{n} كمان |
| `finish.more.one` | and 1 more | وواحد كمان |
| `finish.more.two` | and 2 more | واتنين كمان |
| `finish.proof.needOk` | Tick the second box to approve the finishes. | علّم على المربع التاني علشان توافق على التشطيبات. |
| `finish.proof.ok` | I've previewed the design and its finishes, and I approve where each finish goes and its colour. | شفت التصميم والتشطيبات في المعاينة، وموافق على مكان كل تشطيب ولونه. |
| `finish.proof.title` | Finishes proof | بروفة التشطيبات |
| `gloss.proof.lam` | Lamination | السلوفان |
| `gloss.proof.lamValue` | Matte (included) | مط (داخل في السعر) |
| `invoice.finish.head` | Finishes | التشطيبات |
| `finish.words` | Finishes | التشطيبات |
| `finish.pv.note` | The preview is a guide, not an exact replica. Fine details, small text and how strong the shine is may look different. | المعاينة للتوضيح، مش نسخة طبق الأصل. التفاصيل الصغيرة والكلام الصغير وقوة اللمعة ممكن يبانوا مختلفين. |
| `finish.paid` | This order is paid with these finishes. You can move or resize them, not add or remove one. | الطلب ده مدفوع بالتشطيبات دي. تقدر تحرّكها أو تكبّرها، بس مش هينفع تزوّد أو تشيل تشطيب. |

**What the server answers** (`src/i18n.js`, shown in today's red toast; `badOption` is existing):

| Key | English | Arabic |
|---|---|---|
| `finishMin` | Finishes are made from {n} copies up. Choose {n} or more, or remove the finishes. | التشطيبات بتتعمل من {n} نسخة وطالع. اختار {n} أو أكتر، أو شيل التشطيبات. |
| `finishNotHere` | Finishes aren't available on this product. | التشطيبات مش متاحة على المنتج ده. |
| `foilColour` | That foil colour isn't available. Pick another. | لون الفويل ده مش متاح. اختار لون تاني. |
| `finishOff` | Finishes aren't available right now. Remove them to order, or try again later. | التشطيبات مش متاحة دلوقتي. شيلها عشان تطلب، أو جرّب بعدين. |
| `finishPaper` | One of your finishes doesn't work with this paper. Open the design and change it. | في تشطيب في تصميمك مش مع الورق ده. افتح التصميم وغيّره. |
| `finishCheck` | Something about the finishes must be fixed. Open the design and look at the check list. | في حاجة في التشطيبات لازم تتصلّح. افتح التصميم وشوف قايمة الفحص. |
| `blackMin` | The black card is made from {n} folders up. | الكارت الأسود بيتعمل من {n} فولدر وطالع. |
| `blackInk` | There is no colour printing on the black card. Open the design and give each part a finish. | مفيش طباعة ألوان على الكارت الأسود. افتح التصميم وادّي كل جزء تشطيب. |

## 3. Open points and known limits

1. **After payment, the server's answer.** The spec has no sentence for a request that adds or removes a finish on a
   paid order (the editor never offers it). Recommendation: answer with the words of `finish.paid` under a server
   key of its own (`finishPaid`), so the customer is told what she can do. Confirm before you add the key.
2. **Data shape** with the «editor» chat: settle it with them on #340 (their file, open point 1): each part carries a
   pass id and a colour; the cart item carries a list of `{ pass, parts }`.
3. **Samples:** every price, pack above 500 or 250, coverage number and size in the pictures is a sample until the
   printer's quote; whether finishes add days is also the quote's (none added until then).
4. **A mixed order's words** (part 8) follow ruling 29 c; the spec has no sentence for the order level beyond it.
5. **Not checked:** the shop's pages were not opened as pages; no picture of the invoice or the black folder's proof is
   current; the emails have no picture. Context7 was not reachable (no library documentation read).
6. **Out of scope here:** the dashboard (job card, send panel, Review, plan, the printer's price list, Accounts,
   stock) and everything inside the editor.
7. Nothing here changes `CLAUDE.md`: prepayment only; nothing printed in house; «المطبعة / الورشة» for whoever makes
   the work, «مورد» only for sellers of blanks, production supplies and packaging; the black card is a blank.
