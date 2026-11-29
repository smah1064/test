# The judge: compare today's site with three redesign directions

Read `LAB/BRIEF.md` (the shop, the owner's binding rules, how pictures are named) and `LAB/DESIGN-BRIEF.md`
(what the designers were asked to make and the limits they had). You are the independent judge. You did not
design any of these and you owe none of them anything. The owner of the shop will choose a direction from your
verdict and the pictures, so be exact, fair and blunt. Nobody has told you which one should win.

    LAB = /tmp/claude-0/-home-user-test/d885a991-65b2-53b8-bea7-19eccacda6eb/scratchpad/uxlab

## What you compare

| Id | What | Pictures | Write-up |
|---|---|---|---|
| `before` | The site as it is, with launch payment wording | `LAB/judge/shots/before/` | the audits in `LAB/audit/*.md` |
| `a` | «ورشة دافية» Warm workshop | `LAB/judge/shots/a/` | `LAB/design/a/README.md` |
| `b` | «علامات القص» Crop marks | `LAB/judge/shots/b/` | `LAB/design/b/README.md` |
| `c` | «هدية معمولة مخصوص» Gift studio | `LAB/judge/shots/c/` | `LAB/design/c/README.md` |

All four picture sets were drawn by the lead with the same tool, the same settings and the same order of steps,
so they are comparable page by page. Each folder has `report.json` (page heights, sideways scroll, controls
under 44 px, page errors). File names: `<scene>.<profile>.<lang>.<kind>.png`; phones `sheetN` = the page in
two-screen slices side by side, at normal size (each slice is 360 px wide and 1480 px tall = two screens; the
first 740 px of the first slice is the first screen), computers `pN` (1366 px wide slices), and for the editor one
`full` picture of the screen. Designers' own extra pictures
(`design/<id>/out`, `extras`, `journeys`, `out-extra`) may be used as supporting evidence, but score from the
`judge/shots/` sets. The mock-ups are the real shop pages with a designer's CSS and script laid over them: what a
picture shows is what the page really did in the browser.

Scenes in every set: phone Arabic `home, product-mug, product-tshirt, designs, design, cart-empty, checkout,
order, account, editor, editor-text`; phone English `home, product-mug, checkout`; computer Arabic `home,
product-mug, checkout`.

## How to judge

**Look at every picture yourself** (Read tool), one scene at a time across the four sets, before you read the
designers' write-ups: first impressions on a 360 px phone in Arabic are what the customer gets. Then read each
README and test its claims against the pictures and `report.json`. Do not take a designer's numbers on trust
where a picture or the report can confirm them. You do not need a browser; if you decide you must draw
something, use the tool only through `flock LAB/browser.lock` as the brief says, and keep it small.

Score each of the four (today included) from 0 to 10 on each criterion. Use the whole scale; a 10 means you
would not change it. Give one sentence of evidence per score, naming the picture that shows it.

| # | Criterion | Weight | What it asks |
|---|---|---|---|
| 1 | Clear on a phone, in Arabic | 25 | Does each first screen say what this is, what it costs and what to do? Reading order, hierarchy, text size, crowding, RTL done properly. |
| 2 | The journeys | 20 | J1 home → a mug with a ready Christmas design → in cart; J2 home → my own T-shirt → editor opens; J3 cart → order placed and I know what happens next. Taps, scrolling, decisions, dead ends. Check the claimed counts. |
| 3 | Safe to pay in advance | 15 | Checkout and the order page: does a first-time customer who must pay before delivery feel safe and know what she pays, how, and what happens next? Guarantee, delivery cost, clarity of the pay step. Penalise anything that promises what the shop has not decided. |
| 4 | Brand and craft | 15 | Does it look finished, distinctive and consistent (one button, card, chip, field style; icons; photos)? Does it sit well with the logo, which must stay as it is? Would a customer remember it? Visible defects cost points here. |
| 5 | Easy for everyone to use | 10 | Text contrast, sizes, 44 px controls, focus, no sideways scroll, English and computer layouts also sound. |
| 6 | Cost and risk to build | 10 | Higher = cheaper and safer. How much of it is CSS only, how much needs new page code, the main chat's files or new backend; how much is faked in the mock-up; what could go wrong on real phones. Today scores 10 here by definition. |
| 7 | Fits the whole range | 5 | T-shirts and mugs, but also wedding cards, kids' pieces, business print, gifts, and seasons after Christmas. |

Weighted total out of 100 = sum of (score x weight) / 10.

**Rule check (pass or fail per direction, with the picture that shows any failure).** A direction that breaks an
owner's rule must say so plainly in the verdict:
- sideways scroll, controls under 44 px that the direction added or touched, broken RTL;
- anything on the refused list (WhatsApp help on the order page; one button on product cards; starter designs;
  a fuller footer or a WhatsApp button in it; rewording paper sizes);
- anything that depends on cash on delivery;
- invented facts (reviews, ratings, customer numbers, delivery promises or prices the pages do not already
  state), or an invented way of collecting the money (gateway names, numbers, card forms, "you will get a link");
- the logo changed; Arabic that calls the site «محل»;
- a real control, required tick or legal text removed.
  Note: the existing "send the order link to my WhatsApp" button on the order page is today's site, not a breach.

Also list, per direction, **every visible defect you find** in its pictures (clipped or overlapping text,
misalignment, orphan words, wrong-direction arrows or icons, empty or broken areas, weak contrast), with the
file. Empty grey cards far down very long lists are pictures that had not finished loading in the capture; do
not count those against anyone unless one set clearly has them and the others do not at the same place.

## What you hand back

Write two files in `LAB/judge/`:

1. `verdict.md`: for the lead. Sections: the pick and why (5 lines at most); the score table with the evidence
   sentence for every cell; page-by-page winner (home, product, ready designs, one design, cart and checkout,
   order, account, header and navigation) with one line each; the rule check; defects per direction; "the best
   mix" (if taking parts from the others would beat the winner, say exactly which parts and whether they would
   clash); what you would fix in the winner before building it; what the owner must decide that no design can
   settle; how sure you are and what would change your mind.
2. `verdict.json`: the same in data, exactly this shape (plain text, no markdown inside strings):

```json
{
  "pick": "a|b|c|before",
  "pickWhy": ["short sentence", "short sentence", "short sentence"],
  "runnerUp": "a|b|c",
  "scores": [
    { "id": 1, "name": "Clear on a phone, in Arabic", "weight": 25,
      "vals": { "before": 0, "a": 0, "b": 0, "c": 0 },
      "why": { "before": "…", "a": "…", "b": "…", "c": "…" } }
  ],
  "totals": { "before": 0, "a": 0, "b": 0, "c": 0 },
  "pages": [ { "page": "home", "winner": "a|b|c|before", "why": "one line" } ],
  "rules": { "a": { "pass": true, "notes": ["…"] }, "b": {}, "c": {} },
  "defects": { "a": [ { "file": "…", "what": "…", "severity": "high|medium|low" } ], "b": [], "c": [] },
  "mix": [ "take X from b because …" ],
  "fixBeforeBuild": [ "…" ],
  "ownerMustDecide": [ "…" ],
  "confidence": "one or two sentences"
}
```

Write for a shop owner who is not technical: short plain English, no jargon, no code names in the sentences that
could be shown to him (`pickWhy`, `why`, `mix`, `fixBeforeBuild`, `ownerMustDecide`). Scores are whole numbers
or halves. Totals to one decimal. Then report back with the pick, the totals and anything that surprised you.

Work only inside `LAB/judge/`. Never edit anything else, never touch `/home/user/test`, never use the live site.
