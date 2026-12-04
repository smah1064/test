// The owner's page for the dashboard redesign: every word and the list of pictures.
// A shot is [kind, device, label, file]: kind before | after | state; device desk | m360; file under adminnew/.
const b = (pf, label, file) => ['before', pf, label, file];
const a = (pf, label, file) => ['after', pf, label, file];
const s = (pf, label, file) => ['state', pf, label, file];
const both = (kindFn, label, stem) => [kindFn('desk', label, stem + '.desk.ar.png'), kindFn('m360', label, stem + '.m360.ar.png')];
const BA = (dir, name, extra = {}) => [...both(b, extra.before || 'Today', `${dir}/${name}-before`), ...both(a, extra.after || 'Redesign', `${dir}/${name}-after`)];
const P = 'production/out', C = 'catalogue/out', M = 'money/out', O = 'orders/out', S = 'out2';

exports.eyebrow = 'ebda3.me · Dashboard redesign · 29 Nov 2026';
exports.lede = 'Approved by you on 29 Nov and sent to the main chat to build, in stages. Every screen of the admin panel, as it is live today and as it would be after the redesign, for each kind of user. The new screens are drawn on top of the real dashboard, so the data and the buttons in them are real. Nothing is built or changed yet: this is for you to approve, change or refuse.';

exports.shortChanges = [
  '<b>A menu in six groups</b> down the side, instead of 16 tabs in a row. On a phone, a bar at the bottom with the four screens used every day.',
  '<b>A "Today" screen for each kind of user</b> that opens on what needs them now. Operations sees no money; Finance sees only money; Catalogue sees only products and designs.',
  '<b>Lists first.</b> Every screen opens on its list and its one main button. Forms used once a month wait behind a "+" button.',
  '<b>Side panels instead of long pages.</b> An order, a job and a product each open beside the list, with their buttons always in reach.',
  '<b>One way of doing things on every screen:</b> the same search, filters, rows, messages with "undo", and questions before anything that cannot be taken back.',
  '<b>Built for the phone too:</b> no sideways scrolling, every button thumb-size, the main action kept on screen.',
];
exports.shortStays = [
  '<b>The look:</b> today\'s colours, fonts and button shapes. You preferred today\'s look on the customer site, so the dashboard keeps it.',
  '<b>Everything that works:</b> no button, step or safety check is removed. What you approved for payments, the wallet, shelves and "gather and ship" is used as the main chat built it.',
  '<b>Who may do what:</b> the four roles (Management, Operations, Finance, Catalogue) keep exactly their permissions.',
  '<b>Your wording rules:</b> «الإدارة», «العميل», «الموقع», «واتساب».',
];

exports.pages = [
  { id: 'today', group: 'Layout', name: 'Today (the opening screen)', about: 'The screen everyone lands on after signing in. Shown here for Management.',
    shots: [...both(b, 'Today: you land on the work queue', `${S}/layout-before`), ...both(a, 'Redesign: "Today" and the menu', `${S}/today-owner`), s('m360', '"More" opens the rest of the menu', `${S}/more-sheet.m360.ar.png`), s('desk', 'In English', `${S}/today-owner.desk.en.png`)],
    changes: ['Opens on <b>"needs you now"</b>: designs to review, new orders, items waiting to be made, orders ready to ship. Each card opens that list.', 'The <b>side menu</b> replaces the row of tabs: Today, Orders, Production tools, Catalogue, Money, Management and settings.', '<b>One search box</b> on every screen for orders, customers and products.', 'On a phone the tabs no longer fill the first screen: a <b>bottom bar</b> holds the four daily screens and "More".'],
    pretend: ['The search box is drawn but does not search yet.', '"Orders in the last 24 hours" and the three money figures are examples. The other numbers are read from the test copy.'] },
  { id: 'roles', group: 'Layout', name: 'Today, for each role', about: 'What Operations, Finance and Catalogue see when they sign in. Today all of them land on the same queue screen with fewer tabs.',
    shots: [...both(a, 'Operations: production work, no money', `${S}/today-operations`), ...both(a, 'Finance: money only', `${S}/today-finance`), ...both(a, 'Catalogue: products and designs only', `${S}/today-catalogue`)],
    changes: ['Each role opens on <b>its own work</b>, and its menu shows only the screens it may open.', '<b>Operations</b> never sees an amount. <b>Finance</b> sees payments, unpaid orders, costs and expenses. <b>Catalogue</b> sees what is missing on products and what waits for Management.'],
    pretend: ['These three screens are drawn by the mock-up, not by real team sign-ins.', '"6 of 20 shelves", the Finance figures and the Catalogue counts are examples.'] },

  { id: 'queue', group: 'Orders', name: 'Production', about: 'The work queue: what is being made, what waits, and the orders being gathered for shipping.',
    shots: [...BA(P, 'queue'), ...both(s, 'After pressing "done": where to put it, with undo', `${P}/queue-after-printed`), ...both(s, 'The packing list', `${P}/queue-after-packing`), s('desk', 'What Operations sees', `${P}/queue-after-operations.desk.ar.png`), ...both(s, 'With launch payments on: "waiting for payment" at the end', `${P}/queue-after-pay`), s('desk', 'In English', `${P}/queue-after.desk.en.png`)],
    changes: ['<b>Jobs being made are short rows</b> like the rest. Today each one is a large open card, so two jobs push everything else off the screen.', 'The counts at the top are <b>one line of chips</b>; each jumps to its list.', '<b>"Gather and ship"</b> shows complete orders in green with one ship button, and waiting orders in amber, side by side on a computer.', 'The shelves, the order progress on every row and the "put it on shelf N" message are the main chat\'s real ones, restyled.', '<b>"Waiting for payment"</b> moves to the end of this screen; its count stays at the top.'],
    pretend: ['Nothing is invented here. The states were made in the test copy with the page\'s own buttons.'] },
  { id: 'jobcard', group: 'Orders', name: 'A job\'s details and files', about: 'What opens when you press «التفاصيل والملفات» on a job.',
    shots: [...both(b, 'Today', `${P}/queue-before-open`), ...both(a, 'Redesign: a side panel', `${P}/queue-after-open`), ...both(s, 'The design, opened large', `${P}/queue-after-zoom`), s('desk', 'A job being made', `${P}/queue-after-open-making.desk.ar.png`), s('desk', 'Sending to a printing house', `${P}/queue-after-send.desk.ar.png`)],
    changes: ['Opens as a <b>side panel</b> (the whole screen on a phone) instead of unfolding inside the list.', 'The <b>design is large and can be enlarged</b>, on a phone too: tap once to open, again for double size.', 'Facts first, then the print files with the recommended one first, then the customer and address folded.', 'The job\'s buttons stay <b>fixed at the bottom</b>: «ابدأ» turns into «خلص» in the same place.'],
    pretend: [] },
  { id: 'review', group: 'Orders', name: 'Review', about: 'Designs waiting for the shop to check, and designs waiting for the customer.',
    shots: [...both(b, 'Today: the list', `${P}/review-before`), ...both(a, 'Redesign: the list', `${P}/review-after`), ...both(b, 'Today: an item open', `${P}/review-before-open`), ...both(a, 'Redesign: an item open', `${P}/review-after-open`), s('m360', 'Asking for changes', `${P}/review-after-changes.m360.ar.png`), s('desk', 'In English', `${P}/review-after-open.desk.en.png`)],
    changes: ['The list is split: <b>«مستنية مراجعتك»</b> first, then «مستنية العميل».', 'On a phone the open item fills the screen, the <b>automatic check comes first</b>, and «وافق على الطباعة» / «اطلب تعديلات» stay fixed at the bottom. Today they are below the proof.', 'On a computer the good side-by-side layout stays as it is.'],
    pretend: [] },
  { id: 'orders', group: 'Orders', name: 'All orders', about: 'Every order, with search and filters.',
    shots: [...BA(O, 'orders'), ...both(s, 'At launch: a line when payments need someone', `${O}/orders-after-payments`), s('desk', 'In English', `${O}/orders-after.desk.en.png`)],
    changes: ['<b>One toolbar:</b> search, filters and sort on one line, the status chips under it.', 'Calmer rows: the state and «افتح الطلب» sit together at the end of the row.', 'On a phone an order is a <b>short card</b>: a whole order and the start of the next fit on the first screen.', 'The notification settings card no longer sits above the list.'],
    pretend: ['The yellow payments line shows example numbers.'] },
  { id: 'order', group: 'Orders', name: 'One order', about: 'What opens when you press «افتح الطلب».',
    shots: [...both(b, 'Today: the box unfolds inside the list', `${O}/order-before-open`), a('desk', 'Redesign: a side panel', `${O}/order-after-open.desk.ar.png`), ['after', 'm360', 'Redesign: the whole panel', `${O}/order-after-open-whole.m360.ar.png`, true]],
    changes: ['The order opens in a <b>side panel</b>; the list stays where it was.', 'Inside is the dashboard\'s <b>own order box</b>: items, address, phone, steps, shipping, payment, cancel and team notes. Every real button works there.', 'Each part sits in its own card, in the order you read them.'],
    pretend: [] },
  { id: 'customers', group: 'Orders', name: 'Customer accounts', about: 'People who made an account on the site, with their wallet.',
    shots: [...BA(M, 'customers'), s('desk', 'Adding or correcting credit (Management only)', `${M}/customers-after-credit.desk.ar.png`), ...both(s, 'A number with no account', `${M}/customers-after-notfound`), s('desk', 'What Operations sees: no amounts', `${M}/customers-after-operations.desk.ar.png`), s('desk', 'In English', `${M}/customers-after.desk.en.png`)],
    changes: ['The title says what it is: <b>accounts</b>, not every customer. A number that has no account offers «دوّر عليه في كل الطلبات».', 'Each customer shows orders, total and the <b>wallet</b> with where each amount came from.', '«ضيف أو صحّح رصيد» is for Management only, with a reason required. It offers «زوّد الرصيد» / «نقّص الرصيد» instead of typing a minus sign, and shows the balance after saving.'],
    pretend: [] },

  { id: 'film', group: 'Production tools', name: 'DTF film', about: 'Putting several DTF jobs on one film.',
    shots: [...BA(P, 'film'), s('desk', 'A film built', `${P}/film-after-built.desk.ar.png`), s('desk', 'Nothing waiting', `${P}/film-after-empty.desk.ar.png`), s('desk', 'In English', `${P}/film-after.desk.en.png`)],
    changes: ['Same steps, in the shared look: what is waiting, one main button to build the film, then the files.'],
    pretend: ['Three T-shirts were switched to DTF in the test copy so the screen has something to show.'] },
  { id: 'houses', group: 'Production tools', name: 'Printing houses', about: 'The outside houses you send work to, and who prints what.',
    shots: [...BA(P, 'houses'), s('desk', 'Choosing a house for a whole group', `${P}/houses-after-group.desk.ar.png`), ...both(s, 'Single exceptions inside a group', `${P}/houses-after-exceptions`), s('desk', 'Adding a house', `${P}/houses-after-add.desk.ar.png`), s('desk', 'Deleting asks first', `${P}/houses-after-delete.desk.ar.png`), s('desk', 'In English', `${P}/houses-after.desk.en.png`)],
    changes: ['<b>One choice per product group</b> (11 groups) with single exceptions, instead of 119 dropdowns set one at a time.', 'The list of houses comes first; adding a house waits behind a button; deleting asks first.', 'The email note says what to do in plain words, with the technical names in one small line for whoever sets it up.'],
    pretend: ['Choosing by group is drawn only: the system keeps one choice per product today, so this part needs building.', 'A third house and 41 product choices were added to the test copy.'] },

  { id: 'products', group: 'Catalogue', name: 'Products', about: 'The list of everything on sale.',
    shots: [...BA(C, 'products'), ...both(s, '«محتاجة نظرة»: products missing something', `${C}/products-after-missing`), ...both(s, 'The row\'s "more" menu', `${C}/products-after-menu`), ...both(s, 'Pausing a product', `${C}/products-after-pause`), ...both(s, 'Paused, with undo', `${C}/products-after-paused`), ...both(s, 'What the Catalogue role sees', `${C}/products-catalogue-after`), s('desk', 'In English', `${C}/products-after.desk.en.png`)],
    changes: ['<b>One toolbar:</b> search, state, category chips and «+ منتج جديد».', 'One-line rows: picture, name, price, state, «تعديل», «إيقاف مؤقت» and "more". 50 at a time.', 'A <b>«محتاجة نظرة»</b> line finds products with no photo, no costs, or dimensions not yet checked by Management, in one tap.', '«وقف البيع» moves into "more", one tap further, because it is the heavier action.'],
    pretend: ['Sample costs, two paused and one stopped product, and a new «كاب أطفال» were added to the test copy.'] },
  { id: 'product-editor', group: 'Catalogue', name: 'Editing a product', about: 'Name, photos, prices, colours and sizes, stock and print settings.',
    shots: [...BA(C, 'product-editor'), ...both(s, 'Prices', `${C}/product-editor-after-prices`), ...both(s, 'Something not saved yet', `${C}/product-editor-after-unsaved`), ...both(s, 'Leaving without saving asks', `${C}/product-editor-after-leave`), ...both(s, 'Catalogue role: prices are locked', `${C}/product-editor-catalogue-after-prices`), ...both(s, 'Catalogue role: a change sent to Management', `${C}/product-editor-catalogue-after-sent`), s('desk', 'In English', `${C}/product-editor-after.desk.en.png`)],
    changes: ['<b>Six groups as chips that stay on screen</b>, one group shown at a time, instead of one very long page.', 'Photos sit under the name; the price box is near the top instead of far down the page.', 'Save per section, "not saved yet" and "undo" are kept; the <b>Save bar stays in view</b> while something is unsaved.', 'For Catalogue: prices show locked with one line saying why, and Save reads «ابعت للإدارة».'],
    pretend: [] },
  { id: 'library', group: 'Catalogue', name: 'Ready designs', about: 'The 700+ ready designs.',
    shots: [...BA(C, 'library'), ...both(s, 'Several picked', `${C}/library-after-picked`), ...both(s, 'Pausing them asks first', `${C}/library-after-ask`), ...both(s, 'Done, with undo', `${C}/library-after-done`), ...both(s, 'Removed designs can be brought back', `${C}/library-after-removed`), ...both(s, 'Adding a design', `${C}/library-after-add`), s('desk', 'Uploading a zip', `${C}/library-after-zip.desk.ar.png`), ...both(s, 'What the Catalogue role sees', `${C}/library-catalogue-after`), s('desk', 'In English', `${C}/library-after.desk.en.png`)],
    changes: ['A <b>gallery</b>: five designs a row on a computer, two on a phone, large enough to judge without opening each.', '50 at a time. Today the page draws all 700+ rows at once, about 120 screens long.', 'The add form and the zip upload wait behind their two buttons.', '<b>Pick several</b>, then pause, bring back or remove them together; it asks first and offers undo. «الممسوحة» is kept.'],
    pretend: ['Three removed designs were added to the test copy.'] },

  { id: 'accounts', group: 'Money', name: 'Accounts: profit and orders', about: 'What came in, what is still unpaid, and what was earned.',
    shots: [...BA(M, 'accounts'), s('desk', 'What Finance sees', `${M}/accounts-after-finance.desk.ar.png`), s('desk', 'In English', `${M}/accounts-after.desk.en.png`)],
    changes: ['Leads with <b>"paid this month"</b> and <b>"not paid yet"</b>.', 'Then one statement from sales down to net profit, in place of eight tiles.', 'Profit is marked <b>«تقريبي»</b> quietly while products have no costs, with a link to fill them in.', 'Refunds, cancelled orders and money <b>still to refund</b> each have their own line.'],
    pretend: [] },
  { id: 'prices', group: 'Money', name: 'Accounts: prices and costs', about: 'The selling price and the costs of every product.',
    shots: [...BA(M, 'accounts-prices'), s('desk', 'Two products changed, not saved yet', `${M}/accounts-prices-after-unsaved.desk.ar.png`), s('m360', 'A product opened on a phone', `${M}/accounts-prices-after-open-screen.m360.ar.png`), s('desk', 'What Finance sees', `${M}/accounts-prices-after-finance.desk.ar.png`)],
    changes: ['<b>One Save bar, always in view:</b> «منتجين لسه ما اتحفظوش», «تراجع», «حفظ».', 'Search and category chips; 50 rows, then "show more".', 'On a phone each product <b>opens into a small form</b>, so nothing scrolls sideways.'],
    pretend: ['The costs typed in the "not saved" pictures are examples.'] },
  { id: 'expenses', group: 'Money', name: 'Accounts: expenses', about: 'Rent, salaries, ads and other spending.',
    shots: [...BA(M, 'accounts-expenses'), s('m360', 'Adding an expense on a phone', `${M}/accounts-expenses-after-open.m360.ar.png`), s('desk', 'What Finance sees', `${M}/accounts-expenses-after-finance.desk.ar.png`)],
    changes: ['The list first, the month\'s total at the top, and a short form behind «+ مصروف».'],
    pretend: [] },
  { id: 'settings', group: 'Money', name: 'Accounts: delivery and payment settings', about: 'Delivery prices, your transfer details and how long an unpaid order is held.',
    shots: [...both(a, 'Redesign: one settings part', `${M}/accounts-settings-after`)],
    changes: ['Delivery prices and payment details move out of the overview into <b>one calm settings part</b>.', 'The warning before saving "free from 0" is kept.'],
    pretend: [] },
  { id: 'coupons', group: 'Money', name: 'Coupons', about: 'Discount codes.',
    shots: [...BA(M, 'coupons'), ...both(s, 'A new coupon: four boxes', `${M}/coupons-after-open`), s('desk', 'Limits and conditions, opened', `${M}/coupons-after-open-limits.desk.ar.png`), ...both(s, 'Deleting asks first', `${M}/coupons-after-delete`), s('desk', 'What Finance sees', `${M}/coupons-after-finance.desk.ar.png`), s('desk', 'In English', `${M}/coupons-after.desk.en.png`)],
    changes: ['The <b>list comes first</b>. «+ كوبون» opens a short form: code, type, value, Save.', 'The nine limits wait behind <b>«حدود وشروط»</b>.', 'Pausing and deleting ask first, naming the coupon and what happens to orders that used it.'],
    pretend: [] },

  { id: 'approvals', group: 'Management and settings', name: 'Approvals', about: 'Changes the team made that wait for Management, and each person\'s own requests.',
    shots: [...BA(M, 'approvals'), ...both(s, 'Nothing waiting', `${M}/approvals-after-empty`), ...both(s, 'A team member\'s «طلباتي»', `${M}/approvals-after-mine`), s('desk', 'In English', `${M}/approvals-after.desk.en.png`)],
    changes: ['Each request says <b>who asked, what changes, from what to what</b>, with approve and refuse beside it.', 'A team member sees the same screen as «طلباتي», with the state of each request.'],
    pretend: ['One request (a transfer more than 5% over) is an example. The others were made in the test copy.'] },
  { id: 'staff', group: 'Management and settings', name: 'Team and roles', about: 'Who can sign in, and what each role may see and do.',
    shots: [...BA(M, 'staff'), ...both(s, 'Editing a person', `${M}/staff-after-open`), s('desk', 'Adding a person', `${M}/staff-after-add.desk.ar.png`), s('desk', 'In English', `${M}/staff-after.desk.en.png`)],
    changes: ['The people first, each with their role and state.', '<b>Four cards say plainly what each role sees, does and may never do</b>, written from the system\'s own rules.', '«وقّفه» stays on the row; a new set-up link and removing a person move inside «تعديل».'],
    pretend: [] },
  { id: 'activity', group: 'Management and settings', name: 'Activity log', about: 'Who did what, and when.',
    shots: [...BA(M, 'activity'), ...both(s, 'Nothing found', `${M}/activity-after-empty`), s('desk', 'In English', `${M}/activity-after.desk.en.png`)],
    changes: ['Grouped by day, with a search and filters by person and kind.', 'Order numbers read correctly in Arabic (the «#» no longer jumps to the wrong side).'],
    pretend: [] },
  { id: 'rights', group: 'Management and settings', name: 'Rights requests', about: 'Requests from someone who says a design uses their work.',
    shots: [...BA(M, 'rights'), ...both(s, 'Nothing waiting', `${M}/rights-after-empty`), s('desk', 'What Operations sees', `${M}/rights-after-operations.desk.ar.png`), s('desk', 'In English', `${M}/rights-after.desk.en.png`)],
    changes: ['Open requests first, each with what is claimed, the design and the two answers.'],
    pretend: [] },
  { id: 'preview', group: 'Management and settings', name: 'Private preview', about: 'Who may see the site before it opens.',
    shots: [...BA(M, 'preview'), ...both(s, 'Nobody invited yet', `${M}/preview-after-empty`), s('desk', 'Opening the site asks first', `${M}/preview-after-ask.desk.ar.png`), s('desk', 'In English', `${M}/preview-after.desk.en.png`)],
    changes: ['The state of the site at the top, the invited people as a list, and «+ دعوة» as the one main button.'],
    pretend: [] },
  { id: 'backup', group: 'Management and settings', name: 'Backups', about: 'Copies of the shop\'s data.',
    shots: [...BA(M, 'backup'), ...both(s, 'No backup yet', `${M}/backup-after-empty`), s('desk', 'A backup being made', `${M}/backup-after-making.desk.ar.png`), s('desk', 'In English', `${M}/backup-after.desk.en.png`)],
    changes: ['When the last backup was made, one button to make one now, and the list of copies.', 'What is and is not inside a backup is said in plain words.'],
    pretend: ['The "backup being made, 42%" card is an example.'] },
];

exports.jobs = [
  ['Open the dashboard on a phone', 'The tabs and four counts fill the first screen', '"Needs you now" is the first screen; the daily screens are in a bar under the thumb'],
  ['Production: reach the first «خلص» button', 'Computer 995 px down · phone 1,906 px down', 'Computer 299 px · phone 340 px'],
  ['Production: the whole screen on a phone', '5,273 px (about 7 screens)', '2,852 px (about 4 screens)'],
  ['See a design large on a phone', 'One size, and no close button', 'Tap any picture; tap again for double size; ✕ to close'],
  ['Review on a phone: approve a design', 'The button is below the proof', 'Both answers stay fixed at the bottom of the screen'],
  ['Open an order', 'Its box unfolds inside the list and pushes the rows down', 'A side panel; the list stays in place'],
  ['Orders on a phone', 'The first order starts at the bottom of the first screen', 'A whole order and the start of the next on the first screen'],
  ['Change a selling price in Products', 'Price box 2,688 px down (4,047 on a phone)', '534 px down (575 on a phone); Save stays in view'],
  ['Add a product photo', '4 clicks; the button is 4,962 px down', '3 clicks; the button is on the first group'],
  ['Find products with no photo, no costs or unchecked dimensions', 'Not possible on one screen', 'One tap on «محتاجة نظرة»'],
  ['Look at a ready design', 'A 72 px picture; one click each to enlarge', 'About 208 px in the gallery, no click'],
  ['Say which house prints all 119 products', '119 dropdowns', '11 dropdowns, plus one for each exception'],
];

exports.decisions = [
  ['Is this the dashboard you want?', 'Go through the screens above. Tell me any screen you want changed, by its name.'],
  ['One name for the production screen: «الإنتاج» or «قائمة الشغل»?', 'You approved «الإنتاج» for the menu. Since then the main chat named the page «قائمة الشغل». The menu and the title should say the same.'],
  ['Jobs being made as short rows?', 'Today each job being made is a big open card showing its files at once. In the redesign it is a short row, and the files are one tap away in a side panel. This makes room for the rest of the queue.'],
  ['Where should "waiting for payment" live?', 'I put it at the end of Production, with its count at the top. The other choice: only in All orders and Today, since checking a transfer is money work, not production work.'],
  ['Printing houses by group, with exceptions?', 'One choice for each of the 11 product groups, and single products set apart when they differ. This part needs building; today the system keeps a choice per product.'],
  ['Delivery prices: who may change them?', 'Today Finance may propose a change that waits for your approval. The redesign shows them in a Management-only settings part. Keep the proposal for Finance, or Management only?'],
  ['Should Finance see customers\' wallets?', 'Today only Management sees them: Finance cannot open Customer accounts, and Operations sees no amounts. Finance confirms payments, so it may need the balances.'],
  ['Review: ask once more when the automatic check found problems?', 'If the check says «فيه مشاكل» and someone presses «وافق على الطباعة», should it ask "approve anyway?" first?'],
  ['After your answers: may I send it to the main chat to build?', 'It would go with every picture you approve, in stages: the layout first, then one group of screens at a time.'],
];

exports.choices = [
  '<b>«سجّل الشحن» opens the order\'s panel in place</b>, instead of jumping to All orders as it does today.',
  '<b>«وقف البيع» sits one tap further</b>, inside the row\'s "more" menu, because it is the heavier action. «إيقاف مؤقت» stays on the row.',
  '<b>One Save for all changed prices</b> in Accounts, instead of a Save on each row.',
  '<b>Lists come first.</b> Adding a coupon, a team member or an expense takes one more tap, because the form waits behind its button.',
  '<b>Pausing a coupon asks first.</b> The other way would be to pause at once and offer undo.',
  '<b>The "shipped: collected / due" tile is dropped</b> from Accounts, since "paid" and "not paid yet" now lead and cash on delivery goes at launch.',
  '<b>The job panel leaves out the payment line</b> and folds the customer\'s address, so the maker sees the design and the files first.',
  '<b>Ticking all 700+ ready designs still acts on all of them</b> after one question, as today. Removed designs can be brought back from «الممسوحة».',
  '<b>Number boxes show Arabic digits</b> on the Arabic page (٤٥٠), to match the rest of the screen.',
  '<b>Adding or taking off credit is two buttons</b>, «زوّد الرصيد» and «نقّص الرصيد», instead of typing a minus sign, which phone number pads do not have.',
];

exports.foundIntro = 'While drawing on the live dashboard I compared the main chat\'s new work with what you approved. These are differences, not part of the redesign. I have not sent them anywhere.';
exports.found = [
  '<b>Shelves and "gather and ship":</b> ten small differences from the pictures you approved. One is a real fault: a finished one-item order still says «قطعة واحدة: تتشحن أول ما تخلص» instead of «قطعة واحدة: جاهز».',
  '<b>Who confirms payments:</b> you decided "team members Management chooses". As built, everyone with the Finance role can record a payment.',
  '<b>Operations can read wallet balances.</b> The Customers screen sends Operations each customer\'s balance, although Operations should see no money.',
  '<b>The credit button is missing for about 30 seconds after signing in</b>, until the dashboard learns that payment in advance is on.',
  '<b>The activity log says «اتبعت للموافقة»</b> for a backup that Management itself started.',
  '<b>«٠ = التوصيل مجاني…»</b> reads as a dot, because an Arabic zero stands alone at the start of the line.',
  '<b>An empty queue still speaks formal Arabic:</b> «قائمة الطباعة فارغة / الطلبات الجديدة ستظهر هنا تلقائيًا».',
];

exports.notes = [
  '<b>"Before"</b> is the dashboard as it is live, including what the main chat built overnight (payments, wallet, shelves, the review fixes). Checked again at 12:41 pm Cairo before sending: All orders now loads a page at a time from the server, so that screen was redrawn on the new code; nothing else in the dashboard changed.',
  '<b>"After"</b> is the same screen with the redesign laid over it in a test copy. The data and the buttons are the real ones unless the box "not real in these pictures" says otherwise.',
  'The test copy holds 15 orders, mugs and T-shirts only, so name lists, books and embroidery jobs are not shown.',
  'The yellow and pink bars at the top of the "before" pictures come from the test copy\'s shared password. A personal sign-in does not show them.',
  'The roles\' own screens in Production, Products and Ready designs were drawn with real team sign-ins. The three "Today for each role" screens were not.',
  'Nothing here is live and nothing has been sent to the main chat.',
];
