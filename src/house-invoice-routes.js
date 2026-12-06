'use strict';

/**
 * «سجّل فاتورتهم» The routes of a printer's or workshop's invoice matched to its open job charges (Management's
 * approval of the N-7 pictures, 3 Dec 2026, issue #240, additions 4 to 6; the rules: src/house-invoice.js; decision
 * D-72). Mounted by src/app.js (the `// ni:` wiring), after the books' routes (it needs their month lock):
 *
 *   const hinvDeps = { store, guard: requireAdmin, HttpError, express, lockCheck: acct.lockCheck, whoName, finSettings,
 *     finToday, dateOkFor, enAr, moneyIn, dataDir, sharp, products: () => PRODUCTS.filter((p) => p.status !== 'removed') };
 *   houseInvoiceRoutes.mount(app, hinvDeps);
 *   Object.assign(APPROVAL_CHECKS, houseInvoiceRoutes.approvalChecks(hinvDeps));
 *
 *   GET  /api/admin/house-invoices?partyId=h-…   their open jobs, invoices, disputed differences, what waits (payables)
 *   POST /api/admin/house-invoices               record and match one (payables; approve: what it adds over the limit
 *                                                waits for Management, as payments do — addition 6)
 *   POST /api/admin/house-invoices/:id/corrected their corrected invoice came: the disputed difference is closed
 *   GET  /api/admin/house-invoices/:id/photo     the photo of their invoice
 * Who may: src/roles.js ROUTES.
 */
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const finance = require('./finance');
const hinv = require('./house-invoice');

const KEY = 'POST /api/admin/house-invoices';

/** The server's messages, in both languages (added to src/i18n.js MESSAGES when this file loads). */
const WORDS = {
  hinvHouseOnly: { en: 'An invoice is matched on a printer\'s or workshop\'s account only.', ar: 'الفاتورة بتتطابق على حساب مطبعة أو ورشة بس.' },
  hinvNo: { en: 'Write their invoice number.', ar: 'اكتب رقم فاتورتهم.' },
  hinvPeriod: { en: 'Check the period: “Jobs from” comes before “To”.', ar: 'راجع الفترة: «الشغل من» قبل «لحد».' },
  hinvNoJobs: { en: 'Tick the jobs that are on their invoice.', ar: 'علّم الشغل اللي في فاتورتهم.' },
  hinvJobGone: { en: 'One of the ticked jobs isn\'t on their account any more. Open the account again.', ar: 'شغلانة من المتعلّمين مبقتش على حسابهم. افتح الحساب تاني.' },
  hinvJobMatched: { en: 'One of the ticked jobs was already matched to invoice no. {no}.', ar: 'شغلانة من المتعلّمين اتطابقت قبل كده مع فاتورة رقم {no}.' },
  hinvJobWaiting: { en: 'One of the ticked jobs is in another invoice waiting for Management\'s OK.', ar: 'شغلانة من المتعلّمين في فاتورة تانية مستنية موافقة الإدارة.' },
  hinvDuplicate: { en: 'Their invoice with this number is already recorded.', ar: 'فاتورتهم بالرقم ده متسجّلة قبل كده.' },
  hinvWhy: { en: 'Choose why there is a difference.', ar: 'اختار سبب الفرق.' },
  hinvFixJob: { en: 'Choose the job whose price you are fixing.', ar: 'اختار الشغلانة اللي هتصلّح سعرها.' },
  hinvFixNotZero: { en: 'After this fix there is still a difference. Fix the other job\'s price first from “Jobs sent to them”, or choose another reason.', ar: 'بعد التصليح ده لسه فيه فرق. صلّح سعر الشغلانة التانية الأول من «شغل اتبعتلها»، أو اختار سبب تاني.' },
  hinvNoPriceLine: { en: 'Their price list can\'t be changed for this job (its product isn\'t in the shop). Untick “Change their price list too”.', ar: 'قايمة أسعارهم مش هتتغيّر للشغلانة دي (المنتج مش في الموقع). شيل علامة «وغيّر قايمة أسعارهم كمان».' },
  hinvExtraLess: { en: 'Their invoice is less than our jobs: fix a job\'s price, or record a discount from “Return or discount”.', ar: 'فاتورتهم أقل من شغلنا: صلّح سعر شغلانة، أو سجّل خصم من «مرتجع أو خصم».' },
  hinvExtraReason: { en: 'Write what the extra charge is for (delivery, a rush job…).', ar: 'اكتب المصاريف الزيادة دي على إيه (توصيل، شغل مستعجل…).' },
  hinvGone: { en: 'That invoice isn\'t recorded.', ar: 'الفاتورة دي مش متسجّلة.' },
  hinvNotDisputed: { en: 'That invoice has no difference waiting for a corrected one.', ar: 'الفاتورة دي مفيهاش فرق مستني فاتورة مصحّحة.' },
  hinvPhoto: { en: 'The photo of the invoice didn\'t go: send a JPG, PNG or WebP picture.', ar: 'صورة الفاتورة ما اتبعتتش: ابعت صورة JPG أو PNG أو WebP.' },
};
Object.assign(require('./i18n').MESSAGES, WORDS);

/** Everything both the route and its approval check need, from the app's own helpers. */
function helpers(deps) {
  const { store, HttpError, finSettings, finToday = () => finance.dayOf(new Date().toISOString()) } = deps;
  const enAr = deps.enAr || ((en, ar) => ({ en, ar }));
  const money = (n, l) => (deps.moneyIn ? deps.moneyIn(n, l) : String(n));
  const photoDir = () => path.join(deps.dataDir || '.', 'house-invoices');
  const partyOf = (id) => {
    const p = finance.partyOf(store.db, String(id || ''));
    if (!p) throw new HttpError(404, 'partyNotFound');
    return p;
  };
  /** Charges in an invoice still waiting for Management (but not the one being applied now). */
  const waitingCharges = (req) => {
    const mine = req && req.adminWho && req.adminWho.approvalId;
    const out = new Set();
    for (const a of store.db.approvals || []) {
      if (a.status !== 'pending' || a.action !== KEY || a.id === mine || !a.body || !Array.isArray(a.body.chargeIds)) continue;
      for (const id of a.body.chargeIds) out.add(String(id));
    }
    return out;
  };
  /** The body checked against the shop as it is now: { plan, party } (400 / 404 / 409 thrown). */
  const planOf = (req) => {
    const b = req.body || {};
    const party = partyOf(b.partyId);
    const r = hinv.cleanInvoice(store.db, b, { party, findItem: (id) => store.findItem(id), products: deps.products ? deps.products() : [], waiting: waitingCharges(req) });
    if (r.error) throw new HttpError(['hinvJobMatched', 'hinvJobWaiting', 'hinvDuplicate', 'hinvJobGone'].includes(r.error) ? 409 : 400, r.error, { ...(r.params || {}), ...(r.field ? { field: r.field } : {}) });
    // The month lock (D-56): what the invoice writes in the books, on its own day (an extra charge) or the job's (a fix).
    if (r.plan.extra) deps.lockCheck(r.plan.inv.date);
    if (r.plan.fix) deps.lockCheck(r.plan.fix.charge.date || finance.dayOf(r.plan.fix.charge.createdAt));
    return { plan: r.plan, party };
  };
  /** In words, for the activity log and Management's approval card. */
  const said = (inv, party) => {
    const why = (l) => {
      if (inv.how === 'fix') return l === 'ar' ? `، سعر ${inv.fix.orderNo ? `⁦#${inv.fix.orderNo}⁩` : 'شغلانة'} ${money(inv.fix.was, 'ar')} ← ${money(inv.fix.amount, 'ar')}${inv.fix.priceList ? ' (وقايمة أسعارهم)' : ''}` : `, the price of ${inv.fix.orderNo ? `#${inv.fix.orderNo}` : 'a job'} ${money(inv.fix.was, 'en')} → ${money(inv.fix.amount, 'en')}${inv.fix.priceList ? ' (and their price list)' : ''}`;
      if (inv.how === 'extra') return l === 'ar' ? `، مصاريف زيادة ${money(inv.extra.amount, 'ar')}: ${inv.extra.reason}` : `, an extra charge of ${money(inv.extra.amount, 'en')}: ${inv.extra.reason}`;
      if (inv.how === 'dispute') return l === 'ar' ? `، مش موافقين على فرق ${money(inv.disputed, 'ar')}` : `, a difference of ${money(inv.disputed, 'en')} not accepted`;
      return '';
    };
    const n = inv.chargeIds.length;
    return enAr(`Invoice no. ${inv.no} from ${party.name}: ${money(inv.total, 'en')}, ${n} job${n === 1 ? '' : 's'} matched${why('en')}`,
      `فاتورة رقم ${inv.no} من ${party.name}: ${money(inv.total, 'ar')}، ${n} شغلانة اتطابقت${why('ar')}`);
  };
  /** A photo sent as a data: address (JPG, PNG or WebP), made small: a WebP buffer. */
  const photoOf = async (dataUrl) => {
    const m = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(dataUrl || ''));
    if (!m || !deps.sharp) throw new HttpError(400, 'hinvPhoto');
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length < 100 || buf.length > 8 * 1024 * 1024) throw new HttpError(400, 'hinvPhoto');
    try {
      const s = deps.sharp();
      const meta = await s(buf, { limitInputPixels: 80e6 }).metadata();
      if (!['jpeg', 'png', 'webp'].includes(meta.format)) throw new Error('type');
      return await s(buf, { limitInputPixels: 80e6 }).rotate().resize(1800, 1800, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
    } catch (e) {
      throw new HttpError(400, 'hinvPhoto');
    }
  };
  const refOk = (ref) => /^[a-f0-9]{32}$/.test(String(ref || '')) && fs.existsSync(path.join(photoDir(), `held-${ref}.webp`));
  /** The photo of a request kept for Management: saved now, its body carries only its name (the approval stays small). */
  const holdPhoto = async (req) => {
    const b = req.body || {};
    if (!b.photo) return;
    const buf = await photoOf(b.photo);
    const ref = crypto.randomBytes(16).toString('hex');
    fs.mkdirSync(photoDir(), { recursive: true });
    fs.writeFileSync(path.join(photoDir(), `held-${ref}.webp`), buf);
    const { photo, ...rest } = b;
    req.body = { ...rest, photoRef: ref };
  };
  /** Saved: the invoice, its photo, the charges marked. Returns { invoice }. */
  const save = async (req) => {
    planOf(req); // (refused now, before a photo is made, when it can't be saved)
    const b = req.body || {};
    let buf = null;
    if (b.photo) buf = await photoOf(b.photo);
    else if (b.photoRef && refOk(b.photoRef)) buf = fs.readFileSync(path.join(photoDir(), `held-${b.photoRef}.webp`));
    const id = crypto.randomUUID();
    const w = req.adminWho || {};
    let party;
    const out = store.mutate((db) => {
      const { plan, party: p } = planOf(req);
      party = p;
      const r = hinv.apply(db, plan, { id, at: new Date().toISOString(), by: w.id || null, byName: deps.whoName ? deps.whoName(req) : null, ...(w.approvalId ? { approvedBy: w.approvedBy || null } : {}), ...(buf ? { photo: `${id}.webp` } : {}) });
      if (r.error) throw new HttpError(409, r.error, r.params || {});
      return r.inv;
    });
    if (buf) {
      fs.mkdirSync(photoDir(), { recursive: true });
      fs.writeFileSync(path.join(photoDir(), `${id}.webp`), buf);
      if (b.photoRef) fs.rmSync(path.join(photoDir(), `held-${b.photoRef}.webp`), { force: true });
    }
    req.res.locals.summary = said(out, party);
    return { invoice: out };
  };
  const overLimit = (amount, partyId) => finance.round2(Number(amount) + hinv.addedOn(store.db, partyId, finToday())) > Number((finSettings ? finSettings() : { payLimit: 5000 }).payLimit || 0);
  return { partyOf, planOf, said, save, holdPhoto, overLimit, photoDir, waitingCharges, money, enAr };
}

/**
 * The approval check (src/app.js APPROVAL_CHECKS): a team member's invoice is saved at once unless what it adds to their
 * account (a price raised, an extra charge; with what invoices added today) is over Management's limit, or its date is
 * one only Management may enter; then it waits, as payments do (addition 6).
 */
function approvalChecks(deps) {
  const h = helpers(deps);
  const dateOk = deps.dateOkFor || ((req, day) => {
    const w = req.adminWho;
    if (!w || w.role === 'owner' || (w.perms && w.perms.has('approvals'))) return true;
    const today = deps.finToday ? deps.finToday() : finance.dayOf(new Date().toISOString());
    return day <= today && day >= finance.addDays(today, -45);
  });
  return {
    [KEY]: async (req) => {
      const { plan, party } = h.planOf(req);
      if (!dateOk(req, plan.inv.date) || (plan.added > 0.004 && h.overLimit(plan.added, party.id))) {
        await h.holdPhoto(req);
        return { about: h.said(plan.inv, party) };
      }
      return { answer: await h.save(req) };
    },
  };
}

function mount(app, deps) {
  const { store, guard, HttpError, express } = deps;
  const h = helpers(deps);
  const rowOfApproval = (a) => {
    const b = a.body || {};
    return { approvalId: a.id, at: a.at, by: (a.by && a.by.name) || '', no: String(b.no || ''), date: b.date || null, total: finance.amountOf(b.total, { min: 0, max: 1e8 }) || 0, chargeIds: Array.isArray(b.chargeIds) ? b.chargeIds.map(String) : [], how: b.how || null };
  };
  app.get('/api/admin/house-invoices', guard, (req, res) => {
    const p = h.partyOf(req.query.partyId);
    if (p.kind !== 'house') throw new HttpError(400, 'hinvHouseOnly');
    const db = store.db;
    const waiting = (db.approvals || []).filter((a) => a.status === 'pending' && a.action === KEY && a.body && a.body.partyId === p.id).map(rowOfApproval);
    const held = new Set(waiting.flatMap((w) => w.chargeIds));
    const open = hinv.openCharges(db, p.id).map((c) => {
      const f = c.itemId ? store.findItem(c.itemId) : null;
      const it = f && f.item;
      const product = (deps.products ? deps.products() : []).find((x) => x.id === ((it && it.productId) || c.productId));
      return {
        id: c.id, date: c.date, orderNo: c.orderNo || '', text: c.text || '', productId: c.productId || null, sides: c.sides || 1, pieces: c.pieces || 1, process: c.process || null,
        amount: Number(c.amount) || 0, priced: c.priced !== false, ...(c.redo ? { redo: true } : {}), ...(held.has(c.id) ? { waiting: true } : {}),
        size: it && it.size ? (it.size.label || it.size.id || it.size) : null, canList: Boolean(product),
      };
    });
    const summary = finance.partySummary(db, p, deps.finToday ? deps.finToday() : finance.dayOf(new Date().toISOString()));
    res.json({
      party: { id: p.id, name: p.name, houseId: p.houseId }, open, balance: summary.balance,
      invoices: hinv.invoicesOf(db, p.id).slice(0, 50), disputes: hinv.disputesOf(db, p.id), waiting,
      payLimit: (deps.finSettings ? deps.finSettings() : { payLimit: 5000 }).payLimit,
    });
  });
  app.post('/api/admin/house-invoices', guard, express.json({ limit: '12mb' }), async (req, res) => {
    const out = await h.save(req);
    res.status(201).json(out);
  });
  app.post('/api/admin/house-invoices/:id/corrected', guard, express.json({ limit: '1kb' }), (req, res) => {
    const w = req.adminWho || {};
    let party;
    const out = store.mutate((db) => {
      const r = hinv.correct(db, req.params.id, { no: (req.body || {}).no, at: new Date().toISOString(), byName: deps.whoName ? deps.whoName(req) : w.name });
      if (r.error) throw new HttpError(r.error === 'hinvGone' ? 404 : 409, r.error);
      party = finance.partyOf(db, r.inv.partyId) || { name: '' };
      return r.inv;
    });
    res.locals.summary = h.enAr(`Corrected invoice from ${party.name} for no. ${out.no}: the difference of ${h.money(out.disputed, 'en')} is closed`, `فاتورة مصحّحة من ${party.name} لفاتورة رقم ${out.no}: فرق ${h.money(out.disputed, 'ar')} اتقفل`);
    res.json({ invoice: out });
  });
  app.get('/api/admin/house-invoices/:id/photo', guard, (req, res) => {
    const v = (store.db.houseInvoices || []).find((x) => x.id === req.params.id && !x.void);
    if (!v || !v.photo) throw new HttpError(404, 'notFound');
    const file = path.join(h.photoDir(), path.basename(v.photo));
    if (!fs.existsSync(file)) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'private, max-age=3600');
    res.type('image/webp').send(fs.readFileSync(file));
  });
  return { approvalChecks: approvalChecks(deps) };
}

module.exports = { mount, approvalChecks, WORDS, KEY };
