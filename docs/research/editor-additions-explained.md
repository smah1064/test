# Three editor additions, explained with photos

*Research chat, 5 Dec 2026. This explains decision 1 from the Print.App comparison: opening three `[DESIGN]` requests for the UI/UX account. Every photo is a real screen. The Print.App photos come from its public demos, docs and blog. The ebda3 photos come from today's live code, run on a test copy at phone size, because ebda3.me is still invite-only. None of them is a proposed ebda3 screen: under the shop's rules, the picture of a new screen comes only from the UI/UX account, after you say yes.*

**In one line each:**

1. **Fill-in form:** a ready design opens as a few labelled boxes (name, age, date, place), not as words to edit on the design.
2. **QR code:** a new tool that turns a location, a WhatsApp number, a contact card or a link into a QR code on the card.
3. **Type or paste names:** a box where the customer types or pastes a list of names, instead of having to upload an Excel file.

> **Update, 5 Dec 2026: you said yes to all three.** The design requests are open for the UI/UX account: [#342 fill-in form](https://github.com/smah1064/test/issues/342), [#343 QR code](https://github.com/smah1064/test/issues/343) and [#344 type or paste names](https://github.com/smah1064/test/issues/344). For long names you chose **shrink with a warning**; that is in #342. Nothing is coded until you approve each picture.

## 1. Fill-in form for ready designs

### What it is

A customer picks a ready design, for example a birthday invitation. Instead of tapping small words on the design to change them, they see a short form: **Child's name, Age, Date, Time, Place, Phone for replies**. The card updates as they type. The decoration (balloons, frames, background) is locked, so it can't be moved by mistake. A "Format" button still lets them change the font or colour of a line, within limits the shop sets. Anyone who wants full control can still open the full editor.

### How Print.App does it

![Print.App's form on a phone](photos/editor-additions/pa-form-phone.jpg)
*Print.App's party invitation on an iPhone, filled in Arabic. The form sits in a panel at the bottom: Name «ليلى», Age ٧ (left), then Details: date, time and place (right). The card above updates live and shows the bleed and safety lines.*

For designs with many fields, Print.App can show the form one step at a time, with numbered tabs across the top:

![Print.App's step-by-step layout](photos/editor-additions/pa-steps.jpg)
*Print.App's business card in "Steps" mode: nine numbered steps, one small panel each.*

**Long names.** Each box can be set to "Shrink to fit": the box on the card keeps its size and the letters get smaller. If a name is still too long at the smallest allowed size, it says so plainly:

![Print.App's shrink to fit with a long Arabic name](photos/editor-additions/pa-shrink-fit.jpg)
*A long four-part Arabic name with Shrink to Fit on: Print.App says "Too long to fit, even at the minimum size" and marks the name as outside the safe area. Note that its Arabic loses the decorative font, because Print.App has no Arabic fonts.*

![Print.App's shrink to fit with English names](photos/editor-additions/pa-shrink-fit-en.jpg)
*In English, "Alexandra Montgomery" shrinks and fits quietly (top). "Alexandra Catherine Montgomery-Fitzwilliam" is too long, and the warning comes back (bottom).*

### How ebda3 does it today

ebda3 has half of this already. The ready-design page gives a box for the sample **names**, and on some designs the **age**, with a live preview:

![ebda3 today: the ready-design page](photos/editor-additions/eb-design-page-phone.jpg)
*ebda3 today, on a phone. Left: a birthday invitation with one box, «اسمك». Right: a wooden wedding invitation with boxes only for «اسمه» and «اسمها». The date, time and hall printed on the card have no box. A very long name is shrunk until it is barely readable, and the note «الاسم الطويل بيتعمل أصغر…» appears.*

Everything else on the design (date, time, place, a message) has to be changed in the full editor, by tapping the words on the design:

![ebda3 today: editing words on the design](photos/editor-additions/eb-editor-text-phone.jpg)
*ebda3's editor on a phone: to change «يا سارة» the customer selects it on the design, then uses the text menu. It works, but the words are small on a phone and the decoration around them can be moved by mistake.*

We also found a small existing problem. On the birthday invitations we tried, a very long name was shrunk until it was almost unreadable, but the long-name note did **not** appear. It appears only when the name is shrunk below 70% of its size, and only on some designs (`public/js/design.js`, around line 413). The new form would fix this with one clear rule.

### What the design request would ask the UI/UX account to draw

- **A box for every editable line** of a ready design, not just the names, with Arabic labels such as «اسم الطفل», «السن», «التاريخ», «الساعة», «المكان», «رقم للرد».
- **The right keyboard for each box:** numbers for age and phone.
- **Required boxes** marked, and letter limits where space is tight.
- **On phones, one box at a time** with «التالي», or one short list: the designer picks what works best.
- **Long names: shrink with a clear warning**, the same on every design.
- **Locked decoration**, plus a short hint on each box.
- **Empty photo frames** ("tap to add your photo") in designs that have a photo spot.
- **A last check:** «راجع الاسم والتاريخ كويس: القطعة بينتج مخصوص ليك».
- **"Open the full editor"** for anyone who wants full control.

**Why it helps our customers.** Most are on Android phones, and many are buying online for the first time. Filling in a form is easier than editing a design, and typing in a normal Arabic box avoids editing tiny words on the canvas. Every order is prepaid, so catching a wrong date before payment saves a reprint.

**Where it would be used:** invitations, birthday and wedding items, Eid and Ramadan cards, mugs and T-shirts with names, certificates, business cards (name, title, phone), place cards and table numbers.

**Effort (estimate):** medium. That is about 1–2 weeks of the «editor» chat's work after the picture is approved, together with the locks and photo frames.

## 2. QR code tool

### What it is

A new tool in the editor. The customer chooses what the QR code should open, fills in one or two boxes, and the QR code appears on the design:

- **Location:** a Google Maps link to the party hall.
- **WhatsApp:** a number, so guests can reply in one scan.
- **Contact card:** name, phone and email. Scanning offers to save the person to the phone's contacts.
- **Link:** a menu, Instagram, a website.
- **Wi-Fi:** network and password, for cafés and restaurants.

### How Print.App does it

Print.App's public demos give no shopper a "QR" button. Its QR codes come already placed in a design and are filled from the form's boxes. Its documents and blog show how it works:

![Print.App's QR tool](photos/editor-additions/pa-qr-tool.jpg)
*Print.App's documentation: an "Add a QRCode" button in the designer's top bar. A QR code can be built from other boxes on the design, such as name and phone, or can have its own box.*

![Print.App's QR contact and Wi-Fi codes](photos/editor-additions/pa-qr-contact-wifi.jpg)
*Print.App's blog (26 Nov 2026): QR codes that carry a contact card or a Wi-Fi login, and twelve barcode types. Barcodes are for business customers; we suggest leaving them for later.*

### How ebda3 does it today

ebda3 has no QR or barcode tool for customers:

![ebda3 today: no QR tool](photos/editor-additions/eb-tools-no-qr.jpg)
*ebda3's editor on a phone with a business card open. The tools are «نص، صورة، قوالب، ملصقات، المزيد», and «المزيد» holds «أشكال، مكتبة، قائمة أسماء، الطبقات». There is no QR code.*

The site already makes QR codes in the dashboard (for marketing links and the warehouse), so the hard part exists. It just isn't offered to customers.

### What the design request would ask the UI/UX account to draw

- **Where it lives:** a «كود QR» tool in the tools row (or in «المزيد»), and a QR box inside the fill-in form on designs that have one.
- **A choice of type,** each with its own small form: Location, WhatsApp, Contact card, Link, Wi-Fi.
- **Safe printing:** a minimum size (around 2 cm), a white border around the code, and a warning if the colours are too light to scan.
- **A "try scanning it" note** in the preview, with what the code opens written in plain words under it.
- **Order checking:** what the QR code opens is shown in the order, so the team can check it before printing.

**Why it helps our customers.** Guests can find the hall or reply on WhatsApp in one scan, a business card saves itself to the phone, and a café menu gets the Wi-Fi with one scan.

**Where it would be used:** invitations, business cards, menus, table numbers, place cards, flyers, stickers and labels, and thank-you cards.

**Effort (estimate):** small to medium, a few days to a week after the picture is approved.

## 3. Type or paste a list of names

### What it is

Ten ebda3 products can print a different name on each copy:

- invitations
- greeting cards
- place cards
- table numbers
- certificates
- name labels
- business cards
- ID cards
- sticker sheets
- flyers

Today the list must be uploaded as an **Excel or CSV file**. Few people have one on their phone. Usually the names are in a WhatsApp chat or the phone's notes. The addition is a box where they **type or paste** the names, one per line, plus a **numbering** option for things like tickets and table numbers.

### How Print.App does it

![Print.App's pasted name list](photos/editor-additions/pa-mailmerge.jpg)
*Print.App's team business cards: four rows copied from a spreadsheet and pasted into the first box became four rows (left). Each row can be edited, added or removed, and the card flips between people with "1 / 4" (top right). Each card gets its own name, address and contact QR.*

![Print.App's numbering mode](photos/editor-additions/pa-mailmerge-range.jpg)
*Print.App's documentation: "List" mode (typed, pasted or a file) and "Range" mode, a starting number and how many. For example, race bibs or tickets numbered 001 to 100.*

### How ebda3 does it today

![ebda3 today: name list needs an Excel file](photos/editor-additions/eb-namelist-phone.jpg)
*ebda3's name-list panel on a phone (Invitation Cards → «المزيد» → «قائمة أسماء»). The only choices are «ارفع إكسل / CSV» and «ملف مثال». There is no box to type or paste names, and no numbering.*

ebda3's name lists are otherwise strong. They take up to 1,000 names (Print.App allows 250), a size and colour per row, and they make proper print files. Only the way in is hard on a phone.

### What the design request would ask the UI/UX account to draw

- **A paste box** next to «ارفع إكسل / CSV»: «اكتب أو الصق الأسامي، اسم في كل سطر».
- **A tidy list after pasting:** the count («٢٥ اسم»), empty lines and extra spaces removed, and each name editable or removable.
- **Flip through the names** on the preview, as Print.App's "1 / 4" does.
- **Numbering:** «رقّم من ١ لحد ٥٠», with a format such as «٠٠١».
- **More than one column:** pasting name plus table number from a spreadsheet also works.
- **A price that updates** with the number of names.

**Why it helps our customers.** Party and wedding lists live in WhatsApp groups. Copy and paste is something every phone user can do; making a CSV file is not.

**Effort (estimate):** small, a few days after the picture is approved.

## What happens next

1. I open three `[DESIGN] Editor: …` issues for the UI/UX account, one per addition. Each carries your words and the details above.
2. The UI/UX account draws each one, in Arabic and English, for phone and computer, and you approve or change the picture on its issue.
3. Only after your yes on a picture, and your OK to send it, does the «editor» chat build it. This follows your rule of 5 Dec: editor features are coded by the «editor» chat on the second account, then the main chat merges, tests and makes them live.

None of the three spends paid credits. The QR code and the name box are small, so they could be ready first. The fill-in form is the biggest, and the most valuable.
