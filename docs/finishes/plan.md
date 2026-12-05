# Finishes on paper: spot UV, raised gloss, raised foil, hot foil, black paper

**Management's decisions, 5 Dec 2026** ("General rules across all chats"), from his message and his answers to the
main chat's questions the same day. These replace everything earlier on raised gloss (#306, #307, the «editor» chat's
first build file and the main chat's team-gloss parts) wherever they differ.

## 1. The rules (his words first)

His message: "1. I dont want spot raised uv on business cards. 2. Letter heads and folders can have spot uv, raised
gloss spot uv, raised foil. Raised foil colors: gold, silver, rose gold, holographic, and glitter. Minimum quantity for
any of the 3 above is 1000. 3. Option to have a team member do it is not available, only in the editor. 3. Black paper
is available, not black printed on white. 4. Spot uv, raised gloss spot uv, raised foil must show well in editor and in
preview."

His answers to the questions that followed:

| Question | His answer |
|---|---|
| Business cards: none of the three, or only raised gloss removed? | **None of the three.** |
| Folded cards (raised gloss already built, off): keep? | **Remove.** Letterheads and folders are the only products with these finishes. |
| The 1,000 minimum, while letterheads stop at 500 and folders at 250 | **Add packs of 1,000 and more; the finishes only show from 1,000** (greyed with the reason below). |
| Black paper on which products? | Business cards and folders, then **no black business cards** (see below), so **folders only**. |
| Mix finishes on one design? | **Yes.** Each part of the design can be plain, spot UV, raised gloss, raised foil or hot foil; each finish used is priced on its own. |
| Raised foil: one colour per order or several? | **Several colours** on one design, each priced as its own pass. |
| How is black paper printed? | **"No ink on black paper. Words and text can be done in hot foil only."** |
| "Let our team place it": keep the built code, off? | **Remove it fully.** |
| Hot foil colours | **The same five as raised foil, plus white:** gold, silver, rose gold, holographic, glitter, white. |
| Hot foil on which paper? | **Any paper of those products** (letterheads: white, cream; folders: their papers and black). |
| Black business cards (no ink, and no hot foil on business cards, so nothing could show) | **"No black business cards."** |
| Hot foil minimum | **1,000**, like the other three. |
| Black folders minimum | **1,000.** |
| A black folder: hot foil only, or the other finishes too? | **All allowed:** hot foil for the words, plus spot UV, raised gloss and raised foil. |

## 2. What that means, product by product

| Product | Papers | Finishes (from 1,000 only) | Ink |
|---|---|---|---|
| **Letterheads** («ورق مراسلات») | white, cream | flat spot UV · raised gloss · raised foil (5 colours) · hot foil (6 colours); mixed; several foil colours | yes, as today |
| **Folders** («فولدرات شركات») | matte, glossy, kraft (as today) **+ black (real black card)** | the same four, mixed; several foil colours | yes on matte/glossy/kraft; **none on black** (words in hot foil only) |
| **Business cards** | as today, **no black** | **none** | as today |
| **Folded cards** and every other product | as today | **none** | as today |

- **Finishes need 1,000 or more.** New packs on both products: 1,000 and larger (the sizes and their prices come from
  the printer's quote; until then, sample prices marked as samples, as raised gloss had). Below 1,000 the finishes are
  shown greyed with the reason ("from 1,000"), never hidden without a word.
- **Black folders need 1,000 or more**, since they always carry foil or another finish.
- **One minimum for the whole design:** the 1,000 is the item's total copies.
- **Prices:** per finish and per foil colour (each colour is its own pass at the printer), per pack. Samples until a
  printer quotes. No days added unless the printer's quote says so.
- **Nothing is made in house** (3 Dec rule): every finish is done at a printer or workshop («المطبعة أو الورشة»). The
  black folder card is a blank («خامة سادة»), from us or from the printer as the product says.

## 3. What is removed

- **"Let our team place the gloss" («سيب فريقنا يحط اللمعة»): removed everywhere.** Gone from the editor's choice, the
  cart line, checkout's date lines, the emails' approval line, the order page's team states, the proof page's team
  proof, the Review card, the server (`glossTeam`, `glossTeamNotYet`, `glossTeamNoteNeeded`, `afterApproval`) and the
  fee form in Accounts → «إعدادات التوصيل والدفع» (`/api/admin/gloss-team-fee`, `glossTeamFee(s)`). Nothing of it was
  ever switched on, so no order carries it.
- **Raised gloss on business cards and folded cards: removed** (data and the editor's per-product settings).
- **«أسود مطفي» on business cards (black printed on white): removed.** Black is a real black paper, on folders only.
- **The 17 "later" products of the #306 research** (postcards, invitations, … calendars): not planned any more. Only
  letterheads and folders take finishes, unless Management decides otherwise.

## 4. Who does what, in order

**Picture first** (owner's rule of 30 Nov) for everything new a customer or the team will see. Removals of things never
switched on are not new features and need no picture.

1. **UI/UX account (third account): the pictures**, via the `[DESIGN]` issue opened with this plan:
   - The finishes in the editor for letterheads and folders: picking a part of the design and giving it a finish
     (plain, spot UV, raised gloss, raised foil + colour, hot foil + colour); several colours; how each looks on the
     canvas so the customer can tell them apart (spot UV a flat clear shine; raised gloss a raised clear shine; raised
     foil a raised metallic of its colour; hot foil a flat metallic of its colour; holographic and glitter their own
     look); the greyed state under 1,000 with its reason.
   - **The preview** (Realistic and 3D): each finish showing well, as rule 4 says.
   - **A black folder in the editor:** no ink tools; text and shapes become hot foil (6 colours) or one of the other
     finishes; what the customer sees when a design made for white is moved onto black.
   - The proof page, the cart line and the order lines with several finishes and colours.
   - The printer's job card and send panel: one file per finish and per foil colour.
2. **«editor» chat: build the editor and preview parts** once the pictures are approved (its files: `editor.js`,
   `editor.html`, `gloss-*.js`, `preview.js`, `preview3d.js`, `src/gloss.js`, `public/js/gloss-rules.js`). Now, before
   the pictures: remove the team choice from the editor, and take raised gloss off business cards and folded cards in
   its per-product settings (`gloss-rules.js`), as `// ed:` work with a `[MERGE]`. Generalise the gloss layer into
   finish layers (one mask per finish and per foil colour) when the pictures are approved.
3. **Main chat: the server, shop pages and dashboard.**
   - Now: remove the team parts listed in section 3 (server, cart, checkout, emails, order and proof pages, Review card,
     fee form, tests) and «أسود مطفي» on business cards; one release through the full test run.
   - After the pictures: letterhead and folder packs of 1,000+; black folder paper (real blank); the server's rules
     (finishes only on these two products, only from 1,000, no ink layer on black, foil colours from the list); prices
     per finish and colour; cart, checkout, order, invoice and email lines; the printer's files (one mask per finish and
     per foil colour, named so the printer cannot mix them up); the send panel and the printer's price list per finish;
     Accounts' cost lines per finish.
4. **Warehouse chat:** the black folder card as a blank («خامة سادة»), counted on its own (not the white card's).
   Foil is the printer's, not ours, unless Management says we supply it.
5. **Research chat:** the printer's or workshop's quote for each finish, foil colour and the black folder card, at
   1,000 and the larger packs, and its days; and a test run to approve before anything goes on. Finishes stay switched
   off (`RAISED_GLOSS`, renamed for all finishes) until Management says so.
6. **QA chats:** test each step against this file; the biggest case: a 5,000-letterhead order with three foil colours,
   raised gloss and spot UV on one design.

## 5. Still open (asked when it comes up, not guessed)

- Pack sizes above 1,000 and their prices: from the printer's quote.
- Whether the finishes add days: from the printer's quote (none added until then).
- Folders: only the outside front today; whether the inside or the pocket can take finishes: in the pictures.
