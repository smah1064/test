# QA of the two build files, #343 (QR code tool)

Checked: `handoff-editor.md` (E, 29,0xx characters) and `handoff-main.md` (M, 26,0xx characters), both under 60,000. Nothing committed, posted or sent.

**Verdict: pass with fixes.** The fixes were small and are done. One small decision is left (below).

## What I checked, and how
- Every key in `ux-spec.md` section 3, in both languages, against both files by script: every key is in the file that owns it, character for character. No key is missing from both files. The three legal sentences equal `sheet-content.md`.
- 38 product ids: identical in E and M. All `img/` links point to files that exist. No em-dash or en-dash in either file (counted by character). No "supplier" for a printer or workshop, no cash on delivery, no "we print", no people's names. Samples (سارة أحمد, CafeNile, nile2026) are invented.
- Management's words are exact with Cairo times in both files ("64. A 65. A 66. A 67. A" 13:45; "Yes for all recommended" 14:44, 6 Dec).
- Rulings 8, 9, 10 and answers 64 to 67: applied, nothing contradicts them. Try-it only in the preview; tick words with "may"; Wi-Fi warning under the password box; eight dots always; guarantee says "preview" and "remade free"; one tile size (S6's small tile is the picture's); the server builds every line; password revealed on tap only (team: `files` right; proof: holder of the link); flag off until the test print.

## What I fixed (file, where, before and after)
1. **M, section 3 rule 1.** Before: "a shared module" with no name. After: `public/js/qr-rules.js` (`window.POD_QR`), exports `payload`, `opens`, `limits`, `normalizePhone`, as E says; the server builds every line, always.
2. **M, section 3 rule 3.** Before: "the exact request field is agreed with the editor chat". After: the field is `qrConfirmed: true`, the date `qrRightsAt`.
3. **E section 4 (seam) and M section 3.** Both now list the same five names (`qr`, `qr-rules.js` / `POD_QR` with its four exports, `qrConfirmed`, `qrRightsAt`, server builds the lines) and say any change is agreed on #343 before coding by both chats. E said only "if M names these differently, raise it".
4. **Sending line.** E: added "Posted on #343 only after Management's OK to send" (it had none). M: two places reworded so they say the files are posted only after his OK to send (question 70) and do not say he gave it. E header: removed the stray "Not covered here." and changed "rulings 1 to 9" to "1 to 10".
5. **E, picture list S11 and rule 14.** Before: a «جرّبه» button. The spec has no such key and the picture shows none: «جرّبه» only starts the sentence `qr.try`. After: "the try-it sentence (`qr.try`) and «افتحه هنا»".
6. **M, section 7, "Used by the proof".** The six `qr.opens.*` lines were only named ("spec §3"), so M did not stand alone. Added the six lines in a table, exact.

## Coverage of spec rules and screens
- **E only:** rules 1 to 3 (use of the flag), 4 to 20, 21 (the tick dialog), 23 (the short warning line in the editor), 27 (nothing to build). Screens S1 to S13.
- **M only:** rule 1 and 4 (setting the flag, the server refusal `qrNotHere`), 22, 23 (the two guarantee sentences), 24, 25, 26, 27, and the server's checks of boxes (rules 5 to 9, 15 as validation). Screens S14, S15 and the cart item's proof block.
- **Both, same content (checked):** rule 1 (38 ids), 21 (E dialog and `qrConfirmed`, M stamps `qrRightsAt`), 6 (E and M both describe the Egyptian rule; M adds the server check), 16 (names list: E `qr.same`, M `admin.qr.same`).
- Nothing falls between the two files. Not on a screen but needed: none.

## Left for the chief of staff (real decisions only)
1. **Mirrored window sticker (rule 17):** E says "the server mirrors the file" and tests it, but neither file says whose code does the mirroring (it exists today in `src/dispatch.js`). Decide: leave to the builders (my suggestion: the main chat checks that the existing mirroring still applies to a vector code).
2. Nothing else. The code tile is 72 px in E and `ds.md`; ruling 9 mentions 74 px for the other forms. Not a conflict, left as 72.
