// The owner's page for the admin panel review: head and styles from the review template, static body.
const fs = require('fs'); const path = require('path');
const tpl = fs.readFileSync(path.join(__dirname, '..', 'report', 'template.html'), 'utf8');
const head = tpl.slice(0, tpl.indexOf('</style>')).replace('<title>ebda3 Redesign Options</title>', '<title>ebda3 Admin Review</title>');
const css = `
.shots { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 440px), 1fr)); gap: 14px; align-items: start; }
.shot { margin: 0; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; background: var(--card); }
.shot img { display: block; width: 100%; height: auto; background: var(--stage); }
.shot.phone img { max-width: 360px; margin: 0 auto; }
.shot figcaption { padding: 10px 12px; font-size: 14px; color: var(--ink-2); border-top: 1px solid var(--line); }
.big { display: grid; gap: 14px; }
.big .group { gap: 6px; } .big .group h3 { font-size: 17px; } .big .group p { color: var(--ink-2); font-size: 15px; }
.big .group .fix { color: var(--ink); }
.keep { background: var(--card); border: 1px solid var(--line); border-radius: 12px; padding: 16px 16px 16px 36px; display: grid; gap: 8px; color: var(--ink-2); font-size: 15px; }
.keep b { color: var(--ink); font-weight: 600; }
</style>`;
const sev = (s) => `<span class="sev ${s}">${s}</span>`;
const high = [
  ['A1', 'One click marks an order "shipped", with no way back', 'In the print queue, each finished item has a button «تم الشحن». Pressing it on the last item marks the whole order shipped: it asks for no courier or tracking number, shows no question and no message, and nothing in the panel undoes it. The button carries the same words as the status label, so it reads like a state, not an action. By the code it also sends the customer the "on its way" email (email was off in the test copy, so that part was not seen).', 'Make the button open the courier and tracking boxes, or at least ask "ship without a tracking number?", and give the order a "not shipped yet" button.', 'Small to medium'],
  ['A2', 'In the prices table the Save button is off the screen', 'Accounts → «الأسعار والتكاليف»: each row\'s Save sits outside the visible card on a computer, and far to the side on a phone, with no sign that the table scrolls. A typed price stays in the box and looks saved; leaving the tab gives no warning. The page has 119 rows and no search.', 'Keep Save in view, show "N prices not saved yet" with one Save, and warn on leaving. The Products editor already does all three.', 'Small'],
  ['A3', 'One order is spread over three places, and the address disappears', 'The order row, the "customer page" in a new browser tab, and the queue\'s job card each hold part of it. The street address and the customer\'s checkout note are only in the job card, which has no search and drops the item once it is shipped. So for a shipped order no screen in the panel shows the address.', 'Put the address, phone, note, payment, coupon and the item lines at the top of the order\'s own box.', 'Medium'],
  ['A4', 'On a phone the 16 tabs take the first screen, on every tab', 'They wrap into six rows and are not fixed, so every visit starts with scrolling and each change of tab is a trip back to the top: the first "start printing" button is about two and a half screens down. Nothing separates the three daily tabs from set-up tabs such as backup or staff.', 'On phones, one row that stays on screen: Queue, Review, All orders and "More" for the other thirteen, grouped.', 'Medium'],
  ['A5', 'No screen says "this is what needs you now"', 'The opening screen shows four counts by print state; it does not show new, late or unpaid orders. The red badge on Review also counts designs that wait for the customer: it still showed 2 when nothing waited for the shop. The Orders tab opens with a card about notification settings above the search.', 'Replace the four cards with links that filter: new, waiting for your review, late, ready to ship (and "waiting for payment" at launch). Count only what waits for the shop.', 'Medium'],
];
const medium = [
  ['A6', 'Queue buttons answer with silence.', '"Start printing", "printed" and "shipped" show no message; the row vanishes and reappears elsewhere, off screen on a phone. Only "printing" has a way back.'],
  ['A7', 'Cancel and refund are asked in plain browser boxes.', 'A refund is typed without the order total in sight and is not repeated back before saving. A cancelled order still offers "shipped" and "delivered".'],
  ['A8', 'Buttons are under thumb size on phones almost everywhere.', 'Most are 33 px high (30 in English) and boxes 40, worst where neighbours do different things, such as save / shipped / delivered.'],
  ['A9', 'Orders on a phone: one and a half orders per screen.', 'Each order card is 457 px tall and the first one starts two screens down, under the notification card, the search and four rows of chips.'],
  ['A10', 'Review on a phone: the decision is two screens under the proof.', 'The approve button and the note box come after the picture, the print file and the size table; the automatic check\'s warning comes last too.'],
  ['A11', 'Accounts does not say what was paid.', '"Sales" counts every order placed, paid or not, and the money actually received this month appears nowhere. Profit shows in green while a line says 16 products have no costs yet.'],
  ['A12', 'Very long pages.', 'Ready designs draws all 717 rows at once (about 120 screens on a computer); products and printing houses list all 119 each, under forms that are used once a month.'],
  ['A13', 'On a phone a design cannot be enlarged in the queue or in Orders.', 'The big picture appears only under a mouse; on a phone "check it" means judging a thumbnail about 55 px wide. Read from the code and the pictures, not tried with a real finger.'],
  ['A14', 'The Customers tab holds only people with an account.', 'Typing a guest\'s phone number answers "no customers", with no hint that All orders finds the same number.'],
  ['A15', 'Tables in Accounts scroll sideways inside their card with no sign of it.', 'On a phone the profit column starts out of sight. The page itself never scrolls sideways, which is good.'],
  ['A16', 'Small grey text.', 'Most text is 13 px and the pale grey used for phone numbers, dates and governorates is hard to read.'],
];
const low = [
  ['A17', 'Mixed Arabic.', 'Formal lines sit among Egyptian ones («لا توجد طلبات بعد», «غير مفعّل»); the customer is «العميل» in most places and «الزبون» in Products; the site is «الموقع» in most places and «المتجر» in a few. Nothing says «محل».'],
  ['A18', 'The same action under different names.', '«تم الشحن» in the queue and «سجّل إنه اتشحن» in the order; «حذف» and «امسح»; Save sits in five different places.'],
  ['A19', 'Words meant for a developer.', '"ADMIN_PASSWORD", "BREVO_API_KEY", product codes beside every name.'],
  ['A20', 'Direction and digits.', 'The activity log shows "POD-1010#" with the # on the wrong side; digits are mixed on one screen.'],
  ['A21', 'English details.', 'State labels are capitalised unevenly ("Not Paid" beside "In review"); "Sign out" breaks onto two lines on a phone.'],
  ['A22', 'The coupon form shows everything at once.', 'Two boxes are needed, but nine more and eleven ticks come before Save, which is two screens down on a phone.'],
];
const faults = [
  ['A cancelled order shows a raw code.', 'Its status reads "Ship.Status.Cancelled" in both languages.'],
  ['The delivery prices card opens empty.', 'The three boxes are blank until another button is pressed, and Save then says "type a number (0 if none)", which invites typing 0.'],
  ['The "late" count includes a cancelled order.', ''],
  ['A cancelled order still offers save, shipped and delivered.', ''],
];
const jobs = [
  ['A new order, to shipped with tracking', '6 clicks, 3 boxes, 2 tabs', 'First "start" button 2.5 screens down', 'The one-click "shipped" button'],
  ['Review a design: approve, or send back with a note', '3 clicks (plus a note)', 'The decision is 2 screens below the proof', 'None'],
  ['Find an order and see its state', '2 clicks, 1 box', 'Search box 1 screen down', 'None'],
  ['See everything about one order', '5 clicks, 2 tabs and a new browser tab', 'Same', 'No address after shipping'],
  ['Change a price, in Products', '4 clicks, 2 boxes', 'Same', 'None'],
  ['Change a price, in Accounts', '3 clicks, then a very long page with no search', 'Save far to the side', 'Save out of sight'],
  ['Add a product photo', '4 clicks; it saves at once', 'Same', 'None'],
  ['Make a coupon', '2 clicks, 2 boxes; Save 1 screen down', 'Save 2.7 screens down', 'None'],
  ['"How much came in this month?"', '1 click', 'Numbers 1 screen down', 'No "paid" figure'],
];
const keep = [
  ['Express orders', 'a yellow strip with the due day, a label on the row, and they come first: the clearest "urgent" in the panel.'],
  ['Review on a computer', 'proof, checks, history and decision side by side, and sending back without a note is refused plainly.'],
  ['Orders search and filters', 'by number, phone or name, with counts and a clear "nothing found" line.'],
  ['No sideways page scroll at 360 px', 'on any of the 16 tabs, in either language.'],
  ['The product editor', 'a Save per section that wakes only when something changed, "not saved yet" and "undo".'],
  ['«وقف البيع»', 'a real dialog that says what happens and offers "pause instead": the model for cancel and refund.'],
  ['The order\'s timeline', 'five steps with times, and the line that says whether the customer will get an email.'],
];
const body = `
<div class="wrap">
  <header class="top">
    <span class="eyebrow">ebda3.me · Admin panel review · 28 Nov 2026</span>
    <h1>The dashboard: what slows you down, and what could go wrong</h1>
    <p class="lede">A reviewer filled a local copy of the shop with 15 orders in every state, then went through all 16 tabs and the six daily jobs, on a computer and on a 360 px phone, in Arabic and English. Nothing was touched on the live site and nothing has been changed: this is a list for you to choose from.</p>
  </header>

  <section class="sec">
    <div class="sec-head"><h2>The short version</h2></div>
    <div class="verdict">
      <p><strong>22 findings: 5 high, 11 medium, 6 low,</strong> plus four small faults. The panel works and several parts are good; the risks are a few one-click actions and things that sit out of sight.</p>
      <ul>
        <li><b>Make "shipped" a safe step.</b> One click in the queue marks a whole order shipped, with no tracking number, no question and no way back.</li>
        <li><b>Fix Save in the prices table.</b> It is off the screen, so a changed price looks saved and is not.</li>
        <li><b>Show a whole order in one place.</b> Today it is in three, and the address disappears once the order ships.</li>
        <li><b>Give the phone its screen back.</b> Sixteen tabs fill the first screen, and most buttons are smaller than a thumb.</li>
        <li><b>One line for "what needs you now", and one number for money actually paid.</b></li>
      </ul>
    </div>
  </section>

  <section class="sec">
    <div class="sec-head"><h2>The five that matter most</h2><p>Each with what is wrong, what it costs you, and the smallest fix that would do.</p></div>
    <div class="big">
      ${high.map((h) => `<div class="group"><h3>${h[0]} · ${h[1]} ${sev('high')}</h3><p>${h[2]}</p><p class="fix"><b>Fix:</b> ${h[3]} <span class="small">Effort: ${h[4].toLowerCase()}.</span></p></div>`).join('\n      ')}
    </div>
    <div class="shots">
      <figure class="shot"><img src="img/a1-shipped.webp" alt="Print queue rows with a «تم الشحن» button on each" width="1160" height="718" loading="lazy"><figcaption>A1. The queue: «تم الشحن» on every finished item. One click ships the whole order.</figcaption></figure>
      <figure class="shot"><img src="img/a2-prices.webp" alt="Prices table with no Save button in view" width="1366" height="800" loading="lazy"><figcaption>A2. The prices table on a computer: seven boxes per row and no Save in sight (it is cut off at the edge).</figcaption></figure>
      <figure class="shot"><img src="img/a5-first-screen.webp" alt="The dashboard's opening screen" width="1366" height="800" loading="lazy"><figcaption>A5. The opening screen: four counts by print state, nothing about new, late or unpaid orders.</figcaption></figure>
      <figure class="shot phone"><img src="img/a4-phone.webp" alt="The dashboard on a phone, tabs filling the screen" loading="lazy"><figcaption>A4. On a phone: the tabs take most of the first screen.</figcaption></figure>
    </div>
  </section>

  <section class="sec">
    <div class="sec-head"><h2>The daily jobs, counted</h2><p>How much work each job takes today, and where it can trip you.</p></div>
    <div class="scroller"><table>
      <thead><tr><th>Job</th><th>On a computer</th><th>On a phone</th><th>Trap</th></tr></thead>
      <tbody>${jobs.map((j) => `<tr><th class="who">${j[0]}</th><td>${j[1]}</td><td>${j[2]}</td><td>${j[3]}</td></tr>`).join('')}</tbody>
    </table></div>
  </section>

  <section class="sec">
    <div class="sec-head"><h2>The rest of the findings</h2></div>
    <div class="findings">
      <div class="group"><h3>Medium</h3><p class="small">11 findings</p><ol>${medium.map((m) => `<li><b>${m[1]}</b> ${m[2]} ${sev('medium')}</li>`).join('')}</ol></div>
      <div class="group"><h3>Low</h3><p class="small">6 findings</p><ol>${low.map((m) => `<li><b>${m[1]}</b> ${m[2]} ${sev('low')}</li>`).join('')}</ol></div>
      <div class="group"><h3>Small faults met on the way</h3><p class="small">Not design matters; none was in the QA chat's list</p><ol>${faults.map((m) => `<li><b>${m[0]}</b> ${m[1]}</li>`).join('')}</ol></div>
    </div>
  </section>

  <section class="sec">
    <div class="sec-head"><h2>What works well and should stay</h2></div>
    <ul class="keep">${keep.map((k) => `<li><b>${k[0]}:</b> ${k[1]}</li>`).join('')}</ul>
  </section>

  <section class="sec">
    <div class="sec-head"><h2>Decisions needed</h2><p>Answer by number in the chat.</p></div>
    <div class="decisions"><ol>
      <li><b>May I send these findings to the main chat?</b><span>All 22 and the four faults, or only the ones you choose. The dashboard's code is the main chat's to change, so I cannot fix these myself.</span></li>
      <li><b>Which come first?</b><span>My suggestion: A1 (safe "shipped") and A2 (Save in the prices table) at once, because both can cost money or a customer; then A3 and A5; then the phone layout (A4, A8, A9, A10).</span></li>
      <li><b>The mixed Arabic (A17) and your new wording rule.</b><span>The dashboard says «صاحب الموقع» in many places; the main chat already has your rule to say «الإدارة». Shall the same pass also settle «العميل» over «الزبون» and «الموقع» over «المتجر»?</span></li>
    </ol></div>
  </section>

  <section class="sec notes">
    <div class="sec-head"><h2>What was not tested</h2></div>
    <ul>
      <li>The dashboard with the launch payment switch on; your side of the payment cycle is drawn separately and is not built yet.</li>
      <li>Name lists, embroidery, books, photo sets and packs; real sending to printing houses, emails and WhatsApp; team roles and approvals with real content.</li>
      <li>A real phone: the phone here is an emulated 360 px screen, so finding A13 comes from the code and the pictures.</li>
      <li>Large numbers of orders (15 were used).</li>
      <li>The order previews in the pictures are product photos with a name laid over, not real customer designs, and two warning bars at the top come from the test copy's shared password.</li>
    </ul>
  </section>
</div>`;
fs.writeFileSync(path.join(__dirname, 'index.html'), head + css + '\n' + body + '\n');
console.log('index.html', (fs.statSync(path.join(__dirname, 'index.html')).size / 1024).toFixed(0) + ' KB');
