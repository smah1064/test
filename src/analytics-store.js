'use strict';

/**
 * «التسويق» Marketing tab: our own visitor counter's files (docs/marketing/README.md §1 and §4; Management's decision 1,
 * 1 Dec 2026). No cookies and nothing about a person is kept:
 *
 *  - A visitor's key for one Cairo day is SHA-256(that day's salt | IP | User-Agent), cut short. The IP and User-Agent
 *    are read for that sum and never written anywhere.
 *  - The day's salt is random, made by the first copy of the app that needs it (`salt-YYYY-MM-DD.txt`, so several
 *    copies of the app give the same key), and deleted when the day closes: after that, nobody can tell whose a key was.
 *  - While the day is open its page views are appended to `hits-YYYY-MM-DD.jsonl` (key, time, page, the channel of a
 *    landing page, device, country). When the day is over the file is summed into `YYYY-MM-DD.json` (totals only:
 *    visits, unique visitors, page views, per channel / campaign / partner / page / product / device / country, the path
 *    to purchase) and the hits file and the salt are deleted. A month over is summed into `YYYY-MM.json`. The totals keep
 *    one thing more (#170): the keys of the visitors who took a step towards buying, so an order whose design was saved
 *    under one of them (the design's `cartKey`, the same key) counts on the path to purchase; with the salt gone they
 *    say nothing about who it was.
 *  - Nothing goes through the shop's db.json (rewritten whole on every change): page views never touch it.
 *
 * Files live in DATA_DIR/analytics/ (small; to be included in backups). The pure sums (summarize, merge) are tested in
 * test/marketing-store.test.js.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const CAIRO_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' });
/** The Cairo day (YYYY-MM-DD) of a time in ms. */
const cairoDay = (t) => CAIRO_DAY.format(new Date(t));
/** A visit: pages from one visitor with less than 30 minutes between them. */
const VISIT_GAP = 30 * 60e3;
/** Pages where a visitor starts designing (the editor, the kids book, photo prints). */
const DESIGN_PAGES = new Set(['/editor', '/book', '/photos']);
/** Hits kept for one visitor in a day, and for the whole day (a flood never fills the disk). */
const MAX_PER_KEY = 600;
const MAX_PER_DAY = 150000;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** An empty day's totals. */
function emptyTotals() {
  return {
    views: 0, visits: 0, uniques: 0, duration: 0, paidVisits: 0,
    pages: {}, products: {}, channels: {}, campaigns: {}, partners: {}, devices: {}, countries: {},
    // (Stage 2: what visitors searched for in the site: words → { times, none } (none: times nothing was found).)
    searches: {},
    // (Stage 2: presses of the «كلّمنا واتساب» button, and the visitors who pressed it.)
    wa: 0, waUniques: 0,
    funnel: { product: 0, editor: 0, cart: 0, checkout: 0 },
    // (#170: the anonymous keys of the day's visitors who took a step (a product, the designer, the cart, checkout):
    // an order whose design was saved under one of them was placed by a visitor the counter saw.)
    keys: {},
  };
}
/** The path to purchase's steps in order: a visitor counts on every step up to the furthest they reached (#170). */
const STEPS = ['product', 'editor', 'cart', 'checkout'];
/** Keys kept for one day (the order matching needs only those who took a step). */
const MAX_KEYS = 20000;
const bump = (obj, k, n = 1) => { obj[k] = (obj[k] || 0) + n; };

/**
 * One day's hits summed: [{ t, k, e, p, c?, m?, r?, $?, d?, g?, i? }] → totals. Visits split at 30-minute gaps; a visit's
 * channel is its first page's ('direct': «واتساب ومباشر» when nothing said where it came from); a unique visitor counts
 * once per day, under the channel, device and country of their first visit; the path to purchase counts each visitor
 * once per step they reached.
 */
function summarize(hits) {
  const T = emptyTotals();
  const byKey = new Map();
  for (const h of hits) {
    if (!h || typeof h.k !== 'string' || !Number.isFinite(h.t)) continue;
    if (!byKey.has(h.k)) byKey.set(h.k, []);
    byKey.get(h.k).push(h);
  }
  for (const list of byKey.values()) {
    list.sort((a, b) => a.t - b.t);
    T.uniques += 1;
    const seen = new Set();
    let visit = null;
    let firstChannel = null;
    const closeVisit = () => { if (visit) T.duration += Math.max(0, visit.last - visit.start); };
    for (const h of list) {
      // (A step alone (cart, checkout) never starts a visit: only a page does. Review, 1 Dec.)
      if (h.e === 'wa') {
        T.wa += 1;
        if (!seen.has('wa')) { seen.add('wa'); T.waUniques += 1; }
        continue;
      }
      if (h.e === 'search') {
        // (A search: counted under its words, whether or not it found something; never a visit or a step.)
        if (typeof h.s === 'string' && h.s) {
          const r = T.searches[h.s] || (T.searches[h.s] = { times: 0, none: 0 });
          r.times += 1;
          if (!h.n) r.none += 1;
        }
        continue;
      }
      if (h.e !== 'view' && (!visit || h.t - visit.last >= VISIT_GAP)) {
        if (h.e === 'cart' || h.e === 'checkout' || h.e === 'editor' || h.e === 'product') seen.add(h.e);
        continue;
      }
      if (!visit || h.t - visit.last >= VISIT_GAP) {
        closeVisit();
        const ch = h.c || 'direct';
        visit = { start: h.t, last: h.t };
        T.visits += 1;
        const c = T.channels[ch] || (T.channels[ch] = { visits: 0, uniques: 0, paid: 0 });
        c.visits += 1;
        if (h.$) { c.paid += 1; T.paidVisits += 1; }
        if (h.m) bump(T.campaigns, `${ch}|${h.m}`);
        if (h.r) bump(T.partners, h.r);
        if (!firstChannel) {
          firstChannel = ch;
          c.uniques += 1;
          bump(T.devices, h.d || 'desktop');
          bump(T.countries, h.g || 'XX');
        }
      }
      visit.last = h.t;
      if (h.e === 'view') {
        T.views += 1;
        if (h.p) bump(T.pages, h.i ? `${h.p}:${h.i}` : h.p);
        if (h.p === '/product') { seen.add('product'); if (h.i) bump(T.products, h.i); }
        if (DESIGN_PAGES.has(h.p)) seen.add('editor');
      } else if (h.e === 'cart' || h.e === 'checkout' || h.e === 'editor' || h.e === 'product') seen.add(h.e);
    }
    closeVisit();
    // (#170: the steps are a path: a visitor counts on every step up to the furthest one they reached. Someone who
    // opened a ready design or the designer straight away still "saw a product"; an order placed straight from a
    // shared link still went through the cart.)
    let level = -1;
    STEPS.forEach((s, i) => { if (seen.has(s)) level = i; });
    for (let i = 0; i <= level; i++) T.funnel[STEPS[i]] += 1;
    if (level >= 0 && Object.keys(T.keys).length < MAX_KEYS) T.keys[list[0].k] = 1;
  }
  return T;
}

/** Two totals added together (any depth of numbers). */
function merge(a, b) {
  const out = Array.isArray(a) ? [] : { ...a };
  for (const [k, v] of Object.entries(b || {})) {
    if (typeof v === 'number') out[k] = (Number(out[k]) || 0) + v;
    else if (v && typeof v === 'object') out[k] = merge(out[k] && typeof out[k] === 'object' ? out[k] : {}, v);
  }
  return out;
}

const readJson = (file) => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { return null; } };
function writeJson(file, data) {
  const tmp = `${file}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, file);
}
const unlink = (file) => { try { fs.unlinkSync(file); } catch (e) { /* gone already */ } };
function readHits(file) {
  let text = '';
  try { text = fs.readFileSync(file, 'utf8'); } catch (e) { return []; }
  const out = [];
  for (const line of text.split('\n')) {
    if (!line) continue;
    try { out.push(JSON.parse(line)); } catch (e) { /* a half-written line */ }
  }
  return out;
}
const addDays = (day, n) => new Date(Date.parse(`${day}T12:00:00Z`) + n * 864e5).toISOString().slice(0, 10);

class AnalyticsStore {
  /** `dir`: DATA_DIR/analytics; `now`: the clock (tests); `flushMs`: how long hits wait in memory before being written. */
  constructor({ dir, now = () => Date.now(), flushMs = 5000 }) {
    this.dir = dir;
    this.now = now;
    this.flushMs = flushMs;
    this.buffer = [];
    this.timer = null;
    this.salts = new Map();
    this.perKey = new Map(); // `${day}|${key}` → hits recorded by this copy today
    this.perDay = new Map();
    this.closed = new Map(); // day or month → totals (closed files never change)
    this.openCache = new Map(); // day → { size, totals }
    this.lastClose = 0;
    fs.mkdirSync(dir, { recursive: true });
  }

  today() { return cairoDay(this.now()); }

  /** The day's salt: made once (by whichever copy of the app comes first), then read by the others. */
  saltOf(day) {
    if (this.salts.has(day)) return this.salts.get(day);
    const file = path.join(this.dir, `salt-${day}.txt`);
    // (Written whole to a file of our own, then linked under the day's name: another copy never reads half a salt,
    // and nobody overwrites the one that was there first. Review, 1 Dec.)
    let salt = crypto.randomBytes(32).toString('hex');
    const tmp = `${file}.${process.pid}.${crypto.randomBytes(4).toString('hex')}.tmp`;
    try {
      fs.writeFileSync(tmp, salt);
      fs.linkSync(tmp, file);
    } catch (e) {
      let read = '';
      for (let i = 0; i < 5 && !/^[0-9a-f]{64}$/.test(read); i++) { try { read = fs.readFileSync(file, 'utf8').trim(); } catch (er) { read = ''; } }
      // (Unreadable: this copy keeps its own in memory, and the file is left alone.)
      if (/^[0-9a-f]{64}$/.test(read)) salt = read;
    } finally {
      unlink(tmp);
    }
    // (Only today's salt is kept in memory: yesterday's goes with its file when the day closes.)
    for (const d of this.salts.keys()) if (d !== day) this.salts.delete(d);
    this.salts.set(day, salt);
    return salt;
  }

  /** A visitor's key for today: anonymous, the same all day, different tomorrow. IP and User-Agent are not kept. */
  keyOf(ip, ua, day = this.today()) {
    return crypto.createHash('sha256').update(`${this.saltOf(day)}|${String(ip || '')}|${String(ua || '')}`).digest('hex').slice(0, 24);
  }

  /** One page view or step: { k, e, p, c?, m?, r?, $?, d?, g?, i? } (t is added). False when not kept (a flood). */
  record(hit) {
    const t = this.now();
    const day = cairoDay(t);
    const kk = `${day}|${hit.k}`;
    const n = this.perKey.get(kk) || 0;
    const all = this.perDay.get(day) || 0;
    if (n >= MAX_PER_KEY || all >= MAX_PER_DAY) return false;
    if (!this.perDay.has(day)) { this.perKey.clear(); this.perDay.clear(); }
    this.perKey.set(kk, n + 1);
    this.perDay.set(day, all + 1);
    this.buffer.push({ t, ...hit });
    if (!this.timer && this.flushMs > 0) {
      this.timer = setTimeout(() => { this.timer = null; this.flush(); }, this.flushMs);
      if (this.timer.unref) this.timer.unref();
    }
    if (this.flushMs <= 0) this.flush();
    return true;
  }

  /** Waiting hits appended to their day's file. */
  flush() {
    if (this.timer) { clearTimeout(this.timer); this.timer = null; }
    if (!this.buffer.length) return;
    const byDay = new Map();
    for (const h of this.buffer) {
      const d = cairoDay(h.t);
      if (!byDay.has(d)) byDay.set(d, []);
      byDay.get(d).push(JSON.stringify(h));
    }
    this.buffer = [];
    for (const [d, lines] of byDay) {
      try { fs.appendFileSync(path.join(this.dir, `hits-${d}.jsonl`), `${lines.join('\n')}\n`); } catch (e) { console.warn('[analytics] could not write', e.message); }
    }
  }

  /**
   * Days before today closed: their hits summed into YYYY-MM-DD.json, then the hits and the salt deleted; months before
   * this one summed into YYYY-MM.json. Run now and then (at most once a minute) and before reading.
   */
  closeDays({ force = false } = {}) {
    const t = this.now();
    if (!force && t - this.lastClose < 60e3) return;
    this.lastClose = t;
    this.flush();
    const today = cairoDay(t);
    let names = [];
    try { names = fs.readdirSync(this.dir); } catch (e) { return; }
    for (const f of names) {
      const hm = /^hits-(\d{4}-\d{2}-\d{2})\.jsonl$/.exec(f);
      if (hm && hm[1] < today) this.closeDay(hm[1]);
    }
    // (Salts of closed days: gone with them.)
    for (const f of names) {
      const sm = /^salt-(\d{4}-\d{2}-\d{2})\.txt$/.exec(f);
      if (sm && sm[1] < today) unlink(path.join(this.dir, f));
    }
    for (const d of this.salts.keys()) if (d < today) this.salts.delete(d);
    // Months over: one summary each.
    const month = today.slice(0, 7);
    const months = new Set();
    try { names = fs.readdirSync(this.dir); } catch (e) { names = []; }
    for (const f of names) { const m = /^(\d{4}-\d{2})-\d{2}\.json$/.exec(f); if (m && m[1] < month) months.add(m[1]); }
    for (const m of months) {
      const file = path.join(this.dir, `${m}.json`);
      const days = names.filter((f) => f.startsWith(`${m}-`) && /^\d{4}-\d{2}-\d{2}\.json$/.test(f));
      const have = readJson(file);
      // (Rebuilt when a day was added, or changed after the summary: a late hit merged into a closed day.)
      const mtime = (f) => { try { return fs.statSync(path.join(this.dir, f)).mtimeMs; } catch (e) { return 0; } };
      const newest = Math.max(0, ...days.map(mtime));
      if (have && have.daysCount === days.length && mtime(`${m}.json`) >= newest) continue;
      let sum = emptyTotals();
      for (const f of days) { const d = readJson(path.join(this.dir, f)); if (d) { const { day, ...rest } = d; sum = merge(sum, rest); } }
      writeJson(file, { ...sum, month: m, daysCount: days.length });
      this.closed.delete(m);
    }
  }

  /**
   * One day over: its hits summed into its totals file. Several copies of the app may try at once: each first takes
   * the hits file for itself (renamed: only one succeeds), and the totals file is changed under a lock. A hit written
   * after the rename starts a new hits file, closed the next time. (Review, 1 Dec.)
   */
  closeDay(day) {
    const lock = path.join(this.dir, `${day}.json.lock`);
    try { if (Date.now() - fs.statSync(lock).mtimeMs > 120e3) unlink(lock); } catch (e) { /* no lock */ }
    let fd = null;
    try { fd = fs.openSync(lock, 'wx'); } catch (e) { return; } // (another copy is closing it: next time)
    try {
      const mine = path.join(this.dir, `hits-${day}.jsonl.closing-${process.pid}-${crypto.randomBytes(4).toString('hex')}`);
      try { fs.renameSync(path.join(this.dir, `hits-${day}.jsonl`), mine); } catch (e) { return; }
      const out = path.join(this.dir, `${day}.json`);
      const before = readJson(out);
      const now = summarize(readHits(mine));
      // (Closed already, and a late hit came after: added to its totals.)
      const { day: d0, ...rest } = before || {};
      writeJson(out, { ...(before ? merge(rest, now) : now), day });
      this.closed.delete(day);
      this.closed.delete(day.slice(0, 7));
      unlink(mine);
    } finally {
      try { fs.closeSync(fd); } catch (e) { /* closed */ }
      unlink(lock);
    }
  }

  /** A closed day's (or month's) totals, or null. */
  closedTotals(name) {
    if (this.closed.has(name)) return this.closed.get(name);
    const d = readJson(path.join(this.dir, `${name}.json`));
    if (d) {
      const { day, month, daysCount, ...rest } = d;
      this.closed.set(name, rest);
      return rest;
    }
    return null;
  }

  /** An open day's totals so far (today, or a day not closed yet), with the hits still in memory. */
  openTotals(day) {
    const file = path.join(this.dir, `hits-${day}.jsonl`);
    let size = -1;
    try { size = fs.statSync(file).size; } catch (e) { /* none yet */ }
    const waiting = this.buffer.filter((h) => cairoDay(h.t) === day);
    // (Only the lines added since the last read are read: the day's file is never read whole again. Review, 1 Dec.)
    let c = this.openCache.get(day);
    if (!c || size < c.size) c = { size: 0, hits: [], rest: '', totals: null };
    if (size > c.size) {
      let fd = null;
      try {
        fd = fs.openSync(file, 'r');
        const buf = Buffer.alloc(size - c.size);
        const n = fs.readSync(fd, buf, 0, buf.length, c.size);
        const lines = (c.rest + buf.subarray(0, n).toString('utf8')).split('\n');
        c.rest = lines.pop();
        for (const line of lines) { if (line) { try { c.hits.push(JSON.parse(line)); } catch (e) { /* a broken line */ } } }
        c.size += n;
        c.totals = null;
      } catch (e) { /* gone meanwhile: closed */ } finally { if (fd !== null) fs.closeSync(fd); }
    }
    this.openCache.clear();
    this.openCache.set(day, c);
    if (!waiting.length) {
      if (!c.totals) c.totals = summarize(c.hits);
      return c.totals;
    }
    return summarize([...c.hits, ...waiting]);
  }

  /** The earliest day with anything counted, or null. */
  firstDay() {
    let names = [];
    try { names = fs.readdirSync(this.dir); } catch (e) { return null; }
    const days = names.map((f) => /^(?:hits-)?(\d{4}-\d{2}-\d{2})\.json(?:l)?$/.exec(f)).filter(Boolean).map((m) => m[1]).sort();
    return days[0] || null;
  }

  /**
   * Totals for the days from..to (YYYY-MM-DD, inclusive; from null: since counting began; to null: today). Unique visitors
   * add up day by day (one visitor counted once per day, as the screen says).
   */
  totals(from, to) {
    this.closeDays();
    const today = this.today();
    const last = to && DAY_RE.test(to) && to < today ? to : today;
    const since = this.firstDay() || today;
    // (Nothing was counted before the first day: a period starting years earlier starts there.)
    let first = from && DAY_RE.test(from) && from > since ? from : since;
    let sum = emptyTotals();
    let guard = 0;
    while (first <= last && guard++ < 4000) {
      const month = first.slice(0, 7);
      const monthEnd = addDays(`${month}-01`, 40).slice(0, 7);
      const lastOfMonth = addDays(`${monthEnd}-01`, -1);
      // A whole month inside the period, already over: its summary.
      if (first === `${month}-01` && lastOfMonth <= last && month < today.slice(0, 7)) {
        const m = this.closedTotals(month);
        if (m) { sum = merge(sum, m); first = addDays(lastOfMonth, 1); continue; }
      }
      const d = first < today ? this.closedTotals(first) || (fs.existsSync(path.join(this.dir, `hits-${first}.jsonl`)) ? this.openTotals(first) : null) : this.openTotals(first);
      if (d) sum = merge(sum, d);
      first = addDays(first, 1);
    }
    return sum;
  }

  /** Before shutting down: what is still in memory written. */
  close() { this.flush(); }
}

module.exports = { AnalyticsStore, summarize, merge, emptyTotals, cairoDay, VISIT_GAP, DESIGN_PAGES };
