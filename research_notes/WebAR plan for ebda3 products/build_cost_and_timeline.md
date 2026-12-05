# WebAR for ebda3.me: build cost and timeline (in-house vs platform vs hybrid)

Research date: 5 Dec 2026. Currency: USD converted at 1 USD = EGP 54.2 (NBE, 1 Dec 2026). EUR and CNY prices are left in their own currency because no EUR or CNY rate was given. Older data is flagged with its year. Nothing was bought, signed up for, generated or requested from any vendor.

**What I checked in Context7 (owner's rule):**
- `/websites/modelviewer_dev`: `ar-modes`, `ios-src`, `ar-placement`, `ar-scale`, and scene-graph texture behaviour in each AR mode.
- `/google/model-viewer`: the source of `canActivateAR` / `$selectARMode` and `TextureInfo.setTexture`, plus the scene-graph example notes on Scene Viewer.
- `/mrdoob/three.js`: `USDZExporter` options (`maxTextureSize`, `quickLookCompatible`, anchoring) and `GLTFExporter` options (`binary`, `maxTextureSize`).

I also read version and release dates from the npm registry.

**What I read in the repository (read only):** `public/js/preview3d.js` and its helpers, plus `public/vendor/`. These matter because ebda3 already has a three.js 3D preview of most products. That changes Route A a lot.

## Q0. The starting point: what ebda3 already has

### Takeaway
ebda3 already renders the customer's Fabric.js design onto procedural three.js models of most products. The models are at true proportions, in inches. This makes the hardest part of Route A (a 3D model for each product shape, with the design mapped onto it) largely done. What is missing is the AR hand-off: GLB/USDZ export, metre scale, an AR button, a QR code, and fallbacks.

### Cited Findings
- **The existing 3D preview.** `public/js/preview3d.js` is 3,049 lines. Its header says: "Units are inches, so every product is shown at its real proportions with the customer's design mapped onto the printed surface. Mugs and bottles are wrapped cylinders; posters, mouse pads, phone cases, notebooks, cushions and caps are modelled; clothing and totes turn as a curved front/back panel built from the realistic mockups." Source: repository file `public/js/preview3d.js` (read 5 Dec 2026).
- **Builders that exist.** buildMug, buildBottle, buildFrame, buildCanvas, buildPad, buildBlock (acrylic blocks), buildLaser, buildLantern, buildPillow, buildCase, buildNotebook, buildCard, buildFoldCard, buildTent, buildDeskCal, buildWallCal, buildBanner, buildBookmark, buildCloth, plus `preview3d-lathe.js` (profiles) and `preview3d-cap.js`. No clock builder was found ("clock" has 0 matches). Source: repository.
- **The design is already a texture.** Each design is a `THREE.CanvasTexture` with `colorSpace = SRGBColorSpace`, which is what both glTF and Scene Viewer expect (sRGB textures). Source: repository; [Google Scene Viewer docs](https://developers.google.com/ar/develop/scene-viewer).
- **Features that will not carry into AR as they are.** The preview uses 8 `MeshPhysicalMaterial`, 5 `clearcoat`, 1 `transmission` (glass or acrylic look), 1 `BackSide` (the mug's inner wall), 6 `DoubleSide`, 7 `MeshBasicMaterial` and 4 `alphaTest` materials. Source: repository grep.
- **The vendored three.js is older.** It is a single `three.module.min.js` with a "Copyright 2010-2023" header. Only OrbitControls and RoomEnvironment addons are vendored; there is no GLTFExporter or USDZExporter. The current npm `three` is 0.187.0 (registry modified 30 Oct 2026). Source: repository; [npm registry: three](https://registry.npmjs.org/three).
- **Tools already vendored.** `qrcode-generator-1.4.4.js` and `jsQR-1.4.0.js` are vendored, so QR codes can be made without a new library. Source: repository `public/vendor/`.

### Inferences
- **Scale.** Scene Viewer requires 1 unit = 1 metre. The existing scenes are in inches, so the export needs a ×0.0254 root scale. This is a small change, but it is the "real-world scale" item and it must be right for "view in your room" to be honest.
- **Glass and acrylic.** Scene Viewer supports only the `KHR_materials_unlit` and `KHR_texture_transform` extensions. Transmission (glass or acrylic) and clearcoat will look different in AR (probably opaque or plainer). Acrylic blocks, glass items and glossy mugs need an AR-specific material simplification.
- **The mug's inner wall.** `BackSide` has no glTF equivalent (glTF only has single- or double-sided). The inner wall would need flipped normals or `DoubleSide` before export.
- **Clothing.** T-shirts and hoodies are a curved panel, not a garment. They would look like a flat card in a room, so they are poor AR candidates without a real garment model (Route C) or a try-on product (a different technology).

### Gaps
- I did not run an export test. GLTFExporter and USDZExporter were not executed on these scenes, as this is research only. Real file sizes and visual differences for ebda3's own scenes are unknown until a test is run.

## Q1. Route A: build with free tools (`<model-viewer>` + three.js exporters)

### Takeaway
Everything needed is free and permissively licensed. The work is in four places:
- Exporting the customer's live scene.
- Android Scene Viewer, which cannot see in-page texture changes. It re-downloads the file from a URL, so the GLB must be uploaded first.
- iOS in-app browsers, where Quick Look fails.
- Per-material fixes.

WebXR (Chrome on ARCore Android) and iOS Quick Look with auto-generated USDZ both do show the live customised texture.

### Cited Findings
- **model-viewer basics.** `ar-modes` accepts `webxr`, `scene-viewer` and `quick-look`, with the default order "webxr scene-viewer quick-look". If `quick-look` is used without an `ios-src`, model-viewer "will generate a USDZ on the fly rather than downloading a separate ios-src file." — [modelviewer.dev docs via Context7](https://modelviewer.dev/docs/)
- **Live textures in each AR mode.** Scene-graph texture changes can be made "in AR, but only in WebXR mode. iOS Quick Look reflects these texture changes so long as the USDZ is auto-generated." — [modelviewer.dev scene-graph example via Context7](https://modelviewer.dev/examples/scenegraph/)
- **Scene Viewer re-downloads.** "Changes you made ahead of time will not be reflected in Scene Viewer, since this app downloads the original model again from its URL." — [model-viewer scene-graph example source via Context7](https://github.com/google/model-viewer/blob/master/packages/modelviewer.dev/examples/scenegraph/index.html)
- **Auto USDZ limits.** "USDZ generation is not perfect, for instance animations are not yet supported, so in some cases supplying ios-src may give better results." — [modelviewer.dev docs via Context7](https://modelviewer.dev/docs/)
- **Wall placement and fixed scale.**
  - `ar-placement="wall"` puts the back (−Z) of the bounding box against a wall. This is the frames, canvas, posters and wall-calendar case.
  - `ar-scale="fixed"` stops users resizing the model in all three AR modes, which keeps it true to size.
  - WebXR needs HTTPS, and inside an iframe it needs the `xr-spatial-tracking` policy.
  - Source: [modelviewer.dev AR example via Context7](https://modelviewer.dev/examples/augmentedreality/)
- **How model-viewer picks a mode.**
  - Quick Look is skipped inside the iOS Google app (`IS_AR_QUICKLOOK_CANDIDATE && !IS_IOS_GSA`).
  - No event fires when AR becomes available; an `ar-status` event fires only with `FAILED`.
  - `arUsdzMaxTextureSize` is one of the properties that re-trigger mode selection.
  - Source: [model-viewer `ar.ts` via Context7](https://github.com/google/model-viewer/blob/master/packages/model-viewer/src/features/ar.ts)
- **three.js USDZExporter** (`parse` / `parseAsync`):
  - `maxTextureSize` defaults to **1024**.
  - `quickLookCompatible` defaults to `false`; it works around Apple bugs FB10036297 and FB11442287.
  - `includeAnchoringProperties` defaults to `true`, and `ar.anchoring.type` / `ar.planeAnchoring.alignment` can be set.
  - Animations are limited to position, quaternion and scale tracks.
  - Source: [three.js USDZExporter docs via Context7](https://github.com/mrdoob/three.js/blob/dev/docs/pages/USDZExporter.html)
- **three.js GLTFExporter.** `binary: true` gives a .glb ArrayBuffer, `maxTextureSize` defaults to Infinity, and a `copyright` string can be embedded. — [three.js GLTFExporter docs via Context7](https://github.com/mrdoob/three.js/blob/dev/docs/pages/GLTFExporter.html)
- **Scene Viewer file limits:**
  - glTF 2.0 or GLB.
  - Recommended maximum 10 MB; the validator errors above 15 MB.
  - Up to 100,000 triangles, with 30,000–50,000 ideal.
  - Up to 10 materials.
  - Textures up to 2048×2048, PNG or JPG, sRGB.
  - One UV set per mesh.
  - 1 unit = 1 m.
  - Only `KHR_materials_unlit` and `KHR_texture_transform` extensions.
  - Launch is through an `intent://arvr.google.com/scene-viewer/1.0?file=…` URL with `S.browser_fallback_url`, an optional `title` (truncated after 60 characters), an optional `link`, `resizable` and `enable_vertical_placement`.
  - Requires an ARCore-supported device on Android 7.0+ with up-to-date Google Play Services for AR and the Google app. If Play Services for AR is missing, it falls back to 3D only.
  - Source: [Google Scene Viewer docs](https://developers.google.com/ar/develop/scene-viewer)
- **Release cadence.** model-viewer is actively maintained: v4.2.0 (11 Mar 2026), v4.3.0 (1 Jun 2026), v4.3.1 (4 Jun 2026), v4.4.0 (9 Oct 2026, latest). — [npm registry: @google/model-viewer](https://registry.npmjs.org/@google/model-viewer)
- **Licence.** model-viewer is Apache-2.0, as stated in the brief; I did not re-check the licence file. For comparison, the free 8th Wall engine is now MIT open source but ships without SLAM source (see Q2).
- **Video textures and USDZ.** Video textures cannot be exported to USDZ. Issue #4300 was opened in 2023 and is still open. An Oct 2026 comment reports `createVideoTexture()` export fails with "No valid image data found" and leaves the AR button disabled. Canvas and Lottie textures export, but Quick Look shows a static frame. — [google/model-viewer#4300](https://www.github.com/google/model-viewer/issues/4300)
- **Texture changes and USDZ (2021).** A 2021 report said scene-graph texture changes did not show in iOS Quick Look. That predates the auto-USDZ feature, which now does carry them. — [Lightrun mirror of model-viewer issue](https://lightrun.com/answers/google-model-viewer-updating-texture-using-scene-graph-does-not-apply-for-usdz-models-in-ar)
- **three.js exports in Scene Viewer.** A GitHub Discussions snippet says "Google Scene Viewer can't show GLTF model exported via three.js", with no detail on the cause. — [search result snippet, model-viewer discussions](https://redirect.github.com/google/model-viewer/discussions?page=54) (low confidence; not read in full)
- **Colour pitfalls:**
  - model-viewer docs say the washed-out look comes from "the nonlinear tone mapping step"; ACES pushes bright colours toward white. — [modelviewer.dev tone-mapping example](https://modelviewer.dev/examples/tone-mapping)
  - AR on iOS hands the USDZ to "an entirely different renderer (iOS Quick Look)", and developers report USDZ looking too dark in Quick Look. — [Apple Developer Forums 116534](https://developer.apple.com/forums/thread/116534); [Apple Developer Forums 707794](https://developer.apple.com/forums/thread/707794)
- **In-app browsers.** Facebook, Instagram and LinkedIn open links in WKWebView, where AR Quick Look is not supported. They still report `a.relList.supports("ar")` as true, so feature detection lies. — [WebKit bug 240117](https://bugs.webkit.org/show_bug.cgi?id=240117); [Apple Developer Forums 670043](https://developer.apple.com/forums/thread/670043); [model-viewer discussion #1915](https://fr.github.com/google/model-viewer/discussions/1915) (Apple forum threads are 2020–2021; I found no 2026 statement that this is fixed)
- **Edge on iOS.** It may not support Quick Look; a maintainer suggested removing Edge from the Quick Look candidate list. — [model-viewer issues via search](https://github.com/google/model-viewer/issues/3101)
- **Other approaches seen in the wild.** Babylon.js customisers draw the design to a dynamic canvas texture on a second UV set limited to the print area. This is the same idea as ebda3's preview. — [Babylon.js Medium post](https://babylonjs.medium.com/creating-a-product-customization-experience-with-babylon-js-e4e59c92c879)

### Inferences
**The work list for ebda3** (my estimate, built on the findings above):
1. Add GLTFExporter and USDZExporter from the same three.js revision as the vendored build, or upgrade three.js.
2. Build an "AR scene" variant of each builder: metre scale, no transmission or clearcoat, no `BackSide`, textures capped at 2048 px for Android and about 1024 for USDZ, at most 10 materials.
3. Feed the exported GLB to `<model-viewer>` as a blob URL. Its own three.js is separate from the shop's.
4. Android:
   - WebXR first, which shows the live design in-browser.
   - Scene Viewer fallback, which needs an endpoint that accepts the exported GLB, stores it under a short-lived public HTTPS URL, and returns it for the intent. Hostinger limits requests to 120 s, which is enough for a few-MB upload.
5. iOS: rely on auto-USDZ, or create the USDZ with `USDZExporter({quickLookCompatible: true})` and pass it as `ios-src` for control.
6. QR hand-off from desktop:
   - Save the design server-side (the shop already saves designs for orders).
   - Make a short URL `/ar/<id>` and a QR code with the vendored qrcode-generator.
   - The phone page rebuilds the scene from the saved design.
7. Fallbacks: a "3D only" message for non-ARCore phones, and an "open in Safari or Chrome" message for Instagram and Facebook in-app browsers (detect by user agent).
8. Analytics: count AR-button taps and `ar-status` events, `quick-look-button-tapped`, and Scene Viewer upload hits on the server. Scene Viewer itself reports nothing back.
9. Arabic and English strings for all of the above.

**Arabic text.** Arabic shaping should not be an AR problem. The design reaches the 3D scene as a raster canvas already drawn by the browser, so Arabic glyphs are baked into pixels. The risk is only if text were ever made as 3D geometry, which it is not today. The AR system UI (Scene Viewer, Quick Look) follows the phone's language, not the site's, and cannot be styled RTL by ebda3.

**Products that suit AR most** ("view in your room" value):
- Wall pieces: frames, canvas, posters, wall calendars, banners, and clocks (if a clock builder is added).
- Desk pieces: mugs, acrylic or laser blocks, lanterns, desk calendars.
- Cushions.

Low value: T-shirts and hoodies (flat panel), stickers, bookmarks, cards, paper printing.

### Gaps
- I found no published developer write-up or case study giving how long a "live customised texture → model-viewer AR" build took. Every Route A timeline below is my own estimate, not a sourced figure.
- I could not read the google/model-viewer GitHub issue tracker or releases through the GitHub API (access not enabled for that repository in this session). Issue details come from WebFetch of single issue pages and search snippets.
- I found no 2026 source on whether Scene Viewer can be launched from Android in-app browsers (Instagram or Facebook WebView). This matters because ebda3's traffic likely comes from social media.

## Q2. Route B: buy a platform (Zakeke and alternatives)

### Takeaway
Zakeke publishes clear prices: $59–$255 a month on annual billing, plus 1.5–1.9% of each customised sale. However:
- Its full 3D configurator starts only on the Scale plan ($255 a month annual, EGP 13,821).
- On a custom site it works as an iframe customiser plus a cart API, so it would duplicate or replace ebda3's own Fabric editor, 3D preview and print-file flow.

Most alternatives are quote-only (Threekit, Marxent, Emersya, Cylindo), built for agency-led AR campaigns (Zappar at $315 a month), or shut down (8th Wall's hosted platform, 28 Feb 2026).

### Cited Findings
**Zakeke plans**

Prices in USD; EGP at 54.2. Source: [Zakeke pricing (admin.zakeke.com)](https://admin.zakeke.com/en-US/pricing), read 5 Dec 2026.

| | Starter | Grow | Scale | Enterprise |
|---|---|---|---|---|
| Annual billing, per month | $59 (EGP 3,198) | $110 (EGP 5,962) | $255 (EGP 13,821) | Custom, for businesses with "$10M+ in revenue" |
| Monthly billing, per month | $69.90 (EGP 3,789) | $129.90 (EGP 7,041) | $299.90 (EGP 16,255) | Custom |
| Fee per customised sale | 1.9% (min $0.03, EGP 1.6) | 1.7% | 1.5% | 0% |
| Published products | 10 | 50 | 100 | Custom |
| Storage | 5 GB | 10 GB | 25 GB | 100 GB |
| 3D configurator | "3D Preview only" | "3D Preview only" | Full (rules, materials, multiple areas) | Full |

- **On every plan:**
  - The customer-facing AR viewer.
  - API and webhooks.
  - The 2D customiser (uploads, text, templates, print-ready files).
  - No setup fee is listed.
- **Add-ons:**
  - "Remove Powered by Zakeke": $14.90 a month (EGP 808) on Starter; included from Grow.
  - "3D & AR Viewer Pro features": $29.90 (EGP 1,621).
  - Virtual try-on: from $40.
  - Extra users: $4.90 each a month.
  - Manual orders: $0.50 each.
- **Trial and discount.** A 14-day free trial with no transaction fees. The FAQ says annual plans carry a 15% discount and "An API is available for custom setups."
- **Older listings differ.** Shopify app listings and aggregators show different prices: Starter $19.90, Grow $59.90 or $79.90, Scale $149.90 or $249.90, with a 1.7–1.9% fee. These look like older or Shopify-specific versions. — [Shopify App Store listing](https://apps.shopify.com/zakeke-interactive-product-designer); [Capterra](https://www.capterra.com/p/162400/Zakeke/pricing/). A third-party analysis says Zakeke's AI 3D model creator is a quote-based add-on. — [Fibbl](https://fibbl.com/zakeke-pricing/) (competitor; unverified)

**How Zakeke integrates with a custom site:**
- ebda3 must expose a product catalogue endpoint for Zakeke to pull, and mark products customisable through the Products Catalog API. — [Zakeke docs: Integrating Zakeke](https://docs-develop.zakeke.com/docs/API/Integration/Integrating-Zakeke); [Products Catalog API](https://docs-develop.zakeke.com/docs/API/Integration/Connecting-Product/Products_Catalog_API)
- The customiser is Zakeke's own designer loaded in an iframe (`customizer.js` → `ZakekeDesigner.createIframe(config)` with an OAuth token, plus a `mobileVersion` option). — [Customizer UI API](https://docs-develop.zakeke.com/docs/API/Integration/Visual-Product-Customizer/customizer-UI-API)
- The 3D configurator is also an iframe driven by `postMessage`. — [Configurator UI API](https://docs-develop.zakeke.com/docs/API/Integration/3D-product-configurator/configurator-UI-API)
- A Cart API puts customised items in the shop's own cart. — [Cart API](https://docs.zakeke.com/docs/API/Integration/Visual-Product-Customizer/cart-API-Customizer)
- The most detailed pages are on `docs-develop.zakeke.com`, which looks like a development mirror.

**What the owner's favourite article says.** Zakeke's pillar article is vendor marketing with no publication date. Its claims:
- Prefer WebAR (no app).
- Use hyper-realistic 3D models.
- QR-code launch.
- AR combined with live customisation.
- "1-click Plug&Play integration" for Shopify and WooCommerce.
- Help making 3D models "without large upfront investment".

It gives no prices or timelines. Its one statistic is a 2018 UPS figure that about 27% of shoppers returned items that did not match the online description. — [Zakeke: How to use AR for ecommerce](https://www.zakeke.com/pillars/how-to-use-augmented-reality-for-ecommerce/)

**Alternatives:**
- **Expivi** (EUR, excluding VAT), from [Expivi pricing](https://www.expivi.com/en/pricing/):
  - Basic: €450 a month yearly or €563 monthly (1,000 sessions a month).
  - Business: €750 a month yearly or €938 monthly (5,000 sessions).
  - Onboarding: self-service €0, AI Quick Start €750, Visual Start 3D from €2,500.
  - €1,000 per third-party integration; 3D modelling "from €15 per model".
  - AR is "on request" with no price.
  - G2 (data from April 2025) listed Business from $500 a month (EGP 27,100). — [G2](https://www.g2.com/products/expivi-3d-product-configurator/pricing)
- **Threekit:** quote only (a meeting, then a project survey, then a quote). — [Threekit pricing](https://www.threekit.com/pricing). SoftwareSuggest lists "from $500/month" (EGP 27,100); unverified. — [SoftwareSuggest](https://www.softwaresuggest.com/threekit/pricing). An unattributed 2026 guide puts enterprise configurator SaaS at €25k–€80k a year. — [pricing guide](https://www-vsl-dev.pages.dev/3d-product-configurator-cost) (low confidence)
- **Vectary:**
  - The pricing page shows Free (5 projects), Starter (25 projects, 3,000 credits), Team (250 projects, 40,000 credits) and Business (custom; "App-free Augmented Reality" and "Vectary Viewer API" are listed only here).
  - A "$25/month" figure appears, but the page does not make clear which plan it belongs to.
  - Every public view, including AR views, counts toward usage.
  - Source: [Vectary pricing](https://vectary.com/pricing); [Capterra $25 flat](https://www.capterra.com/p/203982/Vectary/)
- **Zappar / Zapworks:**
  - Pro is $315 a month (EGP 17,073) or $2,640 a year (EGP 143,088), with 12k views a year.
  - Extra views are $2.50 per 1,000 according to the vendor docs; a Banuba blog claims $30.
  - A free tier is for non-commercial use only.
  - Source: [Zapworks pricing](https://zap.works/pricing); [Zapworks workspace plans](https://docs.zap.works/workspaces/workspace-plans/)
- **8th Wall:**
  - The hosted platform shut down on 28 Feb 2026 and continues as a free open-source toolset at 8thwall.org.
  - The engine is MIT licensed, but SLAM ships as a closed binary, and VPS, Maps and hand tracking are excluded.
  - One earlier Niantic post mentioned 28 Feb 2027 for some services, so the dates conflict.
  - Source: [Road to VR](https://roadtovr.com/niantic-webar-platform-8th-wall-open-source/); [Niantic Spatial blog](https://info.nianticspatial.com/blog/8th-wall-open-source); [8thwall.org migration FAQ](https://8thwall.org/docs/migration/faq)
- **Sketchfab** (help centre):
  - Pro: $15 a month yearly or $24 monthly (EGP 813 / 1,301).
  - Premium: $79 a month yearly or $129 monthly (EGP 4,282 / 6,992), including app-free AR and branding removal.
  - Toolradar (checked 17 Nov 2026) says "Premium removed", which I could not confirm.
  - In 2021 Sketchfab put app-free AR at "from $129 per month".
  - Source: [Sketchfab Premium help](https://help.sketchfab.com/en/articles/16152181-premium-membership); [Toolradar](https://toolradar.com/tools/sketchfab/pricing); [Sketchfab blog, Jan 2021](https://sketchfab.com/blogs/enterprise/cost-augmented-reality)
- **Kivicube:**
  - Four tiers (Free, Starter, Pro, Enterprise); Starter and Pro prices are not readable.
  - The official page shows Enterprise at 10,600 yuan per domain (period unclear) and a watermark once a plan expires; WebAR plug-in access on free tiers is "with watermark".
  - Source: [Kivicube pricing](https://www.kivicube.com/en/pricing/)
- **Marxent (3D Cloud):** subscription priced by quote. — [Gartner Peer Insights](https://www.gartner.com/reviews/product/visualcommerce); [Software Advice](https://www.softwareadvice.com/product-configurator/3d-cloud-profile)
- **Emersya:** no published price. — [Slashdot listing](https://slashdot.org/software/comparison/Emersya-vs-Expivi/)
- **Cylindo:** price sent after a form, "No commitment required". — [Cylindo receive pricing](https://www.cylindo.com/receive-pricing/)
- **Agency-hosted WebAR viewers:** $140–$500 a month (EGP 7,588–27,100). — [Maverickframe](https://maverickframe.com/blog/3d-product-rendering-cost/) (agency blog)

### Inferences
- **Which Zakeke plan ebda3 would need.** "View my own design in my room" for many products needs at least Grow ($1,320 a year, EGP 71,544), and Scale for the real 3D configurator ($3,060 a year, EGP 165,852), plus 1.5–1.7% of every customised sale. The 50 or 100 product caps also matter, because ebda3 has many products.
- **Duplication.** Zakeke's customiser is an iframe with its own designer. Adopting it would either replace ebda3's Fabric editor (losing the shop's own features, Arabic handling, library packs, rights rules and print-file pipeline) or run beside it as a second editor just for AR. It would also store customers' designs on Zakeke's side. That is real lock-in: the designs, product setups and 3D assets live in the vendor's storage (5–100 GB per plan).
- **Custom-site work.** Zakeke on a custom Node.js site is not "1-click". It still needs build work: the catalogue endpoint, the iframe, the cart hand-off, and webhooks to turn Zakeke orders into ebda3 printer or workshop jobs.
- **Payment.** Billing is in USD, so an Egyptian card's foreign-currency limits could matter. I did not check this; see Gaps.
- **The other platforms** are either quote-led enterprise products (Threekit, Marxent, Emersya, Cylindo, Expivi from €450 a month) or campaign WebAR tools (Zappar, Kivicube) that are not built around a live print-on-demand design.

### Gaps
- Zakeke's Arabic or RTL support for the customiser UI: no source found. This must be checked before considering Zakeke for an Arabic-default shop.
- Whether Zakeke's AR viewer shows the customer's own customised design on the Starter or Grow "3D Preview only" plans: the pricing page does not say.
- Zakeke set-up time for a custom-API site: no published figure.
- Whether Egyptian bank cards can pay recurring USD SaaS bills without problems in late 2026: not researched, no source.
- Threekit, Marxent, Emersya and Cylindo real prices: quote only; no reliable public figure.

## Q3. Route C: hybrid (free viewer + paid 3D models)

### Takeaway
A simple product model costs about $40–$200 (EGP 2,168–10,840) on Western marketplaces, and about $20–$50 (EGP 1,084–2,710) per simple model on Arabic freelance platforms. AI image-to-3D costs roughly $0.25–$0.80 (EGP 14–43) per textured model, but gives a fixed baked texture, not a clean printable area. For ebda3, paid modelling is only needed for shapes the procedural builders cannot do well: a real T-shirt or hoodie, a clock, and complex laser or CNC outlines.

### Cited Findings
- **Western price ranges:**
  - Simple product model $40–$200, complex $200–$1,000, very complex "a few thousand dollars". — [Sketchfab, Jan 2021](https://sketchfab.com/blogs/enterprise/cost-augmented-reality) (2021 data); the same $40–$200 is repeated by [Shopify blog](https://www.shopify.com/ca/blog/3d-model-products)
  - Agencies charge $100–$1,000+ per SKU for AR-ready GLB/USDZ, and AR export is often a separate line item. — [Maverickframe](https://maverickframe.com/blog/3d-product-rendering-cost/)
- **Upwork rates (2026):**
  - The beginner band is $10–$25 an hour (EGP 542–1,355). — [Upwork hourly rates guide 2026](https://www.upwork.com/resources/upwork-hourly-rates)
  - Sample 3D modelers are around $35 an hour, and a 3D generalist job is listed at $20–$30 an hour at Expert level. — [Upwork 3D modeler listings](https://www.upwork.com/hire/3d-modeling-freelancers/)
  - A competitor says Upwork adds a 5% client marketplace fee. — [goLance comparison](https://golance.com/hiring/3d-modelers-vs-upwork) (competitor source)
  - The Upwork "3D artist cost" page blocked automated reading (403); not worked around.
- **Arabic platforms (Khamsat and Mostaql; Egyptian freelancers work on both, but the listings do not show nationality):**
  - Khamsat: a Blender model with up to 10 meshes for $20, or up to 20 meshes for $25, in 2 days (EGP 1,084–1,355). — [Khamsat listing](https://khamsat.com/designing/3d-design-services/1982607-%D8%AA%D8%B5%D9%85%D9%8A%D9%85-%D9%86%D9%85%D9%88%D8%B0%D8%AC-%D8%AB%D9%84%D8%A7%D8%AB%D9%8A-%D8%A7%D9%84%D8%A3%D8%A8%D8%B9%D8%A7%D8%AF-3d-modeling-%D8%A8%D8%A5%D8%B3%D8%AA%D8%AE%D8%AF%D8%A7%D9%85-blender)
  - Mostaql budgets: one product model for a promo video at $50 (EGP 2,710), a model conversion at $25–$50 over 10 days. — [Mostaql project](https://mostaql.com/project/1225163-%D8%AA%D8%B5%D9%85%D9%8A%D9%85-3d); [Mostaql Blender projects](https://mostaql.com/projects/skill/blender)
  - Post dates were not visible, and one Mostaql page blocked reading (403).
- **Fiverr.** Many gigs offer "GLB/USDZ for Shopify/AR". — [Fiverr example gig](https://fiverr.com/sawda_ho/create-glb-i-gltf-i-usdz-3d-ar-models-for-shopify-and-ecommerce). Fiverr blocked automated reading (403), so no package prices were captured.
- **Expivi in-house modelling:** "from €15 per model, quoted after analysis". — [Expivi pricing](https://www.expivi.com/en/pricing/)
- **AI image-to-3D.** Prices are from a comparison checked 1 Nov 2026 and published by 3D AI Studio, a seller of a competing plan. — [3D AI Studio price comparison](https://www.3daistudio.com/3d-generator-ai-comparison-alternatives-guide/ai-3d-generator-pricing-compared)
  - Meshy: Pro $20 a month for 1,000 credits; a textured model is 30–35 credits, about $0.60–$0.70 (EGP 33–38). Premium is $40 for 3,000 credits, Ultra $100 for 8,000. Free output is CC BY 4.0 and most free models cannot be downloaded.
  - Tripo: Pro $20 a month billed yearly (EGP 1,084; $240 a year) with 3,000 credits. Free models are public and non-commercial.
  - Hitem3D: about $0.80 a model on Pro ($19.90).
  - Rodin: about $0.50 a model; the Creator plan is $30, and API access needs Business at $120.
  - Hunyuan3D (Tencent Cloud): about $0.38 a model ($15 per 1,000 credits).
  - Meshy's own docs: image-to-3D is 20 credits (Meshy 6 or 7.1), 25 at Ultra 2K or 4K, plus 10 for texturing; credits do not roll over. — [Meshy docs](https://docs.meshy.ai/webapp/pricing)
  - Tripo's own blog says Pro-generated assets carry a permanent commercial licence. — [Tripo licensing blog](https://www.tripo3d.ai/blog/commercial-use-ai-3d-models)
- **Kaedim and Luma (Genie):** no pricing found in this research; see Gaps.
- **Shopify's model standard:**
  - About 4 MB total.
  - Mobile textures at most 2048×2048.
  - PBR with diffuse, normal and a packed occlusion, roughness and metalness map.
  - One material where possible.
  - Manual non-overlapping UVs in 1:1 space.
  - Exact real-world size.
  - Origin at the product's base.
  - Source: [Shopify 3D model checklist](https://help.shopify.com/partners/resources/creating-3d-models/3d-model-standards-checklist)
- **Free model sources:**
  - Poly Haven: all assets are CC0, with commercial use and no credit required. — [Poly Haven licence](https://www.polyhaven.com/license)
  - Sketchfab: the licence is set per model. CC-BY needs credit, CC-BY-NC forbids commercial use, and "editorial" models cannot be used commercially or promotionally at all. — [licenseorg comparison](https://licenseorg.com/compare/poly-haven-vs-sketchfab) (third party; check each model page)

### Inferences
- **AI meshes and print-on-demand.** For print-on-demand the model needs a clean, known UV area where the customer's design goes. AI image-to-3D tools return a mesh with a baked texture and automatic UVs. They suit props (a mug's handle shape, a clock body, a hoodie silhouette) only after cleanup by a 3D artist, not as finished customisable models. This is an inference; no source tested AI output for print-on-demand UV use.
- **Example Route C budget** for the 5–8 shapes ebda3 lacks or fakes (T-shirt, hoodie, clock, tote, a few laser or CNC silhouettes):
  - Arabic-platform rates ($20–$50 each): $100–$400 (EGP 5,420–21,680).
  - Western simple-model rates ($40–$200 each): $200–$1,600 (EGP 10,840–86,720).
  - This is only a guide; real quotes depend on UV and print-area requirements.
- **Owner's rules apply.** Any paid AI 3D generation (Meshy, Tripo, Creative Claw `image_to_3d`, Higgsfield `generate_3d`) needs the owner's approval of credits first. A freelance brief must keep printers and workshops wording separate from suppliers.

### Gaps
- Kaedim and Luma (Genie) prices: not found in this pass.
- No Egypt-specific rate survey for 3D modellers in EGP was found. The Khamsat and Mostaql figures are individual USD listings of unknown date and nationality.
- Fiverr and Upwork per-project prices for a mug, frame or cushion could not be read (403 blocks).

## Q4. Running costs: hosting, bandwidth, CDN, file sizes

### Takeaway
Running costs are close to zero for ebda3's volume.
- **File size.** A product GLB should be about 4 MB or less (Shopify) and must stay under 10 MB for Scene Viewer.
- **Hosting.** Hostinger's Node.js plans have "unlimited" bandwidth under fair use. Cloudflare R2 costs $0.015 per GB-month with free egress and 10 GB free if a separate store is ever wanted.
- **Live designs.** These add short-lived per-customer GLB uploads for the Android Scene Viewer path only.

### Cited Findings
- **File size guidance.**
  - Shopify recommends GLB/USDZ "about 4 MB". Its upload cap is 500 MB, and files over 15 MB are auto-optimised. — [Shopify checklist](https://help.shopify.com/partners/resources/creating-3d-models/3d-model-standards-checklist); [Shopify product media types](https://help.shopify.com/en/manual/products/product-media/product-media-types)
  - Scene Viewer recommends at most 10 MB and errors above 15 MB. — [Google Scene Viewer docs](https://developers.google.com/ar/develop/scene-viewer)
  - The USDZExporter default texture cap is 1024 px. — [three.js docs via Context7](https://github.com/mrdoob/three.js/blob/dev/docs/pages/USDZExporter.html)
- **Hostinger.**
  - Node.js web app plans list unlimited bandwidth under a Fair Usage Policy; one tier is listed at 8 TB. — [Hostinger vs Railway](https://www.hostinger.com/compare/hostinger-vs-railway)
  - Limits: 120-second request timeout, no inbound WebSockets, and a shared process limit (Business 120 processes). — [Hostinger Node.js limits](https://www.hostinger.com/support/hostinger-node-js-limits-for-web-and-cloud-plans/)
  - The Business plan is from $3.49 a month on a 48-month term (EGP 189).
- **Cloudflare R2.**
  - Standard storage is $0.015 per GB-month (EGP 0.81), with the first 10 GB-months free.
  - Egress is free.
  - Class A operations cost $4.50 per million after 1 million free; Class B $0.90 per million after 10 million free.
  - Source: [Cloudflare R2 pricing](https://developers.cloudflare.com/r2/pricing/)
- **Platform view allowances.** Zakeke storage is 5–100 GB per plan. — [Zakeke pricing](https://admin.zakeke.com/en-US/pricing). Zapworks Pro includes 12k views a year, with extra views at $2.50 per 1,000. — [Zapworks](https://zap.works/pricing)

### Inferences
- **Bandwidth.** 10,000 3D or AR opens a month × about 3 MB ≈ 30 GB a month. That is inside Hostinger's fair-use "unlimited" bandwidth, and would cost $0 egress on R2.
- **Storage.** 50 base models × (3 MB GLB + 3 MB USDZ) ≈ 0.3 GB, inside R2's free 10 GB. Temporary Scene Viewer uploads should be deleted after about 24 hours.
- **CDN.** A CDN is not strictly needed at launch. Cloudflare's free proxy, or R2, is the cheap upgrade if Egyptian mobile download times are slow. That last point is not measured.
- **The customer's own data.** The upload for Scene Viewer comes from the customer's phone on Egyptian mobile data, so the export should be kept small: JPEG textures at 1024–2048 px.

### Gaps
- Hostinger's exact fair-use bandwidth threshold for ebda3's current plan was not checked (it needs the account).
- No measured download speeds to Egyptian mobile networks from Hostinger versus Cloudflare.
- The model-viewer bundle size was not checked; it is an extra script download per product page.

## Q5. Typical timelines: pilot vs full catalogue

### Takeaway
I found no published, dated account of how long a custom "live design → WebAR" build took. Vendor case studies only say assets went "live within days" (Gunner Kennels, via a Shopify expert) or report rollouts to "more than 50 products" (Rebecca Minkoff) without durations. ebda3's timeline therefore has to be estimated. Because the 3D builders already exist, a pilot is a matter of weeks, not months.

### Cited Findings
- **Gunner Kennels** (Shopify Plus, pet crates): "assets developed and live on the site within days" with a Shopify expert. Reported a 40% rise in order conversion rate and a 5% drop in return rate (vendor-published). — [Shopify case study: Gunner Kennels](https://www.shopify.com/cz/case-studies/gunner-kennels)
- **Rebecca Minkoff:** 3D and AR on more than 50 products. Shoppers who used 3D were 27% more likely to order, and those who used AR were 65% more likely (vendor-published, not audited, older case study). — [Shopify case study: Rebecca Minkoff](https://www.shopify.com/eg/case-studies/rebecca-minkoff)
- **Platform set-up times:**
  - Zakeke markets "1-click Plug&Play" for Shopify and WooCommerce only; custom sites go through the API. — [Zakeke article](https://www.zakeke.com/pillars/how-to-use-augmented-reality-for-ecommerce/)
  - Expivi sells fixed onboarding packages (€750 AI Quick Start, from €2,500 Visual Start 3D), which suggests that guided set-up is a paid step. — [Expivi pricing](https://www.expivi.com/en/pricing/)
- **Freelance delivery times:** 2 days per simple Blender model (Khamsat) and 10 days for a conversion job (Mostaql). — [Khamsat](https://khamsat.com/designing/3d-design-services/1982607-%D8%AA%D8%B5%D9%85%D9%8A%D9%85-%D9%86%D9%85%D9%88%D8%B0%D8%AC-%D8%AB%D9%84%D8%A7%D8%AB%D9%8A-%D8%A7%D9%84%D8%A3%D8%A8%D8%B9%D8%A7%D8%AF-3d-modeling-%D8%A8%D8%A5%D8%B3%D8%AA%D8%AE%D8%AF%D8%A7%D9%85-blender); [Mostaql Blender projects](https://mostaql.com/projects/skill/blender)

### Inferences
All the estimates below are my own; none are sourced. Each assumes Claude Code build-and-test cycles plus the owner's review and real-phone testing.

- **Design step first (owner's rule).** The AR button, QR panel and fallback messages are a new visible feature. Under the owner's rule they need a `[DESIGN]` mock-up from the UI/UX account and the owner's yes before code. Allow about 1 week of calendar time for that loop.
- **Route A pilot** (4–6 products: framed poster or canvas on the wall, mug, cushion, acrylic block, wall calendar): about 1–2 weeks of build and test.
  - Export, scale and material fixes.
  - `<model-viewer>` hand-off.
  - The Scene Viewer upload endpoint.
  - The QR hand-off.
  - Fallbacks and analytics.
  - Arabic and English strings.
  - Testing on at least one ARCore Android phone with Chrome, one non-ARCore Android phone, one iPhone with Safari, and Instagram and Facebook in-app browsers.
- **Route A full catalogue** (the remaining ~15 builders): about 2–4 more weeks, mostly per-product AR material and texture-size fixes and checks. Add Route C time (1–3 weeks of freelancer turnaround) if T-shirts, hoodies or clocks get real models.
- **Route B with Zakeke on the custom site:** the trial is 14 days. The integration (catalogue endpoint, iframe, cart, order webhooks to the printer or workshop flow) plus re-creating product templates inside Zakeke is likely several weeks. On top of that is the strategic cost of running two editors.

### Gaps
- No primary source gives week counts for a model-viewer or exporter-based customiser AR build. A developer blog or GitHub write-up with timings was not found in this pass.
- No Zakeke custom-API case study with a timeline was found.

## Q6. Risks and hidden costs

### Takeaway
The biggest risks are reach and support load, not money:
- Egypt is about 88–91% Android, and an unknown share of budget phones are not ARCore-certified, so they get 3D only.
- iOS Quick Look fails inside Instagram and Facebook in-app browsers, which is likely where social traffic lands.
- Platform AR can disappear: 8th Wall's hosted service closed in Feb 2026.
- Colours in AR do not match the page preview exactly.

### Cited Findings
- **Egypt's phone mix.** StatCounter shows Android on 88.01% of Egyptian mobile traffic and iOS on 11.99% (Aug 2026). June 2026: 91.13% Android, 8.85% iOS. — [StatCounter Egypt mobile OS](https://gs.statcounter.com/os-market-share/mobile/egypt)
- **ARCore requirements.** ARCore certification is required for Scene Viewer AR and WebXR AR; otherwise the phone falls back to 3D. Google keeps the live list and a CSV. — [Google ARCore supported devices](https://developers.google.com/ar/devices); [Scene Viewer docs](https://developers.google.com/ar/develop/scene-viewer)
- **Budget brands in the list.** Some budget models were certified in 2021–2023: Infinix Note 10 Pro, 11, 11S and 12 2023; Tecno Camon 17 Pro, 18P and Pova 4; and several Redmi Note models. — [Android Central](https://www.androidcentral.com/every-android-phone-arcore-right-now); [PhoneArena](https://www.phonearena.com/news/30-android-phones-join-the-list-of-models-that-are-arcore-certified_id134181) (2021–2023 data)
- **In-app browsers.** On iOS, Instagram, Facebook and LinkedIn WebViews break Quick Look while still claiming support. — [WebKit bug 240117](https://bugs.webkit.org/show_bug.cgi?id=240117); [Shopify community](https://community.shopify.com/t/help-product-3d-ar-not-loading-in-instagram-or-facebook-web-viewer/30548)
- **iOS Google app.** model-viewer deliberately disables Quick Look inside the iOS Google app. — [model-viewer `ar.ts` via Context7](https://github.com/google/model-viewer/blob/master/packages/model-viewer/src/features/ar.ts)
- **iOS regressions.** In 2023, iOS 17 shipped a regression where `<model-viewer>` showed no content. — [WebKit bug 261727](https://lists.webkit.org/pipermail/webkit-unassigned/2023-September/1122769.html). A 2024 report said auto-USDZ was fixed in iOS 17.5 beta 4. — [model-viewer discussions](https://fr.github.com/google/model-viewer/discussions/4781). This shows that OS updates can break AR for weeks.
- **Android regressions.** A Scene Viewer regression was reported (issue #4582). — [google/model-viewer#4582](https://www.github.com/google/model-viewer/issues/4582)
- **Vendor shutdown.** 8th Wall's hosted platform was shut down on 28 Feb 2026; projects relying on VPS, Maps or hand tracking stop working. — [Road to VR](https://roadtovr.com/niantic-webar-platform-8th-wall-open-source/)
- **Colour and lighting.** These differ between the page's three.js render, Scene Viewer and Quick Look. — [modelviewer.dev tone mapping](https://modelviewer.dev/examples/tone-mapping); [Apple forums 707794](https://developer.apple.com/forums/thread/707794)
- **Platform transaction fees.** Zakeke's 1.5–1.9% fee applies to every customised sale, forever, on top of the subscription. — [Zakeke pricing](https://admin.zakeke.com/en-US/pricing)

### Inferences
- **Hidden in-house costs:**
  - Keeping the vendored three.js, exporters and model-viewer in step.
  - Re-testing AR after each major iOS or Chrome release (about 2–4 checks a year, each a short session on real phones).
  - Support questions ("the AR button does nothing"), mainly from in-app browsers and non-ARCore phones.
  - A few test phones if the owner does not already have them (not priced).
- **Owner's rules as process costs:**
  - The design approval loop before code.
  - Credits approval before any AI 3D generation.
  - Ask before sending anything to the main chat.
- **Licensed art.** Marvel and other licensed art in AR is still the official files rendered unchanged. AR export must not stretch or recolour them; texture compression and tone mapping should be checked against the licence's "keep the art unchanged" rule.
- **Payment model.** The prepayment-only rule is unaffected by AR.
- **Arabic and RTL.** The RTL risk is limited to ebda3's own button, QR panel and fallback texts. The AR system screens follow the phone's language and cannot be changed by the site.

### Gaps
- The share of Egyptian Android phones in use that are ARCore-certified is unknown; no source found. It decides how many visitors actually see AR.
- No data was found on how much of ebda3's mobile traffic arrives through Instagram or Facebook in-app browsers. That can be read from the shop's own analytics, but it was not checked here.
- Whether Android Facebook and Instagram WebViews can launch Scene Viewer intents in 2026 was not confirmed.

## Q7. Side-by-side for ebda3 (12-month view)

### Takeaway
Route A (in-house on the existing three.js preview) is the cheapest by far:
- About EGP 0 in software and hosting.
- Its cost is build-and-test time plus owner review: about 1–2 weeks for a pilot and 3–6 weeks for the catalogue, both estimates.
- It keeps ebda3's own editor, data and Arabic UI.

Route C adds EGP 5,000–90,000 of one-off modelling only for the shapes the builders fake. Route B (Zakeke) costs EGP 71,544–165,852 a year plus 1.5–1.7% of customised sales, and would duplicate the shop's editor.

### Cited Findings
- **Zakeke yearly costs.** Grow is $1,320 a year (EGP 71,544) with "3D Preview only" and 50 products. Scale is $3,060 a year (EGP 165,852) with the full 3D configurator and 100 products. Fees are 1.7% and 1.5% of customised sales. — [Zakeke pricing](https://admin.zakeke.com/en-US/pricing)
- **Other platforms:** Zapworks Pro is $2,640 a year (EGP 143,088). — [Zapworks](https://zap.works/pricing). Expivi Basic is €5,400 a year (yearly billing) plus onboarding, with AR only on request. — [Expivi](https://www.expivi.com/en/pricing/)
- **Route A software cost:** model-viewer (Apache-2.0) and three.js (MIT, per the vendored `LICENSE.txt`) cost $0. — [npm: @google/model-viewer](https://registry.npmjs.org/@google/model-viewer); repository `public/vendor/three/LICENSE.txt`
- **Modelling and storage costs:**
  - Freelance simple models: $20–$50 on Arabic platforms, $40–$200 Western (2021 range). — [Khamsat](https://khamsat.com/designing/3d-design-services/1982607-%D8%AA%D8%B5%D9%85%D9%8A%D9%85-%D9%86%D9%85%D9%88%D8%B0%D8%AC-%D8%AB%D9%84%D8%A7%D8%AB%D9%8A-%D8%A7%D9%84%D8%A3%D8%A8%D8%B9%D8%A7%D8%AF-3d-modeling-%D8%A8%D8%A5%D8%B3%D8%AA%D8%AE%D8%AF%D8%A7%D9%85-blender); [Sketchfab 2021](https://sketchfab.com/blogs/enterprise/cost-augmented-reality)
  - AI drafts: about $0.25–$0.80 each plus a $20–$30 a month plan. — [3D AI Studio comparison, 1 Nov 2026](https://www.3daistudio.com/3d-generator-ai-comparison-alternatives-guide/ai-3d-generator-pricing-compared)
  - R2 storage: $0.015 per GB-month, egress free. — [Cloudflare R2](https://developers.cloudflare.com/r2/pricing/)

### Inferences

| Route | One-off cash | Yearly cash | Build time (estimate) | Lock-in | Fit for ebda3 |
|---|---|---|---|---|---|
| A: in-house (model-viewer + three.js exporters on the existing preview3d builders) | ≈ EGP 0 (test phones not priced) | ≈ EGP 0 extra hosting at current scale | Pilot about 1–2 weeks, catalogue about 3–6 weeks, plus the design-approval week | None | Best. Reuses the editor, the live design texture and the Arabic UI. Must handle the Scene Viewer upload, in-app browsers, and acrylic or glass materials. |
| B: Zakeke Grow or Scale | Integration work (several weeks, estimate); no published set-up fee | EGP 71,544 (Grow) to 165,852 (Scale), plus 1.5–1.7% of customised sales; branding removal included from Grow | Several weeks (estimate) | High: designs, products and 3D assets in Zakeke; second editor | Poor. Duplicates the Fabric editor, has product caps, Arabic RTL is unverified, and it bills in USD. |
| C: hybrid (A + paid models for missing shapes) | EGP 5,420–21,680 (Arabic platforms) or 10,840–86,720 (Western), for 5–8 shapes | ≈ EGP 0, or about EGP 13,008 a year for an AI tool plan if used | A + 1–3 weeks freelancer turnaround | Low (own GLB files; get source and full rights transfer in the brief) | A good add-on to A for T-shirts, hoodies, clocks and complex CNC or laser items. |

### Gaps
- Real Zakeke integration effort and Arabic support are unknown until a trial, which the brief forbids starting.
- All build-time numbers for Route A and Route B are estimates; no published benchmark was found.
