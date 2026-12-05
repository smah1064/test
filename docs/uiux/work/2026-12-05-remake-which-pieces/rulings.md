# Rulings: «اعملها تاني» by piece (#337)

Chief of staff, 5 Dec 2026.

1. Picture 2 is already decided. Management's decision on #330 (5 Dec 2026, 15:43 Cairo, posted by the main chat): the
   customer picks which pieces, and how many, have the problem; Management picks which and how many to make again;
   only those go back to «الإنتاج» and to the printer or workshop, and only they are charged. Not asked again. The
   spec's J1 (her form) and J2 (Management's step, filled in from her pick) both stand.
2. The questions for Management are the spec's four (Q1 the same step at the check and at «عند المطابع والورش»; Q2
   names lists and photo sets, a or b; Q3 the printer's or workshop's message says it is a remake; Q4 the charge shown
   before pressing, to Management and Finance only).
3. Blanks: today a remake records every blank of the item as waste and takes all of them again (23 for one bad
   shirt). After: only the remade pieces' blanks. This is part of "your yes also covers", and a fact for the build
   note. It is told to Management on the sheet; it goes to the main chat only with his OK, as everything does.
4. Packs (cards, stickers) are remade as whole packs: my brief's assumption, not Management's words. The card says it
   under "your yes also covers" so he can object.
5. r18 (the step at the check, Q1) is drawn now, so he sees it before he answers.
6. The code was read at `f4ae39f` in a separate read-only copy (`scratchpad/live`); designers run their local servers
   from that copy, never from the working tree (one release behind) and never edit it.
7. Operations never sees «علينا إحنا» or any amount; frames signed in as Operations show that (r5).
8. Wording: «المطبعة أو الورشة» for the maker; «خامة سادة» for the blank; «الإدارة», «العميل».
9. After the design-system check (ds-check.md): the piece stepper is one new dialog field (`.ask-pieces`) that reuses the look of the shop's `.qty-step`, 44 px at every width, the number as an `<output>`, `dir="ltr"` on the stepper only; the same look on the customer's form. The rows area scrolls by itself (about 40vh) so the dialog's buttons stay in view with ten lines on a phone. «من ٤» sits under the line's name at 360. "None picked" shows inside the open dialog; a server refusal shows in the report panel after the dialog closes. The remake band on the check card is the neutral note with info-tone pills (no amber, no red).
10. Three designers: G draws Management's step (r1–r9) and owns the shared seed data and the shared stepper mock; F draws the customer's side and the printer's or workshop's message (r10–r12, r14); H draws the queue row and the check (r13, r15–r18). All frames use the same sample order so the sheet reads as one story.
11. The sample story: order POD-1001 (a Classic T-shirt of 23 pieces in 10 colour × size lines, a mug, 2 packs of 100 cards), made at a sample printer, delivered; the made-up customer reports one black M shirt with a hole. Today's code cannot store her pick, so «أسود M ×١» is injected in every frame.
12. The mock scripts hold no sign-in words: the local test sign-ins made up for the scratch data are read from the environment (MOCK_MGMT_PW, MOCK_OPS_PW); their values live only in the scratch folder. They never existed on the live site.
13. Designer G's decisions stand: the dialog's two buttons stick to its foot and the rows scroll (ten lines need more than a phone's height); with nothing picked the button keeps today's «اعملها تاني»; «من ٤» has its own column on a computer; Management sees a charge line also when the printer or workshop pays («الحساب: مفيش…»). Designer H's stand too: the queue row and the check card show only the remade line's chip; the queue row keeps today's amber «يتعاد» line; r18's button keeps «فيه مشكلة: يتعاد».

14. **After the consistency check (5 Dec, about 17:15 Cairo): consistent with fixes; all fixes accepted.** The pieces field is one shared piece in all three places (customer's form, Management's step, the check). Deliberate differences that stay: on the customer's sheet the rows do not scroll on their own and «من ٤» sits beside the name on a computer; her error sits inside the field, Management's in the dialog's foot; her form has no total line. Made one: focus ring, colour dot, legend weight, hint colour, the stronger zero, and the dialog that keeps to the screen with its two buttons stuck at the foot (G's rule, used by r18 too). r18's hint about the customer's pick is dropped (no customer pick at the check). The remake band reuses the existing note and pill, with no new class. r14's legend says «المطبعة / الورشة». The queue row stays as H drew it (the live row's own classes).

15. **After the QA verdict (5 Dec, about 17:45 Cairo): pass with fixes; all must-fix items accepted.** The UX designer settles them in a new section of the spec, then the three designers re-shoot. Rulings: (a) the server's refusal gets its own sentence, in today's place; (b) the English total is future, like the Arabic; (c) the customer's page names the pieces being made again, never the whole item; (d) ruling 7 reworded: the check band shows who pays as a label with no amounts to whoever checks (the brief asks for it there); Operations still cannot choose «علينا إحنا» in the step and never sees a charge; (e) one timeline and one second-remake story for all frames; (f) cards made on paper are production supplies, not blanks: the words follow the owner's rule of 3 Dec; (g) the sheet states plainly, outside the questions, what follows from Management's decision of 5 Dec (only the remade pieces' share becomes waste; packs remade whole; «عند المطابع والورش» asks who pays under Q1); (h) the brackets around the printer's name splitting at 360 is today's code, to raise with the main chat only with Management's OK.
