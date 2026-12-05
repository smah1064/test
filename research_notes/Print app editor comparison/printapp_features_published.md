# Print.App product designer: features from its own published material (as of 5 Dec 2026)

Scope and method. Everything below comes from Print.App's own website (print.app), its documentation (print.app/docs, read through the raw Markdown copies the docs site publishes, e.g. `https://print.app/docs/configuration/layouts.md`; the cited page addresses below are the normal pages without `.md`, checked to load), its blog (the only changelog it publishes), its Shopify App Store listing and its WordPress.org plugin listing. Nothing was signed up for, no trial was started, no credits were spent, the company was not contacted. The live demos were not opened (another researcher covers them hands-on). No site blocked reading. An old BigCommerce app address from search results (`bigcommerce.co.uk/apps/printapp`) returned "404 Not Found" on 5 Dec 2026. Prices are converted at 1 USD = EGP 54.2.

Important background for every section: Print.App now runs two editors. The docs call them the "classic editor" and the "new (PrintFx) editor". The new one was rewritten "based on paperjs" ([blog, 10 Aug 2026](https://print.app/blog/introducing-print-options)). "Stores created since August 25, 2026 start on the new editor. Older stores turn it on in the dashboard under Settings → Designer → Switch to new Editor" ([blog, 26 Nov 2026](https://print.app/blog/smart-fields-and-barcodes)). Several features below exist only in the new editor; this is flagged where the source says so.

## 1. What is Print.App: company, platforms, plans and prices

### Takeaway
Print.App is a hosted (SaaS) web-to-print editor from a small Danish company, Print.App ApS. It plugs into six store platforms (Shopify, WooCommerce, Odoo, Shopware, PrestaShop, OpenCart) and any custom site through a JavaScript embed and a REST API. It has no subscription plans: the first 100 print-file downloads a month are free, then each costs $0.10 (EGP 5.42). There is no commission. AI templates and AI image effects are billed per use.

### Cited Findings
**Company**
- The legal name is Print.App ApS (the Shopify and WordPress listings name it as developer). The site footer gives "CVR: 45469808, 2300 København S, Danmark". The company says it is "GDPR", "EU hosted · DPA available" — [print.app/blog footer](https://print.app/blog); [Shopify listing](https://apps.shopify.com/print-app-1); [WordPress.org plugin](https://wordpress.org/plugins/printapp/)
- The home page claims "over a decade of experience building print software" — [print.app](https://print.app/)
- It is a SaaS with "dedicated servers for compute and storage". Picture and PDF files are stored on Amazon S3. Updates "reflect instantly on your site" — [Docs FAQs](https://print.app/docs/faqs)
- Its product family: the Editor; Filecheck (automated preflight of uploaded artwork); Print Options (a free price configurator); an MCP server for AI agents; a "Print Store" marketplace and a "Shopping Cart Framework" ("a Shopify for printers"), both marked "[launching soon]" — [Docs Introduction](https://print.app/docs/introduction)
- The blog author on every post is Isaac Coker — [Blog](https://print.app/blog)

**Platforms it plugs into**
- Six native store integrations. Shopify (from the Shopify App Store, "Online Store 2.0 themes"). WordPress/WooCommerce (WordPress 3.8+, WooCommerce 4.0+). PrestaShop (1.7.1+ and 8). OpenCart (3.x). Odoo (17 and 18, self-hosted and Odoo.sh, not Odoo Online). Shopware (6.6 and 6.7, not Shopware Cloud) — [Platform Features](https://print.app/docs/platforms/platform-features)
- Any other site: a JavaScript `PrintAppClient` embed (parameters such as `designId`, `designList`, `langCode`, `userData`; events such as `app:saved`). There is also a REST API v2 — [Editor configuration](https://print.app/docs/api-reference/editor/configuration); [print.app](https://print.app/)
- Wix and Squarespace are named only once: the FAQ says their files are downloaded from the Print.App dashboard's Projects page ("For other cart systems like Shopify, Wix and Squarespace…"). No Wix or Squarespace app or guide was found — [Docs FAQs](https://print.app/docs/faqs)
- BigCommerce and Magento: Print.App's own comparison lists "A wider platform list, including BigCommerce and Magento" among Zakeke's advantages, so Print.App does not support them. Etsy, Amazon, Walmart and Shoplazza are also not served — [Print.App vs Zakeke](https://print.app/compare/zakeke); [Print.App vs Customily](https://print.app/compare/customily)
- Shopify listing: "Print.App Product Personalizer", launched 6 Sep 2023. Rating 5.0 from 7 reviews. Listing language English. "Works with: Customer accounts, Mobile, Zapier". Category "Custom file upload" — [Shopify App Store](https://apps.shopify.com/print-app-1)
- WordPress plugin "Print.App": version 2.5.1, published 23 Mar 2023, last modified 3 Dec 2026, "40+" active installations — [WordPress.org](https://wordpress.org/plugins/printapp/)

**Prices (usage-based; no named plans)**
- Print file downloads (PDF, PNG, JPEG, TIFF): 100 a month free, then $0.10 each (EGP 5.42) — [Pricing](https://print.app/pricing)
- File storage (templates, projects, graphics, fonts, styles): 1 GB a month free, then $0.05 per 100 MB (EGP 2.71) — [Pricing](https://print.app/pricing)
- Designs and projects/orders: unlimited — [Pricing](https://print.app/pricing)
- Each project is counted once. Downloading it again, in another format, or for a re-order costs nothing more. A gang-sheet project counts once however many sheets it has. The free 100 renew each billing cycle — [Pricing](https://print.app/pricing)
- Template Studio (AI template designer): the first 5 kept designs are free, once per store (the allowance does not reset). After that each kept design is $0.25 (EGP 13.55), with 3 changes included. Drafts are free — [Pricing](https://print.app/pricing); [Template Studio pricing docs](https://print.app/docs/template-studio/pricing)
- AI Image Effects: $0.10 per processed image (EGP 5.42), with no free quota. They "vectorize uploaded images into clean vector art, or apply AI styles (cartoon, sketch, outline, watercolor, oil paint)" — [Pricing](https://print.app/pricing)
- "No per-order fee, no commission, and no percentage of revenue" — [Pricing](https://print.app/pricing)
- On Shopify, paid usage is billed as a Shopify usage charge in USD ("All charges are billed in USD") — [Pricing](https://print.app/pricing); [Shopify listing](https://apps.shopify.com/print-app-1)
- Print Options (the companion price configurator) is "free forever" on Shopify and WordPress — [blog, 10 Aug 2026](https://print.app/blog/introducing-print-options)
- Print.App's competitor figures ("published plans as of August 2026"). Zakeke: $69.90–$299.90 a month (EGP 3,788.58–16,254.58) plus 1.5–1.9% of each sale, and 10, 50 or 100 published products depending on plan. Customily: from $49 a month per platform (EGP 2,655.80) plus $1.00 per unique personalised item for the first 100, falling to $0.50, $0.25 and $0.10 — [Pricing](https://print.app/pricing); [Compare](https://print.app/compare)
- Print.App's worked example at 500 personalised items a month and a $25 average order: Print.App $40 (EGP 2,168); Customily $349 (EGP 18,915.80); Zakeke "Grow" $342.40 (EGP 18,558.08). It also claims dedicated Shopify gang-sheet apps take 3–5% of each sale — [Compare](https://print.app/compare)

### Inferences
- At ebda3's likely volumes the cost would be very small. For example, 300 orders a month would mean 200 paid downloads, about $20 (EGP 1,084), plus any AI effects. The price is not the barrier. The barriers are that it is a hosted editor in an iframe (`editor.print.app`) tied to a supported cart, and that ebda3 runs its own Node site, so it could only use the custom JS/API route.
- The competitor price figures are Print.App's own marketing claims (with links to the sources). Treat them as a vendor's comparison, not independent data.

### Gaps
- No public figure for the number of Print.App stores or users, apart from 40+ WordPress installs and 7 Shopify reviews.
- No separate "custom/API" price was found. The same usage pricing appears to apply everywhere.

## 2. Design modes: full editor vs simple personalise forms vs ready templates, and how a shop chooses

### Takeaway
A shop picks one of five "Layouts" for its whole store and can override it per design. The layouts are: the full Design Studio (tools on the left, or mirrored to the right), a "Product designer" for one-surface items, a guided "Steps" flow (one step per editable item), and "View & approve" (locked artwork with one Approve button). On top of that come four "Display Modes" (full window, dialog, inline, or "Mini" in place of the product photos). Any design with "Smart Text" fields also gets an automatic form panel.

### Cited Findings
- The Layout is set store-wide in Settings → Designer Settings and overridden per design in the Designer's Design panel. "When both are set, the design's own Layout wins." Layouts apply to customers only; the merchant always gets the full studio. Layouts need the new editor ("Stores still on the classic editor keep the Sidebar Position setting") — [Layouts](https://print.app/docs/configuration/layouts)
- **Default (Design Studio):** "the tool sidebar on the left, the page thumbnails and zoom at the bottom, and every panel your design allows: graphics, text, uploads, backgrounds, colors". **Sidebar right** mirrors it, described as "Useful when your product page or your customers' reading direction favors tools on the right" — [Layouts](https://print.app/docs/configuration/layouts)
- **Product designer:** "Made for products with a single print area: apparel, mugs, phone cases… a slim rail on the left, the options panel on the right… There is no page strip" — [Layouts](https://print.app/docs/configuration/layouts)
- **Steps:** "Every customizable object in your design becomes a numbered step across the top… the panel on the left shows only the controls for the current step: a text field, the font, size, and the color swatches you assigned. Customers never see the full studio; they fill in the steps, preview and save." Step names come from each object's Title and the order from its "Form Index". Swatches come from colour presets; a graphics preset lets the customer swap artwork; "Background" is the first step when background graphics exist. The page advises Steps for "a handful of distinct choices: a name, a message, a photo" and the Default layout's Form panel for dense forms — [Layouts](https://print.app/docs/configuration/layouts)
- The demo business card in Steps has nine steps: Background, Company, Tagline, Name, Position, Address, Phone, Website, Email — [Demos](https://print.app/demos)
- Steps "asks for dropdowns, tick boxes and colors one step at a time, and leaves out anything looked up or worked out" — [blog, 26 Nov 2026](https://print.app/blog/smart-fields-and-barcodes)
- **View & approve:** "For finished artwork that only needs the customer's approval… a single button to approve it. Nothing on the canvas can be selected, moved or edited." When a product has several designs, a "Templates" rail lets the customer pick one, view it and approve it — [Layouts](https://print.app/docs/configuration/layouts)
- **Form panel:** "Forms are automatically displayed in the Editor to your customers if you have one or more Smart Texts enabled" — [Smart Objects](https://print.app/docs/guides/designs/objects/smart)
- **Templates tab / several designs per product:** the embed takes a `designList` ("customers pick from a list of designs"). A "Template Filter" connector narrows the editor's Templates tab to the designs that fit the product-page choice (e.g. size); a "Design Selector" connector opens a different design per choice — [Editor configuration](https://print.app/docs/api-reference/editor/configuration); [Connectors](https://print.app/docs/configuration/connectors)
- **Display Modes:** Full Window (default; page scroll locked), Dialog (centred over the dimmed page, expandable to full window; marked "New" on the demos page), Inline (inside the page layout), Mini ("takes the place of your product image gallery… After the customer submits their design, the editor remains in place showing a preview"). Set store-wide or per design — [Display Modes](https://print.app/docs/configuration/display-modes); [Demos](https://print.app/demos)
- **Store switches:** "Force Customization will hide your Add to Cart button until the buyer creates a customization." "Add to Cart on Save" (per design) adds to cart as soon as the design is saved; the button reads "Preview & Add to Cart" — [Settings](https://print.app/docs/configuration/settings); [Design Settings](https://print.app/docs/guides/designs/design-settings)
- **Per-design start-up options:** a "Welcome Message" shown in a modal before editing, and a "Default Tab" (the first panel shown) — [Design Settings](https://print.app/docs/guides/designs/design-settings)
- The Gang Sheet Builder is a separate design type that opens "in place of the studio"; customers "get a packed, print-ready sheet without ever touching a canvas tool" — [Gang Sheet intro](https://print.app/docs/gangsheet/introduction)
- WooCommerce plugin 2.5.0 added "personalise after checkout", letting customers buy first and design later from their order page (no date given in the changelog; the plugin was last modified 3 Dec 2026) — [WordPress.org](https://wordpress.org/plugins/printapp/)

### Inferences
- The closest Print.App equivalent of a simple "personalise" form is the Steps layout or the Form panel driven by Smart Text fields. Ready templates come through View & approve, the Templates rail and the imported library. The choice is a per-design setting, not per customer.
- "Personalise after checkout" fits a prepay-only shop like ebda3: the customer pays first and designs afterwards, with no cash on delivery involved. It is documented only for WooCommerce.

### Gaps
- No documentation says whether the customer can switch layouts themselves (e.g. from Steps to the full studio). It appears to be the merchant's choice only.

## 3. Text tools

### Takeaway
Text can be expandable or wrapping and can be anchored top, middle or bottom. It can be curved (reversible), bulged or given perspective, and it takes solid or gradient fills. Fonts are uploaded in weights from 100 to 900 with italics, and fonts can be limited per object. Character limits, required fields, typed inputs and "Shrink to Fit" are documented. Text outlines are documented only in the gang-sheet builder. No documentation was found on Arabic/right-to-left text shaping, text shadows or spell check.

### Cited Findings
- Two text types: "Expandable Text – stretches the container as you type"; "Wrap Text – … wraps to the next line". A button toggles between them. Text "can also be anchored to the top, middle, or bottom of the canvas" — [Texts and Fonts](https://print.app/docs/guides/resources/text-and-fonts)
- Text styles: "Curve – text follows a curve which can also be reversed"; "Bulge – text bulges outwards or inwards"; "Perspective – the text gradually shrinks or expands from one side to the other" — [Texts and Fonts](https://print.app/docs/guides/resources/text-and-fonts)
- The Circular Tags demo is labelled "Text on a path" — [Demos](https://print.app/demos)
- Template Studio puts "curved text that follows round products" — [Template Studio](https://print.app/docs/template-studio/introduction)
- Fonts: "your domain has access to a collection of fonts and you can also upload your own custom fonts… from Thin to Black, Regular to Italic". The docs also say: "supports all standard fonts and of weights from 100 up to 900, as well as Italic variants" — [Texts and Fonts](https://print.app/docs/guides/resources/text-and-fonts); [About Designs](https://print.app/docs/guides/designs/about-designs)
- "Font Collections": merchants can create collections or import "from our professionally curated list, categorized by use-case and product intents" (Jan 2026). Google Fonts is not named anywhere in the material read — [blog, 20 Jan 2026](https://print.app/blog/jan-26-release)
- Fills: "Users can paint Text objects with colors or gradients and the system supports Spot, CMYK and RGB colors". Colours can be solid, linear gradient or radial gradient — [About Designs](https://print.app/docs/guides/designs/about-designs); [Colors](https://print.app/docs/guides/resources/colors/all-about-colors)
- Limits per object: "Max Text Count… limit the number of characters". Typed fields accept `max: n` — [Object Settings](https://print.app/docs/guides/designs/objects/settings); [Smart Objects](https://print.app/docs/guides/designs/objects/smart)
- "Shrink to Fit" (new editor): "the text box keeps its size; the font shrinks until each line fits, down to Min font size (half the starting size unless you change it)". When even that is too small, the panel says "Too long to fit, even at the minimum size" — [Data Sources](https://print.app/docs/guides/designs/data-sources)
- Per-object restrictions: a Font preset limits the fonts; a Text preset offers "a predefined set of text options" (e.g. job titles); a "Formatting Tools" preset limits controls ("for example… only Bold, Italic, and Color changes") — [Object Presets](https://print.app/docs/guides/designs/objects/presets)
- Store default text behaviour: the default text content, wrap or expandable, and "Auto place New Text" (on: text drops onto the canvas; off: the customer clicks where it should go) — [Settings](https://print.app/docs/configuration/settings)
- Case changes are available through formulas: `upper()`, `lower()`, `proper()`, `trim()` — [Data Sources](https://print.app/docs/guides/designs/data-sources)
- Gang-sheet "Add Text" popup: font tiles "previewed in each face", bold/italic, alignment, printed height, colour, and "optionally an Outline with its width and colour… The outline is a true keyline behind the letters". The text is placed as vector glyphs — [Gang sheet design tools](https://print.app/docs/gangsheet/design-tools)
- Template Studio checks drafts for "text size and contrast, alignment, the safe area, overlapping text" (merchant side) — [Template Studio](https://print.app/docs/template-studio/introduction)
- Languages: Arabic, Hebrew, Farsi, Urdu and Pashto are in the list of interface languages. Interface translation is by "AWS translation service" — [Supported Languages](https://print.app/docs/configuration/specifications/language)
- The only right-to-left mention found is the 3D booklet scene: "Binding: … Right edge for right-to-left reading" — [3D Scenes](https://print.app/docs/guides/designs/3d-scenes)

### Inferences
- Interface translation into Arabic exists, but no page states that Arabic letters join correctly or that bidirectional text works on the canvas or in the PDF. For an Arabic-first shop this is the biggest unknown. The hands-on demo test should check it, e.g. by typing Arabic in the business-card demo.

### Gaps
- No documentation found on: right-to-left/Arabic text shaping on the canvas; text shadow; text outline/stroke in the main editor (only in the gang-sheet builder); letter spacing or line height controls; spell check; emoji. A web search for Print.App with Arabic/right-to-left text returned nothing relevant.
- Google Fonts integration is not mentioned. "Font collections" are Print.App's own curated imports.

## 4. Images: upload sources, edits, masks, background removal, quality checks, AI, libraries, colour limits

### Takeaway
Customers upload from their device. iPhone HEIC photos and WebP are converted in the browser. They can use one-click AI background remove, blur or greyscale, AI style effects (cartoon, sketch, outline, painted, and a vectorise option), shape frames (clipping masks) and blend modes. A DPI warning appears below the design's threshold. A large built-in graphics and stock library is searchable by what each picture shows, and since Nov 2026 Pixabay is searchable too. No cloud or social upload sources (Google Drive, Instagram, etc.) or phone-QR upload are documented. There is no AI text-to-image generator for shoppers.

### Cited Findings
**Upload**
- Accepted uploads: PNG, JPEG, JFIF, WebP ("Converted to PNG as it uploads"), HEIC/HEIF ("Converted to JPEG… or to PNG if the photo has transparency"), SVG (v1.1 or lower), PDF ("pages are placed in the output from the original files"), AI ("just like PDF"), CSV (data) — [Supported File Types](https://print.app/docs/configuration/specifications/files)
- HEIC is converted in the customer's browser, keeping orientation. Display P3 colour is converted to sRGB. "Photos over 50 megapixels are scaled down to 50 (16.7 on phones)." An unreadable HEIC shows a message asking the customer to save it as JPEG — [Graphics and File Uploads](https://print.app/docs/guides/resources/graphics); [Docs FAQs](https://print.app/docs/faqs)
- An uploaded PDF graphic "cannot be edited on the canvas, it can only be transformed (resized, scaled or rotated)". Multi-page PDFs appear as a collection of pages — [Graphics and File Uploads](https://print.app/docs/guides/resources/graphics)
- Webhooks ("Project Created" and "File Uploaded") can send files to Dropbox, Box, OneDrive or Google Drive through Zapier or Make. This is merchant-side output, not a customer upload source — [Settings](https://print.app/docs/configuration/settings); [Docs FAQs](https://print.app/docs/faqs)

**Edits and effects**
- "Stylize / Remove Background": "With a single click, users can Remove, Greyscale or Blur image backgrounds… This is an AI feature" — [Remove Background](https://print.app/features/background)
- "AI Image Styles": "a one-click feature that uses AI to transform a canvas photo into Outlines, Sketch, Cartoon or Painted styles", enabled in the Graphics admin section (Jan 2026) — [blog, 20 Jan 2026](https://print.app/blog/jan-26-release)
- The pricing page lists AI Image Effects as "Vectorize uploaded images… or apply AI styles (cartoon, sketch, outline, watercolor, oil paint)" at $0.10 an image — [Pricing](https://print.app/pricing)
- The home page lists "Photo filters, quantity selector, photo collage, clipping masks, and background removal" and "apply one ICC profile to all uploaded photos for a product" (from a summary of the home page; no separate filter documentation was found) — [print.app](https://print.app/)
- Clipping masks: any simple single-path shape (from the Simple Shapes library or an uploaded shape) can be set as a mask. The customer clicks the button or thumbnail on the shape to upload a photo into it. A "Select Group" toggle moves either the frame or the photo. "Fit Photo inside Frame" resizes the photo to the shape — [Clipping Masks](https://print.app/docs/guides/designs/objects/clipping-masks)
- A Graphics preset "curates the images that can be inserted into a Clipping Mask" — [Object Presets](https://print.app/docs/guides/designs/objects/presets)
- Blend modes per object: "Multiply, Screen, Overlay etc." — [Object Settings](https://print.app/docs/guides/designs/objects/settings)
- Gang-sheet "Edit Image": "Crop as a rectangle or a circle by dragging the frame's corners; Brightness and Contrast… Reset… Apply". Edits are non-destructive ("Edits always start again from the original upload"). A "Halftone" switch screens the piece. "Mirror" flips it for face-down transfers — [Gang sheet design tools](https://print.app/docs/gangsheet/design-tools); [Gang sheet customer flow](https://print.app/docs/gangsheet/customer-flow)
- "Make Pattern" turns any image or shape into a repeating pattern, with spacing, zoom, rotation and odd/even offset. It can be shown to customers and saved as presets — [Patterns](https://print.app/docs/guides/designs/objects/patterns)
- Logo Pattern Builder: the customer uploads one logo and picks a preset layout. It removes the background automatically, has a DPI floor ("Images lower than 250px are rejected") and supports "Single Color Tinting" from the store's palette — [blog, 17 Mar 2026](https://print.app/blog/mar-17-release); [Logo Pattern Builder](https://print.app/docs/guides/designs/modules/pattern)

**Resolution checks**
- "DPI Check… shows a warning message to customers if they add an image into the Editor that is below the Design's set DPI threshold" (per design) — [Design Settings](https://print.app/docs/guides/designs/design-settings)
- Gang sheet: each raster design "shows its resolution at the current size, in green when it passes and red when it does not". It is "listed in the summary with the largest size that passes". "Low DPI blocks checkout" is optional. "Sharpen low-resolution uploads" uses AI to raise an image up to the floor (if it is no worse than a quarter of the floor), free of charge. A new upload "lands at the largest size that meets the DPI floor" — [Gang sheet customer flow](https://print.app/docs/gangsheet/customer-flow); [Gang sheet FAQs](https://print.app/docs/gangsheet/faqs)
- The Shopify listing claims a "DPI check on every upload: warn below your floor, or block checkout entirely" — [Shopify App Store](https://apps.shopify.com/print-app-1)

**Libraries and AI**
- The graphics library has "160 collections" (Oct 2026): 216 icons in four styles (line, solid, rounded, duotone), six stock-photo kits (94 photos), "Through the Year" month scenes, and a redesigned "Import from Library" — [blog, 26 Oct 2026](https://print.app/blog/meet-template-studio)
- Christmas 2026: 94 ready-made designs in six collections and "more than 360 Christmas graphics". Kits added with "Add to Pictures" stay linked, so new elements reach customers automatically — [blog, 19 Oct 2026](https://print.app/blog/christmas-2026)
- Graphics search in the editor: "Search understands what a graphic shows, not just its file name, and it covers backgrounds too". Customers get it if the merchant turns it on (store-wide or per design), choosing whether it searches the Print.App library, the shop's own graphics, or both — [blog, 19 Oct 2026](https://print.app/blog/christmas-2026)
- Pixabay (Nov 2026): "Turn on Stock images and the search adds a Pixabay button with free photos and illustrations from pixabay.com, for you and for your customers. When someone places one, it's copied into your files at its full original size". The licence note says "Pixabay doesn't allow selling an image on its own… as a print or product" — [blog, 16 Nov 2026](https://print.app/blog/whats-new-for-2027)
- SVG graphics can be recoloured "using the color panel and selecting the fill index you want changed" — [Graphics and File Uploads](https://print.app/docs/guides/resources/graphics)
- Template Studio is merchant-side and "not an image generator… What it makes is a real Print.App design" — [Template Studio](https://print.app/docs/template-studio/introduction)

**Colour limits**
- "Resource Profiles" include or exclude fonts, colours and graphics per design. "Presets" limit colours, fonts, graphics and tools per object. "Chain Color" changes all items sharing a colour when one changes. "Lock Background" hides the Background tab — [Assign resources](https://print.app/docs/guides/designs/assign-resources); [Object Presets](https://print.app/docs/guides/designs/objects/presets); [Design Settings](https://print.app/docs/guides/designs/design-settings)

### Inferences
- The shopper-facing image ideas most worth copying are: (a) the green/red resolution badge with a "largest size that still prints well" suggestion; (b) in-browser HEIC conversion; (c) one-click background remove, blur and greyscale; (d) non-destructive circle and rectangle crop; (e) photo frames (masks) with a "fit photo" option; (f) graphics search that finds a picture by what it shows. Most of these are image tools, not new products, so they fit an existing Fabric.js editor.
- Print.App's AI effects are a paid per-image service ($0.10). A similar ebda3 feature would carry a real running cost per use.

### Gaps
- No documentation found for: uploading from Google Drive, Dropbox, Instagram, Facebook or Google Photos; QR-code upload from a phone; AI text-to-image generation for shoppers; general photo filters in the main editor (only mentioned on the home page); colour-count limits for screen printing.

## 5. Templates and smart elements

### Takeaway
Print.App's main strength is "templates with rules". Every design has four layers (underlay, background, canvas, overlay). Each object has its own lock switches. Fields are built into the text itself (`{Name}`) and become a form. Since Nov 2026 the new editor adds spreadsheet lookups, formulas, show-when rules, barcodes and QR codes built from fields. There are modules for stickers (traced cut lines, 11 shapes, packs), variable page counts, calendars, mail merge (up to 250 rows) and bulk photos.

### Cited Findings
**Design structure and locks**
- There are four default layers, bottom to top. "Underlay" holds a product picture (e.g. a T-shirt) that is not printed. "Background" is editable by the customer. "Canvas" holds the customer's objects. "Overlay" is a transparent top image whose printing can be switched on or off. The canvas can be clipped to a custom shape. Bleed, Trim, Margin and Fold lines can be set — [About Designs](https://print.app/docs/guides/designs/about-designs)
- Per-object settings: Lock Transform, Lock Selection, Lock Delete. "Hide from client" (printed but not shown). "Reference" (a placeholder left out of the PDF). "Hint" (a tip shown when the customer hovers). Form Index. Max Text Count. Chain Colors. Blend Modes. PDF Layers. Overprint fill/stroke/mode. CMYK value. Spot name. "Fill entire Page" — [Object Settings](https://print.app/docs/guides/designs/objects/settings)
- Templates made by Template Studio keep decoration locked: "Decoration is locked so a customer cannot knock it out of place" — [Template Studio](https://print.app/docs/template-studio/introduction)

**Fields, forms and data**
- Smart Text syntax: `{Name:Jane Doe}` (title and default); `!` marks a required field; `*` prints the title too; `::` prints a colon. Multi-line fields are supported. Typed fields: `{!Email | type: email}`, `{Size | type: select, options: S; M; L; XL, default: M}`, `{Notes | multiline, lines: 4, max: 200}`. Email, tel and number fields bring up "the right on-screen keyboard on mobile" — [Smart Objects](https://print.app/docs/guides/designs/objects/smart)
- Data Sources (new editor): CSV "Tables" (limits "5,000 rows, 50 columns, and 350 KB"). "Fields" get their value in one of four ways: the customer enters it (Text, Email, Phone, Link, Number, Money, Percentage, Date, Yes/No), the customer picks it from a list or table column, it is looked up in a table, or it is worked out by a formula. There are also picture fields and colour fields. "Rules" show an item "Only when…" a field is, isn't, is empty or is ticked; a hidden item is left out of the preview and the print file — [Data Sources](https://print.app/docs/guides/designs/data-sources)
- Formula functions listed include `lookup`, `if`, `date_add`, `format_date`, `format_currency`, `format_phone`, `ean13_check`, `gs1_link`, `mecard`, `vcard`, `wifi`, `url_with_utm` and `match` (pick a picture or colour named like the value, e.g. "Blueberry picks blueberry.png") — [Data Sources](https://print.app/docs/guides/designs/data-sources); [blog, 26 Nov 2026](https://print.app/blog/smart-fields-and-barcodes)
- Design variations: "Underlay Colors" (garment colours, with optional tint), "Canvas Size" (preset or custom sizes; "Calculate with area" sends width × height to the price) and "CSV Datasource" (one variant per row) — [About Designs](https://print.app/docs/guides/designs/about-designs); [Canvas Size variation](https://print.app/docs/guides/designs/variations/variation-canvassize)

**Codes**
- QR code: from the top bar. Its value is static text or built from text objects (`https://{website}`). "Compose from other objects" decides whether the customer sees a separate field for it — [QRCode](https://print.app/docs/guides/designs/objects/qrcode)
- QR codes from formulas: `mecard([Name], [Phone], [Email])` (a contact the phone offers to save), `wifi([Network], [Password])`, `gs1_link()`, `url_with_utm()` — [blog, 26 Nov 2026](https://print.app/blog/smart-fields-and-barcodes)
- Barcodes (Nov 2026): EAN-13, EAN-8, UPC-A, UPC-E, ITF-14, GS1-128, Code 128, Code 39, DataMatrix, GS1 DataMatrix, PDF417, USPS Intelligent Mail, all as vectors. "A number one digit short gets its check digit worked out, and a wrong one is refused, with the reason, in the form" — [blog, 26 Nov 2026](https://print.app/blog/smart-fields-and-barcodes); [Barcodes](https://print.app/features/barcodes)

**Modules**
- Stickers Generator: the cut line is traced around the artwork at a margin, or follows a picked shape: free-form, circle, square, rectangle, triangle, star, hexagon, diamond, ellipse/oval, heart, arrow. The artwork is auto-fitted inside the shape ("Nothing is cropped"; "Each fit is one undo step"). Packs come as one sticker, a fixed pack or "customer chooses". The cut line is a named spot colour (`cutcontour`) set to overprint. Shapes, packs and "Cut outer edge only" are new-editor only — [Stickers Generator](https://print.app/docs/guides/designs/modules/stickers); [Custom Sticker Designer](https://print.app/usecase/custom-stickers)
- Page Selector / Page Loader: customers add pages from a pool of page templates, with a maximum page cap, page swap, "Start Blank" and required pages. Used for funeral programmes, menus and booklets — [Page Selector](https://print.app/docs/guides/designs/modules/page-selector); [Page Loader](https://print.app/features/page-loader)
- Calendar: months generated automatically in Grid, Strip or List layouts, with year and first day of the week, custom day names, shaded weekends, lines, an optional "Show Year selector" for customers, and "Show Events" (birthdays, holidays printed on dates). Most styling is new-editor only — [Calendar](https://print.app/docs/guides/designs/modules/calendar)
- Mail Merge: "List" mode (one row per copy, typed, pasted from Excel/Sheets or imported from CSV; "Lists are limited to 250 rows per order"; required fields checked per row; the canvas shows the selected row). "Range Mode" numbers items with `##` (e.g. marathon bibs) — [Mail Merge](https://print.app/docs/guides/designs/modules/mail-merge)
- Photo Print Module: customers drag photos onto pre-made page sets (photo books, albums, art prints), with min/max set counts and an option to "Start with Upload Panel" — [Photo Print Module](https://print.app/docs/guides/designs/modules/photos-module)
- Multi-side products: one page per print location ("Front", "Back", "Left Sleeve"), as advised in the garment guide — [Garment Printing](https://print.app/docs/guides/solutions/garment-printing)

**Ready content**
- Import Designs: 94 Christmas designs (Oct 2026). 2027 calendar collections in wall, desk, year-poster, planner and magnet formats, with "No public holidays… so the calendars work in any country" — [blog, 19 Oct 2026](https://print.app/blog/christmas-2026); [blog, 16 Nov 2026](https://print.app/blog/whats-new-for-2027)
- Template Studio (merchant AI) covers 13 product types in fixed sizes, e.g. business cards, invitations, gift tags, mug and tumbler wraps, labels, apparel fronts, banners. It uses "twelve tested font pairings" and "cannot use my fonts" yet. It cannot add foil, spot UV or white ink — [Template Studio](https://print.app/docs/template-studio/introduction); [Template Studio FAQs](https://print.app/docs/template-studio/faqs)

### Inferences
- ebda3 could copy several patterns without new products: inline `{Field}` text with required and typed fields, the per-object lock switches, the hover "Hint" tips, "Shrink to Fit" for long names, the picture frame chosen by a field (e.g. a theme picks its artwork), and mail merge as a list (e.g. one party invitation or sticker per guest name, priced by rows).
- The sticker module (traced cut line, shapes, packs tied to the quantity) maps directly onto sticker and label products sent to a printer, since the cut line arrives in the file.

### Gaps
- No table element (rows and columns) is documented.
- Arbitrary shape drawing beyond the "Simple Shapes" library and uploaded SVGs is not documented.

## 6. Preview: 2D mock-ups, 3D, live product preview, AR

### Takeaway
2D mock-ups come from the underlay/overlay layers and live garment-colour switching. Since Oct 2026 there is a real 3D preview: the merchant's own GLB or OBJ model (mugs and bottles wrapped as cylinders, apparel), plus folding leaflets, page-turning booklets and flippable cards. The 3D view also replaces the product-page gallery after saving. In-browser soft colour proofing shows CMYK print colours. AR and virtual try-on are explicitly not offered.

### Cited Findings
- 3D Scenes come in four kinds: "3D product" (mugs, bottles, apparel "from your own GLB or OBJ model", up to 60 MB; mappings Auto, "Wrap (cylinder)", Flat or "Model's own UVs"; finish Gloss, Silk, Matte or Uncoated), "Folded leaflet" (half, tri, Z and gate folds; "How open" settings), "Booklet" (page-turning by click, drag or arrow keys; left, right or top binding) and "Flat sheet" (rounded corners, painted edges; click to flip) — [3D Scenes](https://print.app/docs/guides/designs/3d-scenes)
- Ready-made "Web Store" scenes exist for the folds, booklet, wall calendar, flyer, postcard, business card and square card. A 3D product always starts from the merchant's own model — [3D Scenes](https://print.app/docs/guides/designs/3d-scenes)
- In the editor: "When the customer clicks Preview… A 3D / Pages switch… The 3D view and the editor's pages stay together". After saving, "the product's image gallery shows it on the product". Camera views appear as buttons. If the browser can't show 3D, flat pages are shown instead — [3D Scenes](https://print.app/docs/guides/designs/3d-scenes); [3D Preview](https://print.app/features/3d-preview)
- "Sides you supply": a side the customer doesn't design (e.g. a fixed card back) can be a colour or an image in the 3D view only — [3D Scenes](https://print.app/docs/guides/designs/3d-scenes)
- Underlay colour styles: "Customers can preview your design on multiple apparel colors using a floating color panel". The underlay is tinted, or uploaded per colour, and can be linked to the product page and price — [Underlay](https://print.app/features/underlay)
- "The customer's design previews replace the product images once they save" on all six platforms. Previews also appear in the cart — [Platform Features](https://print.app/docs/platforms/platform-features)
- Soft Color Proofing: "Preview how design colors will appear in print using ICC profiles and LittleCMS – right in the browser". It needs a CMYK ICC profile on the design and is switched on per design or store-wide (Mar 2026) — [Color Proofing](https://print.app/features/color-proofing); [Soft Color Proofing docs](https://print.app/docs/guides/projects/color-proofing); [blog, 17 Mar 2026](https://print.app/blog/mar-17-release)
- AR: "3D product configuration, AR preview and virtual try-on, none of which Print.App offers today" — [Print.App vs Zakeke](https://print.app/compare/zakeke)

### Inferences
- A "wrap (cylinder)" mug preview from a GLB model and a "flip the card" flat-sheet preview are the 3D ideas most relevant to ebda3's mugs, cups and cards. Print.App shows the 3D render in the product gallery after saving, which makes the product page itself feel personalised.

### Gaps
- No documentation says whether the 3D preview is available while editing (live) or only on Preview. The docs describe it on Preview and after saving.

## 7. Print output

### Takeaway
Print output is Print.App's main selling point. It produces vector PDF (up to PDF 2.0 and PDF/X), PNG with transparency, JPEG and TIFF. Reusable "PDF Output Profiles" set the colour conversion (27 built-in ICC profiles), spot colours, crop and fold marks, die-cut lines in a named spot colour, image downsampling and font embedding. Bleed, safe and fold lines are set per page. DPI warnings protect quality. Uploaded customer artwork can be preflighted by the separate Filecheck product.

### Cited Findings
- Download formats: PDF ("Rich, full vector PDF file"), PNG (with transparency), JPEG, TIFF — [Supported File Types](https://print.app/docs/configuration/specifications/files)
- The apparel page instead lists "High-resolution PDF, SVG (Vector), and Transparent PNG". This conflicts with the docs' list, which has no SVG download — [Apparel](https://print.app/usecase/apparel); contradicted by [Supported File Types](https://print.app/docs/configuration/specifications/files)
- PDF Output Profiles (Dec 2025): Compatibility options "PDF 1.4, 1.5.. all the way to the latest version 2.0 and standards like PDF/A-3a, PDF/UA-1 and PDF/X-5n". Further settings: Color Profile; Embed ICC (output intent); Render Spot Colors; Render Invisible Layers; Render Marks (crop and fold); "Render Dieline" (cut outline as an overprinting named spot colour, e.g. `CutContour`, `Thru-cut`, `Kiss-cut`); Downsample Images (72–600 DPI); JPEG quality; rendering intent; embed, subset or flatten fonts; password — [PDF Output Profiles](https://print.app/docs/guides/projects/pdf-output-profiles); [blog, 15 Dec 2025](https://print.app/blog/pdf-output-profiles)
- Image processing uses Sharp/libvips, and the PDF is assembled with PDFLib. The blog adds: "we do NOT upscale images yet" (Dec 2025) — [blog, 15 Dec 2025](https://print.app/blog/pdf-output-profiles)
- "27 ICC profiles covering ISO Coated, PSO, GRACoL, SWOP, FOGRA and Japan Color", with RGB→CMYK conversion at render time — [Web-to-Print](https://print.app/web-to-print); [ICC Profiles docs](https://print.app/docs/guides/resources/colors/ICC-Profiles)
- Pantone and HKS spot colours can be imported. Any colour can carry an explicit CMYK override named as a SPOT COLOR. Objects have overprint fill, stroke and mode, and can be assigned to PDF layers — [Colors](https://print.app/docs/guides/resources/colors/all-about-colors); [Object Settings](https://print.app/docs/guides/designs/objects/settings); [Advanced Color Systems](https://print.app/features/colors)
- Page Boundary sets Bleed, Trim box and Margin lines (one, two or four values). Fold lines can be added in any number. The colours of the bleed, margin, trim, fold and border lines, and the guide messages that explain them to customers, are configurable — [Pages](https://print.app/docs/guides/designs/design-pages); [Settings](https://print.app/docs/configuration/settings)
- "Render Crop Marks" applies to the PDF and to raster downloads. The PDF version and colour profile can be set per design — [Design Settings](https://print.app/docs/guides/designs/design-settings)
- Imposition rules: "Join a design's pages into spreads, or place them on a fixed sheet, in its print PDF" — [Docs index (llms.txt)](https://print.app/docs/llms.txt)
- Gang sheets: "a print-ready PDF or PNG with a transparent background", "300 dpi", sized to the film width and billed length — [Gang Sheet intro](https://print.app/docs/gangsheet/introduction)
- On each order the merchant gets "a project detail with option to load and edit the project, a PDF file of the order and screenshot of what the client has designed as a proof", plus optional high-resolution PNGs — [Docs FAQs](https://print.app/docs/faqs)
- Webhooks fire on "Project Created" and "File Uploaded", for automation through Zapier or Make — [Settings](https://print.app/docs/configuration/settings)
- Filecheck: "Files are checked and fixed at upload (bleed, color profiles, resolution and fonts), with soft-proofing for approval" (a separate product) — [Docs Introduction](https://print.app/docs/introduction)
- White ink, foil and spot UV: Template Studio "Not yet" (it substitutes ordinary ink). No white-ink layer feature for the main editor is documented — [Template Studio FAQs](https://print.app/docs/template-studio/faqs)

### Inferences
- Print.App sends a press-ready file per order, which matches ebda3's model of sending every job to an outside printer or workshop. The parts most transferable are per-product output settings (bleed, crop marks, a cut line as a named spot colour, CMYK profile) stored once and applied automatically.

### Gaps
- No dedicated white-ink (underbase) feature is documented. Spot colours and PDF layers could be used for it, but no page says so.
- No customer-facing "pre-flight report" in the editor is documented beyond DPI warnings. Filecheck covers uploaded print-ready files.

## 8. Shopper experience

### Takeaway
Guests can design and order on every platform. "Save for Later", "Resume Design", a "My saved designs" account page and one-click "Duplicate Design for Re-order" exist on Shopify, WordPress and Odoo. Saving for later asks a guest to log in. Other documented parts: a Share and Download area in the top bar, auto-save, keyboard shortcuts, light/dark theme, welcome messages, hover hints and a phone layout with bottom sheets. The interface is machine-translated into about 75 languages. No documentation was found on undo/redo buttons, accessibility, shopper live chat or speed figures.

### Cited Findings
- "Save for Later… for guests, asks them to log in or create an account. After logging in they return to the product page with their design attached". "Resume Design" reopens a saved design exactly where the customer stopped. "Duplicate Design for Re-order… The original stays untouched". "Designs a guest orders at checkout are attached to the customer record of the order automatically" — [Saved Designs & Re-orders](https://print.app/docs/platforms/shopify/saved-designs)
- Availability: saved designs and re-order on Shopify (classic and new accounts), WordPress ("My Account page") and Odoo ("Portal 'My Designs' page"), but not PrestaShop, OpenCart or Shopware. "Guest customers can design and order without an account" everywhere — [Platform Features](https://print.app/docs/platforms/platform-features)
- Reasoning given for the feature: "A customer spends twenty minutes getting a wedding invite right, gets interrupted, and closes the tab — and until now, on Shopify, that work was gone" (25 Aug 2026) — [blog, 25 Aug 2026](https://print.app/blog/shopify-saved-designs)
- Not yet on any platform: editing a design from the cart page; order status sent back to the store; multi-currency pricing inside the editor — [Platform Features](https://print.app/docs/platforms/platform-features)
- Top bar: "the Preview button in a distinct action color. And to the left of it, customers can execute other primary actions like download projects, share and save for later." "PDF Download" (the customer downloads the PDF in the editor) is a per-design option — [Design Editor](https://print.app/docs/configuration/editor/editor); [Design Settings](https://print.app/docs/guides/designs/design-settings)
- Auto-save: "The Projects sub-section is where you can set the lifetime of customer-created projects as well as enable auto-save feature on the Designer" — [Settings](https://print.app/docs/configuration/settings)
- Keyboard and canvas: "Pan… holding down the spacebar"; mouse-wheel zoom; "Shift + C re-centers"; "W trim canvas"; "G grid"; "S snapping". "A help menu on the sidebar lists keyboard shortcuts and… preferences like the editor theme". Themes are Light, Dark or System. The Layers menu and page strip (add, drag to sort, remove) sit under the stage — [Design Editor](https://print.app/docs/configuration/editor/editor); [Settings](https://print.app/docs/configuration/settings)
- Undo exists implicitly ("Each fit is one undo step" in the sticker module), but no page documents undo/redo buttons or history — [Stickers Generator](https://print.app/docs/guides/designs/modules/stickers)
- Mobile: "It loads and performs same as desktop mode with UI windows minimized… When an action is activated, like add Picture, the picture panel pops up and auto hides". Layouts turn their sidebar "into a bottom sheet the customer swipes up". The Dialog mode "On phones… opens full window". The demos note "On a phone the editor opens full screen in a new tab" — [Docs FAQs](https://print.app/docs/faqs); [Layouts](https://print.app/docs/configuration/layouts); [Demos](https://print.app/demos)
- The apparel page claims: "60% of custom apparel is designed on phones. Our editor is fully responsive and touch-friendly" (no source given for the 60%) — [Apparel](https://print.app/usecase/apparel)
- Languages: the interface follows the store's language automatically and can be overridden per string by the merchant ("Custom Language Translations"). The docs disagree on the count: "over 70" (FAQ, WordPress listing) vs "over 80" (Settings). The table lists 75 languages, including Arabic — [Docs FAQs](https://print.app/docs/faqs); [Settings](https://print.app/docs/configuration/settings); [Supported Languages](https://print.app/docs/configuration/specifications/language)
- Shopify listing language: English only — [Shopify App Store](https://apps.shopify.com/print-app-1)
- Help and onboarding for shoppers: a per-design "Welcome Message" modal, per-object "Hint" (shown when the customer hovers), guide-line messages explaining bleed, margin and trim, and a Help panel — [Design Settings](https://print.app/docs/guides/designs/design-settings); [Object Settings](https://print.app/docs/guides/designs/objects/settings); [Settings](https://print.app/docs/configuration/settings)
- Approval and proof: the View & approve layout (one Approve button). Order emails on WordPress include "First three previews, optional PDF link for the customer" — [Layouts](https://print.app/docs/configuration/layouts); [Platform Features](https://print.app/docs/platforms/platform-features)
- The product-page buttons read "Personalise Design", "Resume Design", "Upload your Artwork" and "Clear Design", and can be renamed per language — [Settings](https://print.app/docs/configuration/settings)
- The "AI Support" assistant (⌘K / Ctrl+K, with "Talk to a person" handoff) is in the merchant admin, not the shopper editor — [blog, 19 Oct 2026](https://print.app/blog/christmas-2026)

### Inferences
- The shopper features most likely to lift ebda3 orders are save-and-resume (no lost work), one-click re-order from a past design, the guest-design-attaches-to-the-order behaviour, hover hints on locked items, and the Steps flow on phones.
- Print.App's interface languages are machine-translated (AWS) and merchants are told to fix wording themselves. ebda3's hand-written Arabic-first interface is likely a quality advantage, but this is not verifiable from Print.App's material.

### Gaps
- Not documented: undo/redo controls, accessibility (keyboard-only use, screen readers; the only mention is the PDF/UA-1 output option), live chat for shoppers, load-time or speed figures (only "Serverless Platform" claims), and what the "share" button produces (a public link or otherwise).

## 9. Merchant tools

### Takeaway
Merchants get a web dashboard (admin.print.app) for designs, projects (orders), graphics, fonts, colours and 3D scenes, with daily usage metrics. Pricing by design is done through "connectors" that pass values between the editor and the product page: size, page count, printed sides, sticker count, colour. The free Print Options configurator handles formula, area and per-page pricing. Automation includes webhooks, Zapier, a REST API and an MCP server for AI agents. No shopper analytics are documented.

### Cited Findings
- Dashboard sections named across the docs: Designs, Projects, Graphics, Colors, Fonts, 3D Scenes, Products (design-to-product mapping), Settings, Secret keys. "You can transparently view all your daily metrics on the Dashboard" — [Pricing](https://print.app/pricing); [3D Scenes](https://print.app/docs/guides/designs/3d-scenes); [Docs index](https://print.app/docs/llms.txt)
- Connectors: "Page Width & Height" (canvas size from or to product-page fields, for pricing), "Text Value", "Page Count" (priced by the page), "Printed Sides" ("a T-shirt with front, back and two sleeves reports 1 while only the front is designed, and 2 the moment something is placed on the back"; locked template graphics don't count), "Page Index" (e.g. hide the back for single-sided), "Page Clone", "Design Selector", "Template Filter", "Underlay Color", "Sticker Shape" — [Connectors](https://print.app/docs/configuration/connectors)
- Canvas-size variations can send width × height ("Calculate with area") to the price calculator. Underlay colour can drive pricing — [Canvas Size variation](https://print.app/docs/guides/designs/variations/variation-canvassize); [Underlay](https://print.app/features/underlay)
- Print Options (Aug 2026, free): "Live prices, verified server-side"; "Quantity breaks, per-page and per-area rates… setup fees and minimum orders"; conditional options; artwork upload (files auto-delete after 30 days); Shopify and WordPress only — [blog, 10 Aug 2026](https://print.app/blog/introducing-print-options); [Platform Features](https://print.app/docs/platforms/platform-features)
- Order handling: orders sync to Print.App with the buyer attached (timing varies by platform). Print files are downloaded from the store's order page or the Print.App Projects page. On the WordPress plugin, "Send to Lulu" handles printing and shipping through Lulu — [Platform Features](https://print.app/docs/platforms/platform-features); [WordPress.org](https://wordpress.org/plugins/printapp/)
- Merchants can verify a project server-side before fulfilling, because the `app:saved` event "comes from the customer's browser" — [Editor configuration](https://print.app/docs/api-reference/editor/configuration)
- Store customisation: custom JavaScript and CSS inputs, the button text, the sidebar colour, and line colours — [Settings](https://print.app/docs/configuration/settings)
- MCP server (Nov 2026): "Connect ChatGPT, Claude, Cursor, Codex or your own agent" to build templates, manage graphics, fonts and palettes, assign designs to products, and make test links — [blog, 16 Nov 2026](https://print.app/blog/whats-new-for-2027); [MCP Server](https://print.app/features/mcp)
- Zapier integration "in Public Invite" (Mar 2026) — [blog, 17 Mar 2026](https://print.app/blog/mar-17-release)
- AI Support in the admin (⌘K) answers questions and "can handle simple tasks for you, like linking your product sizes to a design" (Oct 2026) — [blog, 19 Oct 2026](https://print.app/blog/christmas-2026)

### Inferences
- The "Printed Sides" idea (the price rises only when the customer actually puts something on a second side) is a clean, shopper-friendly pricing rule ebda3 could copy for two-sided T-shirts, tote bags or cards.

### Gaps
- No analytics about shoppers (e.g. editor abandonment, popular templates, conversion) are documented. The only metrics mentioned are daily usage metrics.
- No per-element pricing (e.g. a charge per added photo or text) is documented. Pricing is per size, page, side, colour or option.

## 10. Recent additions, 2025–2026 (from the blog, the only changelog)

### Takeaway
2026 was a big year for Print.App. In order: PDF Output Profiles, AI image styles, the sticker module, soft proofing and the logo pattern builder, the free Print Options configurator, Odoo and Shopware integrations, a rewritten editor (PrintFx, on paper.js), Shopify saved designs and re-order, 3D preview, graphics search, the gang-sheet builder, the AI Template Studio, an MCP server, Pixabay stock images, and (26 Nov 2026) smart fields, formulas and barcodes.

### Cited Findings
- 15 Dec 2025: PDF Output Profiles — [blog](https://print.app/blog/pdf-output-profiles)
- 20 Jan 2026: AI Image Styles (Outlines, Sketch, Cartoon, Painted); Stickers module; PDF profiles; Font Collections; testing an AI pipeline that composes editable designs from a product page — [blog](https://print.app/blog/jan-26-release)
- 17 Mar 2026: Soft Color Proofing; Logo Pattern Builder; a T-shirt quick-start template; imprint areas moved by arrow keys; curated colour imports; a Shopify theme button block; walkthrough videos on YouTube; Zapier integration (public invite) — [blog](https://print.app/blog/mar-17-release)
- 10 Aug 2026: Print Options (free); a teaser that the core engine was rewritten "based on paperjs to be even faster with Ai design-assist" — [blog](https://print.app/blog/introducing-print-options)
- 23 Aug 2026: Odoo and Shopware integrations — [Blog list](https://print.app/blog)
- 25 Aug 2026: Shopify saved designs and re-orders; the new editor is the default for stores created from this date — [blog](https://print.app/blog/shopify-saved-designs); [Stickers Generator](https://print.app/docs/guides/designs/modules/stickers)
- 19 Oct 2026: 94 Christmas designs and 360+ graphics; 3D Previews; Graphics Search; Gang Sheet Builder; AI Support in the admin — [blog](https://print.app/blog/christmas-2026)
- 26 Oct 2026: Template Studio; the library grows to 160 collections (icons, stock-photo kits); HEIC and WebP uploads — [blog](https://print.app/blog/meet-template-studio)
- 16 Nov 2026: 2027 calendar collections; Print.App inside ChatGPT and Claude (MCP); Pixabay in graphics search — [blog](https://print.app/blog/whats-new-for-2027)
- 20 Nov 2026: Filecheck for Odoo — [Blog list](https://print.app/blog)
- 26 Nov 2026: smart fields, data sources (CSV lookups, formulas, show-when rules), barcodes, QR codes from formulas, Mail Merge as an editable list — [blog](https://print.app/blog/smart-fields-and-barcodes)
- Undated, recent: WooCommerce plugin 2.5.0 "personalise after checkout"; 2.4.x Lulu fulfilment (plugin last modified 3 Dec 2026; the changelog shows no dates) — [WordPress.org](https://wordpress.org/plugins/printapp/)
- The "Dialog" display mode is marked "New" on the demos page (undated) — [Demos](https://print.app/demos)

### Inferences
- Development is fast and recent: most shopper-visible upgrades (3D, saved designs, smart fields, graphics search) arrived between August and November 2026 and sit mainly in the new editor. Older reviews or videos of Print.App may describe the classic editor and miss these features.

### Gaps
- The blog is the only changelog. There are no per-version release notes for the hosted editor itself, so smaller changes (e.g. to text tools) may not be published.
- YouTube tutorial titles and descriptions were not checked. The March 2026 post only says a walkthrough video series was being built.
