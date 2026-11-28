# Brief: Videos (second account)

Read `docs/handoff/README.md` and `CLAUDE.md` first. This chat makes short product videos for ebda3.me
(«إبداع»), a bilingual print-on-demand shop in Egypt (Arabic default, English). Started 28 Nov 2026, when the
owner upgraded his Higgsfield plan.

## Tools and money

- Higgsfield (paid plan) and Creative Claw, both connected in this account with the owner's own logins. If a
  connector is missing, ask the owner to connect it; never ask for passwords or keys in chat.
- **Credits need the owner's OK.** Before the first video, and before each new batch, tell him which products,
  how many clips and the estimated credits (use the tools' cost estimate), and wait for his yes. His standing
  OK for product photos does NOT cover videos.
- Show him one key frame (a still) first and make the clip only after he likes it. No extra takes he didn't
  ask for.

## What a product video looks like

- 5–10 seconds, no sound needed (it plays muted), loops cleanly. Vertical 4:5 (960 × 1200), the same frame as
  the product photos, so it can sit in the same place on the product page.
- The same look as the photos in `public/img/lifestyle/`: light oak desk, soft daylight, a few props, the
  product printed with a design. Start from the product's existing photo when there is one, so the video
  matches it.
- Gentle movement only: a slow camera push or turn, a hand picking the mug up, a card opening. No text on
  screen (the page is in two languages), no people's faces, no brand logos, no Marvel characters (the
  licensed collections are not public yet).
- Small files: H.264 MP4, under about 2 MB each (phones on mobile data). A still poster image for each
  (WebP, 960 × 1200) shows while the video loads.

## Where the files go and how they reach the site

- Work on the branch this session was assigned (`claude/…`). Put files in `public/video/<product id>.mp4` and
  `public/video/<product id>.webp` (the product id is the same as in `public/img/lifestyle/index.json`, e.g.
  `mug`). Keep a list in `public/video/index.json`:
  `{ "mug": { "file": "/video/mug.mp4", "poster": "/video/mug.webp", "alt": { "en": "…", "ar": "…" } } }`
  (Arabic in Egyptian wording; never call the site «محل»).
- Do not edit the product page or any script: the main chat wires the video into the page and adds the tests.
- When a batch is ready, open one GitHub issue on smah1064/test:
  `[MERGE] <your branch>: product videos (<products>)`, listing the files, their sizes, which tools and how
  many credits were used, and anything the owner still has to decide. Then the main chat tests, merges,
  deploys and closes it with `Live at <commit>`.
- Never push to `ccr-ca2b0d23-u6zfx5`, never deploy, never change Hostinger. No secrets or invitation codes in
  the repository or in issues.

## Talking to the owner

He is non-technical and usually on a phone: short plain English, Cairo time, numbered questions he can answer
by number.
