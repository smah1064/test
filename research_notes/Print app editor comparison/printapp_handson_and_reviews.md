# Print.App editor: hands-on walk-through (shopper's view) and review sentiment

Method (applies to every hands-on finding below): tested on 5 Dec 2026 with Playwright 1.63.0 and headless Chromium, from a cloud data centre (not from Egypt). Desktop at 1366×768; phones emulated as iPhone 13 and Pixel 7; all screenshots taken at deviceScaleFactor 2. Only public demo pages were used. No sign-up, no login, no order and no personal data. The only upload was a synthetic 120×120 px test image (a coloured circle with "TEST" on it). The AI image styles and background removal were listed but not run. Demos used:
- Demo index: https://print.app/demos
- T-shirt ("product" layout): https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product
- Mug: https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ovt273%2Fdemo&layout=product
- Party invitation ("Design Studio" layout with a form): https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_PNlGtT%2Fdemo&layout=default
- Business cards ("steps" layout): https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_cWNJFY%2Fdemo&layout=steps
- WooCommerce demo store: https://wp.demo.print.app/ (product: https://wp.demo.print.app/product/business-card-white/)
- Shopify demo store: print-app-demo.myshopify.com. It asks for a password unless you open it through the "View demo store" link on https://apps.shopify.com/print-app-1; that public link was used.

Screenshots are in `/home/user/test/research_notes/Print app editor comparison/shots/`. All are JPEG at quality 80 and under 300 KB. The index is under Key Question 1.

## 1. Where is the public demo, and what does a shopper see first?

### Takeaway
Print.App has a public demo gallery at print.app/demos with about 20 editor demos and demo stores on five platforms. It also has a Shopify demo store, linked from the App Store listing. Every demo opens on a blurred preview behind a "Launch Designer" button, or behind a "Customize your Design" / "Personalise Design" button in the stores. The editor itself takes the whole window.

### Cited Findings
- print.app/demos links to live editors for: Calendars, Food Labels, Banners, Funeral Programmes, Circular Tags, Signage, T Shirts, Mugs, Water Bottles, Caps, Shopping Bags, Business Cards, Tape Patterns, Bakery Labels, Flavor Range, Party Invitations, Office Cards, Team Cards and a Gang sheet builder. Each demo is tagged with the features it shows: "Steps · Form fields · Pantone", "Product designer · Garment colors", "Text on a path", "Calendar generator · 12 pages", "Barcode · Formula", "Show rules", "Picture by field · Color by field", "Color field", "Lookup table", "Mail merge · Contact QR code", "Gang sheet builder · Auto-packing". The same page offers "Try Full window / Try Dialog / Try Inline" embed modes. — [Print.App demos](https://print.app/demos)
- The same page links demo stores for WordPress/WooCommerce (wp.demo.print.app), Odoo 17/18 (odoo.demo.print.app/shop), Shopware 6 (sw.demo.print.app), PrestaShop (ps.demo.print.app) and OpenCart (oc.demo.print.app). — [Print.App demos](https://print.app/demos)
- The Shopify App Store listing ("Print.App Product Personalizer", 5.0 from 7 reviews, developer Print.App ApS, Copenhagen; launched September 6, 2023; Languages: English; works with Customer accounts, Mobile and Zapier) has a "View demo store" button. It leads to print-app-demo.myshopify.com, which sells a 22" DTF gang sheet, business cards, a save-the-date card and a wedding invite. — [Shopify App Store listing](https://apps.shopify.com/print-app-1)
- Hands-on: the standalone demo first shows the product blurred behind a blue "Launch Designer" button. The editor opens only after a click (screenshot 01). In the WooCommerce store the product page has a red "Customize your Design" button next to "Add to basket". In the Shopify store the button is a green "Personalise Design". In both stores the editor iframe (editor.print.app/pfx/index.html) is already loaded with the product page, so the editor opens at once. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product); [WooCommerce demo product](https://wp.demo.print.app/product/business-card-white/)

#### Screenshot index (all in `shots/`)
1. `printapp-desktop-01-launch-gate.jpg`: the T-shirt demo before launch, blurred, with the "Launch Designer" button.
2. `printapp-desktop-02-tshirt-editor.jpg`: the desktop layout. Undo, redo, paste, cut, text and shapes along the top; tabs on the left (Text, Graphics, Uploads, Favorites, Backgrounds, Help); clipart on the right; the "TShirt Color" swatches covering the corner of the right panel; zoom slider, fit-to-screen and Layers at the bottom.
3. `printapp-desktop-03-text-panel.jpg`: a heading added. Floating toolbar on the object (Edit, B, I, Align, Wrap, Colour, Pattern, Duplicate, Font, Flip ×2, Delete). Right panel: text box, styles (Normal, Curve, Bulge, Perspective, Vertical), Expand / Wrap / Shrink to Fit, Font size, Line Height, Spacing, Text Anchor.
4. `printapp-desktop-04-curve-and-color.jpg`: left, the colour panel (custom "+" colour, transparent, Colors In Design, HKS – Naturpapier 86, Hues 54); right, Curve settings (Reverse, Radius, Spacing) with "Heading" set on an arc.
5. `printapp-desktop-05-font-list.jpg`: the font list, shown as preview images (Abril Fatface, Allura, Amatic SC, Arial, Asap, Bad Script, Bebas Neue, Berkshire Swash, Bree Serif…).
6. `printapp-desktop-06-text-clipped-ar-en.jpg`: four crops. «عيد ميلاد سعيد يا ليلى» loses its first words at the edge of the print area; "Happy birthday Laila" is cut to "Happy birt"; «ليلى» and «سعيد ليلى» render correctly. No warning anywhere.
7. `printapp-desktop-07-arabic-curve-broken.jpg`: «ليلى سعيد» in Normal style (correct), in Curve and in Bulge. On the curve and the bulge the letters come apart and run left to right.
8. `printapp-desktop-08-photo-edit-ai.jpg`: the Edit Photo panel. AI Image Styles (Outline, Sketch, Pencil, Cartoon, Oil Paint, Water Paint), Background (Remove, Greyscale, Blur) and the Halftone toggle.
9. `printapp-desktop-09-lowres-no-warning.jpg`: the 120×120 px test image, visibly pixelated, placed large on the shirt with no resolution warning.
10. `printapp-desktop-10-help-shortcuts.jpg`: the Help panel, a list of keyboard shortcuts, with the Layers list (eye and lock icons) open.
11. `printapp-desktop-11-preview-tshirt-mug.jpg`: "Preview & Save" for the T-shirt (flat 2D) and the mug (2D photo mock-up), each under the yellow banner "This is how your final print will look like. Do you wish to submit now?" with "Resume Edit" and "Submit".
12. `printapp-desktop-12-form-arabic.jpg`: the party-invitation form ("Personalize your design": Name, Age, Details, RSVP, each with Color and Format) filled in Arabic. The canvas shows the Bleed Line and Text Safety Margin.
13. `printapp-desktop-13-steps-layout.jpg`: the business-card steps layout. Numbered tabs (1 Background … 9 Email, + Add more), Pantone and metallic swatches, Page 1 of 2.
14. `printapp-woo-14-store-flow.jpg`: the WooCommerce store in four panels. Product page → editor in form mode → product page after submitting (image replaced by the design, "Resume Design" and "Clear current design" buttons) → basket with a thumbnail of the design.
15. `printapp-phone-15-iphone13-pixel7.jpg`: phones. On iPhone 13: T-shirt start with a bottom sheet; Arabic text with the toolbar running off-screen; the preview with the Arabic clipped. On Pixel 7: the party form in a bottom sheet; the Shopify store's editor with a "Save for later" icon and page 1/2 arrows.

### Inferences
- Print.App puts the whole editor behind a click. Because the iframe loads with the product page, opening feels instant once tapped. ebda3 could likewise pre-load its editor while the shopper reads the product page.
- One demo gallery that shows each capability on a real product ("Text on a path", "Mail merge", "Color by field") works as a feature catalogue. It is a useful reference for which product types ebda3's editor should support.

### Gaps
- The Odoo, Shopware, PrestaShop and OpenCart demo stores were not opened, for lack of time; the WooCommerce and Shopify stores were.
- The Gang sheet builder demo (create.print.app/cid_MFTRZX) and the calendar, label, mail-merge and lookup-table demos were not tried hands-on.

## 2. What tools and panels does the editor offer on a computer (1366×768)?

### Takeaway
The desktop editor is a full Canva-style studio. It has text with curve, bulge, perspective and vertical styles; about 63 fonts; HKS and Pantone swatches; clipart and backgrounds by category; uploads in 11 formats; AI photo styles, background removal, filters, colour adjustment and halftone; shapes, layers, alignment, opacity, rotate and skew; undo and redo; zoom; keyboard shortcuts; and a final-print preview. Merchants can also switch on a form mode ("Personalize your design") and a step-by-step mode.

### Cited Findings
All findings in this section come from the hands-on test of the [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product), unless another demo is linked.
- **Top toolbar:** Undo, Redo, Paste, Cut, "Add a regular text", and "Add Shapes" (Circle, Rectangle, Triangle, Line, Star, Hexagon, Diamond, Ellipse, Heart). With an object selected it adds "Align, Distribute Items", "Stroke Style", "Transparency" and "Rotate, Skew". With an image selected it also adds "Set as Page background". — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- **Left tabs** in the product layout: Text, Graphics, Uploads, Favorites, Backgrounds, plus a "?" help button. The page code also has hidden tabs `form`, `useritem` (labelled "Object"), `mailmerge` ("Mail Merge"), `templates` ("Templates") and `pageselector` ("Add Page"); these appear in the Design Studio layout. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product); [Party invitation demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_PNlGtT%2Fdemo&layout=default)
- **Product option on the canvas:** "TShirt Color" swatches (white, red, green, blue, grey) float in the top-right corner. They stay open all the time and cover part of the right panel: the "Add a heading" button, the text box and the "Upload your Photos" button. The automated clicks had to aim at the uncovered part (screenshots 02, 03). — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- **Text:** "Add a heading" or "Add a regular text". The text is typed in a box in the side panel, or via the pencil "Edit" on the canvas. Styles: Normal, Curve (Reverse toggle, Radius, Spacing), Bulge, Perspective, Vertical. Fitting: Expand Text, Wrap Text, Shrink to Fit. Also Font size, Line Height, Spacing, and Text Anchor (Top: "Text flows down", Middle, Bottom: "Text flows up"). The floating toolbar has Bold, Italic, Text Alignment, Change text wrapping, Apply color, Make pattern, Duplicate, Change font, Flip Vertical, Flip Horizontal, Delete. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- **Fonts:** the default is Noto Sans. The font list shows each font as a preview image; I counted about 63 font images (about 4,700 px of scrolling). A weight menu runs from thin to black. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- **Colour:** Fill and Stroke tabs; a custom colour picker; Transparent; "Colors In Design"; "HKS – Naturpapier" (Show all 86); "Hues" (Show all 54). The business-card demo shows named Pantone swatches (e.g. "PANTONE 186 C"), metallic gold, silver and rose-gold swatches, and flavour-named colours (Strawberry, Lemon, Blueberry, Mint). — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product); [Business-card steps demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_cWNJFY%2Fdemo&layout=steps)
- **Graphics (clipart):** categories, each with "Show all" ("Animals" 22, "Stickers – hygge" 36); a heart on each item to add it to Favorites. I saw no search box. **Backgrounds:** "Apply a background color", "Abstract Backgrounds" (15), "Wedding Backgrounds" (18). **Favorites:** empty until the shopper hearts an item. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- **Uploads:** one "Upload your Photos" button opens the device's file picker (multiple files). Accepted types: PDF, JPEG/JPG, PNG, WebP, JFIF, CDR, SVG, TIFF, AI, HEIC, HEIF. The upload lands in a gallery in the panel; a tap places it on the canvas. This demo offered no other source (no Google Photos, Instagram, phone QR or URL). — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- **Image tools:** the floating bar has Edit Photo, Replace Photo, Select Photo, Make pattern, Duplicate, Flip ×2, Delete. The Edit Photo panel has "Image Styles" (Outline, Sketch, Pencil, Cartoon, Oil Paint, Water Paint, shown with AI-style sample portraits); "Background" (Remove, Greyscale, Blur); "Halftone" ("Screens this object into printed dots. Shown on the canvas and included in the print file. Text is never screened."); "Apply Filters" (None, Grayscale, Sepia, B & W, Brownie, Vintage, Koda[chrome], Polaroid, Technicolor); "Adjust Colors" (Brightness, Contrast, Saturation, Tint, Noise); Reset and Restore Original. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- **Layers:** the "Layers" button at the bottom opens a list (e.g. "PrintImage", "Background"); each layer has show/hide (eye) and lock. **Zoom:** a slider, "Reset Zoom" (fit), mouse-wheel zoom, and pan by holding the spacebar. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- **Help / onboarding:** the "?" button opens a list of keyboard shortcuts: Shift+C centre canvas, G toggle grid, S toggle snapping, Cmd+Shift+S toggle sidebar, Cmd+S save design, Cmd+Z/Y undo/redo, Cmd+X/C/V, Cmd+D duplicate, Delete, Cmd+Shift+G ungroup, Cmd+L lock, and more. I saw no guided tour, tooltip walkthrough or video. Buttons do show tooltips on hover (e.g. "Change font", "Edit Photo"). — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- **Form mode (party invitation):** the left "Form" tab, "Personalize your design", lists only the fields a shopper needs: Name ("Maya"), Age ("7"), Details (Date, Time, Place), RSVP and Theme colour. Each field has "Color" and "Format" buttons; Format opens the full text panel with a "Go Back" button. The canvas marks a red "Bleed Line" and a green "Text Safety Margin". The full studio tabs (Text, Graphics, Upload Files, Favorites, Backgrounds) stay available below the Form tab. — [Party invitation demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_PNlGtT%2Fdemo&layout=default)
- **Steps mode (business cards):** a numbered row of steps across the top ("1· Background", "2· Company", "3· Tagline", "4· Name", "5· Position", "6· Address", "7· Phone", "8· Website", "9· Email", "+ Add more"). Each step opens one panel ("STEP 1 Background": Abstract and Wedding backgrounds, Solid Color, metallics). "Page 1 of 2" arrows move between front and back. — [Business-card steps demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_cWNJFY%2Fdemo&layout=steps)
- **Preview:** "Preview & Save" opens a full-screen preview under a yellow banner: "This is how your final print will look like. Do you wish to submit now?", with "Resume Edit" and "Submit" (tooltip "Yes, it's okay"). The T-shirt preview is a flat 2D garment. The mug preview is a 2D photo of a mug with the design. I saw no 3D or rotating preview in these demos. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product); [Mug demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ovt273%2Fdemo&layout=product)
- **T-shirt sides:** the T-shirt demo showed one print side only, with no front/back switch. The multi-page switch ("Page 1 of 2" / "1 / 2") appeared on the business-card and wedding-invite demos. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product); [Business-card steps demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_cWNJFY%2Fdemo&layout=steps)

### Inferences
- Candidate ideas for ebda3 to copy. Whether ebda3 already has each one is for the researcher studying ebda3's editor to confirm.
  - A **form mode for templated products** (birthday invitations, name stickers, toppers), where the shopper fills in named fields (Name, Age, Date, Place) with optional per-field Color and Format, rather than hunting for text boxes on the canvas. This maps directly onto ebda3's party products.
  - A **steps layout** for products with many fields (business cards, invitations): numbered tabs, one field per step.
  - **Visible bleed line and text-safety margin** labels on the canvas.
  - A **final-print preview with an explicit confirm** ("This is how your final print will look like…"). It gives the shopper a moment to check before adding to cart.
  - **Text fitting modes** (Expand / Wrap / Shrink to Fit) and **text anchor** (text flows up or down). They keep a long Arabic name inside a fixed box.
  - **Photo styles and filters** (sketch, cartoon, oil paint; background removal; halftone for single-colour prints) are strong for gifts. The AI ones have a running cost per use, so they need a cost decision first.
  - A **Favorites** tab, a **keyboard-shortcut help** sheet, and **layers with lock and hide**.
- Things not to copy: the permanently open product-option overlay that covers controls, and font previews as images. The image previews cannot show how Arabic looks in each font.

### Gaps
- AI Image Styles and "Remove" background were not run: they may spend the vendor's per-use AI processing, and only a synthetic image was available. Their speed and quality are untested.
- "Make pattern", Perspective and Vertical text, Stroke Style, Rotate/Skew, mail merge, templates and "Add Page" were seen but not exercised in depth.
- I could not see whether the shopper can choose the print side (front/back) of a T-shirt; this demo had one side.

## 3. How does the editor behave on a phone (iPhone 13 and Pixel 7)?

### Takeaway
On a phone the editor switches to a bottom tab bar of icons without labels, plus bottom-sheet panels that can be collapsed or closed. It works, but it gets crowded: the text toolbar runs off the right edge, the product-colour overlay covers the canvas, and I did not see undo or redo buttons.

### Cited Findings
- iPhone 13 (390×844): a bottom tab bar holding Help plus icon-only tabs (Text, Graphics, Uploads, Backgrounds; Favorites hidden), a white bottom sheet (Upload your Photos, clipart) with collapse (▲) and close (✕), and at the top Close (✕) and "Preview & Save". The "TShirt Color" overlay sits over the shirt's shoulder. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product) (screenshot 15)
- After adding text on iPhone 13, the text-style panel fills the bottom sheet (text box, Style, Expand/Wrap). The floating text toolbar runs across the top, from x=12 to past x=390: the "Change font" button starts at x=364 and is cut off at the screen edge. The colour overlay sits underneath the toolbar. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- On the phone layout the list of visible controls held no undo or redo buttons, at the start or after adding text; on desktop they are the first two buttons in the top toolbar. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- Pixel 7: in the party invitation, the form fields (Name, Age, Date…, each with Color and Format) fill a bottom sheet under the canvas. The canvas keeps its Bleed Line and Text Safety Margin. The tab bar holds Help, Form, Text, Graphics, Upload, Backgrounds. — [Party invitation demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_PNlGtT%2Fdemo&layout=default)
- Shopify demo store on Pixel 7: the product page has a green "Personalise Design" button. The editor opens full-screen with Close, a blue "Save for later" icon, "Preview & Save", "1 / 2" page arrows and the bottom tab bar. — [Shopify App Store listing → demo store](https://apps.shopify.com/print-app-1)
- Print.App's own WordPress plugin page says the editor has "mobile support, with panels that hide automatically so the canvas has room". — [WordPress.org plugin page](https://wordpress.org/plugins/printapp/)

### Inferences
- The bottom-sheet pattern (panel slides up and collapses to give the canvas room) and the form fields in a sheet are worth copying for ebda3's phone shoppers. The icon-only tab bar and the overflowing toolbar are weaker; text labels under the icons, and a toolbar that wraps or scrolls on purpose, would do better, especially for Arabic shoppers.

### Gaps
- Touch gestures (pinch-zoom, two-finger rotate, drag handles) were not tested beyond taps; Playwright's emulation does not reproduce real finger use well.
- Real-device behaviour, such as Safari on an iPhone or a low-end Android, was not tested; only Chromium emulation.

## 4. Does Arabic text («عيد ميلاد سعيد يا ليلى») shape and run right to left correctly?

### Takeaway
In plain (Normal) text, yes. Arabic letters join correctly and words run right to left on both canvas and preview, using the browser's fallback Arabic font. On **Curve and Bulge** text, Arabic breaks: the letters come apart and are laid left to right, so «ليلى سعيد» becomes "ل ي ل ى س ع ي د" read the wrong way. The text box also grows to the right, so the *start* of an Arabic sentence is what gets cut at the print-area edge. The editor interface stayed in English, left to right.

### Cited Findings
- Normal style: «ليلى», «سعيد ليلى», «سعيد يا ليلى» and the party form's «ليلى», «السبت ١٤ مارس» and «عيد ميلاد سعيد يا ليلى» all rendered joined and in the right order, both on the canvas and in the "final print" preview (screenshots 06, 12, 15). — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product); [Party invitation demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_PNlGtT%2Fdemo&layout=default)
- Curve and Bulge: «ليلى سعيد» was drawn letter by letter, in isolated forms, from left to right along the arc (screenshot 07). The English "Heading" curved correctly (screenshot 04). — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- Fonts: the default font, Noto Sans (the Latin-only cut), and the decorative font of the invitation's name ("Maya", a script face) have no Arabic letters. The Arabic was drawn in a plain fallback font, so the decorative look was lost («ليلى» on the invitation came out in a plain sans). I saw no Arabic font in the font list; its first entries are Latin display and script fonts. — [Party invitation demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_PNlGtT%2Fdemo&layout=default)
- Overflow: with "Expand Text" (the default) the box grows to the right. «عيد ميلاد سعيد يا ليلى» on the shirt lost its first word or words at the right edge of the print area. On iPhone 13, «عيد ميلاد سعيد» showed as "د ميلاد سعيد", in the editor and in the preview. "Happy birthday Laila" was cut to "Happy birt" in the same way. No warning appeared. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- The input fields in the form and the text box are left-to-right monospace fields. Arabic typed into them is readable, but the field does not switch to right-to-left. — [Party invitation demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_PNlGtT%2Fdemo&layout=default)
- Interface language: adding `&lang=ar` to the demo URL, or setting the browser to `ar-EG`, left the interface in English ("Form", "Text", "Graphics"…) with `dir=ltr`. — [Party invitation demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_PNlGtT%2Fdemo&layout=default). Print.App's WordPress plugin page, however, claims "automatic editor language matching the store's language, with over 70 languages", and the Shopify listing lists "Languages: English" for the app. — [WordPress.org plugin page](https://wordpress.org/plugins/printapp/); [Shopify App Store listing](https://apps.shopify.com/print-app-1)

### Inferences
- This is where ebda3 can be clearly better. Arabic text on a curve or arc is a common request for birthday products (a name arched over a photo), and it must be drawn as a joined, right-to-left run along the path, not letter by letter. Ebda3 also needs Arabic-capable fonts in its list, with previews in Arabic, and text boxes that grow toward the start of an RTL line (or grow from the centre).
- Print.App's final print file is rendered on its server (the halftone note says effects are "included in the print file"). If that renderer lacks the browser's fallback Arabic font, Arabic in the printed file could differ from the preview. This is a risk, not something observed.

### Gaps
- The print-ready output file (PDF/PNG) was not seen, because that needs a merchant account or an order. I could not check whether the Arabic in the production file matches the preview.
- Whether a merchant can upload Arabic fonts (e.g. Cairo, Tajawal) and whether the store-language matching gives an Arabic, right-to-left interface in a real store were not testable from the public demos.

## 5. Warnings, save/share and the add-to-cart flow

### Takeaway
No low-resolution or outside-the-print-area warning appeared in the demos: low-resolution images and overflowing text were accepted, and the overflow was clipped silently. The Shopify listing advertises a DPI check, so it is probably a merchant setting that was off in the demo. Saving is "Save for later" (Shopify demo); I found no share link. In the stores the flow is button → editor → preview and Submit → back on the product page with the design as the product image and "Resume Design" / "Clear current design" → Add to basket → basket with a thumbnail of the design.

### Cited Findings
- Low resolution: the 120×120 px test image, placed at about 40% of the shirt's width, was visibly pixelated. No warning appeared, the page text had no "DPI/resolution/quality" message, and the preview accepted it (screenshot 09). — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- Outside the print area: text running past the printable area was clipped at its edge with no message, and the "final print" preview showed the clipped text (screenshots 06, 15). — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- The party-invitation and business-card demos draw a red "Bleed Line" and a green "Text Safety Margin" on the canvas as passive guides (screenshot 12). — [Party invitation demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_PNlGtT%2Fdemo&layout=default)
- WooCommerce demo, «Business Card White»: the product page has "Customize your Design" and "Add to basket". The editor opens in form mode (Company, Tagline, Name, Position, Address…, "Page 1 of 2"). Preview → Submit returns to the product page, where the product image is now the design and the buttons read "Resume Design" and "Clear current design". "Add to basket" then shows the item in the basket with a thumbnail of the design. The store warns: "This is a demo store for Print.App testing purposes — no orders shall be fulfilled." No checkout was attempted (screenshot 14). — [WooCommerce demo product](https://wp.demo.print.app/product/business-card-white/)
- In the standalone demo, Submit simply closes the editor back to the "Launch Designer" screen. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- The Shopify demo's editor has a "Save for later" button. The WordPress plugin's changelog lists "Save for later" (added in 2.2.0) and "Personalise after checkout" (2.5.0: shoppers buy first and personalise later from the order page, emails, the thank-you page or My Account). It also lists two fixes: one customer's artwork could appear in another customer's cart (fixed in 2.3.0), and design previews did not show in the default Cart and Checkout blocks (fixed in 2.4.1). — [Shopify App Store listing → demo store](https://apps.shopify.com/print-app-1); [WordPress.org plugin page](https://wordpress.org/plugins/printapp/)
- Cmd+S "Save Design" appears in the keyboard-shortcut list. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)

### Inferences
- Copy for ebda3: put the shopper's design in place of the product photo once they finish; offer clear "Resume design" and "Clear design" buttons; show a design thumbnail in the cart. "Personalise after checkout" also fits gifts, where the buyer pays first and adds the child's name or photos later. It would match ebda3's prepayment-only rule.
- Print.App's lack of live warnings is a gap ebda3 can beat. A clear low-resolution badge on photos and an "outside the print area" warning before Submit would save printer mistakes and returns.

### Gaps
- The Shopify listing advertises "DPI check on every upload: warn below your floor, or block checkout entirely" and, for gang sheets, "Flags artwork below your DPI floor". So the check exists but seems to be a merchant setting that was off, or not visible, in the T-shirt demo. I did not see it fire. — [Shopify App Store listing](https://apps.shopify.com/print-app-1)
- I found no share link, no QR code to continue on a phone, and no "email me my design" in the demos.

## 6. Speed, page weight and console errors

### Takeaway
The standalone editor is light and quick: about 1.7–2.2 s until the tools respond on a fast connection, and about 7–10 s on a throttled phone (1.6 Mbps, 150 ms latency, CPU slowed 4×). The first view weighs about 1.3–2.7 MB in 12–20 requests. No console errors appeared in any editor run.

### Cited Findings
- Desktop, unthrottled, T-shirt demo, three runs: page structure loaded (DOMContentLoaded) in 0.5–1.3 s; "Launch Designer" button visible after 1.4–1.7 s; tools usable after the click at 1.7–2.2 s; network idle at 1.7–3.4 s. Weight 1.3–2.7 MB, 12–20 requests. Party invitation, desktop: tools usable at 1.9 s, 2.5 MB / 20 requests. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product); [Party invitation demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_PNlGtT%2Fdemo&layout=default)
- iPhone 13 emulation, unthrottled, T-shirt: tools usable at 1.8 s (two runs), 2.1–2.3 MB, 12–18 requests. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)
- Pixel 7 emulation, throttled: T-shirt tools usable at 7.3 s; party invitation at 10.4 s (DOMContentLoaded alone took about 5.2 s). — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product); [Party invitation demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_PNlGtT%2Fdemo&layout=default)
- Other first-view weights: mug 4.1 MB / 23 requests; business-card steps 1.7 MB / 21. A full desktop T-shirt session (browsing panels, one upload, opening the preview) reached 3.2 MB / 40 requests. Files come from create.print.app, editor.print.app, Google Fonts and two CloudFront CDNs. — [Mug demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ovt273%2Fdemo&layout=product); [Business-card steps demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_cWNJFY%2Fdemo&layout=steps)
- Shopify demo product page on Pixel 7, unthrottled: 13.2 s to network idle, 468 requests, 5.25 MB. Most of that is the Shopify theme; the editor iframe loads with the page. — [Shopify App Store listing → demo store](https://apps.shopify.com/print-app-1)
- Console: no errors and no page exceptions in any editor run (T-shirt, mug, party, business cards; desktop and phone). The only error was a 404 on the Shopify store's password page, before the demo link was used. — [T-shirt demo](https://create.print.app/pfx/index.html?engine=pfx&createpath=%2Fcid_ukaKJP%2Fdemo&layout=product)

### Inferences
- About 2 MB and 2 s is a fair target for ebda3's editor on first open. Delaying heavy panels such as clipart, fonts and backgrounds until their tab is opened, as Print.App seems to do (requests rose from 19 to 40 during the session), keeps the first view light.

### Gaps
- Timings come from a data-centre connection and synthetic throttling, not real Egyptian mobile networks. The "usable" moment was taken as "first tab button visible after Launch", not as a full interaction test.

## 7. What do merchants and shoppers say in reviews?

### Takeaway
There are few reviews, and all are from merchants and positive: 5.0 from 7 reviews on the Shopify App Store, 0 ratings on WordPress.org, and reportedly 1 review on G2. They praise the support (often through Discord), the price, the professional feature set and quick setup. The only complaints are a "slightly steep learning curve" and setup work. I found no reviews from shoppers.

### Cited Findings
- Shopify App Store, "Print.App Product Personalizer": 5.0 overall, 7 reviews, all 5-star. — [Shopify reviews](https://apps.shopify.com/print-app-1/reviews)
  - mmakerr.com (Canada, 2 Oct 2026): "nothing has the combination of functionalities and features that truly serve professional standards like Print.App"; "What took us three months to set up with the last app… took merely days"; complaint: "This app has a slightly steep learning curve". Also: "a lot of personalizer apps have very cumbersome workflows for backend users". — [Shopify reviews](https://apps.shopify.com/print-app-1/reviews)
  - Tea and Becky (US, 27 Apr 2026): "Finally got a customizer that works! I needed to spend time learning the app and tweaking what worked for my store, but it was well worth it." — [Shopify reviews](https://apps.shopify.com/print-app-1/reviews)
  - My Store (US, 25 Mar 2026): "The PA team is very responsive when we have questions or need help". — [Shopify reviews](https://apps.shopify.com/print-app-1/reviews)
  - ABagCo (US, 13 Mar 2026): "Allows infinite choices without overwhelming you. Incredibly easy to use."; "Support is more like having someone else do your work!" — [Shopify reviews](https://apps.shopify.com/print-app-1/reviews)
  - DTF-Market.com (Belgium, 1 Feb 2026): rating only, no text. — [Shopify reviews](https://apps.shopify.com/print-app-1/reviews)
  - HFX Vinyl & Craft Supplies (Canada, 26 Aug 2025): "Customers love how simple it is to use"; "the dev is really great to work with over on their discord channel." — [Shopify reviews](https://apps.shopify.com/print-app-1/reviews)
  - bannerlux (Germany, 12 May 2025): switched because "the old one had a hefty price tag"; "We had quite some problems because of our template used and the previous solutions implemented - every problem was resolved using their discord support"; "up with the competition in the feature department but unbeaten in the price department." — [Shopify reviews](https://apps.shopify.com/print-app-1/reviews)
- Print.App's second Shopify app, "Print Options & Live Pricing": 5.0 from 1 review (560 Print Co., US, 23 Oct 2026: "the support team was fantastic. They took the time to investigate"). — [Shopify reviews, Print Options](https://apps.shopify.com/print-product-options/reviews)
- WordPress.org plugin "Print.App" (v2.5.1, published 23 Mar 2023, 40+ active installs): 0 ratings, no reviews. — [WordPress.org plugin page](https://wordpress.org/plugins/printapp/)
- G2: the reviews page returned HTTP 403 to automated reading, so it was not read further. A search-engine summary said G2 shows 5.0 from 1 review; this is unverified. — [G2 Print.App reviews](https://www.g2.com/products/print-app/reviews)
- Capterra and Trustpilot: no Print.App listing found in search; the results were for other web-to-print products (Web to Print Shop, wp2print, PitchPrint). — [Capterra, Web to Print Shop (not Print.App)](https://www.capterra.com/p/158636/Web-to-Print-Shop/reviews/)
- No Reddit or forum threads about Print.App came up in search. — [Search results led only to the Shopify listing](https://apps.shopify.com/print-app-1)

### Inferences
- The review base is very small (8 Shopify reviews across two apps), all from merchants who chose to write one. It says little about how shoppers feel. Merchants mainly value support and the time saved in setup; the main friction is the learning curve for the merchant.
- Nothing in the reviews mentions Arabic, right-to-left text or Middle East use. The Arabic problems found in Key Question 4 are not covered by any review.

### Gaps
- No review from a shopper (end customer) was found anywhere.
- The G2 review was not read, because the site blocked automated reading.
- A search snippet said some Shopify locale pages list "36 Studios" as the developer, not Print.App ApS; this was not verified.
