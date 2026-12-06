# Build file for the «editor» chat: the QR code tool (#343)

**For:** the «editor» chat (`docs/handoff/editor.md` says what it owns). **The main chat's part** is in `handoff-main.md` (the team's card S14, the proof page S15, the cart item's proof block, the guarantee and privacy sentences, the `qr: true` product flag, the server's rules). Posted on #343 with Management's OK to send (his words: "70. Yes", 6 Dec 2026, 14:48 Cairo time); each file stands alone.
**Written:** 6 Dec 2026, UI/UX account. Spec: `ux-spec.md` (rules 1 to 27, words in section 3), `rulings.md` (1 to 10), `ds.md` (parts). Nothing here edits `src/` or `public/`. Questions on this part go on #343.

## 1. What this is and what Management decided

A new editor tool: the customer picks what a QR code opens (Location, WhatsApp, Contact card, Link, Wi-Fi), fills one to three boxes, and the code appears on the design with a line of plain words saying what it opens. Today the customer has no such tool (the QR stand's ready designs only carry a «ضع الكود هنا» placeholder to upload a picture into).

His words, 6 Dec 2026, Cairo time:
- **5 Dec**, on the research: "1. yes to all three" (the fill-in form, this tool, type or paste names). Editor features are the «editor» chat's, drawn first by the UI/UX account.
- **13:45, "64. A 65. A 66. A 67. A"**: **64 A** the tool comes first on paper, stickers, flat acrylic and signs; not yet on T-shirts, bags, mugs, bottles, glasses. **65 A** a code that does not scan is remade free only if the piece differs from the preview or the code fails when we scan it ourselves; not covered if the customer typed it wrong or kept a small size or light colours after our warning. **66 A** the team may stop an order whose code opens something harmful, fake or illegal, and the customer ticks that they are responsible for what it opens. **67 A** phone numbers and Wi-Fi passwords inside a code are allowed; one privacy sentence; on the order the Wi-Fi password stays hidden until tapped.
- **14:44, "Yes for all recommended"**: the design and the words are approved as drawn, with the sheet's eight "decided for you" lines: paper bags wait with the other bags; no tool on embroidery, engraving, laser or CNC products; the tick shows for every kind of code, once per design; the try-it sentence and «افتحه هنا» are in the preview only; no logo in the middle of a code, no finish on a code, no tool on a black folder; at most 4 codes on one side; a names list gets the same code on every copy; the cart and the order page show nothing new. (Decided earlier with 64 to 67: black on white by default with the customer's colours and a stop when too faint; smallest size 2 cm, bigger with more data; the fill-in form's QR box waits with #342.)

## 2. The pictures (branch `uiux/design-work`, Arabic, 360 px unless said)

- [qa-s1-ar-360.png](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qa-s1-ar-360.png?raw=true): S1, «المزيد» on a business card with the new row «كود QR» and its help line.
- [qa-s1-ar-360-hint.png](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qa-s1-ar-360-hint.png?raw=true): S1 hint: the empty-design line on a product that suits it.
- [qa-s2-ar-360.png](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qa-s2-ar-360.png?raw=true): S2, the chooser: five rows, one help line each.
- [qa-s3-ar-360.png](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qa-s3-ar-360.png?raw=true): S3, WhatsApp form: live code tile + words line first, number box under it. Also `-error`, `-scrolled`.
- [qa-s4-ar-360.png](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qa-s4-ar-360.png?raw=true): S4, Location form (pasted Maps link) on the wedding invitation.
- [qa-s5-ar-360.png](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qa-s5-ar-360.png?raw=true): S5, Contact card form with an Arabic name; `-scrolled` shows the lower boxes.
- [qa-s6-ar-360.png](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qa-s6-ar-360.png?raw=true): S6, Wi-Fi form; `-shown` password shown; `-scrolled`. The warning sits right under the password box.
- [qa-s7-ar-360.png](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qa-s7-ar-360.png?raw=true): S7, Link form; `-long` is the 150-byte link with the density warning and the larger minimum.
- [qb-s8-ar-360.png](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qb-s8-ar-360.png?raw=true): S8, the code selected on the card: strip «تم · غيّر الكود · اللون · المزيد», the dotted clear-zone guide, the words line.
- [qb-s9-ar-360-colour.png](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qb-s9-ar-360-colour.png?raw=true): S9, colour dots with the contrast result in the strip.
- [qb-s9-ar-360-checks.png](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qb-s9-ar-360-checks.png?raw=true): S9, the check list: a stop and a warning with the legend row for the clear zone.
- [qb-s9-ar-360-small.png](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qb-s9-ar-360-small.png?raw=true): S9, the code refused below its smallest size (message `qr.check.small`).
- [qa-s10-ar-1366.png](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qa-s10-ar-1366.png?raw=true): S10, computer: the form in the docked panel; the code stays in view.
- [qb-s11-ar-360.png](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qb-s11-ar-360.png?raw=true): S11, «معاينة حية»: the code at 192 px or more, its line, the try-it sentence (`qr.try`) and «افتحه هنا».
- [qb-s12-ar-360.png](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qb-s12-ar-360.png?raw=true): S12, the tick at «أضف إلى السلة» (unticked); `-ticked` ticked.
- [qb-s13-ar-360.png](https://github.com/smah1064/test/blob/uiux/design-work/docs/uiux/work/2026-12-06-qr-tool/img/qb-s13-ar-360.png?raw=true): S13, changing to a product that cannot carry a code: take off and keep.

**Not to build, the pictures' own** (ruling 8 and 9): S6 alone has a smaller code tile (about 56 px): the tile is one size on every form (N1). The chip «جاهز للطباعة» on the sample card is forced: the real editor flags sample words. S9-checks shows a greeting card with three codes and three faults to show three states: not a real design. The team's card and the proof page (S14, S15) are the main chat's.

## 3. The rules (editor's part; `ux-spec.md` numbers in brackets)

1. **Which products** [1, 2, 3]: the tool shows only where the product has `qr: true` (the main chat adds it; read `st.product.qr`). The 38 are: invitations, greetingcard, foldedcards, postcards, giftvouchers, bookmarks, bizcards, flyers, brochures, menus, tablenumbers, placecards, certificates, letterhead, folders, dlenvelopes, eidenvelopes, notepads, notebook, invoicebook, labels, logostickers, stickersheet, namelabels, magnets, poster, windowstickers, uvdtf, plaque, sign, acrylicnameplate, shield, qrstand, favourtags, keychain, idcards, rollup, banners. Anything else: **nothing shown** (no row, no greyed tool, no hint). Also hidden when the print area's short side is under 3 cm, on a black folder, and on any embroidery or vector-laser side. A code never takes a finish (spot UV, foil): treat it like a photo in the finish code.
2. **Where it lives** [S1, S2]: phone: a seventh row in «المزيد» (`more.qr` + `more.qrNote`); the hint `qr.hint` only on invitations, cards, menus, table numbers, place cards and the stand. Computer: a rail tool between Shapes and Names.
3. **The five types** [5 to 9]: one chooser (the current type marked ✓), then one form. Location: a pasted Google Maps link (hosts `google.com/maps`, `maps.app.goo.gl`, `goo.gl/maps`, `maps.google.com`). WhatsApp: number + optional first message (120 characters). Contact: name, mobile, optional e-mail; «املا من كلام الكارت» only when the design has such text. Link: `https://` added if missing; web links only; no spaces; over 120 bytes warn, over 200 bytes refuse. Wi-Fi: network, password (show/hide), WPA assumed, empty password = open, escape `\ ; , : "`, the warning right under the password box. The words line updates as the customer types and **never shows the Wi-Fi password**.
4. **Boxes** (ruling 7d): left-to-right (`dir="ltr"`) for number, link, e-mail, password; `dir="auto"` for network name, first message and the contact's name. Phone numbers, links and network names are shown **as typed, Latin digits, left to right** (`<bdi>`); sizes in cm go through `POD.num`.
5. **Egyptian numbers** [6]: 01…, Arabic digits, +20, 0020, spaces, dashes, a missing 0 → `20 1…` for `wa.me/`; other countries need their code; landlines refused. The rule exists on the server only (`src/egypt.js` `normalizeEgyptMobile`, `src/dispatch.js` `whatsappDigits`): build a shared module (see 7).
6. **Size** [11]: the code (dark squares only, without its border) is never under 2 cm and never under modules × 0.5 mm; resizing below it is clamped with `qr.check.small`; default size on adding = the minimum × 1.3. Examples (level M): 25 modules 2.0 cm, 29 → 2.0, 37 → 2.0, 49 → 2.5, 57 (the 200-byte limit) → 2.9 cm. After adding a dense code (over 120 bytes) one line says its smallest size (`qr.dense.size`, in the strip's result row). If the print area cannot hold it, use the editor's existing "no room" ask.
7. **The clear zone** [12]: 4 modules on every side that nothing else may enter. Drawn white where the product prints white or the paper is white; on kraft, cream and coloured papers it is the paper, and contrast is measured against the paper colour. On the canvas a thin dotted guide shows only while the code is selected or moved (N3); never printed; a legend row `qr.legend.clear` in `#check-legend` only when a code exists. Something inside it: warning `qr.check.clear`.
8. **Colours** [13]: default black on white; one colour picker for the code; the ground stays white or paper. Contrast ratio against the ground (use the garment check's formula in `checkIssues`): **under 3:1 = stop**, **3:1 to 5:1 = warning**, 5:1 and over fine; a code lighter than its ground = stop. The stop shows at once in the strip's result row, like the warning, and again in the check list and at «أضف إلى السلة». No logo in the middle.
9. **Placement checks** [14]: outside the print area = stop (`check.outside`); cut by the edge or bleed = **stop**; crossing a fold = **stop**; covered by another item = stop; near the edge = warning (`check.safe`; add the code to its "important" list); inside the clear zone = warning. Warnings go through the usual `askChecks`. Fold lines must come from the product's fold data (a build must, section 6).
10. **Several codes** [15]: at most 4 per side; copy makes another with the same boxes and counts; the fifth is refused with `qr.check.max`.
11. **Names-list design** [16]: the form and preview say `qr.same` («نفس الكود على كل نسخة»). A code per person is out. **Window stickers printed mirrored** (`clearin`) [17]: show the code the right way round; the server mirrors the file.
12. **The stand's placeholder** [18]: adding a code on a design that carries «ضع الكود هنا» puts the code on the placeholder, fitted, and removes the placeholder.
13. **Editing again** [19]: tap the code: the strip becomes «تم · غيّر الكود · اللون · المزيد» (add a case to `elItems`); a second tap on the selected code opens its form (on a computer: the properties dock). Saving the form is **one undo step**; copy and delete undo and redo like any object.
14. **The try-it sentence `qr.try` and «افتحه هنا»** [20] (ruling 8): in the live preview only (there is no separate «جرّبه» button: the word starts the sentence); the form's sheet keeps the plain-words line only. «افتحه هنا» only for Location, Link and WhatsApp (same address, new tab, no referrer); never claims the code was scanned.
15. **The tick** [21] (ruling 6b): once per design at «أضف إلى السلة» whenever the design has a code, whatever the type; one dialog even with 4 codes; reuse `confirmRights`' look (`.pv-modal > .card.rights-box`). Send `qrConfirmed: true` in the save request and keep the date for the item.
16. **Changing product** [4]: a product without the tool: a dialog (`qr.switch`) takes the code off **and keeps it**; it returns if the customer goes back (the same keep-for-later as a side with no room). A design that arrives on such a product another way keeps its code, and «أضف إلى السلة» stops with `qr.check.product`.

## 4. What is saved and what the main chat reads (the seam)

- **On the design:** each code is one object in the side's `editor.objects` with a new `EXTRA_PROPS` entry `qr`: `{ v: 1, type: 'place'|'whatsapp'|'contact'|'link'|'wifi', boxes: {…}, colour }`, the boxes exactly as typed (not only the text built from them). Draw it as **vector shapes** (one path for the dark squares + the tile), never a picture, or `check.lowres` flags it; whole-pixel squares in the 300 DPI export. A design saved before this has no `qr` and opens unchanged.
- **A shared module `public/js/qr-rules.js`** (`window.POD_QR`, like `gloss-rules.js`; the server requires it): exports `payload(qr)` (the text inside the code), `opens(qr, lang)` (the words line for a type), `limits` (the numbers in section 6) and `normalizePhone`. The file is yours; the server's `require` of it is wiring. **Who builds the "this code opens" lines: the server, always**, from the saved boxes with this same module. The editor shows its own line while the customer types but never sends one; a line sent by the browser is ignored.
- **With the order:** the save and add-to-cart requests carry the field `qrConfirmed: true` when the design has a code; the server stamps the date **`qrRightsAt`** on the item. An item with a code and no tick is refused.
- **The names at this seam** (the property `qr`, the module `qr-rules.js` / `POD_QR` and its four exports, the field `qrConfirmed`, the date `qrRightsAt`) are the same in `handoff-main.md`. They are proposals: **any change to them is agreed on #343 before coding**, by both chats.

## 5. Parts: new and reused (`ds.md`)

New: **N1** live code tile with its words line (pinned at the top of the phone sheet, above the first box; 72 × 72 at 360, 120 × 120 in the computer dock; a picture, not a scanner: scanning is tested in the preview card, 192 px or more). **N2** secret box with show/hide (a word button «اظهر» / «اخفي», `aria-pressed`, `type=password` ↔ `text`, `dir=ltr`, `autocomplete=off`). **N3** the clear-zone guide on the canvas.
Reuse: `.more-row`, the props sheet (`setSheet('props')`), `.el-bar` / strip, `#check-list` rows (stop = `li.error`, warning = `li.warn`), `.imp-row` link box, `#rights` dialog pattern, `#size-ask` / `#check-ask`, `.stage-hint`. Every new small button gets its own `min-height: 44px` (the editor page is outside the site's 44 px rule). Icons: inline SVG, 24 grid, stroke 2, round (`ds.md` section 3, rule 1).

## 6. Build musts

1. **The vendored `public/vendor/qrcode-generator-1.4.4.js` must run in UTF-8 mode** before any code is made: `qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8']`. Without it «سارة» becomes four wrong bytes (checked). Load the library lazily (56 KB, as `view-room.js` does).
2. **The fold line comes from the product's fold data** (`foldZone`), not a guess, or the fold stop cannot be understood.
3. Strip labels at least 12 px; colour dots a 44 px target; every box 48 px tall, every button 44 px.
4. **Try S3, S5, S6 on a real Android phone and an iPhone with the keyboard open.** The keyboard covers the lower sheet without resizing the editor: tile and words line first, first box right under them, last box `enterkeyhint="done"`.
5. **The numbers are proposals** (0.5 mm a square, contrast 3:1 / 5:1, 120 and 200 bytes, level M or Q): confirm with **one test print through Operations** (paper and acrylic) before the tool is switched on. Keep them in `qr-rules.js` only.
6. Focus: moves into the sheet or dialog on open and back on close; Escape and phone Back close; errors have `role="alert"`; the code on the canvas has the name `qr.aria`. Reduce-motion: no animation on the code.
7. Not asked here but needed: nothing is deleted silently; offline after the library loads, everything works; with no library and no connection show `msg.network` and keep what was typed.

## 7. Which file is whose (`docs/handoff/editor.md`)

**Yours, no wiring:** `public/js/editor.js`, `public/editor.html`, a new `public/js/i18n-qr.js` (the words below) and a new `public/css/qr-code.css` (or the editor's selectors in `styles.css`), `public/js/qr-rules.js`, `public/js/preview.js` (the preview card), `src/preflight.js` (new check ids `qrSmall`, `qrFaint`, `qrCut`, `qrCovered` via `mergeClientChecks`).
**Wiring, in its own commit "Wiring (main chat to review): QR code", lines marked `// ed:`:** `src/app.js` (the save request's `qrConfirmed`, the refusals `qrBad` / `qrNotHere` / `qrTooMany` are the main chat's per `handoff-main.md`), `public/js/i18n-proof.js` (`pf.*` words for the new check ids), any change to `src/products.js` (the main chat sets `qr: true`; you only read it), `public/js/common.js` (none expected). Keep wiring small: logic stays in `qr-rules.js`.

## 8. The words (`ux-spec.md` section 3, copied; `qr.*` and the two `more.qr*` keys)

Reuse existing keys: `more.tool`, `more.title`, `el.done`, `props.delete`, `msg.network`, `check.outside`, `check.cut`, `check.safe`, `check.hidden`, `rights.continue`. Placeholders `{link}` `{phone}` `{name}` `{cm}` `{text}` `{line}`. No counted sentence: no plural forms.

| Key | English | Arabic |
|---|---|---|
| `more.qr` | QR code | كود QR |
| `more.qrNote` | Scan to open a place, chat, contact or link | يتمسح عشان يفتح مكان أو شات أو جهة اتصال أو لينك |
| `qr.hint` | Want guests to scan something? Add a QR code from More. | عايز الضيوف يمسحوا حاجة؟ ضيف كود QR من «المزيد». |
| `qr.title` | What should the code open? | الكود يفتح إيه؟ |
| `qr.type.place` / `.placeNote` | Location / A Google Maps link | مكان على الخريطة / لينك من خرائط جوجل |
| `qr.type.whatsapp` / `.whatsappNote` | WhatsApp / A chat with your number | واتساب / شات على رقمك |
| `qr.type.contact` / `.contactNote` | Contact card / Saves your name and number in the phone | جهة اتصال / بتتحفظ باسمك ورقمك في الموبايل |
| `qr.type.link` / `.linkNote` | Link / A menu, Instagram page or website | لينك / منيو أو صفحة إنستجرام أو موقع |
| `qr.type.wifi` / `.wifiNote` | Wi-Fi / Joins the network with no typing | واي فاي / بيوصّل بالشبكة من غير كتابة |
| `qr.place.link` | Google Maps link | لينك خرائط جوجل |
| `qr.place.help` | Open the place in Google Maps, tap Share, then Copy link, and paste it here. | افتح المكان في خرائط جوجل، دوس «مشاركة»، وبعدين «نسخ اللينك»، والصقه هنا. |
| `qr.place.bad` | This is not a Google Maps link. Copy it from Share in Google Maps. | اللينك ده مش من خرائط جوجل. انسخه من «مشاركة» جوه خرائط جوجل. |
| `qr.wa.number` | Your WhatsApp number | رقم الواتساب بتاعك |
| `qr.wa.help` | Write it the way you always do: 01001234567. | اكتبه زي ما بتكتبه عادي: 01001234567. |
| `qr.wa.msg` / `qr.wa.msgHelp` | First message (optional) / Guests see it ready to send. | أول رسالة (اختياري) / الضيف بيلاقيها جاهزة للإرسال. |
| `qr.wa.bad` | This is not an Egyptian mobile number. For another country, start with its code, like +971. | الرقم ده مش رقم موبايل مصري. لو من بلد تانية ابدأ بكود البلد، زي +971. |
| `qr.contact.name` / `.phone` / `.email` | Name / Mobile / Email (optional) | الاسم / الموبايل / الإيميل (اختياري) |
| `qr.contact.fill` | Fill from the words on the card | املا من كلام الكارت |
| `qr.email.bad` | This email doesn’t look right. | الإيميل ده شكله مش مظبوط. |
| `qr.link.url` | Link | اللينك |
| `qr.link.help` | Paste the link. We add https:// if it is missing. A shorter link makes an easier code. | الصق اللينك. هنضيف https:// لو ناقصة. اللينك الأقصر بيطلّع كود أسهل في المسح. |
| `qr.link.bad` | This doesn’t look like a web link. Check it and try again. | ده مش شكل لينك. راجعه وجرّب تاني. |
| `qr.link.long` | That is too long for a code. Shorten it. | ده طويل أوي على كود. اختصره. |
| `qr.wifi.name` / `.pass` | Network name / Password | اسم الشبكة / كلمة السر |
| `qr.wifi.passHelp` | Leave it empty if the network has no password. | سيبها فاضية لو الشبكة من غير كلمة سر. |
| `qr.wifi.show` / `.hide` | Show / Hide | اظهر / اخفي |
| `qr.wifi.warn` | The password is printed inside the code. Anyone holding the piece can read it. | كلمة السر هتبقى مكتوبة جوه الكود المطبوع. أي حد معاه القطعة يقدر يقراها. |
| `qr.empty` | Fill this box first. | املا الخانة دي الأول. |
| `qr.add` / `qr.save` / `qr.change` | Add the code / Save the code / Change the code | ضيف الكود / احفظ الكود / غيّر الكود |
| `qr.colour` | Code colour | لون الكود |
| `qr.same` | The same code goes on every copy. | نفس الكود على كل نسخة. |
| `qr.opens.place` | This code opens: Google Maps, {link} | الكود ده بيفتح: خريطة جوجل، {link} |
| `qr.opens.wa` | This code opens: WhatsApp on {phone} | الكود ده بيفتح: واتساب على الرقم {phone} |
| `qr.opens.waMsg` | This code opens: WhatsApp on {phone}, with the message “{text}” | الكود ده بيفتح: واتساب على الرقم {phone}، ومعاه رسالة «{text}» |
| `qr.opens.contact` | This code opens: a contact card for {name}, {phone} | الكود ده بيفتح: كارت جهة اتصال باسم {name}، {phone} |
| `qr.opens.link` | This code opens: {link} | الكود ده بيفتح: {link} |
| `qr.opens.wifi` | This code opens: the Wi-Fi network {name} | الكود ده بيفتح: شبكة الواي فاي {name} |
| `qr.try` (preview only) | Try it before you order: scan it with another phone. A phone can’t scan its own screen. | جرّبه قبل ما تطلب: امسحه بموبايل تاني. الموبايل مبيقدرش يمسح شاشته. |
| `qr.tryOpen` (preview only) | Open it here | افتحه هنا |
| `qr.mirrored` | This sticker is made reversed so it reads right from outside the glass. | الاستيكر ده بيتعمل معكوس عشان يتقري صح من برّه الإزاز. |
| `qr.layer` | QR code | كود QR |
| `qr.check.small` | The code can’t be smaller than {cm} cm, or phones may not read it. | الكود مينفعش يبقى أصغر من {cm} سم، وإلا الموبايلات ممكن مايقروهوش. |
| `qr.check.faint` | The code colour is too close to what is behind it. Phones can’t read it. Pick a darker colour. | لون الكود قريب أوي من اللي وراه. الموبايلات مش هتقراه. اختار لون أغمق. |
| `qr.check.faintWarn` | The code colour is a bit light, so some phones may struggle. A darker colour is safer. | لون الكود فاتح شوية، فبعض الموبايلات ممكن تتعب معاه. الأغمق أضمن. |
| `qr.check.dense` | There is a lot in this code, so its squares are small. Shorter text or a shorter link gives an easier code. | الكود ده فيه حاجات كتير فمربعاته صغيرة. كلام أقصر أو لينك أقصر يطلّع كود أسهل. |
| `qr.check.fold` | The code crosses a fold. Move it to one side of the fold. | الكود فوق خط الطي. حرّكه لجنب واحد من الخط. |
| `qr.check.covered` | Something is on top of the code. Move it, or move the code. | في حاجة فوق الكود. حرّكها أو حرّك الكود. |
| `qr.check.clear` | Keep the empty border around the code clear. | سيب الحاشية الفاضية حوالين الكود فاضية. |
| `qr.legend.clear` | Empty border: keep it clear | الحاشية الفاضية: سيبها فاضية |
| `qr.dense.size` | This code has a lot in it. Its smallest size is {cm} cm. | الكود ده فيه حاجات كتير. أصغر مقاس ليه {cm} سم. |
| `qr.check.max` | There is no room for another code on this side. | مفيش مكان لكود تاني على الوجه ده. |
| `qr.check.product` | This product can’t carry a QR code. Delete the code to continue. | المنتج ده مينفعش عليه كود QR. امسح الكود عشان تكمّل. |
| `qr.switch` | This product can’t have a QR code. The code will be taken off and kept, and it comes back if you go back to the earlier product. | المنتج ده مينفعش عليه كود QR. الكود هيتشال وهنحتفظ بيه، وهيرجع لو رجعت للمنتج اللي قبله. |
| `qr.rights.title` | The code is your responsibility | الكود مسؤوليتك |
| `qr.rights.text` | Your design has a QR code. Our team may look at what it opens before the order goes to the printer or workshop. If it opens something harmful, fake or illegal, the order is stopped and comes back to you. A number or link typed wrong is not covered by our guarantee. | تصميمك فيه كود QR. فريقنا ممكن يبص على اللي الكود بيفتحه قبل ما الطلب يتبعت للمطبعة أو الورشة. ولو بيفتح حاجة مؤذية أو مزيّفة أو ممنوعة، الطلب بيتوقف ويرجعلك. ولو رقم أو لينك اتكتب غلط، ده مش داخل في الضمان. |
| `qr.rights.check` | I checked what the code opens, and I take responsibility for it: it is not harmful, fake or illegal. | راجعت اللي الكود بيفتحه وأتحمّل مسؤوليته: مش مؤذي ولا مزيّف ولا ممنوع قانونًا. |
| `qr.aria` | QR code. {line} | كود QR. {line} |

## 9. How to check it

1. On the 38 products the tool shows; on a T-shirt, mug, bottle, bag, embroidery, engraved or laser product it does not (no row, no hint). On a black folder and on a 2 cm key ring it does not.
2. Make each of the five kinds; **scan each with a real phone** and compare with the line of words under the code: Maps opens the place, WhatsApp opens the chat with the number (try 01…, +20…, Arabic digits), the contact card offers to save the Arabic name correctly, the Link opens, the Wi-Fi joins the network. A wrong number or link shows its message and adds nothing.
3. Tap the code: the strip appears; tap again: the form opens with the same boxes; save, undo, redo; copy; delete; a fifth code on a side is refused.
4. Make the code smaller than its minimum (clamped), choose a pale colour (warning), a very pale one (stop, at once in the strip, in the list and at the cart), move it over an edge, a fold, another item (stops).
5. A 150-byte link: the density warning and the one line with the smallest size; over 200 bytes refused.
6. Open a design saved before this: unchanged. Add a code and reload from the draft: the code and its boxes come back.
7. A names-list design says the same code on every copy. The mirrored window sticker scans when the exported file is flipped.
8. Change to a product without the tool: the dialog; go back: the code is back. Add to cart with a code: the tick dialog once; without ticking, no cart.
9. Arabic and English, 360 and 1366; nothing scrolls sideways; buttons 44 px; keyboard open on Android and iPhone keeps the code in view. Run all unit and browser tests, and old saved designs still make the same print files.

## 10. Not in this build

A code per person in a names list; the fill-in form's QR box (#342); a logo in the middle; a ground colour; light-on-dark codes; barcodes; finishes on a code; embroidery, engraving, laser, CNC; T-shirts, bags, paper bags, mugs, bottles, glasses (until Management says); canvas, wrapping paper, calendars, booklets, the Quran box, the glass award; a link shortener; changing a printed code after the order. Prepayment only and «بينتج مخصوص ليك» apply to every word: none offers cash on delivery or says we print.
