# Borrow Print.App's forms, keep ebda3's Arabic

*Update, 5 Dec 2026: under the owner's new rule in `CLAUDE.md`, editor features are coded by the «editor» chat (second account, brief `docs/handoff/editor.md`), not the main chat. The picture still comes first from the UI/UX account. Where this page says "main chat" for the editor or its 3D preview, read «editor» chat. The shop pages, server and dashboard stay with the main chat.*

*Research chat, 5 Dec 2026. Sources: Print.App's own website, documentation and blog (read 5 Dec 2026); a hands-on test of Print.App's public demos on 5 Dec 2026 (a computer screen plus emulated iPhone 13 and Pixel 7 phones, run from a data centre, not from Egypt); ebda3's live code at commit `9bd92b02` (5 Dec 2026; links go to the private repository); other leading personalisation editors and usability research. Prices are in EGP at 1 USD = EGP 54.2, with the original in brackets. "Estimate" means our own judgement, not a published figure.*

Print.App's editor beats ebda3's in one area that matters to shoppers: **ready designs that work like a form**. The shop marks the words on a design as fields (Name, Age, Date, Place), and the shopper fills in a short list of boxes, or one numbered step at a time, while the decoration stays locked in place. Around that idea it has a set of tools ebda3 lacks. It makes **QR codes**, lets shoppers **type or paste a name list**, has **empty photo frames the shopper taps to fill**, offers **AI photo styles** and lets **long names shrink to fit their box**. Almost everywhere else ebda3 is level or ahead, and it is clearly ahead on what Egyptian shoppers notice first. In our test, Print.App **broke Arabic on curved text** and **cut off long names without a warning**. It **accepted a 120-pixel photo on a T-shirt without any warning**, kept its interface in English, and showed only flat previews. ebda3 keeps curved Arabic joined, checks every design before printing, and has a 3D preview for all 121 products. So the advice is to **borrow Print.App's template ideas, not its editor**. The top three additions are: **(1) a fill-in form for every ready design**, **(2) a faster first opening on Android phones** and **(3) a QR code for invitations, cards and menus**. Only one addition, the optional AI photo styles, would spend paid credits. Every new screen needs a picture from the UI/UX account and your yes before any code. What stays uncertain: we could not see Print.App's print files, and we could not time ebda3's live editor, because the shop is still invite-only.

## The short answer

**What Print.App has that ebda3 lacks**, with our view on each:

| # | Print.App has, ebda3 lacks | Add it? |
|---|---|---|
| 1 | A fill-in form for a design's own fields (Name, Age, Date, Place, Phone), and a numbered step-by-step layout | **Yes, first** |
| 2 | Shop-set rules on each part of a design: locked decoration, letter limits, a short list of fonts and colours, a hint | **Yes, with the form** |
| 3 | A text box that keeps its size and shrinks a long name to fit | **Yes, inside the form** |
| 4 | QR codes (link, contact card, Wi-Fi) and barcodes | **QR yes**; barcodes later |
| 5 | Typing or pasting a list of names, and automatic numbering | **Yes** |
| 6 | Empty photo frames in a design that the shopper taps to fill | **Yes** |
| 7 | Photo looks: AI styles (cartoon, sketch, oil, watercolour), filter presets, blurred or grey background, halftone | Free presets yes; **AI only as a paid pilot** |
| 8 | The customer's own dates (birthdays) printed on a calendar | Yes, small |
| 9 | iPhone photos (HEIC) converted on upload | Test first |
| 10 | Bulge, perspective and vertical text | Not now |
| 11 | Printer-grade colour: PDF/X files, 27 printer colour profiles, Pantone spot colours | Only if printers ask |
| 12 | Desktop extras (shortcut sheet, grid, dark theme), free stock photos from Pixabay, 75 machine-translated languages | No |

**Top recommendations, in order:** a fill-in form for ready designs, with locked decoration and names that shrink to fit; a faster first opening of the editor on Android; a QR code element; a "type or paste names" box beside the Excel upload; and empty photo frames in ready designs. The full ranked list of eleven, with effort and whether each needs a picture first, is further down.

**Where ebda3 is already ahead, so do not copy Print.App:** Arabic on curves, Arabic fonts and the Arabic interface; the live print check and its warnings; the realistic, 3D and on-a-model previews; share links with a WhatsApp button; production files for each method (DTF, DTG, UV, laser, embroidery); name lists of up to 1,000 rows; and undo and redo on phones.

## Print.App's edge is ready designs that behave like forms

Print.App is a hosted editor from a small Danish company, Print.App ApS. It plugs into six store platforms and charges by use: the first **100 print files a month are free, then EGP 5.42 ($0.10) each**, with no commission ([Pricing](https://print.app/pricing)). Most of what a shopper sees is new. The company rewrote its editor in 2026, and stores created since 25 Aug 2026 start on the new one ([blog, 26 Nov 2026](https://print.app/blog/smart-fields-and-barcodes)). Saved designs, 3D previews, picture search and "smart fields" all arrived between August and November 2026 ([Blog](https://print.app/blog)). Older reviews and videos describe a weaker editor.

The heart of it is the **form**. The shop types fields straight into a design's text, for example `{Name:Jane Doe}`. A `!` makes a field required, and typed fields such as phone or number **bring up the right keyboard on a phone**. There are also drop-down lists and letter limits. As soon as a design has one such field, a form panel appears for the shopper ([Smart Objects](https://print.app/docs/guides/designs/objects/smart)). In the party-invitation demo, the form listed Name, Age, Details and RSVP, each with Color and Format buttons. Arabic typed into it came out joined and in the right order on the card, though the boxes themselves stayed left-to-right ([party demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_PNlGtT%2Fdemo&layout=default)).

![Print.App's fill-in form](photos/printapp/printapp-desktop-12-form-arabic.jpg)
*Print.App's party invitation in form mode, filled in Arabic: each field has Color and Format buttons, and the card shows the bleed and safety lines (hands-on, 5 Dec 2026).*

For designs with many fields, a **Steps** layout turns each editable part into a numbered tab across the top, with one small panel per step. Print.App's own advice is to use Steps for "a handful of distinct choices: a name, a message, a photo" ([Layouts](https://print.app/docs/configuration/layouts)). The business-card demo has nine steps, from Background to Email ([steps demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_cWNJFY%2Fdemo&layout=steps)).

![Print.App's step-by-step layout](photos/printapp/printapp-desktop-13-steps-layout.jpg)
*Print.App's step-by-step layout for a business card: nine numbered steps across the top, one panel per step.*

What keeps these forms safe is a set of **rules the shop puts on each part of a design**. A part can be locked against moving, selecting or deleting, carry a hint, cap its letters, and offer only chosen fonts, colours and controls ([Object Settings](https://print.app/docs/guides/designs/objects/settings); [Object Presets](https://print.app/docs/guides/designs/objects/presets)). Since November a part can also show only when a field has a certain value, look values up in a table, or be worked out by a formula ([Data Sources](https://print.app/docs/guides/designs/data-sources)). Text can expand, wrap, or **"Shrink to Fit"**: the box keeps its size, the letters shrink down to a minimum, and past that the panel says **"Too long to fit, even at the minimum size"** ([Data Sources](https://print.app/docs/guides/designs/data-sources)). Text can also curve, bulge, take perspective or run vertically ([Texts and Fonts](https://print.app/docs/guides/resources/text-and-fonts)).

![Print.App's text panel](photos/printapp/printapp-desktop-03-text-panel.jpg)
*Print.App's text panel: Curve, Bulge, Perspective and Vertical styles, and Expand, Wrap or Shrink to Fit.*

The other gaps are smaller but real. **QR codes** are built from the design's own fields, including a contact card a phone offers to save and a Wi-Fi login, and there are **12 kinds of barcode** ([blog, 26 Nov 2026](https://print.app/blog/smart-fields-and-barcodes)). **Name lists** can be typed, pasted or imported, up to 250 rows an order, and a range mode numbers items automatically ([Mail Merge](https://print.app/docs/guides/designs/modules/mail-merge)). Any simple shape can be an **empty photo frame**: the shopper taps it to upload a photo, which is fitted inside ([Clipping Masks](https://print.app/docs/guides/designs/objects/clipping-masks)). Calendars can print **the customer's own events** ([Calendar](https://print.app/docs/guides/designs/modules/calendar)). iPhone **HEIC photos are converted in the browser** ([Graphics](https://print.app/docs/guides/resources/graphics)). Photos get one-click **AI styles**: Outline, Sketch, Pencil, Cartoon, Oil Paint and Water Paint. There are also **background Remove, Greyscale and Blur**, eight filter presets and a halftone switch, seen in our test ([T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)). The AI effects cost the shop **EGP 5.42 ($0.10) per image**, with no free allowance ([Pricing](https://print.app/pricing)).

![Print.App's photo panel](photos/printapp/printapp-desktop-08-photo-edit-ai.jpg)
*Print.App's Edit Photo panel: six AI styles, background Remove, Greyscale and Blur, and Halftone (the AI was not run in our test).*

Form-first is where the market has gone. The biggest gift personalisers, **Customily, Teeinblue and Printify**, put a few labelled fields beside a live preview rather than a blank canvas ([Customily](https://help.customily.com/articles/9728198879-preview-styles); [Teeinblue](https://apps.shopify.com/teeinblue); [Printify](https://printify.com/personalization/)). The independent evidence is old but points the same way. Nielsen Norman Group found shoppers completed only **66% of product-customisation tasks against 83%** for other kinds of customisation ([NN/g, 2010](https://www.nngroup.com/reports/customization-features/)). Phone shoppers make typing errors "far more frequently" ([Baymard, 2026](https://baymard.com/blog/mobile-ux-ecommerce)). ebda3's own audit of 28 Nov found that the words on a mug were being edited at about **10 pixels high** on a phone (not re-checked since) ([ebda3 audit C4](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/docs/uiux/review-2026-11-28/audit/create.md#L71-L283)). ebda3 already has the building blocks. The ready-design page gives each sample name a box, with name and age roles and a "name too long" warning ([GH design.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/js/design.js#L290-L345)), and the name-list tool already swaps `{Field}` placeholders ([GH editor.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/js/editor.js#L8035-L8372)). What is missing is a form for *every* field of *every* ready design, inside the editor, with the shop's rules on each part.

## ebda3 already beats Print.App where Egyptian shoppers look first

**Arabic is the clearest win.** On straight text Print.App joins Arabic correctly. On its Curve and Bulge styles, «ليلى سعيد» came apart into separate letters running left to right ([T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)). Its default font, Noto Sans, has no Arabic letters, we saw no Arabic font in its list, and its interface stayed English and left-to-right even when we asked for Arabic. ebda3 does better on each point. It bends a fully shaped line in thin slices, so curved Arabic stays joined ([GH fabric-ext.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/js/fabric-ext.js#L389-L396)). It runs the full Unicode method for mixed Arabic and English lines ([GH fabric-ext.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/js/fabric-ext.js#L163-L350)). It ships **14 Arabic fonts** ([GH templates.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/js/templates.js#L9-L12)), and Arabic typed in an English-only font switches to a matching Arabic one ([GH editor.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/js/editor.js#L1876-L1894)). This is rare: the Fabric.js library ebda3 is built on still marks text direction "EXPERIMENTAL" ([Fabric.js](https://www.fabricjs.com/api/classes/itext/)), and we found **no Arabic-region shop with a comparable online editor** ([Salla help](https://help.salla.sa/en/subcategory/customize-your-store/pu9cao8ggnj53v1xfu9rkogy); [Shopify Egypt](https://www.shopify.com/eg/print-on-demand)).

![Arabic on a curve in Print.App](photos/printapp/printapp-desktop-07-arabic-curve-broken.jpg)
*«ليلى سعيد» in Print.App: correct when straight (left), broken into separate letters running left to right on Curve and Bulge (middle, right).*

**Warnings are the second win.** In Print.App's demo, text that ran past the print area was cut off silently. Because its text box grows to the right, an Arabic sentence lost its *start*: «عيد ميلاد سعيد» became «د ميلاد سعيد» in the final preview. A 120 × 120 pixel test photo, blown up on a shirt, raised no warning either ([T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)). To be fair, Print.App does sell a resolution check that can warn or block checkout, so it was probably just switched off in the demo ([Shopify listing](https://apps.shopify.com/print-app-1)). ebda3 runs about twenty checks as the shopper works. They cover photos that are too blurry for their print size, anything outside or near the edge, tiny text, a font with no Arabic, ink that won't show on the chosen garment colour, and embroidery and laser limits. A live chip shows "Ready to print" or how many things to check ([GH editor.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/js/editor.js#L6850-L7060); [GH editor.html](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/editor.html#L153)). After that comes a proof with a "spelling and layout checked" tick at checkout ([GH i18n-proof.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/js/i18n-proof.js#L114)), and a team check before risky orders go to the printer or workshop ([GH app.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/src/app.js#L1405-L1425)). With every order prepaid, catching a mistake before payment saves a refund or a reprint.

![Text cut off in Print.App](photos/printapp/printapp-desktop-06-text-clipped-ar-en.jpg)
*Long text in Print.App is cut at the print-area edge with no warning ("Happy birt"); with Arabic, the start of the sentence is what gets lost.*

![Low-resolution photo in Print.App](photos/printapp/printapp-desktop-09-lowres-no-warning.jpg)
*A 120 × 120 pixel test photo placed large on a shirt in Print.App's demo: visibly blocky, and no warning.*

**Previews, phones and guests are the third.** Print.App's demos showed only a flat picture under the banner "This is how your final print will look like". Its 3D view exists, but each shop must supply its own 3D model files ([3D Scenes](https://print.app/docs/guides/designs/3d-scenes)). ebda3 shows a realistic view with fabric folds and mug wrap, the design on a model (including a woman in hijab), flip-through pages, a print-colour estimate and **3D for all 121 products** ([GH editor.html](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/editor.html#L450-L456); [GH preview3d.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/js/preview3d.js#L3030-L3061)). Neither has AR, and ebda3's is already in hand as [#323](https://github.com/smah1064/test/issues/323).

On phones, Print.App uses icon-only tabs. Its text toolbar ran off the screen, the shirt-colour box covered the canvas, and we saw no undo or redo. ebda3's phone layout has labelled Arabic tools, undo and redo, and a pinned price bar, with no sideways scrolling at 360 pixels wide.

For guests, Print.App's "Save for later" asks a guest to log in ([Saved Designs](https://print.app/docs/platforms/shopify/saved-designs)), and we found no share link in its demos. ebda3 auto-saves in the browser with no account ([GH editor.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/js/editor.js#L9146-L9240)). Print.App has an auto-save setting too, but its documents do not say whether it covers guests ([Settings](https://print.app/docs/configuration/settings)). ebda3 also has a "friends' opinion" share link with a WhatsApp button ([GH share.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/js/share.js#L1-L15); [GH editor.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/js/editor.js#L8889)). That fits families who decide together, and no peer we checked offers it with WhatsApp ([Customily](https://help.customily.com/articles/8458816232-let-customers-share-their-personalization)).

![Print.App on phones](photos/printapp/printapp-phone-15-iphone13-pixel7.jpg)
*Print.App on phones: icon-only tabs, a text toolbar running off the screen, the shirt-colour box over the canvas, and Arabic cut to «د ميلاد سعيد» in the preview.*

**Do not copy** these weaker parts:

- Print.App's way of curving text, which breaks Arabic.
- Its icon-only phone tabs.
- Its font list drawn as pictures, which cannot show how Arabic looks in each font.
- The colour box that stays open over the controls.
- Silently cutting off text.
- A login wall before saving.
- Its Pixabay stock photos, whose licence forbids selling an image on its own as a print ([blog, 16 Nov 2026](https://print.app/blog/whats-new-for-2027)).
- Its 75 machine-translated languages.

Switching to Print.App itself would be cheap, about **EGP 1,084 ($20) a month at 300 orders** (estimate from its prices). It would still be a step back. Print.App runs inside a frame tied to the store platforms it supports, so ebda3's own site could only use its custom route, and the Arabic, checks and production files above would be lost.

## Side by side, theme by theme

"Print.App only" or "ebda3 only" means the other did not have it in its documents, its code or our test.

| Feature | Print.App | ebda3 | Who has it |
|---|---|---|---|
| **Design modes** | | | |
| Full canvas editor | Yes | Yes, 121 products | Both |
| Fill-in form for a design's own fields | Yes, built from `{Name}` fields | Only name and age boxes on the ready-design page | Print.App only |
| Numbered step-by-step layout | Yes | No | Print.App only |
| Locked ready art with an approve step | "View & approve" | Licensed designs (name and age only); unchanged ready designs | Both |
| Personalised kids' book wizard | No | Yes | ebda3 only |
| Photo-prints flow | Photo module | Photo-prints page | Both |
| Same design on several products at once | No | Up to 10 products ([GH](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/js/more-products.js#L1-L14)) | ebda3 only |
| Pay first, design later | WooCommerce only ([WordPress](https://wordpress.org/plugins/printapp/)) | No (changes after ordering allowed) | Print.App only |
| **Text** | | | |
| Arabic joined on straight text | Yes | Yes | Both |
| Arabic joined on curved text | No, letters break apart | Yes | ebda3 only |
| Arabic fonts, automatic Arabic font | None seen | 14 Arabic fonts, automatic switch | ebda3 only |
| Bulge, perspective, vertical text | Yes | Curve only | Print.App only |
| Box keeps its size, long text shrinks | Yes ("Shrink to Fit") | Only text wider than the print area shrinks; ready-design page drops extra words | Print.App only |
| One-tap effects (neon, 3D, gold, sticker outline, shadow) | Not documented | 10 styles | ebda3 only |
| Shop-set letter limits and required fields | Yes | Ready-design name boxes only | Print.App only |
| **Images** | | | |
| Upload from the device | 11 formats | 8 formats, up to 10 at once | Both |
| iPhone HEIC photos | Converted | Not accepted in the editor ([GH](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/editor.html#L237)) | Print.App only |
| Picture from a web link, with a rights tick | No | Yes | ebda3 only |
| Upload from a phone by QR, or from Google Photos | No | No | Neither |
| Background removal | AI, one click | Free, in the browser and on ebda3's own server | Both |
| AI photo styles | Yes, EGP 5.42 ($0.10) an image | Cartoon face in the kids' book only | Print.App only |
| Filter presets, blurred or grey background, halftone | Yes | Brightness, contrast, saturation, grey, sepia | Print.App only |
| Photo shapes | Masks from shapes | 6 shapes, with a border | Both |
| Empty photo frames in ready designs | Yes | No ([GH](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/src/library-dsl.js#L1-L45)) | Print.App only |
| Free "improve quality" enlarger | Gang sheets only | Yes | ebda3 only |
| Clipart search in Arabic | Search by meaning; no Arabic documented, no search box in the demo | About 25,000 icons, Arabic and English | ebda3 only |
| Free stock photos | Pixabay | No | Print.App only |
| **Templates and smart elements** | | | |
| Ready designs | 94 Christmas designs, calendar sets | 731 designs in 34 categories (Ramadan, Islamic, wedding…) | Both |
| Shop-set locks, hints, font and colour lists per part | Yes | Locks on layered wall art and licensed art only | Print.App only |
| Show-when rules, look-ups, formulas | Yes | No | Print.App only |
| QR codes for shoppers | Yes | No (QR only in the dashboard) | Print.App only |
| Barcodes | 12 kinds | No | Print.App only |
| Name list from Excel or CSV | Up to 250 rows | Up to 1,000 rows, 10 products | Both |
| Type or paste a list; automatic numbering | Yes | No ([GH](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/js/i18n.js#L508)) | Print.App only |
| Calendar month grids | Yes | Yes, with Egypt's holidays | Both |
| Customer's own dates on a calendar | Yes | No | Print.App only |
| Two sides and multi-page items | Yes | 25 two-sided products, 32-page booklet | Both |
| Extra charge only when a second side is used | Yes | Yes | Both |
| Embroidery layer, laser and CNC previews | No | Yes | ebda3 only |
| **Preview** | | | |
| 2D mock-up on the product | Flat in the demos | Realistic folds, mug wrap, real photos | Both |
| 3D | Only with the shop's own 3D files | All 121 products | Both |
| On a model, including a woman in hijab | No | Yes | ebda3 only |
| Print-colour estimate | 27 printer profiles | One general CMYK estimate | Both |
| AR "see it in your room" | No | Planned (#323) | Neither |
| **Print output** | | | |
| PDF, PNG, TIFF, bleed, crop marks | Yes | Yes | Both |
| PDF/X, printer colour profiles, Pantone | Yes | No | Print.App only |
| Files for each method (DTF, DTG white, UV white, laser, embroidery DST, mirrored) | No | About 25 formats ([GH](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/src/app.js#L10346-L10390)) | ebda3 only |
| Live print check with hard stops | Resolution only (off in the demo) | About 20 checks, live chip | ebda3 only |
| Final check before ordering | "This is how your final print will look" | Proof tick at checkout, team check | Both |
| **Shopper experience** | | | |
| Guests design and order | Yes | Yes | Both |
| Unfinished work kept | Auto-save setting; "Save for later" asks guests to log in | Auto-saved in the browser, no login | Both |
| Share link for friends' opinion, WhatsApp button | None found | Yes | ebda3 only |
| Re-order | Yes | Yes | Both |
| Arabic, right-to-left interface | Stayed English in our test | Arabic first, hand-written | ebda3 only |
| Undo and redo on phones | Not seen | Yes | ebda3 only |
| Labelled tools on phones | Icons only | Labelled | ebda3 only |
| Shortcut sheet, grid, dark theme | Yes | Shortcuts, no sheet | Print.App only |
| Guided tour | No | No | Neither |
| Live price while designing | Through its price app | Price bar | Both |
| AI help writing slogans in Arabic | No (its AI is for the shop) | Yes, when switched on ([GH](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/src/ai.js#L1-L13)) | ebda3 only |
| **Speed** | | | |
| Light first opening on a fast link | 1.3–2.7 MB; tools ready in 1.7–2.2 s | About 0.7 MB of compressed code and styles, plus fonts and photos; live time not measurable (estimate) | Both |
| Quick on a slow phone network | 7–10 s when throttled | 12.8 s throttled without compression (local run); live estimate 4–5 s | Neither |

## Eleven additions, ranked for Egyptian phone shoppers

The ranking weighs value to ebda3's shoppers against effort. They are mostly on Android phones, read Arabic first, are often buying online for the first time, and pay in advance. Effort is our estimate of the main chat's work: **small** is a few days, **medium** one to two weeks, **large** more than that. "Picture first" follows the shop's rule: anything new that a shopper will see first gets a picture from the UI/UX account through a `[DESIGN] <feature>` GitHub issue, and you approve it before any code.

| Rank | Addition | What it is | Why it helps Egyptian shoppers | Effort | Picture first? |
|---|---|---|---|---|---|
| 1 | **Fill-in form for ready designs** | One list of labelled boxes (Name, Age, Date, Place, Phone) for every editable text in a ready design. Number keyboard for age and phone, required boxes, letter limits, live preview, a "Format" button for the full tools. On phones it can go one step at a time. Long names shrink to fit their place, with a warning when far too long, instead of losing words. | First-time buyers fill a form far more easily than they edit a canvas. Typing in a normal right-to-left box avoids editing words 10 pixels high. Mistakes caught before paying matter more when every order is prepaid. | Medium | **Yes** |
| 2 | **Faster first opening on Android** | Shrink (minify) the editor's own code, load the 300 KB text file and the fonts and panels only when they are needed, then time it on a real Android phone on mobile data. | Most shoppers use mobile data, and the first visit is the slow one. Today the code is not minified ([GH package.json](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/package.json)). Repeat visits are already fast. The pages stamp a version on each file, and the live site keeps it for a year and compresses it (checked 5 Dec 2026; an earlier draft of this report wrongly said every file was re-checked on each visit) ([GH app.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/src/app.js#L12800-L12811)). | Small–medium | No (nothing new to see) |
| 3 | **QR code on cards, invitations and menus** | Add a QR code from a short form: a Google Maps location, a WhatsApp number for replies, a contact card, or a link (menu, Instagram). It enforces a minimum print size and offers a "scan it" test in the preview, as Vistaprint does ([Vistaprint](https://www.vistaprint.com/customer-care/help-center/360059952452)). | Guests can find the party or reply on WhatsApp in one scan. Fits ebda3's invitations, business cards, menus, table numbers and place cards. QR makers already run on the site, for marketing links and the warehouse ([GH qr.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/src/qr.js#L1-L14)). | Small–medium | **Yes** |
| 4 | **Type or paste a list of names** | A box for names, one per line, typed or pasted (for example from a WhatsApp group), beside today's Excel/CSV upload, plus automatic numbering 1 to N for tickets and table numbers. | Few phone shoppers are likely to have an Excel file (our judgement); today the list must be uploaded as one. | Small | **Yes** (small) |
| 5 | **Shop-set rules on ready designs** | Lock decoration so it cannot be moved by mistake; give each text a letter limit and a short choice of fonts and colours; add a tap hint such as «اكتب اسم الطفل هنا». | A first-time buyer who drags the background by mistake gets lost. Locks keep the design looking like its photo. This makes rank 1 safe. | Medium | **Yes** (small) |
| 6 | **Empty photo frames in ready designs** | A "tap to add your photo" frame (circle, heart, arch…) inside a design; the photo is fitted and can be moved inside the frame. | "My photo plus a name" is the classic family gift, and one tap beats upload, resize and shape. It could later serve the licensed party products, which allow the child's own photo, with the official art left unchanged (that is the superhero-license chat's call). | Medium | **Yes** |
| 7 | **Free one-tap photo looks** | A row of preset looks (black and white, warm, vintage, soft), plus "blur the background" and "grey background" using ebda3's own free background remover ([GH bgremove.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/src/bgremove.js#L1-L25)). | Quick gift polish with no running cost. | Small | **Yes** |
| 8 | **Own dates on calendars** | Add family birthdays and anniversaries to the month grids, next to Egypt's holidays ([GH calendar-holidays.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/src/calendar-holidays.js#L1-L8)). | Turns a calendar into a family gift. | Small–medium | **Yes** |
| 9 | **Calmer photo-quality badge** | Show each photo's quality as a green, amber or red mark on the photo itself, and offer "make it the largest size that still prints sharp". New photos are placed at that size, as Print.App's gang-sheet tool does ([Gang sheet](https://print.app/docs/gangsheet/customer-flow)). | ebda3's 28 Nov audit found an ordinary phone photo flagged like a problem (C13; not re-checked since). A size suggestion reassures where a warning alarms. | Small | **Yes** (small) |
| 10 | **AI photo styles, as a capped paid pilot** | Two or three styles (cartoon, sketch, watercolour) on the shopper's own photo, with a daily limit per visitor, as the kids' book wizard already has ([GH cartoon.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/src/cartoon.js#L1-L10)). | Strong for gifts; Customily and Teeinblue sell it ([Teeinblue](https://apps.shopify.com/teeinblue)). But each try costs money, and people retry. | Medium | **Yes**, plus your OK on a cost estimate |
| 11 | **iPhone (HEIC) photos** | Test on a real iPhone whether its photos reach the editor; if not, convert them on upload. | Few shoppers are affected, but a failed upload is a lost sale. | Small | No (nothing new to see) |

**Cost of rank 10.** Published examples put one AI photo style at about **EGP 2.1 to 9.9 per try** ($0.0391 for a Gemini image, $0.18245 for an OpenAI one) ([Teeinblue Gen AI FAQ](https://support.teeinblue.com/en/article/gen-ai-effect-faqs-1t47d9o)). Print.App charges its shops **EGP 5.42 ($0.10)** ([Pricing](https://print.app/pricing)). At 1,000 tries a month that is roughly **EGP 2,100 to 9,900** (our arithmetic). Nothing should be spent until you approve an estimate for a set batch.

The same providers refuse "Disney, Ghibli, Pixar" styles ([Teeinblue Gen AI FAQ](https://support.teeinblue.com/en/article/gen-ai-effect-faqs-1t47d9o)). That fits the Marvel licence: **no AI styles on licensed art**, the official files stay unchanged, and customers' own uploads of licensed characters stay blocked by the rights rules.

**How the additions fit the shop's rules.** All of them work with prepayment only (Vodafone Cash or InstaPay). Any new shopper wording should say the piece «بينتج مخصوص ليك», for example on the form's last step: «راجع الاسم والتاريخ كويس: القطعة بينتج مخصوص ليك». The UI/UX account makes the pictures, the main chat writes all the code, and this Research chat sends nothing to the main chat without your OK.

**Left out on purpose:**

- **Barcodes, look-ups and formulas.** These are for business customers; add them if one asks.
- **Bulge, perspective and vertical text.** Demand is low. If they are ever added, build them the way ebda3 already curves text, so Arabic stays joined.
- **Printer colour profiles, Pantone and PDF/X.** Ask ebda3's printers and workshops first.
- **Pay first, design later.** ebda3 already allows changes after ordering ([GH editor.js](https://github.com/smah1064/test/blob/9bd92b02cbe2b68a9a0e0b3735e90f6b5a3fadee/public/js/editor.js#L9316)), and unfinished paid designs would tie up refunds.
- **AI text-to-image for shoppers.** It costs money on every try and carries rights risk.

## What we could not check

**Print.App's print files.** We did not see them, because that needs a merchant account or an order. So we cannot say whether its Arabic prints the way it previews. Another editor has been reported to show Arabic correctly on screen but disconnect it in the exported file ([AppSumo Q&A](https://appsumo.com/products/vistacreate/questions/hi-vistacreate-team-does-vistacreate-f-1571891/)).

**Print.App's settings.** Its resolution check and its 3D view exist on paper but did not appear in the public demos. A real shop may switch them on.

**ebda3's live speed.** We could not time the live editor, because ebda3.me is invite-only. The 4–5 second figure is an estimate from file sizes, not a measurement. All Print.App timings came from a data centre with simulated slow networks, not from Egyptian phones.

**Reviews.** Print.App has only **eight merchant reviews** across its two Shopify apps, all five-star, and **no shopper reviews** anywhere ([Shopify reviews](https://apps.shopify.com/print-app-1/reviews)). Its strengths for shoppers rest on our test and its own documents.

**Our own figures.** The ebda3 counts (731 designs, 121 products) come from the code; the dashboard may have added more. Whether AI help and the AI background remover are switched on in production is also unknown. The effort sizes and the ranking are our judgement. No independent A/B test of "form versus full editor" exists ([Customily, 4 Mar 2026](https://www.customily.com/post/static-product-customizer-vs-live-preview)).

## Conclusion

The gap between the two editors is not about the number of tools; ebda3 has plenty, and more where shoppers look first. It is about **structure**: Print.App lets the shop decide which parts of a design a shopper may touch and presents just those as a short form. For ebda3's first-time, phone-based buyers, the next gains come from *removing* choices on ready designs, not adding buttons to an editor that is already over 10,000 lines. An editor that grows more powerful but harder would work against the people it is meant to serve.

ebda3's strongest asset is something international editors treat as an afterthought: **getting Arabic right**. Print.App, a fast-moving product whose merchants give it five stars, still breaks Arabic on a curve and cuts off the start of an Arabic sentence. No Arabic-region shop we found has a comparable editor. A **right-to-left fill-in form on top of ebda3's correct Arabic text** would therefore be more than catching up with Print.App. It would be something neither Print.App nor any local competitor offers.

## The phased plan

| Phase | What | Picture first? | Who |
|---|---|---|---|
| **1. Quick wins** (no paid credits) | Rank 2, faster first opening. Rank 11, the iPhone photo test. | No | Main chat, after your OK to send it |
| | Ranks 3 and 4: QR code; type or paste names | Yes: two small `[DESIGN]` issues | UI/UX account, then your yes, then main chat |
| **2. The form** | Rank 1, the fill-in form, designed together with rank 5 (locks, letter limits, hints) and rank 6 (photo frames), since they share the same design data | Yes: one `[DESIGN] Fill-in form for ready designs` issue | UI/UX account, then your yes, then main chat |
| **3. Polish, after measuring** | Ranks 7, 8 and 9. Rank 10 only after you approve a cost estimate for a capped pilot. | Yes | As above |
| **Already in hand** | WebAR "view in your room" ([#323](https://github.com/smah1064/test/issues/323)); raised gloss ([#306](https://github.com/smah1064/test/issues/306)) | Under way | Unchanged |

Once Phase 1 is live, measure four things on phones:

1. The share of editor visits that reach "Add to cart".
2. The time from opening a ready design to "Add to cart".
3. The number of proofs corrected or pieces remade because of a misspelt name.
4. The editor's first-opening time on a real Android phone.

Phase 2 should move the first three.

### Decisions for you

| # | Decision | Our suggestion |
|---|---|---|
| 1 | Borrow Print.App's ideas rather than switch to it | **Borrow ideas**; keep ebda3's editor |
| 2 | Open `[DESIGN]` issues for the UI/UX account: the fill-in form (with locks, hints and photo frames), the QR code, and type or paste names | **Yes to all three**; the Research chat can draft them after your OK. *Your answer, 5 Dec: yes. Open as [#342](https://github.com/smah1064/test/issues/342), [#343](https://github.com/smah1064/test/issues/343) and [#344](https://github.com/smah1064/test/issues/344).* |
| 3 | Send the speed work and the iPhone photo test to the main chat (no picture needed) | **Yes** |
| 4 | Long names in the form: shrink the letters with a warning, or keep only the first whole words (today's ready-design page) | **Shrink with a warning**. *Your answer, 5 Dec: yes, shrink with a warning (in #342).* |
| 5 | AI photo styles: a small, capped pilot later, or not at all | **Later, as a pilot**, after you approve a cost estimate. *Your answer, 6 Dec: not for now; reminder on 13 Dec.* |
| 6 | Ask printers and workshops whether they need printer-specific colour profiles or Pantone colours | **Ask**; build nothing unless they do. *Your answer, 6 Dec: not for now; reminder on 13 Dec.* |
| 7 | "Pay first, design later" | **Not now**. *Your answer, 6 Dec: not for now; reminder on 13 Dec.* |

*Ranks 7 to 9 (free one-tap photo looks, your own dates on calendars, a calmer photo-quality mark): your answer, 6 Dec: decide later; reminder on 8 Dec.*
