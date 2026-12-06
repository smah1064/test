# Design round: three directions, mocked up inside the real shop pages

Read `LAB/BRIEF.md` first (owner's binding rules, refused list, tools, the browser lock). Then read the four
audits in `LAB/audit/`: `discover.md`, `create.md`, `buy.md`, `visual.md`. They are the evidence your design
answers. Three designers work in parallel, one direction each. A judge will compare the three against today's
site, and the owner will pick one. He decides from pictures, so the pictures must be finished and honest.

## What you make

A working mock-up of your direction, laid over the real pages:

    LAB/design/<your id>/revamp.css    added at the end of the shop's styles.css on every page
    LAB/design/<your id>/revamp.js     run on every page once its HTML is parsed (rearrange, add, relabel)
    LAB/design/<your id>/out/          your pictures (made by render.js with --mod and --prepay)
    LAB/design/<your id>/README.md     the write-up (see the end)

Draw with:

    flock LAB/browser.lock node LAB/tools/render.js --prepay --mod LAB/design/<id> --out LAB/design/<id>/out --scenes <a,b> --profiles m360 --langs ar

**Always `--prepay`**: design for launch (prepayment only: card, Vodafone Cash, InstaPay; the guarantee is on).
Compare against `LAB/before-prepay/` and `LAB/before/`. Each scene takes about 10 seconds and the browser is
shared, so draw a few scenes at a time, look at them (Read tool), fix, redraw.

### Pages you must deliver (all with `--prepay`)

| Profile, language | Scenes |
|---|---|
| `m360`, `ar` (the main set) | home, product-mug, product-tshirt, designs, design, cart-empty, checkout, order, account |
| `m360`, `en` | home, product-mug, checkout |
| `desk`, `ar` | home, product-mug, checkout |
| `m360`, `ar` (must still work, restyle lightly or not at all) | editor, editor-text |

The editor was just redesigned in 7 stages: do not change its layout. Your CSS may carry your colours, fonts and
button shapes into it if that is safe; otherwise scope your CSS so the editor is untouched. Either way, draw the
two editor scenes and confirm nothing broke.

## What every direction must solve (the audits' biggest problems)

The three directions differ in look, tone and how they shape the journey, but each must answer these, in its own
way. Use the finding ids in your README.

1. **Home shows products, prices and a way to browse the 119 products early** (discover D2, D4), without
   deleting "how it works" (the owner approved that section on 27 Nov: shorten or move it, keep it).
2. **Product page and ready-design page work on their first screen**: name, price and the main action visible
   at 360 x 740, or an action that stays with the customer (D3, D9), with launch reassurance near the price:
   how to pay, the guarantee, what delivery costs (D5, D12). Use only facts the pages already state
   (`/api/products` gives shipping 75, free from 1,500, express +100; texts under `pay.` and `guar.` in i18n).
3. **Ready designs are easy to filter** by theme and product (D8, D10).
4. **Checkout feels safe for paying in advance and is short to get through** (see buy.md).
5. **One coherent visual system**: readable text sizes and contrast (visual V1, V2), one button / card / chip /
   field style used everywhere (V4), fields at least 48 px tall with 16 px text (V8), line icons instead of
   emoji (V6), and a settled relationship between the logo's magenta and the action colour (V5).
6. **Owner rule 1 on every picture**: 360 px, mirrored RTL, no sideways scroll, controls 44 px or more.

**Payment at checkout (buy B1, B2, B3).** The pages say "pay in advance by card, Vodafone Cash or InstaPay" but
nothing in today's flow collects a payment: that is a product gap the owner must settle, not something a look
can fix. In your mock-up you may: restyle the payment box so it reads as a calm, safe step instead of a warning;
let the customer choose one of the three stated methods; put the amount on the button; and give payment a clear
place at the top of the order page. You may NOT invent how the money is collected: no gateway names, account or
wallet numbers, card forms, fees, or "you will receive a link" promises. Where your design needs that answer,
show a neutral line and list it under "open questions for the owner". Keep the guarantee wording as the pages
state it.

`LAB/audit/create.md` (the editor) may still be arriving when you start; read it when it is there. You do not
redesign the editor, so do not wait for it.

Search across products and designs (D1, D6) needs real work in the shop's code. You may show how its results
would look in your direction, but list it under "faked in the mock-up".

## Hard limits

- Product cards keep their two buttons. No WhatsApp help on the order page. No starter designs. No fuller
  footer. No cash on delivery. No invented facts, reviews, ratings, customer counts or delivery promises.
  Keep the logo exactly as it is.
- New or changed wording: write both languages, Arabic in friendly Egyptian, never «محل». Keep it short.
- Use the shop's own photos, icons and self-hosted fonts only. To use a font, check it is in
  `public/fonts/fonts.css` and that the page loads that stylesheet (add the `@font-face` rules to your
  revamp.css with absolute `/fonts/files/...` URLs if a page does not).
- The mock-up must keep the pages working: the `checkout` and `order` scenes add ready designs to the cart, fill
  the form and place an order by clicking the real controls (`#dp-add`, `#name`, `#phone`, `#governorate`,
  `#city`, `#address`, `#place-order`). If you move or wrap these, the scenes must still pass. Never remove or
  disable a real control, a required tick or a legal text.
- Everything you show must be buildable in the real code by one developer. Do not show features that need new
  business data the shop does not have.
- Work only in your own folder. Never edit `/home/user/test`, another designer's folder, or `LAB/tools`.

## Technique

- `revamp.css` comes after `styles.css`, so equal selectors win by order. Start by overriding the tokens in
  `:root` (read the top of `public/css/styles.css`), then restyle components. Scope with the page's own ids and
  classes. Avoid `!important` sprawl: it hides layout bugs.
- `revamp.js` runs at DOMContentLoaded on every page, before the page's own scripts have drawn their lists
  (products, designs, cart lines arrive later). Wait for what you need (MutationObserver or a short poll), make
  every change safe to run twice, and never throw on a page where an element is missing. Errors that mention
  `revamp.js` are reported by the tool.
- Pages know their language from `document.documentElement.lang` / `dir`. Make both work.
- Check `out/report.json` after each run: `sidewaysScroll` must be 0, `errors` empty, and `smallTargetsByBox`
  should not grow against `LAB/before-prepay/report.json` (fix the ones you add or touch).
- Go at least two full rounds: draw, look at every picture critically (alignment, clipped or overlapping text,
  orphan words, RTL slips, weak hierarchy, crowded or empty areas), fix, redraw. A picture with a visible
  defect will cost your direction in the judging.

## README.md (the write-up, plain English, for the lead and the judge)

1. **The idea in two sentences**, and who it speaks to.
2. **The system**: colours (hex and use), fonts (Arabic, English), type scale, shapes, buttons, fields, cards,
   chips, icons, photo treatment. Contrast ratios for text colours.
3. **Page by page**: what changed and which finding it answers (ids), for home, product, ready designs, one
   design, cart and checkout, order, account.
4. **The three journeys after your redesign**, on a phone in Arabic, with the same counting as the audits
   (taps, screens of scrolling from report.json heights, decisions, fields):
   - J1: home → a mug with a ready Christmas design → added to cart;
   - J2: home → my own T-shirt → the editor opens;
   - J3: item in cart → order placed and I know what happens next.
   Put today's numbers from the audits beside yours.
5. **What it takes to build for real**: per page, mark each change as (a) CSS only, (b) page HTML/JS,
   (c) needs the main chat's files (`src/app.js`, `public/js/editor.js`, `public/js/i18n.js`,
   `public/js/admin.js`), (d) needs new data or backend. Give effort per page (small / medium / large) and a
   sensible order of stages.
6. **Faked in the mock-up**: everything in the pictures that the real code does not do yet.
7. **Risks and open questions for the owner** (numbered, short).
8. **Self-check**: the report.json numbers for your main set, and any defect you know is still in a picture.
