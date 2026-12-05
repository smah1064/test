# WebAR technology options for ebda3.me and which Egyptian shoppers' phones can use them (research notes, 5 Dec 2026)

Method note: model-viewer and three.js facts were checked with Context7 on 5 Dec 2026 (library IDs `/websites/modelviewer_dev`, `/google/model-viewer`, `/mrdoob/three.js`), then cross-checked against the npm registry and the GitHub releases page. Vendor pricing comes from the vendors' own pricing pages where they could be read. Some pages blocked automated reading (speedtest.net, Opensignal, GSMA, ookla.com). They were not worked around; where only a search-result snippet was available, the note says so. Prices are converted at 1 USD = EGP 54.2 (NBE, 1 Dec 2026). EUR and GBP prices are left unconverted because no rate was given for them. Nobody was contacted, nothing was signed up for, and no credits were spent.

## 1. What the Zakeke article the owner likes recommends

### Takeaway
The Zakeke guide is a general marketing piece. It recommends WebAR (no app) over app-based AR, hyper-realistic 3D models, a seamless experience, AR reached through a QR code, and AR combined with live product customization. It names no technology (no GLB, USDZ, model-viewer, Scene Viewer or Quick Look) and ends by pitching Zakeke's own 3D & AR Viewer with a 14-day trial.

### Cited Findings
- No author or date is shown. The recommended practices are: make AR seamless and easy, use high-quality AR content, prefer WebAR to app-based AR, use hyper-realistic 3D models (from a partner if needed), and keep improving from customer feedback. — [Zakeke: How to use AR for eCommerce](https://www.zakeke.com/pillars/how-to-use-augmented-reality-for-ecommerce/)
- The use cases it lists are furniture placement and try-on of shoes, clothes, jewellery, make-up and glasses. — [Zakeke article](https://www.zakeke.com/pillars/how-to-use-augmented-reality-for-ecommerce/)
- Its only statistic is a 2018 UPS estimate that 27% of consumers returned items because they did not match the website description. It gives no conversion-lift figure. — [Zakeke article](https://www.zakeke.com/pillars/how-to-use-augmented-reality-for-ecommerce/)
- What it says about Zakeke's own product: "100% WebAR", no app downloads, works on any device, AR deployable through a QR code, live product customization combined with AR, "AI-powered Virtual Try-On", help with creating 3D models, "no IT skills required", one-click integration with Shopify and WooCommerce. — [Zakeke article](https://www.zakeke.com/pillars/how-to-use-augmented-reality-for-ecommerce/)
- No prices appear in the article, only a 14-day free trial and a demo offer. — [Zakeke article](https://www.zakeke.com/pillars/how-to-use-augmented-reality-for-ecommerce/)

### Inferences
- The article's core advice matches what the free, open-source route below gives: WebAR with no app, a QR code to hand off from desktop to phone, and AR that shows the customized product. Nothing in the article requires Zakeke itself.
- The 2018 UPS figure is about returns in general, not AR. Its date should be flagged if it is quoted to the owner.

### Gaps
- The article gives no measured results for AR on customized or print-on-demand products.

## 2. Google `<model-viewer>`: AR modes, version, automatic USDZ, runtime texture swap, licence, file sizes

### Takeaway
`<model-viewer>` 4.4.0 (9 Oct 2026, Apache-2.0, peer dependency three ^0.183.0) is the strongest free base for ebda3. It offers three AR modes: `webxr` (in-browser on Android), `scene-viewer` (Google's Android app) and `quick-look` (iOS). A texture swapped at runtime (the customer's design) **does** carry into WebXR AR and into iOS Quick Look, because a USDZ is generated on the fly when no `ios-src` is given. It **does not** carry into Scene Viewer, which downloads the original model file again from its URL.

### Cited Findings
- Latest npm version is 4.4.0, published 9 Oct 2026. Earlier releases: 4.3.1 (4 Jun 2026), 4.3.0 (1 Jun 2026), 4.2.0 (11 Mar 2026), 4.1.0 (8 Apr 2025). Licence Apache-2.0. Dependencies: `lit` ^3.2.1, `@monogrid/gainmap-js`. Peer dependency `three` ^0.183.0. — [npm registry: @google/model-viewer](https://registry.npmjs.org/@google/model-viewer)
- Release notes: 4.4.0 "Enabled Quick Look AR in third-party iOS browsers without `ios-src`" and fixed wall placement in Quick Look. 4.3.0 patched AR Quick Look transitions in WKWebView-based browsers and targets three.js r183. 4.2.0 moved to three.js r182. 4.1.0 moved hit-test to optionalFeatures "for better AR support across devices" and made the Quick Look `maxTextureSize` configurable. — [GitHub releases, google/model-viewer](https://github.com/google/model-viewer/releases)
- The latest three.js on npm is 0.187.0 (30 Oct 2026), ahead of model-viewer's r183 peer range. — [npm registry: three](https://registry.npmjs.org/three)
- `ar-modes` takes a prioritized list. The default is `webxr scene-viewer quick-look`. "Including quick-look here without an ios-src (our default) will generate a USDZ on the fly rather than downloading a separate ios-src file." — [modelviewer.dev docs (via Context7)](https://modelviewer.dev/docs/)
- `ios-src`: if it is not set, a USDZ is generated "on the fly when the AR button is pressed. This means modifications via the scene-graph API will now be reflected in Quick Look." USDZ generation "is not perfect, for instance animations are not yet supported". — [modelviewer.dev docs (via Context7)](https://modelviewer.dev/docs/)
- FAQ: WebXR is the default Android mode because it "is faster (no redownload of model), has consistent rendering, and stays in the browser, retaining all of our advanced features like annotations and material editing". Scene Viewer and Quick Look are separate apps that can be customized only through URL parameters. Material edits made in 3D mode carry into Quick Look, which "is not possible in SceneViewer due to redownloading from the original URL." — [model-viewer FAQ (via Context7)](https://modelviewer.dev/docs/faq.html)
- Scene-graph example: "Changes you made ahead of time will not be reflected in Scene Viewer, since this app downloads the original model again from its URL. iOS Quick Look will reflect your changes as long as `ios-src` is not specified." On created textures: "iOS Quick Look reflects these texture changes so long as the USDZ is auto-generated." On base-colour changes: "iOS Quick Look does not reflect these color changes as USDZ does not appear to support colors multiplied onto textures." — [modelviewer.dev scene-graph examples (via Context7)](https://modelviewer.dev/examples/scenegraph/)
- Runtime texture API: `TextureInfo.setTexture(texture)` sets `material.map` for `pbrMetallicRoughness.baseColorTexture`. Video textures are also handled. — [model-viewer source texture-info.ts (via Context7)](https://github.com/google/model-viewer/blob/master/packages/model-viewer/src/features/scene-graph/texture-info.ts)
- `prepareUSDZ()` builds the USDZ from the loaded scene with three's `USDZExporter`, removes the shadow, passes `maxTextureSize` from `ar-usdz-max-texture-size`, and returns a blob object URL of type `model/vnd.usdz+zip`. — [model-viewer source ar.ts (via Context7)](https://github.com/google/model-viewer/blob/master/packages/model-viewer/src/features/ar.ts)
- `ar-usdz-max-texture-size` defaults to "auto (no limits for maximum texture resolution)". Any number ≥16 is accepted. — [modelviewer.dev docs (via Context7)](https://modelviewer.dev/docs/)
- three.js `USDZExporter.parseAsync(scene, options)` options are `maxTextureSize` (exporter default 1024), `includeAnchoringProperties`, `onlyVisible`, `ar` anchoring, `quickLookCompatible` (works around Apple bugs FB10036297 and FB11442287, default false) and `animations`. — [three.js USDZExporter docs (via Context7)](https://github.com/mrdoob/three.js/blob/dev/docs/pages/USDZExporter.html)
- `exportScene(options)` exports the current model as glTF or GLB and returns a Blob. three's `GLTFExporter` has `binary: true` for GLB and a `maxTextureSize` option. — [modelviewer.dev docs (via Context7)](https://modelviewer.dev/docs/); [three.js GLTFExporter docs (via Context7)](https://github.com/mrdoob/three.js/blob/dev/docs/pages/GLTFExporter.html.md)
- `canActivateAR` is a read-only boolean. The `ar-status` event reports 'not-presenting', 'session-started', 'object-placed' or 'failed'. 'failed' fires whenever AR was started but none of the given modes worked. — [modelviewer.dev docs (via Context7)](https://modelviewer.dev/docs/)
- WebXR mode needs HTTPS. Inside an iframe, the iframe must grant the `xr-spatial-tracking` policy. `ar-scale="fixed"` stops resizing in all three modes. `xr-environment` (estimated lighting) affects WebXR only. — [modelviewer.dev AR example (via Context7)](https://modelviewer.dev/examples/augmentedreality/)
- Compression: Draco and KTX2 (Basis Universal) are supported. Their decoders load on demand from a Google CDN unless relocated, and the Draco decoder is ">100KB", so use it "only … when the file size savings are larger than the size of the decoder". The Meshopt decoder is not enabled by default (`meshoptDecoderLocation`). — [modelviewer.dev loading examples (via Context7)](https://modelviewer.dev/examples/loading/); [docs](https://modelviewer.dev/docs/)

### Inferences
- **Customer design → AR, mode by mode.** (a) WebXR on Android (Chrome + ARCore): swap the base-colour texture with `createTexture()`/`setTexture()` from the Fabric.js canvas export (data URL or blob URL). The change appears in AR with no server work. (b) iOS Quick Look: leave out `ios-src` and the same swapped texture is exported into a fresh USDZ when the AR button is tapped. Since 4.4.0 this also works in Chrome and other iOS browsers. (c) Scene Viewer: the change is lost, because Scene Viewer fetches `src` again. Getting the design into Scene Viewer would need a GLB of that design at an HTTPS URL. That could come from `exportScene()` uploaded to the Express server, or from a GLB built on the server. This step is engineering, not a documented model-viewer feature.
- Quick Look drops colours multiplied onto textures. A T-shirt or mug colour should therefore be baked into the same texture as the print, not applied as `baseColorFactor`.
- `ar-usdz-max-texture-size` defaults to unlimited. Setting it (for example 1024 or 2048) keeps the USDZ generated on the phone small and fast on older iPhones. This is a tuning suggestion, not a documented recommendation.
- `ar-placement="wall"` (Quick Look wall placement fixed in 4.4.0) suits canvas, posters and wall signs. Floor placement suits mugs, cushions and wood or acrylic pieces.
- Apache-2.0 allows commercial use at no cost. Because the Draco/KTX2 decoders come from a Google CDN by default, ebda3 could host them itself to avoid a third-party dependency.

### Gaps
- No official model-viewer test results for real Egyptian low-end phones were found.
- The docs do not state an upper texture size at which on-the-fly USDZ generation becomes too slow on older iPhones. This needs on-device testing.

## 3. Android: Scene Viewer, ARCore device support (Egypt's brands), fallback, Huawei

### Takeaway
Both Android AR paths (WebXR in Chrome and Scene Viewer) need an ARCore-certified phone with Google Play Services for AR. Google's list covers Samsung Galaxy A2x/A3x/A5x and the 5G A1x models, Redmi Note 14/15, Oppo Reno, numbered Realme phones, Infinix Note/Hot Pro, Tecno Camon/Pova and some Honor models. It does **not** include the cheapest LTE best-sellers: Galaxy A05/A06/A07/A15 4G/A16 4G/A17 4G, Redmi A5/13/14C/15C, Redmi Note 13 (non-Pro+), Oppo A18/A38/A58/A60, Realme C-series, Honor X7c/400 Lite, Tecno Spark and Pop, Infinix Smart. On those phones model-viewer stays a 3D viewer. Huawei phones without Google services cannot run Scene Viewer or ARCore.

### Cited Findings
- Scene Viewer needs "an ARCore supported device … running Android 7.0 Nougat (API Level 24) or later", Google Play Services for AR installed and recent, and the Google app installed and up to date. The web intent is `intent://arvr.google.com/scene-viewer/1.0?file=…#Intent;scheme=https;package=com.google.android.googlequicksearchbox;…;S.browser_fallback_url=…;end;`. — [Google: Scene Viewer](https://developers.google.com/ar/develop/scene-viewer)
- Scene Viewer `mode` values: `3d_preferred` (default) hides the "View in your space" button when Play Services for AR is missing. `ar_preferred` opens in 3D without it. `ar_only` goes to `browser_fallback_url`. The 3D modes work on phones without ARCore. — [Google: Scene Viewer](https://developers.google.com/ar/develop/scene-viewer)
- Other Scene Viewer parameters: `resizable=false` prevents scaling in AR, `link` adds a button to an external URL, and `title` is truncated after 60 characters. Models load over HTTPS. — [Google: Scene Viewer](https://developers.google.com/ar/develop/scene-viewer)
- The ARCore supported-devices page shows no "last updated" date. It says "As of November 2026, over 85% of active devices support the Depth API". Google Play devices need Android 7.0+ unless the model's row says otherwise. — [Google: ARCore supported devices](https://developers.google.com/ar/devices)
- **Samsung models listed:** Galaxy A13 5G, A14 5G, A15 5G, A16 5G, A17 5G; A20, A20e, A20s, A22, A22 5G, A23, A23 5G, A24, A25 5G, A26 5G, A27 5G; A30–A37 (including A32, A33 5G, A34 5G, A35 5G, A36 5G, A37 5G); A40, A41, A42 5G; A50–A57 5G; A60, A70, A71, A72, A73 5G, A80, A90 5G; M14 5G–M17 5G, M20–M62; all S7 to S26 and Z Fold/Flip. **Samsung models not found** by text search of the page: Galaxy A02, A03, A04, A05, A06, A07, A10, A11, A12, A14 (4G), A15 (4G), A16 (4G), A17 (4G), A21. — [Google: ARCore supported devices](https://developers.google.com/ar/devices) (page text searched on 5 Dec 2026)
- **Xiaomi models listed:** Redmi Note 7–11 families (most), Note 12 Pro/Pro+/Turbo, Note 13 Pro+, Note 14, Note 14 5G, Note 15 (all variants), POCO F/X Pro lines, Xiaomi 11T–17. **Not found:** Redmi A5, Redmi 13, Redmi 14C, Redmi 15C, Redmi 15, Redmi Note 12 (base 4G), Redmi Note 13 (base and Pro). — [Google: ARCore supported devices](https://developers.google.com/ar/devices)
- **Oppo:** Reno 2–16 families, Find X and N series, A72/A92/A93/A94/A96, A77 5G, A78 5G, A79 5G, A98 5G, A3/A5/A6/A7 Pro 5G. **Not found:** A18, A38, A58, A60. — [Google: ARCore supported devices](https://developers.google.com/ar/devices)
- **Realme:** realme 5–16 numbered lines (most), Narzo 60x/70, GT and P lines. The only C-series model is C63 5G. — [Google: ARCore supported devices](https://developers.google.com/ar/devices)
- **Infinix:** Note 6–12, Note 30/40/50 families, HOT 40 Pro, HOT 50 Pro+, HOT 60 Pro/Pro+/60i, HOT 70, Zero series. **Not found:** Smart series. **Tecno:** Camon 12 Pro to Camon 50, Pova 2–8, Phantom, SPARK 20 Pro+/30 Pro/40 Pro+/Slim 5G. **Not found:** base Spark or Pop models. — [Google: ARCore supported devices](https://developers.google.com/ar/devices)
- **Honor:** Honor 70/90/200/400/600 (and Pro), Magic 4–8 Pro/Lite, Magic V, X9c Smart, X9d. **Not found:** X7c, 400 Lite. **Huawei:** only older Google-services-era phones (Mate 20, P20/P30, Nova 3/4, Y9 2019). — [Google: ARCore supported devices](https://developers.google.com/ar/devices)
- **Vivo:** mostly 5G Y/V/X/T models (Y27 5G, Y36 5G, Y100, Y200, V25–V80, X-series). **Not found:** Y03, Y17, Y19, Y28. — [Google: ARCore supported devices](https://developers.google.com/ar/devices)
- Huawei: Scene Viewer's AR needs Google Play Services for AR, so phones without Google services lack the dependency. No official source confirms how model-viewer behaves on HarmonyOS/AppGallery phones; one Babylon.js forum post reports an AR demo failing to open on a Huawei/Honor HarmonyOS 3 device. — search-result summary of [Google Scene Viewer docs](https://developers.google.com/ar/develop/scene-viewer) and [Babylon.js forum](https://forum.babylonjs.com/t/official-ar-display-case-failed-to-open/56795) (anecdotal)

### Inferences
- In Egypt, the cutoff is roughly "5G or mid-range = AR; 4G entry level = 3D only". Counterpoint reports the 4G Galaxy A06/A16 as key MEA models and the A07 4G as the top Android model in Q1 2026 (section 8). The very phones Egyptian buyers favour are therefore the ones that miss AR.
- On a phone without ARCore, `canActivateAR` is false and model-viewer hides its AR button, so the shopper still gets an inline, rotatable 3D view of their design. ebda3 should design the feature as "3D preview for everyone, AR for those who can". It should not promise AR to all shoppers.
- Chrome's WebXR `immersive-ar` on Android is backed by ARCore (Google Play Services for AR). WebXR and Scene Viewer therefore reach the same set of phones. This was not verified in a source fetched in this session.

### Gaps
- Google publishes no install-base share of ARCore phones in Egypt. The page's "85%" figure is the share of ARCore phones that support Depth, not the share of all phones.
- No Huawei AR Engine web route was found. Huawei's share in Egypt is not broken out by StatCounter.

## 4. iOS: AR Quick Look with USDZ

### Takeaway
On iPhone, AR Quick Look opens USDZ files from Safari (iOS 12+), and model-viewer 4.4.0 now also opens it from Chrome and other iOS browsers without a pre-made USDZ. Practically every iPhone in use can show the customer's design in AR, if the USDZ is generated in the browser.

### Cited Findings
- Apple: "Requires a device running iOS 12 or iPadOS 12, or later, or visionOS 1 or later." Safari, Messages, Mail, News and Notes use Quick Look for USDZ. On visionOS 26, Safari has an inline HTML `<model>` element. — [Apple: AR Quick Look](https://developer.apple.com/augmented-reality/quick-look/)
- Quick Look supports Apple Pay and custom actions or banners through URL fragment parameters (e.g. `#callToAction=…&checkoutTitle=…&price=…&allowsContentScaling=0`, `#custom=<html>&customHeight=large`). — [Apple: AR Quick Look](https://developer.apple.com/augmented-reality/quick-look/)
- Web markup: an `<a rel="ar">` must wrap exactly one `<img>` or `<picture>`. USDZ must be served as `model/vnd.usdz+zip`. Support can be tested with `document.createElement("a").relList.supports("ar")`, though WebKit bugs report wrong answers in third-party iOS browsers. — search-result summary of [WebKit blog: Viewing AR assets in Safari for iOS](https://webkit.org/blog/8421/viewing-augmented-reality-assets-in-safari-for-ios/) (2018 post)
- model-viewer 4.4.0 (9 Oct 2026) "Enabled Quick Look AR in third-party iOS browsers without `ios-src`". — [GitHub releases](https://github.com/google/model-viewer/releases)

### Inferences
- With iOS at 16.54% of Egyptian mobile traffic (section 8), Quick Look reaches about one visitor in six. Because the USDZ is built on the phone from the live scene, ebda3 needs no USDZ pipeline on the server.
- ARKit's chip requirement (generally reported as A9 or later, i.e. iPhone 6s onward) was not confirmed from an Apple page in this session. Any iPhone still in use on a recent iOS is far newer than that, so iPhone coverage can be treated as about 100% of iOS visitors, with the device floor flagged as unverified.

### Gaps
- No Apple source fetched this session states chip or device requirements for AR Quick Look, or file-size limits for USDZ.

## 5. WebXR in browsers and its limits

### Takeaway
WebXR AR works only on Chromium browsers on ARCore Android phones (Chrome, Samsung Internet partial). It does not work on any iPhone browser, and Apple says `immersive-ar` is unsupported on iOS and visionOS. Chrome alone holds 82% of Egyptian mobile browsing, so WebXR can be the main Android path, backed by Scene Viewer.

### Cited Findings
- caniuse WebXR Device API: Chrome for Android partial support (158); Samsung Internet partial (12.0–31); Safari on iOS not supported (3.2–27.2); Safari macOS disabled by default (13–27.3); Firefox disabled by default (77–164); UC Browser (Android) not supported; global 78.13%. — [caniuse: WebXR](https://caniuse.com/webxr)
- caniuse lists iOS Safari without the WebXR AR feature through 26.5. An Apple engineer stated on the developer forums that WebXR "immersive-ar" sessions are not supported on visionOS or iOS. — search-result summary of [caniuse: WebXR AR](https://caniuse.com/wf-webxr-ar) and [Apple Developer Forums WebXR threads](https://developer.apple.com/forums/thread/743655) (thread not opened; exact thread uncertain)
- Egypt mobile browser share, Nov 2026: Chrome 82.37%, Safari 12.66%, Samsung Internet 3.14%, UC Browser 0.5%, Opera 0.48%, Firefox 0.32%. — [StatCounter: mobile browser share Egypt](https://gs.statcounter.com/browser-market-share/mobile/egypt)
- WebXR needs HTTPS and the `xr-spatial-tracking` permission inside iframes. — [modelviewer.dev AR example](https://modelviewer.dev/examples/augmentedreality/)

### Inferences
- In-app browsers (Facebook/Instagram/TikTok WebViews, which drive much Egyptian e-commerce traffic) may not expose WebXR or may block the Scene Viewer intent. A "Open in Chrome/Safari" prompt or a QR code may be needed. This is untested and should be checked on real devices.
- Because WebXR keeps the session in the page, it is the only Android route where the customer could still edit the design (e.g. switch colours) while in AR.

### Gaps
- No Egypt-specific numbers were found on in-app browser traffic share or on WebXR behaviour inside Facebook/Instagram WebViews.

## 6. Image, face and body tracking WebAR (MindAR, Zappar, 8th Wall) and browser virtual try-on

### Takeaway
8th Wall's hosted platform closed to developers on 28 Feb 2026. Hosted projects stay online until 28 Feb 2027, and a free, closed-source engine binary (with face effects and image targets) plus some open-source tooling replaces it. MindAR is free (MIT) but unmaintained since Jan 2024. Zappar charges $315/month for commercial use. Placing a hat or cap on a face in the browser is achievable. T-shirt try-on with body tracking in the browser is not realistic for ebda3 now: no mainstream Web AR SDK sells it at a published price, and Snap's cloth try-on runs through Camera Kit at unpublished pricing.

### Cited Findings
- 8th Wall: "End of platform access" 28 Feb 2026, after which no account creation, login, project editing or export. Hosted projects stay online until 28 Feb 2027, then hosting is decommissioned and data deleted. — [Niantic Spatial: Next chapter](https://info.nianticspatial.com/blog/next-chapter)
- 8th Wall engine: a free, closed-source "distributed 8th Wall Engine" binary that includes World Effects, Face Effects, Image Targets, Sky Effects and Absolute Scale. It excludes VPS, Lightship Maps and Hand Tracking, and may not be modified, recompiled or redistributed in altered form. Open-sourced pieces: the Standalone Runtime/ECS, a desktop app, an MCP server, docs and samples. The licence was "still being finalized" at publication. — [Niantic Spatial: engine distribution and open-source plans](https://info.nianticspatial.com/blog/8th-wall-update-engine-distribution-and-open-source-plans); [8th Wall migration FAQ](https://www.8thwall.com/docs/migration/faq/)
- npm `@8thwall/engine-binary` 1.0.0 was published 3 Apr 2026 with licence "See LICENSE". — [npm registry: @8thwall/engine-binary](https://registry.npmjs.org/@8thwall/engine-binary)
- A claim that the core was released under MIT appears only in a secondary wiki and was not confirmed against Niantic. — [VRARwiki: 8th Wall](https://vrarwiki.com/wiki/8th_Wall) (unverified); press coverage: [Road to VR](https://roadtovr.com/niantic-webar-platform-8th-wall-open-source/)
- MindAR: npm `mind-ar` latest 1.2.5, published 16 Jan 2024, MIT. It offers image tracking and face tracking based on the MediaPipe face mesh. — [npm registry: mind-ar](https://registry.npmjs.org/mind-ar); [GitHub hiukim/mind-ar-js](https://github.com/hiukim/mind-ar-js)
- Zappar: `@zappar/zappar` 4.4.0 (11 Jun 2026) is "Proprietary". The `@zappar/zappar-threejs` wrapper 4.3.0 (16 Dec 2025) is MIT. — [npm: @zappar/zappar](https://registry.npmjs.org/@zappar/zappar); [npm: @zappar/zappar-threejs](https://registry.npmjs.org/@zappar/zappar-threejs)
- ZapWorks plans:
  - Developer: $12.99/month (EGP 704) or $64.99/year (EGP 3,522), non-commercial only, with a ZapWorks splash screen.
  - Pro: $315/month (EGP 17,073) or $2,640/year (EGP 143,088). Includes 12k views/year; extra views $30 (EGP 1,626) per 1,000. The self-hosting row shows 1 domain, 100k views/year and $2.5 (EGP 135.5) per extra 1,000.
  - Enterprise: custom, and required for companies with more than $10M revenue.
  - Tracking: image, face and world. — [ZapWorks pricing](https://zap.works/pricing/)
- Banuba's Web AR SDK pricing comparison (20 Oct 2026) covers nine vendors:
  - Blippar: pay-as-you-go from $0.01 per 1,000 views (EGP 0.54).
  - MyWebAR: Pro $39/month (EGP 2,114) or $25/month yearly (EGP 1,355); Ultimate $399/month (EGP 21,626).
  - Onirix: €90 to €598/month.
  - Hololink: €9 to €99/month.
  - AR.js: free (MIT; marker and location only).
  - Banuba: unpublished, priced by monthly active users.
  - 8th Wall: free.
  - None of the nine vendors names a body-tracking product. Only Banuba is described as covering virtual try-on. — [Banuba: Web AR SDK pricing 2026](https://www.banuba.com/blog/web-ar-sdk-pricing)
- Snap (Apr 2026): Lens Studio's Clothing Try-On uses 3D Body Mesh, Body Tracking and Cloth Simulation, and Camera Kit embeds Lenses in iOS, Android and web apps. No Camera Kit price was found. — search-result summary of [Snap AR blog, 27 Apr 2026](https://ar.snap.com/blog/ar-virtual-try-on-ecommerce-lens-studio)
- Zakeke sells Virtual Try-On as an add-on "starting from $40" (EGP 2,168). The billing period is not stated. — [Zakeke pricing](https://admin.zakeke.com/en-US/pricing)

### Inferences
- **Caps and hats** are feasible with face-tracking WebAR: the free 8th Wall binary's Face Effects, MindAR (free but stale), or Zappar (paid). Showing a customer's design on a cap would need the same live texture swap on a cap mesh. It also needs camera permission and a good camera, so it would work less well on entry-level Egyptian phones than plain 3D.
- **T-shirts and hoodies:** real-time body-tracked cloth in the browser would need Snap Camera Kit or an enterprise vendor at unpublished prices. A cheaper middle ground is a "flat" AR or 3D view of the garment (on a hanger or mannequin mesh) through model-viewer, or AI-generated try-on photos (not AR).
- **Image tracking** (e.g. a printed poster or card coming to life when scanned) is a different, post-purchase marketing feature, not a pre-purchase preview.
- With 8th Wall hosting ending 28 Feb 2027 and its binary licence unfinished, ebda3 should not build on hosted 8th Wall.

### Gaps
- The final licence text for the 8th Wall engine binary (commercial terms) was not found.
- No published price exists for Snap Camera Kit for Web, Banuba, or enterprise body-tracking try-on.
- MindAR's GitHub activity after the Jan 2024 npm release was not checked (the GitHub API was not reachable from this session).

## 7. Paid AR platforms for shops: cost, custom Node.js site support, customer-designed textures

### Takeaway
Zakeke is the only researched platform that combines a customer design tool with 3D/AR and publishes prices: $59–$299.90/month (EGP 3,198–16,255) plus 1.5–1.9% per customized sale, with AR on all plans and an API for custom sites. It would duplicate ebda3's own Fabric.js editor, though. Sketchfab ($15/month) and Vectary (AR only on its custom-priced Business plan) are viewers for fixed models. Threekit publishes no prices and appears to have moved to CPQ. For ebda3, whose editor already makes the design texture, a paid platform mainly adds cost.

### Cited Findings
- **Zakeke plans** (per month billed annually / billed monthly / published products / fee on custom sales):
  - Starter: $59 (EGP 3,198) / $69.90 (EGP 3,789) / 10 products / 1.9%.
  - Grow: $110 (EGP 5,962) / $129.90 (EGP 7,041) / 50 products / 1.7%.
  - Scale: $255 (EGP 13,821) / $299.90 (EGP 16,255) / 100 products / 1.5%.
  - Enterprise: custom, 0% fee, aimed at companies with $10M+ revenue. — [Zakeke pricing](https://admin.zakeke.com/en-US/pricing)
- **Zakeke fee and feature terms:**
  - The fee has a $0.03 (EGP 1.63) minimum and is charged "ONLY FOR PRODUCTS SOLD VIA ZAKEKE". It does not apply to the 3D/AR Viewer.
  - Augmented Reality and 3D Preview are included on all plans. "Pro 3D & AR Viewer" features cost $29.90 (EGP 1,621).
  - API & Webhooks are included on all plans. Customer uploads (image, PDF, EPS, AI) and text tools are on all plans.
  - Other add-ons: remove branding $14.90/month (EGP 808); extra users $4.90/month (EGP 266); 14-day free trial; 15% annual discount. — [Zakeke pricing](https://admin.zakeke.com/en-US/pricing)
- Zakeke presents its API as a way to add customization, a 3D configurator and order management to "any ecommerce platform", "fully compatible with headless" setups. Listings say buyers can "place" personalized products at home in AR. — search-result summary of [zakeke.com](https://zakeke.com) and its [Shopify app listing](https://apps.shopify.com/zakeke-interactive-product-designer) (API docs not opened)
- **Vectary:** the official pricing page lists Free, Starter, Team and Business tiers. "App-free Augmented Reality", WebXR and the Viewer API appear only under Business (custom pricing, contact sales). Starter and Team prices did not appear in the extracted text, and the page's "$25/month" against Free looked like an extraction error. — [Vectary pricing](https://www.vectary.com/pricing). A third-party listing gives paid plans from $12/month (EGP 650). — [Toolradar: Vectary pricing](https://toolradar.com/tools/vectary/pricing) (unofficial)
- **Sketchfab:** Basic free (100 MB per model); Pro $15/month billed yearly = $180/year (EGP 813/month, EGP 9,756/year; 200 MB); Premium and Enterprise by quote (500 MB). Plans list "App-free AR" and automatic glTF/USDZ "Model conversion", plus a JavaScript Viewer API "to build interactive applications and product configurators". Per-plan checkmarks were not clear in the extracted page. — [Sketchfab plans](https://sketchfab.com/plans)
- **Threekit:** no public pricing (TrustRadius: "no pricing plans listed"). One unofficial listing says "Starting Price: $500" (EGP 27,100). A third-party site reports Threekit announced "AI-Native CPQ" on 1 Oct 2026 and now sells by demo only. — [TrustRadius](https://www.trustradius.com/products/threekit/pricing); [SoftwareSuggest](https://www.softwaresuggest.com/threekit/pricing) (unverified); [StartupStash](https://startupstash.com/alternatives/threekit/) (secondary)

### Inferences
- **Zakeke for ebda3:** adopting it would mean running Zakeke's customizer next to or instead of ebda3's Fabric.js editor, paying 1.5–1.9% on every custom sale on top of the monthly fee, and sending customers' designs to a third party. ebda3 sells mainly in EGP and takes prepayment by Vodafone Cash or InstaPay, so Zakeke would have to be wired through its API, not a plug-in. The 10–100 product caps also bind a catalogue with many product types.
- **Sketchfab and Vectary** host fixed models. Showing a design that changes per customer would need runtime texture changes through their viewer APIs, which their pricing pages do not confirm. Their AR uses the same Scene Viewer and Quick Look underneath, so they would not reach more Egyptian phones than model-viewer does.
- No paid platform makes AR work on a phone without ARCore. Device coverage (section 8) is the same whichever vendor is chosen.

### Gaps
- Not researched in the time available: Shopify AR (Shopify-only, so not usable on a custom Express site), Kivicube, Cylindo, Emersya and Marxent prices.
- Zakeke's per-model 3D creation cost, and whether its AR shows the 2D-customized design on all product types, are not on the pricing page.
- Whether the Sketchfab Viewer API can replace textures at runtime on the Pro plan was not confirmed.

## 8. Egypt's smartphone market and the estimated share of ebda3 mobile visitors who can open AR

### Takeaway
Egyptian mobile web traffic in Nov 2026 was 83.4% Android and 16.5% iOS. By vendor it was Samsung 24.3%, Oppo 18.5%, Apple 16.5%, Xiaomi 13.3%, Realme 7.7%, Infinix 4.2% and others 15.6%. Most Android phones sold are entry-level 4G models that are not ARCore-certified. A rough estimate: about 35–60% of ebda3's mobile visitors could open AR (iOS ~16.5% plus about a quarter to a half of Android users). Everyone else would see a 3D view only.

### Cited Findings
- Mobile OS share in Egypt, Nov 2026: Android 83.44%, iOS 16.54%, Linux 0.01%. — [StatCounter: mobile OS share Egypt](https://gs.statcounter.com/os-market-share/mobile/egypt)
- Mobile vendor share in Egypt, Nov 2026: Samsung 24.31%, Oppo 18.45%, Apple 16.54%, Xiaomi 13.29%, Realme 7.66%, Infinix 4.17%. Vivo, Tecno, Honor, Huawei and others (15.58% combined) are not broken out. — [StatCounter: mobile vendor share Egypt](https://gs.statcounter.com/vendor-market-share/mobile/egypt)
- StatCounter measures web page views, not shipments. A Sept 2026 snapshot gave Samsung 23.89%, Oppo 17.08%, Apple 16.58%, Xiaomi 12.22% and Realme 7.64%. — search-result summary of [StatCounter vendor Egypt](https://gs.statcounter.com/vendor-market-share/mobile/egypt)
- Canalys (now part of Omdia), Q2 2025 (dated Aug 2025): Egypt's smartphone shipments grew 21% YoY, the fastest in Africa. In Africa, sub-$100 phone shipments rose 38% and ASPs have fallen since 2023. Xiaomi gained 14% share in Africa with channel expansion in Nigeria and Egypt. Oppo runs 14 stores in Egypt. Models named: Galaxy A06, HONOR X7c, HONOR 400 Lite. — [Business Today Egypt, 24 Aug 2025](https://www.businesstodayegypt.com/amp/4/6653/Egypt-emerges-as-Africa%E2%80%99s-top-smartphone-market-as-region-defies)
- Counterpoint: the Galaxy A16 5G was the best-selling Android phone of 2025 and the Galaxy A06 4G ranked sixth. The A16 4G and A06 (LTE) "continue to remain key models in emerging markets like … the Middle East and Africa". In Q1 2026 the Galaxy A07 4G was the top Android phone and the Redmi A5 was #10 globally. In Q2 2026 the Galaxy A17 4G was in the global top 10. — search-result summaries of [Counterpoint top-10 best sellers](https://www.counterpointresearch.com/en/insights/global-smartphone-sales-top-10-best-sellers), [Android Authority Q1 2026](https://www.androidauthority.com/q1-2026-best-selling-phones-3663434/) and [Android Authority 2025](https://www.androidauthority.com/best-selling-smartphones-2025-samsung-apple-3636358/)
- Counterpoint's Q1 2026 MEA report includes Egypt brand trends and top models, but country data is paywalled. — [Counterpoint MEA report Q1 2026](https://counterpointresearch.com/en/reports/mea-smartphone-market-report-q1-2026)
- Of the named best-sellers, the Galaxy A16 5G and A17 5G are on the ARCore list. The Galaxy A06, A07, A16 4G, A17 4G, Redmi A5, Honor X7c and Honor 400 Lite are not. — [Google: ARCore supported devices](https://developers.google.com/ar/devices) (text search, 5 Dec 2026)

### Inferences
- **Estimate method (rough, for planning only).** Android brand shares are re-based to Android only. Each brand gets an assumed ARCore-capable fraction, judged from which of its model lines are on Google's list:
  - Samsung (~29% of Android): ~50%.
  - Oppo (~22%): ~30%, since budget A-series dominate and the Reno line is supported.
  - Xiaomi (~16%): ~35%, since Redmi base and A models are excluded and Note 14/15 are included.
  - Realme (~9%): ~25%, since the C-series dominates.
  - Infinix (~5%): ~35%.
  - Others (~19%: Vivo, Tecno, Honor, Huawei, unknown): ~25%.
  - Result: about 35% of Android visitors, with a plausible range of 25–50%.
  - On all mobile visitors: iOS 16.5% plus Android 83.4% × 25–50% = **~37–58% could open AR (central ~46%)**. The remaining ~42–63% get the 3D viewer only.
- Within the AR group, iPhone users (~16.5 points) get the customer's design in AR through auto-USDZ. Android ARCore users in Chrome (~21–42 points) get it through WebXR. Android users who land in Scene Viewer instead (other browsers or WebXR failure) see the design only if ebda3 serves a per-design GLB URL.
- Better data from ebda3's own analytics (user-agent device models) would replace this estimate within weeks of launch.

### Gaps
- No public 2025–2026 Egypt model-level sales ranking (Counterpoint, IDC, GfK, Jumia best-sellers) was found. The brand-by-brand ARCore fractions above are judgements, not measured data.
- StatCounter does not break out Vivo, Tecno, Honor or Huawei in Egypt.

## 9. Performance limits: GLB size, polygons, textures, and loading over Egyptian mobile data

### Takeaway
Google's Scene Viewer guidance is the clearest benchmark. Aim for 30k–50k triangles (100k maximum), textures of 2048×2048 or less, at most 10 materials, and a file of 10 MB or less (the validator errors above 15 MB). For ebda3's simple shapes (mug, cushion, flat canvas, T-shirt), a 1–3 MB GLB with a 1024–2048 px design texture is realistic. That loads in roughly 1–5 s on Egyptian 4G/5G, whose speeds are reported at about 11–80 Mbps depending on the measurement.

### Cited Findings
- Scene Viewer asset guidance:
  - Triangles: "The recommended limit is 100,000 triangles", 30,000–50,000 ideal.
  - Materials: 10 recommended (2 may use alpha); 1 mesh per material.
  - Textures: max 2048×2048; PNG-24 or PNG-8, JPG preferred when there is no transparency; sRGB.
  - Joints and UVs: 254 joints (hard limit); 1 UV set per mesh.
  - Size: 10 MB recommended ("Bigger models may result in poor user experience"); the validator errors above 15 MB.
  - Format: glTF 2.0/GLB with `KHR_materials_unlit` and `KHR_texture_transform`; morph targets and vertex colours are flagged as errors.
  - Units: 1 unit = 1 m, +Y up, front faces +Z. — [Google: Scene Viewer](https://developers.google.com/ar/develop/scene-viewer)
- three.js `USDZExporter` defaults to `maxTextureSize` 1024. model-viewer's `ar-usdz-max-texture-size` defaults to no limit. — [three.js USDZExporter docs (via Context7)](https://github.com/mrdoob/three.js/blob/dev/docs/pages/USDZExporter.html); [modelviewer.dev docs (via Context7)](https://modelviewer.dev/docs/)
- The Draco decoder is >100 KB, so use Draco only when the saving is bigger than that. KTX2 and Draco decoders load from a Google CDN by default. — [modelviewer.dev loading examples (via Context7)](https://modelviewer.dev/examples/loading/)
- Egypt mobile speeds. Direct pages from Ookla, Opensignal and GSMA blocked automated reading (403), so these figures come from search-result snippets:
  - Ookla, via Arab Finance: average mobile download ~56.45 Mbps by end-2025. — [Arab Finance](https://arabfinance.com/en/News/newdetails/42337)
  - GSMA: the median mobile download "more than doubled to 82.49 Mbps" after the June 2025 5G launch, and Egypt rose to 69th on the Speedtest Global Index (period unclear). — [GSMA](https://www.gsma.com/get-involved/gsma-membership/gsma_resources/5g-helped-egypt-and-tunisia-uplift-mobile-performance-to-new-levels/)
  - Opensignal Q2 2026: WE download speed 25.45 Mbps. — [Opensignal Egypt](https://insights.opensignal.com/2026/09/egypt-at-the-convergence-crossroads-and-what-it-means-for-the-mobile-market/dt)
  - speedof.me: median 11.5 Mbps from about 1k browser tests. — [speedof.me Egypt](https://speedof.me/internet-speed/egypt) (small sample)

### Inferences
- **Load times** (file size × 8 ÷ speed, ignoring latency):
  - A 2 MB GLB: ~1.5 s at 11.5 Mbps, ~0.6 s at 25 Mbps.
  - A 10 MB GLB: ~7 s at 11.5 Mbps, ~3.2 s at 25 Mbps.
  - Egyptian mobile data is usually sold in capped GB bundles, so small files also matter for cost to the shopper (bundle structure not researched here).
- **Suggested budget for ebda3:** one shared base GLB per product type (mug, cushion, canvas, T-shirt) of under ~1–2 MB, Draco- or Meshopt-compressed only if that pays off. The customer's design is applied as a texture made in the browser (1024 px for most items, 2048 px for posters and canvas) and never re-downloaded. Show a poster image first and load the model only when the shopper taps "View in 3D/AR".
- For Scene Viewer per-design GLBs, the server would build and cache one GLB per order or design. It should keep the texture at 2048 px or less to stay inside Google's limits.

### Gaps
- The current Speedtest Global Index median for Egypt (Nov 2026) could not be read because speedtest.net blocks automated fetching.
- No measured model-viewer load or USDZ-generation times on Egyptian entry-level phones were found. This needs testing on, for example, a Galaxy A06 (3D only), a Galaxy A16 5G (ARCore) and an older iPhone.
