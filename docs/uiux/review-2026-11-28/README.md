# Whole-site UI/UX review, 28 Nov 2026 (UI/UX chat)

The owner asked for a professional review of the whole site by several agents with a judge, and a before / after
of redesign options to choose from. This folder keeps the working material so the chosen direction can be built
later. **Nothing here is wired into the shop and nothing is live.** The pictures are not in the repository; the
owner has them on a private page (the link is in the UI/UX chat).

## What happened

1. **Four audits** of the site on a 360 px phone in Arabic, then English and a computer (`audit/`): finding and
   choosing (19 findings), the editor (26), buying with launch payment wording (16), look and feel (15).
2. **Three design directions**, each mocked up inside the real shop pages: a stylesheet added after
   `public/css/styles.css` and a script run on every page (`design/<id>/revamp.css`, `revamp.js`, and the
   designer's write-up `README.md` with the system, page-by-page changes, journeys, build effort, what is faked).
   - `a` «ورشة دافية» Warm workshop: today's shop tidied up, the lowest risk.
   - `b` «علامات القص» Crop marks: ink buttons on paper white, the logo's magenta corner marks as the signature,
     a bottom bar on phones.
   - `c` «هدية معمولة مخصوص» Gift studio: occasion-first home page, ivory and deep green.
3. **One independent judge** scored today's site and the three directions (`judge/verdict.md`, `verdict.json`):
   today 45.8, A 71.5, **B 77.3 (the pick)**, C 72.0, with a "best mix" and a list of fixes before building.
4. **The owner's page** (`report/`): template, the words (`content.js`, `extra.js`) and the built data.

## Parked by the owner (28 Nov, evening)

The owner looked at the three options and said he does not like them: today's design is better for him for now.
He asked to keep the material and will come back to it later. So:

- Build none of this, and do not raise the three options again in routine reviews; wait for him to return to it.
- The page and this folder stay as they are.
- Not part of the look, so still open on their own: how prepayment is really collected at launch (nothing collects
  money today), and the faults already sent to the main chat (issues 25 to 29, and 7).
- When he returns, ask what he disliked before drawing anything new (the judge's pick was B, but his taste decides).

## Rules the mock-ups kept

Prepayment wording only (no cash on delivery), no invented facts or way of collecting money, the logo unchanged,
nothing from the owner's refused list, 360 px with no sideways scroll, RTL mirrored, 44 px controls. The editor's
layout is untouched in every direction.

## Redrawing the pictures

The tools in `tools/` were written for a scratch folder (they call it `LAB`) and are kept for reference:
`render.js` starts a throwaway local shop (`shop.js`), opens pages on a phone or computer profile, optionally lays
a direction over them (`--mod <folder with revamp.css / revamp.js>`), and writes pictures plus `report.json`
(page height, sideways scroll, controls under 44 px, page errors). Always `--prepay` for launch wording, and one
browser at a time (`flock <LAB>/browser.lock`). Three lessons are built into it: wait for ready-design pictures
that the browser draws one at a time; photograph long pages in bands of two screens; decode photos before
photographing (the shop marks them `decoding="async"`, and an undecoded photo comes out blank).

A direction is a mock-up, not shippable code: much of `revamp.js` rearranges pages at run time and the real build
belongs in the pages' own HTML and scripts, in stages, each with its tests (see section 5 of each write-up).
