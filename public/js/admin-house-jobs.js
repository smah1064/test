/*
 * Admin → «عند المطابع والورش» / "At printers & workshops" (#tab-housejobs; Management's approved design, 30 Nov 2026).
 * Every job that went out from us to a printing house or a workshop: where it has got to, its agreed day, and whether
 * it is late. Our team moves each job by hand after talking to the place (sent → they have it → being made → ready →
 * back with us, then checked).
 *
 *  - The board: five count tiles (out, late or after the customer's day, not confirmed, ready to collect, back and
 *    waiting for the check; one line of five on a phone), the chips (with «العينة وصلت» when a sample photo waits for
 *    our check and «مستني عينة» when a job waits for its sample) and a search box; the jobs grouped by printer or
 *    workshop (the jobs whose customer's day is at risk first, then as the server sorts them, late first), each with
 *    its record (on time, days on average, made again this month, what we owe it: amounts only for those who see them)
 *    and its WhatsApp. A row: the design, the item, the order and the customer, how many, the five-step bar with its
 *    pill (red where the agreed day has passed), the red tag «بعد معاد العميل» / «فات معاد العميل» when the agreed day
 *    is later than the customer's delivery day (`deliverBy`) or that day has gone by (#123), the day it was sent, the
 *    agreed day (with «العميل لازم يستلم …» then), the cost (amounts only) and one action: a ready WhatsApp message
 *    (remind them / ask them), «شوف العينة» (its sample is here), «استلمناها», or «سليمة ✓» / «فيها مشكلة» once it is
 *    back with us.
 *  - The job (a row clicked): in the dashboard's shared side panel (.na-panel), over the board on a computer and full
 *    screen on a phone: who has it, the agreed day and how late, the order; «اللي حصل» (its story in Cairo time, who did
 *    what, the steps still to come in grey); the sample (photos read with the sign-in and opened large in the dashboard's
 *    viewer, add one with the camera, fine / a problem, «محتاج عينة» on or off); the money (amounts only); the steps by
 *    hand (those the server refuses while a needed sample isn't fine are off, with the reason; checking the sample is
 *    the main action then), the agreed day, a note, and the ready WhatsApp message. Only those with `production`
 *    change anything (and get the WhatsApp messages); the rest read it.
 *  - The menu's badge (#hj-count, in the page): the late jobs and those after the customer's day (the "late" tile).
 *  - A work plan's jobs (Management's design, 30 Nov 2026: an item split between printers and workshops by parts and
 *    steps): each part of each step out is its own row (`jobId`, `stage`), so two rows can share an item; a job is known
 *    by its key (keyOf: "<item>~s1:A", the item id alone for a whole item) for the rows, the open panel, focus and
 *    failures. Its tags say «المرحلة ١ من ٢: DTF (نقل حراري)» and, when the quantity is split, «دفعة أ: ٣ قطع»; every
 *    trip call carries ?job= (the sample photos too), its WhatsApp messages name the step and part, and once it is
 *    back «سليمة ✓» / «فيها مشكلة» check that job only (POST …/jobs/:jobId/check), never the item's status.
 *
 * Words: Management's (30 Nov): a printing house or workshop is «المطبعة / الورشة» (one in general: «المطبعة أو
 * الورشة»; a given one by its own name), never «المورد» / "supplier" (sellers of blanks and materials only).
 *
 * admin.js calls init({ api, ask, toast, can, access, go, refresh, remakeParts }) once (remakeParts: #337 Part B's pieces field,
 * «على حساب مين؟» and the charge line for «فيها مشكلة»), show({ auto }) when the tab opens and every
 * 15 s while it is open (count() while another screen is open: the badge), onLang(isOpen) on a language switch and
 * reset() on signing out. The server side: src/app.js («عند المطابع والورش»): GET /api/admin/house-jobs and the
 * /api/admin/items/:itemId/house-* routes (test/house-jobs.test.js). The pure helpers at the top need no page; the
 * views need POD only (test/admin-house-jobs.test.js).
 */
window.AdminHouseJobs = (() => {
  'use strict';

  // ==================== Pure helpers (no page, no POD) ====================
  const STEPS = ['sent', 'received', 'working', 'ready', 'back'];
  const CHIPS = ['all', 'late', 'sent', 'working', 'ready', 'back', 'sampleIn', 'sample'];
  /** Arabic-Indic and Persian digits as 0-9. */
  const latin = (s) => String(s == null ? '' : s)
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
  const houseOf = (j) => (j && j.house) || {};
  const isBack = (j) => houseOf(j).state === 'back';
  /** Where the job is: one of STEPS ('back' once it is back with us). */
  const stepOf = (j) => (isBack(j) ? 'back' : STEPS.includes(houseOf(j).step) && houseOf(j).step !== 'back' ? houseOf(j).step : 'sent');
  const stepIndex = (j) => STEPS.indexOf(stepOf(j));
  const isLate = (j) => !isBack(j) && Number(j && j.late) > 0;
  const isDayStr = (v) => /^\d{4}-\d{2}-\d{2}$/.test(String(v || ''));
  /**
   * The job against the day the customer must get the order (`deliverBy`; Management, #123): 'past' when that day has
   * gone and the job is still out, 'after' when the day agreed with the printer or workshop is later than it, '' when
   * it is fine (or back with us, or there is no customer's day).
   */
  function customerRisk(j, today) {
    const by = isDayStr(j && j.deliverBy) ? j.deliverBy : '';
    if (!by || isBack(j)) return '';
    if (isDayStr(today) && by < today) return 'past';
    const due = houseOf(j).due;
    return isDayStr(due) && due > by ? 'after' : '';
  }
  /** Red on the board and counted in the menu's badge: late for its agreed day, or the customer's day at risk. */
  const isHot = (j, today) => isLate(j) || Boolean(customerRisk(j, today));
  /** Its sample photo is here and waits for our check (fine or a problem): it's our turn, not the printer's. */
  const sampleIn = (j) => {
    const h = houseOf(j);
    return !isBack(j) && Boolean(h.needsSample) && Array.isArray(h.samples) && h.samples.length > 0 && !h.sample;
  };
  /** Does a chip show this job? (`today`: for the customer's day gone by.) */
  function chipHas(j, chip, today) {
    const st = stepOf(j);
    switch (chip) {
      case 'late': return isHot(j, today);
      case 'sent': return st === 'sent';
      case 'working': return st === 'received' || st === 'working';
      case 'ready': return st === 'ready';
      case 'back': return st === 'back' && !counting(j); // (to check: not while the storekeeper counts our blanks)
      case 'sampleIn': return sampleIn(j);
      case 'sample': return Boolean(j && j.waitsSample) && !isBack(j) && !sampleIn(j);
      default: return true;
    }
  }
  /** How many jobs each chip shows (and the tiles: out = all). */
  function countsOf(jobs, today) {
    const c = Object.fromEntries(CHIPS.map((k) => [k, 0]));
    for (const j of jobs || []) for (const k of CHIPS) if (chipHas(j, k, today)) c[k] += 1;
    return c;
  }
  /** Text as searched: lower case, Latin digits, Arabic letter forms folded, no tatweel or marks. */
  const fold = (s) => latin(s).toLowerCase()
    .replace(/[ً-ٰٟـ]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .replace(/\s+/g, ' ').trim();
  /**
   * The item's product codes (#136, «1001-02-02»): each line's when its colours or sizes differ (each code once), else
   * the item's own; [] when it has none.
   */
  function skusOf(j) {
    const lines = Array.isArray(j && j.skuLines) ? [...new Set(j.skuLines.map((l) => l && l.sku).filter(Boolean))] : [];
    return lines.length ? lines : j && j.sku ? [String(j.sku)] : [];
  }
  /** What a job is found by: its order number (with and without "POD-"), the place, the customer, the product, its codes. */
  function haystack(j) {
    const name = (j && j.productName) || {};
    const n = String((j && j.orderNumber) || '');
    return fold([n, n.replace(/^POD-/i, ''), houseOf(j).houseName, j && j.customer, typeof name === 'object' ? [name.en, name.ar].join(' ') : name, ...skusOf(j)].join(' | '));
  }
  /** The jobs a chip and a search show, in the server's order. */
  function filterJobs(jobs, chip = 'all', query = '', today = '') {
    const q = fold(query).replace(/^#/, '');
    const words = q ? q.split(' ').filter(Boolean) : [];
    return (jobs || []).filter((j) => chipHas(j, CHIPS.includes(chip) ? chip : 'all', today) && words.every((w) => haystack(j).includes(w)));
  }
  /** The board's order: the jobs whose customer's day is at risk first, the rest as the server sorts them (late first). */
  function orderJobs(jobs, today) {
    return (jobs || []).map((j, i) => [j, i]).sort((a, b) => (customerRisk(b[0], today) ? 1 : 0) - (customerRisk(a[0], today) ? 1 : 0) || a[1] - b[1]).map((x) => x[0]);
  }
  /**
   * The jobs by printer or workshop: [{ house, jobs }], in the order their first job comes (the server puts the late
   * ones first), a place with nothing listed left out. A job whose place is no longer in the list keeps its own name.
   */
  function groupJobs(jobs, houses) {
    const byId = new Map((houses || []).map((h) => [h.id, h]));
    const groups = new Map();
    for (const j of jobs || []) {
      const h = houseOf(j);
      const id = h.houseId || `name:${h.houseName || ''}`;
      if (!groups.has(id)) groups.set(id, { house: byId.get(h.houseId) || { id, name: h.houseName || '', whatsapp: null, out: 0, onTime: null, avgDays: null, redosMonth: 0, sentMonth: 0 }, jobs: [] });
      groups.get(id).jobs.push(j);
    }
    return [...groups.values()];
  }
  /** The five-step bar: 'done' up to where the job is, 'late' on the next one when the agreed day has passed, else 'todo'. */
  function barOf(j) {
    const at = stepIndex(j);
    return STEPS.map((s, i) => (i <= at ? 'done' : i === at + 1 && isLate(j) ? 'late' : 'todo'));
  }
  /** The pill's state: back, late, the sample here for our check, ready, waiting for the sample, or the step itself. */
  /** wh: count first (W-103, card 25): back with us, waiting for the storekeeper's count of our blanks. */
  const counting = (j) => Boolean(j && j.countWait) && isBack(j);
  /** Its «who» in this page's language. */
  const whoOf = (w) => (w && typeof w === 'object' ? w[lang()] || w.en || '' : w || '');
  function stateOf(j) {
    const st = stepOf(j);
    if (counting(j)) return 'backCount';
    if (st === 'back') return 'back';
    if (isLate(j)) return 'late';
    if (sampleIn(j)) return 'sampleIn';
    if (st === 'ready') return 'ready';
    if (j && j.waitsSample && st !== 'sent') return 'sample';
    return st;
  }
  // (Blue: our turn, as «جاهزة للاستلام».)
  const TONE = { late: 'red', sent: 'amber', sample: 'amber', sampleIn: 'blue', received: 'grey', working: 'grey', ready: 'blue', back: 'green', backCount: 'amber' };
  /** Whole days from one calendar day to another (YYYY-MM-DD). */
  const daysBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
  /** Days left until the agreed day (0 = today), or null (no day, passed, ready or back). */
  function leftDays(j, today) {
    const h = houseOf(j);
    if (!h.due || !today || isBack(j) || stepOf(j) === 'ready' || isLate(j)) return null;
    const d = daysBetween(today, h.due);
    return d >= 0 ? d : null;
  }
  /**
   * A row's one action: 'check' (back: fine / a problem), 'sample' (its sample photo is here: open it), 'collect',
   * 'ask' (late, or the customer's day at risk), 'remind' (not confirmed) or 'open'.
   */
  function rowAction(j, { work = false, wa = false, today = '' } = {}) {
    const st = stepOf(j);
    if (!work) return 'open';
    if (counting(j)) return 'open';
    if (st === 'back') return 'check';
    if (sampleIn(j)) return 'sample';
    // (Collecting is refused while a needed sample isn't fine.)
    if (st === 'ready') return j.waitsSample ? 'open' : 'collect';
    if (isHot(j, today)) return wa ? 'ask' : 'open';
    if (st === 'sent') return wa ? 'remind' : 'open';
    return 'open';
  }
  /** The steps that can still be marked by hand: the later ones while it is out ('back' = «استلمناها»). */
  function nextSteps(j) {
    if (isBack(j)) return [];
    return STEPS.slice(stepIndex(j) + 1);
  }
  /** The steps still to come, for the story's grey lines ('checked' after back). */
  function futureSteps(j) {
    if (isBack(j)) return ['checked'];
    return [...STEPS.slice(stepIndex(j) + 1), 'checked'].filter((s) => s !== 'sent');
  }
  /** A step marked by hand that the server refuses while a needed sample isn't fine yet. */
  const needsSampleFirst = (j, step) => Boolean(j && j.waitsSample && ['working', 'ready', 'back'].includes(step));
  /** The colour of the "on time" pill: green from 85%, amber from 60%, red below; '' when there's no record. */
  const onTimeTone = (p) => (p == null || !Number.isFinite(Number(p)) ? '' : p >= 85 ? 'green' : p >= 60 ? 'amber' : 'red');
  /** wa.me with the text already typed ('' without a number). */
  const waLink = (digits, text) => {
    const d = latin(digits).replace(/\D/g, '');
    return d ? `https://wa.me/${d}${text ? `?text=${encodeURIComponent(String(text))}` : ''}` : '';
  };
  /** Which form a counted word takes ('one', 'two', 'few' 3–10, 'many' 11 and up and fractions). */
  const pluralForm = (n) => (n === 1 ? 'one' : n === 2 ? 'two' : Number.isInteger(n) && n % 100 >= 3 && n % 100 <= 10 ? 'few' : 'many');
  /** The calendar day of a moment in Cairo (YYYY-MM-DD). */
  function cairoDay(iso) {
    const d = new Date(iso);
    if (!iso || Number.isNaN(d.getTime())) return '';
    try { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); } catch (e) { return d.toISOString().slice(0, 10); }
  }
  /** A calendar day in words: "Saturday 28 November" / «السبت ٢٨ نوفمبر». */
  function dayText(ymd, lang = 'ar') {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(ymd || ''))) return '';
    try {
      return new Date(`${ymd}T12:00:00Z`).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace('،', '');
    } catch (e) { return ymd; }
  }
  /** The time of a moment in Cairo: "10:15" / «١٠:١٥ ص». */
  function timeText(iso, lang = 'ar') {
    const d = new Date(iso);
    if (!iso || Number.isNaN(d.getTime())) return '';
    try { return d.toLocaleTimeString(lang === 'ar' ? 'ar-EG' : 'en-GB', { hourCycle: 'h12', timeZone: 'Africa/Cairo', hour: 'numeric', minute: '2-digit' }); } catch (e) { return ''; }
  }
  /** A moment in Cairo time with its day: «الأحد ٢٢ نوفمبر ١١:٤٠ ص» / "Sunday 22 November 11:40". */
  const whenText = (iso, lang = 'ar') => [dayText(cairoDay(iso), lang), timeText(iso, lang)].filter(Boolean).join(' ');
  // A job of a work plan (Management, 30 Nov 2026): one part of one step of an item split between printers and
  // workshops. It comes with `jobId` ("s1:A") and `stage`; two jobs can share an item, so a job on this screen is known
  // by its key, never by its item alone.
  /** A job's key on this screen: "<item>~<job>" for a plan's job, the item id alone for a whole item. */
  const keyOf = (j) => (!j ? '' : j.jobId ? `${j.itemId}~${j.jobId}` : String(j.itemId || ''));
  /** One of a work plan's jobs (not a whole item). */
  const isPlanned = (j) => Boolean(j && j.jobId);
  /** What a planned job's calls carry: "?job=s1%3AA" ('' for a whole item). */
  const jobQuery = (j) => (isPlanned(j) ? `?job=${encodeURIComponent(j.jobId)}` : '');
  const PART_IDS = 'ABCDEFGHIJ'.split('');
  const AR_PARTS = 'أبجدهوزحطي'.split('');
  /** A part's letter in the page's language: «أ، ب، ج…» in Arabic, A, B, C… in English. */
  const partLetter = (id, lang = 'ar') => (lang === 'ar' ? AR_PARTS[PART_IDS.indexOf(id)] || String(id || '') : String(id || ''));
  /** A sample photo's address: the job's (?job=) for a plan's job; `at` (the photo's time) keeps a later trip's photo 1 apart from an earlier one's. */
  function sampleUrl(j, x) {
    const q = [isPlanned(j) ? `job=${encodeURIComponent(j.jobId)}` : '', x && x.at ? `v=${encodeURIComponent(x.at)}` : ''].filter(Boolean).join('&');
    return `/api/admin/items/${encodeURIComponent(j.itemId)}/house-sample/${x.n}${q ? `?${q}` : ''}`;
  }
  const helpers = { STEPS, CHIPS, latin, stepOf, stepIndex, isLate, customerRisk, isHot, sampleIn, chipHas, countsOf, fold, filterJobs, orderJobs, groupJobs, barOf, stateOf, TONE, daysBetween, leftDays, rowAction, nextSteps, futureSteps, needsSampleFirst, onTimeTone, waLink, pluralForm, cairoDay, dayText, timeText, whenText, keyOf, isPlanned, jobQuery, partLetter, sampleUrl, skusOf };

  // ==================== Words and pieces of the page (POD, no DOM) ====================
  const P = () => window.POD;
  const t = (k, p) => P().t(k, p);
  const esc = (s) => P().esc(s == null ? '' : s);
  const SEP = () => P().sep();
  const num = (n) => P().num(n);
  const lang = () => P().lang;
  const plural = (base, n, params) => t(`${base}.${pluralForm(n)}`, { ...params, n: num(n) });
  /** The order as the rest of the dashboard writes it ("POD-1048"), kept in its own direction inside the other one. */
  const orderRef = (n) => (n ? `⁦${n}⁩` : '');
  /** The item in words: its product, colour and size (one line of them), as the dashboard writes an item elsewhere. */
  function itemWords(j) {
    const lines = Array.isArray(j.quantities) ? j.quantities.filter((l) => l && Number(l.qty) > 0) : [];
    const one = lines.length <= 1;
    // (One line: its own colour and size, e.g. a work plan's part of 2 L out of an order of M and L.)
    const line = lines.length === 1 ? lines[0] : {};
    const color = line.color && line.color.name ? line.color : j.color;
    const size = line.size && line.size.label ? line.size : j.size;
    return [P().tr(j.productName), one && color ? P().tr(color.name) : '', one && size ? P().tr(size.label) : ''].filter(Boolean).join(SEP());
  }
  /** The item's codes as small grey chips (Latin digits, left to right), or ''. */
  function skuHtml(j) {
    const list = skusOf(j);
    return list.length ? `<span class="hj-skus" data-hj-sku>${list.map((c) => `<bdi class="na-sku" dir="ltr">${esc(c)}</bdi>`).join(' ')}</span>` : '';
  }
  /**
   * How many: «قطعة واحدة / قطعتين / ٣ قطع / ١٢ قطعة»; packs as the server words them, packs and copies together
   * («٣ باكوهات (٣٠٠ نسخة)», #118, Management's OK of 1 Dec), else in copies («٢٠٠ نسخة»), as the dashboard counts them.
   */
  function qtyWords(j) {
    if (j && j.packText && (j.packText.ar || j.packText.en)) return P().tr(j.packText);
    const lines = Array.isArray(j.quantities) ? j.quantities.filter((l) => l && Number(l.qty) > 0) : [];
    const copies = P().packCopies ? P().packCopies(lines) : null;
    if (copies != null && P().plural) return P().plural(P().packWord ? P().packWord(lines) : 'qty.copies', copies);
    return plural('hj.pieces', Math.max(1, Number(j.pieces) || 1));
  }
  /** The quantity column: packs' two halves each kept on one line, «٣ باكوهات» / «(٣٠٠ نسخة)» (#118). */
  function qtyCell(j) {
    const parts = esc(qtyWords(j)).split(/ (?=\()/);
    return parts.length > 1 ? parts.map((x) => `<span class="hj-nw">${x}</span>`).join(' ') : parts[0];
  }
  const lateWords = (n) => plural('hj.late', n);
  const leftWords = (d) => (d === 0 ? t('hj.left.zero') : plural('hj.left', d));
  /** The pill's words: «متأخر يومين», «شغالين عليها، باقي يومين», «جاهز للاستلام»… */
  function stateWords(j, today) {
    const s = stateOf(j);
    if (s === 'late') return lateWords(Number(j.late));
    const words = t(`hj.st.${s}`);
    const left = s === 'received' || s === 'working' ? leftDays(j, today) : null;
    return left == null ? words : t('hj.withLeft', { state: words, left: leftWords(left) });
  }
  const pill = (tone, text, attrs = '') => `<span class="na-tag hj-tag ${tone}"${attrs}>${esc(text)}</span>`;
  /** The day it was sent: «النهارده ١٠:١٥ ص» today, else its day «الأحد ٢٢ نوفمبر». */
  function sentWords(iso, today) {
    if (!iso) return '';
    return cairoDay(iso) === today ? t('hj.todayAt', { time: timeText(iso, lang()) }) : dayText(cairoDay(iso), lang());
  }
  const placeName = (j, house) => (house && house.name) || houseOf(j).houseName || '';
  /** A plan's job: «المرحلة ١ من ٢: DTF (نقل حراري)» / "Step 1 of 2: DTF transfer" ('' for a whole item). */
  function stageWords(j) {
    const s = isPlanned(j) && j.stage;
    if (!s) return '';
    const meth = (x) => P().tr(x.name) || String(x.process || '').toUpperCase();
    // (#373: steps in a row done there: one row, «المرحلتين ١ و٢ من ٢: DTG ثم تطريز».)
    if (Array.isArray(s.with) && s.with.length) {
      const all = [s, ...s.with];
      const methods = all.map(meth).join(t('hj.then'));
      if (all.length === 2) return t('hj.stageTwo', { a: num(Number(s.n) || 1), b: num(Number(s.with[0].n) || 2), of: num(Number(s.of) || 1), methods });
      const ns = all.map((x) => num(Number(x.n) || 1));
      return t('hj.stageMany', { list: `${ns.slice(0, -1).join(lang() === 'ar' ? ' و' : ', ')}${lang() === 'ar' ? ' و' : ' and '}${ns[ns.length - 1]}`, of: num(Number(s.of) || 1), methods });
    }
    return t('hj.stage', { n: num(Number(s.n) || 1), of: num(Number(s.of) || 1), method: meth(s) });
  }
  /** Its part, when the quantity is split: «دفعة أ: ٣ قطع» / "Part A: 3 pieces" ('' otherwise). */
  function partWords(j) {
    const s = isPlanned(j) && j.stage;
    if (!s || !(Number(s.parts) > 1)) return '';
    return t('hj.part', { part: partLetter(s.part, lang()), qty: qtyWords(j) });
  }
  /** The stage and part as tags (a row, the job's head); '' for a whole item. */
  function stageTags(j) {
    if (!isPlanned(j) || !j.stage) return '';
    const part = partWords(j);
    return `<span class="hj-stage" data-hj-stage>${pill('plan', stageWords(j), ' data-hj-stage-n')}${part ? pill('plan', part, ' data-hj-part') : ''}</span>`;
  }
  /** What the WhatsApp messages add for a plan's job: «، المرحلة ١ من ٢: DTF (نقل حراري)، دفعة أ» ('' for a whole item). */
  function waJob(j) {
    const s = isPlanned(j) && j.stage;
    if (!s) return '';
    return t('hj.waJob', { stage: t('hj.waStage', { n: num(Number(s.n) || 1), of: num(Number(s.of) || 1), method: P().tr(s.name) || String(s.process || '').toUpperCase() }), part: Number(s.parts) > 1 ? t('hj.waPart', { part: partLetter(s.part, lang()) }) : '' });
  }
  /** A ready WhatsApp message to the printer or workshop (by its own name): 'ask', 'remind' or 'sampleBad'. */
  function waText(kind, j, house, extra = {}) {
    const h = houseOf(j);
    const base = { house: placeName(j, house), n: orderRef(j.orderNumber), item: itemWords(j), qty: qtyWords(j), job: waJob(j), date: dayText(cairoDay(h.at), lang()), due: dayText(h.due, lang()) };
    if (kind === 'sampleBad') return t('hj.waMsg.sampleBad', { ...base, why: extra.why || (h.sample && h.sample.note) || '' });
    return t(`hj.waMsg.${kind === 'remind' ? 'remind' : 'ask'}${h.due ? '' : 'NoDue'}`, base);
  }
  /** Who did it ("owner" is the emergency sign-in's id). */
  const whoName = (by) => (!by ? '' : by === 'owner' ? t('me.emergencyName') : by === 'system' ? t('ord.bySystem') : String(by));
  const money = (n) => P().money(Math.round((Number(n) || 0) * 100) / 100);

  const ICONS = {
    box: '<path d="M21 8l-9-5-9 5 9 5 9-5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
    x: '<path d="M18 6L6 18M6 6l12 12"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    camera: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  };
  const I = (n) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[n] || ''}</svg>`;

  /** The five-step bar. */
  function barHtml(j) {
    const bar = barOf(j);
    const at = stepIndex(j);
    return `<span class="hj-bar" role="img" aria-label="${esc(t('hj.barAria', { n: num(at + 1), step: t(`hj.step.${STEPS[at]}`) }))}">${bar.map((s) => `<i class="${s}"></i>`).join('')}</span>`;
  }
  function statePill(j, today) {
    const s = stateOf(j);
    return pill(TONE[s], stateWords(j, today), ` data-hj-state="${s}"`);
  }
  /** The customer's day at risk: the red tag «بعد معاد العميل» / «فات معاد العميل» ('' when it is fine). */
  function customerTag(j, today) {
    const risk = customerRisk(j, today);
    return risk ? pill('red', t(`hj.cust.${risk}`), ` data-hj-cust="${risk}"`) : '';
  }
  /** «العميل لازم يستلم الخميس ٣ ديسمبر» (or «كان لازم…» once gone by), '' when the customer's day is not at risk. */
  function customerDayWords(j, today) {
    const risk = customerRisk(j, today);
    return risk ? t(risk === 'past' ? 'hj.custDayPast' : 'hj.custDay', { day: dayText(j.deliverBy, lang()) }) : '';
  }
  function tilesHtml(c) {
    const tiles = [['out', 'all', c.all, ''], ['late', 'late', c.late, 'red'], ['sent', 'sent', c.sent, 'amber'], ['ready', 'ready', c.ready, 'blue'], ['back', 'back', c.back, 'green']];
    // (A phone: one line of five, each with its short name.)
    return tiles.map(([k, chip, n, tone]) => `<button type="button" class="hj-tile${tone ? ` ${tone}` : ''}${k === 'late' && n ? ' hot' : ''}" data-hj-chip="${chip}" data-hj-tile="${k}"><b>${esc(num(n))}</b><span class="hj-tile-l">${esc(t(`hj.tile.${k}`))}</span><span class="hj-tile-s">${esc(t(`hj.tileShort.${k}`))}</span></button>`).join('');
  }
  function chipsHtml(c, on) {
    return CHIPS.filter((k) => !['sample', 'sampleIn'].includes(k) || c[k] > 0)
      .map((k) => `<button type="button" class="na-chip${on === k ? ' on' : ''}" data-hj-chip="${k}" aria-pressed="${on === k}">${esc(t(`hj.chip.${k}`))}${k === 'all' ? '' : ` <span class="hj-n">(${esc(num(c[k]))})</span>`}</button>`).join('');
  }
  /** wh: count first (W-103, c06b): «مستنية {who} يعِدّ خاماتنا السادة» while it waits; the count's gap once counted. */
  function countLines(j) {
    const wait = counting(j) ? `<small class="hj-countwait" data-hj-countwait>${esc(t('hj.waitsCount', { who: whoOf(j.countWait.who) }))}</small>` : '';
    const g = j && j.countGap;
    const gap = g && isBack(j) && !counting(j) ? `<small class="hj-countgap" data-hj-countgap>${esc(t(g.charged ? 'hj.countGap' : 'hj.countGapOnly', { spoiled: num(g.spoiled || 0), missing: num(g.missing || 0), house: whoOf(g.house) }))}</small>` : '';
    return wait + gap;
  }
  /** One job's row. ctx: { today, work (production), money (show the cost column), wa (the place's number), house }. */
  function rowHtml(j, ctx = {}) {
    const h = houseOf(j);
    const late = isLate(j);
    const risk = customerRisk(j, ctx.today);
    const act = rowAction(j, { work: ctx.work, wa: Boolean(ctx.wa), today: ctx.today });
    // (Its key: two jobs of one item's work plan are two rows.)
    const id = esc(keyOf(j));
    let action;
    // A cancelled order's job still out (#120): call them off and collect; «استلمناها» takes it off the board.
    if (j.cancelled) action = `<button type="button" class="btn btn-sm btn-primary" data-hj-act="back" data-hj-id="${id}">${esc(t('hj.a.collected'))}</button>`;
    else if (act === 'check') action = `<button type="button" class="btn btn-sm" data-hj-act="ok" data-hj-id="${id}">${esc(t('hj.a.ok'))}</button><button type="button" class="btn btn-sm" data-hj-act="bad" data-hj-id="${id}">${esc(t('hj.a.bad'))}</button>`;
    else if (act === 'sample') action = `<button type="button" class="btn btn-sm btn-primary" data-hj-see="${id}">${esc(t('hj.a.see'))}</button>`;
    else if (act === 'collect') action = `<button type="button" class="btn btn-sm btn-primary" data-hj-act="back" data-hj-id="${id}">${esc(t('hj.a.collected'))}</button>`;
    else if (act === 'ask' || act === 'remind') action = `<a class="btn btn-sm hj-wa" href="${esc(waLink(ctx.wa, waText(act, j, ctx.house)))}" target="_blank" rel="noopener" data-hj-wa="${act}">${esc(t(`hj.a.${act}`))}</a>`;
    else action = `<button type="button" class="btn btn-sm" data-hj-open="${id}">${esc(t('hj.a.open'))}</button>`;
    const cost = ctx.money ? `<span class="hj-c hj-cost" data-hj-cost><small class="hj-lbl">${esc(t('hj.col.cost'))}</small>${j.cost && j.cost.priced !== false ? esc(money(j.cost.amount)) : `<span class="muted">${esc(t('hj.noPrice'))}</span>`}</span>` : '';
    const who = [t('hj.order', { n: orderRef(j.orderNumber) }), j.customer || ''].filter(Boolean);
    const custDay = customerDayWords(j, ctx.today);
    return `<div class="hj-row${late || risk ? ' is-late' : ''}${ctx.open ? ' is-open' : ''}${isPlanned(j) ? ' is-planned' : ''}" data-hj-row="${id}" data-hj-at="${stepOf(j)}"${isPlanned(j) ? ` data-hj-job="${esc(j.jobId)}"` : ''}>
      <span class="hj-c hj-job">
        <span class="hj-thumb">${j.preview ? `<img src="${esc(j.preview)}" alt="" loading="lazy">` : I('box')}</span>
        <span class="hj-what"><button type="button" class="hj-name" data-hj-open="${id}"><bdi dir="auto">${esc(itemWords(j))}</bdi></button>${skuHtml(j)}
        <small class="hj-ord">${who.map((w, i) => (i ? `<bdi dir="auto">${esc(w)}</bdi>` : esc(w))).join(esc(SEP()))}</small>${stageTags(j)}${countLines(j)}</span>
      </span>
      <span class="hj-c hj-qty">${qtyCell(j)}${j.remake ? ` ${pill('amber', t('hj.remake'), ' data-hj-remake')}` : ''}</span>
      <span class="hj-c hj-step">${barHtml(j)}${j.cancelled ? pill('late', t('hj.cancelled'), ' data-hj-cancelled') : `${statePill(j, ctx.today)}${customerTag(j, ctx.today)}`}</span>
      <span class="hj-c hj-sent"><small class="hj-lbl">${esc(t('hj.col.sent'))}</small>${esc(sentWords(h.at, ctx.today))}</span>
      <span class="hj-c hj-due${late || risk === 'after' ? ' late' : ''}"><small class="hj-lbl">${esc(t('hj.col.due'))}</small>${h.due ? esc(dayText(h.due, lang())) : `<span class="muted">${esc(t('hj.noDue'))}</span>`}${custDay ? `<small class="hj-custday" data-hj-custday>${esc(custDay)}</small>` : ''}</span>
      ${cost}
      <span class="hj-c hj-act">${action}</span>
    </div>`;
  }
  /** A printer's or workshop's card: its header (record, WhatsApp) and its jobs. ctx: rowHtml's, plus { open }. */
  function groupHtml(g, ctx = {}) {
    const h = g.house;
    const tone = onTimeTone(h.onTime);
    const pills = [
      tone ? pill(tone, t('hj.onTime', { p: num(h.onTime) }), ` title="${esc(t('hj.onTimeHint'))}" data-hj-ontime`) : '',
      // (Under a day: said in words; «متوسط ٠ يوم» read as a dot.)
      h.avgDays != null ? pill('grey', Number(h.avgDays) < 1 ? t('hj.avgUnder') : plural('hj.avg', Number(h.avgDays)), ' data-hj-avg') : '',
      Number(h.redosMonth) > 0 ? pill('red', t('hj.redos', { r: num(h.redosMonth), s: num(Math.max(h.sentMonth || 0, h.redosMonth)) }), ' data-hj-redos') : '',
      Number(h.owed) > 0 ? pill('amber', t('hj.owed', { amount: money(h.owed) }), ' data-hj-owed') : '',
    ].filter(Boolean).join('');
    const wa = h.whatsapp ? `<a class="btn btn-sm hj-wa" href="${esc(waLink(h.whatsapp))}" target="_blank" rel="noopener" data-hj-house-wa>${esc(t('hj.wa'))}</a>` : '';
    const out = Number(h.out) || g.jobs.length;
    const head = `<div class="hj-ghead">
        <h2 class="hj-gname"><bdi dir="auto">${esc(h.name)}</bdi></h2>
        <span class="hj-gmeta">${h.notes ? `<bdi dir="auto" class="hj-gnotes">${esc(h.notes)}</bdi>${esc(SEP())}` : ''}${esc(plural('hj.out', out))}</span>
        <span class="hj-gpills">${pills}${wa}</span>
      </div>`;
    const cols = `<div class="hj-row hj-cols" aria-hidden="true"><span>${esc(t('hj.col.job'))}</span><span>${esc(t('hj.col.qty'))}</span><span>${esc(t('hj.col.step'))}</span><span>${esc(t('hj.col.sent'))}</span><span>${esc(t('hj.col.due'))}</span>${ctx.money ? `<span>${esc(t('hj.col.cost'))}</span>` : ''}<span></span></div>`;
    const rows = g.jobs.map((j) => rowHtml(j, { ...ctx, wa: h.whatsapp, house: h, open: Boolean(ctx.open) && ctx.open === keyOf(j) })).join('');
    return `<section class="hj-group${ctx.money ? ' with-cost' : ''}" data-hj-house="${esc(h.id)}">${head}<div class="hj-rows">${cols}${rows}</div></section>`;
  }

  /** One line of the job's story. */
  function logWords(l, j, house) {
    const name = placeName(j, house);
    switch (l.kind) {
      case 'sent': case 'resent': {
        let s = t(`hj.log.${l.kind}`, { house: name, channel: t(`hj.ch.${l.channel === 'email' ? 'email' : 'whatsapp'}`) });
        if (Array.isArray(l.files) && l.files.length) s = t('hj.log.files', { text: s, files: l.files.join(lang() === 'ar' ? ' + ' : ' + ') });
        if (l.due) s = t('hj.log.withDue', { text: s, day: dayText(l.due, lang()) });
        if (l.needsSample) s = t('hj.log.withSample', { text: s });
        return s;
      }
      case 'step': return t(`hj.log.step.${STEPS.includes(l.step) && l.step !== 'sent' ? l.step : 'received'}`, { house: name });
      case 'due': return l.was ? t('hj.log.dueWas', { day: dayText(l.due, lang()), was: dayText(l.was, lang()) }) : t('hj.log.due', { day: dayText(l.due, lang()) });
      case 'needsSample': return t(l.on ? 'hj.log.sampleOn' : 'hj.log.sampleOff');
      case 'note': return t('hj.log.note', { text: l.text || '' });
      case 'samplePhoto': return t('hj.log.samplePhoto');
      case 'sampleOk': return t('hj.log.sampleOk');
      case 'sampleBad': return t('hj.log.sampleBad', { text: l.text || '' });
      // wh: count first (W-103): back and waiting for the count; then the storekeeper's count.
      case 'backCount': return t('hj.log.backCount');
      case 'counted': return t('hj.log.counted', { who: whoName(l.by), no: l.no || '', good: num(l.good || 0), spoiled: num(l.spoiled || 0), missing: num(l.missing || 0) });
      default: return '';
    }
  }
  /**
   * The open job: its head and cards, the same markup over the board and on a phone. ctx: { today, work, money (show the
   * money card), house (its record), blob(url) (a sample photo already read, as a local picture, or '') }.
   */
  function jobHtml(j, ctx = {}) {
    const h = houseOf(j);
    const late = isLate(j);
    const back = isBack(j);
    const L = lang();
    const house = ctx.house || null;
    const name = placeName(j, house);
    const wa = house && house.whatsapp;
    // The top card: who has it, the agreed day (late in red), the order.
    const due = h.due ? (late ? t('hj.dueLate', { day: dayText(h.due, L), late: lateWords(Number(j.late)) }) : dayText(h.due, L)) : t('hj.noDue');
    // (The customer's day at risk: its own red line with the tag; otherwise in grey with the order.)
    const risk = customerRisk(j, ctx.today);
    const order = [orderRef(j.orderNumber), j.customer || '', j.deliverBy && !risk ? t('hj.mustArrive', { day: dayText(j.deliverBy, L) }) : ''].filter(Boolean);
    const cust = risk ? `<dt>${esc(t('hj.d.customer'))}</dt><dd class="hj-red" data-hj-custday>${esc(customerDayWords(j, ctx.today))} ${customerTag(j, ctx.today)}</dd>` : '';
    const top = `<section class="hj-card hj-top${late || risk ? ' late' : ''}" data-hj-top><dl class="hj-spec">
        <dt>${esc(t('hj.d.house'))}</dt><dd><b><bdi dir="auto">${esc(name)}</bdi></b></dd>
        ${skusOf(j).length ? `<dt>${esc(t('hj.d.sku'))}</dt><dd>${skuHtml(j)}</dd>` : ''}
        <dt>${esc(t('hj.d.due'))}</dt><dd class="${late || risk === 'after' ? 'hj-red' : ''}" data-hj-due>${h.due ? esc(due) : `<span class="muted">${esc(due)}</span>`}</dd>
        ${cust}
        <dt>${esc(t('hj.d.order'))}</dt><dd data-hj-order>${order.map((w, i) => (i === 1 ? `<bdi dir="auto">${esc(w)}</bdi>` : esc(w))).join(esc(SEP()))}</dd>
      </dl></section>`;
    // «اللي حصل»: the story, oldest first; the steps still to come in grey.
    const log = (h.log || []).filter((l) => logWords(l, j, house));
    const lines = log.map((l, i) => `<li class="${i === log.length - 1 && !back ? 'now' : 'done'}" data-hj-log="${esc(l.kind)}"><span dir="auto">${esc(logWords(l, j, house))}</span><small>${esc(t('hj.log.meta', { when: whenText(l.at, L), who: whoName(l.by) }))}</small></li>`).join('');
    const future = futureSteps(j).map((s) => `<li class="todo" data-hj-future="${s}"><span>${esc(t(`hj.future.${s}`))}</span></li>`).join('');
    const story = `<section class="hj-card" data-hj-story><h3>${esc(t('hj.happened'))}</h3><ol class="hj-tl">${lines}${future}</ol></section>`;
    // The sample: shown when one is needed or there are photos; otherwise only the switch (for those who work on it).
    const samples = h.samples || [];
    const blob = typeof ctx.blob === 'function' ? ctx.blob : () => '';
    let sample = '';
    if (h.needsSample || samples.length || (ctx.work && !back)) {
      const urls = samples.map((x) => sampleUrl(j, x));
      const got = urls.map((u) => blob(u));
      const all = urls.length && got.every(Boolean) ? ` data-zoom-open="${esc(JSON.stringify(got))}"` : '';
      const pics = samples.length ? `<div class="hj-pics" data-hj-photos>${urls.map((u, k) => `<button type="button" class="hj-pic" data-hj-photo="${esc(u)}" data-zoom-at="${k}" data-zoom-title="${esc(t('hj.sample.title', { house: name }))}" aria-label="${esc(t('hj.sample.photoAria', { n: num(k + 1) }))}"${all}><img alt="" data-hj-src="${esc(u)}"${got[k] ? ` src="${esc(got[k])}"` : ''}></button>`).join('')}</div>` : (h.needsSample ? `<p class="muted hj-nosample">${esc(t('hj.sample.none'))}</p>` : '');
      const v = h.sample;
      const verdict = !samples.length ? ''
        : !v ? `<p class="na-note warn" data-hj-verdict="wait">${esc(t('hj.sample.waitCheck'))}</p>`
          : v.ok ? `<p class="na-note ok" data-hj-verdict="ok">${esc(t('hj.sample.wasOk', { who: whoName(v.by), when: whenText(v.at, L) }))}</p>`
            : `<p class="na-note bad" data-hj-verdict="bad">${esc(t('hj.sample.wasBad', { text: v.note || '' }))}</p>${wa && ctx.work ? `<a class="btn btn-whatsapp hj-tell" href="${esc(waLink(wa, waText('sampleBad', j, house)))}" target="_blank" rel="noopener" data-hj-tell>${esc(t('hj.sample.tell'))}</a>` : ''}`;
      // (While the sample holds the job back, checking it is the main action: «العينة تمام ✓» once the photo is here,
      // else adding the photo once they have the job.)
      const checkNow = sampleIn(j);
      const addMain = Boolean(j.waitsSample) && !checkNow && stepOf(j) !== 'sent';
      const acts = ctx.work && !back ? `<div class="hj-sacts">
          <label class="btn${addMain ? ' btn-primary' : ''} hj-add" data-hj-add><input type="file" accept="image/*" data-hj-file hidden>${I('camera')}<span>${esc(t('hj.sample.add'))}</span></label>
          ${samples.length && !v ? `<button type="button" class="btn${checkNow ? ' btn-primary' : ''}" data-hj="sampleOk">${esc(t('hj.sample.ok'))}</button><button type="button" class="btn" data-hj="sampleBad">${esc(t('hj.sample.bad'))}</button>` : ''}
        </div>
        <label class="hj-switch"><input type="checkbox" data-hj-needs${h.needsSample ? ' checked' : ''}><span><b>${esc(t('hj.sample.needs'))}</b><small>${esc(t('hj.sample.needsHint'))}</small></span></label>` : '';
      const full = h.needsSample || samples.length;
      sample = `<section class="hj-card${full ? '' : ' slim'}" data-hj-sample>${full ? `<h3>${esc(t('hj.sample.title', { house: name }))}</h3>` : ''}${pics}${verdict}${acts}</section>`;
    }
    // The money (amounts only).
    let cash = '';
    if (ctx.money) {
      const c = j.cost;
      const line = !c ? `<p class="muted">${esc(t('hj.money.none'))}</p>`
        : c.priced === false ? `<dl class="hj-spec"><dt>${esc(t('hj.money.costPlain'))}</dt><dd><span class="na-tag amber">${esc(t('hj.noPrice'))}</span></dd></dl><p class="muted small">${esc(t('hj.money.noPrice'))}</p>`
          : `<dl class="hj-spec"><dt>${esc(t('hj.money.cost'))}</dt><dd data-hj-money><b>${esc(money(c.amount))}</b></dd></dl>`;
      cash = `<section class="hj-card" data-hj-money-card><h3>${esc(t('hj.money'))}</h3>${line}</section>`;
    }
    // What can be done (production); everyone else reads it.
    let acts;
    if (ctx.work) {
      const steps = nextSteps(j);
      // (The next step: the main button, across; the later ones under it, smaller: the team may hear it skipped one.
      // The steps the server refuses while a needed sample isn't fine are off, with the reason above them; the sample
      // is the main action then, in its card.)
      const held = steps.filter((s) => needsSampleFirst(j, s));
      const why = held.length ? `<p class="hj-why hj-wide" id="hj-why" data-hj-why>${esc(t(sampleIn(j) ? 'hj.sampleFirst' : 'hj.sampleFirstPhoto'))}</p>` : '';
      const stepWords = (s) => esc(t(s === 'back' ? 'hj.a.collected' : `hj.a.${s}`));
      const stepBtn = (s, main) => (needsSampleFirst(j, s)
        ? `<button type="button" class="btn" data-hj-step="${s}" disabled aria-describedby="hj-why">${stepWords(s)}</button>`
        : `<button type="button" class="btn${main ? ' btn-primary hj-next hj-wide' : ''}" data-hj-step="${s}">${stepWords(s)}</button>`);
      const mainStep = steps.length && !needsSampleFirst(j, steps[0]) ? steps[0] : '';
      const rest = mainStep ? steps.slice(1) : steps;
      const stepBtns = `${mainStep ? stepBtn(mainStep, true) : ''}${why}${rest.length ? `<div class="hj-steps hj-wide" role="group" aria-label="${esc(t('hj.stepsAria'))}">${rest.map((s) => stepBtn(s, false)).join('')}</div>` : ''}`;
      const waKind = stepOf(j) === 'sent' && !late ? 'remind' : 'ask';
      const waBtn = back ? '' : wa
        ? `<a class="btn hj-wa hj-wide" href="${esc(waLink(wa, waText(waKind, j, house)))}" target="_blank" rel="noopener" data-hj-wa="${waKind}">${esc(t(waKind === 'remind' ? 'hj.a.waRemind' : 'hj.a.waAsk'))}</a>`
        : `<p class="muted small hj-wide">${esc(t('hj.noWa', { house: name }))}</p>`;
      const checks = back && counting(j) ? `<p class="muted small hj-wide" data-hj-waits-count>${esc(t('hj.waitsCount', { who: whoOf(j.countWait.who) }))}</p>` : back ? `<button type="button" class="btn btn-primary" data-hj="ok">${esc(t('hj.a.ok'))}</button><button type="button" class="btn" data-hj="bad">${esc(t('hj.a.bad'))}</button>` : '';
      const refused = ctx.failed ? `<p class="hj-failed hj-wide" role="alert" data-hj-failed>${esc(ctx.failed)}</p>` : '';
      acts = `<div class="hj-acts" data-hj-acts>${refused}${waBtn}
          ${back ? '' : `<button type="button" class="btn" data-hj="due">${esc(t('hj.a.due'))}</button>`}<button type="button" class="btn${back ? ' hj-wide' : ''}" data-hj="note">${esc(t('hj.a.note'))}</button>
          ${stepBtns}${checks}
        </div>`;
    } else {
      acts = `<p class="muted small hj-ro">${esc(t('hj.readOnly'))}</p>`;
    }
    return `<header class="na-panel-head hj-head">
        <div class="na-job-h"><h2 id="hj-h"><bdi dir="auto">${esc(t('hj.jobTitle', { item: itemWords(j), qty: qtyWords(j) }))}</bdi></h2></div>
        <button type="button" class="btn btn-sm na-x" data-hj="close" aria-label="${esc(t('sh.close'))}" title="${esc(t('sh.close'))}">${I('x')}</button>
        <p class="na-job-sub hj-sub">${barHtml(j)}${statePill(j, ctx.today)}</p>
        ${isPlanned(j) && j.stage ? `<p class="hj-sub hj-stagebar">${stageTags(j)}</p>` : ''}
      </header>
      <div class="na-panel-body hj-body">${top}${story}${sample}${cash}${acts}</div>`;
  }
  const views = { itemWords, qtyWords, lateWords, leftWords, stateWords, stageWords, partWords, stageTags, sentWords, waText, logWords, customerTag, customerDayWords, rowHtml, groupHtml, jobHtml, tilesHtml, chipsHtml, skuHtml };

  // ==================== The page ====================
  let o = null; // { api, ask, toast, can, access, go, refresh }
  const S = {
    data: null, // GET /api/admin/house-jobs
    err: '',
    chip: 'all',
    q: '',
    open: null, // the job shown (its key: keyOf)
    failed: null, // { id, text }: what the server refused on the job shown (id: its key), until the next action
  };
  let drawnSig = '';
  let busy = false;
  let asking = false;
  let lateCount = 0;
  const blobs = new Map(); // a sample photo's address (with its job: sampleUrl) -> the local picture read with the sign-in
  const reading = new Set();

  const $ = (id) => document.getElementById(id);
  const root = () => $('tab-housejobs');
  const panelEl = () => $('hj-panel');
  const can = (perm) => Boolean(o && o.can && o.can(perm));
  const work = () => can('production');
  const pending = (e) => Boolean(window.AdminRoles && window.AdminRoles.isPendingError(e));
  const toast = (m, type) => (o && o.toast ? o.toast(m, type) : P().toast(m, type));
  const JSONH = () => ({ 'Content-Type': 'application/json', 'x-lang': P().lang });
  const send = (url, body) => o.api(url, { method: 'POST', headers: JSONH(), body: JSON.stringify(body || {}) });
  const enc = encodeURIComponent;
  const jobs = () => (S.data && Array.isArray(S.data.jobs) ? S.data.jobs : []);
  const houses = () => (S.data && Array.isArray(S.data.houses) ? S.data.houses : []);
  const today = () => (S.data && S.data.today) || cairoDay(new Date().toISOString());
  /** The job with this key (keyOf), or null. */
  const byId = (key) => (key ? jobs().find((j) => keyOf(j) === key) || null : null);
  const houseFor = (j) => houses().find((h) => h.id === houseOf(j).houseId) || null;
  /** Amounts are shown only when the answer carries them (people without amounts never get them). */
  const showMoney = () => jobs().some((j) => j.cost) || houses().some((h) => 'owed' in h);
  const typingIn = (box) => {
    const a = document.activeElement;
    return Boolean(box && a && box.contains(a) && a.matches && a.matches('input[type="search"], input[type="text"], textarea'));
  };

  // ---------- The menu's badge: the late jobs ----------
  function badge(n) {
    if (n !== undefined) lateCount = Number.isInteger(n) && n > 0 ? n : 0;
    const el = typeof document !== 'undefined' ? $('hj-count') : null;
    if (!el || !window.POD) return;
    el.hidden = !lateCount;
    el.textContent = lateCount ? num(lateCount) : '';
    el.title = lateCount ? t('hj.badgeTitle', { n: num(lateCount) }) : '';
  }
  async function count() {
    if (!o || !can('orders.view')) return;
    const r = await o.api('/api/admin/house-jobs');
    badge(countsOf(r && r.jobs, r && r.today).late);
  }

  // ---------- Drawing ----------
  const sig = () => JSON.stringify([P().lang, S.data, S.err, S.chip, S.q, S.open, S.failed, work()]);
  function shellHtml() {
    return `<div class="hj" data-hj-screen>
      <p class="hj-lead">${esc(t('hj.lead'))}</p>
      <div data-hj-err></div>
      <div class="hj-tiles" role="group" aria-label="${esc(t('hj.tiles'))}" data-hj-tiles></div>
      <div class="na-toolbar hj-toolbar">
        <div class="na-chips" role="group" aria-label="${esc(t('hj.chips'))}" data-hj-chips></div>
        <label class="na-find hj-find">${I('search')}<input type="search" data-hj-q placeholder="${esc(t('hj.find'))}" aria-label="${esc(t('hj.findAria'))}" autocomplete="off" dir="auto"></label>
      </div>
      <div class="hj-groups" data-hj-groups></div>
      <p class="hj-legend muted small" data-hj-legend>${esc(t('hj.legend'))}</p>
    </div>`;
  }
  function groupsHtml() {
    if (!S.data) return S.err ? '' : `<p class="na-loading">${esc(t('hj.loading'))}</p>`;
    if (!jobs().length) return `<div class="na-empty" data-hj-empty><b>${esc(t('hj.none'))}</b>${esc(t('hj.noneHint'))}</div>`;
    const shown = orderJobs(filterJobs(jobs(), S.chip, S.q, today()), today());
    if (!shown.length) return `<div class="na-empty" data-hj-empty="filter"><b>${esc(t('hj.noneFound'))}</b>${esc(t('hj.noneFoundHint'))}</div>`;
    const ctx = { today: today(), work: work(), money: showMoney(), open: S.open };
    return groupJobs(shown, houses()).map((g) => groupHtml(g, ctx)).join('');
  }
  function drawBoard() {
    const box = root();
    if (!box) return;
    if (!box.querySelector('[data-hj-screen]')) box.innerHTML = shellHtml();
    const a = document.activeElement;
    const key = a && box.contains(a) && a.dataset ? (a.dataset.hjChip ? `[data-hj-chip="${CSS.escape(a.dataset.hjChip)}"]${a.dataset.hjTile ? '[data-hj-tile]' : '.na-chip'}` : a.dataset.hjOpen ? `[data-hj-open="${CSS.escape(a.dataset.hjOpen)}"]${a.classList.contains('hj-name') ? '.hj-name' : '.btn'}` : a.dataset.hjSee ? `[data-hj-see="${CSS.escape(a.dataset.hjSee)}"]` : '') : '';
    const c = countsOf(jobs(), today());
    box.querySelector('[data-hj-err]').innerHTML = S.err ? `<p class="na-note bad" role="alert">${esc(S.err)}</p>` : '';
    box.querySelector('[data-hj-tiles]').innerHTML = S.data && jobs().length ? tilesHtml(c) : '';
    box.querySelector('[data-hj-chips]').innerHTML = S.data && jobs().length ? chipsHtml(c, S.chip) : '';
    box.querySelector('.hj-toolbar').hidden = !(S.data && jobs().length);
    box.querySelector('[data-hj-legend]').hidden = !(S.data && jobs().length);
    const q = box.querySelector('[data-hj-q]');
    if (q && q.value !== S.q && document.activeElement !== q) q.value = S.q;
    box.querySelector('[data-hj-groups]').innerHTML = groupsHtml();
    const back = key && box.querySelector(key);
    if (back) back.focus({ preventScroll: true });
  }
  const ctxFor = (j) => ({ today: today(), work: work(), money: showMoney(), house: houseFor(j), blob: (u) => blobs.get(u) || '', failed: S.failed && S.failed.id === keyOf(j) ? S.failed.text : '' });
  function paint(el, j, { fresh = false } = {}) {
    const body = el.querySelector('.na-panel-body');
    const y = body && !fresh && el.dataset.id === keyOf(j) ? body.scrollTop : 0;
    const a = document.activeElement;
    const focusKey = !fresh && a && el.contains(a) && a.dataset ? (a.dataset.hj ? `[data-hj="${a.dataset.hj}"]` : a.dataset.hjStep ? `[data-hj-step="${a.dataset.hjStep}"]` : a.matches('[data-hj-needs]') ? '[data-hj-needs]' : '') : '';
    el.dataset.id = keyOf(j);
    el.innerHTML = jobHtml(j, ctxFor(j));
    const nb = el.querySelector('.na-panel-body');
    if (nb) nb.scrollTop = y;
    const f = focusKey && el.querySelector(focusKey);
    if (f) f.focus({ preventScroll: true });
  }
  function ensurePanel() {
    let el = panelEl();
    if (el) return el;
    const sc = document.createElement('div');
    sc.id = 'hj-panel-scrim';
    sc.className = 'na-scrim na-panel-scrim';
    sc.addEventListener('click', () => closeJob());
    el = document.createElement('aside');
    el.id = 'hj-panel';
    el.className = 'na-panel hj-panel';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'hj-h');
    el.addEventListener('click', caught(onClick));
    el.addEventListener('change', caught(onChange));
    document.body.append(sc, el);
    document.body.classList.add('na-panel-open');
    return el;
  }
  function removePanel() {
    const el = panelEl();
    const sc = $('hj-panel-scrim');
    if (!el && !sc) return;
    if (el) el.remove();
    if (sc) sc.remove();
    if (!$('na-panel') && !$('prb-panel')) document.body.classList.remove('na-panel-open');
  }
  function drawJob(opts = {}) {
    const box = root();
    if (S.open && S.data && !byId(S.open)) { S.open = null; S.failed = null; }
    const j = S.open ? byId(S.open) : null;
    if (!j || !box || box.hidden) { removePanel(); return; }
    paint(ensurePanel(), j, opts);
  }
  function render(opts = {}) {
    if (!root()) return;
    drawBoard();
    drawJob(opts);
    drawnSig = sig();
    loadPhotos();
  }

  // ---------- The sample photos (behind the sign-in: read with it, kept as local pictures) ----------
  const token = () => { try { return sessionStorage.getItem('pod-admin-token') || ''; } catch (e) { return ''; } };
  function fillZoom() {
    document.querySelectorAll('#hj-panel [data-hj-photos]').forEach((group) => {
      const btns = [...group.querySelectorAll('[data-hj-photo]')];
      const got = btns.map((b) => blobs.get(b.dataset.hjPhoto));
      if (!got.length || got.some((u) => !u)) return;
      const json = JSON.stringify(got);
      btns.forEach((b) => b.setAttribute('data-zoom-open', json));
    });
  }
  async function loadPhotos() {
    const imgs = [...document.querySelectorAll('#hj-panel img[data-hj-src]')];
    await Promise.all(imgs.map(async (img) => {
      const url = img.dataset.hjSrc;
      if (blobs.has(url)) {
        if (img.getAttribute('src') !== blobs.get(url)) img.src = blobs.get(url);
        return;
      }
      if (reading.has(url)) return;
      reading.add(url);
      try {
        const res = await fetch(url, { headers: { Authorization: `Bearer ${token()}` } });
        if (res.ok) blobs.set(url, URL.createObjectURL(await res.blob()));
      } catch (e) { /* shown with the next drawing */ } finally { reading.delete(url); }
      if (blobs.has(url)) document.querySelectorAll('#hj-panel img[data-hj-src]').forEach((x) => { if (x.dataset.hjSrc === url) x.src = blobs.get(url); });
    }));
    fillZoom();
  }

  // ---------- Reading ----------
  async function load() {
    try {
      S.data = await o.api('/api/admin/house-jobs');
      S.err = '';
      badge(countsOf(jobs(), today()).late);
    } catch (e) {
      if (e.status === 401 || e.ownerOnly) throw e;
      S.err = e.message || t('hj.loadFailed');
    }
  }

  // ---------- Opening and closing a job ----------
  /** Open a job in the side panel; `sample`: at its sample (the row's «شوف العينة»), its first photo focused. */
  function openJob(id, { sample = false } = {}) {
    if (!byId(id)) return;
    const again = S.open === id && Boolean(panelEl());
    if (S.open !== id) S.failed = null;
    S.open = id;
    drawBoard();
    drawJob({ fresh: !again });
    drawnSig = sig();
    loadPhotos();
    const el = panelEl();
    const card = sample && el && el.querySelector('[data-hj-sample]');
    if (card) {
      const body = el.querySelector('.na-panel-body');
      if (body) body.scrollTop = Math.max(0, card.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 8);
      const pic = card.querySelector('[data-hj-photo]');
      if (pic) pic.focus({ preventScroll: true });
      return;
    }
    if (!again) {
      const x = el && el.querySelector('[data-hj="close"]');
      if (x) x.focus({ preventScroll: true });
    }
  }
  function closeJob(refocus = true) {
    const id = S.open;
    S.open = null;
    S.failed = null;
    removePanel();
    drawBoard();
    drawnSig = sig();
    const back = refocus && id && root() && root().querySelector(`.hj-name[data-hj-open="${CSS.escape(id)}"]`);
    if (back) back.focus({ preventScroll: true });
  }

  // ---------- What the team does ----------
  /**
   * An action: `fn` talks to the server; then the list is read again and drawn, and only then `done` is said. What the
   * server refused (e.g. «محتاجة عينة» first) is said in a toast and kept above the job's buttons until the next action.
   */
  async function act(fn, done, { id = S.open } = {}) {
    if (busy) return;
    busy = true;
    S.failed = null;
    let ok = false;
    let failed = '';
    try {
      const answer = await fn();
      ok = true;
      // (`done` may depend on the server's answer, e.g. the last job of a work plan checked.)
      if (typeof done === 'function') done = done(answer);
    } catch (e) {
      if (e && e.status === 401) { busy = false; return; }
      if (!pending(e)) failed = (e && e.message) || String(e);
    }
    try { await load(); } catch (e) { if (e && e.status === 401) { busy = false; return; } }
    if (failed && id && S.open === id) S.failed = { id, text: failed };
    render();
    busy = false;
    if (ok) toast(done && typeof done === 'object' ? t(done.k, done.p) : t(done));
    else if (failed) toast(failed, 'error');
  }
  /** A trip route for this job: its item's, with ?job= for a plan's job. */
  const itemUrl = (j, p) => `/api/admin/items/${enc(j.itemId)}/${p}${jobQuery(j)}`;
  /** A plan's job checked: POST …/jobs/:jobId/check (the item's status is not touched). */
  const checkUrl = (j) => `/api/admin/items/${enc(j.itemId)}/jobs/${enc(j.jobId)}/check`;
  function markStep(j, step) {
    if (!j || !work()) return;
    // (wh: with blanks of ours out there, the parcel goes to the storekeeper's count first: W-103.)
    if (step === 'back') return act(() => send(itemUrl(j, 'house-back'), {}), (r) => (r && r.countFirst ? { k: 'hj.done.backCount', p: { who: whoOf(r.countFirst.who) } } : 'hj.done.back'), { id: keyOf(j) });
    return act(() => send(itemUrl(j, 'house-step'), { step }), `hj.done.${step}`, { id: keyOf(j) });
  }
  async function checkOk(j) {
    if (!j || !work() || !isBack(j)) return;
    // A plan's job: checked fine (its next step can go); the last one says the whole plan is done.
    if (isPlanned(j)) return act(() => send(checkUrl(j), { ok: true }), (item) => (item && item.plan && item.plan.done ? 'hj.done.planDone' : 'hj.done.jobOk'), { id: keyOf(j) });
    await act(() => o.api(`/api/admin/items/${enc(j.itemId)}`, { method: 'PATCH', headers: JSONH(), body: JSON.stringify({ status: 'printed' }) }), 'hj.done.checked', { id: keyOf(j) });
  }
  async function checkBad(j) {
    if (!j || !work() || !isBack(j) || busy || asking) return;
    const planned = isPlanned(j);
    // (#337 Part B, dialog A: which pieces go back (more than one piece or pack), «على حساب مين؟» with this job's own
    // printer or workshop, and Management's charge line. A plan's part: its own lines, no hint under the legend.)
    // (#337 R2: a names list or a photo set, no work plan: the tick list; the remade ones only when it is itself a remake.)
    let ticks = null;
    if (!planned && j.ticksKind && window.AskPieces && AskPieces.buildTicks) {
      const back = j.redoTicks || null;
      if (j.ticksKind === 'names') {
        try {
          const all = (await o.api(`/api/admin/items/${enc(j.itemId)}/names`)).rows || [];
          const only = back && back.rows ? new Set(back.rows.map((x) => x.i)) : null;
          ticks = { kind: 'names', rows: all.filter((x) => !only || only.has(x.i)).map((x) => ({ key: x.i, name: x.name, no: x.i + 1, details: [x.size, x.color].filter(Boolean).join(P().lang === 'ar' ? '، ' : ' · '), cells: x.cells || [] })) };
        } catch (e) { ticks = null; }
      } else {
        const lim = back && back.prints ? new Map(back.prints.map((x) => [Number(x.n), Number(x.copies) || 1])) : null;
        ticks = { kind: 'photos', rows: (j.photos || []).filter((ph) => !lim || lim.has(Number(ph.n))).map((ph) => ({ key: ph.n, n: ph.n, size: P().tr(ph.size && ph.size.label), copies: lim ? lim.get(Number(ph.n)) : Number(ph.copies) || 1, thumb: j.designId ? `/files/designs/${enc(j.designId)}/photos/${ph.n}.jpg` : null })) };
      }
    }
    const parts = o.remakeParts ? o.remakeParts({
      lines: j.pieceLines || null, remade: Boolean(j.pieceRemade), hint: !planned, house: (j.house && j.house.houseName) || '', noBlank: j.blanksOurs === false, ticks,
      cost: (pieces) => send(`/api/admin/items/${enc(j.itemId)}/remake-cost`, ticks ? (ticks.kind === 'names' ? { rows: pieces } : { prints: pieces }) : { pieces, ...(planned ? { jobId: j.jobId } : {}) }),
    }) : null;
    const withPieces = Boolean(parts && parts.use);
    const note = t(planned ? (withPieces ? 'hj.bad.notePlanPieces' : 'hj.bad.notePlan') : withPieces ? 'hj.bad.notePieces' : 'hj.bad.note');
    asking = true;
    let got;
    try {
      got = await o.ask({
        title: t('hj.bad.title'), note, fields: [{ key: 'why', label: t('hj.bad.label'), type: 'textarea', maxlength: 300 }, ...(parts ? parts.fields : [])], ok: t(planned ? 'hj.bad.okPlan' : 'hj.bad.ok'),
        ...(parts ? { ready: parts.ready } : {}),
        check: (v) => { const r = String(v.why || '').trim() ? '' : t('hj.bad.empty'); return parts ? parts.check(v, r) : r; },
      });
    } finally { asking = false; }
    if (!got) return;
    const why = String(got.why).trim().slice(0, 300);
    const extra = { ...(parts ? { redoPays: got.pays === 'us' ? 'us' : 'house' } : {}), ...(parts ? parts.body(got) : {}) };
    if (planned) return act(() => send(checkUrl(j), { ok: false, reason: why, ...extra }), 'hj.done.jobRedo', { id: keyOf(j) });
    await act(() => o.api(`/api/admin/items/${enc(j.itemId)}`, { method: 'PATCH', headers: JSONH(), body: JSON.stringify({ status: 'queued', redoReason: why, ...extra }) }), 'hj.done.redo', { id: keyOf(j) });
  }
  /** The ask dialog's day field as the phone's own date picker (the dashboard's dialog has text fields only). */
  function dressDueDialog(value) {
    const dlg = [...document.querySelectorAll('dialog.ask-form[open]')].pop();
    const input = dlg && dlg.querySelector('input[name="due"]');
    if (!input) return;
    dlg.id = 'hj-ask';
    input.type = 'date';
    input.dir = 'ltr';
    input.value = value || '';
    const d = (n) => cairoDay(new Date(Date.now() + n * 864e5).toISOString());
    input.min = d(-30);
    input.max = d(365);
  }
  const isDay = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T12:00:00Z`).toISOString().slice(0, 10) === v;
  async function changeDue(j) {
    if (!j || !work() || isBack(j) || busy || asking) return;
    asking = true;
    let got;
    try {
      const asked = o.ask({ title: t('hj.due.title', { house: placeName(j, houseFor(j)) }), note: t('hj.due.note'), fields: [{ key: 'due', label: t('hj.due.label'), type: 'text', dir: 'ltr', value: houseOf(j).due || '' }], ok: t('hj.due.ok'), check: (v) => (isDay(latin(v.due)) ? '' : t('hj.due.bad')) });
      dressDueDialog(houseOf(j).due || today());
      got = await asked;
    } finally { asking = false; }
    if (!got) return;
    await act(() => send(itemUrl(j, 'house-plan'), { due: latin(got.due) }), 'hj.done.due', { id: keyOf(j) });
  }
  async function writeNote(j) {
    if (!j || !work() || busy || asking) return;
    asking = true;
    let got;
    try {
      got = await o.ask({ title: t('hj.note.title'), fields: [{ key: 'text', label: t('hj.note.label'), type: 'textarea', maxlength: 500 }], ok: t('hj.note.ok'), check: (v) => (String(v.text || '').trim() ? '' : t('hj.note.empty')) });
    } finally { asking = false; }
    if (!got) return;
    await act(() => send(itemUrl(j, 'house-note'), { text: String(got.text).trim() }), 'hj.done.note', { id: keyOf(j) });
  }
  async function sampleBad(j) {
    if (!j || !work() || busy || asking) return;
    asking = true;
    let got;
    try {
      got = await o.ask({ title: t('hj.sample.whyTitle'), note: t('hj.sample.whyNote'), fields: [{ key: 'why', label: t('hj.sample.whyLabel'), type: 'textarea', maxlength: 300 }], ok: t('hj.sample.whyOk'), check: (v) => (String(v.why || '').trim() ? '' : t('hj.sample.whyEmpty')) });
    } finally { asking = false; }
    if (!got) return;
    // (Saved; then the job shows the problem with «قولّهم على واتساب», the message already typed.)
    await act(() => send(itemUrl(j, 'house-sample-check'), { ok: false, note: String(got.why).trim() }), 'hj.done.sampleBad', { id: keyOf(j) });
    const tell = panelEl() && panelEl().querySelector('[data-hj-tell]');
    if (tell) tell.focus({ preventScroll: false });
  }
  async function addPhoto(j, file) {
    if (!j || !file || !work()) return;
    toast(t('hj.sample.uploading'));
    const type = /^image\/(jpeg|png|webp)$/.test(file.type) ? file.type : 'image/jpeg';
    await act(() => o.api(itemUrl(j, 'house-sample'), { method: 'POST', headers: { 'Content-Type': type, 'x-lang': P().lang }, body: file }), 'hj.done.photo', { id: keyOf(j) });
  }

  // ---------- Events ----------
  async function onClick(e) {
    const chip = e.target.closest('[data-hj-chip]');
    if (chip) {
      S.chip = CHIPS.includes(chip.dataset.hjChip) ? chip.dataset.hjChip : 'all';
      drawBoard();
      drawnSig = sig();
      return;
    }
    if (e.target.closest('a[href]')) return; // (WhatsApp: its own page)
    const rowAct = e.target.closest('[data-hj-act]');
    if (rowAct) {
      const j = byId(rowAct.dataset.hjId);
      const a = rowAct.dataset.hjAct;
      if (a === 'ok') return checkOk(j);
      if (a === 'bad') return checkBad(j);
      if (a === 'back') return markStep(j, 'back');
      return;
    }
    const see = e.target.closest('[data-hj-see]');
    if (see) return openJob(see.dataset.hjSee, { sample: true });
    const open = e.target.closest('[data-hj-open]');
    if (open) return openJob(open.dataset.hjOpen);
    const b = e.target.closest('[data-hj], [data-hj-step]');
    if (b) {
      const j = S.open ? byId(S.open) : null;
      if (b.dataset.hjStep) return markStep(j, b.dataset.hjStep);
      const a = b.dataset.hj;
      if (a === 'close') return closeJob();
      if (a === 'due') return changeDue(j);
      if (a === 'note') return writeNote(j);
      if (a === 'ok') return checkOk(j);
      if (a === 'bad') return checkBad(j);
      if (a === 'sampleOk') return act(() => send(itemUrl(j, 'house-sample-check'), { ok: true }), 'hj.done.sampleOk', { id: keyOf(j) });
      if (a === 'sampleBad') return sampleBad(j);
      return;
    }
    // A click anywhere else on a row opens its job (not on the panel's own parts).
    const row = e.target.closest('[data-hj-row]');
    if (row && !e.target.closest('button, a, input, label')) return openJob(row.dataset.hjRow);
  }
  async function onChange(e) {
    const j = S.open ? byId(S.open) : null;
    if (e.target.matches('[data-hj-file]')) {
      const file = e.target.files && e.target.files[0];
      e.target.value = '';
      return addPhoto(j, file);
    }
    if (e.target.matches('[data-hj-needs]')) {
      const on = e.target.checked;
      return act(() => send(itemUrl(j, 'house-plan'), { needsSample: on }), on ? 'hj.done.needsOn' : 'hj.done.needsOff', { id: keyOf(j) });
    }
  }
  function onInput(e) {
    if (!e.target.matches || !e.target.matches('[data-hj-q]')) return;
    S.q = e.target.value;
    drawBoard();
    drawnSig = sig();
  }
  const caught = (fn) => (e) => Promise.resolve(fn(e)).catch((err) => { if (err && err.status !== 401) toast(err.message || String(err), 'error'); });

  function init(opts) {
    o = opts || {};
    const box = root();
    if (box) {
      box.addEventListener('click', caught(onClick));
      box.addEventListener('input', onInput);
      // Another screen opened: the job's panel closes with this one.
      if (window.MutationObserver) {
        new MutationObserver(() => { if (box.hidden && (S.open || panelEl())) { S.open = null; S.failed = null; removePanel(); } }).observe(box, { attributes: true, attributeFilter: ['hidden'] });
      }
    }
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || !panelEl() || document.querySelector('dialog[open], .na-zoom')) return;
      closeJob();
    });
  }
  async function show({ auto = false } = {}) {
    if (!o) return;
    const box = root();
    if (!box) return;
    if (!can('orders.view')) { box.innerHTML = ''; removePanel(); return; }
    // (A dialog or the large picture open, the search being typed in, an action under way: left as it is.)
    if (auto && (busy || asking || document.querySelector('dialog[open], .na-zoom') || typingIn(box))) return;
    if (!S.data && !S.err) drawBoard();
    await load();
    if (auto && sig() === drawnSig) return;
    render();
  }
  return {
    init,
    show,
    count,
    /** Opened on this chip (from «اليوم»'s cards: #282 F19). */
    chip(c) { S.chip = CHIPS.includes(c) ? c : 'all'; S.q = ''; drawnSig = ''; },
    onLang(isOpen) {
      badge();
      const box = root();
      if (!isOpen || !box || (!S.data && !S.err)) return;
      box.innerHTML = '';
      render();
    },
    reset() {
      Object.assign(S, { data: null, err: '', chip: 'all', q: '', open: null, failed: null });
      drawnSig = '';
      busy = false;
      asking = false;
      badge(0);
      removePanel();
      for (const u of blobs.values()) { try { URL.revokeObjectURL(u); } catch (e) { /* gone */ } }
      blobs.clear();
      if (root()) root().innerHTML = '';
    },
    helpers,
    views,
  };
})();
