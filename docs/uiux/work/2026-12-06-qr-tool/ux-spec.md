# UX spec: the QR code tool in the editor (#343)

Task 2026-12-06-qr-tool. Inputs: `source-issue-343.md`, `study.md`, `owner-answers.md` (Management: 64 A, 65 A, 66 A, 67 A, 6 Dec
13:45 Cairo time), `rulings.md` (R1 to R5, chief of staff). Draw Arabic at 360 first; one computer (1366) twin only (S10).
Numbers marked **[real]** were computed with the vendored library or read from `src/products.js` on today's code; **[proposal]** is a
number the builder confirms (printer minimums, scan tests). Role names only. «…» Arabic, “…” English. Nothing here is drawn.

## 1. Rules (numbered; source in brackets: A64..A67 = Management's answers, R = ruling, I = issue #343, C = code)

**Who gets the tool (A64, R4)**
1. **The tool exists only on products named in a list, product by product** (a new flag `qr: true` in `src/products.js`, set by the main
   chat, Management's decision as data; not "by process", because `uv` holds both flat signs and curved glasses). **In** [real, 38
   products]: invitations, greetingcard, foldedcards, postcards, giftvouchers, bookmarks, bizcards, flyers, brochures, menus, tablenumbers,
   placecards, certificates, letterhead, folders, dlenvelopes, eidenvelopes, notepads, notebook, invoicebook, labels, logostickers,
   stickersheet, namelabels, magnets, poster (paper); windowstickers, uvdtf (stickers); plaque, sign, acrylicnameplate, shield, qrstand,
   favourtags, keychain, idcards (flat acrylic and plastic); rollup, banners (signs). **Out, never in v1** (R4):
   every embroidery side, all `engrave`, `lasercut`, `cnc` products and vector laser designs. **Out until Management says** (A64):
   `dtg`, `dtf`, `sublimation`, `textile` (T-shirts, bags, mugs, cushions), bottle, tumbler, phonecase, paperbags (a paper bag is a bag, ruling 6a), the four `uvwrap*`, four `glass*`.
   **Out, my call** (see 7.1): canvas, wrappingpaper, calendar, deskcalendar, booklets, quranbox, glassaward. No editor at all: books,
   photo prints (`/book`, `/photos`). Licensed designs never open in the editor (C `editor.js:370`): nothing to do.
2. **Also hidden when the print area is too small** to hold the smallest code with its border (shorter side under 3 cm). Applies to a
   product in the list, so no tool ever opens that cannot succeed.
3. **On an "out" product the customer sees nothing**: no row in «المزيد», no greyed tool, no hint. **On a black folder** (no ink,
   hot foil only, `docs/finishes/plan.md`) the tool is also hidden. A code never takes a finish (spot UV, foil) in v1 (my call, 7.2).
4. **A saved design with a code moved to an "out" product** (`changeProduct`, `editor.js:5189`): same ask-and-keep pattern as a side
   with no room (editor brief, "Products: picking and switching"): a dialog says the code will be taken off and kept, and returns if the
   customer goes back (S13). A design that reaches an "out" product another way (an old draft, a share link) opens with the code showing;
   **Add to cart is stopped** ("delete the code to continue") and the server answers `qrNotHere` (400). Nothing is deleted silently.

**The five types (I, R1)**: one sheet to choose, then one small form; the plain-words line updates as the customer types.
5. **Location**: one box, "Google Maps link", paste only (R1). Accepts hosts `google.com/maps`, `maps.app.goo.gl`, `goo.gl/maps`,
   `maps.google.com` (general knowledge, builder confirms). Help line tells how to copy it from Share. Line: «الكود ده بيفتح: خريطة جوجل،
   {link}». Short links (41 bytes, 29 modules **[real]**) are the normal case; a long link makes a 49-module code.
6. **WhatsApp**: number (phone keyboard) and an optional first message (R1). The number is read as the site already does for Egypt:
   01..., Arabic digits, +20, 0020, spaces, dashes, a missing leading 0 (C `src/egypt.js:44`, `src/dispatch.js:71`) and turned into the
   `wa.me/20…` form the shop already uses (C `app.js:12205`); other countries need their code; landlines refused. Message: up to 120
   characters, URL-encoded by the tool, never shown inside the code line beyond 40 characters. Line: «الكود ده بيفتح: واتساب على الرقم {phone}».
7. **Contact card**: name, mobile, optional email (R1). Saved as a vCard text; **Arabic names need the library's UTF-8 mode** (R5, C study a).
   Offers «املا من كلام الكارت» only when the design already has a name, phone or email as text (the business-card templates do). More boxes
   would make a bigger code (49 modules with an Arabic name **[real]**), so no address, job title or company in v1 (my call).
8. **Link**: one box. `https://` is added when missing; only web links (`http`, `https`); no spaces; refuse `javascript:` and the like.
   The customer's link is shown back exactly in the line. Over 120 bytes: the density warning (rule 13); over 200 bytes (about 57
   modules at level M **[real]**): refused with "shorten it".
9. **Wi-Fi**: network name and password (R1); empty password = open network; security assumed WPA (R1); `\ ; , : "` escaped by the tool.
   The form says in plain words that the password is printed inside the code (A67). The password box has a show / hide toggle; the line
   under the code shows the network name only and **never the password**.
10. Error correction, text formats and UTF-8 are the builder's to confirm (R1); the size table below uses level M (modules from the
    vendored library); level Q adds about 4 modules.

**Size, border, colours, placement (R1)**
11. **Size follows the data**: the code (dark squares only, without its border) is never smaller than **2 cm**, and never smaller than
    **modules × 0.5 mm** [proposal; builder checks with the printers' real minimum]. Resizing below the minimum is clamped with a short
    message; **after adding a dense code (over 120 bytes) one line says its smallest size** (`qr.dense.size`, in the strip's result row, with the density warning); the default size on adding is the minimum × 1.3. If the print area cannot hold it, the existing "no room" ask applies.
    Examples (level M, **[real]** modules; tile = code with its border of 4 modules on each side):

| What it holds | Modules | Smallest code | Smallest with border |
|---|---|---|---|
| WhatsApp number | 25 | 2.0 cm (0.8 mm a square) | 2.6 cm |
| Short Maps link, Instagram link, Wi-Fi | 29 | 2.0 cm (0.69 mm) | 2.6 cm |
| Menu link of 70 bytes | 37 | 2.0 cm (0.54 mm) | 2.4 cm |
| Contact card with an Arabic name, long Maps link, WhatsApp with a message | 49 | 2.5 cm (0.5 mm) | 2.9 cm |
| 200 bytes (the limit) | 57 | 2.9 cm | 3.3 cm |

12. **The border**: a clear zone of 4 modules on every side that nothing else may enter (the library and `view-room.js` use 4). It is
    drawn white where the product prints white or the paper is white; on kraft, cream and coloured papers it is the paper itself, and
    contrast is measured against the paper's colour (C `products.js` colours: kraft `#c8a77a`, cream `#efe6d2`). The editor shows it as a
    thin guide outline that is not printed. Something inside it: a warning (`qr.check.clear`).
13. **Colours**: default black on white. The customer may change the code's colour (one colour picker; the ground stays white or paper,
    no ground colour in v1, my call 7.3). **Where the line is** [proposal, builder confirms]: contrast ratio between the code colour and
    its ground, computed like the garment check's `lin` ratio in `checkIssues` (C `editor.js:6985`): **under 3:1 = stop** (cannot add to
    cart), **3:1 to 5:1 = warning**, **5:1 and over = fine**. A code lighter than its ground (light on dark) is a stop (R1). **The stop shows at once in the strip's result row, as the warning does**, and again in the check list and at «أضف إلى السلة» (ruling 8). Examples:
    black on kraft about 7.7:1 fine; red `#b8292f` on white about 6.4:1 fine; pink `#e64980` about 3.7:1 warning; gold `#d9b866`
    about 1.9:1 stop. No logo in the middle (R1). Density warning: over 120 bytes, "a lot in it, shorter gives an easier code".
14. **Placement checks** (reuse `check.*` where the meaning is the same; the layer name is «كود QR»): outside the print area = stop
    (`check.outside`); cut by the edge or the bleed = **stop** (stronger than `check.cut`, because a cut code never scans); near the
    edge, outside the green line = warning (`check.safe`; the code must be added to the "important" list, today only text and
    stickers); **crossing a fold** (greeting cards, folded cards, brochures, tent cards: `foldZone`) = stop; **covered by another item**
    = stop (`check.hidden` only looks at text today); over a photo or busy ground = not possible, because the code has its own clear
    zone that hides what is under it. Warnings use the existing ask at Add to cart (`askChecks`, recorded as `checksAccepted`).
15. **Several codes** on one design: up to 4 per side, each with its own form and line; copy makes another with the same boxes and
    counts; a fifth is refused with `qr.check.max`. Each shows in the preview line, the proof and the dashboard.
16. **A names-list design** (`merge`): the form and the preview line say «نفس الكود على كل نسخة» (R2; a code per person is out). The
    dashboard card repeats it.
17. **Window stickers printed mirrored** (`clearin`, C `products.js:2415`, `dispatch.js:337`): the editor shows the code the right way
    round; the server mirrors the file. The preview line adds that it is printed reversed so it reads right from outside. Builder test:
    the mirrored export, flipped, scans.
18. **The qrstand's ready designs** carry a "put the code here" placeholder (C `cnc-uv.js:318-331`): adding a code on such a design
    puts it on the placeholder, fitted, and removes the placeholder (R5).

**Editing, undo (I, R1)**
19. Tap the code: it is selected and the tool row becomes its strip «تم · غيّر الكود · اللون · المزيد» (an entry in `elItems`,
    C `editor.js:3612`); **a second tap on the selected code opens its form** (R1). On a computer: the same form in the properties panel.
    Move, resize (corner handles, clamped), copy and delete are the usual floating bar. Saving the form is **one undo step**; delete
    and copy undo like any object (`hist` / `commit`). The code's boxes are saved on the object (a new `EXTRA_PROPS` entry, e.g. `qr`
    with type and boxes), so a design saved before this opens unchanged and the form can reopen later.

**"Try scanning it" (I, honest on a phone)**
20. A phone cannot scan its own screen. The preview note therefore says: scan it **with another phone** before ordering, and for a
    Location, Link or WhatsApp code offers «افتحه هنا» (opens the same address in the customer's own browser, new tab, no referrer).
    Contact and Wi-Fi have no open button: the plain-words line is the check. **«جرّبه» and «افتحه هنا» live in the preview only**
    (ruling 8, which changes 7e); the form's sheet is short on room and keeps the plain-words line only. The note does not claim the code
    was scanned.

**Responsibility, the team's stop, and the three legal sentences (A65, A66, A67)**
21. **The tick (A66)**: reuse the **rights dialog pattern** (`confirmRights`, C `editor.js:2690` and `9722`; the server keeps
    `imports` + `rightsConfirmedAt`, C `app.js:2730`). Decided (ruling 6b): **once per design, at «أضف إلى السلة»**, whenever the design has
    a code, **whatever the type** (one rule; it also carries A65: a wrong number or link typed by the customer is not covered).
    One tick, one dialog, even with 4 codes. Why there: the customer already meets this exact dialog for imported pictures; the form stays
    short; the date is stored on the item (`qrRightsAt`, shown on the dashboard card like `admin.imported.rights`). The existing proof
    tick stays as it is (it says spelling and layout) with the code line added above it (rule 25).
22. **The team's "stop this order" (A66) uses what exists; no new flow.** Review card (`POST /api/admin/items/:itemId/review`,
    C `app.js:1842`): **«اطلب تعديلات من العميل»** (`rv.askChanges`, action `changes`): the item becomes `changes_requested`, a revise
    link is made and the customer is told by e-mail with the team's note. For an item already approved and waiting or on the press:
    action `reopen` (returns it to Review, note required, warns about the printer or workshop already sent). To end the order:
    the existing cancel (`POST /api/admin/orders/:orderId/cancel`, reason required). The only addition is a **suggested note** on
    the card's button (`admin.qr.askNote`) to save typing. Roles: `review.work` asks for changes, as today.
23. **Guarantee (A65)**: one covered sentence and one not-covered sentence on `/guarantee` (`gu.covered.qr`, `gu.not.qr`), and a short
    line next to the code's colour or size warning in the editor. Main chat adds them; Management approved the meaning, not the words.
24. **Privacy (A67)**: one sentence in the "Who else sees it" block of the privacy page (`pp2.qr.p`, beside `pp2.share.p`, C
    `i18n.js:454`), because that block now says the printer gets the print files only, never name, phone or address. The sentence says
    the printer or workshop can read what is inside a printed code and the team sees it on the order, and that a Wi-Fi password stays
    hidden until tapped on the order. "Last updated" stays «ديسمبر ٢٠٢٦».

**The order side**
25. **The team's card "this code opens"** (S14): beside the imported-pictures card (`importInfo`, C `admin.js:2308`, drawn at `2980` and
    `3016`), in both job panels, built **on the server from the stored boxes** by the same function the editor uses (a shared module, like
    `gloss-rules.js`), never from the picture. The card keeps its title «الكود ده بيفتح»; **each row starts with the type, then the line without the repeated head** (`admin.qr.row.*`, section 3), then the link as text with «افتح اللينك»
    (new tab, `noopener nofollow` like `importInfo`), «نفس الكود على كل نسخة» on a names list, the tick date. **Wi-Fi password: hidden
    as a fixed number of dots (8: «••••••••») whatever its length, and not in the page until a person with the right taps**: the tap
    asks the server, which sends it only to a role with the `files` permission, so others never receive it; tap again hides. The tap works for roles with the `files` permission (Operations, Management: the
    people who can already download the print file that holds the code; C `roles.js:17`, `78`). Others see "hidden" and no toggle (and the page holds no password). Honest
    note for the chief: the password is also readable by anyone scanning the file, so this is a courtesy against shoulder-surfing, as
    Management asked (A67). A small pill «كود QR» in the job header, like `importBadge`.
26. **Proof page** (S15): the customer's own page (`proof-ui.js`): a block «الأكواد على تصميمك» above the existing tick, one line per
    code, Wi-Fi password as the same fixed dots, **not in the page until the customer taps** (it is fetched on tap with the proof's own token; the proof link may be forwarded), the "scan with another phone" line, and the tick text
    gains «والأكواد» when a code exists (`proof.ok.qr`).
27. **Cart and order page: nothing new** (recommended: least). The cart line already shows the design picture, and the tick and the
    proof cover the check. Add later only if customers ask.

## 2. Screens to draw (360, Arabic first; "E" = «editor» chat builds, "M" = main chat builds)

Sample story (one world): **سارة أحمد**, graphic designer, business card, WhatsApp `01001234567`, `sara@example.com`; **دعوة فرح مريم
وكريم** (invitations 13 × 18.2 cm), Location `https://maps.app.goo.gl/AbCdEfGhIjKlMn9`; **كافيه النيل**: menu stand (`qrstand`) with a
Link `https://cafenile.example/menu` and Wi-Fi `CafeNile` / `nile2026` (sample, not real); a **too-dense** long link of about 150 bytes
(`https://cafenile.example/menu/branch-1/2026?utm_source=qr&utm_medium=print&campaign=…`).

- **S1 (E) «المزيد» with the new row** on a business card: row «كود QR» + one help line, as the other rows (icon square, bold name, grey
  line, chevron). Also the empty-design hint on products that suit it. States: row absent on "out" products and tiny areas; sheet scroll
  with 6 rows.
- **S2 (E) Choose what the code opens**: sheet with five large rows (Location, WhatsApp, Contact card, Link, Wi-Fi), each with its help line.
  States: first time; opened from an existing code (the current type marked); closed with phone Back.
- **S3 (E) WhatsApp form** (business card): number box (phone keyboard, left-to-right inside the right-to-left page), optional message,
  the code drawn live, the plain-words line (no «جرّبه» in the sheet), «ضيف الكود». States: empty (button off, no error until the box is touched), valid, error
  (not an Egyptian number), number typed with Arabic digits (accepted, shown as typed), keyboard open (rule in section 5).
- **S4 (E) Location form** (wedding invitation): link box, help line, live code, «الكود ده بيفتح: خريطة جوجل، …». States: empty, pasted
  short link, not a Maps link, long link (denser code, growing minimum size); plain-words line only, no «افتحه هنا» in the sheet.
- **S5 (E) Contact card form** (سارة أحمد, Arabic name): name, mobile, email, «املا من كلام الكارت». States: the three boxes with one
  wrong email, the fill-from-card offer shown or absent, a very long Arabic name.
- **S6 (E) Wi-Fi form** (كافيه النيل): network, password with show / hide, the plain note that the password is printed inside the code.
  States: password hidden / shown, empty password = open network wording, special characters.
- **S7 (E) Link form, the biggest case**: the 150-byte link, the density warning, the live code with small squares and its new
  larger minimum; the over-200-bytes refusal. States: auto-added `https://`, bad link, link with spaces; plain-words line only in the sheet, the one-line smallest size (`qr.dense.size`) after adding.
- **S8 (E) The code on the design, selected** (business card): strip «تم · غيّر الكود · اللون · المزيد», the clear-zone outline (not
  printed), handles, the plain-words line under the canvas, a second code unselected. States: selected, unselected, locked layer,
  copy, delete with undo toast.
- **S9 (E) Checks and colour** (the legend gains a row «الحاشية الفاضية: سيبها فاضية», `qr.legend.clear`, in the style of the three existing rows): the colour picker with the contrast result in words, and three check rows in the review list (faint colour
  = stop; crossing the fold on a greeting card = stop; near the edge = warning). States: fine / warning / stop for the colour; the
  clamp message when resizing below the minimum; covered by another item.
- **S10 (E) 1366 twin of S3 + S8**: the form in the docked panel beside the canvas, the canvas keeps the code in view. Only the layout
  differs.
- **S11 (E) Live preview with «جرّبه»**: the preview window shows the code, its line, «امسحه بموبايل تاني», «افتحه هنا». States: Contact
  (no open button), names-list design («نفس الكود على كل نسخة»), mirrored window sticker line, qrstand with Wi-Fi.
- **S12 (E) The responsibility tick** at «أضف إلى السلة» (menu stand with a Link and a Wi-Fi code): same dialog look as the rights dialog, one tick for any type,
  «متابعة» off until ticked. States: unticked, ticked, 4 codes (still one dialog).
- **S13 (E) Moving a design with a code to an "out" product** (a mug): the ask-and-keep dialog; and the Add to cart stop when it arrives
  another way. States: both.
- **S14 (M) The team's card** in the job panel: pill «كود QR», card «الكود ده بيفتح» with 2 rows, each type then its line (Link with «افتح اللينك», Wi-Fi with
  hidden fixed dots), the tick date, «اطلب تعديل في الكود» (fills the existing note box with the suggested text, then the existing
  «اطلب تعديلات من العميل»). States: password hidden / shown (role with `files`) / no reveal (role without), a names-list order, 4 codes,
  a role without `review.work` (no ask button), an old order with no code (card absent).
- **S15 (M) The customer's proof page line**: «الأكواد على تصميمك» block above the tick, two codes, masked password, the tick text with
  «والأكواد». States: no code (as today), 1 code, 4 codes, password shown.

Not drawn (words only): the privacy and guarantee sentences (rule 23, 24); server errors; the cart.

## 3. The words (proposed keys; Arabic digits through `POD.num` for sizes; no counted sentence appears, so no `.one/.two/.few/.many`)

Editor keys go in a new `qr.*` block (new `public/js/i18n-qr.js`, the «editor» chat's). Reused existing keys: `more.tool`, `more.title`,
`el.done` («تم»), `props.delete`, `msg.network`, `check.outside`, `check.cut`, `check.safe`, `check.hidden` (for words), `rights.continue`.
Placeholders: `{link}` `{phone}` `{name}` `{cm}` are filled by the code; phone, link and network name are shown as typed, in a
left-to-right span, with Latin digits (7.4).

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
| `admin.qr.pass` / `.hidden` | Password / Hidden | كلمة السر / مخفية |
| `admin.qr.reveal` / `.conceal` | Show / Hide | اظهر / اخفي |
| `admin.qr.open` | Open the link | افتح اللينك |
| `admin.qr.ticked` | The customer confirmed on {date} that they are responsible for what the code opens. | العميل أكّد يوم {date} إنه مسؤول عن اللي الكود بيفتحه. |
| `admin.qr.ask` | Ask for a change to the code | اطلب تعديل في الكود |
| `admin.qr.askNote` | The code on your design opens something we can’t make. Change the link or delete the code, then send it again. | الكود اللي على تصميمك بيفتح حاجة مش هنقدر نعملها. غيّر اللينك أو امسح الكود، وابعته تاني. |
| `proof.qr.title` | The codes on your design | الأكواد على تصميمك |
| `proof.qr.test` | Check that each one opens the right thing. Scan it with another phone. | اتأكد إن كل كود بيفتح الحاجة الصح. امسحه بموبايل تاني. |
| `proof.qr.show` / `.hide` | Show / Hide the password | اظهر كلمة السر / اخفي كلمة السر |
| `proof.ok.qr` | I’ve checked this proof: product, size, colours, spelling, layout and the codes. | راجعت البروفة دي: المنتج، المقاس، الألوان، الإملاء، ترتيب التصميم والأكواد. |
| `pp2.qr.p` | If you put a phone number, a Wi-Fi password or other details in a QR code, they are written inside the printed code. The printer or workshop that makes your piece can read them, and our team sees them on your order (a Wi-Fi password stays hidden until it is tapped). | لو كتبت في كود QR رقم تليفون أو كلمة سر واي فاي أو أي بيانات، بتبقى مكتوبة جوه الكود المطبوع. المطبعة أو الورشة اللي بتعمل قطعتك تقدر تقراها، وفريقنا بيشوفها في طلبك (وكلمة سر الواي فاي بتفضل مخفية لحد ما حد يدوس عليها). |
| `gu.covered.qr` | A code is remade free if the piece differs from the preview, or if the code fails when we scan it ourselves. | الكود بيتعمل تاني ببلاش لو القطعة طلعت مختلفة عن المعاينة، أو لو الكود مابيتقراش لما نجرّبه إحنا. |
| `gu.not.qr` | Not covered: a number, link or word you typed wrong, or a small size or light colours you kept after our warning. | مش داخل في الضمان: رقم أو لينك أو كلمة اتكتبت غلط، أو مقاس صغير أو ألوان فاتحة سبتهم بعد ما التحذير ظهرلك. |
| server `qrBad` | The QR code details are not valid. Open the code and check it. | بيانات كود QR مش مظبوطة. افتح الكود وراجعه. |
| server `qrNotHere` | This product can’t carry a QR code. | المنتج ده مينفعش عليه كود QR. |
| server `qrTooMany` | There are too many codes on this side. | الأكواد على الوجه ده كتير أوي. |

## 4. States not drawn (in words)

- **Empty**: no codes on the design: nothing in the preview, the proof, the dashboard or the cart; the dashboard card and the pill are absent.
  A form with an empty box shows no error until touched; its button stays off.
- **Loading**: the vendored library loads on first use (56 KB, as `view-room.js` does): the form opens at once with the box and a calm
  placeholder where the code will be; if it is slow, a short "making the code…" (reuse an existing busy word) and the button waits. The code
  itself is made in the browser; no network is needed after the library is loaded.
- **Partly loaded / offline**: library not loaded and no connection: the form shows `msg.network` and keeps what was typed; nothing is
  added. Offline after loading: everything works (the code is made on the phone); Add to cart needs the connection as today.
- **Server errors**: `qrBad` (a stored box fails the server's own check: shown at Add to cart, with the code selected), `qrNotHere`,
  `qrTooMany`; plus the existing sideEmpty family. A code on a side the server rejects does not lose the design (the draft stays).
- **Nothing allowed**: the customer: the tool is simply absent (rule 3). The team: a role without `files` sees the card with the password
  hidden and no toggle; without `review.work` no ask button.
- **An old saved design** (no `qr` property): opens as before; the tool row is unchanged. A design with a code opened by an older cached
  editor: the code shows as an ordinary group and cannot be edited; the builder bumps the design version step (editor brief, "output").
- **A design opened by the team** (`?shopEdit`): same form; any change is recorded like other shop edits; the card on the dashboard
  rebuilds from the new boxes; the customer must approve the new proof as today.
- **Biggest case**: 4 codes on a side, a 150-byte link, a long Arabic name, kraft paper, a names-list order of 1,000 copies: the card lists
  all four rows without scrolling sideways; long links wrap in a left-to-right span, cut with «…» after 70 characters as `importInfo` does,
  and the full text is on tap.

## 5. Accessibility and phone points

- Every button, row, toggle and handle target is at least 44 px; the form's boxes at least 48 px tall; row gaps as in «المزيد».
- Each box has a visible label (not only a placeholder), a help line, and an error line tied to it (`aria-describedby`); errors are announced
  (`role="alert"`) when they appear, and the focus stays in the box. Never colour alone: an icon or word with the error and the warning.
- The form is a **bottom sheet** (as the other tools) with a title, a close button and phone Back that closes it; focus moves into it on
  open and back to the code or the tool row on close; Escape closes on a computer. The type chooser is a list of buttons, one tab stop each.
- **Keyboard open (rule from #172)**: the sheet is short enough that the code on the design stays visible above it, or the live code sits
  inside the sheet beside the box; the design never jumps. Phone number, link and e-mail boxes use the right keyboard (`inputmode`, `type`).
- **Left-to-right boxes in a right-to-left page**: link, number, e-mail, network name and password boxes are `dir="ltr"`, text aligned to
  the start of the line, the label stays right-to-left. The plain-words line wraps the link in its own `dir="ltr"` span so the sentence
  reads right.
- The code on the canvas has an accessible name (`qr.aria`); the strip button reads «غيّر الكود»; the clear-zone outline is decorative.
- Contrast for our own text 4.5:1; the faint-colour message names the problem in words. Reduce-motion: no animation on the code.

## 6. Build points

- **«editor» chat**: the tool row entry and visibility rules (1 to 3), forms and live code, drawing the code as **vector shapes** (not a
  picture, or `check.lowres` flags it; whole-pixel modules in the 300 DPI export), the strip entry in `elItems`, the new `EXTRA_PROPS` entry,
  checks 11 to 14, switch-product ask (4), the tick dialog (21), the preview note (20), `public/js/i18n-qr.js`, tests (unit for the text
  builders; browser: make each type, change it, undo, reopen an old design; export scans back using the library's own matrix).
- **Main chat**: the `qr: true` flag per product and `qrNotHere` / `qrBad` / `qrTooMany` in `src/app.js` and `src/i18n.js`; the item field
  that carries the plain-words lines (built from the stored boxes by the shared function); `admin.js` pill and card; the proof block and
  `proof.ok.qr`; `qrRightsAt` on the item; `pp2.qr.p`, `gu.covered.qr`, `gu.not.qr` with Management's OK on the words (privacy and
  guarantee pages are legal text); the suggested note button wired to the existing `changes` action.
- **Shared** (wiring, `// ed:`): a module that turns boxes into the code text and the plain-words line, used by browser and server.
- **Musts for the build file (ruling 8, 6d)**: (1) the fold line is drawn from the product's fold data, or the fold stop cannot be
  understood; (2) the strip's labels are at least 12 px and the colour dots a 44 px target; (3) the forms are tried on a real Android phone
  and an iPhone with the keyboard open; (4) one test print through Operations before the tool is switched on.
- **R5 notes**: (a) switch the library's **UTF-8 mode** on before any code is made (`qrcode.stringToBytes =
  qrcode.stringToBytesFuncs['UTF-8']`; without it «سارة» becomes four wrong bytes); (b) the **Egyptian number rule** exists only on the
  server (`normalizeEgyptMobile`, `whatsappDigits`): the editor needs a copy or a shared module, with the same cases; (c) the **qrstand's
  placeholder designs** (rule 18).
- **Leave ready for #342** (parked): the code's type and boxes live on the object so a fill-in form can show the same one or two boxes later.
- Preflight: new check ids (`qrSmall`, `qrFaint`, `qrCut`, `qrCovered`) go to the server through `mergeClientChecks` with their `pf.*` words.

## 7. Open points for the chief of staff (recommendation first)

1. **Judgement calls on the list** (rule 1): canvas, wrappingpaper (a repeated pattern), calendars (grid made by the server), booklets
   (32 pages), quranbox, glassaward (crystal glass, not acrylic). Recommend **out in v1**; banners, rollup, keychain **in**. **Settled by ruling 6a**: paperbags are out until Management says.
   Management said "paper, stickers, flat acrylic and signs": if he reads glass or canvas as flat, it is a one-line flag change.
2. **No finish on a code** (spot UV, foil) in v1 and no tool on black folders: recommend yes, simplest and safe (study f). **Settled by ruling 6c.**
3. **No ground colour choice** (white or paper only): recommend yes in v1; a coloured tile later if asked. **Settled by ruling 6c.**
4. **Digits**: phone numbers, links and network names shown with Latin digits in a left-to-right span so the customer can compare them
   with what they typed; sizes in cm with Arabic digits through `POD.num`. Recommend yes (the writing guide's digits rule is about numbers
   that are quantities). **Settled by ruling 6c.**
5. **Tick scope** (rule 21): **settled by ruling 6b**: every design with a code, whatever the type.
6. **Numbers to confirm with a printer**: the 0.5 mm square minimum, contrast 3:1 / 5:1, 120 and 200 byte limits, level M or Q, the 2 cm
   floor meaning the code without its border. All are proposals marked in the rules; recommend one test print on the paper and acrylic we
   use before the build file is final (needs Operations to ask a printer; no credits). **Settled by ruling 6d** (proposals; one test print).
7. **Hint on the empty design** (`qr.hint`): recommend only on invitations, cards, menus, table numbers, place cards and the stand; nowhere else.
8. No question for Management: every rule above traces to A64 to A67, R1 to R5 or the issue.

## 8. What I checked in the code

`src/products.js` (`process`, colours, `model`), `src/egypt.js:44`, `src/dispatch.js:71,337`, `src/app.js:1842-1925` (Review actions),
`7568` (cancel), `2730` (`imports`), `12205` (`wa.me`), `public/js/admin.js:2308-2310,2980,3016`, `src/roles.js:17,78`, `editor.js:29,370,3612,
5189,6985,9722`, `public/js/i18n.js` (`more.*`, `check.*`, `rights.*`, `pp2.*`, `gu.*`, `admin.imported.*`), `i18n-proof.js:114`, `i18n-review.js`
(`rv.askChanges`). Module counts were computed by running `public/vendor/qrcode-generator-1.4.4.js` (study b). Not checked: real printer
minimums, scan tests on paper, the 1366 layout of the tools column.
