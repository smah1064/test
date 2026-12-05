# Put customers' own designs on their walls

*Update, 5 Dec 2026: under the owner's new rule in `CLAUDE.md`, editor features are coded by the «editor» chat (second account, brief `docs/handoff/editor.md`), not the main chat. The picture still comes first from the UI/UX account. Where this page says "main chat" for the editor or its 3D preview, read «editor» chat. The shop pages, server and dashboard stay with the main chat.*

*Research chat, 5 Dec 2026. Prices are in EGP at 1 USD = EGP 54.2, with the original currency in brackets. Euro prices stay in euros. "Estimate" means our own judgement, not a published figure.*

**How hard:** medium, not hard. The hardest part is already built. About 100 of ebda3's 121 products already have a true-size 3D model, drawn in code, with the customer's own design on it. What is missing is the hand-off: turning that 3D view into a file the phone's AR viewer can open, plus an AR button and messages for phones that cannot do AR. All of this can be done with free tools, mainly Google's `<model-viewer>` (version 4.4.0, 9 Oct 2026). **How long:** about 1 week for the UI/UX picture and your yes, then 1–2 weeks for the main chat to build a pilot and test it on real phones. **A pilot can be live about 3–4 weeks after you say go.** After 4–6 weeks of measuring, the other wall and table products take another 2–4 weeks, so **the whole programme takes about 2–3 months**. These times are our estimates, because no published benchmark exists. The software costs about **EGP 0**. Zakeke would cost **EGP 71,544–165,852 a year plus 1.5–1.7% of every customised sale**. Zakeke's ideas fit ebda3, but its product would duplicate the shop's own editor. Start with **wall pieces** (framed posters, canvas prints, calligraphy panels), where size on the wall is the customer's biggest doubt, and leave T-shirts for last. There are two honest limits. First, only **roughly a third to a half of Egyptian phone visitors** have a phone that can open AR; everyone else keeps the 3D view. Second, independent studies find that AR lifts sales **modestly**, mainly for big, pricey or unfamiliar items. It does not deliver the "94%" lift in vendor marketing.

**Your decisions (5 Dec 2026):** you chose to build in house (Route A), "best quality and rich". You kept the six pilot products for now, with more to come later. You also said yes to the design request, which is now open as [smah1064/test#323](https://github.com/smah1064/test/issues/323) for the UI/UX account. "Rich" adds these proposals to the picture:

- size lines on the 3D view;
- a quick way to change size or frame and look again;
- a sample-room view for phones that cannot do AR;
- the QR code for computer visitors, moved into the pilot;
- possibly the button on the product page.

They make the pilot build about **2–3 weeks instead of 1–2** (estimate). You then said "Yes include all 5" (5 Dec 2026), so all five are now part of the design ([comment on #323](https://github.com/smah1064/test/issues/323#issuecomment-7438216595)).

## About 100 products already have true-size 3D, so AR is the missing last step

ebda3 starts further ahead than most shops that add AR. The editor's live-preview window has a 3D tab. It is built on three.js (version r160, stored on the site) and **draws each product in code at its real size, in inches, with the customer's design laid on it** ([GH preview3d.js](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L1-L11)). Of the **121 products** in the catalogue:

| Group | Products | 3D today |
|---|---|---|
| True-size 3D shape | **About 100**: posters, canvases, mugs, glasses, laser and CNC pieces, signs, cushions, the cap and more | Yes |
| Photo on a gently bent card | **16 clothing and textile items**: T-shirts, hoodies, tote, apron, tablecloth, paper bags and similar ([GH preview3d.js](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L775-L800)) | Not a real 3D shape |
| 3D tab hidden by your decision of 28 Nov | **The four lanterns** ([GH products.js](https://github.com/smah1064/test/blob/a8485530/src/products.js#L3663-L3665)) | No |

The shop has no 3D files and no AR code today ([GH repository](https://github.com/smah1064/test/tree/a8485530)). For most products, AR therefore needs no new 3D models. **It needs an export of the scene the customer is already looking at.**

The free tool for the hand-off is `<model-viewer>`. Its Apache-2.0 licence allows commercial use at no cost ([npm](https://registry.npmjs.org/@google/model-viewer)).

- **Android, in Chrome:** it opens AR inside the web page (WebXR).
- **iPhone:** it builds Apple's AR file (USDZ) on the phone and opens Apple's AR Quick Look.

**Both routes show the customer's live design, with no work on the server** ([model-viewer docs](https://modelviewer.dev/docs/); [scene-graph examples](https://modelviewer.dev/examples/scenegraph/)). The October 2026 release also made Quick Look work from Chrome and other iPhone browsers, and fixed wall placement ([GitHub releases](https://github.com/google/model-viewer/releases)). The site already stores a QR-code library, which covers "scan to see it on your phone" for visitors on a computer ([GH public/vendor](https://github.com/smah1064/test/tree/a8485530/public/vendor)).

Five problems make the job medium rather than easy. Each one has a known fix:

| Problem | What goes wrong | Fix |
|---|---|---|
| **Wrong size** | Most non-laser products are drawn at the standard size, and smaller sizes are shown by moving the camera back. The framed poster's model is 45×60 cm even when the customer picks 30×40 cm ([GH preview3d.js](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L2992-L2996)). In AR, that poster would look 50% too big. | The export must use the size the customer chose. Check it with a tape measure on a real wall. |
| **Android browsers other than Chrome** | Google's Scene Viewer app downloads the original file again, so it loses the customer's design ([model-viewer examples](https://modelviewer.dev/examples/scenegraph/)). | For the pilot, support Chrome only. Chrome has 82% of Egyptian phone browsing (Nov 2026) ([StatCounter](https://gs.statcounter.com/browser-market-share/mobile/egypt)). Later, the server can keep a short-lived copy of the design file. |
| **Instagram and Facebook on iPhone** | Their in-app browsers break AR Quick Look while still reporting that it works ([WebKit bug 240117](https://bugs.webkit.org/show_bug.cgi?id=240117)). | Detect these browsers and show an "open in Safari" message. |
| **Glass, clear acrylic, gloss** | AR viewers support few material effects. Scene Viewer supports only two glTF extensions ([Google Scene Viewer](https://developers.google.com/ar/develop/scene-viewer)). | Start with paper, canvas and wood. Simplify glass and acrylic later. |
| **Colours** | The shop's preview turns off tone mapping so the print shows its true colours ([GH preview3d.js](https://github.com/smah1064/test/blob/a8485530/public/js/preview3d.js#L2878-L3049)). AR viewers light the scene their own way, and iPhone AR has been reported to look darker ([Apple forums](https://developer.apple.com/forums/thread/707794)). | Present AR as a check of size and place. The print-colour proof stays the colour reference. |

Two more points matter for the main chat:

- **The library must be stored on ebda3.me.** The shop's security rules only allow scripts from the site itself ([GH security.js](https://github.com/smah1064/test/blob/a8485530/src/security.js#L16-L44)).
- **The camera setting may block AR inside the page on Android.** The shop's shop pages set `camera=()` ([GH security.js](https://github.com/smah1064/test/blob/a8485530/src/security.js#L67-L87)). Whether this blocks in-page AR is unverified and needs a phone test.

Arabic is safe. The design reaches the 3D view as finished pixels, so Arabic letters cannot break. The AR screens on Android and iPhone follow the phone's own language.

## Roughly a third to a half of Egyptian phone visitors can open AR

**iPhones:** almost all of them can show AR. AR Quick Look needs iOS 12 or later ([Apple](https://developer.apple.com/augmented-reality/quick-look/)). The catch is that iPhones are a small share of Egyptian phone browsing, and the share moves a lot: **16.5% in Nov 2026**, 12.0% in Aug and 8.9% in June, all from the same source ([StatCounter](https://gs.statcounter.com/os-market-share/mobile/egypt)).

**Android is the hard part.** Both Android AR routes need a phone that Google has certified for ARCore, its AR system ([Google ARCore devices](https://developers.google.com/ar/devices); [Scene Viewer](https://developers.google.com/ar/develop/scene-viewer)). We searched Google's list on 5 Dec 2026:

- **On the list:** Galaxy A16 5G and A17 5G; the Galaxy A2x, A3x and A5x lines; Redmi Note 14 and 15; Oppo Reno; numbered Realme phones; Infinix Note; Tecno Camon.
- **Not on the list:** the cheap 4G best-sellers. These are Galaxy A06, A07, A16 4G and A17 4G; Redmi A5, 14C and 15C; Oppo A18 to A60; Realme C-series; Honor X7c; Tecno Spark; Infinix Smart.
- **Huawei phones without Google services** cannot use either route.

These cheap models are what sells. The Galaxy A07 4G was the world's top Android phone in Q1 2026 ([Android Authority](https://www.androidauthority.com/q1-2026-best-selling-phones-3663434/)). In Q2 2025, Canalys reported Africa's shipments of phones under $100 up 38%, and Egypt's shipments up 21% ([Business Today Egypt, Aug 2025](https://www.businesstodayegypt.com/amp/4/6653/Egypt-emerges-as-Africa%E2%80%99s-top-smartphone-market-as-region-defies)).

We combined each brand's share of Egyptian phone browsing (Samsung 24%, Oppo 18%, Apple 17%, Xiaomi 13%, Realme 8%, Nov 2026 ([StatCounter](https://gs.statcounter.com/vendor-market-share/mobile/egypt))) with which of its phone lines are on Google's list. The result is an **estimate of 37–58% of phone visitors (about 46% in the middle) who can open AR.** With June's lower iPhone share, the range is about 32–54%. This is our judgement, not measured data. The shop's own analytics will replace it within weeks of launch.

The rule that follows: **3D for everyone, AR for those who can.** `<model-viewer>` shows its AR button only on phones that can use it ([model-viewer AR examples](https://modelviewer.dev/examples/augmentedreality/)). Everyone else keeps today's 3D view, so the shop should never promise AR to every customer.

**Social traffic adds a second gap.** On iPhone, Instagram and Facebook open links in their own browser, and AR Quick Look fails there. The Apple forum reports date from 2020–2021, and we found no 2026 statement that this is fixed ([Apple forums](https://developer.apple.com/forums/thread/670043); [WebKit bug](https://bugs.webkit.org/show_bug.cgi?id=240117)). Whether these apps can start AR on Android is unknown. Computers cannot show AR at all, so desktop visitors need the QR code to move to their phone.

**Speed is not a problem.** A 1–3 MB model opens in roughly 1–5 seconds on Egyptian mobile data. Measured speeds range from a median of 11.5 Mbps (a small browser sample) to 82 Mbps after the June 2025 5G launch ([speedof.me](https://speedof.me/internet-speed/egypt); [GSMA](https://www.gsma.com/get-involved/gsma-membership/gsma_resources/5g-helped-egypt-and-tunisia-uplift-mobile-performance-to-new-levels/)). Google's own limit is 10 MB ([Scene Viewer](https://developers.google.com/ar/develop/scene-viewer)).

## Wall pieces gain most from AR; T-shirts gain least

The best independent evidence says AR helps most when the shopper is unsure about the product.

- **Bigger items:** Pfaff & Spann studied about 100,000 sales observations at a European home-interior retailer. They used a COVID store closure as a natural experiment. AR raised online sales **only for larger products**, and showing AR only on those would have raised the retailer's profit by about 12% ([Pfaff & Spann, 2025](https://epub.ub.uni-muenchen.de/128040/1/Pfaff_Spann_JRCS2025.pdf)).
- **Pricey, niche or unfamiliar items, and new online buyers:** Tan, Chandukala & Reddy studied 160,400 customers of a cosmetics app (2017–2019). They found a **small** overall sales effect, bigger for pricier, niche and less-known products and for customers new to buying online ([AMA, 2022](https://www.ama.org/press-releases/press-release-from-the-journal-of-marketing-augmented-reality-in-retail-and-its-impact-on-sales/)).
- **Customised products:** Kellogg's summary of that study adds that AR "can help with customized products that are often not returnable" ([Kellogg Insight, Feb 2023](https://insight.kellogg.northwestern.edu/article/selling-niche-products-augmented-reality)).

ebda3's prepaid, made-to-order items fit this pattern. Egypt's many first-time online buyers may be the group that gains most, but that is our inference; nobody has measured it in Egypt.

**No study has measured AR for wall art or print-on-demand.** The case for wall pieces rests on two things. One is the size finding above, which was measured on furniture by volume; wall art is large in area but thin, so carrying the finding over is reasonable but unproven. The other is what big marketplaces chose to build: Etsy's first AR feature (iOS app, June 2020) was for paintings, photos and prints, and Etsy pointed to a 94% jump in wall-decor searches ([TechCrunch, 2020](https://techcrunch.com/2020/06/16/etsy-adds-an-ar-shopping-feature-on-ios-designed-for-use-with-wall-art)).

**Vendor figures are bigger and weaker:**

- Shopify's "94% conversion lift" for 3D content (May 2022) has no published method ([Shopify changelog](https://changelog.shopify.com/posts/shop-adds-3d-and-augmented-reality-ar-previews)).
- Gunner Kennels' 40% conversion rise and 5% fewer returns come from a Shopify case study ([Shopify](https://www.shopify.com/cz/case-studies/gunner-kennels)).
- Houzz's claim that AR users were "11X more likely to purchase" (2019) compares people who chose to use AR with people who did not ([Houzz](https://www.houzz.com/press/657/Virtually-Cover-Your-Floor-with-Tile-Using-the-Houzz-Apps-Updated-View-in-My-Room-3D-Tool)).

Keen buyers are the ones who tap AR, so comparisons like these overstate its effect. **Expect a modest lift on the right pages.** Treat fewer returns as plausible but unproven, because no independent study has measured AR's effect on returns.

**Few rivals show the customer's own design in AR.** Big marketplaces use fixed models inside their own apps. We checked Displate, Desenio, Society6, Redbubble, Printful, Printify, Vistaprint and Zazzle and found no AR feature, though not finding one in searches does not prove there is none. The tools that do show the customer's design are small: Zakeke-based configurators, and Dezigner.ai for custom signs from $25 a month (EGP 1,355) ([Dezigner.ai](https://apps.shopify.com/dezigner-ai)). "Your design, your size, on your wall" is an open space.

**Clothing is the weakest case.**

- Live clothing try-on in the browser is still immature. Google chose AI photo try-on instead of live AR (US launch, July 2025) ([TechCrunch, Jul 2025](https://techcrunch.com/2025/07/24/googles-new-ai-feature-lets-you-virtually-try-on-clothes)).
- Meta removed outside companies' AR effects from Instagram and Facebook in January 2025 ([Meta Spark](https://spark.meta.com/blog/meta-spark-announcement/)).
- A still picture of the design on a model gives most of the value for a fraction of the cost.

This table ranks ebda3's own product families. It combines the evidence above with how easily each product exports from the shop's code ([GH products.js](https://github.com/smah1064/test/blob/a8485530/src/products.js)):

| Rank | Family | ebda3 products | Value of AR | How easy |
|---|---|---|---|---|
| 1 | **Wall pieces** | poster, canvas, canvaswide, calligraphy, calligraphypanel, nameart, villasign, doorsign, doorhanger, keyholder, sign, weddingsign, banners, calendar | Highest: size on the wall is the main doubt, each piece is a one-off, and sizes run from 30 cm to 2 m | Easy: a flat piece at a known size |
| 2 | **Floor and large items** | prayermat (65×115 cm), rollup (85×200 cm), eventletters (up to 225×90 cm) | High | Easy to medium (cut-out letters are traced first) |
| 3 | **Table-top pieces** | quranbox, photobook, acrylicnameplate, woodnameplate, shield, glassaward, engrtray, engrframe, deskcalendar | Medium | Medium: glass and clear acrylic look different in AR |
| 4 | **Drinkware** | mug, magicmug, couplemugs, tumbler, bottle, the 8 glasses and wraps | Low to medium: buyers know a mug's size, and the 3D view already shows the design | Easy shape, but glass is hard |
| 5 | **Small items and paper** | cards, flyers, stickers, labels, keychain, phonecase, notebook, coasters | Low | Easy, little reason to do it |
| 6 | **Clothing** | tshirt, hoodie and 10 other garments | Lowest evidence | Hardest: no garment 3D model exists |

## Zakeke's ideas fit ebda3, but its product would duplicate the editor

The article you like gives good advice but has weak evidence. It shows no author or date. Its only statistic is a 2018 UPS estimate that 27% of shoppers returned items that did not match the website ([Zakeke](https://www.zakeke.com/pillars/how-to-use-augmented-reality-for-ecommerce/)), and that figure is about returns in general, not about AR. Its practical ideas are:

1. Use WebAR in the browser rather than an app.
2. Start AR from a QR code.
3. Use realistic 3D.
4. **Combine AR with live customisation**, so the shopper sees their own design at real size.

All four can be done with free tools on ebda3's own 3D preview. None of them needs Zakeke.

**Zakeke's product fits ebda3 poorly.** Its prices on 5 Dec 2026, per month on annual billing ([Zakeke pricing](https://admin.zakeke.com/en-US/pricing)):

| Plan | Price per month | Products | Fee on each customised sale |
|---|---|---|---|
| Starter | EGP 3,198 ($59) | 10 | 1.9% |
| Grow | EGP 5,962 ($110) | 50 | 1.7% |
| Scale | EGP 13,821 ($255) | 100 | 1.5% |

The full 3D configurator comes only with Scale. Older Shopify listings show lower prices, so we used the official page. Beyond the price:

- **It brings its own editor.** On a custom site like ebda3, Zakeke runs its designer inside a frame on the page ([Zakeke API docs](https://docs-develop.zakeke.com/docs/API/Integration/Visual-Product-Customizer/customizer-UI-API)). That editor would replace ebda3's own editor or sit beside it, and ebda3's editor carries the shop's Arabic handling, library packs, rights rules and print files.
- **Customers' designs would be stored on Zakeke's servers.**
- **The product caps are too low.** Grow allows 50 products and Scale 100; ebda3 has 121.
- **It bills in US dollars.**
- **Its Arabic support was not confirmed.**

| Route | One-off cash | Yearly cash | Build time (estimate) | Fit for ebda3 |
|---|---|---|---|---|
| **A. In-house:** `<model-viewer>` on the existing 3D preview | ≈ EGP 0 (test phones not priced) | ≈ EGP 0 | Pilot 1–2 weeks, the rest 2–4 weeks | **Best:** keeps the shop's editor, data and Arabic screens |
| **B. Zakeke** Grow or Scale | Connection work (several weeks) | EGP 71,544–165,852 ($1,320–3,060) plus 1.5–1.7% of customised sales | Several weeks | **Poor:** a second editor, product caps, dollar billing, designs stored with Zakeke |
| **C. A plus paid 3D models** for shapes the code fakes | EGP 5,420–21,680 ($100–400) for 5–8 shapes on Arabic freelance sites, or EGP 10,840–86,720 ($200–1,600) at Western rates | ≈ EGP 0 | A plus 1–3 weeks | **A later add-on** for clothing |

The freelance figures come from these sources:

- **Arabic freelance site:** a simple Blender model on Khamsat costs $20–25 (EGP 1,084–1,355) and takes 2 days ([Khamsat](https://khamsat.com/designing/3d-design-services/1982607-%D8%AA%D8%B5%D9%85%D9%8A%D9%85-%D9%86%D9%85%D9%88%D8%B0%D8%AC-%D8%AB%D9%84%D8%A7%D8%AB%D9%8A-%D8%A7%D9%84%D8%A3%D8%A8%D8%B9%D8%A7%D8%AF-3d-modeling-%D8%A8%D8%A5%D8%B3%D8%AA%D8%AE%D8%AF%D8%A7%D9%85-blender)).
- **Western rates:** a simple model costs $40–200 (EGP 2,168–10,840), from 2021 data ([Sketchfab](https://sketchfab.com/blogs/enterprise/cost-augmented-reality)).
- **AI photo-to-3D tools:** about $0.25–0.80 (EGP 14–43) per model ([3D AI Studio, Nov 2026](https://www.3daistudio.com/3d-generator-ai-comparison-alternatives-guide/ai-3d-generator-pricing-compared)). This comparison is published by a company that sells one of these tools. The output has the picture baked into the model, with no clean print area, and any paid credits need your approval first.

**Other AR platforms give no extra reach.** 8th Wall closed its hosted service to developers on 28 Feb 2026, and hosted projects end on 28 Feb 2027 ([Niantic Spatial](https://info.nianticspatial.com/blog/next-chapter)). Zappar's commercial plan costs EGP 17,073 ($315) a month ([ZapWorks](https://zap.works/pricing/)). No paid platform makes AR work on a phone without ARCore, so paying buys no extra reach.

**Running costs are close to zero.** Hostinger's Node.js plans list unlimited bandwidth under fair use ([Hostinger](https://www.hostinger.com/compare/hostinger-vs-railway)). By our estimate, 10,000 AR opens a month at about 3 MB each come to about 30 GB a month. The hidden costs are time:

- Re-testing after big iPhone and Chrome updates. In 2023, iOS 17 broke `<model-viewer>` for a while ([WebKit list](https://lists.webkit.org/pipermail/webkit-unassigned/2023-September/1122769.html)).
- Answering "the AR button does nothing" questions.
- A few test phones.

## Six things only a real test will answer

| What we don't know | Why it matters | How we find out |
|---|---|---|
| How many ebda3 visitors can open AR (our 37–58% is a judgement) | It caps any gain | The shop's analytics in the pilot's first 2 weeks |
| How many visits arrive through Instagram, Facebook or TikTok in-app browsers | AR fails there on iPhone | The shop's analytics (browser details) |
| Whether AR raises ebda3's sales or cuts complaints about size | No study covers wall art or print-on-demand, and vendor figures are unreliable | The Phase 3 test with and without the button |
| How the exported pieces look in AR: true size, colour, file size, glass and acrylic | It decides which products are good enough for AR | The Phase 2 phone test, with a tape measure |
| Whether Android's Scene Viewer can show a design without a server copy, and whether the shop's camera setting blocks in-page AR | It decides how much extra build work is needed | The Phase 2 phone test |
| How long the build really takes | Every time in this report is an estimate; we found no published benchmark | Track the pilot |

## Conclusion

ebda3's advantage is not the AR technology, which any shop can use for free. **Its advantage is that its editor already makes a true-size 3D model of each customer's own design**, which most print-on-demand brands do not show in AR. That turns the Zakeke article's best idea, AR combined with live customisation, into an export job instead of a platform purchase.

The real limit is the phones Egyptians carry, not money. With half or more of visitors unable to open AR, the 3D view stays the main tool. AR becomes a confidence boost for one person: the hesitant buyer of a big wall piece, who must prepay by Vodafone Cash or InstaPay for something made only for them. That is why the plan below starts with six products, measures with and without the button, and expands only on ebda3's own numbers.

## The phased plan

This Research chat never edits site code. The main chat (account 1) writes all code. The UI/UX account (account 3) makes the pictures. Nothing goes to the main chat without your OK, and no paid credits are spent without your approval of an estimate. No AR issue exists on GitHub yet (checked 5 Dec 2026), so there is no earlier answer of yours to reuse.

### Phases, people and time

| Phase | What happens | Who | Time (estimate) | Ends when |
|---|---|---|---|---|
| **0. Decide** | You read this report and answer decisions 1–3 below. The Research chat drafts the design request. | You; Research chat | 1–3 days | You say go |
| **1. Picture first** | With your OK, the Research chat opens the issue `[DESIGN] «شوفه في مكانك» / View in your room` (see the design brief below). The UI/UX account sends an HTML mock-up and a spec. | Research chat; UI/UX account; you | About 1 week | You approve the picture in the issue |
| **2. Build the pilot** | With your OK to send it, the main chat builds the six pilot products (see the build checklist below). You or staff test on real phones, because Claude cannot hold a phone; allow 1–2 hours per round. | Main chat; you or staff | 1–2 weeks | The pilot is live and passes the phone test |
| **3. Measure** | For 4–6 weeks, half of the phones that can open AR see the button and half do not. The daily QA sweeps keep reporting problems as usual. At the end, the numbers are pulled (by the main chat, with your OK) and summarised for you on one page. | Main chat; QA; Research chat; you | 4–6 weeks | You decide: expand, change or stop |
| **4. Roll out** | The main chat adds wave 2, then wave 3 (see the next table). It adds a QR code for computer visitors: the design is saved, a short `/ar/` link is made, and the stored QR library draws the code. If analytics show many Android visitors outside Chrome, it adds a short-lived server copy for Scene Viewer. Later it can bring 3D and AR to the product page, which has no 3D today ([GH product.html](https://github.com/smah1064/test/blob/a8485530/public/product.html)). Any new screen goes through the `[DESIGN]` step again. | Main chat; UI/UX account; you | 2–4 weeks | All wave 2 and wave 3 products have AR |
| **5. Later, optional** | Clothing: a still picture of the design on a model rather than live try-on. Real garment models only if the data supports them (Route C prices above). Any AI 3D credits need your approval of an estimate first. | You decide; freelancer; main chat | 1–3 weeks per batch | Only if you approve a budget |

**Design brief for Phase 1.** The UI/UX account designs:

- the AR button in the 3D tab of the live-preview window ([GH editor.html](https://github.com/smah1064/test/blob/a8485530/public/editor.html#L440-L462)) and on the ready-design page ([GH design.html](https://github.com/smah1064/test/blob/a8485530/public/design.html#L75-L78));
- a one-line Arabic-first hint;
- a "your phone shows 3D only" message;
- an "open in Safari/Chrome" message for Instagram and Facebook;
- later, a QR panel for computer visitors.

The texts keep the shop's wording «بينتج مخصوص ليك», for example «شوف قطعتك بمقاسها الحقيقي قبل ما تطلبها — بينتج مخصوص ليك». They must not promise cash on delivery or easy returns, because prepayment stays the only way to pay.

**Build checklist for Phase 2.** The main chat:

1. Checks Context7 for `<model-viewer>` 4.4.0 and the three.js r160 exporters. Context7 serves the current three.js docs, so it must also check the r160 source.
2. Stores the library on ebda3.me.
3. Exports the 3D view in metres, at the chosen size, standing upright or against a wall, without the shadow, and with simpler materials.
4. Adds the AR button for Android Chrome and iPhones.
5. Shows the Instagram and Facebook message.
6. Logs the AR events for measuring.
7. Adds the Arabic and English texts.
8. Keeps licensed art unchanged, with no stretching and the © lines visible.
9. Runs the tests, then deploys to Hostinger (your standing OK).

### The first products

| Wave | Products (id) | Sizes | Where it goes | Why |
|---|---|---|---|---|
| **Pilot** | Framed Poster (poster) | 30×40, 45×60 cm | Wall | Best-known wall item; it also proves the size fix |
| **Pilot** | Canvas Print, portrait and landscape (canvas, canvaswide) | 30×45 to 60×90 cm, 4 cm deep | Wall | Classic large wall print |
| **Pilot** | Tall Calligraphy Wall Panel (calligraphypanel) | 40×80, 60×120 cm | Wall | Large laser/CNC piece; tests raised letters |
| **Pilot** | Personalised Prayer Mat (prayermat) | 65×115 cm | Floor | Large personalised gift; tests floor placement |
| **Pilot** | Ceramic Mug (mug) | 11 oz, 15 oz | Table | **The control:** a small, familiar item that shows whether AR matters for small things |
| **Wave 2** | calligraphy, nameart, villasign, doorsign, doorhanger, keyholder, sign, weddingsign, banners, calendar, rollup, eventletters, plaque | | Wall and floor | Rest of the wall and floor pieces |
| **Wave 3** | quranbox, cushion, magicmug, couplemugs, tumbler, bottle, the glasses and wraps, acrylic and glass awards | | Table | Only after the glass and acrylic look is checked |
| **Not planned** | Clothing, paper and stationery, small accessories, lanterns | | | Low value or no 3D |

Sales data is not in the code, so swap pilot products for your best-sellers if you know better.

### What to measure

| What | How | What good looks like |
|---|---|---|
| Phones that can open AR | Share of phone visitors where `<model-viewer>` reports AR is possible, by phone model | A real number that replaces our 37–58% guess |
| Button taps | Share of those visitors who tap the AR button | No web benchmark exists. In one cosmetics app, about 20% of sessions used AR ([Kellogg Insight](https://insight.kellogg.northwestern.edu/article/selling-niche-products-augmented-reality)); expect less on a website |
| AR works | Share of taps that place the piece vs fail, by browser and phone | Failures traced to a few browsers and then fixed or hidden |
| In-app browsers | Share of visits from Instagram, Facebook and TikTok | Tells us how much the "open in Safari" message matters |
| Sales | Add-to-cart and paid orders, with the button vs without it, on pilot products | A lift, expected to be modest. If orders are few, the test needs more weeks |
| Size | Sizes chosen, plus "bigger/smaller than expected" complaints and returned items | Fewer size complaints |
| Load and support | Seconds to open AR; "AR doesn't work" messages | A few seconds; few messages |

### Decisions for you

| # | Decision | Our recommendation | When |
|---|---|---|---|
| 1 | Build in-house for free (Route A) or buy Zakeke (Route B)? | Route A | Phase 0 |
| 2 | Pilot products: keep the six above, or swap for best-sellers? | Keep, unless your sales say otherwise | Phase 0 |
| 3 | OK for the Research chat to open the `[DESIGN]` issue? | Yes | Phase 0 |
| 4 | Button name: «شوفه في مكانك» / "View in your room", or another? | Decide on the picture | Phase 1 |
| 5 | QR code for computer visitors now, or in Phase 4? | Phase 4, unless computer traffic is high | Phase 1 |
| 6 | OK to send the approved design and pilot brief to the main chat? | Yes, after the picture | End of Phase 1 |
| 7 | Who tests on real phones, and with which phones? You need an ARCore Android (e.g. Galaxy A16 5G), a cheap Android (e.g. Galaxy A06) and an iPhone. | Borrow before buying | Phase 2 |
| 8 | OK to hide the button from half of visitors for 4–6 weeks? | Yes; it is the only honest measure | Phase 3 |
| 9 | Expand, change or stop? | Decide on the numbers | End of Phase 3 |
| 10 | Clothing and other paid 3D: set a budget or skip? | Skip for now | Phase 5 |
