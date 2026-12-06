# Build file for the main chat: the QR code tool, everything outside the editor (#343)

**For:** the main chat (account 1). **Its pair:** `handoff-editor.md` (the «editor» chat: the tool, its forms, the strip, the checks, the tick dialog, the preview; screens S1 to S13). This file covers only what is outside the editor: the order side (S14, S15), the product flag, the server's rules, and the three legal sentences.
**Branch:** `uiux/design-work`. **Folder:** `docs/uiux/work/2026-12-06-qr-tool/` (`ux-spec.md` is the long version; `rulings.md`, `ds.md`, `owner-answers.md`, `sheet-content.md`).
**Written:** 6 Dec 2026, UI/UX account. Nothing here edits `src/` or `public/`. Every file named below is the main chat's, unless it says "editor".

## 1. Management's decisions (his words, Cairo time, 6 Dec 2026)

- **13:45: "64. A 65. A 66. A 67. A"** (one line each, asked at 13:44).
  - **64 A:** the tool is only on paper, stickers, flat acrylic and signs. Here: the flag `qr: true` on 38 products (section 5). Not on T-shirts, bags, mugs, bottles and glasses yet.
  - **65 A:** a code that does not scan is remade free only if the piece differs from the preview, or the code fails when we scan it ourselves. Not covered: a number or link the customer typed wrong, a small size or light colours kept after our warning. Here: the two guarantee sentences.
  - **66 A:** the team may stop an order whose code opens something harmful, fake or illegal, and the customer ticks that they are responsible for what the code opens. Here: the team's card and its button (the tick itself is the editor's); the stop is today's «اطلب تعديلات من العميل», no new flow.
  - **67 A:** phone numbers and Wi-Fi passwords may be inside a code; one sentence on the privacy page; on the order the password stays hidden until tapped. Here: the privacy sentence, the hidden password (rules 4 to 9).
- **14:44: "Yes for all recommended"** on the design sheet (questions 68 to 70, sent 14:39). Read as: the design is approved as drawn with the eight "decided for you" lines (68), and the words are approved (69): the tick, the two guarantee sentences and the privacy sentence. Question 70 (sending these files): his words "70. Yes" at 14:48.
- The "decided for you" lines that touch this file: the cart and the order page show nothing new (the proof inside the cart shows the same block as S15); the tick covers every design with a code, whatever the type; up to 4 codes a side; a names list gets the same code on every copy.

## 2. The pictures (Arabic, 360 wide, 2x; the codes in them are real and scan)

Base: `https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/`

- [`qb-s14-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qb-s14-ar-360.png?raw=true): the job panel, password hidden. Tall picture: look at the lower half, the card «الكود ده بيفتح» (two rows: a Link with «افتح اللينك», a Wi-Fi with eight dots and «اظهر»; the tick date; «اطلب تعديل في الكود»). The blue «كود QR» tag is in the header at the top.
- [`qb-s14-ar-360-shown.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qb-s14-ar-360-shown.png?raw=true): the same card after a team member with the `files` right tapped «اظهر»: the sample password is shown and the button reads «اخفي». Same place, lower half.
- [`qb-s15-ar-360.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qb-s15-ar-360.png?raw=true): the customer's proof page, password hidden. Very tall: look between two thirds and four fifths of the height, from «الأكواد على تصميمك» down to the tick and the green button. Everything above and below is today's page.
- [`qb-s15-ar-360-shown.png`](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qb-s15-ar-360-shown.png?raw=true): the same block after the customer tapped «اظهر كلمة السر»: the password is shown, the button reads «اخفي كلمة السر».

The sample names, numbers, links and the password in the pictures are invented. The pictures are drawn on the real `/proof` page and the real dashboard style sheets, so classes can be copied.

## 3. The seam: what the editor stores, and what these parts read

The editor (its file `handoff-editor.md` says how) saves, on every code object of a side, **one new property `qr`** (in `EXTRA_PROPS`): the type (`place`, `whatsapp`, `contact`, `link`, `wifi`) and its boxes (link; phone and optional message; name, phone, optional e-mail; network name and password). It is part of the design's stored sides, so it travels with the item into the cart, the order, the proof and the job panel. Nothing here reads the picture of the code.

Rules for the seam:
1. **The server builds every "this code opens" line, always; never the browser.** The shared module is **`public/js/qr-rules.js`** (`window.POD_QR`; the file is written by the «editor» chat, the server's `require` of it is wiring marked `// ed:`). It exports `payload(qr)`, `opens(qr, lang)`, `limits` and `normalizePhone`. The server calls it on the stored boxes. A line sent by the browser is ignored.
2. **The server validates the boxes** on add-to-cart and on save (rules 10 to 13) and answers `qrBad`, `qrNotHere`, `qrTooMany`.
3. **The tick's date.** The editor shows the dialog and sends the tick with the add-to-cart request, as it does for imported pictures (`imports` plus `rightsConfirmedAt`, `src/app.js` near 2745). The server stamps **`qrRightsAt`** on the item when the design holds a code and the tick came, and copies it where `rightsConfirmedAt` is copied (re-orders, `5580`). No tick: the item is refused. The request field is **`qrConfirmed: true`**, as in `handoff-editor.md`. **The names at this seam** (the property `qr`, the module `qr-rules.js` / `POD_QR` and its four exports, the field `qrConfirmed`, the date `qrRightsAt`) are proposals: **any change to them is agreed on #343 before coding**, by both chats.
4. The data the order side reads: per item, the list of codes `{type, boxes}` in design order (up to 4 a side), the item's `qrRightsAt`, and whether the item is a names-list order (`merge`).

## 4. The parts to build

**4.1 Team's card, in both job panels** (S14). Next to the imported-pictures card (`importInfo`, `public/js/admin.js` near 2308, drawn near 2980 and 3016). Shown only when the item has a code; absent otherwise.
- A «كود QR» tag in the job header (`.pill` with the info tone, class `qr-pill`, like `import-pill`; not the pink one).
- A `section.na-card` with the title `admin.qr.title`; a list, one row per code. A row: `.na-tag` «كود ١ من ٢» (`admin.qr.n`), then the line (`admin.qr.row.*`, without the repeated head), then «افتح اللينك» (`.btn.btn-sm`, new tab, `noopener nofollow`) for Link, Location and WhatsApp.
- A Wi-Fi row adds `admin.qr.pass`, the password as eight dots in a `.na-sku` chip, `admin.qr.hidden`, and the toggle `admin.qr.reveal` / `.conceal` (N2, display variant).
- A names-list order shows each code once with `admin.qr.same`. After the rows: `admin.qr.ticked` with the date of `qrRightsAt` (muted line, like `importInfo`'s). Last: the button `admin.qr.ask`.
- «اطلب تعديل في الكود» writes `admin.qr.askNote` into the review note box of the item (`rvNote[item.id]`, the box `#rv-note-<id>`, near 4944) and opens the review card, where today's «اطلب تعديلات من العميل» (`rv.askChanges`, action `changes`) sends it. Nothing new on the server. Shown only to roles with `review.work`.
- Long links wrap in a left-to-right span and are cut with «…» after 70 characters as `importInfo` does; the full text is on tap. The card must not scroll sideways at 360, even with 4 codes.

**4.2 Customer's proof block** (S15). In `public/js/proof-ui.js` (`PodProofUI.html`), above the existing tick, only when the item has a code. This one part also shows inside a cart item's proof, because `cart.html` uses the same part: allowed (ruling 7b); no new line on the cart row itself, and the order page gets nothing besides this proof.
- Heading `proof.qr.title`; muted line `proof.qr.test`; one entry per code: the type name (`qr.type.*`, bold) and the line `qr.opens.*` (as drawn), the link and number in a left-to-right span.
- A Wi-Fi entry shows `admin.qr.pass`, eight dots, and the button `proof.qr.show` / `proof.qr.hide`. The password is **not in the page** until the customer taps (rule 8).
- The existing tick (`.approve-check`, `proof-page.js` near 71) keeps its sentence but reads `proof.ok.qr` when the item has a code. Give the tick line a 44 px minimum height, as the cart does. Shop pages do not load `admin-shell.css`: add one small rule for the dots chip (left-to-right, monospace) in `proof.css`.

**4.3 The three legal sentences** (words in section 7; Management approved them on 6 Dec at 14:44).
- `gu.covered.qr` and `gu.not.qr`: one line each on `/guarantee`, in the lists of what is and is not covered (the page's own list pattern). The editor shows a short line of the same meaning beside its colour and size warnings; that is the editor's.
- `pp2.qr.p`: one sentence in the «Who else sees it» block of the privacy page, directly after `pp2.share.p` (`public/js/i18n.js` near 454). That block says the printer gets the print files only, never name, phone or address; this sentence is the exception for a code's own content. «آخر تحديث» stays «ديسمبر ٢٠٢٦».
- Printers and workshops are called «المطبعة أو الورشة», never a supplier.

**4.4 Server words** `qrBad`, `qrNotHere`, `qrTooMany` in `src/i18n.js`.

## 5. The product flag

`qr: true` in `src/products.js` on exactly these **38** product ids (Management's decision 64 A as data, product by product, not by process: `uv` holds both flat signs and curved glasses):

- Paper (26): `invitations`, `greetingcard`, `foldedcards`, `postcards`, `giftvouchers`, `bookmarks`, `bizcards`, `flyers`, `brochures`, `menus`, `tablenumbers`, `placecards`, `certificates`, `letterhead`, `folders`, `dlenvelopes`, `eidenvelopes`, `notepads`, `notebook`, `invoicebook`, `labels`, `logostickers`, `stickersheet`, `namelabels`, `magnets`, `poster`.
- Stickers (2): `windowstickers`, `uvdtf`.
- Flat acrylic and plastic (8): `plaque`, `sign`, `acrylicnameplate`, `shield`, `qrstand`, `favourtags`, `keychain`, `idcards`.
- Signs (2): `rollup`, `banners`.

**Not flagged.** Never in this version: every embroidery side, all `engrave`, `lasercut` and `cnc` products, vector laser designs. Waiting for Management (64): `dtg`, `dtf`, `sublimation`, `textile` products (T-shirts, bags, mugs, cushions), bottle, tumbler, phonecase, `paperbags` (a paper bag is a bag), the four `uvwrap*`, the four `glass*`. My calls, out for now: `canvas`, `wrappingpaper`, `calendar`, `deskcalendar`, `booklets`, `quranbox`, `glassaward`. Books and photo prints have no editor. Licensed designs never open in the editor. Turning one on later is a one-line change. The editor reads the flag; it also hides the tool where the print area is too small and on a black folder (the editor's rule).

## 6. The rules (numbered)

1. **Words only from section 7.** Arabic «…», English “…”; copy, do not reword.
2. **The card keeps its title «الكود ده بيفتح».** Each row is the type and the line without the repeated head (`admin.qr.row.*`). The type is not said twice (no separate type tag beside «كود ١ من ٢»).
3. **Values left to right in Latin digits**: phone, link, network name, shown as typed inside `<bdi dir="ltr">` so the customer and the team can compare them with what was typed. The sentence around them stays right to left. Sizes elsewhere use Arabic digits through `POD.num`.
4. **The «كود QR» tag is today's `.pill` with the info tone** (`--tone-info-bg` / `--tone-info-ink`), class `qr-pill`. No new colour.
5. **A hidden password is always eight dots, «••••••••», whatever its length** (it never shows the length). The same on the team's card and on the proof.
6. **The password is not in the page until someone with the right taps.** The tap asks the server; the server sends the password only to a role with the `files` permission (Operations and Management: the people who can already download the print file that holds the code; `src/roles.js` 17 and 78). A role without `files` sees «مخفية» and **no toggle**, and its page holds no password. A second tap hides it again.
7. The password is also readable by anyone who scans the printed code or reads the print file: the hiding is a courtesy against looking over a shoulder (Management's wish, 67 A). The sentence on the privacy page says the printer or workshop can read it.
8. **On the proof page** the password is fetched on tap with the proof's own token (the link may be forwarded), never put in the page's data. The reply is for that item only.
9. **Never in a log, an e-mail, a list or an export**: the password is not written to logs, the order list, e-mails, the activity trail or the CSV exports. The card's line shows the network name only.
10. **The Egyptian mobile rule lives on the server only today** (`normalizeEgyptMobile`, `whatsappDigits`; `src/egypt.js` near 44, `src/dispatch.js` near 71). Accepts 01..., Arabic digits, +20, 0020, spaces, dashes, a missing leading 0; turns it into the `wa.me/20…` form the shop uses (`app.js` near 12205). Other countries need their code; landlines are refused. The editor needs a copy or a shared module with the same cases. **The server checks again on every save and add-to-cart**: a number sent straight to the server that is not accepted is refused with `qrBad`.
11. **Other boxes the server checks:** Link: only `http` and `https`, no spaces, refuse `javascript:` and the like, at most 200 bytes. Location: hosts `google.com/maps`, `maps.app.goo.gl`, `goo.gl/maps`, `maps.google.com`. Contact: name, mobile, optional well-formed e-mail. Wi-Fi: network name, optional password. WhatsApp message: at most 120 characters. A box that fails: `qrBad`.
12. **Up to four codes a side.** A fifth is refused: `qrTooMany` (400).
13. **A product without the flag refuses a code**: `qrNotHere` (400), on add-to-cart and on save. Nothing is deleted silently. This is the stop for a design with a code that reaches such a product by another road (an old draft, a share link, a product change). The editor shows the same stop beforehand («امسح الكود عشان تكمّل»); the server's answer is the one that counts.
14. **A names-list order** (`merge`) shows each code once with `admin.qr.same` («نفس الكود على كل نسخة»). A code per person is not part of this work.
15. **Nothing new on the cart row or the order page** besides the proof block inside the proof.
16. **The tick's date is stored with the item** (`qrRightsAt`) and shown on the card. An item with a code and no tick is refused. Once per design, whatever the type, one tick even with four codes.
17. **The stop uses what exists:** `rv.askChanges` («اطلب تعديلات من العميل») returns the item to the customer with the team's note; for an item already approved, `reopen`; to end the order, the existing cancel (reason required). No new flow.
18. **Dashboard targets:** buttons and the toggle at least 44 px; the card never scrolls sideways at 360; focus ring as the dashboard's.
19. **Printers and workshops, never suppliers**, in every sentence.

20. **Window stickers made reversed** (`clearin`): the editor shows the code the right way round and the print file is reversed by today's server step (`src/dispatch.js`). The main chat checks that this step still applies to a code drawn as vector squares, and that the reversed sticker scans from the other side of the glass.

## 7. The words, by key (copied from `ux-spec.md` §3)

**Team's card** (`public/js/i18n*.js`, admin block)

| Key | English | Arabic |
|---|---|---|
| `admin.qr` | QR code | كود QR |
| `admin.qr.title` | This code opens | الكود ده بيفتح |
| `admin.qr.n` | Code {i} of {n} | كود {i} من {n} |
| `admin.qr.row.place` | Location: Google Maps, {link} | مكان على الخريطة: خريطة جوجل، {link} |
| `admin.qr.row.wa` | WhatsApp: {phone} | واتساب: {phone} |
| `admin.qr.row.waMsg` | WhatsApp: {phone}, with the message “{text}” | واتساب: {phone}، ومعاه رسالة «{text}» |
| `admin.qr.row.contact` | Contact card: {name}, {phone} | جهة اتصال: {name}، {phone} |
| `admin.qr.row.link` | Link: {link} | لينك: {link} |
| `admin.qr.row.wifi` | Wi-Fi: {name} | واي فاي: {name} |
| `admin.qr.same` | The same code on every copy. | نفس الكود على كل نسخة. |
| `admin.qr.pass` / `admin.qr.hidden` | Password / Hidden | كلمة السر / مخفية |
| `admin.qr.reveal` / `admin.qr.conceal` | Show / Hide | اظهر / اخفي |
| `admin.qr.open` | Open the link | افتح اللينك |
| `admin.qr.ticked` | The customer confirmed on {date} that they are responsible for what the code opens. | العميل أكّد يوم {date} إنه مسؤول عن اللي الكود بيفتحه. |
| `admin.qr.ask` | Ask for a change to the code | اطلب تعديل في الكود |
| `admin.qr.askNote` | The code on your design opens something we can’t make. Change the link or delete the code, then send it again. | الكود اللي على تصميمك بيفتح حاجة مش هنقدر نعملها. غيّر اللينك أو امسح الكود، وابعته تاني. |

**Proof page and cart**

| Key | English | Arabic |
|---|---|---|
| `proof.qr.title` | The codes on your design | الأكواد على تصميمك |
| `proof.qr.test` | Check that each one opens the right thing. Scan it with another phone. | اتأكد إن كل كود بيفتح الحاجة الصح. امسحه بموبايل تاني. |
| `proof.qr.show` / `proof.qr.hide` | Show / Hide the password | اظهر كلمة السر / اخفي كلمة السر |
| `proof.ok.qr` | I’ve checked this proof: product, size, colours, spelling, layout and the codes. | راجعت البروفة دي: المنتج، المقاس، الألوان، الإملاء، ترتيب التصميم والأكواد. |

**The three legal sentences** (Management approved the words, 14:44)

| Key | English | Arabic |
|---|---|---|
| `pp2.qr.p` | If you put a phone number, a Wi-Fi password or other details in a QR code, they are written inside the printed code. The printer or workshop that makes your piece can read them, and our team sees them on your order (a Wi-Fi password stays hidden until it is tapped). | لو كتبت في كود QR رقم تليفون أو كلمة سر واي فاي أو أي بيانات، بتبقى مكتوبة جوه الكود المطبوع. المطبعة أو الورشة اللي بتعمل قطعتك تقدر تقراها، وفريقنا بيشوفها في طلبك (وكلمة سر الواي فاي بتفضل مخفية لحد ما حد يدوس عليها). |
| `gu.covered.qr` | A code is remade free if the piece differs from the preview, or if the code fails when we scan it ourselves. | الكود بيتعمل تاني ببلاش لو القطعة طلعت مختلفة عن المعاينة، أو لو الكود مابيتقراش لما نجرّبه إحنا. |
| `gu.not.qr` | Not covered: a number, link or word you typed wrong, or a small size or light colours you kept after our warning. | مش داخل في الضمان: رقم أو لينك أو كلمة اتكتبت غلط، أو مقاس صغير أو ألوان فاتحة سبتهم بعد ما التحذير ظهرلك. |

**Server answers** (`src/i18n.js`)

| Key | English | Arabic |
|---|---|---|
| `qrBad` | The QR code details are not valid. Open the code and check it. | بيانات كود QR مش مظبوطة. افتح الكود وراجعه. |
| `qrNotHere` | This product can’t carry a QR code. | المنتج ده مينفعش عليه كود QR. |
| `qrTooMany` | There are too many codes on this side. | الأكواد على الوجه ده كتير أوي. |

**Used by the proof as drawn** (the editor's keys, in `i18n-qr.js`; this file only reads them): `qr.type.place` Location / مكان على الخريطة; `qr.type.whatsapp` WhatsApp / واتساب; `qr.type.contact` Contact card / جهة اتصال; `qr.type.link` Link / لينك; `qr.type.wifi` Wi-Fi / واي فاي; and the lines `qr.opens.place`, `.wa`, `.waMsg`, `.contact`, `.link`, `.wifi` (spec §3). The proof page does not load the editor's script: load the same words by the page's own key loading, or copy the six types and six lines as `proof.qr.*` keys with the same text. The six lines, exactly (from `ux-spec.md` section 3):

| Key | English | Arabic |
|---|---|---|
| `qr.opens.place` | This code opens: Google Maps, {link} | الكود ده بيفتح: خريطة جوجل، {link} |
| `qr.opens.wa` | This code opens: WhatsApp on {phone} | الكود ده بيفتح: واتساب على الرقم {phone} |
| `qr.opens.waMsg` | This code opens: WhatsApp on {phone}, with the message “{text}” | الكود ده بيفتح: واتساب على الرقم {phone}، ومعاه رسالة «{text}» |
| `qr.opens.contact` | This code opens: a contact card for {name}, {phone} | الكود ده بيفتح: كارت جهة اتصال باسم {name}، {phone} |
| `qr.opens.link` | This code opens: {link} | الكود ده بيفتح: {link} |
| `qr.opens.wifi` | This code opens: the Wi-Fi network {name} | الكود ده بيفتح: شبكة الواي فاي {name} |

## 8. Parts to reuse, and the new part N2 (from `ds.md`)

Reuse as they are: `section.na-card` and its `h3` (`admin-shell.css` 94, `admin-orders.css` 25); `.na-tag`; `.na-sku` chip (`admin-shell.css` 256); `.btn.btn-sm`; `.pill` with the info tone; the `importInfo` pattern for the muted tick line, the «…» cut after 70 characters and the new-tab link; the review note box and `rv.askChanges`; on the proof, the `.proof-names` heading style (h4 14 / 700 with `p.muted.small`), the `.pf-box ul li` list (`proof.css` 15 to 20) and `.approve-box > label.approve-check` (`proof.css` 85 to 89).

**N2, secret box with show / hide, display variant** (new; the input variant is the editor's). The site has no show / hide anywhere today. Display variant: `<bdi dir="ltr">••••••••</bdi>` (on the dashboard inside a `.na-sku` chip; on shop pages one small rule for a left-to-right monospace chip) plus a `.btn.btn-sm` with the word «اظهر» / «اخفي» (a word, not an eye icon), `aria-pressed`, `aria-controls` pointing at the chip, at least 44 x 44. Shown state keeps the button as «اخفي». No colour change, no animation; the box is left to right in both directions. Hidden state has `aria-label` «مخفية».

## 9. How to check it

1. A role **without** `files` never receives the password: open the card, the page holds no password, no toggle, and the server's reveal answers 403.
2. A role **with** `files` taps «اظهر»: the password shows; tap again: eight dots. Reload: eight dots again.
3. A password of 3 characters and one of 30 both show exactly eight dots.
4. Send a WhatsApp code with a non-Egyptian number (for example `+44…` without being allowed, or a landline `02…`) straight to the server: refused with `qrBad`. `01001234567`, `+201001234567`, `00201001234567` and Arabic digits are accepted and give the same `wa.me/20…` text.
5. Send a link `javascript:…`, a link over 200 bytes, a fifth code on a side, and a code on a product without the flag: refused (`qrBad`, `qrBad`, `qrTooMany`, `qrNotHere`).
6. A line sent by the browser is ignored: change a stored box by hand and the card and the proof show the new line built by the server.
7. **The proof block matches the codes:** for a design with a Link and a Wi-Fi code, scan each code from the proof page's own picture with a phone: what opens is what its line says; the card's row and the proof's line say the same thing.
8. The proof's password is not in the page source or the proof's data until the customer taps; the tap with a wrong token fails.
9. An item with a code and no tick is refused; with the tick, `qrRightsAt` is stored and the card shows the date; a names-list order shows each code once with «نفس الكود على كل نسخة».
10. «اطلب تعديل في الكود» fills the review note with `admin.qr.askNote`, opens the review card, and «اطلب تعديلات من العميل» sends it as today. Roles without `review.work` do not see the button.
11. An old order with no code: no tag, no card, no block, nothing changed. The cart row and order page are unchanged.
12. At 360 wide, with four codes and a long link: no sideways scroll, all targets at least 44 px. The guarantee and privacy pages show the new sentences in Arabic and English.
13. Run the full test gate on everything together before deploying; tests for the shared module and the server rules belong with the «editor» chat's wiring and this part's checks.

## 10. Not in this build

The editor's screens S1 to S13 (the «editor» chat). Embroidery, engraving, laser and CNC; T-shirts, bags, mugs, bottles, glasses and paper bags (waiting for Management). A code per person in a names list (belongs with #344). The QR box of the fill-in form (waits with #342). A logo in the middle, a finish on a code, a ground colour. New lines on the cart row or the order page. Checking every code by hand: the team may look, it is not a step.

## 11. Before it goes live

- **One test print through Operations**, on the paper and acrylic we use, to confirm the smallest size (2 cm, and modules x 0.5 mm) and the colour limits (contrast 3:1 and 5:1). The numbers are proposals; the editor's file carries them. The flag stays off for customers until the print is confirmed.
- The forms tried on a real Android phone and an iPhone with the keyboard open (the «editor» chat's).
- Posted on #343 with Management's OK to send ("70. Yes", 6 Dec 2026, 14:48 Cairo time). Each file stands alone.
