# Owner questions sheet: the words (task 2026-12-04-owner-questions)

UX designer, 4 Dec 2026. Word lists for cards 10, 4, 5, 2 and 11a, after QA (`qa.md`).

**Every "New" wording here is a draft for the owner's approval.** Nothing is built from this file until he says yes.
Every "Today" text was read in the code on branch `uiux/design-work` on 4 Dec (file:line given). No site run was
needed; no code was edited. Context7 could not be reached (the proxy refused it) and was not needed: this is wording.

Users: the team on the dashboard (Operations, Finance, Warehouse, Management), mostly on phones, for cards 10, 4
and 2; customers on phones for cards 5 and 11a. Goal: the same journeys as today with truthful words (nothing is
printed at our place; printers and workshops are named together; blanks, production supplies and packaging are never
one word). No journey step changes in this file, so there is no new screen or state: each row replaces a text in the
state where it already appears. The two places where a text gains a state are said in their rows (card 10, row 21;
card 2, the pills).

---

## 1. Card 10: the «الورش» / plain «خامة» wording fixes in the "restores" batch

Marks: **Plan §x** = already in the approved plan (`docs/no-inhouse/plan.md`, 3 Dec, #240). **Rule 30 Nov** = the
owner's wording rule in CLAUDE.md (printer / workshop, never one where both are meant). **Rule 3 Dec** = his
blanks / production supplies / packaging rule in CLAUDE.md (never a plain «خامة / خامات»).

### 1a. The rows the study named (F2, F12, F18, F19, F31 and §7)

| # | Key (file:line) | Today (Arabic / English) | New Arabic (draft) | New English (draft) | Mark |
|---|---|---|---|---|---|
| 1 | `wh.tab.ws` (`public/js/i18n-admin-warehouse.js:20`) | «الورش» / “Workshops” | «المطابع والورش» | “Printers & workshops” | Rule 30 Nov |
| 2 | `wh.home.noneOut` (`i18n-admin-warehouse.js:128`) | «مفيش حاجة بتاعتنا عند ورشة دلوقتي.» / “Nothing of ours is at a workshop now.” | «مفيش حاجة بتاعتنا عند مطبعة أو ورشة دلوقتي.» | “Nothing of ours is at a printer or workshop now.” | Rule 30 Nov |
| 3 | `wh.lead.ws` (`i18n-admin-warehouse-ws.js:10`), one phrase | «…التسليم من لوحة «ابعت للورشة» في الإنتاج…» / “…from the job’s “send to workshop” panel…” | «…التسليم من «إرسال للمطبعة/الورشة» في الإنتاج…» (rest unchanged) | “…from the job’s “Send to printer or workshop” form…” (rest unchanged) | Rule 30 Nov; the button's real name (`houses.send`, `i18n.js:1745`) |
| 4 | `wh.ws.howTo` (`i18n-admin-warehouse-ws.js:12`) | «التسليم بيتعمل من لوحة «ابعت للورشة» في الإنتاج، وإيصاله بيظهر هنا.» / “A hand-over is made from the job’s “send to workshop” panel in Production: its slip then shows here.” | «التسليم بيتعمل من «إرسال للمطبعة/الورشة» في الإنتاج، وإيصاله بيظهر هنا.» | “A hand-over is made from the job’s “Send to printer or workshop” form in Production: its slip then shows here.” | Rule 30 Nov; same button name |
| 5 | `wh.ws.noNotes` (`i18n-admin-warehouse-ws.js:23`) | «لسه مفيش تسليم لورش.» / “No hand-overs yet.” | «لسه مفيش تسليم لمطابع أو ورش.» | “No hand-overs yet.” (stays) | Rule 30 Nov |
| 6 | `wh.ws.noPerm` (`i18n-admin-warehouse-ws.js:99`) | «التسليم والاستلام محتاجين علامة «يسلّم للورش ويستلم منها».» / “…need the tick “Hand over to and receive back from workshops”.” | «التسليم والاستلام محتاجين علامة «يسلّم للمطابع والورش ويستلم منها».» | “Handing over and receiving back need the tick “Hand over to and receive back from printers & workshops”.” | Follows row 7 |
| 7 | `wh.tick.workshop` (`i18n-admin-warehouse-items.js:196`) and the same tick in `src/roles.js:48` | «يسلّم للورش ويستلم منها» / “Hand over to and take back from workshops” (items) and “Hand over to and receive back from workshops” (roles) | «يسلّم للمطابع والورش ويستلم منها» | “Hand over to and receive back from printers & workshops” (one English in both files) | Plan §3.5 (names the tick «يسلّم للمطابع والورش») |
| 8 | `wh.ticks.gap` (`i18n-admin-warehouse-items.js:205`) | «فرق ورشة (بايظ / ناقص)» / “A workshop gap (spoiled / missing)” | «فرق مطبعة/ورشة (بايظ / ناقص)» | “A printer's or workshop's gap (spoiled / missing)” | Rule 30 Nov |
| 9 | `src/roles.js:381` (activity log) | «سلّم قطع لورشة» / “Handed pieces over to a workshop” | «سلّم قطع لمطبعة أو ورشة» | “Handed pieces over to a printer or workshop” | Rule 30 Nov |
| 10 | `src/roles.js:382` | «لغى تسليم لورشة» / “Cancelled a hand-over to a workshop” | «لغى تسليم لمطبعة أو ورشة» | “Cancelled a hand-over to a printer or workshop” | Rule 30 Nov |
| 11 | `src/roles.js:383` | «استلم قطع من ورشة» / “Received pieces back from a workshop” | «استلم قطع من مطبعة أو ورشة» | “Received pieces back from a printer or workshop” | Rule 30 Nov |
| 12 | `src/roles.js:384` | «قرر فرق ورشة» / “Decided a workshop's gap” | «قرر فرق مطبعة/ورشة» | “Decided a printer's or workshop's gap” | Rule 30 Nov |
| 13 | `house.paysHouse` (`public/js/i18n.js:1974`), F18 | «على حساب المطبعة/الورشة ({house}): تتعاد ببلاش، والخامة اللي باظت على حسابهم» / English already says “our spoiled blank” | «على حساب المطبعة/الورشة ({house}): تتعاد ببلاش، والخامة السادة اللي باظت على حسابهم» | stays | Rule 3 Dec |
| 14 | `src/roles.js:326` (activity log and approvals), F19 | «خامة جديدة» / “New material” | «صنف جديد» | “New stock item” | Rule 3 Dec |
| 15 | `src/roles.js:327` | «بيانات خامة» / “Material details” | «بيانات صنف» | “Stock item details” | Rule 3 Dec; the route's own summary already says «بيانات صنف» (`src/app.js:11574`) |
| 16 | `src/roles.js:328` | «خامات منتج» / “A product's recipe” | «الخامات السادة بتاعة منتج» | “A product's blanks” | Rule 3 Dec; the route's own summary already says «الخامات السادة بتاعة…» (`src/app.js:11583`); a recipe takes blanks only (`src/material-kinds.js:7-8`) |
| 17 | `src/roles.js:329` | «جرد خامة» / “Stock count” | «جرد صنف» | stays | Rule 3 Dec |
| 18 | `src/roles.js:316` | «شال جرد خامة» / “Took back a stock count” | «شال جرد صنف» | stays | Rule 3 Dec |
| 19 | `fin.chip.supplier` (`public/js/i18n-admin-finance.js:18`), F31 | «موردين (خامات سادة ومستلزمات)» / “Suppliers (blanks & supplies)” | «موردين (خامات سادة ومستلزمات إنتاج وتغليف)» | “Suppliers (blanks, production supplies & packaging)” | Rule 3 Dec (and 30 Nov: a supplier sells all three) |
| 20 | `fin.kind.supplier` (`i18n-admin-finance.js:26`), F31 | «مورد (خامات سادة ومستلزمات)» / “Supplier (blanks & supplies)” | «مورد (خامات سادة ومستلزمات إنتاج وتغليف)» | “Supplier (blanks, production supplies & packaging)” | Same |
| 21 | `wh.items.f.namePh` (`public/js/i18n-admin-warehouse-items.js:142`), F12 | «مثلًا تيشيرت قطن سادة (كلاسيك)» / “e.g. Plain cotton T-shirt (classic)”, shown while «مستلزمات إنتاج» is the chosen kind | The example follows the chosen kind: `wh.items.f.namePh.blank` «مثلًا تيشيرت قطن سادة (كلاسيك)»; `wh.items.f.namePh.supply` «مثلًا بكرة خيط تطريز أبيض»; `wh.items.f.namePh.packaging` «مثلًا كرتونة شحن ٣٠ × ٢٠ × ١٠ سم» | “e.g. Plain cotton T-shirt (classic)”; “e.g. White embroidery thread, one spool”; “e.g. Shipping box 30 × 20 × 10 cm” | Rule 3 Dec. Three new keys and one small behaviour (the grey example changes with the kind). If the main chat wants words only: one example that matches the kind chosen at the start, the `.supply` one |

Rows 19 and 20 are long for a chip. If the UI designer finds they do not fit at 360 px, the fallback is the bare
«موردين» / “Suppliers” and «مورد» / “Supplier”: the owner's rule already defines the word, and it mixes nothing.

Not a wording row: `wh.tick.issue` «يصرف للإنتاج» / “Issue to production” (`i18n-admin-warehouse-items.js:194`,
`src/roles.js:46`). Plan §3.5 merges this tick into row 7's; that is a change to the ticks, already approved, and
needs no new word.

### 1b. The same rule on the same screens, found by a search, not named in the study

The study's F2 listed six places. A search of `public/js/i18n-admin-warehouse*.js` and `i18n-admin-roles.js` for
«ورشة / الورش» with no «مطبعة» beside it finds 37 more lines on the very screens rows 1 to 12 change. If only 1a is
built, the tab will say «المطابع والورش» and the lines under it will still say «الورشة». All 37 follow one of four
patterns, so the owner approves four word pairs, not 37 sentences. Where the screen knows which printer or workshop
it is, its own name is better than either word.

| Pattern | Today | New Arabic (draft) | New English (draft) | Lines (all verified) |
|---|---|---|---|---|
| A. The one this job or slip is at | «الورشة» / “the workshop” | «المطبعة/الورشة» | “the printer or workshop” | `i18n-admin-warehouse.js:80`; `-items.js:44, 48, 102, 122`; `-out.js:25`; `-qr.js:39`; `-ws.js:47, 56, 94, 100, 113, 114`; `-count.js:199, 205, 209`; `-rep.js:67, 83, 113`; `-tr.js:212` |
| B. Any one of them | «ورشة / لورشة / من ورشة» / “a workshop” | «مطبعة أو ورشة» | “a printer or workshop” | `i18n-admin-warehouse.js:84, 85, 119`; `-ws.js:32, 71`; `-rep.js:118` |
| C. All of them | «الورش / لورش» / “workshops” | «المطابع والورش» | “printers & workshops” | `i18n-admin-warehouse.js:148`; `-items.js:61`; `-ws.js:24`; `-rep.js:63`; `i18n-admin-roles.js:57` |
| D. The gap | «فرق ورشة / فرق الورش / فرق الورشة» / “a workshop gap” | «فرق مطبعة/ورشة» (plural «فروق المطابع والورش») | “a printer's or workshop's gap” | `i18n-admin-warehouse.js:159`; `-ws.js:108`; `-count.js:155, 190, 191`; `-tr.js:59` |

Mark for all four: **Rule 30 Nov**. Examples, so the pattern is clear: `wh.ws.all` «كل الورش» → «كل المطابع
والورش» / “All printers & workshops”; `wh.ws.back` «استلام من ورشة» → «استلام من مطبعة أو ورشة» / “Back from a
printer or workshop”; `wh.dec.gap.house` «الورشة تتحمّل» → «المطبعة/الورشة تتحمّل» / “The printer or workshop
pays”; `wh.items.qAt` «{n} عند الورش» → «{n} عند المطابع والورش» / “{n} at printers & workshops”.

Left alone on purpose (a workshop really is meant): the lantern's «ملف الورشة كامل (ZIP)» (`i18n.js:2142-2144`,
`i18n-admin-products.js:123`), «الكبس خطوة تانية في ورشة» and «اختار ورشة الكبس» (`i18n.js:2285-2287`), the CNC
note (`i18n.js:2101`, and process notes are plan §3.1.8 anyway). Not judged: `dw.files` «ملفات للورشة»
(`i18n-admin-photo-product.js:95`).

---

## 2. Card 4: the 11 dashboard texts

Three groups, so the card can be titled honestly:

- **Q = about the print list / print queue** («قائمة الطباعة», «قايمة الطباعة», «طابور الطباعة»): 5 rows.
- **P = another print word** («هيتطبع», «هتتطبع», «بتتطبع», «الطباعة»): 5 rows.
- **O = no print word today**, changed so it matches the plan's new Operations text: 1 row (Finance's «(تنفيذ وشحن)»).

Suggested honest title: “Dashboard: the 11 team texts that speak of printing at our place” with the sub-line “5
say ‘print list / queue’, 5 use another print word, 1 (Finance's role text) follows from them”. Or split the O row
off into card 10's batch, since it follows plan §3.5.

One phrase is used throughout: «مستني يتبعت» / “waiting to be sent”, the Production group's own name
(`sh.n.toMake`, `public/js/i18n-admin-shell.js:126`; `admin.now.print`, `public/js/i18n.js:1980`). Where a full
sentence has room, it says where to: «لمطبعة أو ورشة», because «يتبعت» alone can be read as shipped to the customer.

| # | Group | Key (file:line) | Today (Arabic / English) | New Arabic (draft) | New English (draft) |
|---|---|---|---|---|---|
| 1 | Q | `dpay.hint.full` (`public/js/i18n.js:2336`) | «المبلغ كامل: الطلب هيبقى مدفوع ويدخل قائمة الطباعة.» / “Full amount: the order becomes paid and joins the print queue.” | «المبلغ كامل: الطلب هيبقى مدفوع ويبقى مستني يتبعت.» | “Full amount: the order becomes paid and waits to be sent.” |
| 2 | P | `dpay.hint.less` (`i18n.js:2337`) | «أقل من المطلوب: هيتسجل {amount}، وفاضل {left} على العميل. الطلب مش هيتطبع، والعميل معاه {h} ساعة جديدة يكمّل.» / “…The order does not print, and the customer gets a fresh {h} hours for the rest.” | «أقل من المطلوب: هيتسجل {amount}، وفاضل {left} على العميل. الطلب لسه مش هيتبعت لمطبعة أو ورشة، والعميل معاه {h} ساعة جديدة يكمّل.» | “Less than due: {amount} is recorded and {left} is left. The order isn't sent to a printer or workshop yet, and the customer gets a fresh {h} hours for the rest.” |
| 3 | Q | `dpay.done.paid` (`i18n.js:2348`) | «اتسجل: الطلب اتدفع ودخل قائمة الطباعة.» / “Recorded: the order is paid and joins the print queue.” | «اتسجل: الطلب اتدفع ومستني يتبعت.» | “Recorded: the order is paid and waits to be sent.” |
| 4 | Q | `dpay.paidFrom` (`i18n.js:2354`), the pictured row | «الطلب دخل قائمة الطباعة. ميعاد التوصيل بيتحسب من الدفع: {date}.» / “The order joined the print queue. Delivery counts from the payment: {date}.” | «الطلب مستني يتبعت. ميعاد التوصيل بيتحسب من الدفع: {date}.» | “The order is waiting to be sent. Delivery counts from the payment: {date}.” |
| 5 | Q | `pay.receivedDone` (`i18n.js:2081`) | «اتعلّم مدفوع، والشغل راح لقايمة الطباعة.» / “Marked paid: the jobs go to the print queue.” | «اتعلّم مدفوع، والشغل مستني يتبعت.» | “Marked paid: the jobs are waiting to be sent.” |
| 6 | P | `pay.waitingHelp` (`i18n.js:2055`) | «طلبات بالدفع المقدّم لسه ماتدفعتش: مش هتتطبع غير لما تعلّم إن الفلوس وصلت.» / “Paid in advance and not paid yet: not printed until you mark the money received.” | «طلبات بالدفع المقدّم لسه ماتدفعتش: مش هتتبعت لمطبعة أو ورشة غير لما تعلّم إن الفلوس وصلت.» | “Paid in advance and not paid yet: not sent to a printer or workshop until you mark the money received.” |
| 7 | Q | `rv.approved` (`public/js/i18n-review.js:143`) | «اتوافق عليه: الطلب دلوقتي في طابور الطباعة.» / “Approved for printing: it is in the print queue now.” | «اتوافق عليه: دلوقتي مستني يتبعت لمطبعة أو ورشة.» | “Approved: it now waits to be sent to a printer or workshop.” |
| 8 | P | `rv.mineLine` (`public/js/i18n-admin-shell.js:202`), second sentence | «الأقدم الأول. مفيش حاجة هنا بتتطبع قبل ما توافق عليها.» / “Oldest first. Nothing here prints before you approve it.” | «…مفيش حاجة هنا بتتعمل قبل ما توافق عليها.» (first sentence: card 2) | “…Nothing here is made before you approve it.” |
| 9 | O | `role.finance.never.prices` (`public/js/i18n-admin-roles.js:52`) | «ما بيغيّرش أسعار البيع ولا بيانات الدفع، ولا شغل الطلبات (تنفيذ وشحن).» / “Changes selling prices or the payment details, or works on orders (making, shipping).” | «ما بيغيّرش أسعار البيع ولا بيانات الدفع، وما بيشتغلش على الطلبات (إرسال للمطابع والورش، وفحص، وشحن).» | “Changes selling prices or the payment details, or works on orders (sending to printers & workshops, checking, shipping).” |
| 10 | P | `wh.lead.home` (`public/js/i18n-admin-warehouse.js:58`), last sentence | «…صفر مخزون عمره ما بيوقّف الطباعة: بيطلع تنبيه والصنف يدخل قائمة الشراء.» / “…Zero stock never stops printing: a warning, and the item goes on the “to buy” list.” | «…صفر مخزون عمره ما بيوقّف طلب: بيطلع تنبيه والصنف يدخل قائمة الشراء.» | “…Zero stock never stops an order: a warning, and the item goes on the “to buy” list.” |
| 11 | P | `wh.out.usedSub` (`public/js/i18n-admin-warehouse-out.js:65`) | «القطعة اتعلّم عليها «خلصت» قبل ما تتصرف: اتخصمت لوحدها عشان الطباعة متقفش» / “Marked done before it was issued: taken by itself so printing never stops” | «القطعة اتعلّم عليها «خلصت» قبل ما تتصرف: اتخصمت لوحدها عشان الطلب ما يقفش» | “Marked done before it was issued: taken by itself so the order isn't held up” |

What changed from the card's drafts, answering QA:

- Row 2: «الطلب مش هيتعمل لسه» is gone; «الطلب لسه مش هيتبعت لمطبعة أو ورشة» says the true thing (an unpaid order
  is not sent) in the team's word order.
- Row 6: «مش هتتبعت تتعمل غير لما» is gone; one verb, «مش هتتبعت لمطبعة أو ورشة غير لما».
- Row 9: «بعت» as a noun is gone; «إرسال» is the word already on the button («إرسال للمطبعة/الورشة»,
  `houses.send`, `i18n.js:1745`). The sentence also gets its missing verb («وما بيشتغلش على الطلبات»).
- Row 1: «ويبقى جاهز يتبعت لمطبعة أو ورشة» became «ويبقى مستني يتبعت», the same phrase as rows 3 to 5.

Three more "print list / queue" texts exist and are not among the eleven (found by searching every file for the
three spellings). The card should either take them in (14 texts) or say "11 of 14":

| Key (file:line) | Who reads it | Today | New Arabic (draft) | New English (draft) |
|---|---|---|---|---|
| `shopEdit.printed` (`public/js/i18n.js:1134`; shown by `public/js/editor.js:8350`) | The team, after saving a design they edited for a customer | «اتحفظ: رايح على طابور الطباعة.» / “Saved: it goes to the print queue.” | «اتحفظ: دلوقتي مستني يتبعت لمطبعة أو ورشة.» | “Saved: it now waits to be sent to a printer or workshop.” |
| `houses.addHelp` (`i18n.js:1710`), last part | Whoever adds a printer or workshop | «…وبعدها ابعت الشغل بالإيميل أو واتساب من قائمة الطباعة.» / “…then send jobs by email or WhatsApp from the print queue.” | «…وبعدها ابعت الشغل بالإيميل أو واتساب من «الإنتاج».» | “…then send jobs by email or WhatsApp from “Production”.” |
| `REFUSED_AREAS.queue` (`src/app.js:658`) | Management, in the activity log, when a page was refused | «قائمة الطباعة» / “the print queue” | «الإنتاج» | “Production” |

The rows already in the approved plan stay out of this card, as the card says: the Operations role texts (§3.5), the
waste reason "a misprint" (§3.2.5), the process notes (§3.1.8).

---

## 3. Card 5: the customer texts that say "we print"

### The count

- The study's "eleven texts" are **twelve keys**: the order-page line comes in two count forms
  (`track.now.awaitingOne` and `track.now.awaitingMany`).
- QA's email is real: `src/notify.js:752` (Arabic) and `:760` (English), the "a change is needed" email. With it
  the card's set is **twelve texts** (thirteen strings).
- A search of every customer text for «نطبع» and “we print” finds **six more** of the same kind (table 3b). So
  the honest number is twelve asked about, eighteen in all. I recommend the card says “twelve customer texts (and
  six more of the same kind, listed)” so a yes covers what he can read in the fold.

### The forms, so the title does not promise one

Nine of the twelve become the passive «يتطبع / بتتطبع / الطباعة تبدأ» (“is printed”). Two use his own production
word «يتعمل» (rows 3 and 8: the guarantee, as the plan's “we make it again”; and «بيتعمل مخصوص ليك»). One loses the
print word altogether (row 10, an error message). Suggested title: “…to neutral words such as «قبل ما يتطبع»”.

### 3a. The twelve

| # | Key (file:line) | Today (Arabic / English) | New Arabic (draft) | New English (draft) |
|---|---|---|---|---|
| 1 | `hm.trust2.proofS` (`public/js/i18n.js:86`) | «قبل ما نطبع» / “before we print” | «قبل ما يتطبع» | “before it's printed” |
| 2 | `hm.a3` (`i18n.js:96`) | «أيوه. بتشوف ملف الطباعة وشكله على المنتج، ومش بنطبع غير اللي وافقت عليه.» / “…and we only print what you approved.” | «أيوه. بتشوف ملف الطباعة وشكله على المنتج، ومش بيتطبع غير اللي وافقت عليه.» | “Yes. You see the print file and how it looks on the product, and only what you approved is printed.” |
| 3 | `gu.intro` (`i18n.js:110`) | «…نطبعهالك تاني ببلاش أو ترجعلك فلوسك، وانت اللي تختار.» / “…we reprint it free or give you your money back: you choose.” | «…نعملهالك تاني ببلاش أو ترجعلك فلوسك، وانت اللي تختار.» | “…we make it again free or give you your money back: you choose.” |
| 4 | `track.now.awaitingOne` (`public/js/i18n-aftercare.js:55`) | «في منتج مستني موافقتك على البروفة بتاعته. هنطبعه أول ما توافق.» / “…We print it as soon as you approve.” | «في منتج مستني موافقتك على البروفة بتاعته. هيتطبع أول ما توافق.» | “One item is waiting for you to approve its proof. It is printed as soon as you approve.” |
| 5 | `track.now.awaitingMany` (`i18n-aftercare.js:56`) | «عدد المنتجات المستنية موافقتك على البروفة: {n}. هنطبع كل واحد أول ما توافق.» / “…We print each one as soon as you approve.” | «عدد المنتجات المستنية موافقتك على البروفة: {n}. كل واحد هيتطبع أول ما توافق عليه.» | “{n} items are waiting for you to approve their proofs. Each one is printed as soon as you approve it.” |
| 6 | `proofPage.intro` (`public/js/i18n-proof.js:132`) | «من فضلك راجع كل حاجة تحت. إحنا بنطبع الملف ده بالظبط.» / “…We print exactly this file.” | «من فضلك راجع كل حاجة تحت. الملف ده هو اللي هيتطبع بالظبط.» | “Please check everything below. Exactly this file is printed.” |
| 7 | `item.awaitingHint` (`i18n-proof.js:175`) | «عملنالك بروفة جديدة. من فضلك راجعها ووافق عليها علشان نطبع.» / “…approve it so we can print.” | «عملنالك بروفة جديدة. من فضلك راجعها ووافق عليها علشان الطباعة تبدأ.» | “We made a new proof for you. Please check it and approve it so printing can start.” |
| 8 | `view.likeIt` (`public/js/i18n-view.js:21`) | «عجبك؟ صمّم بتاعك واحنا نطبعهولك.» / “Like it? Design your own and we'll print it for you.” | «عجبك؟ صمّم بتاعك وهيتعمل مخصوص ليك.» | “Like it? Design your own and it's made for you.” |
| 9 | `design.nameAsk.text` (`i18n.js:771`) | «التصميم ده مكتوب عليه {name}. اكتب اسمك وإحنا هنطبعه مكانه.» / “…Write your own name and we'll print it instead.” | «التصميم ده مكتوب عليه {name}. اكتب اسمك وهيتطبع مكانه.» | “This design says {name}. Write your own name and it's printed instead.” |
| 10 | `photos.tipNotImage` (`public/js/i18n-photos.js:34`) | «بنطبع الصور بس (JPG أو PNG).» / “Only photos can be printed (JPG or PNG).” | «الملف ده مش صورة. اختار صورة JPG أو PNG.» | “This file isn't a photo. Choose a JPG or PNG photo.” |
| 11 | `rights.text` (`i18n.js:426`), second sentence | «…بنطبع بس التصاميم اللي ملكك أو معاك إذن بطباعتها (مثلًا من الماركة أو النادي أو الفنان).» / “…We can only print designs you own or have permission to print…” | «…بتتطبع بس التصاميم اللي ملكك أو معاك إذن بطباعتها (مثلًا من الماركة أو النادي أو الفنان).» | “…Only designs you own or have permission to print can be printed (for example from the brand, club or artist).” |
| 12 | `pp2.why.p` (`i18n.js:449`), opening words | «عشان نطبع طلبك ونوصّله ونكلمك بخصوصه…» / “Only to print and deliver your order, contact you about it…” | «عشان طلبك يتطبع ويوصلك، ونكلمك بخصوصه…» (rest unchanged) | “Only to get your order printed and delivered, contact you about it…” (rest unchanged) |
| 13 | The "change needed" email, `src/notify.js:752` (Arabic), `:760` (English) | «راجعنا ${product} ومحتاج تعديل قبل ما نطبعه.» / “We checked your ${product} and something needs changing before we print.” | «راجعنا ${product} ومحتاج تعديل قبل ما يتطبع.» | “We checked your ${product} and something needs changing before it is printed.” |

Rows 4 and 5 are one text in two count forms. Changes from the card's drafts: row 11 now agrees («بتتطبع بس
التصاميم»); row 7 no longer leaves «يتطبع» hanging after a feminine «بروفة»; row 8 uses his «بيتعمل مخصوص ليك»
instead of the invented «وهيتطبعلك»; row 10 follows the error pattern (what is wrong, what to do).

### 3b. Six more of the same kind (found by a search; not in the study's eleven)

| # | Key (file:line) | Today (Arabic / English) | New Arabic (draft) | New English (draft) |
|---|---|---|---|---|
| 14 | The new-proof email, `src/notify.js:752` (Arabic), `:760` (English), the other half of row 13's line | «جهّزنالك بروفة جديدة لـ ${product}. راجعها ووافق عليها عشان نبدأ الطباعة.» / “…approve it so we can print.” | «جهّزنالك بروفة جديدة لـ ${product}. راجعها ووافق عليها عشان الطباعة تبدأ.» | “We have a new proof for your ${product}. Please check and approve it so printing can start.” |
| 15 | `photos.adviceSource` (`public/js/i18n-photos.js:98-99`), last sentence | «…أو سيبها وهنطبعها زي ما هي.» / “…Or keep it and we print it as it is.” | «…أو سيبها وهتتطبع زي ما هي.» | “…Or keep it and it is printed as it is.” |
| 16 | `msg.svgHtml` (`public/js/i18n.js:939`) | «الملف ده فيه أجزاء ماينفعش نطبعها. …» / “This file has parts we can't print. …” | «الملف ده فيه أجزاء ماينفعش تتطبع. …» (rest unchanged) | “This file has parts that can't be printed. …” |
| 17 | `drinkwareInvalid` (`src/i18n.js:369`) | «المقاسات دي متطلعش كوباية نقدر نطبع عليها. راجعها وجرّب تاني.» / “These measurements don't make a cup we can print. …” | «المقاسات دي متطلعش كوباية ينفع يتطبع عليها. راجعها وجرّب تاني.» | “These measurements don't make a cup that can be printed on. Check them and try again.” |
| 18 | The calendar year's hint (`src/products.js:103`) | «السنة اللي هنطبع شهورها.» / “The year whose months we print.” | «السنة اللي شهورها هتتطبع.» | “The year whose months are printed.” |
| 19 | The desk calendar's description (`src/products.js:2425`), last part | «…تصميمك بيتطبع على النص الشمال من كل ورقة، واحنا بنطبع الشهر (عربي وإنجليزي) على النص اليمين.» / “…and we print the month (Arabic and English) on the right half.” | «…تصميمك بيتطبع على النص الشمال من كل ورقة، والشهر (عربي وإنجليزي) بيتطبع على النص اليمين.» | “…Your design is printed on the left half of every sheet, and the month (Arabic and English) on the right half.” |

Row 17 comes from the server when a cup's measurements are refused; it may be read by the team rather than a
customer (not traced further). Rows 13 and 14 are two halves of the same two lines of code.

**Not card 5's, and not touched here:** «هنبدأ نطبع كل قطعة مخصوص ليك» / “We will now print each item just for
you” in the thank-you and payment emails (`src/notify.js:77` and `:858`). It is the «…مخصوص ليك» family, which is
#253's subject and falls under his “Only the 5 from #246”; a made (not printed) product already gets «هنبدأ نعمل كل
قطعة مخصوص ليك» (`src/notify.js:78`, `:858`). See question 4.

The card's history note stays as QA asked: the approved plan (§3.4, 3 Dec) keeps these texts, so a yes changes what
that plan kept.

---

## 4. Card 2: the review screen's sub-line and the two pills

**Sub-line** (`rv.mineLine`, `public/js/i18n-admin-shell.js:202`; today «الأقدم الأول. مفيش حاجة هنا بتتطبع قبل ما
توافق عليها.» / “Oldest first. Nothing here prints before you approve it.”). Only the first sentence is card 2's:

| Part | New Arabic (draft) | New English (draft) |
|---|---|---|
| First sentence (card 2) | «المدفوع الأول، وبعده الأقدم.» | “Paid first, then oldest.” |
| Second sentence if card 4 is a no (today's words) | «مفيش حاجة هنا بتتطبع قبل ما توافق عليها.» | “Nothing here prints before you approve it.” |
| Second sentence if card 4 is a yes (card 4, row 8) | «مفيش حاجة هنا بتتعمل قبل ما توافق عليها.» | “Nothing here is made before you approve it.” |

The placeholder stands as the final draft: it is short, it is how the team would say it, and it tells the two
sorting steps in order. The card should show it with today's second sentence, since card 2 must not quietly carry
card 4's change.

**Pills**: the dashboard's own words and keys, no new ones.

| Pill | Key (file:line) | Arabic | English | When |
|---|---|---|---|---|
| Paid | `dpay.pill.paid` (`public/js/i18n.js:2308`) | «مدفوع» | “Paid” | The order's payment is confirmed |
| Waiting for payment | `dpay.pill.waiting` (`i18n.js:2311`) | «مستنية الدفع» | “Waiting for payment” | Every other order in review |

States of the list with the pills: nothing to review: today's empty line stays (`rv.mineNone`,
`i18n-admin-shell.js:203`). All paid or none paid: every card carries the same pill and the order is oldest first, as
today. The biggest case (many cards): paid ones first, each group oldest first; the sub-line says so. The pill is a
state, not an amount, so Operations (who see no money) may see it; they already see the same two words on order rows
(`public/js/admin.js:2586-2587`). See question 5 for a transfer that Finance has not checked yet.

---

## 5. Card 11a: the kids' book line

His decision (4 Dec, `owner-decisions.md` 2): the card says "printed in English" before the form, until the Arabic
edition.

**Place:** on the book page (`/book`), in the panel, directly under the book's blurb (`#bk-blurb`,
`public/book.html:91`) and above the first field (the child's photo). That is before the form on a phone and on a
computer, in every state of the panel (new, restored, after "Show my book"). Both books get it (the story and the
colouring book, `src/products.js:1229, 1244`). How it is drawn (a pill or a plain line) is the UI designer's.

**Words** (drafts):

| Key | Today | New Arabic | New English |
|---|---|---|---|
| `book.englishOnly` (new) | none | «الكتاب مطبوع بالإنجليزي.» | “The book is printed in English.” |
| `book.englishHint` (`public/js/i18n.js:2230`; shown at the top of the questions by `public/js/book.js:180`) | «الكتاب مطبوع بالإنجليزي: اكتب الأسماء بحروف إنجليزي (مثلًا Nour مش نور).» / “The book is printed in English: type the names in English letters (e.g. Nour, not نور).” | «اكتب الأسماء بحروف إنجليزي (مثلًا Nour مش نور).» | “Type the names in English letters (e.g. Nour, not نور).” |

The second row only stops the page saying the same sentence twice, a few lines apart; the instruction stays where
the names are typed (the fields point to it for screen readers, `book.js:178-180`). The words are his ("printed in
English") and the page's own; «مطبوع» does not say who prints. The shop's product card needs nothing: its
description already says «14 صفحة باللغة الإنجليزية» / “14 pages in English” (`src/products.js:1233`, and `:1248`
for the colouring book). No promise of the Arabic edition is written (question 6).

---

## 6. Open questions, with my recommendation

1. **Card 10: does the batch take the 37 lines of table 1b, or only the study's rows (1a)?** Recommend: take
   them. Same rule, same screens, four word pairs; without them the «المطابع والورش» tab opens onto «الورشة» lines.
   The card's fold then shows 1a in full and 1b as the four patterns.
2. **Card 10, row 21: may the grey example follow the chosen kind** (three new keys, a small behaviour), or words
   only? Recommend: follow the kind; it is what stops a blank being saved as production supplies.
3. **Card 4: eleven or fourteen?** Three more "print list / queue" texts exist (`shopEdit.printed`,
   `houses.addHelp`, the activity log's area name). Recommend: add them to the fold and say 14, so no «قائمة
   الطباعة» is left after a yes.
4. **Card 5: twelve, or all eighteen?** And separately: the two emails that say «هنبدأ نطبع كل قطعة مخصوص ليك»
   (`src/notify.js:77, 858`). Recommend: the card asks about twelve and lists the six more; the two email lines go
   with #253 (the «…مخصوص ليك» family), not here, and nobody asks him about them again from this sheet.
5. **Card 2: an order whose transfer Finance has not checked yet** (`dpay.pill.check` «تحويل للمراجعة», and
   `dpay.pill.approval`). On the review screen «تحويل للمراجعة» would read as a design review. Recommend: two pills
   only, as the card shows; anything not confirmed as paid is «مستنية الدفع» and sorts with the unpaid.
6. **Card 11a: say that an Arabic edition is coming?** He said one is planned, with no date. Recommend: no; the
   line says only what is true today.
7. **Plan §3.5's own words** «مراجعة، وبعت للمطابع والورش، وفحص، وشحن» use the noun «بعت» that QA found awkward. It
   is approved, so I left it. Recommend: when card 4 comes back, offer him «إرسال» there too (one word, the
   button's), so the Operations and Finance texts match; until he says so, the plan's words stand.
8. **«يتطبع» for products that are engraved, cut or embroidered** (card 5, rows 4 to 9 show on any product).
   Recommend: keep «يتطبع» as the card promises; today's texts say "print" for all products and customers call it
   printing. If he prefers one word for all, «يتعمل» fits every row.

---

## 7. What I checked in the code

- Card 10: `public/js/i18n-admin-warehouse.js:20, 58, 80, 84, 85, 119, 128, 148, 159`;
  `i18n-admin-warehouse-ws.js:10, 12, 23, 24, 32, 47, 56, 71, 94, 99, 100, 108, 113, 114`;
  `i18n-admin-warehouse-items.js:44, 48, 61, 102, 122, 142, 194, 196, 205`; `i18n-admin-warehouse-out.js:25`;
  `i18n-admin-warehouse-qr.js:39`; `i18n-admin-warehouse-count.js:155, 190, 191, 199, 205, 209`;
  `i18n-admin-warehouse-rep.js:63, 67, 83, 113, 118`; `i18n-admin-warehouse-tr.js:59, 212`;
  `i18n-admin-roles.js:57`; `i18n-admin-finance.js:18, 26`; `i18n.js:1745, 1974`;
  `src/roles.js:46, 48, 316, 326-329, 381-384`; `src/app.js:11574, 11583`; `src/material-kinds.js:7-8, 21-26`
  (the four kinds and their words); the kind radios of the new-item form, `public/js/admin-warehouse-items.js:1408-1411`.
- Card 4: `i18n.js:2055, 2081, 2336, 2337, 2348, 2354, 1134, 1710, 1980`; `i18n-review.js:143`;
  `i18n-admin-shell.js:126, 202`; `i18n-admin-roles.js:41, 47, 52`; `i18n-admin-warehouse.js:58`;
  `i18n-admin-warehouse-out.js:65`; `src/app.js:658`; `public/js/editor.js:8350`. Search for «قائمة الطباعة»,
  «قايمة الطباعة», «طابور الطباعة», “print queue”, “print list” over `public/js`, `src` and `public/*.html`.
- Card 5: `i18n.js:86, 96, 110, 426, 449, 771, 939`; `i18n-aftercare.js:55-56`; `i18n-proof.js:132, 175`;
  `i18n-view.js:21`; `i18n-photos.js:34, 98-99`; `src/notify.js:77-78, 752, 760, 858`; `src/i18n.js:369`;
  `src/products.js:103, 2425`. Search for «نطبع» and “we print / we'll print / we can print / we reprint” over
  `public/js/i18n*.js` (the dashboard files left out) and `src/*.js`.
- Card 2: `i18n-admin-shell.js:201-203`; `i18n.js:2308-2312`; `public/js/admin.js:2586-2587`;
  `i18n-admin-shipping.js:12-13`.
- Card 11a: `public/book.html:89-93`; `public/js/book.js:162-163, 178-180`; `i18n.js:2230`;
  `src/products.js:1229-1248`.
- Rules read: `CLAUDE.md`; `docs/uiux/reference/writing-guide.md`; `docs/no-inhouse/plan.md` §3;
  `docs/uiux/work/2026-12-04-site-study/ux-admin.md` (F1, F2, F12, F18, F19, F31, §7), `ux-shop.md` (finding 11),
  `owner-decisions.md`; this folder's `qa.md`, `notes.md` and the text of `index.html`.

Not checked: nothing was run in a browser, so whether rows 19 and 20 of card 10 and the longer card 4 sentences fit
at 360 px is for the UI designer; who reads `drinkwareInvalid` (card 5, row 17); the text of issues #246 and #253
themselves (read only through the study's `qa.md`).
