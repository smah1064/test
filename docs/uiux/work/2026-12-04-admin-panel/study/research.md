# Outside practice: what good practice says about a dashboard like this one

Task 2026-12-04-admin-panel, groundwork (phase 0b). Research specialist, UI/UX account. Read and written on
4 Dec 2026 (Cairo). For the designers and the area auditors of this task.

## What this file is

Evidence from outside: principles and proven patterns from named sources, to hold the dashboard against. It is not
a list of findings. I did not run the dashboard. What I say about it comes from `brief.md` and from
`docs/uiux/work/2026-12-04-site-study/ux-admin.md` (the code at commit `384824a`); "F4", "F11" and so on are that
study's finding numbers.

Outside practice does not overrule the owner's decisions (`CLAUDE.md`) or anything he approved. Where a principle
points at something approved, the auditor marks the proposal "changes what he approved", as the brief says (rule 2).
Today's look stays (colours, fonts, buttons): the principles are about structure, order, amount, consistency and
words.

Parts: 1. the principles (P1 to P25); 2. pattern notes for the twelve questions; 3. the checklist (35 lines);
4. where sources disagree (D1 to D12); 5. what I could not find or open; 6. the register of every source opened.

## How the sources were read (please read once)

- This session's network allows only the site's own host, package registries and connectors. The pages of W3C,
  Nielsen Norman Group and the other publishers could not be fetched directly: the fetch tool and `curl` were both
  refused. I did not look for a way around that.
- **[C7]** = read through the Context7 connector (the owner's instruction of 4 Dec; brief, rule 5). It returns
  passages of the publisher's page together with the page's address. It does not always return the whole page, so
  I quote and rely only on passages I saw. **[C7, GitHub]** = the passage came from the publisher's own
  documentation files on GitHub, which its site is built from (Shopify Polaris, PatternFly, Ant Design, MDN, and
  one GOV.UK page).
- **[D]** = fetched directly from the publisher. Only Apple's Human Interface Guidelines (developer.apple.com was
  reachable).
- A source I could not open is not used as evidence; it is listed in part 5. Where a source I opened cites a study
  I could not open, I write "as reported by".
- Every search and connector query used generic terms. Nothing about this business, its owner, its site, its
  products or this repository went into a search or a request to an outside service.
- Every source was read on 4 Dec 2026. Quotation marks hold the source's own words.

## The four strengths of evidence

| Strength | What it means here |
|---|---|
| standard | A requirement of WCAG 2.2 (W3C), the standard this account designs to (`docs/uiux/reference/standards.md`) |
| research with data | The source reports a study and gives its numbers; I give the numbers with their context |
| expert guidance | A recommendation by a usability research group or a platform owner, from their own testing or review, with no numbers shown for that point |
| common practice | Several mature design systems do it the same way: a convention people may already know, not proof that it is best |

Most of this evidence was gathered on public websites, intranets and large desktop applications. None of it was
measured on a small made-to-order business's back office, used on a phone, in Arabic. Read "research with data" as
"measured somewhere else".

## 1. The principles

Each one: the principle; **Here** = what it means for this dashboard; **Source**; **Strength**.

### Menu and names

#### P1. Keep the main navigation in sight; on a phone show the most-used places and one labelled "more"

- **Here:** The computer menu shows everything, as the source asks. On the phone the bottom bar (3 to 4 places)
  plus «المزيد» ("More") is the recommended compromise, so the question for SH and IA is which places each role
  gets in the bar. Nothing a role does daily should be reachable only through «المزيد».
- **Source:** "Hamburger Menus and Hidden Navigation Hurt UX Metrics", Nielsen Norman Group (NN/g), 26 Jun 2016,
  https://www.nngroup.com/articles/hamburger-menus/ [C7]: "Discoverability is cut almost in half by hiding a
  website's main navigation. Also, task time is longer and perceived task difficulty increases." Also "How to Make
  Navigation (Even Hamburger) Discoverable on Mobile", NN/g,
  https://www.nngroup.com/articles/find-navigation-mobile-even-hamburger/ [C7]. Read 4 Dec 2026.
- **Strength:** research with data. 179 participants did tasks on 6 websites, on phones and on desktops. Context:
  public websites and people finding things for the first time, not trained staff on a daily tool, so the size of
  the effect here is unknown.

#### P2. Group the menu by the work people do, in the order they do it, not by who built or owns each part

- **Here:** The brief's third yardstick (paid → reviewed → sent to a printer or workshop → back and checked →
  gathered → shipped). The dashboard grew chat by chat, so IA checks that each of the six groups holds what is
  used together. One thing to test: the printers and workshops appear in three groups (jobs out under «الطلبات»
  ("Orders"), their set-up under «أدوات الإنتاج» ("Production tools"), what we owe them under «الفلوس»
  ("Money")): three tasks, or one thing in three places?
- **Source:** NN/g, article on intranet information architecture, section "Organizing the Intranet by Task or
  Topic", https://www.nngroup.com/articles/intranet-information-architecture-ia/ [C7]: task-based means "grouping
  information according to how employees use it, rather than by who creates and maintains it". Also NN/g,
  https://www.nngroup.com/articles/intranet-usability-guidelines/ [C7]: "Organizing information by department
  makes it difficult to find." Read 4 Dec 2026.
- **Strength:** expert guidance, from NN/g's user testing of intranets ("task-based navigation tends to facilitate
  learning"; no numbers given). One count is given: "By 2014, 86% of the new intranet IAs were task based", among
  the intranets NN/g analysed. It shows what those intranets did, not a measured gain.

#### P3. No magic number of menu items: clear groups that do not overlap, neither very flat nor very deep

- **Here:** 24 screens in six groups is not "too many" by any rule with evidence behind it, so nothing is cut to
  reach a number. IA checks overlap (could a person look for it in two groups?) and depth: «المخزن» ("Warehouse",
  nine parts) and «الحسابات» ("Accounts", twelve parts in two rows) are already a second level.
- **Source:** "How Chunking Helps Content Processing", NN/g, https://www.nngroup.com/articles/chunking/ [C7]:
  "there are no usability gains to be made by limiting the number of menu items to seven." "Flat vs. Deep Website
  Hierarchies", NN/g, https://www.nngroup.com/articles/flat-vs-deep-hierarchy/ [C7]: "Categories that are specific
  and do not overlap are the easiest to understand." Apple, Human Interface Guidelines, Sidebars,
  https://developer.apple.com/design/human-interface-guidelines/sidebars [D]: "In general, show no more than two
  levels of hierarchy in a sidebar." Read 4 Dec 2026.
- **Strength:** expert guidance. The level counts (Apple: two; Ant Design: "1-3 levels are recommended") are
  recommendations of platform owners, not measurements.

#### P4. One thing has one name and one place; names are plain and short, and the menu name is the screen's title

- **Here:** The WD and IA areas. Three menu names differ by a word or two: «عند المطابع والورش» ("At printers &
  workshops"), «المطابع والورش» ("Printers & workshops"), «الموردين والمطابع والورش» ("Suppliers, printers &
  workshops"); the last is the only one that wraps (F27). The same action (send, receive, check, pay) needs the
  same word on every screen, in both languages.
- **Source:** W3C, Understanding WCAG 2.2, Success Criterion 3.2.4 Consistent Identification (level AA),
  https://www.w3.org/WAI/WCAG22/Understanding/consistent-identification [C7]: "Components that have the same
  functionality within a set of web pages are identified consistently." "10 Usability Heuristics for User Interface
  Design", NN/g, https://www.nngroup.com/articles/ten-usability-heuristics/ [C7], heuristic 4: "Users should not
  have to wonder whether different words, situations, or actions mean the same thing." NN/g,
  https://www.nngroup.com/articles/category-names-suck/ [C7]: "Your navigation labels should be easily understood,
  even if they feel boring." Read 4 Dec 2026.
- **Strength:** standard for "same function, same label"; expert guidance for how to name.

#### P5. A role sees the places it can use without saying who it is; shared places keep one name, order and position

- **Here:** Role menus come from sign-in (Finance 13 entries, Operations 12, Catalogue 5, storekeeper 4,
  Marketing 4, Management all), so the cost the source warns about, making people choose an audience, does not
  arise. IA and SH check that shared places keep the same order in every role's menu and bar, and that a place a
  role may not use shows a clear "not allowed" state (P22) when reached by a link.
- **Source:** "Audience-Based Navigation: 5 Reasons to Avoid It", NN/g,
  https://www.nngroup.com/articles/audience-based-navigation/ [C7]: "Role-based navigation works best when the
  content is unique to that audience group." W3C, Understanding WCAG 2.2, 3.2.3 Consistent Navigation (AA),
  https://www.w3.org/WAI/WCAG22/Understanding/consistent-navigation [C7]: repeated navigation occurs "in the same
  relative order each time". Read 4 Dec 2026.
- **Strength:** expert guidance; standard for the same relative order.

#### P6. Settings and rarely used screens sit at the end, out of the daily path; a task's own options stay with the task

- **Here:** «الإدارة والإعدادات» ("Management and settings") is the last group, which fits. To check: set-up parts
  inside daily screens («إعدادات التوصيل والدفع» and «إعداد الدفاتر» among the twelve parts of «الحسابات»), one-off
  screens («الافتتاح الخاص», «النسخ الاحتياطي»), and the reverse: a daily option kept in a settings screen.
- **Source:** Apple, Human Interface Guidelines, Settings,
  https://developer.apple.com/design/human-interface-guidelines/settings [D]: "Put general, infrequently changed
  settings in your custom settings area."; "prefer letting people modify task-specific options without going to
  your settings area". "Progressive Disclosure", NN/g, https://www.nngroup.com/articles/progressive-disclosure/
  [C7]. Read 4 Dec 2026.
- **Strength:** expert guidance.

### The first screen

#### P7. A role's first screen is a work queue, not a report: what needs me now, counted, each line opening its list

- **Here:** «اليوم» ("Today") for the six roles (SH, RO, RM). «كل ده تمام دلوقتي (١٠)» ("All of this is fine right
  now (10)") is this principle done well. The storekeeper's «اليوم» is nearly empty (F10); by this principle it
  carries that role's own exceptions. Charts and totals belong to «الإحصائيات» ("Statistics") and the accounts.
- **Source:** "Dashboards: Making Charts and Graphs Easier to Understand", NN/g,
  https://www.nngroup.com/articles/dashboards-preattentive/ [C7]: "Operational dashboards aim to impart critical
  information quickly to users as they are engaged in time-sensitive tasks." PatternFly (Red Hat), Dashboard
  pattern [C7, GitHub]: for exception counts, "Only include non-zero items. You may optionally link the count to
  more details." Read 4 Dec 2026.
- **Strength:** expert guidance, and common practice among dashboard patterns.

### Lists

#### P8. A list of work serves four jobs (find, compare, open one, act on some): a recognizable name first, filters always visible

- **Here:** «كل الطلبات» ("All orders"), the five groups of «الإنتاج» ("Production"), «المراجعة» ("Review"),
  «الأصناف» ("Items"), bills. A row shows the fact the list is opened for: the Review list does not show which
  orders are paid (F9); unpaid rows carry no customer name (F5). Filter chips with counts are the saved views.
- **Source:** "Data Tables: Four Major User Tasks", NN/g, https://www.nngroup.com/articles/data-tables/ [C7]: "The
  (default) first column should be a human-readable record identifier"; "there should be a clear visual indication
  that filters are active". Shopify Polaris, Resource index layout and Index filters [C7, GitHub]: "Tabs: A list of
  saved views." Read 4 Dec 2026.
- **Strength:** expert guidance (NN/g describes what it sees in its testing; no numbers); common practice for
  saved views.

#### P9. On a phone a table becomes short stacked rows and the page never scrolls sideways; only a true grid may, in its own box

- **Here:** The dashboard passes today (no sideways scroll on 23 screens at 360, site study §6): keep it as designs
  change. Candidates for the "own box" exception are the real grids: statements, ledgers and reports in «الحسابات»
  and «الموردين والمطابع والورش». WCAG tests at 320 CSS px, narrower than our 360.
- **Source:** W3C, Understanding WCAG 2.2, 1.4.10 Reflow (AA), https://www.w3.org/WAI/WCAG22/Understanding/reflow
  [C7]: content works "without requiring scrolling in two dimensions" at "a width equivalent to 320 CSS pixels",
  except content that needs a two-dimensional layout, such as data tables. "Mobile Tables: Comparisons and Other
  Data Tables", NN/g, https://www.nngroup.com/articles/mobile-tables/ [C7]: "it must be apparent that there is more
  data beyond the horizontal fold". Read 4 Dec 2026.
- **Strength:** standard; expert guidance for how to do it.

### Records and panels

#### P10. Work on one record without losing the list on a wide screen; full screen with a way back on a phone; sheets for short tasks only

- **Here:** The order panel, the job card, a printer's or workshop's panel (OR, PR, HO, PY). At 1366 a side panel
  beside the list fits the guidance; at 360 the record is a full screen. Back closes an open sheet or panel first:
  the «المزيد» sheet does not (F3a), and moving between screens adds no history step (F3b). Long forms and long
  records are not sheet material, and sheets are not stacked.
- **Source:** "Data Tables: Four Major User Tasks", NN/g (address in P8) [C7]: "A nonmodal side panel allows for
  the full display (and editing) of a single record while still allowing the user to view the rest of the table's
  data". "Bottom Sheets: Definition and UX Guidelines", NN/g, https://www.nngroup.com/articles/bottom-sheet/ [C7]:
  "Allow the Use of Back for Dismissing the Bottom Sheet"; "Do Not Stack Bottom Sheets". Apple, Human Interface
  Guidelines, Sheets, https://developer.apple.com/design/human-interface-guidelines/sheets [D]: "For complex or
  prolonged user flows, consider alternatives to sheets." Read 4 Dec 2026.
- **Strength:** expert guidance.

#### P11. A long record is ordered by importance, under headings, with rare detail folded; what is needed often is never folded

- **Here:** The order panel (2,131 px tall at 360 with 8 items), «الفريق والصلاحيات» ("Team and roles", 4,940 px
  at 360), «الإنتاج» with 15 rows (4,956 px at 360), the twelve parts of «الحسابات». The test for folding is how
  often it is needed: in most visits, open; rarely, folded behind a label that says what is inside. Finding kind
  `disclose`.
- **Source:** "Progressive Disclosure", NN/g (address in P6) [C7]: "You have to disclose everything that users
  frequently need up front, so that they have to progress to the secondary display only on rare occasions."
  Shopify Polaris, Resource details layout [C7, GitHub]: "Arrange content in order of importance."; "Group similar
  content in the same card." "Accordions on Mobile", NN/g, https://www.nngroup.com/articles/mobile-accordions/
  [C7]. Read 4 Dec 2026.
- **Strength:** expert guidance.

#### P12. One prominent action per decision, named for what it does, where the decision is made; fixed bars stay small

- **Here:** The brief's "one clear main action per decision". The payment box is the model (its button names the
  amount). To check: two buttons with nearly the same words where one only opens the form (F7), lists where every
  row carries the same red button (F5), and fixed bars at 360 × 780 that cover a field or eat the screen. Note:
  one send action on every unsent row is in the approved plan (#240), so it is not a fault.
- **Source:** Apple, Human Interface Guidelines, Buttons,
  https://developer.apple.com/design/human-interface-guidelines/buttons [D]: "Keep the number of prominent buttons
  to one or two per view." GOV.UK Design System, Button, https://design-system.service.gov.uk/components/button/
  [C7, GitHub]: "Having more than one main call to action reduces their impact, and makes it harder for users to
  know what to do next." W3C, Understanding WCAG 2.2, 2.4.11 Focus Not Obscured (Minimum) (AA),
  https://www.w3.org/WAI/WCAG22/Understanding/focus-not-obscured-minimum [C7]. Read 4 Dec 2026.
- **Strength:** expert guidance; standard for "a fixed bar must not hide the focused control".

### The process

#### P13. Every piece of work shows where it is, what is next and who has it; exceptions stand out, normal states stay quiet

- **Here:** The centre of "understand the process". The order panel does not say where each piece is (F4). "Who
  has it" means: us, which printer or workshop, the courier, or waiting for Management, Finance or the customer. A
  status says only what is known (F8: a printer or workshop with unpriced work reads «خالص», "Settled"). Late,
  short, damaged and redo are named and counted.
- **Source:** NN/g, 10 Usability Heuristics (address in P4) [C7], heuristic 1: "The design should always keep
  users informed about what is going on". "Status Trackers and Progress Updates: 16 Design Guidelines", NN/g,
  https://www.nngroup.com/articles/status-tracker-progress-update/ [C7]: "The status tracker should prioritize
  information related to the latest update."; "Maintain all previous updates alongside dates." W3C, Understanding
  WCAG 2.2, 1.4.1 Use of Color (A), https://www.w3.org/WAI/WCAG22/Understanding/use-of-color [C7]: "Color is not
  the only way of distinguishing information." GOV.UK Design System, Task list,
  https://design-system.service.gov.uk/components/task-list/ [C7]. Read 4 Dec 2026.
- **Strength:** standard for "never by colour alone"; expert guidance for the rest. NN/g's guidelines were written
  about customers tracking an order; GOV.UK reports user research on status tags, without numbers.

#### P14. Step-by-step screens suit rare jobs; jobs done many times a day need the shortest path and one action on many rows

- **Here:** Rare jobs where a guided sequence fits: the first full count («جرد»), «إعداد الدفاتر» ("Books
  set-up"), adding a printer or workshop. Daily jobs where it does not: sending, receiving, checking, pricing a
  house's work one product at a time (F15). Sending several items in one go (F7: eight items, eight forms) would
  be a new feature and changes the approved plan (#240, one send per row): the site study calls it an idea for
  later.
- **Source:** "Wizards: Definition and Design Recommendations", NN/g, https://www.nngroup.com/articles/wizards/
  [C7]: "Use wizards for novice users or infrequent processes"; "Wizards can require a higher interaction cost
  (more clicks) than other input patterns." GOV.UK Service Manual, "Services for government users",
  https://www.gov.uk/service-manual/design/services-for-government-users [C7]: "a user of an admin system might
  need to repeat and switch between tasks quickly." NN/g, Data Tables (address in P8), on batch actions. Read
  4 Dec 2026.
- **Strength:** expert guidance; common practice for acting on many rows (PatternFly, Ant Design).

### Forms

#### P15. Ask for less: drop what can be worked out, asked later or left out; never ask twice; fill in the common value

- **Here:** Every form (send to a printer or workshop, receive, new stock item, bill, expense, payment). A default
  must be the most common safe value and agree with its hint: on a new stock item the chosen kind and the example
  disagree (F12), so a hurried save files a blank as a production supply. A choice beats typing until the list is
  too long: 121 products in one dropdown (F15) needs search.
- **Source:** "Website Forms Usability: Top 10 Recommendations", NN/g,
  https://www.nngroup.com/articles/web-form-design/ [C7]: "Remove fields which collect information that can be (a)
  derived in some other way, (b) collected more conveniently at a later date, or (c) simply omitted." W3C,
  Understanding WCAG 2.2, 3.3.7 Redundant Entry (A), https://www.w3.org/WAI/WCAG22/Understanding/redundant-entry
  [C7]. "The Power of Defaults", NN/g, https://www.nngroup.com/articles/the-power-of-defaults/ [C7]. Apple, Human
  Interface Guidelines, Entering data, https://developer.apple.com/design/human-interface-guidelines/entering-data
  [D]: "When possible, offer choices instead of requiring text entry." Read 4 Dec 2026.
- **Strength:** standard for "never ask twice in one process"; expert guidance for the rest.

#### P16. A field explains itself: label and hint stay visible, an example never looks like a typed value, an error says how to fix it

- **Here:** F21: the grey example «525» in the amount field looks filled in while the button is off, and letters
  typed give no hint. Check every money and quantity field, and what each form does after a failed save (is what
  was typed still there?).
- **Source:** "Placeholders in Form Fields Are Harmful", NN/g,
  https://www.nngroup.com/articles/form-design-placeholders/ [C7]: "Placeholder text within a form field makes it
  difficult for people to remember what information belongs in a field, and to check for and fix errors." W3C,
  Understanding WCAG 2.2, 3.3.2 Labels or Instructions (A), 3.3.1 Error Identification (A) and 3.3.3 Error
  Suggestion (AA), pages under https://www.w3.org/WAI/WCAG22/Understanding/ [C7]. "10 Design Guidelines for
  Reporting Errors in Forms", NN/g, https://www.nngroup.com/articles/errors-forms-design-guidelines/ [C7]: "Keep
  Error Messages Next to Fields". Read 4 Dec 2026.
- **Strength:** standard; expert guidance. When to check a field is disputed (part 4, D5).

#### P17. Undo before "are you sure?"; confirm only rare actions that cannot be undone, move money or delete data, and say what will happen

- **Here:** «سليمة ✓» ("Fine ✓") with «تراجع» ("Undo") is the model for routine steps, and the payment box
  (explains the result before saving) is the right check for money. To check: confirmations on routine steps, and
  actions that cannot be undone (deleting, removing a person, anything that moves money) with neither undo nor a
  specific confirmation. An undo message stays until it is used or closed.
- **Source:** "Confirmation Dialogs Can Prevent User Errors — If Not Overused", NN/g,
  https://www.nngroup.com/articles/confirmation-dialog/ [C7]: "Do not use confirmation dialogs for routine
  actions."; "if you warn people too much, they stop paying attention". Apple, Human Interface Guidelines, Alerts,
  https://developer.apple.com/design/human-interface-guidelines/alerts [D]: "Avoid displaying alerts for common,
  undoable actions, even when they're destructive." W3C, Understanding WCAG 2.2, 3.3.4 Error Prevention (Legal,
  Financial, Data) (AA), https://www.w3.org/WAI/WCAG22/Understanding/error-prevention-legal-financial-data [C7].
  Material Design 3, Snackbar, https://m3.material.io/components/snackbar/guidelines [C7]: "Snackbars with actions
  should remain on the screen until the user takes an action on the snackbar, or dismisses it." Read 4 Dec 2026.
- **Strength:** standard for money and data (at least one of: reversible, checked, confirmed); expert guidance for
  preferring undo.

### Load and clutter

#### P18. Everything on a screen competes for attention: show what this role needs for this step, defer the rest, remove what nobody would miss

- **Here:** The brief's "cleaner" and the finding kinds `remove`, `merge`, `disclose`. Decide by how often this
  role needs the thing here and what breaks without it (pattern 7 gives the questions). On a phone each extra line
  pushes something useful off the first screen. The limit: never hide what is used daily to look tidy.
- **Source:** NN/g, 10 Usability Heuristics (address in P4) [C7], heuristic 8: "Every extra unit of information
  in an interface competes with the relevant units of information and diminishes their relative visibility." "8
  Design Guidelines for Complex Applications", NN/g,
  https://www.nngroup.com/articles/complex-application-design/ [C7]: "Reduce clutter without reducing capability".
  "Mobile User Experience: Limitations and Strengths", NN/g, https://www.nngroup.com/articles/mobile-ux/ [C7]:
  "Whenever you include a new design element or a new piece of content on the mobile screen, something else gets
  pushed out". Read 4 Dec 2026.
- **Strength:** expert guidance.

#### P19. People recognize, they should not have to remember: the facts for a decision are on the screen where it is made

- **Here:** Someone answering a customer must leave the order to learn where a piece is (F4); the Review list does
  not show payment (F9); a choice cut off at 360 hides what is being chosen (F17). At each hand-off, check that
  the next screen repeats the order, the customer, the printer or workshop, the agreed day and the quantity.
- **Source:** NN/g, 10 Usability Heuristics (address in P4) [C7], heuristic 6: "The user should not have to
  remember information from one part of the interface to another." "Memory Recognition and Recall in User
  Interfaces", NN/g, https://www.nngroup.com/articles/recognition-and-recall/ [C7]. "Minimize Cognitive Load to
  Maximize Usability", NN/g, https://www.nngroup.com/articles/minimize-cognitive-load/ [C7]. Read 4 Dec 2026.
- **Strength:** expert guidance.

#### P20. Give each screen a clear visual order: few text sizes, one accent for the main action, the most important thing first

- **Here:** The brief's "same spacing, sizes and colours everywhere" and "quiet secondary information", inside
  today's look. For the visual critique: count text sizes and accent colours per screen, and check that what the
  eye meets first (top right, in Arabic) is what the role needs first. Tighter rows only where targets stay big
  enough (P24).
- **Source:** "Visual Hierarchy in UX: Definition", NN/g,
  https://www.nngroup.com/articles/visual-hierarchy-ux-definition/ [C7]: "A clear visual hierarchy guides the eye
  to the most important elements on the page." Apple, Human Interface Guidelines, Layout,
  https://developer.apple.com/design/human-interface-guidelines/layout [D]: "place the most important items near
  the top and leading side". "International Usability: Big Stuff the Same, Details Differ", NN/g,
  https://www.nngroup.com/articles/international-usability-details-differ/ [C7]: Arab users "exhibit a mirrored-F
  reading pattern, scanning down the right side of the main content column". Read 4 Dec 2026.
- **Strength:** expert guidance.

### One dashboard, not several

#### P21. One component per job, everywhere: list the versions, agree the standard, replace version by version, no redesign

- **Here:** The brief's "fewer versions of the same part" and the finding kind `standardize`;
  `study/components.md` is the inventory this asks for. The modules were built by different chats, so one job (a
  row, a status tag, a panel, a busy text, a "no connection" message) exists in several versions: with no
  connection three screens behave three ways (F11). The standard is picked among today's versions.
- **Source:** "Design Systems 101", NN/g, https://www.nngroup.com/articles/design-systems-101/ [C7]: "A design
  system is a complete set of standards intended to manage design at scale using reusable components and
  patterns." NN/g, https://www.nngroup.com/articles/design-systems-vs-style-guides/ [C7]: without one,
  organizations "end up designing and coding multiple versions of the same design element. This leads to internal
  inconsistency, wasted time, and messy code." W3C, WCAG 2.2, 3.2.4 (address in P4). Read 4 Dec 2026.
- **Strength:** standard for "same function, same identification"; expert guidance for the method.

### States

#### P22. Every list and panel has its states designed: loading, empty, nothing found, failed (with "try again"), not allowed

- **Here:** Finding kind `state`. Empty states are a strength today. Failures are not: with no connection «كل
  الطلبات» shows a red toast then an empty page, «المخزن» says «بيحمّل…» ("Loading…") for ever, and no screen
  offers "try again" (F11). An empty screen must look different from one that is loading or has failed.
- **Source:** "Designing Empty States in Complex Applications: 3 Guidelines", NN/g, 19 Sep 2021,
  https://www.nngroup.com/articles/empty-state-interface-design/ [C7]: "Do not default to totally empty states.
  This approach creates confusion for users, who may be left wondering if the system is still loading information
  or if errors have occurred." PatternFly, Empty state [C7, GitHub]: for no access, "State what the user needs to
  access the page instead of what they don't have or can't do." "Response Times: The 3 Important Limits", NN/g,
  https://www.nngroup.com/articles/response-times-3-important-limits/ [C7]. W3C, Understanding WCAG 2.2, 4.1.3
  Status Messages (AA), https://www.w3.org/WAI/WCAG22/Understanding/status-messages [C7]. Read 4 Dec 2026.
- **Strength:** standard for announcing a result without moving focus; expert guidance for the states. The time
  limits (0.1 second feels instant, 1 second keeps the flow of thought, 10 seconds keeps attention) are research
  as reported by NN/g, which cites Miller 1968 and Card et al. 1991; I did not open those papers.

### Arabic and English

#### P23. In Arabic the layout mirrors, but not everything: arrows and progress flip; clocks, photos and the digits of a number do not

- **Here:** Every screen, Arabic first. To check: the five-step strip and progress run right to left; "back"
  points right; codes, order numbers, phone numbers, sizes and amounts inside Arabic lines keep their order (F26
  is Latin digits and a size letter inside Arabic job lines); one numeral style per kind of number (part 4, D12).
- **Source:** Apple, Human Interface Guidelines, Right to left,
  https://developer.apple.com/design/human-interface-guidelines/right-to-left [D]: "Flip controls that show
  progress from one value to another."; "Don't reverse the order of numerals in a specific number."; "Avoid
  flipping images like photographs, illustrations, and general artwork." Material Design 3, Bidirectionality & RTL,
  https://m3.material.io/foundations/layout/bidirectionality-rtl [C7]: "Clock icons, circular refresh icons, and
  progress indicators with arrows pointing clockwise shouldn't be mirrored." MDN, the `<bdi>` element,
  https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/bdi [C7, GitHub]. W3C, Understanding WCAG
  2.2, 3.1.2 Language of Parts (AA), https://www.w3.org/WAI/WCAG22/Understanding/language-of-parts [C7]. Read
  4 Dec 2026.
- **Strength:** expert guidance from two platform owners who agree on these points (so also common practice);
  standard for marking the language of a passage.

### Accessibility

#### P24. On the phone the dashboard meets WCAG 2.2 level AA: targets, contrast, focus, reflow, resizing, colour, dragging, status

- **Here:** The account's standard already says AA and 44 px targets. The auditor's measures: targets at least 24
  by 24 CSS px or spaced apart (2.5.8); text contrast 4.5:1, large text 3:1 (1.4.3); edges and states of controls
  3:1 (1.4.11); focus visible (2.4.7) and not fully hidden by fixed bars (2.4.11); no two-way scrolling at 320 CSS
  px (1.4.10); text grows to 200 percent (1.4.4); nothing by colour alone (1.4.1); a tap instead of any drag
  (2.5.7); results announced (4.1.3). Pattern 11 has the table.
- **Source:** W3C, Understanding WCAG 2.2, https://www.w3.org/WAI/WCAG22/Understanding/ [C7], pages
  `target-size-minimum`, `contrast-minimum`, `non-text-contrast`, `focus-visible`, `focus-not-obscured-minimum`,
  `reflow`, `resize-text`, `use-of-color`, `dragging-movements`, `status-messages`. Apple, Human Interface
  Guidelines, Accessibility, https://developer.apple.com/design/human-interface-guidelines/accessibility [D].
  Read 4 Dec 2026.
- **Strength:** standard.

### Measuring

#### P25. "Easier" is less total effort, not fewer clicks: walk each daily job, count the steps, rate each step, and say that no user was watched

- **Here:** The brief's "fewer taps, screens, scrolls and things to remember" is the right list if reading and
  remembering count as much as taps. For `roles-ops.md` and `roles-mgmt.md`: per job, count taps, screens, scrolls,
  typed fields and facts held in the head, then rate each step 1, 2 or 3 (pattern 12). Compare the same job before
  and after, never two different jobs.
- **Source:** "The 3-Click Rule for Navigation Is False", NN/g, https://www.nngroup.com/articles/3-click-rule/
  [C7]: "Click counting by itself is not a meaningful metric". "Interaction Cost", NN/g,
  https://www.nngroup.com/articles/interaction-cost-definition/ [C7]. "PURE: Pragmatic Usability Rating by
  Experts", NN/g, https://www.nngroup.com/articles/pure-method/ [C7]. "The Theory Behind Heuristic Evaluations",
  NN/g, https://www.nngroup.com/articles/how-to-conduct-a-heuristic-evaluation/theory-heuristic-evaluations/ [C7].
  Read 4 Dec 2026.
- **Strength:** research with data for the limits of expert review: "Averaged over six of my projects, single
  evaluators found only 35 percent of the usability problems in the interfaces" (Nielsen, about software
  interfaces he evaluated); he recommends "about five evaluators, but certainly at least three". Expert guidance
  for the effort rating and for interaction cost.

## 2. Pattern notes for the twelve questions

For each: the recommended pattern, when it fails, the source. Short source names here; every address is in part 6.

### 1. Navigation for 20 to 30 places and several roles

- **How many at the top level.** No number has evidence behind it (P3). Computer: a side menu showing every place,
  in a few titled groups, one or two levels deep. Phone bar: three to five places. *Fails when* groups overlap, a
  third level appears, or the bar holds actions instead of places. *Sources:* NN/g Chunking and Flat vs. Deep;
  Material 3 Navigation bar ("three to five destinations"; "Navigation bars shouldn't be used for accessing single
  tasks"); Apple Tab bars ("Use a tab bar to support navigation, not to provide actions."); PatternFly Navigation
  (a vertical menu when "You have 5 or more primary navigation items" or expect use on mobile devices); Ant Design
  navigation spec (side menu "recommended for more than 6 menu items").
- **Group by task or by object.** By the work, in its order (P2); the names can still be nouns. *Fails when* labels
  are forced into verbs and grow long, or a thing used in two tasks gets two menu entries instead of one home and
  a link. *Source:* NN/g intranet IA ("Category names do not need to start with verbs").
- **Role-based menus.** Yes, decided by sign-in, never by asking (P5). *Fails when* one person covers two roles
  and places move, or hiding leaves Management unable to see the whole. *Sources:* NN/g Audience-Based Navigation;
  NN/g Menu-Design Checklist ("Navigation serves roles beyond wayfinding; it helps users to understand the scope").
- **Phone bottom bar and "more".** The bar holds this role's most-used places, each with an icon and a short
  label, in a fixed order, visible on every screen; "more" opens the full menu in the same groups and order as on
  the computer (P1). *Fails when* daily work sits only under "more", Back does not close the "more" sheet, or
  every item wears a badge. *Sources:* NN/g Hamburger study; NN/g Find navigation on mobile ("Use a combination
  navigation where some options are exposed and the rest are collapsed"); Apple Tab bars ("Reserve badges for
  critical information"); NN/g Bottom Sheets.
- **Settings and rare screens.** Last in the menu; a module's set-up is that module's last part; an option used
  during a task stays in the task (P6). *Fails when* a daily option hides in settings, or set-up sits among daily
  parts. *Source:* Apple Settings.
- **Naming.** Short, plain, the telling word first, tried on people, menu name = screen title (P4). *Fails when*
  two names share most of their words, or a name wraps at the menu's width. *Sources:* Atlassian Menu ("Use concise
  labels. (max. 24 characters)", written for English; "Test your label names."); Polaris Navigation ("if a
  navigational link leads to a page called Orders, label the link Orders"); NN/g Menu-Design Checklist
  ("front-loading key terms").

### 2. A role's "today" (first screen)

- **Recommended.** In this order: (1) what is wrong or waiting for me now, only if not zero; (2) my queues by
  step, each count opening its filtered list; (3) the two or three actions this role starts most; (4) one quiet
  line naming everything checked and fine. One card, one number or one close group of numbers. No charts unless
  the role acts on them today (P7).
- **Fails when** a count does not open the list it counts; the same number means two things on two screens; zeros
  crowd out the one problem; a role's home is empty because its work lives in one module (F10); the home repeats
  the menu and adds no status.
- **Sources:** NN/g Dashboards (operational against analytical); PatternFly Dashboard ("Each card should be
  designed to convey a single metric or a group of closely related metrics."); NN/g Basic Patterns for Mobile
  Navigation ("Sites that are primarily task oriented can use a homepage-as-navigation-hub pattern."); NN/g
  Hamburger study ("Provide in-page links to important information").

### 3. Lists of work

- **Filters.** A few visible chips or tabs for the common cuts (by step or status); the rest behind one "filter"
  control on a phone; what is active is always shown, with one "clear"; on a phone, apply filters together.
  *Fails when* an unseen filter makes the list look empty or short, or a filtered-empty list shows the same words
  as a truly empty one. *Sources:* NN/g Data Tables; PatternFly Filters ("A clear filter action ... will remove
  all applied filters."); NN/g User Intent Affects Filter Design ("on mobile devices, we recommend batch
  filtering"); Polaris Empty state.
- **Saved views or tabs.** Named subsets as tabs (P8). *Fails when* tabs do not fit at 360, or work waits in a tab
  nobody opens. *Sources:* Polaris Index filters; NN/g on in-page links ("users tend to focus on the content in
  the default tab and ignore the information presented in the other tabs").
- **Search.** One box per list; say what it searches; one tap to widen. *Fails when* a screen has two boxes, or
  the box quietly searches only the open tab. *Sources:* NN/g Search: Visible and Simple ("explicitly state the
  scope at the top of the results page"); NN/g Scoped Search (two boxes: "consistently problematic"); Apple
  Searching ("Clearly display the current scope of a search.").
- **Density.** Comfortable by default. Tight rows only for simple data, and never below the target size. On a
  phone show fewer fields per row, not smaller text. *Sources:* PatternFly Table (compact when "Readability is a
  secondary concern"); Material 3 Density ("Dense components can be less accessible because interactive elements
  are smaller").
- **Row content.** A recognizable name first; then fields in order of importance for this list's job; status as a
  word with colour; one visible action at most, the rest in the row's menu. *Fails when* the row must be opened to
  decide (F9). *Sources:* NN/g Data Tables; Apple Lists and tables ("Keep item text succinct so row content is
  comfortable to read."); PatternFly Toolbar ("keep the action in the row's kebab/options menu").
- **Acting on many rows.** A tick per row, "select all", an action bar that appears on selection, then a result
  message with undo (P14). *Fails when* "select all" silently means "this page" (PatternFly: it "will only select
  items on the current page"), or the bar covers rows on a phone. *Sources:* NN/g Data Tables; PatternFly Toolbar;
  Ant Design data list spec ("When the user checks the item, the batch operation mode is triggered").
- **Tables on phones.** Stack each row into label and value pairs; keep a true comparison grid as a table in its
  own sideways-scrolling box with a visible cue (P9). *Fails when* stacking destroys a comparison people need.
  *Sources:* WCAG 1.4.10; NN/g Mobile Tables ("You must first create a usable table for a large screen before
  translating it to a small one."); PatternFly Table (columns "are stacked so that data in each row is displayed
  as sets of attribute-value pairs").

### 4. Detail panels and long records

- **Side panel or full page.** Wide screen: a side panel that does not block the list, for looking up and quick
  edits; a full page for long editing. Phone: always full screen, with a clear way back (P10). Dialogs: short,
  self-contained decisions only. *Fails when* a dialog hides the data needed to fill it in, or sheets pile up.
  *Sources:* NN/g Data Tables ("we generally don't recommend modals for deep editing work"); PatternFly
  Primary-detail ("Mobile views will only show 1 component at a time"); NN/g Modal & Nonmodal Dialogs ("Avoid
  modal dialogs for complex decision making that requires additional sources of information unavailable in the
  modal.").
- **Sections and showing less first.** Importance order, headings, rare detail folded (P11). Folding works well on
  phones; tabs hide content. *Fails when* something needed in most visits is folded, the fold's label does not say
  what is inside, or people open every fold and never close one. *Sources:* NN/g Progressive Disclosure ("It must
  be obvious how users progress from the primary to the secondary disclosure levels"); NN/g Accordions on Mobile;
  NN/g Data Tables (of expanded rows: "users don't tend to clean up after themselves").
- **Where the main action sits.** Once, at the point of decision (P12). A bottom bar for that one action is a
  known phone convention; see part 4, D1, before justifying it by reach.
- **Sticky actions.** A save bar that appears only when something changed; as small as it can be; never over the
  focused field. *Fails when* a fixed header, a fixed footer and the browser's own bars leave little of 360 × 780.
  *Sources:* Polaris Contextual save bar ("Become visible when a form on the page has unsaved changes"); NN/g
  Sticky Headers ("as small as reasonably possible ... does not obscure content"); WCAG 2.4.11.
- **Timelines.** The current state on top; below it the earlier steps, each with its date, newest first, in a
  vertical line (P13). *Fails when* history sits above the current state and pushes the action down. *Source:*
  NN/g Status Trackers ("vertical progress bars will support a better use of space and will also present better on
  mobile devices").

### 5. Work in several steps, with hand-offs

- **Stepper.** Show all the steps and mark the current one, for work that runs in one line. In Arabic it runs
  right to left (P23). *Fails when* the work is not one line (a redo loops back, part of the quantity is ahead of
  the rest): then use a status line with "next" and separate exception tags. *Sources:* PatternFly Progress
  stepper ("the total number of steps is displayed at all times"); Apple Right to left.
- **Status wording.** One or two words, in the past tense for what has happened, the same word everywhere for the
  same state (P4). Strong colours only for what needs action. *Fails when* a "done" word covers something not yet
  known (F8), or finished steps shout louder than open ones. *Sources:* Polaris Badge ("Always describe the tone
  in the past tense."; a warning or critical badge "should only be used when absolutely necessary"); GOV.UK Task
  list (after its research the "Completed" status became plain text, which "will draw more attention to tasks that
  require action").
- **What is next and who has it.** On every row and record: status, holder, next step, agreed day; on «اليوم»,
  counts of what waits for me. I found no source with a ready pattern for "who has it". This line is my reading of
  NN/g's heuristic 1 and of the fourth walkthrough question ("will users see that progress is made toward the
  goal?"): a proposal to test, not a proven pattern.
- **Exceptions (late, short, damaged, redo).** Name each in words, count it (only when not zero), list it first,
  give it its next action, keep the dated history. Slow people down only where a mistake costs. *Fails when* an
  exception is a colour only, or the same tag sits on normal rows and people stop seeing it. *Sources:* PatternFly
  Dashboard, and Status and severity ("a combination of text, color, and an icon"); GOV.UK Service Manual ("Where
  there is a risk a user will fail if they act too quickly, a good service slows them down."); NN/g Confirmation
  Dialogs (on warnings used too often).

### 6. Forms

- **Length.** One column, labels above the fields, related fields under a heading, rare fields folded (P15, P11).
  *Sources:* NN/g Website Forms Usability ("Present fields in a single column layout."); Atlassian Form ("Use one
  form column as it's easier to follow and comprehend.").
- **Defaults.** The most common safe value, agreeing with the hint; no default where a wrong one files the record
  in the wrong place (F12). *Sources:* NN/g The Power of Defaults ("pre-populate fields with the most common value
  if you can determine it in advance"); Apple Entering data.
- **Checking fields.** Never flag a field before the person has finished it; the message sits next to the field,
  in words, with the fix; a failed save keeps everything typed; a long form also lists its errors at the top.
  When exactly to check is disputed (part 4, D5). *Sources:* WCAG 3.3.1 and 3.3.3; NN/g Reporting Errors in Forms;
  GOV.UK Validation and Error summary.
- **A save button that is off.** Disputed (part 4, D6). If it is off, the screen says in visible words what is
  missing (F21).
- **Destructive actions, undo, confirmations.** P17. A confirmation repeats the exact action and its effect.
  *Source:* NN/g Confirmation Dialogs ("A confirmation dialog must restate the user's request and explain what the
  computer is about to do, with specific information").
- **After saving.** The change shows in place, with a short message. A message that carries "undo" does not vanish
  by itself, and a vanishing message is never the only place a fact appears. *Sources:* Material 3 Snackbar
  ("Avoid using auto-dismissing snackbars on web unless there's also inline feedback."); WCAG 2.2.1 Timing
  Adjustable (its example of a toast that disappears); Apple Undo and redo ("Show the results of an undo or
  redo.").

### 7. Mental load and clutter

- **Too many choices.** Fewer options at each decision; a long list gets search or filters. *Fails when* options
  people need are cut to reach a number (P3). *Sources:* NN/g Simplicity Wins over Abundance of Choice ("As the
  number of choices increases, so does the effort required to collect information and make good decisions.");
  Laws of UX, Hick's Law ("The time it takes to make a decision increases with the number and complexity of
  choices.") and Choice Overload.
- **Recognition over recall:** P19. **Consistency:** P4, P21. **Visual order:** P20.
- **Density on phones.** The first screen holds only what this step needs; the rest is below or behind a fold.
  *Sources:* NN/g Defer Secondary Content for Mobile ("The first screen users see should be ruthlessly focused on
  the minimum information needed"); NN/g Reading Content on Mobile Devices (276 participants read articles on a
  phone or on a computer: "no practical differences in the comprehension scores", but "for difficult passages,
  mobile readers had to work harder than computer readers").
- **How to decide what to remove.** Ask of each element, for each role that sees the screen:
  1. Does this role need it for this step? No: `remove` it from this screen (heuristic 8).
  2. Does the role need it in most visits? No: `disclose` it behind an obvious control (Progressive Disclosure).
  3. Is it already said elsewhere on the screen? Yes: `merge`.
  4. Would taking it away make the person remember something or leave the screen? Yes: keep it (heuristic 6).
  5. Would anything break without it? No: remove it ("subtract it till it breaks").

  *Fails when* things are removed by taste, or daily things are hidden to look clean: "make sure you aren't making
  your users' primary tasks more difficult by removing or hiding content they need". *Sources:* NN/g 10 Usability
  Heuristics; NN/g Progressive Disclosure; NN/g on minimalism (section "Restricted Features and Elements").

### 8. Consistency across modules built by different teams

- **Recommended.** (1) List every version of each part (the parts map). (2) For each job pick one standard among
  the versions that exist, and write down when to use it. (3) Replace the other versions module by module. (4)
  Check new work against the list. The same function gets the same name, icon and behaviour everywhere (P21, P4).
- **Fails when** the list becomes a showcase instead of a toolkit; two parts that look alike but do different
  jobs are forced into one; everything is changed at once (the owner keeps today's look); nobody looks after it.
- **Sources:** NN/g Design Systems 101 ("a design system should not be thought of as a portfolio of work, but
  rather as a functional toolkit"; adopting one means you "replace or update some UI elements and agree upon a
  standard"); NN/g on content standards ("Audit current content to identify inconsistencies and areas for
  improvement."); NN/g on enforcing a design system ("Hold regular review sessions."); WCAG 3.2.3 and 3.2.4;
  PatternFly content guidance ("Stick with the same terminology to describe actions and objects across the entire
  user experience.").

### 9. Empty, loading, error and no-permission states

| State | Recommended | It fails when | Source |
|---|---|---|---|
| Loading | Under about 1 second: nothing. Longer: a spinner for one part, grey rows for a whole screen. Over about 10 seconds: progress and a way out. Show something at once | "Loading" never ends (F11); grey rows never turn into an error | NN/g Skeleton Screens 101; NN/g Response Times; Apple Loading |
| Empty (nothing yet) | Say what will appear here and how to start; one main button | The area is blank; "empty" shows while loading or after a failure (F5, F11) | NN/g Empty States; Polaris Empty state |
| Nothing found | Different words from "empty": nothing matches, with "clear filters" | Same words as "empty", so people think the data is gone | PatternFly Empty state; Polaris Empty state |
| Failed, or no connection | Plain words: what happened, what to do, a "try again" button; keep what was typed; keep the last data on screen with a quiet note | A code or jargon; a message that vanishes; blank counts | NN/g Error-Message Guidelines; Atlassian Designing messages; Apple Alerts; PatternFly Empty state |
| Not allowed | What is needed and whom to ask; a button to a useful place | "Access denied" and "OK" | PatternFly Empty state |
| Done | The change shows in place and is announced without moving the person | Only a vanishing message says it | WCAG 4.1.3; Material 3 Snackbar |

In the sources' words: "If a page takes less than 1 second to load, skeleton screens or spinners aren't necessary";
spinners are "best used when the page takes 2–10 seconds to load"; "progress bars are strongly recommended for any
page that takes longer that 10 seconds" (NN/g Skeleton Screens). "Show something as soon as possible." (Apple
Loading). With no network, "show cached or placeholder data and a nonintrusive label that describes the problem"
(Apple Alerts). "Error flags should never be set to auto dismiss." (Atlassian). "Unable to connect", not "Failure
#121212: Connection error" (PatternFly).

### 10. Right-to-left and two languages

| Element | In Arabic | Source |
|---|---|---|
| Layout, menu side, order of columns | Mirror | NN/g International Usability; Apple Right to left |
| Back and forward arrows, chevrons | Flip ("a back button must point to the right") | Apple Right to left; Material 3 Bidirectionality |
| Steppers, sliders, straight progress bars | Flip | Apple Right to left; Material 3 Bidirectionality |
| Round progress, refresh and clock icons | Do not flip | Material 3 Bidirectionality |
| Play, pause and other media controls | Do not flip ("always LTR") | Material 3 Bidirectionality |
| Photos, illustrations, artwork | Do not flip | Apple Right to left |
| An arrow that points at something on the screen, or shows a real direction | Keep its direction | Apple Right to left |
| The digits inside one number | Never reverse | Apple Right to left |
| Which digits (١٢٣ or 123) | No single rule: decide and keep it (part 4, D12) | Apple Right to left; MDN Intl.NumberFormat |
| A value dropped into a sentence (a name, a code, a phone, an amount) | Isolate it with `<bdi>` | MDN `<bdi>` |
| A paragraph in the other language | Align it by its own language; one alignment within a list | Apple Right to left |
| The language of a passage | Mark it (`lang`) | WCAG 3.1.2 |

- CSS logical properties make the mirror automatic: "inline-start is equivalent to left in left-to-right languages
  and right in right-to-left languages" (MDN).
- MDN prefers `<bdi>` in the markup to the CSS property alone. Of `unicode-bidi: isolate` it says: "HTML authors
  should not use this approach because it is not semantic and browsers are allowed to ignore CSS styling." A note
  for the owner of `standards.md`, which lists both.
- `dir="auto"`: "This is a heuristic, not language detection ... Use an explicit direction when it is known."
  (MDN)
- Type size: "Arabic or Hebrew text can appear too small when next to uppercased Latin text"; Apple suggests "about
  2 points" more for the right-to-left text. Written for native apps: something to look at, not a web rule.
- People cope with both directions: "Users had no trouble switching between Arabic-language sites and
  English-language sites, even though the layouts were reversed." (NN/g) The English dashboard can be a plain
  mirror of the Arabic one.
- *Fails when* an icon with a meaning is mirrored (a tick, a clock); a mixed line such as a code followed by a
  count is reordered by the browser; digits change style from screen to screen.
- I found no source on thumb reach or phone ergonomics specific to right-to-left use (part 5).

### 11. Accessibility for a phone-first back office (WCAG 2.2, level AA)

| Criterion (level) | The measure | Where to look on a dashboard |
|---|---|---|
| 2.5.8 Target Size (Minimum) (AA) | "at least 24 by 24 CSS pixels", or enough space around; 44 by 44 is the stricter 2.5.5 (AAA) | Icon buttons in rows, chips, ticks, row menus, the close button of panels |
| 1.4.3 Contrast (Minimum) (AA) | Text 4.5:1; large text 3:1 (18 point, or 14 point bold) | Grey secondary text, hints, text on coloured tags |
| 1.4.11 Non-text Contrast (AA) | 3:1 for what identifies a control and its states | Field borders, the focus ring, switches, the chosen chip |
| 1.4.1 Use of Color (A) | Colour is not the only sign | Status tags, late or short marks, required fields |
| 2.4.7 Focus Visible (AA); 2.4.11 Focus Not Obscured (Minimum) (AA) | Focus can be seen, and is not entirely hidden | Fixed headers, bottom bars, sheets (keyboard users at 1366) |
| 1.4.10 Reflow (AA) | No two-way scrolling at 320 CSS px wide; data tables excepted | Tables, long tags, dropdowns cut off (F17) |
| 1.4.4 Resize Text (AA) | Text grows to 200 percent with nothing lost | Fixed-height rows and buttons, clipped labels |
| 2.5.7 Dragging Movements (AA) | A single tap can do what a drag does | Reordering, sliders, sheets pulled by a handle |
| 3.3.1, 3.3.2 (A); 3.3.3 (AA) | Labels present; errors in text, with a suggestion | Every form (P16) |
| 3.3.4 Error Prevention (AA) | Money and data changes are reversible, checked or confirmed | Payments, bills, deleting (P17) |
| 3.3.7 Redundant Entry (A) | Nothing asked twice in one process | Send, receive, bills (P15) |
| 3.2.3, 3.2.4 (AA) | Same order of navigation; same name for the same function | The menu per role, the words on buttons (P4, P5) |
| 4.1.3 Status Messages (AA) | Results and errors announced without moving focus | Toasts, counts that change, "saved" |
| 2.2.1 Timing Adjustable (A) | A vanishing message is not the only way to learn something | Toasts and undo messages (P17) |

- 24 is the floor, not the aim. The W3C text says: "For important links/controls, consider aiming for the stricter
  2.5.5 Target Size (Enhanced)". Platform owners ask for more (part 4, D9); the account's 44 px sits between.
- Controls that are switched off are exempt from the contrast rules. That is one reason GOV.UK avoids them (D6).
- A sheet with a grab handle also needs a close button and a tap alternative: "We recommend providing a clear Close
  button" (NN/g Bottom Sheets); "Include a single-pointer alternative for any action that can be completed by
  dragging." (Material 3 Bottom sheets).
- Not read in this task: 3.3.8 Accessible Authentication (sign-in), the keyboard criteria (2.1.x), structure
  (1.3.x), text spacing and content on hover (1.4.12, 1.4.13). The auditors use the standard itself for those.

### 12. Measuring "easier" before and after, without real users

| Method | How | What it tells | Its limits |
|---|---|---|---|
| Step count per job | For each daily job of a role, on the same data: taps, screens, scrolls, typed fields, facts held in the head | Physical effort; a clear before and after | "Click counting by itself is not a meaningful metric": steps differ in difficulty, and a longer path of obvious steps can be easier |
| Effort rating (PURE) | Three raters walk the job's normal path and rate each step 1 (easy), 2 (some effort) or 3 (hard, some would fail); agree one score per step; add them up | Total effort, thinking included | A judgment, not a measurement; the raters must know the role; whoever designed the flow does not rate it; never compare two different jobs |
| Heuristic review | Three to five people, each alone, check the screens against the ten heuristics, then merge their lists | A list of likely problems | One reviewer finds about a third of them; it misses problems that need knowledge of the trade; it does not replace watching users |
| Cognitive walkthrough | At each step ask four questions: right goal? action noticed? action understood? progress seen? | Whether a new team member could do the job unaided | Learnability only; it "should ideally be coupled with other methods" |
| Keystroke-level estimate | Add a standard time for each key press, pointing move and pause, to estimate a practised person's time | A relative time for two designs of the same job | I could not open a source for the standard times, so none are given here; such models "abstract the task and the environment" |

- Use the first two together: counts for the hands, ratings for the head. NN/g's list of what effort is made of:
  reading, scrolling, looking around, comprehending, clicking or touching, typing, page loads and waiting,
  attention switches, memory load (Interaction Cost).
- Report each number as measured: which job, which role, which data, phone or computer, who rated.
- The numbers behind the review's limits: "Averaged over six of my projects, single evaluators found only 35
  percent of the usability problems in the interfaces" (Nielsen); in Nielsen and Landauer 1993, as reported by
  NN/g, the share one evaluator found "ranged from 19 percent to 51 percent with a mean of 34 percent". On trade
  knowledge: evaluators are "especially likely to overlook usability problems if the system is highly
  domain-dependent and they have little domain expertise". This is why the process maps come first.
- What none of these gives: real error rates, real times, how fast people learn, whether they like it. NN/g names
  five quality components of usability (learnability, efficiency, memorability, errors, satisfaction); expert
  methods only estimate the first two. Watching team members at work would give the rest; that is outside this
  task.

## 3. The checklist for area auditors

Hold it against one screen, for one role, at 360 first, then at 1366. "Yes" is good. A "no" is a candidate
finding, not yet a fault: check the ledgers first, because an approved thing is not a fault (brief, rule 2).

| # | Yes or no? | From |
|---|---|---|
| 1 | Can this role reach every place it uses daily in one tap from the bar or from «اليوم», not only through «المزيد»? | P1 |
| 2 | Does the screen sit in the menu group where its step of the work happens? | P2 |
| 3 | Is there no third level of navigation inside the screen (menu, then part, then sub-part)? | P3 |
| 4 | Can the screen's name be told at a glance from every similar name in the menu? | P4 |
| 5 | Is the menu name the same as the screen's title, in both languages? | P4 |
| 6 | Does each thing and each action carry the same word here as on the other screens? | P4, P21 |
| 7 | Do places shared by several roles keep the same order and position in each role's menu? | P5 |
| 8 | Are set-up and rarely used parts last, out of the way of the daily parts? | P6 |
| 9 | Does «اليوم» show this role what needs it now, each count opening the list it counts? | P7 |
| 10 | Are only real problems loud, with everything that is fine kept to one quiet line? | P7, P13 |
| 11 | Does each row start with a name the person recognizes? | P8 |
| 12 | Does the row show the fact the list is opened for, so that no row has to be opened to decide? | P8, P19 |
| 13 | Are active filters visible, with one tap to clear them? | P8 |
| 14 | At 360, does the list read as short stacked rows, with no sideways scroll of the page? | P9 |
| 15 | Where the same action repeats over many rows, can it be done on several at once? | P14 |
| 16 | On a phone, does the record open full screen with a visible way back, and does Back close it? | P10 |
| 17 | Is what people need in most visits visible without unfolding or long scrolling? | P11 |
| 18 | Is rare detail folded behind a control whose label says what is inside? | P11, P18 |
| 19 | Is there one prominent action for the decision at hand, named for what it does? | P12 |
| 20 | Do fixed bars leave the field in focus uncovered and most of the screen free at 360 × 780? | P12, P24 |
| 21 | Does each piece of work show where it is, who has it and what happens next? | P13 |
| 22 | Does every status say only what is known, in words as well as colour? | P13, P24 |
| 23 | Are late, short, damaged and redo each named, counted and given a next action? | P13 |
| 24 | Is every field needed now, and not already known or asked before? | P15 |
| 25 | Is each default the most common safe value, and does it agree with the hint beside it? | P15 |
| 26 | Do labels and hints stay visible while typing, with no example that looks like a typed value? | P16 |
| 27 | Does an error appear in words beside the field, say how to fix it, and keep what was typed? | P16 |
| 28 | Can routine steps be undone, with "are you sure?" kept for rare actions that cannot be? | P17 |
| 29 | Would this role miss each element on this step if it were gone? | P18 |
| 30 | Can the person decide here without remembering something from another screen? | P19 |
| 31 | Is each part (row, tag, panel, button, message, spacing, text size) the same version used for that job elsewhere? | P20, P21 |
| 32 | Are loading, empty, nothing found, failed and not allowed each designed, and told apart? | P22 |
| 33 | Does a failure say what happened in plain words and offer "try again"? | P22 |
| 34 | In Arabic, do arrows, steps and progress run right to left, and do mixed values (codes, phones, amounts) keep their order? | P23 |
| 35 | Are targets at least 24 × 24 CSS px (44 for main actions), text contrast at least 4.5:1, and focus visible? | P24 |

P25 is about method, not about a screen: see pattern 12.

## 4. Where sources disagree

#### D1. Is the bottom of a phone screen the easiest place to reach?

- **One side.** Material 3 puts the navigation bar "at the bottom of windows for convenient access". This account's
  `standards.md` says "Thumb reach: main actions at the bottom on phones; sheets from the bottom."
- **Other side.** NN/g Bottom Sheets: "A common (but largely incorrect) rationale for using bottom sheets is that
  they improve reachability"; "the bottom of the screen is often not the most easily reachable screen region (the
  middle of the screen represents the most easily tappable area for the wide variety of ways users hold mobile
  devices)". The passage gives no numbers.
- **Here.** A bottom bar is a convention people know, and that is reason enough to keep it. "Reach" alone does not
  justify moving a control to the bottom or choosing a sheet. The line in `standards.md` could be softened by its
  owner; I did not edit it. The study usually cited on how people hold phones could not be opened (part 5).

#### D2. A "more" tab on the phone bar

- **One side.** Apple Tab bars: "Avoid overflow tabs."; the More tab "makes it harder for people to reach and
  notice content on tabs that are hidden". Material 3: "Avoid putting more than five navigation items in a
  navigation bar".
- **Other side.** NN/g Hamburger study: with more than 4 top-level links, "the only reasonable solution is to hide
  some of these"; NN/g recommends "a combination navigation where some options are exposed and the rest are
  collapsed".
- **Here.** Both sides agree that hidden places are used less. With up to 24 places, some overflow cannot be
  avoided for Management, Finance and Operations. For the roles with 4 or 5 places (storekeeper, Marketing,
  Catalogue) SH can check whether «المزيد» is needed at all.

#### D3. How long may a menu be?

- **One side.** "Seven" is a myth: NN/g Chunking; NN/g 3-Click Rule names "no more than 7 main-navigation
  categories" as one of "two UX myths (neither supported by data)".
- **Other side.** Shorter is still quicker to scan: NN/g Short-Term Memory ("shorter menus are certainly faster to
  scan. But if you make a menu too short, the choices become overly abstract and obscure."); Atlassian Menu ("Be
  mindful of menu length."); Ant Design gives ranges (a top menu for "2~7" items, a side menu for more than 6).
- **Here.** NN/g Flat vs. Deep: "there's no single right answer, and going too far to either extreme will
  backfire". Judge the groups by overlap and by whether a role finds its place, not by a count (P3).

#### D4. Menus by role

- **Against.** NN/g Audience-Based Navigation: "organizing site navigation based on audience type is usually
  problematic"; "Forcing people to self-identify creates an additional step". Apple Tab bars: "Don't disable or
  hide tab bar buttons, even when their content is unavailable".
- **For.** The same NN/g article: "Role-based navigation works best when the content is unique to that audience
  group"; winners of its 2015 intranet annual "successfully incorporated role-based personalization".
- **Here.** The objections are about public sites where people must pick an audience, and about apps where
  everyone has the same tabs. Here roles come from sign-in and permissions, so menus by role stand (P5). One cost
  remains: a person cannot see what exists beyond their role.

#### D5. When to check a field

- **One side.** NN/g Reporting Errors in Forms: "Aim for Inline Validation Whenever Possible", "as soon as the
  user has finished filling in a field". Apple Entering data: "Dynamically validate field values."
- **Other side.** GOV.UK Validation: "Do not validate when the user moves away from a field. Wait until they try to
  move to the next part of the service"; "Only add this sort of validation if your user research shows that, on
  balance, it solves more problems for users than it causes."
- **Where they meet.** Never before the person has finished typing ("Avoid premature validation", NN/g); always in
  words, with the fix; keep what was typed.
- **Here.** `standards.md` says "inline validation with the fix". Both ways can be defended; one behaviour in every
  form matters more (P21). GOV.UK writes for the whole public, slow typists included; this dashboard has a small
  trained team. The test usually cited in favour of inline validation could not be opened (part 5).

#### D6. A button that is switched off

- **One side.** GOV.UK Button: "Disabled buttons have poor contrast and can confuse some users, so avoid them if
  possible."
- **Other side.** Apple Entering data: "make the button available only after people enter the data you require".
  PatternFly: "If a user needs to complete a prerequisite to enable an action, disable the action and add a
  tooltip."
- **Here.** Whichever is chosen, the screen says in visible words what is missing. A tooltip needs a pointer to
  hover with, which a phone does not have (my note, not from a source). F21 is this case.

#### D7. Confirm, or undo?

- **One side.** NN/g Confirmation Dialogs and Apple Alerts: no confirmation for routine or undoable actions; offer
  undo.
- **Other side.** GOV.UK Button: for "actions with serious destructive consequences that cannot be easily undone",
  "include an additional step which asks them to confirm it". WCAG 3.3.4 asks, for legal, financial and data
  actions, for at least one of: reversible, checked, confirmed; its intent adds: "It is not the intent to require a
  confirmation for each save command".
- **Here.** They meet once the actions are sorted. Can be undone: undo. Cannot: a confirmation with the specifics.
  Money: show the result before saving, as the payment box does (P17).

#### D8. Side panel, full page, sheet, fold or tabs

- **For keeping the context in view.** NN/g Data Tables (a side panel beside the list); NN/g Bottom Sheets (unlike
  a separate page, a sheet "preserves some of the user's current context").
- **Against using them for long work.** NN/g Bottom Sheets: "We strongly recommend not using a bottom sheet to
  replace typical page-to-page user flows." Apple Sheets. PatternFly: primary-detail layouts "look best on wider
  screens".
- **Fold or tabs.** NN/g: "on mobile, accordions are one of the most useful design elements", yet "Accordions are
  more suitable when people need only a few key pieces of content on a single page"; "Tabs suffer from low
  discoverability."
- **Here.** The answer depends on the width and on how long the task is (P10, P11).

#### D9. How big is a touch target?

| Source | Size | Unit and context |
|---|---|---|
| WCAG 2.5.8 (AA) | 24 by 24 | CSS px; a floor, with an exception for targets that have space around them |
| WCAG 2.5.5 (AAA) | 44 by 44 | CSS px |
| Apple, Accessibility and Buttons | 44x44 by default, 28x28 at the least | points; native iOS and iPadOS apps |
| Material 3, Structure | 48 x 48 | dp; "a physical size of about 9mm"; "The recommended target size for touchscreen elements is 7-10mm" |
| NN/g Touch Targets | 1 cm × 1 cm | physical size; from a study by Parhi, Karlson and Bederson, as reported by NN/g |

- **Here.** The account's 44 px sits between them. For audits: under 24 fails the standard; main actions aim at 44
  or more; small targets in tight rows need space around them ("Consider spacing between controls as important as
  size.", Apple).

#### D10. One thing per page, a guided sequence, or one form

- **One side.** GOV.UK designs public services in small steps; yet its Service Manual says of staff systems that
  it may be "not appropriate to apply a one thing per page approach on all pages".
- **Other side.** NN/g Wizards: good "for novice users or infrequent processes", and costly in clicks for people
  who repeat the job.
- **Here.** Rare jobs may be guided; daily jobs take the short path (P14).

#### D11. Fewer taps, or easier?

- **One side.** The brief counts taps, screens and scrolls. GOV.UK Service Manual: "Good services get a user to
  take the smallest number of steps possible to reach their goal."
- **Other side.** NN/g 3-Click Rule: the rule "has not been supported by data in any published studies to date";
  "Not all clicks are equal". NN/g on efficiency (interaction cost = physical + mental effort): "It's not worth
  reducing P by a small amount if the corresponding M becomes much larger."
- **Here.** Count and rate (P25). A proposal that saves a tap but adds something to remember is not easier.

#### D12. Which digits in Arabic?

- **One side.** Apple Right to left: "Arabic text might use either Western or Eastern Arabic numerals. The use of
  Western and Eastern Arabic numerals varies among countries and regions and even among areas within the same
  country or region."
- **Other side.** MDN: a browser's own number formatting for Arabic (Egypt) uses Eastern Arabic digits by default
  (`new Intl.NumberFormat("ar-EG")` gives "١٢٣٤٥٦٫٧٨٩"); another numbering system can be asked for.
- **Here.** No source I opened says which digits readers in Egypt find easier in a work tool. The dashboard shows
  both today («كل ده تمام دلوقتي (١٠)»; «مج سيراميك 325 مل», F26), and the tracking-number field turns Arabic
  digits into 0-9 on purpose. It is one decision per kind of number (counts, amounts, codes), then kept
  everywhere. Check the owner's earlier answers before anyone asks him.

## 5. What I could not find or open

**Could not open (not used as evidence)**

- Any publisher's page directly, except Apple's. W3C, NN/g, Material, GOV.UK, Atlassian, PatternFly, Polaris, Ant
  Design, MDN and Laws of UX were read as passages through Context7. To read them whole, these hosts would have to
  be allowed in this environment's network settings (the owner's decision): `www.w3.org`, `www.nngroup.com`,
  `m3.material.io`, `design-system.service.gov.uk`, `www.gov.uk`, `atlassian.design`, `www.patternfly.org`,
  `polaris.shopify.com`, `ant.design`, `developer.mozilla.org`, `lawsofux.com`.
- The keystroke-level model paper (Card, Moran and Newell) and any page with its standard times.
- The primary studies behind points reported second-hand: Parhi, Karlson and Bederson (touch target size);
  Porter's test of the three-click rule; Miller 1968 and Card et al. 1991 (response times); Nielsen and Landauer
  1993 (number of evaluators); Hick 1952 and Fitts 1954; the University of Alberta study of reading on small
  screens.
- Choice overload: the original experiments and the later analyses that question them. I saw only the Laws of UX
  summary and NN/g's article, so P18 does not rest on them.
- Hoober's observations of how people hold phones (UXmatters); Wroblewski's inline-validation test (A List Apart);
  Baymard's form research; MeasuringU's articles on expert review and task measures.
- ISO 9241-11 and 9241-110 (definitions of usability, dialogue principles): no readable copy.
- The W3C Internationalization articles and its Arabic layout requirements; Material Design 2's page on
  bidirectionality.
- IBM Carbon's pattern pages (only its code library was available), SAP Fiori's design guidelines, the Ministry of
  Justice design system, Android's developer documentation, Wikipedia.

**Seen only in part (not used as evidence)**

- NN/g, "Bulk Actions: 3 Design Guidelines" (a video, 17 Mar 2025): only its one-line summary on a listing page.
- web.dev, "Offline UX design guidelines": Context7 returned a summary, not the page's words.

**Read with a caveat**

- Shopify Polaris: the passages come from the archived React documentation repository; the live site may have
  moved on.
- Apple's and Material's guidance is written for native apps (points, dp). The patterns carry over to a web
  dashboard; the units do not.

**Looked for and not found**

- Research on back-office dashboards of small businesses used mainly on a phone. The evidence comes from websites,
  intranets and large desktop tools.
- A source on thumb reach or one-handed use in right-to-left interfaces.
- A named pattern for showing "who has it now" across hand-offs between a business and outside makers.
- Evidence on which digits (Eastern Arabic or Western) readers in Egypt prefer in work tools.
- Measured evidence for or against menus by role inside a signed-in application.

## 6. Register of the sources opened (all read 4 Dec 2026)

**W3C, Understanding WCAG 2.2** [C7]. Base address https://www.w3.org/WAI/WCAG22/Understanding/ followed by:
`target-size-minimum` (2.5.8), `reflow` (1.4.10), `status-messages` (4.1.3), `focus-not-obscured-minimum` (2.4.11),
`focus-visible` (2.4.7), `contrast-minimum` (1.4.3), `non-text-contrast` (1.4.11), `use-of-color` (1.4.1),
`resize-text` (1.4.4), `error-prevention-legal-financial-data` (3.3.4), `consistent-navigation` (3.2.3),
`consistent-identification` (3.2.4), `timing-adjustable` (2.2.1), `redundant-entry` (3.3.7), `language-of-parts`
(3.1.2), `dragging-movements` (2.5.7); and the pages for 3.3.1, 3.3.2 and 3.3.3. Also the quick reference,
https://www.w3.org/WAI/WCAG22/quickref/.

**Nielsen Norman Group (NN/g)** [C7]. Base address https://www.nngroup.com/articles/ followed by:

- Navigation and names: `hamburger-menus/`, `find-navigation-mobile-even-hamburger/`,
  `mobile-navigation-patterns/`, `menu-design/`, `audience-based-navigation/`, `flat-vs-deep-hierarchy/`,
  `chunking/`, `short-term-memory-and-web-usability/`, `category-names-suck/`, `3-ia-mistakes/`,
  `intranet-information-architecture-ia/`, `intranet-usability-guidelines/`, `search-visible-and-simple/`,
  `scoped-search/`
- First screen, lists, records: `dashboards-preattentive/`, `complex-application-design/`, `data-tables/`,
  `mobile-tables/`, `applying-filters/`, `progressive-disclosure/`, `bottom-sheet/`, `mobile-accordions/`,
  `accordions-complex-content/`, `in-page-links-content-navigation/`, `modal-nonmodal-dialog/`, `sticky-headers/`,
  `content-chrome-ratio/`
- Process and forms: `status-tracker-progress-update/`, `wizards/`, `web-form-design/`,
  `form-design-white-space/`, `form-design-placeholders/`, `errors-forms-design-guidelines/`,
  `4-principles-reduce-cognitive-load/`, `the-power-of-defaults/`, `top-10-application-design-mistakes/`, `slips/`,
  `confirmation-dialog/`, `indicators-validations-notifications/`
- Load, look, consistency: `ten-usability-heuristics/`, `usability-heuristics-complex-applications/`,
  `minimize-cognitive-load/`, `recognition-and-recall/`, `simplicity-vs-choice/`, `characteristics-minimalism/`,
  `customization/`, `vanguard-mobile-app/`, `visual-hierarchy-ux-definition/`, `principles-visual-design/`,
  `mobile-ux/`, `mobile-content/`, `defer-secondary-content-for-mobile/`, `design-systems-101/`,
  `design-systems-vs-style-guides/`, `content-design-systems/`, `asset-mapping/`, `design-system-enforcer/`
- States: `empty-state-interface-design/`, `skeleton-screens/`, `response-times-3-important-limits/`,
  `error-message-guidelines/`, `error-messages-scoring-rubric/`
- Arabic: `international-usability-details-differ/`, `f-shaped-pattern-reading-web-content/`
- Measuring: `3-click-rule/`, `interaction-cost-definition/`, `efficiency-vs-expectations/`, `pure-method/`,
  `how-to-conduct-a-heuristic-evaluation/`, `how-to-conduct-a-heuristic-evaluation/theory-heuristic-evaluations/`,
  `usability-problems-found-by-heuristic-evaluation/`, `ux-expert-reviews/`, `cognitive-walkthroughs/`,
  `task-analysis/`, `guerrilla-hci/`, `genai-ux-research-agenda/`, `usability-101-introduction-to-usability/`,
  `touch-target-size/`

**Apple, Human Interface Guidelines** [D]. Base address https://developer.apple.com/design/human-interface-guidelines/
followed by: `tab-bars`, `sidebars`, `right-to-left`, `sheets`, `layout`, `accessibility`, `buttons`, `alerts`,
`lists-and-tables`, `loading`, `feedback`, `undo-and-redo`, `entering-data`, `settings`, `searching`.

**Material Design 3 (Google)** [C7]. Base address https://m3.material.io/ followed by:
`components/navigation-bar/guidelines`, `components/navigation-rail/guidelines`, `components/bottom-sheets/specs`,
`components/snackbar/guidelines`, `components/snackbar/accessibility`, `foundations/layout/bidirectionality-rtl`,
`foundations/designing/structure`, `foundations/layout/grids-spacing/density`.

**GOV.UK Design System** [C7; Button from GitHub, alphagov/govuk-design-system]. Base address
https://design-system.service.gov.uk/ followed by: `components/task-list/`, `components/button/`,
`components/error-summary/`, `patterns/validation/`.

**GOV.UK Service Manual** [C7]. Base address https://www.gov.uk/service-manual/ followed by:
`design/services-for-government-users`, `design/introduction-designing-government-services`,
`design/writing-for-user-interfaces`, `service-standard/point-4-make-the-service-simple-to-use`.

**Shopify Polaris** [C7, GitHub: shopify/polaris-react-archive, folder `polaris.shopify.com/content/`]: Navigation,
Resource index layout, Index filters, Resource details layout, Contextual save bar, Empty state, Badge.

**PatternFly (Red Hat)** [C7, GitHub: patternfly/patternfly-org, folder
`packages/documentation-site/patternfly-docs/content/`]: Navigation, Dashboard, Primary-detail, Filters, Toolbar
and bulk selection, Table, Data list, Empty state, Status and severity, Progress stepper, Wizard, the content
guidance, `patterns/usage-and-behavior.md`.

**Atlassian Design System** [C7]. Base address https://atlassian.design/ followed by: `components/menu/usage`,
`components/side-navigation/usage`, `components/empty-state/usage`, `components/lozenge/usage`,
`components/form/usage`, `foundations/content/designing-messages`.

**Ant Design** [C7, GitHub: ant-design/ant-design, folder `docs/spec/`]: `research-navigation.en-US.md`,
`navigation.en-US.md`, `data-list.en-US.md`, `research-list.en-US.md`.

**MDN Web Docs (Mozilla)** [C7, GitHub: mdn/content]: the `<bdi>` element
(https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/bdi), the `dir` attribute, CSS logical
properties, `Intl.NumberFormat`, `Number.prototype.toLocaleString`, `Intl.Locale` numbering systems.

**Laws of UX (Jon Yablonski)** [C7]. Base address https://lawsofux.com/ followed by: `hicks-law`, `fittss-law`,
`teslers-law`, `choice-overload`. A summary of older research, not the research itself.
