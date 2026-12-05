# Three small pictures: notes (5 Dec 2026)

Made on a local copy of the real pages (golden test data, signed in as Operations); CSS/DOM injected by scripts in `mock/` (`t-p1.js`, `t-p23.js`, helper `t-lib.js`). Nothing in `src/` or `public/` touched. PNGs in `img/`, scale 2, `<id>-<ar|en>-<1366|360>.png`. Side-menu footer name replaced with the role name; no console errors in any frame.

## Picture 1 (tiles, as Operations)
- q1a-before: real page. q1b-after: new neutral `#stats .stat` tile «تحويلات للمراجعة» (count `.has`, accent number) right after «مستني الدفع»; split line under the group's help line (`.muted.small`). q1c-zero-transfers / q1c-zero-unpaid: each half at 0 (that tile and its rows gone, line shows one part).
- 360: row scrolls sideways (`#stats` overflow-x). q1b-after-360 scrolls the new tile into view; q1b2-after-first-screen-360 shows the first screen: the new tile is NOT visible there in English (x=558 of 360) and only partly in Arabic: no edge cue exists today (known gap, not drawn).
- Spec vs real: the real split line (admin.js:3393) lists transfers first («تحويلين للمراجعة، ٣ طلبات مستنية الدفع»); the spec/pictures say waiting first. I drew the spec's order.
- Management frame not drawn (differs only by amount and «راجع الدفع»).

## Picture 2
- q2a-before: real single panel (POD-1013 opened from POD-1013 + POD-1016 ticked). q2b-after: one `.na-note` (no tone, `role="status"`) directly under the order line, product name in `<bdi>`; the other piece stays ticked behind.

## Picture 3A
- q3a-before: real panel for POD-1029 + POD-1030, house chosen, red refusal beside «إرسال» (same inline red as the live code). q3a-after: bar with `.na-note` sentence as first child (`flex:1 1 100%`), «ابعتهم مع بعض» `aria-disabled="true"` + `aria-describedby`, look = `.btn:disabled` values (needs the one-selector CSS rule from ds-check). q3a-after-focus: same with the dashboard ring (2px accent, offset 2).
- Bar needs `flex-wrap: wrap` for the sentence to take its own line (injected; check the real `.q-pickbar` has it).

## Picture 3B
- q3b-before: POD-1010's three pieces, email chosen, red line after «إرسال» (the real page shows both chips off here because the local place has no e-mail or phone, so chips were enabled by injection). q3b-after: «الإيميل» `.chip-radio.is-off` + muted «(واحدة واحدة بس)», WhatsApp checked, `.muted.small` sentence under the chips. No line-through.

## Measured / notes
- Tiles 44 px high at 360 (36 at 1366, as today). Bar buttons 44 px. Chips 44 px at 360.
- Words word for word from ux-spec.md; every sentence fits at 360 (wraps to 2 lines, no sideways scroll except the tile row).
- Dimmed chip text and zero tile are about 4:1 (below 4.5), as ds-check says; the sentence under the chips carries the meaning at full contrast.
- English footer shows "Operations / Operations" (name replaced, role line unchanged).
