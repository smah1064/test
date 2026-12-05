# «التسويق» Marketing tab: the full plan

Approved by Management on 1 Dec 2026 (the decisions on issue #139 and the pictures in `pictures/`). Studied and
drawn by the main chat. Built by the «marketing» chat on the second account: its brief is
`docs/handoff/marketing.md`.

The pictures are the agreed look; the numbers in them are examples (they add up across pictures). The words in
them are in `mockup/pages.js`, with Egyptian wording checked: «الموقع», never «محل»; «العميل», never «الزبون».

| Picture | What it shows |
|---|---|
| `pictures/m1-overview.png`, `m1-overview-phone.png` | Overview: tiles, the path to purchase, where visitors come from, best campaigns, searches with no results, occasions |
| `pictures/m2-visitors.png` | Visitors & sources: per-source table, devices, countries, WhatsApp clicks, products opened a lot but rarely bought, top pages |
| `pictures/m3-carts-customers.png` | Carts (open, abandoned, recovered, the follow-up list) and customers (average order, repeat, lifetime value, top customers, governorates) |
| `pictures/m4-messages.png` | Messages: a new offer, cart reminders, the consent record |
| `pictures/m5-campaigns.png` | Campaigns & influencers: spend, cost per new customer and return per channel, influencers, the campaign-link maker, the two new fields on Finance's advertising expense |
| `pictures/m6-occasions.png` | Occasions calendar |
| `pictures/m7-tools.png` | Tools: Google Analytics, Meta and TikTok pixels (off), Search Console, the WhatsApp button, the licence number, the consent message, the «التسويق» role |
| `pictures/m8-shop-phone.png` | The site on a phone: the consent message and the «كلّمنا واتساب» button |
| `pictures/m9-checkout-phone.png` | Checkout: the unticked «ابعتولي عروض وأخبار» box |

## Management's decisions (1 Dec 2026, issue #139)

1. **Counting:** our own counter (anonymous, no cookies) **plus Google Analytics 4**. GA4 loads only after the
   visitor presses «موافق».
2. **Ad pixels (Meta, TikTok):** built, **off until paid ads start**; turned on from «الأدوات».
3. **Ad spend:** read from **Finance expenses** of type «إعلانات» (`marketing`, src/app.js:8287), which get a
   channel and a campaign or influencer. Typed once.
4. **Access:** Management, plus a new **«التسويق» role** that sees visitors, sources, campaigns, sales per
   channel, coupons, messages and the link maker, but **not costs, profit or the books**.
5. **Messages:** the owner holds the direct-marketing licence from the Personal Data Protection Center ("I have
   the license. Do it."). Offers and cart reminders go **only** to customers who ticked the unticked
   «ابعتولي عروض وأخبار» box; every message has a way to stop; consent and stops are recorded.
6. **Influencers:** own link + QR + own coupon + their visits, orders, sales, new customers. No commission now.
7. **Menu:** a new «التسويق» group (between «الكتالوج» and «الفلوس») with «التسويق» and «الكوبونات» (moved from
   «الفلوس»).
8. **Extras:** searches with no results; views vs sales per product; a WhatsApp button on the site's pages; an
   occasions calendar.

Standing rules that apply (CLAUDE.md): prepayment only at launch (count **paid** orders; never build on cash on
delivery), picture first for anything new beyond these pictures, ask Management before spending paid credits
(none should be needed here), one answer per decision (post his answers on #139).

## Definitions (shown on the screen, in plain words)

| Word on screen | Meaning |
|---|---|
| زيارة (visit) | A visit: pages from one visitor with less than 30 minutes between them |
| زائر مختلف (unique visitor) | One visitor counted once per day (Cairo time); a month adds the days |
| اشتروا (bought) | Paid orders ÷ unique visitors |
| المبيعات (المدفوعة) | The same «المبيعات» as «الإحصائيات» (from the Accounts report, src/stats.js), for orders paid in the period; cancelled and expired orders never count |
| متوسط الطلب | Paid sales ÷ paid orders (the same as «الإحصائيات») |
| عميل جديد | A customer whose first paid order is in the period (customer = account, else the order's phone, as `ordersOfAccount`) |
| تكلفة العميل الجديد (CAC) | Ad spend ÷ new customers (per channel: that channel's spend ÷ new customers whose first order came from it) |
| العائد على الإعلانات | All paid sales ÷ all ad spend (per channel: that channel's sales ÷ its spend) |
| قيمة العميل (LTV) | Average paid sales per customer since their first order; the profit version uses the Accounts report's costs and is shown to Management only. «تقريبي» until the shop has 6 months of sales |
| مكسب العميل ÷ تكلفة جلبه | Profit LTV ÷ CAC; 3 or more is healthy (tag «أقل من ٣» otherwise) |
| رجعوا اشتروا تاني | Customers with a second paid order within 90 days of their first |
| سلة اتسابت | Designs added to the cart (saved on the server) not ordered for 24 h, grouped per visitor-day |

Use the same period chips, the "vs the period before" arrows and the Excel button as «الإحصائيات»
(`public/js/admin-stats.js` exposes `helpers`: `rangeOf`, `previousOf`, `change`, `periodBar`, `tiles`).

## How it works

### 1. Counting visits (no cookies, no personal data)
- `public/js/marketing-site.js`, loaded on every site page after `common.js`, sends one beacon per page
  (`navigator.sendBeacon('/api/m/hit', …)`) after load: `{p: path, r: document.referrer host, q: utm/click-id
  params of the landing page, w: screen width, ev}`. Pages that don't load common.js (coming-soon, offline,
  statement) are not counted.
- Events (`ev`): `view` (any page), `product` (product page), `editor` (editor opened), `cart` (an item added: the
  site's cart change), `checkout` (checkout form shown), `search` (with the words and the number of results),
  `wa` (WhatsApp button pressed). Orders and payments come from the server, not the beacon.
- Server key per visitor per day = SHA-256(day salt + IP + User-Agent). The salt is random per Cairo day, kept in
  memory and in that day's working file, and deleted when the day closes; IP and User-Agent are never written.
  Real IP: as `req.ip` today (TRUST_PROXY, src/app.js:944); the country from `CF-IPCountry` when present.
- Not counted: User-Agents of bots and link-preview fetchers (bot, crawl, spider, facebookexternalhit,
  WhatsApp, TelegramBot, Slackbot, Twitterbot, Googlebot, bingbot, Applebot, HeadlessChrome…), devices where a
  team member signed in to the dashboard (a `pod-staff` flag in localStorage set at admin sign-in; the beacon
  says `staff:1` and is dropped), and private-preview visits while the preview lock is on (a setting, default
  not counted).
- Known limit, said on the screen (picture m2): people on one mobile network with the same phone model and
  browser on the same day can count as one.

### 2. Where visitors come from (the channel)
For the first page of a visit, in this order:
1. Our own campaign links (`/go/<code>`) and any `utm_source`/`utm_medium`/`utm_campaign`.
2. Click ids: `fbclid` → Facebook/Instagram (not proof of an ad: Facebook adds it to every link); `gclid`,
   `gbraid`, `wbraid` → Google Ads; `ttclid` → TikTok.
3. In-app browsers by User-Agent: `FBAN|FBAV|FB_IAB` Facebook, `Instagram` Instagram, `musical_ly|Bytedance|
   TikTok` TikTok, `Snapchat`.
4. Referrer host: google.*, bing, facebook.com / l.facebook.com / m.facebook.com, instagram.com /
   l.instagram.com, t.co, youtube, wa.me / whatsapp.
5. Nothing: «واتساب ومباشر» (WhatsApp links usually arrive with no referrer).
Paid vs free: paid only when utm_medium is cpc/paid/ads or a Google/TikTok click id. Channels: إنستجرام،
فيسبوك، تيك توك، جوجل، واتساب ومباشر، مؤثرين، مطبوعات (QR)، تاني. Keep the rules in one pure module with a table
test.

### 3. The order's source (exact sales per channel without any pixel)
- The landing page stores `{ch, camp, partner, at}` in localStorage `pod-src` (first link in the last 30 days;
  a new campaign link replaces it). No personal data.
- The order form sends it; the order keeps `source: {channel, campaign, partner, coupon}` (validated, short
  strings). Sales, new customers, CAC and return per channel and campaign come from orders, exactly.
- An influencer's coupon also credits the influencer when the order came without their link.

### 4. Storage (keep db.json small)
- `db.json` is rewritten whole on every change (src/store.js:204-294), so **no page view goes through
  `store.mutate`**.
- `DATA_DIR/analytics/YYYY-MM-DD.json`: one file per Cairo day, written from memory every minute (and on
  shutdown), read back on start. While the day is open it holds the salt and per-visitor-key state (last seen,
  furthest funnel step, first channel); when the day closes it keeps only totals: visits, unique visitors, page
  views, per channel / campaign / partner / page / product views / device / country, funnel steps, searches
  (words → times, times with no results), WhatsApp clicks, carts (open, abandoned, value).
- Month summaries `analytics/YYYY-MM.json` for fast reading of long periods.
- Small records in db.json: `marketing` settings, `partners`, `links`, `occasions`, consents (on the customer
  record or `offerConsents` by phone). The message log goes to `analytics/messages-YYYY-MM.jsonl` (append, like
  `activity.jsonl`, roles.js:395-428).
- Backups: include `analytics/` (totals are small).

### 5. Carts (no new device id)
- When a design is saved for the cart (POST /api/designs, src/app.js:2281), it gets `cartKey` = that day's
  visitor key (anonymous once the salt is deleted). Designs with the same key = one cart.
- Open = changed in the last 24 h and not ordered; abandoned = 24 h without change and not ordered; recovered =
  a reminder was sent and it was then ordered. Totals saved in the day file before the 30-day cleanup removes
  old unordered designs (security.js:835-876).
- The follow-up list (picture m3) shows only signed-in customers' carts (their cart is already on the server:
  `/api/account/cart`, `accounts/<id>/cart.json`), with their consent state. Guests are numbers only. Fields
  typed in the checkout form but not sent are never read or kept.

### 6. Customers and value
From orders (exact): average order, orders per customer, repeat within 90 days, new vs returning, LTV in sales
(everyone with the tab) and in profit (Management only: the server leaves it out for the «التسويق» role),
top customers, governorates. Reuse `ordersOfAccount` / the customers route's sums (src/app.js:10339-10374).

### 7. Ad spend, cost per new customer, return
- Finance: an expense of type «إعلانات» gets two new fields, **channel** (إنستجرام، فيسبوك، تيك توك، جوجل، مؤثر،
  مطبوعات، تاني) and **campaign or influencer** (picture m5). Old expenses without them count as "unassigned".
- Marketing reads them for the period; nothing is typed in Marketing.

### 8. Campaign links, QR, influencers
- Link maker (picture m5): target (home, a product, a ready design, an occasion), where it will be posted,
  campaign name, optional influencer. Out: `ebda3.me/go/<code>` → 302 to the target with UTM tags; clicks
  counted; QR as PNG (a small QR encoder in our own code or an npm package; no outside service).
- Influencer record: name, handle, link code, coupon (an existing coupon from «الكوبونات»), active.
- Coupon results (uses, sales, discount given) added to «الكوبونات» rows.

### 9. Messages (licence held; consent only)
- An **unticked** box «ابعتولي عروض وأخبار على واتساب والإيميل» with «اختياري. تقدر توقفها في أي وقت بكلمة
  «وقف».» at checkout (picture m9) and at sign-up. Saved: on, when, where (checkout / sign-up / account page),
  the exact text and language. The account page can turn it off.
- Every message ends with «إبداع · لو مش عايز رسايل تانية ابعت «وقف» أو اضغط هنا.»; email carries a one-click
  stop link (`/stop?t=<signed token>`, honoured at once); a WhatsApp «وقف» reply is marked by the team in the
  customer's record (no WhatsApp API).
- Cart reminder: one email 24 h after the cart was left, for signed-in customers who agreed; one per cart; a
  «واتساب» button for the team with the text ready (wa.me link).
- Offers: pick who (all who agreed, bought before, no order in 90 days, a governorate), email (sent by Brevo
  as today's emails, at a gentle rate with the existing limiter) and/or a WhatsApp list sent one by one from
  Management's phone. "Send to myself" first.
- The «التسويق» role sees customers' phones only for those who agreed. The licence number is typed in «الأدوات»;
  without it messages can't be sent.

### 10. Occasions
Editable list (name in both languages, date, when to start ads, products, ready designs tag) with defaults:
Christmas & New Year (1 Jan), Coptic Christmas (7 Jan), Ramadan (about 8 Feb 2027, "حسب الرؤية"), Valentine's
(14 Feb), Mother's Day (21 Mar). Buttons to make a campaign link or an offer message for it. Last year's sales
per occasion once a year of data exists.

### 11. Tools, consent message, pixels
- Settings (Management only): GA4 Measurement ID; Meta Pixel ID; TikTok Pixel ID; Search Console verification
  tag; WhatsApp button on/off (number from `SHOP_WHATSAPP`, src/app.js:1307); licence number; consent text.
- The consent message (picture m8) shows on the first visit only when GA4 (or a pixel) is on; «موافق» /
  «لا، شكرًا» / «التفاصيل»; the choice is kept in localStorage; nothing outside loads before «موافق». When a pixel
  is turned on later the text adds "وأدوات إعلانات فيسبوك وتيك توك" and everyone is asked again.
- GA4 with Consent Mode (default denied). Meta Pixel + Conversions API and TikTok Pixel + Events API: browser
  and server events deduplicated by `event_id` (Purchase = the order number), **Purchase sent when the order is
  paid** (prepayment), hashed phone/email only with consent. Their secret tokens are Hostinger environment
  variables (e.g. `META_CAPI_TOKEN`), never in the dashboard, chat, code or issues.
- The page security policy (src/security.js:30-36) allows only our own site today: add the GA/Meta/TikTok hosts
  only while that tool is on.
- Privacy page (`pp2.cookies.*`, public/js/i18n.js:477): new text saying the anonymous counter, GA4 after
  consent, the order's source link, and the offers consent. The marketing chat writes the exact new text in its
  `[MERGE]` issue; the main chat puts it in i18n.js.

### 12. The «التسويق» role
Sees: the Marketing tab (without profit and costs), «الكوبونات», the link maker, influencers, occasions, messages
(send offers), consenting customers' contacts. Not: Accounts, Finance, costs, profit, other customers'
phones, settings in «الأدوات» (Management only). Routes listed in `src/roles.js` ROUTES with their perms (an
unlisted admin route is owner-only, roles.js:283); tabs in `public/js/admin-roles.js` TAB_PERM.

## Stages (each one: its own `[MERGE]` issue, then the main chat's full test run and release)

| Stage | What |
|---|---|
| 1 | Counter + day files, channel rules, the order's source, Overview and «الزوار والمصادر» (picture m1, m2 without carts and WhatsApp), the menu group (with «الكوبونات» moved), the role, GA4 with the consent message, the privacy text, Excel |
| 2 | Carts and customers (m3), views vs sales, searches with no results, the WhatsApp button and its clicks (m8) |
| 3 | Finance's two fields, spend / cost per new customer / return per channel, the link maker and `/go/`, QR, influencers, coupon results (m5) |
| 4 | Messages: the consent box at checkout and sign-up, the consent record, stop links, cart reminder email, WhatsApp buttons, offers (m4, m9), licence number |
| 5 | Occasions (m6) |
| 6 | When paid ads start: Meta Pixel + Conversions API, TikTok Pixel + Events API, Search Console tag (m7) |

## Tests (with every stage)
- Unit: channel rules (a table of referrers, user agents and parameters), the day key and salt (changes at
  Cairo midnight, never written with IP/UA, salt gone after the day), bot and staff filtering, visits vs
  unique, funnel totals, day close and month summaries, CAC / return / LTV / repeat maths with paid orders only
  (cancelled and expired never count), the role sees no profit, consent rules (no message without consent, a
  stop honoured at once, one reminder per cart), `/go/` redirect with UTM.
- Browser (`test/e2e/marketing-*.e2e.js`, ar + en, 1366 px and 390 px): the tab matches the pictures, period
  chips, the consent message (GA script absent before «موافق», present after, gone after «لا، شكرًا»), the checkout
  box unticked by default and saved when ticked, the WhatsApp button, the link maker, no sideways scroll at 360
  px, no page errors.
- Speed: the beacon never delays a page (sendBeacon after load; the server answers 204 at once).
