'use strict';

const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const os = require('os');
const express = require('express');
const { pipeline: streamPipeline } = require('stream/promises');
const { Transform } = require('stream');
const { Store } = require('./store');
const {
  PRODUCTS,
  CATEGORIES,
  CURRENCY,
  MOCKUP_WIDTH,
  MOCKUP_HEIGHT,
  EXTRA_SIDE_PRICE,
  SHIPPING_FLAT,
  FREE_SHIPPING_OVER,
  deliveryPrices,
  setDeliveryProvider,
  getProduct,
  priceFor,
  cleanOptions,
  optionsPrice,
  paperPrice,
  shippingFor,
  DELIVERY_DAYS,
  expressFee,
  deliveryFor,
  businessDaysAfter,
  round2,
  printAreaFor,
  placedAreaFor,
  printWidthFor,
  printHeightFor,
  REPEATS,
  matchSize,
  matchColor,
  variantColumns,
  pageSides,
} = require('./products');
const { GOVERNORATES, normalizeEgyptMobile } = require('./egypt');
const { coverPrice } = require('./pack-price');
const i18n = require('./i18n');
const { FIELDS, langOf, format } = i18n;
const roles = require('./roles');
const { PROTECTED } = require('./owners');
const plans = require('./plans');
const skus = require('./sku');
const printers = require('./printers');
const marketingRoutes = require('./marketing-routes');
const acctRoutes = require('./acct-routes'); // acct: «الدفاتر» (#142)
const warehouseRoutes = require('./warehouse-routes'); // wh: «المخزن» (#202)
const houseInvoiceRoutes = require('./house-invoice-routes'); // ni: «سجّل فاتورتهم» (#240)
const warehouse = require('./warehouse'); // wh:
const whIn = require('./wh-receive'); // wh: stage 2, receiving
const whHouse = require('./wh-house'); // wh: stage 3, our blanks at printers & workshops
const stats = require('./stats');
// Loaded on first use: the shop keeps working even if the image library cannot load on a server.
const thumbs = require('./thumbs');
const ai = require('./ai');
const notify = require('./notify');
const teamReports = require('./team-reports'); // («بلّغ الفريق التقني», #386)
const dispatch = require('./dispatch');
const accounting = require('./accounting');
const finance = require('./finance');
const { amountText, commaAsDecimal } = require('../public/js/amount-text.js');
const stock = require('./stock');
const bgremove = require('./bgremove');
const coupons = require('./coupons');
const customers = require('./customers');
const { staffPassword } = require('./passwords');
const oauth = require('./oauth');
const importer = require('./importer');
const assets = require('./assets');
const embroidery = require('./embroidery');
const gloss = require('./gloss'); // ed: #340 (was #306): the server's side of the finish layers lives in src/gloss.js (the switch itself is src/finishes.js)
// Finishes on letterheads and folders (#340): the passes, prices and refusals; built switched off (FINISHES=on).
const finishesMod = require('./finishes');
const finishWork = require('./finish-work'); // (#340 F3: the order of work and the finish files' names)
const readyFields = require('./fields'); // (#342: ready designs' fields, recognised in uploaded PSDs)
// #337: «اعملها تاني» by piece (the customer's pick, Management's, the check's).
const remakePieces = require('./remake-pieces');
const remakeTicks = require('./remake-ticks');
/** The button a remake refusal names: the one of the screen the request came from. */
const REMAKE_BUTTON = { problems: { en: 'Make it again', ar: 'اعملها تاني' }, check: { en: 'Problem: redo it', ar: 'فيه مشكلة: يتعاد' }, houseJobs: { en: 'Has a problem', ar: 'فيها مشكلة' }, plan: { en: 'Problem', ar: 'فيها مشكلة' } };
/**
 * #337 Part B (Management, 5 Dec 2026): a work plan's job checked with a problem says which of its part's pieces go back
 * (`pieces` on its last redo, `src: 'check'`). Until the job is checked fine, its next send, charge and hand-over slip are
 * those pieces only. (A customer's remake of a planned item keeps sending each job whole, as before.)
 */
function jobPick(job) {
  const r = job && !job.done ? (job.redos || []).slice(-1)[0] : null;
  return r && r.src === 'check' && Array.isArray(r.pieces) && r.pieces.length ? r.pieces : null;
}
/** A job's lines with their keys: its part's (key, qty), or the pieces being made again. */
function jobKeyLines(item, plan, job) {
  const part = ((plan && plan.parts) || []).find((p) => p.id === job.part);
  const all = part ? part.lines.filter((l) => l.qty > 0).map((l) => ({ key: l.key, qty: l.qty })) : [];
  const pick = jobPick(job);
  if (!pick) return all;
  const got = new Map(pick.map((p) => [Number(p.key), Number(p.qty)]));
  return all.filter((l) => got.has(l.key)).map((l) => ({ key: l.key, qty: Math.min(l.qty, got.get(l.key)) }));
}
/** plans.partLines for a job: the part's lines, cut to the pieces being made again (#337 Part B). */
function jobLines(item, plan, job, copies) {
  const all = plans.partLines(item, plan, job.part, copies);
  if (!jobPick(job)) return all;
  const part = plan.parts.find((p) => p.id === job.part);
  const keys = part.lines.filter((l) => l.qty > 0).map((l) => l.key);
  const got = new Map(jobKeyLines(item, plan, job).map((l) => [l.key, l.qty]));
  return all.map((l, i) => (got.has(keys[i]) ? { ...l, qty: got.get(keys[i]) } : null)).filter(Boolean);
}
/** Does this job's check ask which pieces: more than one piece or pack, and not a names list, a photo set or a book. */
const jobTakesPieces = (item, plan, job) => remakePieces.takesPieces(item) && jobKeyLines(item, plan, job).reduce((n, l) => n + l.qty, 0) > 1;
/** The pieces field's rows for a job: [{ key, qty, of (the part's or remade count), color, size, pack }], or null. */
function jobPieceLines(item, plan, job) {
  if (!jobTakesPieces(item, plan, job)) return null;
  const lim = jobKeyLines(item, plan, job);
  const v = remakePieces.view(item, lim) || [];
  return v.map((l) => ({ ...l, of: l.qty }));
}
/** The pieces field's rows at an item's check (no plan): all its lines, or a remake's own pieces; null for one piece. */
function itemCheckLines(item) {
  if (!remakePieces.takesPieces(item)) return null;
  const pick = item.redo && item.redo.pieces && item.house && item.house.state === 'back' ? item.redo.pieces : null;
  if (pick && remakePieces.count(pick) < 2) return null;
  return (remakePieces.view(item, pick || remakePieces.lines(item).map((l) => ({ key: l.key, qty: l.qty }))) || []).map((l) => ({ ...l, of: l.qty }));
}
/** A job's pieces being made again, with their words and the part's count (`of`), for its cell and row. */
function jobRedoView(item, plan, job) {
  const pick = jobPick(job);
  if (!pick) return null;
  const part = plan.parts.find((p) => p.id === job.part);
  const partOf = new Map((part ? part.lines : []).map((l) => [l.key, l.qty]));
  return { pieces: (remakePieces.view(item, pick) || []).map((l) => ({ ...l, of: partOf.get(l.key) || l.of })), count: remakePieces.count(pick), of: part ? part.lines.reduce((n, l) => n + l.qty, 0) : 0 };
}
/** A stored side that is a mask (a #306 gloss layer or a #340 finish layer): no printed side, no picture of its own. */
const isMaskSide = (sd) => gloss.isGlossSide(sd) || finishesMod.isFinishSide(sd);
/** The id of a mask layer ('gloss-front', 'fin-hotfoil-gold-front')? */
const isMaskId = (id) => gloss.isGlossId(id) || finishesMod.isFinishId(id);
let laserModule = null;
const laserFiles = new Proxy({}, { get: (_, key) => (laserModule ||= require('./laser'))[key] });

// The product manager's changes (admin → Products) are laid over the products as written,
// then the prices the owner changed over the built-in ones.
const catalog = require('./catalog');
const productsMod = require('./products');
catalog.init(PRODUCTS, { embroidery: productsMod.EMBROIDERY, embroideryFor: productsMod.embroideryFor, scalePrice: productsMod.scalePrice });
accounting.initPricing(PRODUCTS, EXTRA_SIDE_PRICE);
const { Library, CATEGORIES: DESIGN_CATEGORIES, catalogChanged: libraryCatalogChanged, hasArtwork, SEED: LIBRARY_SEED } = require('./library');
const { Views, ViewError } = require('./views');
const preview = require('./preview');
const licensed = require('./licensed');
const { Backups } = require('./backup');
// Zip uploads of designs (admin): loaded when first used.
let designUploadMod = null;
const designUpload = new Proxy({}, { get: (t, k) => (designUploadMod ||= require('./design-upload'))[k] });
const security = require('./security');
const ledger = require('./ledger'); // (#298: what an item has really used)
const books = require('./books');
const cartoon = require('./cartoon');
const billReader = require('./bill-reader');
const transferReader = require('./transfer-reader');
const billLearning = require('./bill-learning');
const wordsRoutes = require('./words-routes');
const photoProductRoutes = require('./photo-product-routes');
const fanFiles = require('./fan-files');
// Print production's file modules (28 Nov 2026): flat sheets with fold marks, cut lines, book cover spread.
const foldSheets = require('./fold-sheets');
const cutLines = require('./cut-lines');
// The lanterns' workshop packs (owner's must, 29 Nov: #84): their drawings and an order's name in one ZIP.
const lanternPack = require('./lantern-pack');
const bookCover = require('./book-cover');
const calendarGrid = require('./calendar-grid');
const captchaMod = require('./captcha');
let sharpModule = null;
const sharp = () => (sharpModule ||= require('sharp'));
// (heic-convert, owner's OK 5 Dec 2026, #338: its decoder is plain JavaScript, so it runs in a thread of its own, #360.)
let heicModule;
const heicWorker = () => (heicModule ||= require('./heic-convert-worker'));
let printfilesModule = null;
const printfiles = new Proxy({}, { get: (_, key) => (printfilesModule ||= require('./printfiles'))[key] });
const artwork = require('./artwork');
// Name lists (variable data): loaded on first use.
let mergeModule = null;
const merge = new Proxy({}, { get: (_, key) => (mergeModule ||= require('./merge'))[key] });
let mergeDataModule = null;
const mergeData = new Proxy({}, { get: (_, key) => (mergeDataModule ||= require('./merge-data'))[key] });

/** Short hash of every file under dir: changes whenever the site's code or assets change. */
function siteVersion(dir) {
  const h = crypto.createHash('sha1');
  const walk = (d) => {
    for (const name of fs.readdirSync(d).sort()) {
      const f = path.join(d, name);
      const st = fs.statSync(f);
      if (st.isDirectory()) walk(f);
      else if (/\.(js|css|html|json)$/.test(name)) h.update(name).update(fs.readFileSync(f));
    }
  };
  walk(dir);
  return h.digest('hex').slice(0, 10);
}

/** Production steps every single item moves through, in order. */
const ITEM_STATUSES = ['queued', 'printing', 'printed', 'shipped'];
/** Before production: the shop checks it, the customer approves a new proof, or changes are needed. */
const REVIEW_STATUSES = ['review', 'awaiting_approval', 'changes_requested'];

const MAX_EDITOR_JSON_BYTES = 40 * 1024 * 1024;
// merge: a name list's pictures, one per copy (up to 1,000 of them).
const UPLOAD_LIMITS = { print: 60 * 1024 * 1024, preview: 8 * 1024 * 1024, svg: 40 * 1024 * 1024, source: 60 * 1024 * 1024, merge: 150 * 1024 * 1024, photo: 15 * 1024 * 1024, thumb: 300 * 1024 };
// Sides: front/back, and the two mugs of the couple mugs set.
const FILE_RE = /^(front|back|mug1|mug2|emb|p\d{1,2})-(print|preview)\.png$|^gloss-(front|back)-print\.png$|^fin-(spotuv|raisedgloss|raisedfoil-(gold|silver|rosegold|holo|glitter)|hotfoil-(gold|silver|rosegold|holo|glitter|white))-(front|back)-print\.png$|^(front|back|p\d{1,2})-overlay\.png$|^(front|back|mug1|mug2)-merge-base\.png$|^(front|back|mug1|mug2|emb|p\d{1,2})-design\.svg$|^(front|back|mug1|mug2)-merge\.bin$|^src-\d{1,2}\.(png|jpg|webp)$|^(photo|thumb)-\d{3}\.jpg$/; // ed: raised gloss (#306): a gloss layer uploads only its mask, gloss-<side>-print.png; a finish layer (#340) its mask, fin-<pass>-<side>-print.png
const SIGNATURES = {
  png: (b) => b.subarray(0, 8).equals(PNG_SIGNATURE),
  jpg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  webp: (b) => b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP',
};
const MAX_ITEMS_PER_ORDER = 50;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
// An address that can receive mail (no "a@b..com", "a@b.com," or a final dot); the same pattern in
// src/customers.js and src/dispatch.js. cleanEmail drops what a phone adds at the end (".", ",").
const EMAIL_RE = /^(?!.*\.\.)[^\s@,;<>()"]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)*\.[A-Za-z]{2,}$/;
const cleanEmail = (v) => String(v == null ? '' : v).trim().replace(/[.,;\s]+$/, '');

/** An error whose message is a translatable key from src/i18n.js. */
class HttpError extends Error {
  constructor(status, key, params = {}) {
    super(key);
    this.status = status;
    this.key = key;
    this.params = params;
  }
}

const t = (en, ar) => ({ en, ar });
const FILE_LABELS = { print: t('print file', 'ملف الطباعة'), preview: t('preview', 'صورة المعاينة') };

/** Check an uploaded file's type and size; returns its kind. */
function checkUpload(name, buf) {
  // Name lists: the background and the names (many PNGs back to back) are print files too.
  // Photo prints: the print-ready JPEG of each photo and its small picture.
  if (/^(photo|thumb)-\d{3}\.jpg$/.test(name)) {
    const k = name.startsWith('photo-') ? 'photo' : 'thumb';
    if (buf.length > UPLOAD_LIMITS[k]) throw new HttpError(413, 'uploadTooLarge');
    if (buf.length < 16 || !SIGNATURES.jpg(buf)) throw new HttpError(400, 'badImage');
    return k;
  }
  const kind = name.startsWith('src-') ? 'source' : name.endsWith('.svg') ? 'svg' : name.endsWith('-merge.bin') ? 'merge' : name.includes('-print') || name.includes('-merge') || name.includes('-overlay') ? 'print' : 'preview';
  if (buf.length > UPLOAD_LIMITS[kind]) throw new HttpError(413, 'uploadTooLarge');
  if (kind === 'source') {
    const ext = name.split('.').pop();
    if (buf.length < 16 || !SIGNATURES[ext](buf)) throw new HttpError(400, 'badImage');
  } else if (kind === 'svg') {
    const head = buf.subarray(0, 512).toString('utf8');
    if (!/<svg[\s>]/.test(head) && !/^\s*<\?xml/.test(head)) throw new HttpError(400, 'badImage');
  } else if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new HttpError(400, 'badImage');
  }
  return kind;
}

const sha = (v) => crypto.createHash('sha256').update(String(v)).digest('hex');

/** A JPEG whose header says `dpi` (JFIF density); a JFIF header is added when there is none. */
function jpegWithDpi(buf, dpi) {
  const out = Buffer.from(buf);
  if (out.length > 20 && out[2] === 0xff && out[3] === 0xe0 && out.subarray(6, 11).toString('latin1') === 'JFIF\0') {
    out[13] = 1; // dots per inch
    out.writeUInt16BE(dpi, 14);
    out.writeUInt16BE(dpi, 16);
    return out;
  }
  const app0 = Buffer.from([0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x01, dpi >> 8, dpi & 255, dpi >> 8, dpi & 255, 0x00, 0x00]);
  return Buffer.concat([out.subarray(0, 2), app0, out.subarray(2)]);
}

/** Nested deeper than `depth`, or more than `most` values (walked without recursion: no stack overflow on a hostile body). */
function nestedTooDeep(root, depth = 20, most = 50000) {
  const stack = [[root, 0]];
  let seen = 0;
  while (stack.length) {
    const [v, d] = stack.pop();
    if (++seen > most || d > depth) return true;
    if (v && typeof v === 'object') for (const x of Object.values(v)) stack.push([x, d + 1]);
  }
  return false;
}

function cleanString(value, field, { max = 200, required = true, lines = ' ' } = {}) {
  // Invisible characters (zero-width, direction marks pasted from phones) don't count as text.
  // One line: line breaks, tabs and other control characters become a space (an address's lines: `lines`),
  // so a pasted name can't add lines of its own to the shop's WhatsApp alert or emails (QA tester 2, 25 Nov).
  const s = typeof value === 'string'
    ? value.replace(/[\u115f\u1160\u200b-\u200f\u202a-\u202e\u2060-\u2069\u2800\u3164\ufeff\uffa0]/g, '')
      .replace(/\s*(?:\r\n|[\r\n\u0085\u2028\u2029])+\s*/g, lines).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/[ \t]{2,}/g, ' ').trim()
    : '';
  if (required && !s) throw new HttpError(400, 'fieldRequired', { field: FIELDS[field] });
  // (A name says something: "ـــ", vowel marks or dots alone aren't one. QA 25 Nov.)
  if (field === 'name' && s && !/[\p{L}\p{N}]/u.test(s.replace(/\u0640/g, ''))) throw new HttpError(400, 'fieldRequired', { field: FIELDS[field] });
  // At least two letters, as an account asks for (QA 26 Nov: "م" ordered fine, then "Save your orders" refused it with
  // no box to fix it in).
  if (field === 'name' && s && s.replace(/[^\p{L}\p{N}]/gu, '').length < 2) throw new HttpError(400, 'nameShort');
  if (s.length > max) throw new HttpError(400, 'fieldTooLong', { field: FIELDS[field] });
  return s;
}

const heightIn = (side) => round2((side.printWidthIn * side.printArea.h) / side.printArea.w);
/**
 * Where the customer moved the print area (garments and bags with a moveZone),
 * kept inside the zone; { dx, dy } in mockup units, or null for the standard spot.
 */
function cleanOffset(product, side, sizeId, offset) {
  const z = side.moveZone;
  if (!z || !offset || typeof offset !== 'object') return null;
  const a = printAreaFor(product, side.id, sizeId);
  const clamp = (v, lo, hi) => Math.round(Math.min(Math.max(Number(v) || 0, Math.min(lo, 0)), Math.max(hi, 0)));
  const dx = clamp(offset.dx, z.x - a.x, z.x + z.w - a.w - a.x);
  const dy = clamp(offset.dy, z.y - a.y, z.y + z.h - a.h - a.y);
  // The half-centimetres the customer was shown («٢ سم شمال»), kept to be printed as said (#117); checked in offsetCm.
  const half = (v) => (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 100 && Number.isInteger(v * 2) ? v : null);
  const cm = offset.cm && typeof offset.cm === 'object' && half(offset.cm.x) !== null && half(offset.cm.y) !== null ? { x: offset.cm.x, y: offset.cm.y } : null;
  return dx || dy ? { dx, dy, ...(cm ? { cm } : {}) } : null;
}
/** Embroidery: the stitch box moved from its standard spot, kept on the side's printable zone. */
/**
 * Embroidery is a layer of its own ('emb') on the side it is stitched on (the front):
 * that side can be printed too, and the other sides print as usual.
 */
const EMB = 'emb';
/** Its name: "Front embroidery" / "تطريز الأمام". */
const embSideName = (host) => ({ en: `${pickEnName(host.name)} embroidery`, ar: `تطريز ${(host.name && host.name.ar) || ''}`.trim() });
function pickEnName(n) { return n && typeof n === 'object' ? n.en || '' : String(n || ''); }
/** How many sides of the product carry something (the embroidery counts as the side it is on). */
function decoratedSides(d) {
  // Printed sides only: embroidery is its own price (the product's embroidery surcharge, set in the dashboard), so a
  // side that is only stitched is not a printed side (Management, 1 Dec 2026, QA #159: front embroidery + back print
  // is one printed side + embroidery, 600, not 700).
  return Math.max(1, new Set((d.sides || []).filter((sd) => sd.process !== 'embroidery' && sd.process !== 'spot-uv' && sd.process !== 'finish' && sd.ink !== false).map((sd) => sd.on || sd.id)).size); // ed: raised gloss (#306): a gloss layer is no printed side
}
/** The side that is embroidered (the others print as usual); null for printed designs. Older designs had only that side. */
function embSideOf(d) {
  return d && d.method === 'embroidery' ? d.embSide || (d.sides && d.sides[0] && d.sides[0].id) || null : null;
}
function cleanEmbOffset(side, emb, offset) {
  const z = side.moveZone || side.printArea;
  if (!offset || typeof offset !== 'object') return null;
  const a = emb.area;
  const clamp = (v, lo, hi) => Math.round(Math.min(Math.max(Number(v) || 0, Math.min(lo, 0)), Math.max(hi, 0)));
  const dx = clamp(offset.dx, z.x - a.x, z.x + z.w - a.w - a.x);
  const dy = clamp(offset.dy, z.y - a.y, z.y + z.h - a.h - a.y);
  return dx || dy ? { dx, dy } : null;
}
/** "3 cm lower, 2 cm left" */
function placementEn(o) {
  const parts = [];
  if (o.y) parts.push(`${Math.abs(o.y)} cm ${o.y > 0 ? 'lower' : 'higher'}`);
  if (o.x) parts.push(`${Math.abs(o.x)} cm ${o.x > 0 ? 'right' : 'left'}`);
  return parts.join(', ');
}
/** The same offset in centimetres on the product (positive = right / lower), for the printer. */
function offsetCm(product, side, sizeId, o) {
  if (!o) return null;
  const perCm = printAreaFor(product, side.id, sizeId).w / (side.printWidthIn * 2.54);
  // (Halves away from zero, left the same as right, as the editor says it: #117.)
  const r = (v) => (Math.sign(v) * Math.round(Math.abs(v / perCm) * 2)) / 2 || 0;
  const own = { x: r(o.dx), y: r(o.dy) };
  // What the customer was shown wins when it is within half a centimetre of ours: the page and the server measure from
  // slightly different numbers, and at a limit one said «٢ سم» while 2.5 cm was printed (#117, QA 1 Dec).
  const shown = o.cm;
  return shown && Math.abs(shown.x - own.x) <= 0.5 && Math.abs(shown.y - own.y) <= 0.5 ? { x: shown.x || 0, y: shown.y || 0 } : own;
}

// ---------- Places for a customer's details ----------
// "{Name}", "{الاسم}"… in the shop's ready designs (a team's business cards): a name list fills them, or the
// customer types the real words. Only these count as unfilled places, never any text in braces.
/** Arabic letters (any of the Arabic blocks and presentation forms). */
const ARABIC_LETTERS = /[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/;
const FIELD_RE = /\{\s*[\p{L}\p{N}_][^{}\n]{0,39}\}/gu;
const fieldKey = (tok) => String(tok).slice(1, -1).trim().replace(/\s+/g, ' ').toLowerCase();
let fieldsCache = { from: null, list: [] };
function fieldsOf(designs) {
  const out = new Map();
  const walk = (o) => {
    if (!o || typeof o !== 'object') return;
    if (Array.isArray(o)) return o.forEach(walk);
    if (typeof o.text === 'string') for (const m of o.text.matchAll(FIELD_RE)) if (!out.has(fieldKey(m[0]))) out.set(fieldKey(m[0]), m[0]);
    for (const k of ['items', 'objects']) if (Array.isArray(o[k])) walk(o[k]);
  };
  walk(designs);
  return [...out.values()];
}

/** A pack size's marks for the cart, order and invoice: "100 cards" × 2 is 200 copies, not 2 pieces. */
const packOf = (z) => (z && z.pack ? { pack: true, ...(z.copies ? { copies: z.copies } : {}), ...(z.unit ? { unit: z.unit } : {}) } : {});
/** An item's one size with its pack marked ({ pack, copies, unit }), from the product as it is now. */
function sizeWithPack(productId, size) {
  if (!size || typeof size !== 'object' || size.pack) return size;
  const p = getProduct(productId);
  const z = p && (p.sizes || []).find((x) => x.id === size.id);
  return z && z.pack ? { ...size, ...packOf(z) } : size;
}
/** Quantity lines with their packs marked, from the product as it is now (designs saved before the marks too). */
function withPacks(productId, lines) {
  if (!Array.isArray(lines)) return lines || null;
  const p = getProduct(productId);
  if (!p) return lines;
  return lines.map((l) => {
    const z = l && l.size && p.sizes.find((x) => x.id === l.size.id);
    return z && z.pack ? { ...l, size: { ...l.size, ...packOf(z) } } : l;
  });
}

/** Quantity lines without what they cost: proofs and saved designs are seen by the team (design ids, proof
 *  links), who may not see amounts. The customer's cart and order pages work out their prices elsewhere. */
// eslint-disable-next-line no-unused-vars
const withoutLinePrices = (lines) => (Array.isArray(lines) ? lines.map(({ unitPrice, packPrice, lineTotal, price, ...l }) => l) : lines);

function publicProduct(p) {
  return { ...p, sides: p.sides.map((s) => ({ ...s, printHeightIn: heightIn(s) })) };
}

function orderStatus(order) {
  if (order.cancelled) return 'cancelled'; // (cancelled by the shop before shipping: QA #9)
  const statuses = order.items.map((i) => i.status);
  if (order.shipment && order.shipment.deliveredAt) return 'delivered';
  // (#337: once the order has shipped, a new piece being made again keeps it "shipped": the first parcel is on its way.)
  const out = Boolean(order.shipment && order.shipment.shippedAt);
  if (out && order.items.every((i) => i.status === 'shipped' || (i.again && !i.again.shippedAt))) return 'shipped';
  if (order.items.some((i) => REVIEW_STATUSES.includes(i.status))) return 'in_review';
  if (statuses.every((s) => s === 'shipped')) return 'shipped';
  if (statuses.every((s) => s === 'queued')) return 'received';
  return 'in_production';
}

const pickEn = (v) => (v && typeof v === 'object' ? v.en : v);

function governorate(id) {
  return GOVERNORATES.find((g) => g.id === id) || null;
}

/**
 * QA #334: a remake from «مشاكل العملاء» keeps the customer's problem kind as a key and her note apart, so each reader sees
 * the kind in their own language (the same words as the dashboard's «prb.kind.*»).
 */
const REDO_KINDS = {
  print: { en: 'The print doesn\'t match the design', ar: 'الطباعة مش زي التصميم' },
  damaged: { en: 'Arrived broken or damaged', ar: 'وصلت مكسورة أو فيها عيب' },
  wrong: { en: 'Wrong size or colour', ar: 'مقاس أو لون غلط' },
  missing: { en: 'A piece is missing', ar: 'قطعة ناقصة' },
  other: { en: 'Something else', ar: 'حاجة تانية' },
};
/** Why it is made again, in `lang`: «the kind: her note» for a remake with a kind, else the reason as typed. */
const redoWhy = (r, lang) => (r && r.kind && REDO_KINDS[r.kind] ? `${REDO_KINDS[r.kind][lang] || REDO_KINDS[r.kind].en}${r.note ? `: ${r.note}` : ''}` : (r && r.reason) || '');
function publicItem(item, book) {
  return {
    id: item.id,
    designId: item.designId,
    productId: item.productId,
    productName: item.productName,
    color: item.color,
    // A pack's copies with its size («٣٢ صفحة × ١٠٠ نسخة» is 100 copies), from the product as it is now, so every
    // screen counts the copies, not "1 piece" (QA #147).
    size: sizeWithPack(item.productId, item.size),
    sides: item.sides.filter((s) => !isMaskSide(s)).map((s) => ({ id: s.id, name: s.name, previewUrl: sidePreview(item, s, book) })), // ed: raised gloss (#306): a gloss mask has no picture to show
    price: item.price,
    status: item.status,
    history: item.history,
    // Made again after a problem (QA #80): the new piece's own way to the customer.
    again: againOf(item),
    process: item.process || getProduct(item.productId)?.process,
    // Booklets: the whole booklet's files (all pages in order, imposed for stapling).
    paged: Boolean(getProduct(item.productId)?.paged),
    // Booklet pages printed from the customer's own PDF (its original can be downloaded).
    pdfSource: (item.sides || []).some((s) => s.vector),
    methods: item.method === 'embroidery' ? ['embroidery'] : getProduct(item.productId)?.methods || [item.process || 'dtf'],
    kind: item.kind || 'product',
    ...(item.photos ? { photos: item.photos } : {}),
    pieces: item.pieces,
    filmBatch: item.filmBatch || null,
    pattern: item.pattern || null,
    method: item.method || null,
    emb: item.emb || null,
    copies: item.copies || 1,
    // One price per piece when every piece costs the same; null when sizes are priced differently (see quantities).
    unitPrice: item.unitPrice != null ? item.unitPrice : item.quantities && new Set(item.quantities.map((l) => l.unitPrice)).size > 1 ? null : round2(item.price / (item.copies || 1)),
    quantities: withPacks(item.productId, item.quantities),
    // (#340: its finishes as priced at checkout, one line per pass: the order page, the invoice.)
    ...(Array.isArray(item.finishes) && item.finishes.length ? { finishes: item.finishes } : {}),
    approval: item.approval ? (({ decidedBy, ...x }) => x)(item.approval) : null,
    // (The team's reason for sending an approved item back stays with the team: see adminItem.)
    // (The team's own words stay the team's: why a job was sent back, why the shop's edit prints without asking, and
    // who on the team did it.)
    approvals: (item.approvals || []).map((a) => (a && a.action === 'reopened' ? { action: a.action, by: a.by, at: a.at, version: a.version }
      : a && (a.action === 'edited' || a.via === 'shop-edit') ? { action: a.action, by: a.by, at: a.at, version: a.version, ...(a.via ? { via: a.via } : {}), ...(a.note && !a.print ? { note: a.note } : {}) } : a)),
    review: item.review ? { needed: item.review.needed, reasons: (item.review.reasons || []).filter((r) => r !== 'reopened'), status: item.review.status, note: item.review.note || null } : null,
    preflight: item.preflight ? { status: item.preflight.status, checks: item.preflight.checks } : null,
    // The order id is the customer's key: a waiting proof can be opened from the order page.
    proofUrl: item.status === 'awaiting_approval' && item.proofToken ? `/proof?t=${item.proofToken}` : null,
    merge: item.merge ? { count: item.merge.count, columns: item.merge.columns } : null,
    gift: item.gift ? { message: item.gift.message || '' } : null,
    // (A book whose pages are still being drawn: the order page says a second approval is coming. QA #101.)
    redraw: item.redraw && typeof item.redraw.status === 'string' ? { status: item.redraw.status } : null,
  };
}

/** `payment`: how the shop takes payment (in advance only, Management 1 Dec 2026: no cash on delivery), for the order page's and invoice's wording. */
const prepaidUnpaid = (o) => Boolean(o && o.payment && o.payment.method && o.payment.method !== 'cod' && o.payment.status !== 'paid');
/** What the customer sees of a payment: the amounts and states, never who on the team recorded them. */
function customerPayment(p) {
  if (!p) return p;
  const got = Math.round(((p.received || []).reduce((n, r) => n + (Number(r.amount) || 0), 0)) * 100) / 100;
  const due = Number(p.amount) || 0;
  return {
    method: p.method, status: p.status, ...(p.amount !== undefined ? { amount: p.amount } : {}),
    ...(p.payTo ? { payTo: p.payTo } : {}), ...(p.payToAll ? { payToAll: p.payToAll } : {}), ...(p.credit ? { credit: p.credit } : {}), ...(p.dueAt ? { dueAt: p.dueAt } : {}), ...(p.paidAt ? { paidAt: p.paidAt } : {}), ...(p.holdHours ? { holdHours: p.holdHours } : {}),
    ...(p.method && p.method !== 'cod' ? {
      received: got, left: Math.max(0, Math.round((due - got) * 100) / 100), extra: Math.max(0, Math.round((got - due) * 100) / 100),
      proofs: (p.proofs || []).length, notFound: p.notFound || null, ...(p.toCredit ? { toCredit: p.toCredit } : {}),
    } : {}),
    ...(p.claim ? { claim: { at: p.claim.at } } : {}),
  };
}
// ---------- Gifts from Management (owner's plan, 29 Nov) ----------
// Management adds a free gift to an order before it ships: another copy of an item (a real item, price 0, made and
// packed with the order), or a plain extra from Materials ticked "can be a gift" (packed with it, taken from stock).
// A surprise (the default) is hidden from the customer until the order is delivered.
const isDelivered = (o) => Boolean(o && o.shipment && o.shipment.deliveredAt);
/**
 * Every trip of a whole item to a printer or workshop, kept when it leaves `item.house` (finished, made again, shipped,
 * sent elsewhere), for «الإحصائيات»: who made it, the agreed day, when it was ready and back (Management, 30 Nov). Before
 * this, a finished item's trip was dropped and the delays at each printer and workshop could not be counted. The
 * same trip kept twice (put back by «تراجع» and finished again) stays one. The photos and story stay on the item's
 * own trip only.
 */
function keepTrip(item, trip, state) {
  if (!item || !trip || !trip.houseId || !trip.at) return;
  const keep = { houseId: trip.houseId, houseName: trip.houseName || null, at: trip.at, due: trip.due || null };
  for (const k of ['receivedAt', 'workingAt', 'readyAt', 'backAt']) if (trip[k]) keep[k] = trip[k];
  keep.state = state || (trip.state === 'back' ? 'done' : trip.state || 'away');
  const list = (item.houseTrips || []).filter((x) => !(x.houseId === keep.houseId && x.at === keep.at));
  item.houseTrips = [...list, keep].slice(-20);
}
const hiddenGift = (o, x) => Boolean(x && x.gift && x.gift.surprise && !isDelivered(o));
/** An order as its customer's messages may show it (a surprise gift left out). */
const forCustomer = (o) => ({ ...o, items: (o.items || []).filter((x) => !hiddenGift(o, x)), extras: (o.extras || []).filter((x) => !hiddenGift(o, x)).map((x) => ({ ...x, name: extraNameForCustomer(x) })) }); // (#317: e-mails too)
/** What the customer sees of an order's gifts: the visible ones, their messages once each. */
function giftsShown(order) {
  const its = (order.items || []).filter((x) => x.gift && !hiddenGift(order, x));
  const ex = (order.extras || []).filter((x) => !hiddenGift(order, x));
  if (!its.length && !ex.length) return null;
  const messages = [...new Set([...its, ...ex].map((x) => String((x.gift && x.gift.message) || '').trim()).filter(Boolean))];
  return { count: its.length + ex.length, messages };
}

// ---------- Get help: a customer's problem report after delivery (owner's option B, 29 Nov) ----------
// Once an order has shipped or been delivered, the customer can report a problem with an item (what happened, up to 4
// photos, a note) within 7 days of delivery; after that only "Talk to us" (WhatsApp). Management answers it in the
// dashboard (Customer problems): reply, make it again, refund, or solved.
const HELP_DAYS = 7;
const PROBLEM_KINDS = ['print', 'damaged', 'wrong', 'missing', 'other'];
const PROBLEM_ENDS = ['remade', 'refunded', 'none'];
/**
 * Whether a problem can still be reported: shipped or delivered, not cancelled, within 7 days of delivery (or, when
 * delivery was never recorded, of the expected day; else 14 days from shipping). A piece made
 * again and delivered (Get help → "Make it again") opens 7 more days for that item, from its own delivery (QA #80):
 * `itemId` asks for that item (a report on it); without one, the order's page says the latest of them.
 */
function helpOf(order, now = Date.now(), itemId) {
  const s = order.shipment || {};
  const delivered = s.deliveredAt || null;
  const shipped = Boolean(s.shippedAt || delivered || (order.items || []).some((i) => i.status === 'shipped'));
  const daysFrom = (at, days = HELP_DAYS) => (at && Number.isFinite(Date.parse(at)) ? new Date(Date.parse(at) + days * 864e5).toISOString() : null);
  // Shipped and not marked delivered yet: open, with no end. Every order is marked delivered in the end, even late
  // (Management, 30 Nov, on QA #93); the 7 days run from that day. The dashboard's «طلبات متأخرة» lists the shipped
  // orders past their expected day, so none is forgotten.
  const first = delivered ? daysFrom(delivered) : null;
  const again = (order.items || []).filter((i) => i.again && (i.again.deliveredAt || i.again.shippedAt) && (itemId === undefined || i.id === itemId))
    .map((i) => (i.again.deliveredAt ? daysFrom(i.again.deliveredAt) : null));
  // (A piece made again and not delivered yet keeps its report open too.)
  const waiting = (!delivered && shipped) || again.some((x) => x === null);
  const until = waiting ? null : [first, ...again].filter(Boolean).sort().pop() || null;
  return { open: Boolean(!order.cancelled && shipped && (!until || Date.parse(until) > now)), until };
}
/** A piece being made again after a problem (QA #80): where it is now, for the customer and Management. */
function againOf(item) {
  const a = item && item.again;
  if (!a) return null;
  const state = a.deliveredAt ? 'delivered' : a.shippedAt ? 'shipped' : item.status === 'printed' ? 'ready' : 'making';
  return {
    state, at: a.at, shippedAt: a.shippedAt || null, deliveredAt: a.deliveredAt || null, courier: a.courier || null, trackingNumber: a.trackingNumber || null,
    // (#337: the pieces being made again, with their words; null = the whole item, as before.)
    pieces: remakePieces.view(item, a.pieces), count: a.pieces ? remakePieces.count(a.pieces) : remakePieces.units(item),
    // (#337 R2: the names or photos being made again.)
    ...(a.rows ? { rows: a.rows.map((r) => ({ i: r.i, name: r.name })), count: a.rows.length } : {}),
    ...(a.prints ? { prints: printsView(item, a.prints), count: remakeTicks.photoCopies(a.prints) } : {}),
  };
}
/** A report as its customer sees it (photo addresses with the order's key, so they open as pictures). */
/** #337: an item cut to what is being made again: a photo set to its ticked photos (R2), else its pieces' lines. */
function cutForRedo(item, r) {
  if (r && Array.isArray(r.prints) && r.prints.length) {
    // (Its prints per size cut too: the charge, the slip and the stock read the lines.)
    const photos = remakeTicks.cutPhotos(item, r.prints);
    const per = new Map();
    for (const ph of photos) { const id = ph.size && (ph.size.id || ph.size); per.set(id, (per.get(id) || 0) + (Number(ph.copies) || 1)); }
    const quantities = Array.isArray(item.quantities) ? item.quantities.filter((l) => per.has(l.size && (l.size.id || l.size))).map((l) => ({ ...l, qty: per.get(l.size && (l.size.id || l.size)) })) : item.quantities;
    return { ...item, photos, quantities, copies: remakeTicks.photoCopies(photos) };
  }
  return r && r.pieces ? remakePieces.cutItem(item, r.pieces) : item;
}
/** #337 R2: ticked photos with their words: [{ n, copies, of (the photo's copies), size }]. */
function printsView(item, prints) {
  const set = new Map(((item && item.photos) || []).map((ph) => [Number(ph.n), ph]));
  return (prints || []).map((p) => { const ph = set.get(Number(p.n)) || {}; return { n: Number(p.n), copies: Number(p.copies) || 1, of: Number(ph.copies) || 1, ...(ph.size ? { size: ph.size } : {}) }; });
}
function publicProblem(order, p, key) {
  const k = key ? `?k=${encodeURIComponent(key)}` : '';
  return {
    id: p.id, at: p.at, itemId: p.itemId || null, kind: p.kind, note: p.note || '', status: p.status, resolution: p.resolution || null,
    // (#337: the pieces she said have the problem, with their words; null when she named none, or it is one piece.)
    pieces: p.pieces ? remakePieces.view((order.items || []).find((i) => i.id === p.itemId), p.pieces) : null,
    // (#337 R2: the names or photos she ticked: each name as it read that day; each photo with its size and copies.)
    ...(p.rows ? { rows: p.rows.map((r) => ({ i: r.i, name: r.name })) } : {}),
    ...(p.prints ? { prints: printsView((order.items || []).find((i) => i.id === p.itemId), p.prints) } : {}),
    // (Solved by making it again: where the new piece is, so "solved" isn't said before it arrives. QA #80.)
    ...(p.resolution === 'remade' ? { again: againOf((order.items || []).find((i) => i.id === p.itemId)) } : {}),
    photos: (p.photos || []).map((ph) => ({ n: ph.n, at: ph.at, url: `/api/orders/${order.id}/problems/${p.id}/photos/${ph.n}${k}` })),
    notes: (p.notes || []).map((x) => ({ at: x.at, by: x.by === 'customer' ? 'customer' : 'shop', text: x.text })),
    history: (p.history || []).map((h) => ({ status: h.status, at: h.at })),
  };
}

/**
 * A gift's extra piece as the customer reads it (#317): a returned ready-made piece by its product's own name, never the
 * warehouse's «مج سيراميك (مرتجع POD-1002)» with another customer's order number. One given before the fix keeps its
 * stored name: the warehouse's «(مرتجع …)» is taken off it.
 */
function extraNameForCustomer(x) {
  if (x && x.stockName) return x.name;
  const n = x && x.name;
  const strip = (v) => String(v || '').replace(/\s*\(مرتجع [^)]*\)\s*$/, '');
  if (n && typeof n === 'object') return { ...n, ...(n.en ? { en: strip(n.en) } : {}), ...(n.ar ? { ar: strip(n.ar) } : {}) };
  return typeof n === 'string' ? strip(n) : n;
}
function publicOrder(order, payment, book) {
  const c = order.customer;
  return {
    id: order.id,
    number: order.number,
    createdAt: order.createdAt,
    // Placed by a signed-in customer (it's on their account); otherwise a guest's order.
    account: Boolean(order.customerId),
    // (A surprise gift not made yet doesn't pull the customer's own pieces back to "not printed yet": QA #99, G-3.)
    status: orderStatus(forCustomer(order)),
    currency: order.currency || CURRENCY,
    customer: { name: c.name, city: c.city, governorate: governorate(c.governorate)?.name || c.country || null },
    // (A surprise gift stays out of sight until delivery: owner, 29 Nov.)
    items: order.items.filter((x) => !hiddenGift(order, x)).map((x) => publicItem(x, book)),
    extras: (order.extras || []).filter((x) => !hiddenGift(order, x)).map((x) => ({ id: x.id, name: extraNameForCustomer(x), unit: x.unit, qty: x.qty, message: (x.gift && x.gift.message) || '' })),
    gifts: giftsShown(order),
    subtotal: order.subtotal,
    discount: order.discount || 0,
    coupon: order.coupon ? order.coupon.code : null,
    shipping: order.shipping,
    // Paid in advance and not paid yet: no firm day; it counts from the confirmed payment (owner, 28 Nov: QA #30).
    delivery: order.delivery ? (prepaidUnpaid(order) ? { ...order.delivery, by: null, afterPayment: true } : order.delivery) : null,
    total: order.total,
    payment: customerPayment(order.payment),
    // Cancelled by the shop (no reason: that is the team's), and money given back (QA #9).
    cancelled: order.cancelled ? { at: order.cancelled.at } : null,
    refunded: round2((order.refunds || []).reduce((n, r) => n + (Number(r.amount) || 0), 0)),
    shipment: publicShipment(order),
    timeline: orderTimeline(forCustomer(order)),
    shop: shopInfo(payment),
    invoice: { number: `INV-${order.number}`, issuedAt: order.createdAt },
    help: helpOf(order),
    problems: (order.problems || []).map((p) => publicProblem(order, p, null)),
  };
}

/**
 * The customer's own answer about their order: what publicOrder gives, plus the order's secret link key
 * (orders placed since the keys came in). Only for the customer's ways in (the link, the cart, the
 * account), never for the dashboard: the team works with the order number, which alone no longer opens it.
 */
function customerOrder(order, payment, book) {
  return { ...publicOrder(order, payment, book), ...(order.linkKey ? { key: order.linkKey, problems: (order.problems || []).map((p) => publicProblem(order, p, order.linkKey)) } : {}) };
}

const SHIPMENT_FIELDS = ['courier', 'trackingNumber', 'trackingUrl', 'eta', 'shippedAt', 'deliveredAt'];
function publicShipment(order) {
  const s = order.shipment;
  if (!s) return null;
  return Object.fromEntries(SHIPMENT_FIELDS.map((k) => [k, s[k] || null]));
}
/**
 * The order's steps for the tracking page: placed, in production (the first
 * item started), printed (every item printed), shipped, delivered; `at` is
 * null for steps not reached yet.
 */
function orderTimeline(order) {
  const firstAt = (item, statuses) => ((item.history || []).find((h) => statuses.includes(h.status)) || {}).at || null;
  const allAt = (statuses) => {
    const times = order.items.map((it) => (statuses.includes(it.status) ? firstAt(it, statuses) || order.createdAt : null));
    return times.every(Boolean) ? times.sort().pop() : null;
  };
  const started = order.items.map((it) => firstAt(it, ['printing', 'printed', 'shipped'])).filter(Boolean).sort()[0] || null;
  const s = order.shipment || {};
  const shipped = s.shippedAt || allAt(['shipped']);
  const delivered = s.deliveredAt || null;
  const printed = allAt(['printed', 'shipped']) || (shipped ? shipped : null);
  return [
    { step: 'placed', at: order.createdAt },
    { step: 'production', at: started || printed || shipped || delivered },
    { step: 'printed', at: printed || delivered },
    { step: 'shipped', at: shipped || delivered },
    { step: 'delivered', at: delivered },
  ];
}
/** The shop's own details, for invoices and the tracking page (and how it takes payment: see publicOrder). */
function shopInfo(payment = { prepayOnly: true }) {
  return {
    name: { en: 'ebda3', ar: 'إبداع' },
    url: notify.siteUrl() || null,
    whatsapp: notify.shopWhatsApp() || null,
    email: process.env.MAIL_FROM || null,
    payment: { prepayOnly: Boolean(payment && payment.prepayOnly) },
  };
}

/** A name for searching: Arabic spelling variants (أ إ آ ٱ → ا, ة → ه, ى → ي, ؤ ئ), short vowels and tatweel ignored. */
function looseName(v) {
  return String(v || '').toLowerCase().normalize('NFKC')
    .replace(/[\u064b-\u065f\u0670\u0640]/g, '')
    .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي')
    .replace(/\s+/g, ' ').trim();
}

function adminCustomer(c) {
  return { ...c, governorateName: governorate(c.governorate)?.name || null };
}

/** A side's picture: the product mockup, or the corrected print file once the shop replaced it. */
function sidePreview(item, s, book) {
  // A kids' book's cover shows the child: its address carries the day's signature, as its pages do (QA #203). `book` is
  // createApp's signer; without it (no app at hand) the plain address, which the server then refuses without a key.
  if (book && item.kind === 'book') return book(item.designId) || `/files/designs/${item.designId}/${s.id}-preview.png`;
  const v = item.replaced && item.replaced[s.id];
  return v ? `/files/designs/${item.designId}/${s.id}-proof.png?v=${v}` : `/files/designs/${item.designId}/${s.id}-preview.png`;
}

/**
 * What the print files of a UV item need besides the picture (owner, 28 Nov 2026): a white-ink layer under a
 * white-backed piece (`uvWhite`), and a mirrored file for a sticker read through the glass (`mirrored`).
 */
/** The cut-line files of a product (the module leaves out a shape the data does not hold: the key ring's blank). */
const cutFormatsOf = (product) => (product ? cutLines.cutFormatsFor(product) : []);
function printHints(item, store) {
  const out = {};
  if (dispatch.printsMirrored(item)) out.mirrored = true;
  const product = getProduct(item.productId);
  // A folded item goes as one flat sheet with fold marks (not for name lists: one sheet per name is not made yet).
  if (!item.merge && foldSheets.foldSheetFor(item.productId)) out.foldSheet = true;
  // A calendar: its PDF is the complete calendar (13 pages); the art-only pictures are not for the printer.
  if (calendarGrid.calendarKind(item.productId)) out.calendar = true;
  // Cut after printing (stickers, UV DTF, tags): the cut-line files it gets.
  const cuts = cutFormatsOf(product);
  if (cuts.length) out.cutFormats = cuts;
  // An engraving with no cut line (pens, wallets, the lanterns' plaques): no empty cut-lines file offered (QA #11).
  if (product && product.laser && !laserFiles.hasCutLines(product.laser)) out.noCutLines = true;
  // A lantern: its whole workshop pack (drawings, assembly, the order's name as SVG and DXF) as one ZIP (#84).
  if (lanternPack.hasPack(item.productId)) out.workshopPack = true;
  if (product && (product.options || []).some((o) => o.id === 'backing')) {
    const d = store.getDesign(item.designId);
    if (d && d.options && d.options.backing && d.options.backing.id === 'white') out.uvWhite = true;
  }
  return out;
}
/** The dashboard area a route belongs to, by name (for a refused page in the Activity log: QA #33). */
const REFUSED_AREAS = {
  accounts: ['Accounts', 'الحسابات'], activity: ['the Activity log', 'سجل النشاط'], approvals: ['Approvals', 'الموافقات'],
  backups: ['the backups', 'النسخ الاحتياطي'], catalog: ['Products', 'المنتجات'], coupons: ['Coupons', 'الكوبونات'],
  customers: ['Customers', 'العملاء'], 'delivery-prices': ['the delivery prices', 'أسعار التوصيل'], 'dtf-items': ['the DTF film', 'فيلم DTF'],
  files: ['the print files', 'ملفات الطباعة'], houses: ['the printers & workshops', 'المطابع والورش'], library: ['Ready designs', 'التصميمات الجاهزة'],
  notifications: ['the notifications', 'الإشعارات'], orders: ['All orders', 'كل الطلبات'], 'pay-settings': ['the payment settings', 'إعدادات الدفع'],
  'photo-products': ['the product photos', 'صور المنتجات'], preview: ['the preview links', 'روابط المعاينة'], pricing: ['the prices', 'الأسعار'],
  queue: ['Production', 'الإنتاج'], review: ['Review', 'المراجعة'], staff: ['the team', 'الفريق'], takedowns: ['the rights reports', 'بلاغات الحقوق'],
};
function refusedArea(key) {
  const m = /^\S+ \/api\/admin\/([a-z-]+)/.exec(String(key));
  const a = m && REFUSED_AREAS[m[1]];
  return a ? { en: a[0], ar: a[1] } : null;
}

/** An item's work plan as the dashboard shows it: the steps with their method's name, the parts with their lines. */
function planView(item) {
  const plan = item.plan;
  if (!plan) return null;
  // (As copiesOf counts them: a name list's copies, a blank's copies, else what the size lines hold.)
  const copies = item.merge ? item.merge.count : item.kind === 'photoset' && Array.isArray(item.photos) ? item.photos.reduce((n, ph) => n + ph.copies, 0) : item.copies || 1;
  return {
    ...plan,
    steps: plan.steps.map((st) => ({ ...st, name: dispatch.METHOD_NAMES[st.process] || (st.process === 'finish' ? { en: 'Finishes', ar: 'تشطيبات' } : { en: st.process, ar: st.process }) })),
    // (A names list split into parts: each part's own rows, #119.)
    parts: plan.parts.map((pt) => {
      const show = plans.partLines(item, plan, pt.id, copies);
      // (Packs: «٣ باكوهات (٣٠٠ نسخة)», as «عند المطابع والورش» says them, #118.)
      const packText = dispatch.packCount({ productId: item.productId, size: item.size, quantities: item.quantities && item.quantities.length ? show : null, copies: show.reduce((n, l) => n + l.qty, 0) });
      return { ...pt, pieces: plans.partPieces(item, plan, pt.id, copies), show, ...(packText ? { packText } : {}), ...(item.merge && plans.partRows(plan, pt.id) ? { rows: plans.partRows(plan, pt.id) } : {}) };
    }),
    // (#337 Part B: a job's pieces field, and the pieces being made again.)
    // (#373: a step gone with the one before to the same place: with which, and where.)
    jobs: plan.jobs.map((j) => ({ ...j, canSend: plans.canSend(plan, j), pieceLines: jobPieceLines(item, plan, j), redoPieces: jobRedoView(item, plan, j), ...((l) => (l ? { rides: l.id, ridesHouse: l.house.houseName, ridesBack: l.house.state === 'back' } : {}))(plans.ridesWith(plan, j)), nextSteps: plans.nextSteps(plan, j).map((x) => x.id) })),
    done: plans.allDone(plan),
  };
}
function adminItemBase(order, item, index, book) {
  return {
    ...publicItem(item, book),
    ...(item.gift ? { gift: item.gift } : {}),
    sides: item.sides.map((s) => ({
      ...s,
      previewUrl: isMaskSide(s) ? null : sidePreview(item, s, book), // ed: raised gloss (#306): a gloss mask has no mock-up (its address would be a broken picture); its files stay
      printUrl: `/api/admin/files/${item.designId}/${s.id}`,
    })),
    orderId: order.id,
    orderNumber: order.number,
    // A calendar: the sheets the house prints, not the art area (QA #31).
    ...(dispatch.calendarSheetsText(item.productId, item.sides[0], 'en') ? { printedSheets: { en: dispatch.calendarSheetsText(item.productId, item.sides[0], 'en'), ar: dispatch.calendarSheetsText(item.productId, item.sides[0], 'ar') } } : {}),
    // A design raised as its own layer (calligraphy board): the files for that layer too.
    ...(((getProduct(item.productId) || {}).model || {}).raised ? { raised: true } : {}),
    // The customer asked for one printed sample first (at checkout).
    sample: Boolean(item.sampleWanted || (item.approval && item.approval.sample)),
    // (#340 F3: an item with finishes: its order of work and its finish files, as the printer's message names them.)
    ...((w) => (w ? { finishJob: {
      black: w.black,
      order: w.steps.map((st) => ({ n: st.n, kind: st.kind, ...(st.pass ? { pass: st.pass, name: finishesMod.passName(st.pass) } : {}), ...(st.fold ? { fold: true } : {}) })),
      files: (item.sides || []).filter((sd) => finishesMod.isFinishSide(sd)).map((sd) => ({ id: sd.id, on: sd.on, pass: sd.pass, n: (w.steps.find((st) => st.pass === sd.pass) || {}).n || null, name: finishesMod.passName(sd.pass), file: finishWork.fileBase(order.number, item, sd), ...(typeof sd.coveragePct === 'number' ? { cover: sd.coveragePct } : {}), printUrl: `/api/admin/files/${item.designId}/${sd.id}` }))
        .sort((a, b) => (a.n || 99) - (b.n || 99) || String(a.on).localeCompare(String(b.on))),
    } } : {}))(finishWork.workOf(item)),
    position: index + 1,
    of: order.items.length,
    // The order's progress and its shelf, on every row (owner's design, QA #42): how many of its items are finished.
    done: order.items.filter((x) => x.status === 'printed' || x.status === 'shipped').length,
    shelf: order.shelf || null,
    // At an outside printing house: away (sent) or back and waiting for its check.
    house: item.house || null,
    // Split between printers and workshops (Management, 30 Nov): its parts and steps, each part of each step a job.
    plan: planView(item),
    ...(item.plan ? {} : { planSuggest: plans.suggest(item, item.merge ? item.merge.count : item.copies || 1) }),
    // Came back from a printing house with a problem: to be made again, and why (QA #66).
    redo: item.redo ? { ...item.redo, ...(item.redo.pieces ? { piecesView: remakePieces.view(item, item.redo.pieces) } : {}), ...(item.redo.prints ? { printsView: printsView(item, item.redo.prints) } : {}) } : null,
    // (#337 R2: a names list or a photo set: which ticks its remake step and check take.)
    ...(remakeTicks.kindOf(item) ? { ticksKind: remakeTicks.kindOf(item) } : {}),
    // (#337: for the check band and the step: how many times it was made again, the last one's date and reason, and the
    // item's lines with their words, so the screens draw the counters without looking a line up.)
    redoCount: (item.redos || []).length,
    // (The remake before this one: while a remake runs, the one before it; else the last one, for the step's «اتعملت تاني قبل كده».)
    redoBefore: (() => { const list = item.redos || []; const r = item.redo ? list[list.length - 2] : list[list.length - 1]; return r ? { at: r.at, reason: r.reason, kind: r.kind, note: r.note } : null; })(),
    pieceLines: remakePieces.takesPieces(item) ? remakePieces.view(item, remakePieces.lines(item).map((l) => ({ key: l.key, qty: l.qty }))) : null,
    orderedAt: order.createdAt,
    customer: adminCustomer(order.customer),
    payment: order.payment,
    orderTotal: order.total,
    // (A free-delivery coupon saves the delivery fee, not the items: what it saved, for the details line. QA #19.)
    coupon: order.coupon ? { code: order.coupon.code, discount: order.discount || 0, ...(order.coupon.freeShipping ? { freeShipping: true, shippingWaived: order.coupon.shippingWaived || 0 } : {}) } : null,
    redraw: item.redraw || null,
    sends: item.sends || [],
    imports: item.imports || null,
    rightsConfirmedAt: item.rightsConfirmedAt || null,
    // Sent back to Review after the customer approved it: why, by the team (not shown to the customer).
    ...(item.review && item.review.reopenReason ? { review: { ...publicItem(item).review, reasons: item.review.reasons || [], reopenReason: item.review.reopenReason, ...(item.review.reopenWarnings ? { reopenWarnings: item.review.reopenWarnings } : {}) } } : {}),
    approvals: item.approvals || [],
    // (The team sees who decided a shop's edit prints without asking.)
    approval: item.approval || null,
  };
}

/** A product drawing (its mockup SVG) in a colour, as a 640 px WebP picture (for products without a photo). */
const drawnCache = new Map();
async function drawnThumb(svgTpl, hex) {
  const key = svgTpl.length + '|' + hex + '|' + svgTpl.slice(0, 200);
  if (!drawnCache.has(key)) {
    const lum = (h) => {
      const n = parseInt(String(h).slice(1), 16);
      return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    };
    const line = lum(hex) < 0.25 ? '#8a8f98' : '#b9bdc4';
    const svg = svgTpl.replace(/\{\{C\}\}/g, hex).replace(/\{\{S\}\}/g, hex).replace(/\{\{L\}\}/g, line);
    drawnCache.set(key, (async () => {
      const png = await sharp()(Buffer.from(svg), { density: 192 }).png().toBuffer();
      const trimmed = await sharp()(png).trim({ threshold: 2 }).toBuffer();
      return sharp()(trimmed).resize(560, 560, { fit: 'contain', background: '#ffffff' }).extend({ top: 40, bottom: 40, left: 40, right: 40, background: '#ffffff' }).flatten({ background: '#ffffff' }).webp({ quality: 86 }).toBuffer();
    })().catch(() => null));
  }
  return drawnCache.get(key);
}

/** Rows in one name list (copies of one design). */
const MERGE_MAX_ROWS = 1000;
/** Pieces of one design (one artwork in several sizes / colours). */
const MAX_PIECES = 1000;
/** Products sold in packs (cards, flyers, booklets): the most copies of one design online; more on WhatsApp (owner, 26 Nov). */
const MAX_PACK_COPIES = 10000;

/** Per-visitor limits; tests and special setups can override them. */
const DEFAULT_LIMITS = {
  designs: [{ max: 30, ms: 10 * 60e3 }, { max: 200, ms: 24 * 3600e3 }],
  designsAll: [{ max: 3000, ms: 24 * 3600e3 }],
  bookSaves: [{ max: 40, ms: 10 * 60e3 }, { max: 300, ms: 24 * 3600e3 }], // kids-book changes (each redraws pages)
  orders: [{ max: 5, ms: 10 * 60e3 }, { max: 20, ms: 24 * 3600e3 }],
  // Get help: reports and notes, and their photos, apart from placing orders (a report with 4 photos used up the
  // order limit: QA #78). Each report holds 4 photos at most and an order 5 reports, all behind the order's key.
  problems: [{ max: 15, ms: 10 * 60e3 }, { max: 60, ms: 24 * 3600e3 }],
  problemPhotos: [{ max: 25, ms: 10 * 60e3 }, { max: 100, ms: 24 * 3600e3 }],
  shares: [{ max: 10, ms: 60e3 }, { max: 60, ms: 24 * 3600e3 }],
  views: [{ max: 30, ms: 60e3 }, { max: 300, ms: 24 * 3600e3 }], // view-only links, made and updated (every save)
  // AI cartoon faces for book previews (one image each): per visitor and for the whole shop.
  cartoon: [{ max: Number(process.env.CARTOON_DAILY_LIMIT) || 4, ms: 24 * 3600e3 }],
  cartoonAll: [{ max: Number(process.env.CARTOON_GLOBAL_DAILY_LIMIT) || 150, ms: 24 * 3600e3 }],
  // The AI cover of a preview (one image each): per visitor, as many as cartoon faces (QA #100).
  cover: [{ max: Number(process.env.CARTOON_DAILY_LIMIT) || 4, ms: 24 * 3600e3 }],
  // AI page redraws after orders (about 12-15 per book), for the whole shop.
  redrawAll: [{ max: Number(process.env.REDRAW_DAILY_PAGES) || 450, ms: 24 * 3600e3 }],
  // A bill read from its photo (a paid call each): per person, and for the whole shop a day.
  billRead: [{ max: 30, ms: 3600e3 }],
  billReadAll: [{ max: Number(process.env.BILL_READ_DAILY_LIMIT) || 300, ms: 24 * 3600e3 }],
  // Customers' transfer screenshots read in the background, for the whole shop a day (#103, 3c).
  shotReadAll: [{ max: Number(process.env.SHOT_READ_DAILY_LIMIT) || 300, ms: 24 * 3600e3 }],
  // WhatsApp/email alerts for the whole shop, so fake orders cannot flood the owner's phone.
  notify: [{ max: 30, ms: 3600e3 }, { max: 200, ms: 24 * 3600e3 }],
  couponTry: [{ max: 15, ms: 10 * 60e3 }, { max: 60, ms: 24 * 3600e3 }], // coupon codes that didn't work, per visitor
  // "Prices changed" answers from placing an order, per visitor: they say whether a phone has had a once-per-customer
  // offer, so they can't be asked for without end (tester 1, 26 Nov).
  priceCheck: [{ max: 10, ms: 3600e3 }, { max: 30, ms: 24 * 3600e3 }],
  previewCode: [{ max: 10, ms: 15 * 60e3 }, { max: 40, ms: 24 * 3600e3 }], // private-preview codes that didn't work, per visitor
  staffSetup: [{ max: 10, ms: 15 * 60e3 }, { max: 40, ms: 24 * 3600e3 }], // team set-up links that didn't work, per visitor
  myPassword: [{ max: 5, ms: 15 * 60e3 }, { max: 20, ms: 24 * 3600e3 }], // wrong current passwords on "Change my password", per person
  designZip: [{ max: 20, ms: 3600e3 }, { max: 100, ms: 24 * 3600e3 }], // design zips uploaded in the admin
  notifyCustomer: [{ max: 5, ms: 3600e3 }, { max: 20, ms: 24 * 3600e3 }], // order confirmations to one email address
  notifyCustomerAll: [{ max: 500, ms: 24 * 3600e3 }],
  // Illustrator / EPS files turned into pictures for the editor.
  artwork: [{ max: 15, ms: 10 * 60e3 }, { max: 60, ms: 24 * 3600e3 }],
  mergeParse: [{ max: 30, ms: 10 * 60e3 }, { max: 150, ms: 24 * 3600e3 }],
  reorder: [{ max: 20, ms: 10 * 60e3 }, { max: 100, ms: 24 * 3600e3 }],
  reorderOrder: [{ max: 6, ms: 3600e3 }, { max: 12, ms: 24 * 3600e3 }], // per order (items can be ordered again one by one)
  reorderMB: 8000, // megabytes of files copied by "Order again" (and the cart's − / + copies), the whole shop, per day
  // Megabytes of view-only link pictures, the whole shop, per day (one visitor could add ~9 GB a day: QA 26 Nov).
  viewsMB: Number(process.env.VIEWS_DAILY_MB) || 3000,
  // Megabytes of booklet PDFs kept (45 days each) for the whole shop per day, so a few visitors can't
  // fill the disk (per visitor: the 'artwork' limit).
  pdfPagesMB: Number(process.env.PDF_PAGES_DAILY_MB) || 6000,
  draftSave: [{ max: 200, ms: 10 * 60e3 }],
  // AI background removal (about 2 s of server time each).
  removeBg: [{ max: 20, ms: 10 * 60e3 }, { max: 80, ms: 24 * 3600e3 }],
  importLink: [{ max: 20, ms: 10 * 60e3 }, { max: 100, ms: 24 * 3600e3 }],
  importImage: [{ max: 120, ms: 10 * 60e3 }, { max: 600, ms: 24 * 3600e3 }],
  takedown: [{ max: 5, ms: 3600e3 }, { max: 20, ms: 24 * 3600e3 }],
  removeBgAll: [{ max: 1500, ms: 24 * 3600e3 }],
  // iPhone photos (HEIC) turned into JPEG for the editor and the photo pages (#338): per visitor, and for the whole shop.
  // (#362: «اطبع صورك» takes up to 100 photos at once, so a whole album passes; each runs in the decoder's own thread, #360.)
  heic: [{ max: 120, ms: 10 * 60e3 }, { max: 400, ms: 24 * 3600e3 }],
  heicAll: [{ max: 3000, ms: 24 * 3600e3 }],
  // Customer accounts: sign-in attempts, new accounts, password-reset emails.
  accountLogin: [{ max: 10, ms: 15 * 60e3 }, { max: 60, ms: 24 * 3600e3 }],
  oauthStart: [{ max: 40, ms: 15 * 60e3 }, { max: 400, ms: 24 * 3600e3 }], // Google/Facebook sign-in started (per IP)
  accountLoginId: [{ max: 10, ms: 3600e3 }],
  accountSignup: [{ max: 5, ms: 3600e3 }, { max: 20, ms: 24 * 3600e3 }],
  accountForgot: [{ max: 5, ms: 3600e3 }],
  accountForgotId: [{ max: 3, ms: 3600e3 }, { max: 6, ms: 24 * 3600e3 }],
  // Printing houses downloading their files.
  downloads: [{ max: 200, ms: 3600e3 }],
};

function createApp({ dataDir, adminPassword, limits = {}, cleanupEvery = 6 * 3600e3, oauthConfig = {}, oauthFetch, importGet, requireApproval = true, captcha = captchaMod.fromEnv(), captchaFetch, libraryOnce = [], previewStart = false, ordersArrivePaid = false, protectedStaff = PROTECTED, raisedGloss = false, finishes = false, readyForms = false, mainOnce = [], techReportsKey = process.env.TECH_REPORTS_KEY || '' }) { // ed: raised gloss (#306): tests turn the switch on here; the shop's server.js never does (RAISED_GLOSS=on is the other way)
  if (!adminPassword) throw new Error('adminPassword is required');
  // How the shop takes payment: in advance only, by Vodafone Cash or InstaPay (Management, 1 Dec 2026: cash on delivery
  // is gone, before the launch too). (`prepayOnly` stays in what the pages are told, for pages loaded before this.)
  // (#340: finishes on letterheads and folders, the packs of 1,000 and more and the black card: one switch, off until tested.)
  const finishesOn = finishesMod.enabled({ finishes });
  // #342: the fill-in form for ready designs (Management, 5–6 Dec 2026): off until its screens are approved and built.
  const readyFormsOn = readyForms === true || process.env.READY_FORMS === 'on';
  const PAYMENT = Object.freeze({ prepayOnly: true });
  const payFor = () => PAYMENT;
  // Tests only (never set by server.js): an order sent without a way to pay arrives as paid in advance and confirmed,
  // so the tests of what happens after payment don't each pay first. Orders that name a way to pay go the real way.
  const arrivesPaid = (body) => Boolean(ordersArrivePaid && !(body && body.payWith));
  const store = new Store(dataDir);
  // What customers pay for delivery: the owner's saved prices, read afresh each time (QA #16).
  setDeliveryProvider(() => store.db.deliveryPrices || null);
  // (A names list: its names in order, short, for the work plan on the dashboard: which names each part takes. #119.
  // Read once per design; an ordered design's list doesn't change, and a corrected file is a new version.)
  const mergeNamesCache = new Map();
  const mergeNames = (item) => {
    const d = store.getDesign(item.designId);
    const key = `${item.designId}:${(d && d.version) || 1}`;
    if (!mergeNamesCache.has(key)) {
      let names = null;
      try {
        const list = JSON.parse(fs.readFileSync(store.designFile(item.designId, 'merge.json'), 'utf8'));
        const vc = (d && d.merge && d.merge.variantCols) || item.merge.variantCols || {};
        names = (list.rows || []).slice(0, 200).map((r) => (r || []).filter((v, k) => v && k !== vc.size && k !== vc.color).slice(0, 2).join(' ').slice(0, 60));
      } catch (e) { /* no list saved */ }
      if (mergeNamesCache.size > 500) mergeNamesCache.clear();
      mergeNamesCache.set(key, names);
    }
    return mergeNamesCache.get(key);
  };
  /** An item's product codes (#136): the item's own, and each size and colour line's. */
  const itemSkus = (item) => {
    const product = getProduct(item.productId);
    if (!product) return {};
    const id = (v) => (v && typeof v === 'object' ? v.id : v) || null;
    // (The code the item was given when ordered first: it never changes afterwards, #137.)
    const one = item.sku || skus.codeOf(store.db, product, id(item.color), id(item.size));
    const lines = Array.isArray(item.quantities) && item.quantities.length ? item.quantities.map((l) => ({ sku: l.sku || skus.codeOf(store.db, product, id(l.color) || id(item.color), id(l.size) || id(item.size)), qty: l.qty })) : null;
    return { ...(one ? { sku: one } : {}), ...(lines && new Set(lines.map((l) => l.sku)).size > 1 ? { skuLines: lines } : {}) };
  };
  /** A plan's part (some of the item's lines): those lines' codes only, as itemSkus gives them. */
  const partSkus = (item, lines) => {
    const product = getProduct(item.productId);
    const id = (v) => (v && typeof v === 'object' ? v.id : v) || null;
    const codes = product ? lines.map((l) => ({ sku: l.sku || skus.codeOf(store.db, product, id(l.color) || id(item.color), id(l.size) || id(item.size)), qty: l.qty })).filter((l) => l.sku) : [];
    if (!codes.length) return {};
    return new Set(codes.map((l) => l.sku)).size > 1 ? { sku: codes[0].sku, skuLines: codes } : { sku: codes[0].sku };
  };
  const adminItem = (order, item, index) => {
    const vo = (getProduct(item.productId) || {}).laser ? vecOrigOf(store.getDesign(item.designId)) : null; // (#352)
    const base = { ...adminItemBase(order, item, index, coverLink), ...printHints(item, store), ...itemSkus(item), ...(vo ? { vecOrig: vo.files } : {}),
      // (A kids book's files are made from the child's photos, deleted after shipping: its card says so instead of
      // offering downloads that can't be made any more.)
      ...(item.kind === 'book' && ((store.db.designs || {})[item.designId] || {}).photoRemoved ? { filesGone: true } : {}),
      // (#337 "Server" point 3: the item takes a blank of ours (its recipe, or blank moves of its own): the step's words then
      // name the spoiled blank «الخامة السادة»; without one they don't.)
      blanksOurs: (() => { try { return (store.db.stockMoves || []).some((m) => m.itemId === item.id && !m.undone) || stock.planForItem(store.db, item, { pieces: 1 }).length > 0; } catch (e) { return false; } })() };
    const names = item.merge && item.status !== 'shipped' && !(item.plan && plans.allDone(item.plan)) ? mergeNames(item) : null;
    return names ? { ...base, mergeNames: names } : base;
  };
  const app = express();
  // The dashboard's lists (QA #34): compressed, and the 15-second refresh of an unchanged list answered "the same as
  // before" (304) instead of the whole list again (6 MB at 1,230 orders, every 15 seconds).
  app.use('/api/admin', (req, res, next) => {
    if (req.method !== 'GET') return next();
    const json = res.json.bind(res);
    res.json = (body) => {
      if (res.statusCode !== 200) return json(body);
      const text = JSON.stringify(body);
      if (text === undefined) return json(body);
      const tag = `W/"${crypto.createHash('sha1').update(text).digest('base64url')}"`;
      res.set('ETag', tag);
      if (String(req.headers['if-none-match'] || '') === tag) return res.status(304).end();
      res.type('application/json');
      res.vary('Accept-Encoding');
      if (text.length > 4096 && /\bgzip\b/.test(String(req.headers['accept-encoding'] || ''))) {
        res.set('Content-Encoding', 'gzip');
        return res.end(require('zlib').gzipSync(Buffer.from(text), { level: 6 }));
      }
      return res.end(text);
    };
    next();
  });
  // Sign-in attempts (customers and admin) are counted in a file shared by every copy of the app,
  // so guessing passwords gets no extra tries from another copy or a restart.
  const signinLimiter = new security.SharedLimiter(path.join(dataDir, '.signin-limits.json'));
  const auth = new security.AdminAuth(adminPassword, { dataDir, store, limiter: signinLimiter });
  const LIMITS = { ...DEFAULT_LIMITS, ...limits };
  // Per-visitor limits (orders, designs, coupon codes…): kept across restarts (the host stops the app after 5
  // quiet minutes; security review 28 Nov), in a file of hashed keys.
  const memoryLimiter = new security.PersistentRateLimiter(path.join(dataDir, '.rate-limits.json'));
  const SHARED_LIMITS = new Set(['accountLogin', 'accountLoginId']);
  const limiterFor = (key) => (SHARED_LIMITS.has(String(key).split(':')[0]) ? signinLimiter : memoryLimiter);
  const limiter = { check: (k, r) => limiterFor(k).check(k, r), hit: (k, r) => limiterFor(k).hit(k, r) };
  /** Throws 429 when this visitor (or everyone, for `*` keys) did `what` too often. */
  /**
   * Shop-wide daily budgets for paid AI (shared by every copy of the app,
   * counted in the store under its lock): true if `n` more fit today.
   */
  const SHOP_DAY = new Intl.DateTimeFormat('en-CA', { timeZone: process.env.SHOP_TIMEZONE || 'Africa/Cairo' });
  /** Room left today in a shop-wide budget for n more (nothing taken). */
  const shopBudgetLeft = (name, max, n = 1) => {
    const u = (store.db.usage || {})[name];
    return !(u && u.day === SHOP_DAY.format(new Date()) && u.n + n > max);
  };
  const takeShopBudget = (name, max, n = 1) => store.mutate((db) => {
    db.usage ||= {};
    const day = SHOP_DAY.format(new Date());
    const u = db.usage[name] && db.usage[name].day === day ? db.usage[name] : { day, n: 0 };
    if (u.n + n > max) return false;
    db.usage[name] = { day, n: u.n + n };
    return true;
  });
  // Express 4 doesn't catch errors of async handlers: pass them on.
  const asyncRoute = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
  /** The CAPTCHA token sent with a form (when the CAPTCHA is on). */
  const checkCaptcha = async (req) => {
    if (!captcha) return;
    const r = await captchaMod.verify(captcha, (req.body || {}).captchaToken, req.ip, captchaFetch ? { fetchImpl: captchaFetch } : {});
    if (!r.ok) throw new HttpError(400, 'captchaFailed');
  };
  /** Over the limit already? (nothing recorded) — for limits that count failures only. */
  const limitCheck = (req, what, key = req.ip) => {
    const wait = limiter.check(`${what}:${key}`, LIMITS[what]);
    if (typeof wait === 'number') throw new HttpError(429, wait > 90 ? 'tooManyWait' : 'tooFast', { min: Math.ceil(wait / 60) });
  };
  const limitHit = (what, key) => limiter.hit(`${what}:${key}`, LIMITS[what]);
  const rateLimit = (req, what, key = req.ip) => {
    const wait = limiter.hit(`${what}:${key}`, LIMITS[what]);
    if (wait) throw new HttpError(429, wait > 90 ? 'tooManyWait' : 'tooFast', { min: Math.ceil(wait / 60) });
  };

  /** The latest catalogue (product manager) and prices, laid over the products. */
  const syncCatalog = () => {
    if (catalog.apply(PRODUCTS, store.db.catalog)) {
      accounting.catalogChanged(PRODUCTS, EXTRA_SIDE_PRICE);
      libraryCatalogChanged();
    }
    accounting.applyPricing(PRODUCTS, store.db.pricing);
    // Product codes (#136): a number for every product, colour and size not numbered yet, kept for good.
    if (skus.needs(store.db, PRODUCTS)) store.mutate((db) => skus.ensure(db, PRODUCTS));
  };
  syncCatalog();
  app.disable('x-powered-by');
  // Hostinger runs the app behind its proxy and CDN: use the visitor's own IP
  // (from X-Forwarded-For) for the per-visitor limits.
  const tp = process.env.TRUST_PROXY || '';
  // Hostinger's proxy appends the real visitor address as the last
  // X-Forwarded-For entry, so trust exactly one hop: anything a visitor puts
  // in the header themselves is ignored.
  app.set('trust proxy', tp === 'false' ? false : tp === 'true' ? true : /^\d+$/.test(tp) ? Number(tp) : 1);
  app.use(security.securityHeaders);
  // The host may run several copies of the app: start every request from the latest saved data.
  app.use((req, res, next) => {
    store.sync();
    syncCatalog();
    next();
  });
  // (Unpaid orders past their hold are cancelled before any order is read, with the latest data: expireUnpaid, QA #30.)
  app.use(['/api/orders', '/api/admin/orders', '/api/admin/queue', '/api/account'], (req, res, next) => { try { expireUnpaid(); } catch (e) { /* the next request */ } next(); });

  // How the hosting proxy passes the visitor's address, logged for the first
  // few page visits after a restart (to set TRUST_PROXY to the right hop count).
  let proxyLogs = 0;
  app.use((req, res, next) => {
    if (proxyLogs < 8 && req.method === 'GET' && !req.path.includes('.') && !req.path.startsWith('/api')) {
      proxyLogs++;
      console.log(`[proxy] xff="${String(req.get('x-forwarded-for') || '').slice(0, 200)}" real="${String(req.get('x-real-ip') || '').slice(0, 60)}" socket=${req.socket.remoteAddress} ip=${req.ip}`);
    }
    next();
  });

  // «التسويق» (Management, 1 Dec 2026, #139): the visitor counter, the tab's data, the tools. Mounted before the preview
  // gate, the pages and the static files; adminGate is defined further down, hence the wrapper.
  const marketing = marketingRoutes.mount(app, { store, dataDir, guard: (req, res, next) => adminGate(req, res, next), HttpError });
  app.locals.marketing = marketing;

  // The dashboard's address however it is typed (/admin/, /Admin, /admin.html): the dashboard itself.
  app.get(/^\/admin(?:\.html)?\/?$/i, (req, res, next) => (req.path === '/admin' ? next() : res.redirect(301, '/admin')));

  // ---------- Private preview (src/preview.js) ----------
  // Until the shop opens to everyone, only invited people, the owner and staff get in.
  // The real shop starts private the first time it runs with this (server.js: previewStart).
  if (previewStart && !store.db.preview) store.mutate((db) => { db.preview ||= { on: true, people: [] }; });
  const previewOn = () => Boolean(store.db.preview && store.db.preview.on);
  const previewPeople = () => (store.db.preview && store.db.preview.people) || [];
  // The owner's cookie names the admin password (a new password shuts old cookies out); a staff
  // member's names their sign-in generation (a password reset by the owner does the same).
  const ownerWho = () => `owner-${crypto.createHmac('sha256', auth.key).update('preview-owner').digest('hex').slice(0, 12)}`;
  const staffWho = (u) => `s-${u.id}-${u.gen || 0}`;
  /** Who this request is let in as ('owner-…', 's-<staff>-<gen>', 'p-<person>'), or null. */
  function previewWho(req) {
    const token = security.bearer(req);
    if (token && auth.verify(token)) return ownerWho();
    const staff = token && auth.verifyStaff(token, staffList());
    if (staff) return staffWho(staff);
    const v = preview.verify(auth.previewKey, preview.cookieFrom(req));
    if (!v) return null;
    if (v.who.startsWith('owner-')) return v.who === ownerWho() ? v.who : null;
    if (v.who.startsWith('s-')) return staffList().some((u) => staffWho(u) === v.who) ? v.who : null;
    if (v.who.startsWith('p-')) return previewPeople().some((x) => x.id === v.who.slice(2) && !x.off) ? v.who : null;
    return null;
  }
  /**
   * A team member's (or the owner's) browser deciding for the customer from the customer's own link (the proof link or
   * the edit link shown in Review): refused, unless this browser has the order's key or the customer's account. The
   * shop decides for a customer in Review, with a note of how they confirmed (owner's decision, 25 Nov).
   */
  function teamActingAsCustomer(req, order) {
    const pw = previewWho(req);
    if (!pw || !(pw.startsWith('owner-') || pw.startsWith('s-'))) return false;
    return !(order.linkKey ? orderOpenFor(req, order) : false);
  }
  /**
   * A browser signed in to the dashboard (the owner or staff): it sees licensed collections still in draft
   * (src/licensed.js) and may place test orders with them. Everyone else never sees them.
   */
  function teamBrowser(req) {
    const pw = previewWho(req);
    return Boolean(pw && (pw.startsWith('owner-') || pw.startsWith('s-')));
  }
  /** A ready design this request may see: never a draft licensed one, except for the team. */
  const libraryOpenFor = (req, d) => Boolean(d) && (!licensed.isDraft(d) || teamBrowser(req));
  // Licensed artwork files (public/img/art/licensed-*/, and their resized copies): while a licensed collection is still
  // a draft, only for the team, like its designs (QA 28 Nov: the files answered anyone by address). Never kept in shared
  // caches. (The art folders aren't named after their collection, so any draft collection keeps them all private.)
  app.use((req, res, next) => {
    if (!/^\/(?:img-w\/\d+\/)?(?:img\/)?art\/licensed-[^/]*\//i.test(req.path)) return next();
    const draft = Object.values(licensed.COLLECTIONS).some((c) => c.status !== 'live');
    if (draft && !teamBrowser(req)) return res.status(404).type('text/plain').send('Not found');
    res.set('Cache-Control', 'private, no-store');
    return next();
  });
  /**
   * Where to send someone back to on this site: a path starting with exactly one "/" (never
   * "//other.site" or "/\\other.site"), else the home page; `code` adds ?code=wrong / wait.
   */
  function previewBack(raw, code) {
    let u;
    try { u = new URL(String(raw || '/'), 'http://shop.invalid'); } catch (e) { u = null; }
    if (!u || u.origin !== 'http://shop.invalid' || !/^\/(?![\/\\])/.test(String(raw || '/'))) u = new URL('/', 'http://shop.invalid');
    u.searchParams.delete('invite');
    u.searchParams.delete('code');
    if (code) u.searchParams.set('code', code);
    return `${u.pathname}${u.search}`;
  }
  const previewCookie = (req, res, who) => res.append('Set-Cookie', preview.cookie(preview.sign(auth.previewKey, who), { secure: isHttps(req) }));
  /** A person's last visit (saved at most every 10 minutes; a gap of 30 minutes starts a new visit). */
  function previewSeen(who) {
    if (!who.startsWith('p-')) return;
    const p = previewPeople().find((x) => x.id === who.slice(2));
    const last = p && p.lastSeen ? Date.parse(p.lastSeen) : 0;
    if (!p || Date.now() - last < 10 * 60e3) return;
    store.mutate((db) => {
      const x = ((db.preview && db.preview.people) || []).find((y) => y.id === p.id);
      if (!x) return;
      if (Date.now() - (x.lastSeen ? Date.parse(x.lastSeen) : 0) > 30 * 60e3) x.visits = (x.visits || 0) + 1;
      x.lastSeen = new Date().toISOString();
    });
  }
  /**
   * An answer for someone let in while the shop is private is never kept for others by a shared cache: the hosting's
   * CDN (hcdn) ignores cookies, so a product picture an invited tester opened was handed to strangers without an
   * invitation (security review, 26 Nov). "public" becomes "private" (the browser still keeps it), and answers that
   * say nothing are "private, no-cache" (e.g. /api/products).
   */
  function privateWhilePreview(res) {
    const set = res.setHeader;
    res.setHeader = function setHeader(name, value) {
      if (String(name).toLowerCase() === 'cache-control') value = String(value).replace(/\bpublic\b/gi, 'private');
      return set.call(this, name, value);
    };
    res.setHeader('Cache-Control', 'private, no-cache');
  }
  /** Too many wrong codes from this visitor for now. */
  const previewWait = (req) => typeof limiter.check(`previewCode:${req.ip}`, LIMITS.previewCode) === 'number';
  /** The person with this code who may come in, or null. */
  const previewByCode = (code) => {
    const c = preview.normCode(code);
    return c ? previewPeople().find((x) => !x.off && x.code === c) || null : null;
  };
  /** The "Opening soon" page (or 403 for anything that isn't a page). */
  function previewClosed(req, res) {
    res.set('Cache-Control', 'no-store');
    if (req.path.startsWith('/api/')) return res.status(403).json({ error: format('previewOnly', {}, langOf(req)) });
    // (Only addresses of pages: a picture or file answers 403, whatever the browser accepts.)
    const pageLike = !/\.[a-z0-9]{1,5}$/i.test(req.path) || /\.html$/i.test(req.path);
    const html = (req.method === 'GET' || req.method === 'HEAD') && pageLike && req.accepts('html') && pageFor('coming-soon');
    if (!html) return res.status(403).type('text').send('');
    sendPage(res, 'coming-soon', html);
  }
  app.use((req, res, next) => {
    if (!previewOn()) return next();
    res.set('X-Robots-Tag', 'noindex, nofollow');
    if (req.path === '/robots.txt') return res.type('text').send('User-agent: *\nDisallow: /\n');
    // A personal link: https://<shop>/<any page>?invite=CODE
    if (req.method === 'GET' && typeof req.query.invite === 'string') {
      // (Never kept by the hosting's CDN: the answer carries this browser's own cookie.)
      res.set('Cache-Control', 'no-store');
      // (The address as sent, its other parameters kept as they were.)
      const back = previewBack(req.originalUrl);
      if (!previewWho(req)) {
        if (previewWait(req)) return res.redirect(303, previewBack(back, 'wait'));
        const person = previewByCode(req.query.invite);
        if (!person) {
          limitHit('previewCode', req.ip);
          return res.redirect(303, previewBack(back, 'wrong'));
        }
        previewCookie(req, res, `p-${person.id}`);
        previewSeen(`p-${person.id}`);
      }
      return res.redirect(303, back);
    }
    const who = previewWho(req);
    if (who) {
      // The owner or staff, signed in to the dashboard: their browser gets in too.
      // (Also when theirs is out of date: an older form, or a password changed since.)
      if (!who.startsWith('p-') && (preview.verify(auth.previewKey, preview.cookieFrom(req)) || {}).who !== who) previewCookie(req, res, who);
      previewSeen(who);
      privateWhilePreview(res);
      return next();
    }
    // (A path written with ".." or encoded slashes is never one of the open ones.)
    if (!/(?:^|\/)\.\.?(?:\/|$)|%2e|%2f|%5c|\\/i.test(req.path) && preview.isOpen(req.path)) return next();
    previewClosed(req, res);
  });
  // The code typed on the "Opening soon" page (a plain form: works without JavaScript).
  // `next`: the page the code was typed on, opened once they're in.
  app.post('/api/preview/enter', express.urlencoded({ extended: false, limit: '2kb' }), (req, res) => {
    const back = previewBack((req.body || {}).next);
    if (previewWait(req)) return res.redirect(303, previewBack(back, 'wait'));
    const person = previewOn() ? previewByCode((req.body || {}).code) : null;
    if (previewOn() && !person) {
      limitHit('previewCode', req.ip);
      return res.redirect(303, previewBack(back, 'wrong'));
    }
    if (person) {
      previewCookie(req, res, `p-${person.id}`);
      previewSeen(`p-${person.id}`);
    }
    res.redirect(303, back);
  });

  // ---------- Product card pictures ----------
  // The real photo recoloured to a product colour, made once on the server.
  app.get('/api/thumbs/:productId/:colorId.webp', async (req, res, next) => {
    try {
      const product = getProduct(req.params.productId);
      const color = product && product.colors.find((c) => c.id === req.params.colorId);
      if (!color) throw new HttpError(404, 'notFound');
      if (product.kind === 'book') return res.redirect(302, `/api/books/${product.book}/sample/0.jpg`);
      if (product.kind === 'photoset') return res.redirect(302, '/mockups/photoprints-card.webp');
      // (A cup made from measurements is not its template: no tumbler photo, its own drawn picture. QA 28 Nov.)
      let img = product.pattern ? await thumbs.patternImage(product, color.hex) : product.drink ? null : await thumbs.cardImage(product.base || product.id, product.sides[0].id, color.hex);
      // No product photo yet: the drawn product in its colour, trimmed, on white.
      // Laser products: with a sample engraving (or cut piece) in the material's tone.
      const drawn = product.cardArt ? product.sides[0].svg.replace('</svg>', `${product.cardArt.replace(/\{\{I\}\}/g, color.ink || '#000000')}</svg>`) : product.sides[0].svg;
      if (!img && drawn) img = await drawnThumb(drawn, color.hex);
      if (!img) throw new HttpError(404, 'notFound');
      res.set('Cache-Control', 'public, max-age=86400, no-transform');
      res.type('image/webp').send(img);
    } catch (e) {
      next(e);
    }
  });

  // ---------- The shop's photos at the size they are shown (owner's OK, UX item D, 26 Nov) ----------
  // /img-w/480/lifestyle/mug.webp: public/img/lifestyle/mug.webp at most 480 px wide. The photos are 960–1600 px and
  // the home page shows them at 150–350 px, so phones downloaded ~14 MB of photos. Each copy is made once (kept in
  // the data folder, left out of backups) and made again when the photo itself changes.
  const SIZED_WIDTHS = new Set([320, 480, 800, 1200]);
  const SIZED_DIRS = new Set(['lifestyle', 'designed']);
  const sizedDir = path.join(dataDir, 'img-sized');
  const sizing = new Map();
  // (Also the shop's artwork, /img-w/320/art/christmas/trees.png: the Templates list drew its small pictures from
  // the print files, 2–3 MB each, owner 26 Nov: "artwork loading very slow". Transparent parts stay transparent.)
  const sizedPhoto = async (req, res, next, dir) => {
    try {
      const w = Number(req.params.w);
      const { file } = req.params;
      if (!SIZED_WIDTHS.has(w) || !dir || !/^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,100}\.(webp|jpe?g|png)$/i.test(file) || file.includes('..')) throw new HttpError(404, 'notFound');
      const src = path.join(__dirname, '..', 'public', 'img', dir, file);
      let st;
      try { st = fs.statSync(src); } catch (e) { throw new HttpError(404, 'notFound'); }
      if (!st.isFile()) throw new HttpError(404, 'notFound');
      const out = path.join(sizedDir, String(w), dir, `${file.replace(/\.[^.]+$/, '')}-${Math.round(st.mtimeMs)}-${st.size}.webp`);
      if (!fs.existsSync(out)) {
        if (!sizing.has(out)) {
          sizing.set(out, (async () => {
            const buf = await sharp()(src).resize({ width: w, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
            fs.mkdirSync(path.dirname(out), { recursive: true });
            const tmp = `${out}.${process.pid}.tmp`;
            fs.writeFileSync(tmp, buf);
            fs.renameSync(tmp, out);
          })().finally(() => sizing.delete(out)));
        }
        await sizing.get(out);
      }
      res.set('Cache-Control', 'public, max-age=86400, no-transform');
      res.type('image/webp').sendFile(out);
    } catch (e) {
      next(e);
    }
  };
  app.get('/img-w/:w/art/:sub/:file', (req, res, next) => sizedPhoto(req, res, next, /^[a-z0-9-]{1,40}$/.test(req.params.sub) ? `art/${req.params.sub}` : null));
  // The size of each big piece of the shop's artwork (public/img/art/<folder>/<file>, wider than 1400 px): the editor
  // shows a 1200 px copy (/img-w/1200/art/...) and makes print files from the original, and its print check needs the
  // original's real size (owner, 26 Nov: artwork slow to appear on the product). Read once, from the files' headers.
  let artSizes = null;
  app.get('/api/art-sizes', async (req, res, next) => {
    try {
      if (!artSizes) {
        artSizes = (async () => {
          const root = path.join(__dirname, '..', 'public', 'img', 'art');
          const out = {};
          for (const sub of fs.readdirSync(root)) {
            if (!/^[a-z0-9-]{1,40}$/.test(sub) || !fs.statSync(path.join(root, sub)).isDirectory()) continue;
            for (const file of fs.readdirSync(path.join(root, sub))) {
              if (!/^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,100}\.(png|webp|jpe?g)$/i.test(file)) continue;
              try {
                const m = await sharp()(path.join(root, sub, file)).metadata();
                if (m.width > 1400) out[`${sub}/${file}`] = [m.width, m.height];
              } catch (e) { /* not a picture: left out */ }
            }
          }
          return out;
        })().catch((e) => { artSizes = null; throw e; });
      }
      res.set('Cache-Control', 'public, max-age=3600');
      res.json(await artSizes);
    } catch (e) {
      next(e);
    }
  });
  // "Change drawing" in the editor: the other one-colour drawings of the same pack (each with its white copy), for a
  // ready design's drawing. Never licensed art (official artwork stays as supplied). QA / owner, 28 Nov.
  const artSiblings = new Map();
  /** How compact a drawing is: the share of its pieces' box that is ink, and that box's share of the frame. */
  async function artShape(file) {
    const { data, info } = await sharp()(file, { density: 48 }).resize(200, 200, { fit: 'inside' }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let n = 0; let x0 = Infinity; let y0 = Infinity; let x1 = -1; let y1 = -1;
    for (let y = 0; y < info.height; y++) {
      for (let x = 0; x < info.width; x++) {
        if (data[(y * info.width + x) * 4 + 3] <= 40) continue;
        n++;
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
    if (!n) return { fill: 0, box: 0 };
    const bw = x1 - x0 + 1; const bh = y1 - y0 + 1;
    return { fill: n / (bw * bh), box: (bw * bh) / (info.width * info.height) };
  }
  app.get('/api/art-similar', asyncRoute(async (req, res) => {
    const m = /^\/img\/art\/([a-z0-9-]{1,40})\/([A-Za-z0-9_-][A-Za-z0-9_.-]{0,100})\.svg$/.exec(String(req.query.src || ''));
    if (!m || /^licensed/.test(m[1])) throw new HttpError(404, 'notFound');
    if (!artSiblings.has(m[1])) {
      artSiblings.set(m[1], (async () => {
        const dir = path.join(__dirname, '..', 'public', 'img', 'art', m[1]);
        let files = [];
        try { files = fs.readdirSync(dir).filter((f) => /^[A-Za-z0-9_-][A-Za-z0-9_.-]{0,100}\.svg$/.test(f)); } catch (e) { files = []; }
        const have = new Set(files);
        const out = [];
        for (const f of files.filter((x) => !/-white\.svg$/.test(x) && have.has(x.replace(/\.svg$/, '-white.svg'))).sort()) {
          // Only drawings that stand alone (one compact picture): a quote's decorations spread round its own words
          // land on the other quote's words (QA 28 Nov).
          const shape = await artShape(path.join(dir, f)).catch(() => null);
          if (!shape || shape.fill < 0.2 || shape.box > 0.45) continue;
          out.push({ src: `/img/art/${m[1]}/${f}`, dark: `/img/art/${m[1]}/${f.replace(/\.svg$/, '-white.svg')}` });
        }
        return out;
      })().catch(() => []));
    }
    // The same kind first (a drawing without words is offered drawings without words).
    const own = m[2].replace(/-white$/, '');
    const plain = /-nowords$/.test(own);
    const all = (await artSiblings.get(m[1])).filter((a) => !a.src.endsWith(`/${own}.svg`));
    const same = all.filter((a) => /-nowords\.svg$/.test(a.src) === plain);
    res.set('Cache-Control', 'public, max-age=3600');
    res.json({ items: same.slice(0, 60) });
  }));
  // Its small picture, cut to the drawing's pieces (the file carries the whole quote's frame, mostly empty).
  const artThumbs = new Map();
  app.get('/api/art-thumb', asyncRoute(async (req, res) => {
    const m = /^\/img\/art\/([a-z0-9-]{1,40})\/([A-Za-z0-9_-][A-Za-z0-9_.-]{0,100})\.svg$/.exec(String(req.query.src || ''));
    if (!m || /^licensed/.test(m[1])) throw new HttpError(404, 'notFound');
    const file = path.join(__dirname, '..', 'public', 'img', 'art', m[1], `${m[2]}.svg`);
    if (!fs.existsSync(file)) throw new HttpError(404, 'notFound');
    if (!artThumbs.has(file)) {
      if (artThumbs.size > 400) artThumbs.clear();
      artThumbs.set(file, sharp()(file, { density: 96 }).resize(480, 480, { fit: 'inside' }).trim().resize(128, 128, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).webp({ quality: 80 }).toBuffer().catch(() => null));
    }
    const buf = await artThumbs.get(file);
    if (!buf) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'public, max-age=86400');
    res.type('image/webp').send(buf);
  }));
  app.get('/img-w/:w/:dir/:file', (req, res, next) => sizedPhoto(req, res, next, SIZED_DIRS.has(req.params.dir) ? req.params.dir : null));

  // ---------- Catalog ----------
  // CAPTCHA (Cloudflare Turnstile, see src/captcha.js): the site key for the forms, null when off.
  app.get('/api/captcha', (req, res) => {
    res.set('Cache-Control', 'no-store');
    res.json({ siteKey: captcha ? captcha.siteKey : null });
  });
  app.get('/api/products', (req, res) => {
    res.json({
      currency: CURRENCY,
      mockup: { width: MOCKUP_WIDTH, height: MOCKUP_HEIGHT },
      pricing: { extraSide: EXTRA_SIDE_PRICE, shipping: deliveryPrices().flat, freeShippingOver: deliveryPrices().freeOver },
      delivery: { standardDays: DELIVERY_DAYS.standard, expressDays: DELIVERY_DAYS.express, expressFee: expressFee() },
      // Paying in advance only: the pages' wording, and whether the transfer details are saved.
      payment: { ...PAYMENT, transfer: Boolean(paySettings().wallet || paySettings().instapay), online: false },
      categories: CATEGORIES,
      governorates: GOVERNORATES,
      contact: { whatsapp: notify.shopWhatsApp() || null },
      // The places for a customer's own details the shop's designs use ({Name}, {الاسم}…): the editor
      // says one is left unfilled, as the server does.
      fields: templateFields(),
      // Hidden, removed and sold-out products aren't in the shop (admin → Products).
      products: PRODUCTS.filter(catalog.visible).map((p) => publicProduct(finishesMod.forShop(catalog.forShop(p), finishesOn))), // ed: #340: gloss.forShop is gone (business and folded cards have no gloss option any more); finishes come from finishesMod
    });
  });

  // The name of any product, also one not in the shop (saved drafts and carts name it), and where
  // it stands: 'live', 'paused' (back soon; `backOn` when it comes back on a set day), 'retired'
  // (no longer sold: the page offers similar products from the same category) or 'soldOut'.
  app.get('/api/products/:id/name', (req, res) => {
    const p = getProduct(req.params.id);
    if (!p) throw new HttpError(404, 'unknownProduct');
    const s = catalog.shopState(p);
    res.json({ id: p.id, name: p.name, category: p.category, available: s.state === 'live', state: s.state, ...(s.backOn ? { backOn: s.backOn } : {}) });
  });

  // ---------- Designs ----------
  // A design is one customised product, saved when the shopper adds it to
  // the cart. It is created in three steps so large print files travel as
  // plain binary uploads:
  //   1. POST   /api/designs                      layout + options -> id and upload token
  //   2. PUT    /api/designs/:id/files/:name      each PNG/SVG file
  //   3. POST   /api/designs/:id/complete         checks files, embeds colour profile + DPI
  // ---------- Proofs, approval and review ----------
  // A proof is what the customer approves: product, colour, size, pieces,
  // every printed side at its physical size and the production file itself.
  // The approval is recorded against a fingerprint (proofHash) of all of it;
  // production files are refused if they no longer match, and any change
  // after approval needs a new approval.
  let preflightModule = null;
  const pf = () => {
    try {
      return (preflightModule ||= require('./preflight'));
    } catch (e) {
      return null;
    }
  };
  /**
   * What the customer approves: a version of the design. Every material change after the
   * order (a corrected file from the shop, a redrawn book page) makes a new version.
   * Sent and checked as `proofHash` ("v3").
   */
  const proofHashOf = (d) => `v${d.version || 1}`;
  const LARGE_ORDER = 50;
  /** Why a design needs the shop to look at it before printing (empty: approval at checkout is enough). */
  function reviewReasons(d, { sample = false } = {}) {
    // A plain item: nothing printed, nothing to check.
    if (d.kind === 'blank') return [];
    const r = [];
    if (d.preflight && d.preflight.status === 'fail') r.push('preflight');
    if (d.merge) r.push('nameList');
    if (d.method === 'embroidery') r.push('embroidery');
    if (d.imports && d.imports.length) r.push('imported');
    // Licensed artwork: checked by hand before printing (art unchanged, the right legal notice).
    if (d.licensed) r.push('licensed');
    // The customer went on past a print-check warning ("Add to cart anyway"): the shop looks before it is made
    // (owner's decision, 28 Nov: QA #39). Which points: the design's clientChecks, shown on the Review card.
    if (d.checksAccepted) r.push('accepted');
    // #340 F3 (part c, Management's answer 32): every design with a finish (a black folder always has one) is looked at before it goes
    // to the maker: where each finish goes and its foil colour. (A pack of 5,000 counts as one piece: «bulk» would never send it.)
    if (finishWork.passesOf(d).length) r.push('finish');
    // Photo sets are many prints by nature: no check by hand just for the number.
    if (copiesOf(d) >= LARGE_ORDER && d.kind !== 'photoset') r.push('bulk');
    if (sample) r.push('sample');
    return r;
  }
  /** The automatic checks of a design's print files (and the editor's own report), kept on the design. */
  async function runPreflight(d) {
    const mod = pf();
    if (d.kind === 'photoset') {
      // Photos too small for their print size (worked out by the photos page from the original).
      const product = getProduct(d.productId);
      const min = (product && product.photo && product.photo.lowDpi) || 150;
      const low = d.photos.filter((p) => p.dpi && p.dpi < min);
      d.preflight = { status: low.length ? 'warn' : 'pass', checks: low.length ? [{ id: 'photoLowRes', level: 'warn', params: { count: low.length, photos: low.map((p) => p.n).join(', ') } }] : [], at: new Date().toISOString() };
      return d.preflight;
    }
    // (A plain item, kind 'blank', has nothing to print: no print file to check. QA 28 Nov.)
    if (!mod || d.kind === 'book' || d.kind === 'gangsheet' || d.kind === 'blank') {
      d.preflight = { status: 'pass', checks: [], at: new Date().toISOString() };
      return d.preflight;
    }
    try {
      let result = await mod.preflight(gloss.withoutGlossSides({ ...d, sides: (d.sides || []).filter((sd) => !finishesMod.isFinishSide(sd) && sd.ink !== false) }), { // ed: #340: the print-file checks look at printed sides, not at a finish mask or the black card's picture-only side
         readFile: (name) => fs.readFileSync(store.designFile(d.id, name)), product: getProduct(d.productId) });
      if (d.clientChecks && mod.mergeClientChecks) result = mod.mergeClientChecks(result, d.clientChecks);
      d.preflight = { ...result, at: new Date().toISOString() };
    } catch (e) {
      console.warn('[preflight]', d.id, e.message);
      d.preflight = { status: 'warn', checks: [{ id: 'checkFailed', level: 'warn', params: {} }], at: new Date().toISOString() };
    }
    return d.preflight;
  }
  // Big pictures take a lot of memory while they are read: at most two such jobs at a time.
  let heavyRunning = 0;
  const heavyWaiting = [];
  async function heavy(fn) {
    while (heavyRunning >= 2) await new Promise((resolve) => heavyWaiting.push(resolve));
    heavyRunning++;
    try {
      return await fn();
    } finally {
      heavyRunning--;
      const next = heavyWaiting.shift();
      if (next) next();
    }
  }
  /** A small picture of each side's production file (the artwork exactly as printed) for proofs. */
  async function makeProofImages(d) {
    if (d.kind === 'book' || d.kind === 'gangsheet' || d.kind === 'photoset') return;
    for (const sd of d.sides) {
      try {
        const out = await sharp()(fs.readFileSync(store.designFile(d.id, `${sd.id}-${sd.ink === false ? 'preview' : 'print'}.png`)), { limitInputPixels: 130e6 }) // (#340: the black card's side has its picture only)
          .resize(1400, 1400, { fit: 'inside', withoutEnlargement: true }).png({ compressionLevel: 8 }).toBuffer();
        store.writeDesignFile(d.id, `${sd.id}-proof.png`, out);
      } catch (e) {
        console.warn('[proof image]', d.id, sd.id, e.message);
      }
    }
  }
  /** The proof as the customer and the shop see it (see the shared contract). */
  async function proofFor(d, item = null) {
    const product = getProduct(d.productId);
    // Plain items made before their check was skipped kept a "print file missing" fail: checked again (QA 28 Nov).
    if (d.kind === 'blank' && d.preflight && d.preflight.status !== 'pass') d.preflight = null;
    if (!d.preflight && d.kind !== 'book') {
      await runPreflight(d);
      store.save();
    }
    if (d.kind !== 'book' && d.kind !== 'gangsheet' && !fs.existsSync(store.designFile(d.id, `${d.sides[0].id}-proof.png`))) await makeProofImages(d);
    const list = d.merge ? readMergeList(d) : null;
    const side = (sd) => {
      const def = product && product.sides.find((x) => x.id === sd.id);
      return {
        id: sd.id, name: sd.name, widthIn: sd.widthIn, heightIn: sd.heightIn, bleedIn: sd.bleedIn || 0, safeIn: def ? def.safeIn || 0 : 0,
        ...(sd.process ? { process: sd.process } : {}),
        dpi: sd.dpi || null, widthPx: sd.widthPx || null, heightPx: sd.heightPx || null,
        artworkUrl: d.kind === 'gangsheet' ? `/files/designs/${d.id}/front-preview.png?v=${d.version || 1}` : `/files/designs/${d.id}/${sd.id}-proof.png?v=${d.version || 1}`,
        previewUrl: d.kind === 'book' ? bookCoverUrl(d)
          : d.replaced && d.replaced[sd.id] ? null : `/files/designs/${d.id}/${sd.id}-preview.png`,
        ...gloss.proofSide(d, sd, (g) => `/files/designs/${d.id}/${g.id}-proof.png?v=${d.version || 1}`), // ed: #340: the finishes on this side, approved with it ({ finishes: [{ id, pass, name, maskUrl, parts, coveragePct }] }, in the order of the passes)
      };
    };
    return {
      designId: d.id,
      version: d.version || 1,
      proofHash: proofHashOf(d),
      product: product ? { id: product.id, name: product.name, ...(product.colorLabel ? { colorLabel: product.colorLabel } : {}) } : { id: d.productId, name: d.productName },
      color: d.color, size: d.size, quantities: withoutLinePrices(withPacks(d.productId, d.quantities)), copies: copiesOf(d),
      // (An ordered item's method: the shop may have switched it between DTG and DTF. QA 26 Nov.)
      method: d.method || 'print', process: (item && item.process && item.process !== 'embroidery' && d.method !== 'embroidery' ? item.process : null) || d.process || (product && product.process) || null,
      ...(embSideOf(d) ? { embSide: embSideOf(d) } : {}),
      // (#340: a folder's lamination as chosen, for the proof's «السلوفان: مط (داخل في السعر)» row.)
      ...(finishesMod.finishesOf(d).length && d.options && d.options.lamination ? { lamination: d.options.lamination } : {}),
      sides: d.kind === 'book' ? [] : gloss.proofSides(d).filter((sd) => !finishesMod.isFinishSide(sd)).map(side), // ed: #340: a finish layer is no side of the proof (it shows on its printed side; the black card's picture side stays)
      ...(d.kind === 'book' ? { pages: bookFor(d.bookId).pages.map((_, i) => `/api/books/designs/${d.id}/pages/${i}.jpg?v=${d.version || 0}&${pagesQuery(d)}`) } : {}),
      ...(list ? { merge: { count: d.merge.count, columns: list.columns, sample: list.rows.slice(0, 3) } } : {}),
      ...(d.kind === 'photoset' ? { photos: d.photos.map((p) => ({ n: p.n, size: p.size, copies: p.copies, orientation: p.orientation, dpi: p.dpi, url: `/files/designs/${d.id}/photos/${p.n}.jpg?v=${d.version || 1}` })), options: d.options || null } : {}),
      preflight: d.preflight ? { status: d.preflight.status, checks: d.preflight.checks } : { status: 'pass', checks: [] },
      review: { needed: reviewReasons(d).length > 0, reasons: reviewReasons(d) },
      // A ready design added as it is: taken as approved at checkout, no tick (see readyDesign).
      ...(readyDesign(d) ? { ready: true } : {}),
    };
  }
  /** A ready design from the shop's library, unchanged (POST /api/designs marks it `readyFrom`) and not changed since. */
  const readyDesign = (d) => Boolean(d && d.readyFrom && (d.version || 1) === 1 && !d.kind && !d.merge);
  app.get('/api/designs/:id/proof', async (req, res, next) => {
    try {
      const d = UUID_RE.test(req.params.id) && store.getDesign(req.params.id);
      if (!d || (d.status && d.status !== 'ready')) throw new HttpError(404, 'designNotFound');
      res.set('Cache-Control', 'no-store');
      const proof = await proofFor(d);
      // (The first names of a name list only for who may read the list.)
      if (proof.merge && proof.merge.sample && !listOpenFor(req, d)) proof.merge = { ...proof.merge, sample: [] };
      // (#203: a book's pages only for who may open the book: its edit token, the order's key, a sign-in.)
      if (proof.pages && !bookOpenFor(req, d)) proof.pages = [];
      res.json(proof);
    } catch (e) {
      next(e);
    }
  });
  /** The approval as recorded on an order item, and its history entry. */
  function recordApproval(item, d, { via, sample = false, note = null }) {
    const now = new Date().toISOString();
    const proofHash = proofHashOf(d);
    item.approval = { proofHash, version: d.version || 1, at: now, by: 'customer', via, sample: Boolean(sample) };
    item.approvals = [...(item.approvals || []), { action: 'approved', by: 'customer', via, at: now, proofHash, version: d.version || 1, ...(note ? { note } : {}) }];
  }
  /** Is the design still the version the customer approved? */
  function approvedFilesMatch(item, d) {
    if (!item.approval) return true; // orders from before approvals existed
    return item.approval.proofHash === proofHashOf(d);
  }
  /** The proof link's language: an English order's proof opens in English where no language was chosen yet (QA #18). */
  const langParam = (order) => (order && order.lang === 'en' ? '&lang=en' : '');
  /** A link the customer can open to approve a new proof (kept on the item until used). */
  function newProofLink(item) {
    item.proofToken = crypto.randomBytes(18).toString('base64url');
    item.proofTokenAt = new Date().toISOString();
    return `/proof?t=${item.proofToken}`;
  }
  /**
   * "Edit it and send it again" for an item waiting for the customer's changes, without the order's key: a link
   * for that item only (the editor, then the new version). The shop can pass it on by WhatsApp (a customer with
   * no email), and the proof page gives it after "Ask for changes". It opens no amounts and no other item.
   */
  function newReviseLink(item) {
    item.reviseToken = crypto.randomBytes(18).toString('base64url');
    return reviseLinkOf(null, item);
  }
  function reviseLinkOf(order, item) {
    if (!item.reviseToken || item.status !== 'changes_requested' || item.kind || !UUID_RE.test(item.designId || '')) return null;
    const o = order || store.findItem(item.id)?.order;
    // (In the order's language, as the proof link: an English order's change link opened in Arabic. QA #18.)
    return o ? `/editor?design=${item.designId}&revise=${o.id}.${item.id}&rt=${item.reviseToken}${langParam(o)}` : null;
  }
  const sameSecret = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
  const LIST_KEY_RE = /^[A-Za-z0-9_-]{20,40}$/;
  /**
   * Who may read a design's name list (customers' names): the key kept with its cart item (x-list-key), the team
   * (signed in), the order's own link or account, or the item's "edit and send again" link. Not the design's id alone,
   * which is in public picture links (owner's OK, 26 Nov, from the security review).
   */
  function listOpenFor(req, design) {
    if (!design || !design.merge) return false;
    const k = String(req.get('x-list-key') || '');
    if (design.listKeyHash && LIST_KEY_RE.test(k) && sameSecret(sha(k), design.listKeyHash)) return true;
    const tok = security.bearer(req);
    if (tok && (auth.verify(tok) || auth.verifyStaff(tok, staffList()))) return true;
    const order = design.orderId && store.getOrder(design.orderId);
    if (order && order.linkKey && orderOpenFor(req, order)) return true;
    const rt = String(req.get('x-revise-token') || '');
    if (order && rt && order.items.some((it) => it.designId === design.id && it.reviseToken && sameSecret(rt, it.reviseToken))) return true;
    return false;
  }
  function findByProofToken(token) {
    if (!/^[A-Za-z0-9_-]{20,40}$/.test(String(token || ''))) return null;
    for (const order of store.listOrders()) {
      for (const item of order.items) {
        if (item.proofToken && item.proofToken.length === token.length && crypto.timingSafeEqual(Buffer.from(item.proofToken), Buffer.from(token))) return { order, item };
      }
    }
    return null;
  }
  /**
   * The shop's address for links in emails: SITE_URL, else this request's host only when it is
   * one of the shop's own (ALLOWED_HOSTS, default ebda3.me and www, plus localhost). Anyone can
   * send any Host header, and a reset link pointing at their site would hand them the account.
   */
  const SHOP_HOSTS = String(process.env.ALLOWED_HOSTS || 'ebda3.me,www.ebda3.me').toLowerCase().split(',').map((h) => h.trim()).filter(Boolean);
  const linkBase = (req) => {
    if (notify.siteUrl()) return notify.siteUrl();
    const host = String(req.get('host') || '').toLowerCase();
    const ok = SHOP_HOSTS.includes(host) || /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host);
    return ok ? `${isHttps(req) ? 'https' : 'http'}://${host}` : '';
  };
  const siteOf = (req) => linkBase(req);
  /** Email the customer a proof to approve, or the shop's request for changes (never blocks the request). */
  function tellCustomer(order, item, kind, note, req) {
    if (typeof notify.proofMessage !== 'function') return;
    const orderLink = notify.orderLink(siteOf(req), order);
    // (The customer's proof link carries the order's key: "back to my order" works from any phone. The shop's
    // own copy of the proof link, in Review, has no key.)
    const link = item.proofToken ? `${siteOf(req)}/proof?t=${item.proofToken}${order.linkKey ? `&k=${order.linkKey}` : ''}${langParam(order)}` : orderLink;
    Promise.resolve().then(() => notify.proofMessage(order, item, { kind, note, link, orderLink, siteUrl: siteOf(req) }))
      .then((r) => {
        item.proofEmails = [...(item.proofEmails || []), { kind, at: new Date().toISOString(), ...(r || {}) }].slice(-10);
        store.save();
      })
      .catch((e) => console.warn('[notify] proof email failed:', e.message));
  }
  /** Admin view of an item with its proof. */
  async function reviewItem(order, item) {
    const d = store.getDesign(item.designId);
    return {
      ...adminItem(order, item, order.items.indexOf(item)),
      proof: d ? await proofFor(d, item) : null,
      proofLink: item.proofToken ? `/proof?t=${item.proofToken}${langParam(order)}` : null,
      // The shop's edit waiting for an owner to say it prints without asking (so nobody edits it twice meanwhile).
      ...(() => {
        const a = (store.db.approvals || []).find((x) => x.status === 'pending' && x.action === 'POST /api/admin/items/:itemId/shop-edit/print' && String(x.path || '').includes(`/items/${item.id}/`));
        return a ? { shopEditWaiting: { id: a.id, at: a.at, by: a.by && a.by.name } } : {};
      })(),
      reviseLink: reviseLinkOf(order, item),
      filesMatchApproval: d ? approvedFilesMatch(item, d) : false,
      // #257: paid or waiting for payment (a state, not an amount: Operations see it on order rows too).
      paid: !order.payment || order.payment.status === 'paid',
    };
  }

  // Customer: open a proof link, approve it or ask for changes.
  app.get('/api/proofs/:token', async (req, res, next) => {
    try {
      const found = findByProofToken(req.params.token);
      if (!found) throw new HttpError(404, 'proofNotFound');
      const { order, item } = found;
      const d = store.getDesign(item.designId);
      if (!d) throw new HttpError(404, 'proofNotFound');
      res.set('Cache-Control', 'no-store');
      const reviseLink = item.status === 'changes_requested' ? reviseLinkOf(order, item) : null;
      const team = teamActingAsCustomer(req, order);
      res.json({ ...(team ? { team: true } : {}), order: { id: order.id, number: order.number }, item: { id: item.id, position: order.items.indexOf(item) + 1, productName: item.productName }, proof: await proofFor(d, item), note: (item.review && item.review.note) || null, status: item.status, ...(reviseLink ? { reviseLink } : {}) });
    } catch (e) {
      next(e);
    }
  });
  app.post('/api/proofs/:token', express.json({ limit: '8kb' }), (req, res) => {
    const found = findByProofToken(req.params.token);
    if (!found) throw new HttpError(404, 'proofNotFound');
    const { order, item } = found;
    if (item.status !== 'awaiting_approval') throw new HttpError(409, 'proofDone');
    if (teamActingAsCustomer(req, order)) throw new HttpError(403, 'proofTeam');
    const d = store.getDesign(item.designId);
    const b = req.body || {};
    const comment = String(b.comment || '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, 1000);
    const now = new Date().toISOString();
    if (b.decision === 'approve') {
      if (b.proofHash && b.proofHash !== proofHashOf(d)) throw new HttpError(409, 'proofChanged', { designId: d.id });
      // (#340: its finishes approved with the second tick.)
      if (d && finishesMod.finishesOf(d).length && b.finishes !== true) throw new HttpError(400, 'finishApprove', { designId: d.id });
      // A sample asked for at checkout stays asked for with the new approval.
      recordApproval(item, d, { via: 'proof-link', note: comment || null, sample: Boolean(item.sampleWanted || (item.approval && item.approval.sample)) });
      if (d.preflight && d.preflight.status === 'fail') {
        // A version whose automatic check failed ("nothing to print here") waits for the team, as the proof page says
        // ("our team will check this before printing"): it went straight to the print queue. QA 25 Nov.
        item.status = 'review';
        item.review = { ...(item.review || {}), needed: true, reasons: [...new Set([...((item.review && item.review.reasons) || []), 'preflight'])], status: 'pending' };
      } else {
        item.status = 'queued';
        item.review = { ...(item.review || { needed: false, reasons: [] }), status: 'done' };
      }
    } else if (b.decision === 'reject') {
      // (What to change, in words: an empty or invisible-only comment gives the shop nothing to act on. QA 25 Nov.)
      if (!noteText(comment, 1000)) throw new HttpError(400, 'noteRequired');
      item.status = 'changes_requested';
      newReviseLink(item);
      item.approvals = [...(item.approvals || []), { action: 'rejected', by: 'customer', at: now, proofHash: proofHashOf(d), version: d.version || 1, note: comment || null }];
    } else {
      throw new HttpError(400, 'badDecision');
    }
    item.history.push({ status: item.status, at: now });
    // (The link stays: opened again it shows the decision, and after "Ask for changes" the edit link again — it said
    // "no longer works" on a reload. QA 25 Nov. A new proof gets a new link.)
    store.save();
    // Changes asked for: can the customer make them in the editor from their order page? (Same rule as there;
    // the proof page has no key to ask the order itself.)
    const editable = item.status === 'changes_requested' && !item.kind && UUID_RE.test(item.designId || '');
    res.json({ status: item.status, orderId: order.id, editable, ...(editable ? { reviseLink: reviseLinkOf(order, item) } : {}) });
  });

  // Shop: the jobs that need a person, and what they can do with them.
  const adminOnly = (req, res, next) => requireAdmin(req, res, next);
  app.get('/api/admin/review', adminOnly, async (req, res, next) => {
    try {
      const items = [];
      for (const order of store.listOrders()) {
        if (order.cancelled) continue; // (QA #9)
        for (const item of order.items) if (REVIEW_STATUSES.includes(item.status)) items.push(await reviewItem(order, item));
      }
      items.sort((a, b) => a.orderedAt.localeCompare(b.orderedAt) || a.position - b.position);
      res.json({ items });
    } catch (e) {
      next(e);
    }
  });
  app.post('/api/admin/items/:itemId/review', adminOnly, express.json({ limit: '8kb' }), async (req, res, next) => {
    try {
      const found = store.findItem(req.params.itemId);
      if (!found) throw new HttpError(404, 'itemNotFound');
      const { order, item } = found;
      // (No decision while a corrected file for it is being saved: it would be about the file before. QA 25 Nov.)
      if (replacingItems.has(item.id)) throw new HttpError(409, 'fileBeingReplaced');
      const d = store.getDesign(item.designId);
      const b = req.body || {};
      // (Invisible marks only isn't a note: a required note has to say something. QA 25 Nov.)
      const rawNote = String(b.note || '').trim().slice(0, 2000);
      const note = noteText(rawNote, 2000);
      const now = new Date().toISOString();
      if (b.action === 'reopen') {
        // An item the customer approved, that can't be printed as it is (owner's request, 25 Nov): back to Review,
        // where the shop fixes the file (the customer approves the new proof) or asks the customer for a change.
        // Waiting to print or on the press only; printed or shipped jobs are not sent back. The reason is the team's:
        // the customer hears nothing until the shop sends the new proof or the change request.
        if (!['queued', 'printing'].includes(item.status)) throw new HttpError(409, 'reopenNotNow');
        if (filmMaking.has(item.id)) throw new HttpError(409, 'filmBeingMade');
        if (sendingItems.has(item.id)) throw new HttpError(409, 'jobMoved');
        if (!note) throw new HttpError(400, 'noteRequired');
        const warnings = [];
        // One warning per printing house (its latest send): the same house sent the job twice was told twice (QA 26 Nov).
        const byHouse = new Map();
        for (const sd of (item.sends || []).filter((x) => x.status === 'sent' || x.status === 'opened')) byHouse.set(sd.houseId || sd.houseName, sd);
        for (const sd of [...byHouse.values()].slice(-3)) warnings.push({ kind: 'house', house: sd.houseName, at: sd.at });
        if (item.filmBatch) warnings.push({ kind: 'film', film: item.filmBatch.id, at: item.filmBatch.at });
        item.status = 'review';
        // (The printing house or film to stop stays with the job, on its Review card: it was only a 5-second toast.)
        item.review = { needed: true, reasons: [...new Set(['reopened', ...((item.review && item.review.reasons) || [])])], status: 'pending', reopenReason: note, ...(warnings.length ? { reopenWarnings: warnings } : {}) };
        item.approvals = [...(item.approvals || []), { action: 'reopened', by: 'shop', at: now, note, proofHash: d ? proofHashOf(d) : null, version: d ? d.version || 1 : null, ...(warnings.length ? { warnings } : {}) }];
        // A film made with the old artwork can't be used for it: it goes on a new film once approved again.
        delete item.filmBatch;
        item.history.push({ status: item.status, at: now });
        store.save();
        return res.json({ ...(await reviewItem(order, item)), warnings });
      }
      // Only a job that is waiting for review (a Review tab left open must not send a shipped job back).
      if (!REVIEW_STATUSES.includes(item.status)) throw new HttpError(409, 'notInReview');
      if (b.action === 'approve' && item.status === 'awaiting_approval' && d) {
        // The proof is with the customer and they confirmed another way (WhatsApp, a call), as the Review card says:
        // approved by the shop for them, with the note of how. Their proof link isn't replaced and they aren't sent
        // a second proof (it made a new link and killed the first: QA 25 Nov).
        if (!note) throw new HttpError(400, 'confirmNoteRequired');
        recordApproval(item, d, { via: 'shop', note, sample: Boolean(item.sampleWanted || (item.approval && item.approval.sample)) });
        item.approval.by = 'shop';
        item.approvals[item.approvals.length - 1].by = 'shop';
        item.status = 'queued';
        item.review = { ...(item.review || { reasons: [] }), needed: true, status: 'done' };
      } else if (b.action === 'approve') {
        // The customer was asked for changes (they have an edit link): printing it as it is needs a note saying why,
        // like a version the customer confirmed another way. (It went to print with no word. QA 26 Nov.)
        if (item.status === 'changes_requested' && !note) throw new HttpError(400, 'changesApproveNote');
        // Printed only from what the customer approved; otherwise they get the proof first.
        if (item.approval && d && approvedFilesMatch(item, d)) item.status = 'queued';
        else {
          item.status = 'awaiting_approval';
          newProofLink(item);
          tellCustomer(order, item, 'proof', note, req);
        }
        item.review = { ...(item.review || { reasons: [] }), needed: true, status: 'done', ...(note ? { note } : {}) };
        item.approvals = [...(item.approvals || []), { action: 'reviewed', by: 'shop', at: now, proofHash: d ? proofHashOf(d) : null, version: d ? d.version || 1 : null, ...(note ? { note } : {}) }];
      } else if (b.action === 'changes') {
        // (Kids' books and photo prints aren't made in the editor: the customer has nothing to change them with. The
        // shop replaces the photo in Review instead. QA 25 Nov.)
        if (item.kind) throw new HttpError(409, 'changesNotForKind');
        if (!note) throw new HttpError(400, 'noteRequired');
        item.status = 'changes_requested';
        newReviseLink(item);
        item.review = { ...(item.review || { reasons: [] }), needed: true, status: 'pending', note };
        item.approvals = [...(item.approvals || []), { action: 'changes', by: 'shop', at: now, note, proofHash: d ? proofHashOf(d) : null, version: d ? d.version || 1 : null }];
        tellCustomer(order, item, 'changes', note, req);
      } else {
        throw new HttpError(400, 'badDecision');
      }
      item.history.push({ status: item.status, at: now });
      store.save();
      res.json(await reviewItem(order, item));
    } catch (e) {
      next(e);
    }
  });
  // The shop fixes the artwork: a corrected print file (same size), kept as a new version; the customer approves it.
  // While one is processed (a second or two), the job can't start printing or get another file (QA 25 Nov).
  // Kept in a lock file per job in the data folder too, so every copy of the app sharing it sees it (QA 26 Nov: on a
  // second copy, "start printing" went through while the file was being swapped, then was silently undone; a job sent
  // back to Review there during a film stayed on the film). A copy that stopped mid-way leaves one: older than 10
  // minutes, it no longer counts.
  const locksDir = path.join(dataDir, 'locks');
  fs.mkdirSync(locksDir, { recursive: true });
  const itemLocks = (kind) => {
    const mine = new Set();
    const file = (id) => path.join(locksDir, `${kind}-${String(id).replace(/[^\w-]/g, '')}`);
    return {
      has: (id) => {
        if (mine.has(id)) return true;
        try {
          return Date.now() - fs.statSync(file(id)).mtimeMs < 10 * 60e3;
        } catch (e) {
          return false;
        }
      },
      add: (id) => {
        mine.add(id);
        try { fs.writeFileSync(file(id), String(process.pid)); } catch (e) { /* this copy still knows */ }
      },
      delete: (id) => {
        mine.delete(id);
        fs.rmSync(file(id), { force: true });
      },
    };
  };
  const replacingItems = itemLocks('replacing');
  // Jobs being put on a DTF film right now (the film route): not sent back to Review until it's made.
  const filmMaking = itemLocks('film');
  // Jobs being sent to a printer or workshop right now (its files made, the message out): no corrected file, no new photo
  // and no «back to Review» meanwhile. (No printing in house, #240: the send is what starts it, so a file swapped while
  // the send was making its files went out unseen with the old one, and the job was at the printer while it waited for
  // the customer's OK of the new file.)
  const sendingItems = itemLocks('sending');
  app.put('/api/admin/items/:itemId/replacement/:side', adminOnly, express.raw({ type: () => true, limit: '60mb' }), async (req, res, next) => {
    let marked = null;
    // (Held until the new file is fully saved, not until the connection closes: a dropped connection let the job
    // start printing while the file was still being swapped. QA 25 Nov.)
    try {
      const found = store.findItem(req.params.itemId);
      if (!found) throw new HttpError(404, 'itemNotFound');
      const { order, item } = found;
      const d = store.getDesign(item.designId);
      const sd = d && d.kind !== 'book' && d.kind !== 'gangsheet' && d.kind !== 'photoset' && d.sides.find((x) => x.id === req.params.side);
      if (!sd) throw new HttpError(404, 'notFound');
      if (['printing', 'printed', 'shipped'].includes(item.status) || sendingItems.has(item.id)) throw new HttpError(409, 'alreadyPrinting');
      if (replacingItems.has(item.id)) throw new HttpError(409, 'fileBeingReplaced');
      // A side with the customer's name list: its files are made per name, so one picture can't replace it.
      if (d.merge && d.merge.sides && d.merge.sides[sd.id]) throw new HttpError(409, 'replaceNames');
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_SIGNATURE)) throw new HttpError(400, 'badImage');
      if (buf.readUInt32BE(16) !== sd.widthPx || buf.readUInt32BE(20) !== sd.heightPx) throw new HttpError(400, 'replacementSize', { w: sd.widthPx, h: sd.heightPx });
      replacingItems.add(item.id);
      marked = item.id;
      // A second side corrected before the customer answered (front, then back): the same proof link, which shows
      // the latest files, and no second message within 10 minutes; the notes of what changed go together. QA 25 Nov.
      const proofOpen = item.status === 'awaiting_approval' && Boolean(item.proofToken);
      const toldRecently = proofOpen && item.shopProofAt && Date.now() - Date.parse(item.shopProofAt) < 10 * 60 * 1000;
      const noteBefore = proofOpen && item.review && item.review.note ? String(item.review.note) : '';
      // What the shop changed, for the customer (with the new proof, in the email and on the proof page).
      let changeNote = '';
      try { changeNote = decodeURIComponent(String(req.get('x-review-note') || '')).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim().slice(0, 1000); } catch (e) { changeNote = ''; }
      if (!noteText(changeNote, 1000)) changeNote = '';
      // The old file stays, so every version that was ever approved can be found again.
      const v = d.version || 1;
      const cur = store.designFile(d.id, `${sd.id}-print.png`);
      if (fs.existsSync(cur)) fs.copyFileSync(cur, store.designFile(d.id, `${sd.id}-print.v${v}.png`));
      let png = buf;
      try {
        png = await printfiles.finalizePrintPng(buf, sd.dpi);
      } catch (e) { /* keep as sent */ }
      store.writeDesignFile(d.id, `${sd.id}-print.png`, png);
      // Files made from the old version are out of date.
      for (const name of fs.readdirSync(store.designDir(d.id))) {
        if (name.startsWith(`${sd.id}-print`) && name !== `${sd.id}-print.png` && !/\.v\d+\.png$/.test(name)) fs.rmSync(store.designFile(d.id, name), { force: true });
        // DTF film, DTG underbase and laser files are made from the print file too.
        if (name.startsWith(`${sd.id}-dtf-`) || name.startsWith(`${sd.id}-dtg-`) || [`${sd.id}-laser.svg`, `${sd.id}-engrave.png`, `${sd.id}-cut.svg`].includes(name)) fs.rmSync(store.designFile(d.id, name), { force: true });
        if (/^preview-v\d+\.pdf$/.test(name)) fs.rmSync(store.designFile(d.id, name), { force: true });
        // The UV white layer, the cut lines and a calendar's pages are made from the print file as well.
        if ([`${sd.id}-uv-white.png`, `${sd.id}-cut-shape.svg`, `${sd.id}-cut-contour.svg`, `${sd.id}-calendar.pdf`, `${sd.id}-calendar-marks.pdf`].includes(name)) fs.rmSync(store.designFile(d.id, name), { force: true });
        // …and the embroidery stitch file and the name-list print files.
        if (name.startsWith(`${sd.id}-stitches.`) || /^merge-(print(-marks)?\.pdf|copies\.zip|names\.zip)$/.test(name)) fs.rmSync(store.designFile(d.id, name), { force: true });
      }
      d.version = v + 1;
      // Embroidery: stitched again from the new artwork (thread colours and stitch count with it).
      if (sd.id === embSideOf(d)) item.emb = await makeEmbroidery(d);
      // The customer's vector file shows the old artwork: it stays on disk but is no longer offered.
      sd.hasSvg = false;
      // The product mockup still shows the old artwork: proofs show only the print file for this side.
      d.replaced = { ...(d.replaced || {}), [sd.id]: d.version };
      await makeProofImages(d);
      await runPreflight(d);
      const now = new Date().toISOString();
      // A printed sample first, if asked for at checkout, stays asked for.
      if (item.approval && item.approval.sample) item.sampleWanted = true;
      item.replaced = { ...(item.replaced || {}), [sd.id]: d.version };
      item.approval = null;
      item.status = 'awaiting_approval';
      if (changeNote) {
        const together = toldRecently && noteBefore && !noteBefore.split('\n').includes(changeNote) ? `${noteBefore}\n${changeNote}`.slice(0, 2000) : changeNote;
        item.review = { ...(item.review || { needed: true, reasons: [] }), note: together };
      }
      item.approvals = [...(item.approvals || []), { action: 'changes', by: 'shop', at: now, replaced: true, proofHash: proofHashOf(d), version: d.version, side: sd.id, ...(changeNote ? { note: changeNote } : {}) }];
      item.preflight = d.preflight;
      item.history.push({ status: item.status, at: now });
      if (!proofOpen) newProofLink(item);
      if (!toldRecently) item.shopProofAt = now;
      store.save();
      if (!toldRecently) tellCustomer(order, item, 'proof', (item.review && item.review.note) || '', req);
      if (marked) { replacingItems.delete(marked); marked = null; }
      res.json(await reviewItem(order, item));
    } catch (e) {
      next(e);
    } finally {
      if (marked) replacingItems.delete(marked);
    }
  });
  // ---------- A photo the shop replaces: photo prints and kids' books (owner's decision, 25 Nov) ----------
  // These aren't made in the editor, so "Problem with this file?" had no way out: no print file to correct, and
  // nothing for the customer to change. The team gets a better photo (usually by WhatsApp) and puts it in here with
  // a note of what changed; the customer approves the new proof, as for a corrected print file.
  //   Photo prints: one photo (n = 1, 2…), cut to its print size as the shop's photo page does.
  //   Kids' books: the child's photo (n = face); the AI drawings are made again from it, within the shop's budget.
  app.put('/api/admin/items/:itemId/photo/:n', adminOnly, express.raw({ type: () => true, limit: '25mb' }), async (req, res, next) => {
    let marked = null;
    try {
      const found = store.findItem(req.params.itemId);
      if (!found) throw new HttpError(404, 'itemNotFound');
      const { order, item } = found;
      const d = store.getDesign(item.designId);
      if (!d || !['photoset', 'book'].includes(d.kind)) throw new HttpError(404, 'notFound');
      if (['printing', 'printed', 'shipped'].includes(item.status) || sendingItems.has(item.id)) throw new HttpError(409, 'alreadyPrinting');
      if (replacingItems.has(item.id) || filmMaking.has(item.id)) throw new HttpError(409, 'fileBeingReplaced');
      const photo = d.kind === 'photoset' ? (d.photos || []).find((p) => String(p.n) === req.params.n) : req.params.n === 'face' ? {} : null;
      if (!photo) throw new HttpError(404, 'notFound');
      let changeNote = '';
      try { changeNote = decodeURIComponent(String(req.get('x-review-note') || '')).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim().slice(0, 1000); } catch (e) { changeNote = ''; }
      if (!noteText(changeNote, 1000)) throw new HttpError(400, 'photoNoteNeeded');
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      let meta;
      try {
        meta = await sharp()(buf, { limitInputPixels: 80e6 }).metadata();
      } catch (e) { meta = null; }
      if (!meta || !meta.width || !meta.height || !['jpeg', 'png', 'webp', 'heif', 'gif', 'tiff'].includes(meta.format)) throw new HttpError(400, 'badImage');
      replacingItems.add(item.id);
      marked = item.id;
      // (A second photo before the customer answered: the same proof link and, within 10 minutes, one message.)
      const proofOpen = item.status === 'awaiting_approval' && Boolean(item.proofToken);
      const toldRecently = proofOpen && item.shopProofAt && Date.now() - Date.parse(item.shopProofAt) < 10 * 60 * 1000;
      const noteBefore = proofOpen && item.review && item.review.note ? String(item.review.note) : '';
      const v = d.version || 1;
      const keepOld = (name) => {
        const cur = store.designFile(d.id, name);
        if (fs.existsSync(cur)) fs.copyFileSync(cur, store.designFile(d.id, name.replace(/\.(\w+)$/, `.v${v}.$1`)));
      };
      let what;
      if (d.kind === 'photoset') {
        // Its print size, filled (as the photo page crops), at 300 DPI; its small picture; the contact sheet again.
        keepOld(photo.file);
        const jpg = await sharp()(buf, { limitInputPixels: 80e6 }).rotate().resize(photo.px[0], photo.px[1], { fit: 'cover' }).jpeg({ quality: 92 }).toBuffer();
        store.writeDesignFile(d.id, photo.file, jpegWithDpi(jpg, 300));
        store.writeDesignFile(d.id, photo.thumb, await sharp()(jpg).resize(480, 480, { fit: 'inside' }).jpeg({ quality: 82 }).toBuffer());
        // (How sharp it prints: the photo's own pixels over its print size.)
        const long = Math.max(meta.width, meta.height) / Math.max(photo.px[0], photo.px[1]);
        photo.dpi = Math.max(1, Math.min(10000, Math.round(300 * Math.min(1, long))));
        const sheet = await photoContactSheet(d);
        store.writeDesignFile(d.id, 'front-preview.png', sheet);
        store.writeDesignFile(d.id, 'front-proof.png', sheet);
        const dpis = d.photos.map((p) => p.dpi).filter(Boolean);
        d.sides[0].dpi = dpis.length ? Math.min(...dpis) : 300;
        what = `photo-${photo.n}`;
      } else {
        // The child's photo as the book page takes it; its drawings are made again (the cover now, the rest queued).
        const book = bookFor(d.bookId);
        keepOld('face.jpg');
        const jpg = await sharp()(buf, { limitInputPixels: 80e6 }).rotate().resize(720, 900, { fit: 'cover' }).flatten({ background: '#ffffff' }).jpeg({ quality: 90 }).toBuffer();
        store.writeDesignFile(d.id, 'face.jpg', jpg);
        if (book.kind === 'coloring') store.writeDesignFile(d.id, 'face-line.png', await books.lineArt(jpg));
        for (const f of fs.readdirSync(store.designDir(d.id))) if (/^redraw-\d+\.jpg$/.test(f) || f === 'face-cartoon.jpg') fs.rmSync(store.designFile(d.id, f), { force: true });
        delete d.photoRemoved;
        await makeCartoon(d, req.ip);
        fs.rmSync(store.designFile(d.id, 'book-print.pdf'), { force: true });
        fs.rmSync(store.designFile(d.id, 'book-cover.pdf'), { force: true });
        fs.rmSync(store.designFile(d.id, 'book-preview.pdf'), { force: true });
        what = 'face';
      }
      d.version = v + 1;
      if (d.kind === 'book') store.writeDesignFile(d.id, 'book-preview.png', await (await books.renderPage(bookData(d), 0, 600)).png().toBuffer());
      // The file checks again, for the new photo (a sharp one clears "low resolution"), as a replaced file does.
      await runPreflight(d);
      item.preflight = d.preflight;
      const now = new Date().toISOString();
      if (item.approval && item.approval.sample) item.sampleWanted = true;
      item.approval = null;
      item.status = 'awaiting_approval';
      const together = toldRecently && noteBefore && !noteBefore.split('\n').includes(changeNote) ? `${noteBefore}\n${changeNote}`.slice(0, 2000) : changeNote;
      item.review = { ...(item.review || { needed: true, reasons: [] }), note: together };
      item.approvals = [...(item.approvals || []), { action: 'changes', by: 'shop', at: now, replaced: true, proofHash: proofHashOf(d), version: d.version, side: what, note: changeNote }];
      item.history.push({ status: item.status, at: now });
      if (!proofOpen) newProofLink(item);
      if (!toldRecently) item.shopProofAt = now;
      store.save();
      // (The book's other pages are drawn again in the background, from the new photo.)
      if (d.kind === 'book') queueRedraw(order, item, { force: true });
      if (!toldRecently) tellCustomer(order, item, 'proof', (item.review && item.review.note) || '', req);
      if (marked) { replacingItems.delete(marked); marked = null; }
      res.json(await reviewItem(order, item));
    } catch (e) {
      next(e);
    } finally {
      if (marked) replacingItems.delete(marked);
    }
  });
  app.post('/api/admin/items/:itemId/resend-proof', adminOnly, (req, res) => {
    const found = store.findItem(req.params.itemId);
    if (!found) throw new HttpError(404, 'itemNotFound');
    const { order, item } = found;
    if (item.status !== 'awaiting_approval') throw new HttpError(409, 'proofDone');
    if (!item.proofToken) newProofLink(item);
    store.save();
    tellCustomer(order, item, 'proof', (item.review && item.review.note) || '', req);
    res.json({ proofLink: `/proof?t=${item.proofToken}${langParam(order)}` });
  });

  // ---------- The shop edits the customer's design itself (owner's request, 25 Nov) ----------
  // From Review, "Edit in the editor" opens the job's design in the shop's editor. The new version is saved as a design
  // like the customer's own (same product, same pieces, at the price agreed at checkout), then either goes to the
  // customer for approval with a note of what changed, or is printed without asking, with a note of why: that is an
  // owner's decision (held in Approvals for anyone else; an owner's own goes at once, logged).
  const INVISIBLE_MARKS = /[\u00ad\u061c\u115f\u1160\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2069\u2800\u3164\ufeff\uffa0]/g;
  // (A note says something in words or numbers: a Braille blank or symbols alone aren't one. QA 25 Nov.)
  const noteText = (v, max) => {
    const t = typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max) : '';
    return /[\p{L}\p{N}]/u.test(t.replace(INVISIBLE_MARKS, '').replace(/\u0640/g, '')) ? t : '';
  };
  function shopEditCheck(req) {
    const found = store.findItem(req.params.itemId);
    if (!found) throw new HttpError(404, 'itemNotFound');
    const { order, item } = found;
    if (item.kind || !UUID_RE.test(item.designId || '')) throw new HttpError(409, 'reviseNotEditable');
    if (!REVIEW_STATUSES.includes(item.status)) throw new HttpError(409, 'notInReview');
    if (replacingItems.has(item.id)) throw new HttpError(409, 'fileBeingReplaced');
    const b = req.body || {};
    // (Made from the version the job has now: one sent meanwhile, by the customer or a colleague, isn't overwritten.)
    if (b.baseDesignId !== item.designId) throw new HttpError(409, 'shopEditStale');
    const note = noteText(b.note, 1000);
    if (!note) throw new HttpError(400, 'shopEditNoteNeeded');
    const { d, delta, fields } = checkNewVersion(req, item, b.designId);
    return { order, item, d, delta, fields, note };
  }
  function applyShopEdit(req, { order, item, d, delta, fields, note }, print) {
    const w = req.adminWho || {};
    let told = false;
    const by = w.shown || w.name || null;
    store.mutate((db) => {
      const o = db.orders.find((x) => x.id === order.id);
      const it = o && o.items.find((x) => x.id === item.id);
      const nd = db.designs[d.id];
      if (!it || !REVIEW_STATUSES.includes(it.status) || it.designId !== item.designId) throw new HttpError(409, 'shopEditStale');
      if (!nd || nd.orderId) throw new HttpError(409, 'designOrdered');
      const { now, sample } = putNewVersion(db, o, it, nd, { delta, fields, req });
      const proofHash = proofHashOf(nd);
      const reasons = [...new Set(['edited', ...((it.review && it.review.reasons) || [])])];
      it.approvals = [...(it.approvals || []), { action: 'edited', by: 'shop', at: now, note, proofHash, version: nd.version, ...(by ? { name: by } : {}), ...(print ? { print: true } : {}) }];
      if (print) {
        // Printed without asking: approved by the shop for the customer, with who decided it (the note is the team's).
        const decidedBy = w.approvedBy || by;
        it.approval = { proofHash, version: nd.version, at: now, by: 'shop', via: 'shop-edit', sample: Boolean(sample), ...(decidedBy ? { decidedBy } : {}) };
        it.approvals.push({ action: 'approved', by: 'shop', via: 'shop-edit', at: now, proofHash, version: nd.version, ...(decidedBy ? { name: decidedBy } : {}) });
        it.status = 'queued';
        it.review = { needed: true, reasons, status: 'done', shopNote: note };
      } else {
        // A second edit before the customer answered: the same proof link (it shows the latest version), and within
        // 10 minutes no second message; the notes go together (as for corrected files. QA 25 Nov).
        const proofOpen = it.status === 'awaiting_approval' && Boolean(it.proofToken);
        told = proofOpen && it.shopProofAt && Date.now() - Date.parse(it.shopProofAt) < 10 * 60 * 1000;
        const before = proofOpen && it.review && it.review.note ? String(it.review.note) : '';
        const together = told && before && !before.split('\n').includes(note) ? `${before}\n${note}`.slice(0, 2000) : note;
        it.status = 'awaiting_approval';
        it.review = { needed: true, reasons, status: 'pending', note: together };
        if (!proofOpen) newProofLink(it);
        if (!told) it.shopProofAt = now;
      }
      delete it.reviseToken;
      it.history.push({ status: it.status, at: now });
    });
    const saved = store.getOrder(order.id);
    const it = saved.items.find((x) => x.id === item.id);
    if (!print && !told) tellCustomer(saved, it, 'proof', (it.review && it.review.note) || note, req);
    return { saved, it };
  }
  app.post('/api/admin/items/:itemId/shop-edit', adminOnly, express.json({ limit: '4kb' }), async (req, res, next) => {
    try {
      const { saved, it } = applyShopEdit(req, shopEditCheck(req), false);
      res.json(await reviewItem(saved, it));
    } catch (e) {
      next(e);
    }
  });
  app.post('/api/admin/items/:itemId/shop-edit/print', adminOnly, express.json({ limit: '4kb' }), async (req, res, next) => {
    try {
      const { saved, it } = applyShopEdit(req, shopEditCheck(req), true);
      res.json(await reviewItem(saved, it));
    } catch (e) {
      next(e);
    }
  });

  // ---------- Name lists (variable data) ----------
  // The customer's spreadsheet (Excel or CSV) read into columns and rows; the
  // editor fills {Column} fields with each row (see src/merge.js).
  app.post('/api/merge/parse', (req, res, next) => {
    rateLimit(req, 'mergeParse');
    next();
  }, express.raw({ type: () => true, limit: '5mb' }), (req, res) => {
    const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (!buf.length) throw new HttpError(400, 'mergeEmpty');
    let table;
    try {
      table = mergeData.parseTable(buf, { maxRows: MERGE_MAX_ROWS });
    } catch (e) {
      if (e && e.name === 'MergeDataError') throw new HttpError(400, { xls: 'mergeXls', empty: 'mergeEmpty' }[e.reason] || 'mergeUnreadable');
      throw e;
    }
    res.json({ columns: table.columns, rows: table.rows, total: table.total, truncated: table.truncated, maxRows: MERGE_MAX_ROWS });
  });

  /** The list sent with a design, checked: { count, columns, rows, sides: { front: { box } } }. */
  function cleanMerge(product, m, storedSides, { emb, pattern, colorDef, sizeDef }) {
    if (!product.merge || emb || pattern) throw new HttpError(400, 'mergeNotAllowed');
    if (!m || typeof m !== 'object' || !Array.isArray(m.columns) || !Array.isArray(m.rows) || !m.sides || typeof m.sides !== 'object') throw new HttpError(400, 'mergeBad');
    const text = (v, max) => [...String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, max).join('');
    if (m.columns.length < 1 || m.columns.length > 20) throw new HttpError(400, 'mergeBad');
    const columns = [];
    m.columns.forEach((c, i) => {
      let name = text(c, 60) || `Column ${i + 1}`;
      while (columns.includes(name)) name += ' 2';
      columns.push(name);
    });
    const max = Math.min(MERGE_MAX_ROWS, product.merge.maxRows || MERGE_MAX_ROWS);
    if (m.rows.length < 1) throw new HttpError(400, 'mergeEmpty');
    if (m.rows.length > max) throw new HttpError(400, 'mergeTooMany', { max });
    const rows = m.rows.map((r) => columns.map((_, i) => text(Array.isArray(r) ? r[i] : '', 200)));
    const sides = {};
    for (const [id, v] of Object.entries(m.sides)) {
      if (!storedSides.some((sd) => sd.id === id)) throw new HttpError(400, 'mergeBad');
      const b = v && v.box;
      const ok = b && ['x', 'y', 'w', 'h'].every((k) => Number.isInteger(b[k]) && b[k] >= 0 && b[k] <= 20000) && b.w >= 1 && b.h >= 1;
      if (!ok) throw new HttpError(400, 'mergeBad');
      sides[id] = { box: { x: b.x, y: b.y, w: b.w, h: b.h } };
    }
    if (!Object.keys(sides).length) throw new HttpError(400, 'mergeNoFields');
    // A Size / Colour column gives each row its own size and colour (team kits); else the design's.
    const vc = variantColumns(columns);
    const useSize = vc.size >= 0 && product.mix && product.mix.sizes;
    const useColor = vc.color >= 0 && product.mix && product.mix.colors;
    const counts = new Map();
    rows.forEach((r, i) => {
      // A blank size / colour cell: the size / colour chosen for the design.
      const sz = useSize && String(r[vc.size] || '').trim() ? matchSize(product, r[vc.size]) : sizeDef;
      const co = useColor && String(r[vc.color] || '').trim() ? matchColor(product, r[vc.color]) : colorDef;
      if (!sz) throw new HttpError(400, 'mergeBadSize', { row: i + 1, value: r[vc.size] || '—', list: product.sizes.map((x) => x.id).join(', ') });
      if (!co) throw new HttpError(400, 'mergeBadColor', { row: i + 1, value: r[vc.color] || '—', list: product.colors.map((x) => pickEn(x.name)).join(', ') });
      const key = `${co.id}|${sz.id}`;
      counts.set(key, { co, sz, qty: (counts.get(key) || { qty: 0 }).qty + 1 });
    });
    const lines = [...counts.values()].map(({ co, sz, qty }) => ({ color: { id: co.id, name: co.name, hex: co.hex }, size: { id: sz.id, label: sz.label }, qty }));
    return { count: rows.length, columns, rows, sides, lines: lines.length > 1 || (lines[0] && (lines[0].color.id !== colorDef.id || lines[0].size.id !== sizeDef.id)) || rows.length > 1 ? lines : null, ...(useSize || useColor ? { variantCols: { size: useSize ? vc.size : -1, color: useColor ? vc.color : -1 } } : {}) };
  }

  /**
   * The pieces asked for: [{ color, size, qty }] (ids), checked against the
   * product. Only colours / sizes that share the print file can be mixed.
   * Returns lines with names, or null for a single piece.
   */
  function cleanQuantities(product, q, colorDef, sizeDef) {
    if (q == null) return null;
    if (!Array.isArray(q) || q.length < 1 || q.length > 80) throw new HttpError(400, 'qtyBad');
    const merged = new Map();
    let total = 0;
    for (const line of q) {
      const co = product.colors.find((c) => c.id === (line && line.color));
      const sz = product.sizes.find((z) => z.id === (line && line.size));
      const qty = Number(line && line.qty);
      if (!co || !sz || !Number.isInteger(qty) || qty < 1 || qty > MAX_PIECES) throw new HttpError(400, 'qtyBad');
      if (co.id !== colorDef.id && !(product.mix && product.mix.colors)) throw new HttpError(400, 'qtyNoColors');
      // (Packs of one family (the same paper size or page count: one print file) mix on every product: 11 menus are a
      // 10-pack and a single, not 11 singles. Owner, 26 Nov.)
      const samePrint = sz.pack && sizeDef.pack && sz.copies > 0 && sizeDef.copies > 0 && sz.family === sizeDef.family;
      if (sz.id !== sizeDef.id && !(product.mix && product.mix.sizes) && !samePrint) throw new HttpError(400, product.paged ? 'qtyOnePageCount' : 'qtyNoSizes');
      const key = `${co.id}|${sz.id}`;
      merged.set(key, { co, sz, qty: (merged.get(key) || { qty: 0 }).qty + qty });
      total += qty;
    }
    if (total > MAX_PIECES) throw new HttpError(400, 'qtyTooMany', { max: MAX_PIECES });
    // Packs: the copies count (1,000 packs of 100 booklets was 100,000 copies on cash on delivery. QA 26 Nov).
    const copies = [...merged.values()].reduce((n, l) => n + l.qty * (l.sz.pack && l.sz.copies > 0 ? l.sz.copies : 1), 0);
    if ([...merged.values()].some((l) => l.sz.pack) && copies > MAX_PACK_COPIES) throw new HttpError(400, 'qtyTooManyCopies', { max: MAX_PACK_COPIES.toLocaleString('en-US') });
    if (total === 1 && merged.size === 1) {
      const only = [...merged.values()][0];
      if (only.co.id === colorDef.id && only.sz.id === sizeDef.id) return null; // just one, as chosen
    }
    return [...merged.values()].map(({ co, sz, qty }) => ({ color: { id: co.id, name: co.name, hex: co.hex }, size: { id: sz.id, label: sz.label, ...packOf(sz) }, qty }));
  }
  /** Total pieces and per-line prices of a design (for the cart, order and invoice). */
  function pieceInfo(product, d) {
    const unit = (sizeId, colorId) => priceFor(product, sizeId, decoratedSides(d)) + embExtra(product, d, sizeId, colorId);
    if (d.quantities) {
      for (const l of d.quantities) l.unitPrice = round2(unit(l.size.id, l.color && l.color.id));
      const prices = new Set(d.quantities.map((l) => l.unitPrice));
      return { copies: copiesOf(d), ...(prices.size === 1 ? { unitPrice: [...prices][0] } : { unitPrice: undefined }) };
    }
    return { copies: copiesOf(d), unitPrice: round2(unit(d.size.id)) };
  }

  /** On /complete: the background and one name picture per row, all the right size. */
  function checkMergeFiles(design) {
    for (const [id, m] of Object.entries(design.merge.sides)) {
      const side = design.sides.find((s) => s.id === id);
      const read = (n) => {
        const f = store.designFile(design.id, n);
        if (!fs.existsSync(f)) throw new HttpError(400, 'mergeFiles');
        return fs.readFileSync(f);
      };
      let base;
      let pics;
      try {
        base = mergeData.pngSize(read(`${id}-merge-base.png`));
        pics = mergeData.splitPngs(read(`${id}-merge.bin`), { max: design.merge.count });
      } catch (e) {
        if (e instanceof HttpError) throw e;
        throw new HttpError(400, 'mergeFiles');
      }
      const b = m.box;
      if (!side || base.width !== side.widthPx || base.height !== side.heightPx) throw new HttpError(400, 'mergeFiles');
      if (b.x + b.w > base.width || b.y + b.h > base.height) throw new HttpError(400, 'mergeFiles');
      if (pics.length !== design.merge.count) throw new HttpError(400, 'mergeFiles');
      for (const pic of pics) {
        const sz = mergeData.pngSize(pic);
        if (sz.width !== b.w || sz.height !== b.h) throw new HttpError(400, 'mergeFiles');
      }
    }
  }
  const readMergeList = (design) => {
    try {
      return JSON.parse(fs.readFileSync(store.designFile(design.id, 'merge.json'), 'utf8'));
    } catch (e) {
      return null;
    }
  };
  /**
   * #337 R2: ticked rows of a names list as the first note's pick [{ key, qty }], keyed by the item's size and colour lines
   * (a row's own size and colour, else the design's), so the send, the charge and the stock read one shape.
   */
  function rowsToPieces(item, idxs, rows) {
    const q = Array.isArray(item.quantities) && item.quantities.length ? item.quantities : null;
    if (!q || q.length === 1) return [{ key: 0, qty: idxs.length }];
    const product = getProduct(item.productId);
    const idOf = (v) => (v && typeof v === 'object' ? v.id : v);
    const counts = new Map();
    for (const i of idxs) {
      const r = (rows || [])[i] || {};
      const sz = r.size && product ? matchSize(product, r.size) : null;
      const co = r.color && product ? matchColor(product, r.color) : null;
      const sid = sz ? sz.id : idOf(item.size);
      const cid = co ? co.id : idOf(item.color);
      let key = q.findIndex((l) => idOf(l.size) === sid && idOf(l.color) === cid);
      if (key < 0) key = q.findIndex((l) => idOf(l.size) === sid);
      if (key < 0) key = 0;
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    return [...counts].sort((a, b) => a[0] - b[0]).map(([key, qty]) => ({ key, qty: Math.min(qty, Number(q[key].qty) || qty) }));
  }
  /**
   * #337 R2 (Management, 5 Dec 2026): every row of an item's names list, in order, up to 1,000, for her form «أنهي أسماء فيها
   * المشكلة؟» and Management's step: { i (from 0), name (as the plan grid's: the first two cells other than size and colour),
   * cells (for the search), size, color }. Null when the item has no list (or it can't be read).
   */
  function listRows(item) {
    const d = item && item.merge ? store.getDesign(item.designId) : null;
    const list = d && d.merge ? readMergeList(d) : null;
    if (!list || !Array.isArray(list.rows)) return null;
    const vc = d.merge.variantCols || item.merge.variantCols || {};
    const txt = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, n);
    return list.rows.slice(0, MERGE_MAX_ROWS).map((r, i) => {
      const row = Array.isArray(r) ? r : [];
      return {
        i, name: txt(row.filter((v, k) => v && k !== vc.size && k !== vc.color).slice(0, 2).join(' '), 120),
        cells: row.map((v) => txt(v, 80)).filter(Boolean).slice(0, 8),
        ...(Number.isInteger(vc.size) && row[vc.size] ? { size: txt(row[vc.size], 30) } : {}),
        ...(Number.isInteger(vc.color) && row[vc.color] ? { color: txt(row[vc.color], 30) } : {}),
      };
    });
  }

  /**
   * The name-list downloads: every copy in one PDF (with or without crop marks), one PDF per copy, the list. With
   * `rows` ({ from, to }), one part's names only: a names list split between printers and workshops (#119).
   */
  async function makeMergeFile(design, format, base, rows = null, { pick = null } = {}) {
    const files = { 'merge-pdf': 'merge-print.pdf', 'merge-pdf-marks': 'merge-print-marks.pdf', 'merge-zip': 'merge-copies.zip', 'merge-csv': 'merge-list.csv', 'merge-names-zip': 'merge-names.zip' };
    const list = design.merge && readMergeList(design);
    if (!list || !Object.hasOwn(files, format)) throw new HttpError(404, 'notFound');
    const n = design.merge.count;
    // (#337 R2: a remake's ticked rows, a list of indexes: made by src/merge.js's rowsOf (#371), each row keeping its own
    // number, in a file of its own named by their key; a link carries the key only (`pick`), served once made.)
    const ticked = Array.isArray(rows) ? merge.rowsOf(rows, n) : null;
    if (ticked && !ticked.length) throw new HttpError(404, 'notFound'); // (never an empty file: the remake always ticks one)
    const tKey = ticked ? crypto.createHash('sha256').update(JSON.stringify(ticked)).digest('hex').slice(0, 12) : pick;
    const part = !tKey && rows && Number.isInteger(rows.from) && Number.isInteger(rows.to) && rows.from >= 0 && rows.to <= n && rows.from < rows.to && !(rows.from === 0 && rows.to === n) ? rows : null;
    // (A part's file has its rows in its name: «merge-print.r1-3.pdf», rows 1 to 3; a remake's, its key: «merge-print.redo-<key>.pdf».)
    const fileName = tKey ? files[format].replace(/\.(\w+)$/, `.redo-${tKey}.$1`) : part ? files[format].replace(/\.(\w+)$/, `.r${part.from + 1}-${part.to}.$1`) : files[format];
    const target = store.designFile(design.id, fileName);
    if (tKey && !ticked && !fs.existsSync(target)) throw new HttpError(404, 'linkExpired');
    const only = ticked || part;
    const named = (suffix, ext) => `${base}-${ticked || tKey ? 'names-remake' : part ? `names-${part.from + 1}-${part.to}-of-${n}` : `${n}-names`}${suffix}.${ext}`;
    if (!fs.existsSync(target)) {
      if (format === 'merge-csv') {
        store.writeDesignFile(design.id, fileName, ticked ? merge.csv(list.columns, ticked.map((r) => list.rows[r]), ticked.map((r) => r + 1)) : merge.csv(list.columns, part ? list.rows.slice(part.from, part.to) : list.rows));
      } else {
        const read = (name) => fs.readFileSync(store.designFile(design.id, name));
        const product = getProduct(design.productId);
        const garment = Boolean(product && product.methods.some((m) => m === 'dtf' || m === 'dtg'));
        // Each piece's size / colour from the list (team kits), else the design's.
        const vc = design.merge.variantCols || { size: -1, color: -1 };
        const variant = (r) => [vc.size >= 0 ? (list.rows[r] || [])[vc.size] : '', vc.color >= 0 ? (list.rows[r] || [])[vc.color] : ''].filter(Boolean).join(' ');
        const label = (r) => [(list.rows[r] || []).filter((v, k) => v && k !== vc.size && k !== vc.color).slice(0, 2).join(' / '), variant(r)].filter(Boolean).join(' · ');
        if (format === 'merge-names-zip') {
          await merge.writeZipOfNames(design, read, list.rows, target, { extra: variant, only });
          return { path: target, name: named('-only', 'zip'), ...(tKey ? { pick: tKey } : {}) };
        }
        const lays = await merge.layers(design, read, { keepAlpha: garment });
        if (format === 'merge-zip') {
          try {
            await merge.writeZipOfPdfs(lays, n, list.rows, target, { title: base, only });
          } catch (e) {
            if (e.code === 'ZIP_TOO_BIG') throw new HttpError(413, 'mergeZipTooBig');
            throw e;
          }
        } else {
          await merge.writePdf(lays, n, target, { marks: format === 'merge-pdf-marks', title: base, label, rows: only });
        }
      }
    }
    const ext = { 'merge-pdf': 'pdf', 'merge-pdf-marks': 'pdf', 'merge-zip': 'zip', 'merge-csv': 'csv', 'merge-names-zip': 'zip' }[format];
    const suffix = { 'merge-pdf': '', 'merge-pdf-marks': '-cropmarks', 'merge-zip': '-separate', 'merge-csv': '-list', 'merge-names-zip': '-only' }[format];
    if (format === 'merge-names-zip') return { path: target, name: named('-only', 'zip'), ...(tKey ? { pick: tKey } : {}) };
    return { path: target, name: named(suffix, ext), ...(tKey ? { pick: tKey } : {}) };
  }

  /**
   * A booklet page whose bottom layer is a page of the customer's uploaded PDF, placed straight
   * (not turned, flipped, cropped or faded): where it sits in points from the page's bottom-left
   * corner (bleed included), and whether anything is drawn on top of it. Otherwise null.
   */
  function vectorPage(product, storedSide, ed) {
    const objs = (ed && Array.isArray(ed.objects)) ? ed.objects : [];
    const o = objs[0];
    const src = o && o.pdfSrc;
    if (!src || !PDF_ID_RE.test(String(src.id)) || !Number.isInteger(src.page) || src.page < 0 || src.page > 999) return null;
    let meta;
    try {
      meta = JSON.parse(fs.readFileSync(path.join(pdfUploadsDir, `${src.id}.json`), 'utf8'));
    } catch (e) {
      return null; // the PDF is gone (older than 45 days): printed from the picture
    }
    const box = meta.boxes && meta.boxes[src.page];
    // (A page turned by /Rotate prints from its picture, which shows it turned.)
    if (!box || box.rotate || !fs.existsSync(path.join(pdfUploadsDir, `${src.id}.pdf`))) return null;
    const turned = Math.abs(((Number(o.angle) || 0) % 360 + 360) % 360) > 0.01;
    if (turned || o.flipX || o.flipY || Number(o.skewX) || Number(o.skewY) || Number(o.cropX) || Number(o.cropY) || (o.filters && o.filters.length) || o.clipPath || (o.opacity != null && o.opacity < 0.999) || o.visible === false || (o.globalCompositeOperation && o.globalCompositeOperation !== 'source-over')) return null;
    const side = product.sides.find((s) => s.id === storedSide.id);
    const a = side.printArea;
    const u = a.w / side.printWidthIn; // drawing units per inch
    const bU = (side.bleedIn || 0) * u;
    const w = (Number(o.width) || 0) * (Number(o.scaleX) || 1);
    const h = (Number(o.height) || 0) * (Number(o.scaleY) || 1);
    if (!(w > 0 && h > 0)) return null;
    const left = (Number(o.left) || 0) - (o.originX === 'center' ? w / 2 : o.originX === 'right' ? w : 0);
    const top = (Number(o.top) || 0) - (o.originY === 'center' ? h / 2 : o.originY === 'bottom' ? h : 0);
    const k = 72 / u;
    const pageH = (side.printWidthIn * a.h / a.w + 2 * (side.bleedIn || 0)) * 72;
    const r3 = (v) => Math.round(v * 1000) / 1000;
    return {
      pdfId: src.id,
      page: src.page,
      src: box,
      box: { x: r3((left - (a.x - bU)) * k), y: r3(pageH - (top - (a.y - bU)) * k - h * k), w: r3(w * k), h: r3(h * k) },
      overlay: objs.length > 1,
    };
  }
  app.post('/api/designs', (req, res, next) => {
    // Checked before reading the (large) body.
    rateLimit(req, 'designs');
    rateLimit(req, 'designsAll', '*');
    next();
  }, express.json({ limit: '60mb' }), (req, res) => {
    const { productId, color, size, sides } = req.body || {};
    const product = getProduct(productId);
    // Photo prints are ordered on the photos page (POST /api/photosets); plain items, sold without printing, only
    // through POST /api/blanks (QA 28 Nov: a printed design on a plain glass was priced as the plain glass).
    if (!product || product.kind === 'photoset' || product.blank) throw new HttpError(400, 'unknownProduct');
    const colorDef = product.colors.find((c) => c.id === color);
    if (!colorDef) throw new HttpError(400, 'unknownColor');
    const sizeDef = product.sizes.find((s) => s.id === size);
    if (!sizeDef) throw new HttpError(400, 'unknownSize');
    // (#340: the packs of 1,000 and more and the black card exist for the finishes: not offered while switched off.)
    if (!finishesMod.offered(colorDef, finishesOn)) throw new HttpError(409, 'colorUnavailable', { name: product.name[langOf(req)] || product.name.en });
    if (!finishesMod.offered(sizeDef, finishesOn)) throw new HttpError(409, 'sizeUnavailable', { name: product.name[langOf(req)] || product.name.en });
    if (!sides || typeof sides !== 'object' || Array.isArray(sides)) throw new HttpError(400, 'sidesRequired');
    // Hidden by the product manager, or this colour / size / side not offered now.
    const why = catalog.unavailable(product, { colorId: colorDef.id, sizeId: sizeDef.id, sideIds: Object.keys(sides).filter((id) => id !== EMB && !isMaskId(id)) }); // ed: raised gloss (#306): a gloss layer is no product side
    if (why) throw new HttpError(409, why, { name: product.name[langOf(req)] || product.name.en });

    // Pages from before embroidery was a layer sent the stitched design as the front itself.
    if ((req.body || {}).method === 'embroidery' && product.embroidery && !sides[EMB] && sides[product.embroidery.side]) {
      sides[EMB] = sides[product.embroidery.side];
      delete sides[product.embroidery.side];
    }
    const sideIds = Object.keys(sides);
    if (sideIds.length === 0) throw new HttpError(400, 'designAtLeastOne');
    const unknown = sideIds.filter((id) => !product.sides.some((s) => s.id === id) && !isMaskId(id) && !(id === EMB && product.embroidery && (req.body || {}).method === 'embroidery')); // ed: raised gloss (#306): gloss layers are checked against the choice just below
    if (unknown.length) throw new HttpError(400, 'unknownSide', { side: unknown.join(', ') });

    // Embroidery instead of print on one area (left chest, cap front...), stitched from the print file;
    // the product's other sides (a printed back) print as usual.
    const emb = (req.body || {}).method === 'embroidery' && product.embroidery ? product.embroidery : null;
    // Product options (business-card lamination…).
    const picked = cleanOptions(product, (req.body || {}).options);
    if (picked.error) throw new HttpError(400, 'badOption');
    if (sideIds.every((id) => isMaskId(id))) throw new HttpError(400, 'designAtLeastOne'); // ed: raised gloss (#306): a gloss layer alone is no design
    if (emb && !sideIds.includes(EMB)) throw new HttpError(400, 'embEmpty');
    // Booklets: only the pages this size prints (an 8-page booklet has no page 12).
    if (product.paged) {
      const pages = new Set(pageSides(product, sizeDef.id).map((sd) => sd.id));
      const extra = sideIds.filter((id) => !pages.has(id));
      if (extra.length) throw new HttpError(400, 'unknownSide', { side: extra.join(', ') });
    }
    const editor = {};
    const storedSides = [];
    // Fabric: how the tile repeats and how big it prints (the tile is the print file).
    let pattern = null;
    if (product.pattern) {
      const asked = (Object.values(sides).find((x) => x && x.editor && x.editor.pattern) || {}).editor;
      const p = (asked && asked.pattern) || {};
      const tileCm = Number(p.tileCm);
      pattern = {
        repeat: REPEATS.includes(p.repeat) ? p.repeat : 'straight',
        tileCm: product.pattern.tiles.includes(tileCm) ? tileCm : product.pattern.tile,
        fabricCm: sizeDef.cm || [145, 100],
      };
    }
    const editorOf = (id, name) => {
      const s = sides[id] || {};
      // (A side whose only texts were emptied prints nothing: it isn't a printed side, nor priced as one. QA 26 Nov.)
      const blank = (o) => o && typeof o === 'object' && /text/i.test(String(o.type || '')) && !String(o.text == null ? '' : o.text).replace(/[\s\u200b-\u200f\u2060\ufeff]/g, '');
      if (!s.editor || typeof s.editor !== 'object' || !Array.isArray(s.editor.objects) || s.editor.objects.length === 0 || s.editor.objects.every(blank)) {
        throw new HttpError(400, 'sideEmpty', { side: name });
      }
      return s.editor;
    };
    for (const side of product.sides) {
      // The embroidery on this side (after its print, if it has one): its own area, stitched from its own print file.
      const embHere = () => {
        if (!emb || side.id !== emb.side || !sideIds.includes(EMB)) return;
        const name = embSideName(side);
        const ed = editorOf(EMB, name);
        const eo = cleanEmbOffset(side, emb, ed.offset);
        editor[EMB] = { ...ed, offset: eo || undefined };
        const perCm = emb.area.w / (emb.widthIn * 2.54);
        const cm = (v) => (Math.sign(v) * Math.round(Math.abs(v / perCm) * 2)) / 2 || 0;
        storedSides.push({ id: EMB, name, on: side.id, widthIn: emb.widthIn, heightIn: emb.heightIn, bleedIn: 0, process: 'embroidery', ...(eo ? { offsetCm: { x: cm(eo.dx), y: cm(eo.dy) } } : {}) });
      };
      if (!sideIds.includes(side.id)) {
        embHere();
        continue;
      }
      const ed = editorOf(side.id, side.name);
      const offset = cleanOffset(product, side, sizeDef.id, ed.offset);
      editor[side.id] = { ...ed, offset: offset || undefined, ...(pattern ? { pattern: { repeat: pattern.repeat, tileCm: pattern.tileCm } } : {}) };
      if (pattern) {
        const tileIn = round2(pattern.tileCm / 2.54);
        storedSides.push({ id: side.id, name: side.name, widthIn: tileIn, heightIn: tileIn, bleedIn: 0 });
        continue;
      }
      storedSides.push({
        // The physical size for the chosen size (a 30 x 40 poster prints smaller than a 45 x 60 one).
        id: side.id, name: side.name, widthIn: printWidthFor(product, side, sizeDef.id), heightIn: round2(printHeightFor(product, side, sizeDef.id)), bleedIn: side.bleedIn || 0,
        // With embroidery: this side is printed (DTF / DTG files, not stitches).
        ...(emb ? { process: product.process } : {}),
        ...(offset ? { offsetCm: offsetCm(product, side, sizeDef.id, offset) } : {}),
        // A tapered cup: its fan, kept with the design (an order keeps its geometry if the cup is measured again).
        ...(side.fan ? { fan: side.fan } : {}),
        // (#340, agreed with the «editor» chat: the black card has no print; its side is kept for its picture only, no print file.)
        ...((sides[side.id] || {}).ink === false ? { ink: false } : {}),
      });
      embHere();
    }
    // #340: the finish layers, one per pass per side, after everything printed, in the fixed order of the passes (flat
    // gloss, raised gloss, raised foil colours, hot foil colours), each a one-colour K100 mask (`fin-<pass>-<side>`).
    const finRecs = [];
    for (const id of sideIds.filter(finishesMod.isFinishId)) {
      const fp = finishesMod.parseLayerId(id);
      const host = fp && product.sides.find((x) => x.id === fp.on);
      if (!fp) throw new HttpError(400, /^fin-(raisedfoil|hotfoil)-/.test(id) ? 'foilColour' : 'finishNotHere');
      if (!host) throw new HttpError(400, 'unknownSide', { side: id });
      const sent = sides[id] || {};
      if (sent.editor && typeof sent.editor === 'object' && Array.isArray(sent.editor.objects)) editor[id] = sent.editor;
      const nm = finishesMod.passName(fp.pass);
      finRecs.push({
        id, name: { en: `${nm.en} (${host.name.en})`, ar: `${nm.ar} (${host.name.ar})` }, on: host.id, pass: fp.pass, process: 'finish',
        parts: Math.max(0, Math.min(999, Math.floor(Number(sent.parts) || 0))),
        widthIn: printWidthFor(product, host, sizeDef.id), heightIn: round2(printHeightFor(product, host, sizeDef.id)), bleedIn: host.bleedIn || 0,
      });
    }
    finRecs.sort((a, b) => finishesMod.PASSES.indexOf(a.pass) - finishesMod.PASSES.indexOf(b.pass) || product.sides.findIndex((x) => x.id === a.on) - product.sides.findIndex((x) => x.id === b.on));
    storedSides.push(...finRecs);
    // #352/#355 (Management, 6 Dec 2026: "words only, and turn off curved text on laser designs"): on a side made from a
    // vector laser design, the customer adds words only, straight ones: a picture, sticker or shape never reaches the
    // workshop's rebuilt drawing, and curved words would be cut straight. The editor offers only that; checked here too.
    for (const ed of Object.values(editor)) {
      const objs = (ed && Array.isArray(ed.objects)) ? ed.objects : [];
      if (!objs.some((o) => o && typeof o.vecDesign === 'string')) continue;
      const ok = (o) => o && (typeof o.vecId === 'string' || (/^(i-text|textbox|text)$/.test(String(o.type)) && !Number(o.curve)));
      if (!objs.every(ok)) throw new HttpError(400, 'vectorWordsOnly');
    }
    const editorJson = JSON.stringify(editor);
    if (Buffer.byteLength(editorJson) > MAX_EDITOR_JSON_BYTES) throw new HttpError(413, 'designTooLarge');
    // Name list: one printed copy per row, the {Column} fields filled in per copy.
    const mergeIn = (req.body || {}).merge;
    const mergeList = mergeIn ? cleanMerge(product, mergeIn, storedSides, { emb, pattern, colorDef, sizeDef }) : null;
    const listKey = mergeList ? crypto.randomBytes(18).toString('base64url') : null;
    // One artwork, many pieces: several of the same, or the same artwork in other sizes / colours.
    const lines = mergeList ? mergeList.lines : cleanQuantities(product, (req.body || {}).quantities, colorDef, sizeDef);
    // #340: the packs and papers that exist for the finishes, in a several-sizes order too; then the finish rules (the item's
    // total copies, the paper, the lamination, the black card with no ink: every part on it is a finish).
    if ((lines || []).some((l) => !finishesMod.offered(product.sizes.find((z) => z.id === (l.size && l.size.id)), finishesOn) || !finishesMod.offered(product.colors.find((c) => c.id === (l.color && l.color.id)), finishesOn))) {
      throw new HttpError(409, 'sizeUnavailable', { name: product.name[langOf(req)] || product.name.en });
    }
    {
      const packCopies = (sizeId) => { const z = product.sizes.find((x) => x.id === sizeId); return (z && z.copies) || 1; };
      const copies = lines ? lines.reduce((n, l) => n + packCopies(l.size && l.size.id) * (Number(l.qty) || 0), 0) : packCopies(sizeDef.id);
      // (#340, agreed with the «editor» chat: a side with no print says `ink: false`, on the black card only; a black-card
      // design that sends a print file is refused with blackInk.)
      const inkless = storedSides.filter((sd) => sd.ink === false);
      if (inkless.length && colorDef.id !== finishesMod.BLACK_CARD) throw new HttpError(400, 'badOption');
      // (#340, the «editor» chat's F7b finding, 6 Dec 2026: the black card never mixes with another paper on one item: if the
      // design's colour or any quantity line is the black card, every one of them is.)
      const papers = [colorDef.id, ...(lines || []).map((l) => l.color && l.color.id).filter(Boolean)];
      if (papers.includes(finishesMod.BLACK_CARD) && papers.some((c) => c !== finishesMod.BLACK_CARD)) throw new HttpError(400, 'badOption');
      const ink = colorDef.id === finishesMod.BLACK_CARD && storedSides.some((sd) => !isMaskSide(sd) && sd.process !== 'embroidery' && sd.ink !== false);
      const why = finishesMod.problem(product, { passes: finRecs.map((r) => r.pass), paper: colorDef.id, copies, options: picked.options, ink }, finishesOn);
      if (why) throw new HttpError(400, why, { n: finishesMod.MIN });
    }
    // Pictures imported from other sites: the customer must confirm they may print them.
    const imported = [...new Set(Object.values(editor).flatMap((e) => e.objects.map((o) => (o && typeof o.importSource === 'string' && /^https?:\/\/[^\s"'<>]+$/i.test(o.importSource.trim()) ? o.importSource.trim().slice(0, 500) : null)).filter(Boolean)))].slice(0, 10);
    if (imported.length && (req.body || {}).rightsConfirmed !== true) throw new HttpError(400, 'rightsRequired');
    // A ready design from the shop's library added as it is (the ready-design page, no name typed in: every side says
    // which design and none says `named`): nothing of the customer's own to check, so its proof needs no tick at
    // checkout and the order takes it as approved (owner, 26 Nov). The editor never marks a design so.
    const libIds = [...new Set(sideIds.map((id) => sides[id] && sides[id].editor && sides[id].editor.library))];
    const readyFrom = libIds.length === 1 && typeof libIds[0] === 'string' && !mergeList && !emb && !imported.length
      && !sideIds.some((id) => sides[id].editor.named) && library.shown(libIds[0]) ? libIds[0] : null;
    // Licensed collections (src/licensed.js): a draft one only from the team's browsers; the design remembers its
    // collection (Review flags it, and the royalty figures come from it).
    const licIds = [...new Set(libIds.map((id) => (typeof id === 'string' ? library.get(id) : null)).filter((x) => x && x.licensed).map((x) => x.licensed))];
    for (const id of libIds) {
      const lib = typeof id === 'string' ? library.get(id) : null;
      if (lib && !libraryOpenFor(req, lib)) throw new HttpError(404, 'notFound');
    }

    const token = crypto.randomBytes(24).toString('hex');
    const design = {
      id: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
      // «التسويق» stage 2: today's anonymous visitor key: designs with the same key are one cart.
      cartKey: marketing.visitorKey(req),
      status: 'uploading',
      uploadTokenHash: sha(token),
      // A name list's names are customers' data: read back only with this key (kept with the cart item), the team's
      // sign-in, or the order's own link (owner's OK, 26 Nov, from the security review).
      ...(listKey ? { listKeyHash: sha(listKey) } : {}),
      productId: product.id,
      productName: product.name,
      // A calendar's month pages are printed in the language it was designed in (owner, 28 Nov).
      ...(calendarGrid.calendarKind(product.id) ? { lang: langOf(req) } : {}),
      process: emb ? 'embroidery' : product.process,
      ...(emb ? { method: 'embroidery', embSide: EMB } : {}),
      ...(picked.options ? { options: picked.options } : {}),
      color: { id: colorDef.id, name: colorDef.name, hex: colorDef.hex },
      // Options are shown with the size everywhere ("100 cards · Matte lamination"): cart, order, invoice, admin, labels.
      size: { id: sizeDef.id, label: withOptions(sizeDef.label, picked.options) },
      sides: storedSides,
      price: 0, // set below from the pieces
      ...(mergeList ? { merge: { count: mergeList.count, columns: mergeList.columns, sides: mergeList.sides, ...(mergeList.variantCols ? { variantCols: mergeList.variantCols } : {}) } } : {}),
      ...(lines ? { quantities: lines.map((l) => (picked.options ? { ...l, size: { ...l.size, label: withOptions(l.size.label, picked.options) } } : l)) } : {}),
      // The editor's own findings (fonts that didn't load, low-resolution photos, tiny text), checked again at /complete.
      // (Checked for depth first: a hostile body nested thousands deep made JSON.stringify overflow, QA 25 Nov.)
      ...(Array.isArray((req.body || {}).clientChecks) && !nestedTooDeep(req.body.clientChecks, 6, 2000) && JSON.stringify(req.body.clientChecks).length < 20000 ? { clientChecks: req.body.clientChecks.slice(0, 50) } : {}),
      ...((req.body || {}).checksAccepted === true ? { checksAccepted: new Date().toISOString() } : {}),
      version: 1,
      currency: CURRENCY,
      orderId: null,
      ...(imported.length ? { imports: imported, rightsConfirmedAt: new Date().toISOString() } : {}),
      ...(pattern ? { pattern } : {}),
      ...(readyFrom ? { readyFrom } : {}),
      // (The ready design it was made from, changed or not: Catalogue's «الأرقام» counts the ready designs used. 1 Dec.)
      ...(libIds.length === 1 && typeof libIds[0] === 'string' ? { fromLibrary: libIds[0].slice(0, 80) } : {}),
      ...(licIds.length ? { licensed: licIds[0], ...(licensed.isDraft({ licensed: licIds[0] }) ? { licensedDraft: true } : {}) } : {}),
    };
    design.price = designPrice({ ...design, status: 'ready' });
    if (design.price == null) throw new HttpError(400, 'unknownSize');
    Object.assign(design, pieceInfo(product, design));
    // Booklet pages from the customer's PDF: printed from the PDF page itself (with what was added on top).
    const pdfCopies = {};
    if (product.paged) {
      for (const sd of storedSides) {
        const v = vectorPage(product, sd, editor[sd.id]);
        if (!v) continue;
        sd.vector = v;
        pdfCopies[`source-${v.pdfId}.pdf`] ||= fs.readFileSync(path.join(pdfUploadsDir, `${v.pdfId}.pdf`));
      }
    }
    // A {field} left in the text (a business card's {Name}) can't be printed as it is: a name list fills it,
    // or the customer types the real words. The editor says so; a ready design added as it is must not slip by.
    // Only the shop's own places count: a customer's "{ return love; }" or "I ❤ {JS}" is just text (QA 25 Nov).
    if (!mergeList) {
      const known = new Set(templateFields().map(fieldKey));
      const texts = (objs) => (Array.isArray(objs) ? objs : []).flatMap((o) => (o && Array.isArray(o.objects) ? texts(o.objects) : [o && typeof o.text === 'string' ? o.text : '']));
      const unfilled = (tx) => [...tx.matchAll(FIELD_RE)].some((m) => known.has(fieldKey(m[0])));
      if (known.size && Object.values(editor).some((ed) => texts(ed && ed.objects).some(unfilled))) throw new HttpError(400, 'fieldsUnfilled');
    }
    const files = storedSides.flatMap((sd) => sd.ink === false ? [`${sd.id}-preview.png`] : isMaskSide(sd) ? [`${sd.id}-print.png`] : [`${sd.id}-print.png`, `${sd.id}-preview.png`, `${sd.id}-design.svg`, ...(sd.vector && sd.vector.overlay ? [`${sd.id}-overlay.png`] : [])]); // ed: raised gloss (#306): a gloss layer uploads only its mask (no preview, no svg)
    if (mergeList) for (const sd of Object.keys(mergeList.sides)) files.push(`${sd}-merge-base.png`, `${sd}-merge.bin`);
    design.expectedFiles = files;
    store.createDesign(design, { 'editor.json': editorJson, ...pdfCopies, ...(mergeList ? { 'merge.json': JSON.stringify({ columns: mergeList.columns, rows: mergeList.rows }) } : {}) });
    res.status(201).json({ id: design.id, uploadToken: token, files, ...(listKey ? { listKey } : {}) });
  });

  // Designs whose files are being checked (/complete): no more uploads until it is done (a file swapped in the
  // middle would be marked ready without being checked: QA tester 2, 25 Nov).
  const completing = new Set();
  const fileHash = (f) => crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
  const uploadingDesign = (req) => {
    const design = UUID_RE.test(req.params.id) && store.getDesign(req.params.id);
    if (!design) throw new HttpError(404, 'designNotFound');
    if (design.status !== 'uploading' || design.uploadTokenHash !== sha(req.get('x-upload-token') || '')) throw new HttpError(403, 'notFound');
    if (completing.has(design.id)) throw new HttpError(409, 'designCompleting');
    return design;
  };

  app.put('/api/designs/:id/files/:name', (req, res, next) => {
    // Checked before the body is read: a made-up design, a wrong token or a file that isn't expected
    // costs the server nothing (QA 25 Nov: four 140 MB uploads to a made-up id held 750 MB).
    const design = uploadingDesign(req);
    if (!FILE_RE.test(req.params.name) || !(design.expectedFiles || []).includes(req.params.name)) throw new HttpError(400, 'notFound');
    next();
  }, express.raw({ type: () => true, limit: '150mb' }), (req, res) => {
    const design = uploadingDesign(req);
    const { name } = req.params;
    if (!FILE_RE.test(name) || !(design.expectedFiles || []).includes(name)) throw new HttpError(400, 'notFound');
    let buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    if (checkUpload(name, buf) === 'svg') buf = Buffer.from(security.sanitizeSvg(buf.toString('utf8')));
    store.writeDesignFile(design.id, name, buf);
    res.status(204).end();
  });

  app.post('/api/designs/:id/complete', async (req, res, next) => {
    try {
      // A photo set completed already (the answer got lost on the way, e.g. the phone changed networks):
      // the same token gets the finished set again instead of an error.
      const prior = UUID_RE.test(req.params.id) && store.getDesign(req.params.id);
      if (prior && prior.kind === 'photoset' && prior.status === 'ready' && prior.doneTokenHash && prior.doneTokenHash === sha(req.get('x-upload-token') || '')) {
        const { uploadTokenHash, doneTokenHash, listKeyHash, ...pub } = prior; // eslint-disable-line no-unused-vars
        return res.json({ ...pub, previewUrl: `/files/designs/${prior.id}/front-preview.png` });
      }
      const design = uploadingDesign(req);
      completing.add(design.id);
      res.on('close', () => completing.delete(design.id));
      if (design.kind === 'photoset') {
        await completePhotoset(design);
        await runPreflight(design);
        design.status = 'ready';
        design.doneTokenHash = design.uploadTokenHash;
        delete design.uploadTokenHash;
        store.save();
        const { uploadTokenHash, doneTokenHash, listKeyHash, ...pub } = design; // eslint-disable-line no-unused-vars
        return res.json({ ...pub, previewUrl: `/files/designs/${design.id}/front-preview.png` });
      }
      if (design.kind === 'gangsheet') {
        for (const name of design.expectedFiles) {
          if (!fs.existsSync(store.designFile(design.id, name))) throw new HttpError(400, 'gangMissingFile');
        }
        let minDpi = Infinity;
        for (const it of design.sheet.items) {
          const info = await printfiles.pngInfo(fs.readFileSync(store.designFile(design.id, it.file)));
          it.px = [info.width, info.height];
          it.dpi = Math.round(Math.min(info.width / (it.wCm / 2.54), info.height / (it.hCm / 2.54)));
          minDpi = Math.min(minDpi, it.dpi);
        }
        design.sides[0].dpi = minDpi;
        design.status = 'ready';
        delete design.uploadTokenHash;
        store.save();
        const { uploadTokenHash, listKeyHash, ...pub } = design; // eslint-disable-line no-unused-vars
        return res.json({ ...pub, previewUrl: `/files/designs/${design.id}/front-preview.png` });
      }
      const checked = new Map(); // side -> the print file as checked
      for (const side of design.sides) {
        for (const name of side.ink === false ? [`${side.id}-preview.png`] : isMaskSide(side) ? [`${side.id}-print.png`] : [`${side.id}-print.png`, `${side.id}-preview.png`]) { // ed: raised gloss (#306): a gloss layer has only its mask
          if (!fs.existsSync(store.designFile(design.id, name))) throw new HttpError(400, 'sideEmpty', { side: side.name });
        }
        if (side.ink === false) { // (#340: the black card's side: its picture only; nothing printed, so no print checks)
          const pvf = store.designFile(design.id, `${side.id}-preview.png`);
          const pb = fs.readFileSync(pvf);
          if (pb.length < 24 || pb.readUInt32BE(16) > 4000 || pb.readUInt32BE(20) > 4000) throw new HttpError(400, 'imageTooLarge');
          checked.set(side.id, fileHash(pvf));
          continue;
        }
        const file = store.designFile(design.id, `${side.id}-print.png`);
        const raw = fs.readFileSync(file);
        // Size straight from the PNG header, so this works even without the image library.
        const info = { width: raw.readUInt32BE(16), height: raw.readUInt32BE(20) };
        // A small file that claims a huge picture would use gigabytes when made into a PDF.
        const pv = isMaskSide(side) ? Buffer.alloc(24) : fs.readFileSync(store.designFile(design.id, `${side.id}-preview.png`)); // ed: raised gloss (#306): no preview file for a gloss mask
        const pvW = pv.readUInt32BE(16);
        const pvH = pv.readUInt32BE(20);
        if (!info.width || !info.height || info.width > 20000 || info.height > 20000 || info.width * info.height > 120e6 || pvW > 4000 || pvH > 4000) {
          throw new HttpError(400, 'imageTooLarge');
        }
        const dpi = Math.round(info.width / (side.widthIn + 2 * side.bleedIn));
        // A print file far too small for the print (a broken upload) can't be printed or converted.
        if (dpi < 20 || info.width < 16 || info.height < 16) throw new HttpError(400, 'printTooSmall');
        // A gloss mask must have the print page's shape (its bleed box): one of another shape would be stretched onto the page and the // ed: raised gloss (#306)
        // gloss would miss the print. The editor always sends it so; anything else is a broken or hand-made upload. // ed: raised gloss (#306)
        if (isMaskSide(side) && Math.abs(info.width / info.height / ((side.widthIn + 2 * side.bleedIn) / (side.heightIn + 2 * side.bleedIn)) - 1) > 0.01) throw new HttpError(400, 'badImage'); // ed: raised gloss (#306): the mask's shape, within 1%
        try {
          store.writeDesignFile(design.id, `${side.id}-print.png`, isMaskSide(side) ? raw : await printfiles.finalizePrintPng(raw, dpi)); // ed: raised gloss (#306): a one-colour mask is kept as sent (no sRGB profile)
        } catch (err) {
          // Never block an order over the colour-profile step; the PNG is still print-ready.
          console.error('Could not embed colour profile/DPI:', err.message);
        }
        Object.assign(side, { widthPx: info.width, heightPx: info.height, dpi, hasSvg: fs.existsSync(store.designFile(design.id, `${side.id}-design.svg`)) });
        if (isMaskSide(side)) { // ed: raised gloss (#306): the share of the trim the gloss covers, counted from OUR copy of the mask (the return check reads it)
          try { side.coveragePct = await printfiles.glossCoverage(raw, side); } catch (err) { throw new HttpError(400, 'printTooSmall'); } // ed: raised gloss (#306): a mask that cannot be read cannot be printed
        } // ed: raised gloss (#306)
        checked.set(side.id, fileHash(file));
      }
      if (design.merge) checkMergeFiles(design);
      if (design.method === 'embroidery') await makeEmbroidery(design);
      await heavy(async () => {
        await makeProofImages(design);
        await runPreflight(design);
      });
      // (Another copy of the app may have taken an upload meanwhile: the files must be the ones checked.)
      for (const side of design.sides) {
        if (checked.get(side.id) !== fileHash(store.designFile(design.id, `${side.id}-${side.ink === false ? 'preview' : 'print'}.png`))) throw new HttpError(409, 'designChanged');
      }
      design.status = 'ready';
      // The upload key stays the cart's key for this design: with it the cart changes how many (owner, 26 Nov).
      if (!design.merge && !design.kind) design.cartKeyHash = design.uploadTokenHash;
      delete design.uploadTokenHash;
      store.save();
      // (cartKey: the visitor's anonymous daily key for «التسويق»; it never leaves the server, #175.)
      const { uploadTokenHash, listKeyHash, cartKeyHash, cartKey, ...pub } = design; // eslint-disable-line no-unused-vars
      res.json({ ...pub, previewUrl: `/files/designs/${design.id}/${(design.sides.find((sd) => !isMaskSide(sd)) || design.sides[0]).id}-preview.png` }); // ed: raised gloss (#306): the picture is a printed side's
    } catch (e) {
      next(e);
    }
  });

  // "How will my colours print?" RGB -> CMYK -> RGB round trip of a small preview.
  // Script errors from shoppers' browsers, written to the server log (no personal data).
  const errorHits = new Map();
  // Screen measurements from phones (no personal data), to fit the editor layout.
  app.post('/api/client-layout', express.text({ type: '*/*', limit: '2kb' }), (req, res) => {
    const now = Date.now();
    const hits = (errorHits.get(req.ip) || []).filter((tm) => now - tm < 60000);
    if (hits.length < 10) {
      errorHits.set(req.ip, [...hits, now]);
      console.log(`[client-layout] ${String(req.body || '').replace(/[\r\n]+/g, ' ').slice(0, 900)} | ${String(req.get('user-agent') || '').slice(0, 160)}`);
    }
    res.status(204).end();
  });
  app.post('/api/client-error', express.text({ type: '*/*', limit: '4kb' }), (req, res) => {
    const now = Date.now();
    const hits = (errorHits.get(req.ip) || []).filter((tm) => now - tm < 60000);
    if (errorHits.size > 5000) errorHits.clear();
    if (hits.length < 10) {
      errorHits.set(req.ip, [...hits, now]);
      let e = {};
      try {
        e = JSON.parse(req.body || '{}');
        if (!e || typeof e !== 'object') e = { msg: String(req.body).slice(0, 300) };
      } catch (err) {
        e = { msg: String(req.body).slice(0, 300) };
      }
      const clip = (v, n) => String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').slice(0, n);
      console.warn(`[client-error] ${clip(e.page, 80)} | ${clip(e.msg, 300)} | ${clip(e.src, 120)}:${clip(e.line, 8)} | ${clip(e.stack, 600)} | ${clip(req.get('user-agent'), 160)}`);
    }
    res.status(204).end();
  });

  // ---------- Ready-made designs shop ----------
  const library = new Library(dataDir);
  library.runOnce(libraryOnce); // one-time changes to the shop's list (server.js: the real shop only)
  // One-time changes of the main chat (server.js: the real shop only), each remembered in DATA_DIR/main-once.json.
  //  'pause-wedding-2026-12-06' (Management, 6 Dec 2026: «اعمل ايقاف» for the wedding designs the shop has, the new
  //  wedding invitation templates take their place): every ready design of the «أفراح وخطوبة» category then shown is
  //  paused (Ready designs shows them again with one tap); the ones uploaded after it are not touched.
  (function runMainOnce() {
    const steps = {
      'pause-wedding-2026-12-06': () => {
        const ids = library.all().filter((d) => d.category === 'wedding' && !d.hidden && !d.deleted).map((d) => d.id);
        if (ids.length) library.setFlags(ids, { hidden: true });
        return ids.length;
      },
    };
    const want = (mainOnce || []).filter((n) => steps[n]);
    if (!want.length) return;
    const file = path.join(dataDir, 'main-once.json');
    let done = [];
    try { done = JSON.parse(fs.readFileSync(file, 'utf8')).done || []; } catch (e) { done = []; }
    for (const n of want) {
      if (done.includes(n)) continue;
      const count = steps[n]();
      done.push(n);
      fs.writeFileSync(file, JSON.stringify({ done }, null, 1));
      console.log(`[once] ${n}: ${count}`);
    }
  })();
  /** The shop's places for a customer's details ({Name}, {الاسم}…) in every ready design, the owner's too. */
  function templateFields() {
    library.reload();
    const idx = library.index;
    const n = (idx.custom || []).length;
    if (fieldsCache.from !== idx || fieldsCache.n !== n) fieldsCache = { from: idx, n, list: fieldsOf([...(idx.custom || []), ...LIBRARY_SEED]) };
    return fieldsCache.list;
  }
  const libraryCard = (d) => ({
    id: d.id, name: d.name, category: d.category, kind: d.kind, product: d.product, color: d.color,
    // Made for certain products only (laser designs: one tone, cut pieces joined up).
    ...(Array.isArray(d.products) ? { products: d.products.filter((id) => catalog.visible(getProduct(id))) } : {}),
    ...(d.kind === 'template' ? { items: d.items, aspect: d.aspect } : { preview: `/api/library/${d.id}/preview.png` }),
    ...(d.licensed ? { licensed: licensed.publicInfo(d) } : {}),
  });
  app.get('/api/library', (req, res) => {
    res.set('Cache-Control', 'no-cache');
    const all = library.visible();
    // (The editor's lists never offer licensed artwork: it is only ever ordered from its own page, unchanged.)
    // (?ids=a,b: only those that are offered, in one answer: the search panel's "designs to try", which asked for a
    // hidden one by itself and got "not found" each time it opened. QA #48.)
    const only = typeof req.query.ids === 'string' ? new Set(req.query.ids.split(',').slice(0, 40)) : null;
    const designs = all.filter((d) => (!only || only.has(d.id)) && libraryOpenFor(req, d) && !(req.query.for === 'editor' && d.licensed))
      // (A design offered only on products that are paused or drafts — the Ramadan lanterns — is not listed.)
      .filter((d) => !Array.isArray(d.products) || !d.products.length || d.products.some((id) => catalog.visible(getProduct(id))));
    // (A draft licensed collection's category isn't named to anyone who can't see its designs.)
    const shownCats = new Set(designs.map((d) => d.category));
    const closed = new Set(all.filter((d) => !shownCats.has(d.category) && licensed.isDraft(d)).map((d) => d.category));
    res.json({ categories: DESIGN_CATEGORIES.filter((c) => !closed.has(c.id)), designs: designs.map(libraryCard) });
  });
  app.get('/api/library/:id', (req, res) => {
    const d = library.shown(req.params.id);
    if (!d || !libraryOpenFor(req, d)) throw new HttpError(404, 'notFound');
    const { hidden, deleted, ...pub } = d; // eslint-disable-line no-unused-vars
    res.json({ ...pub, ...(d.licensed ? { licensed: licensed.publicInfo(d) } : {}) });
  });
  app.get('/api/library/:id/preview.png', (req, res) => {
    const d = library.shown(req.params.id);
    if (!d || d.kind !== 'objects' || !fs.existsSync(library.previewPath(d.id))) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'public, max-age=86400, no-transform');
    res.type('png').send(fs.readFileSync(library.previewPath(d.id)));
  });

  // ---------- AI help (slogans, logos) ----------
  // Per-visitor and whole-shop daily limits keep the AI bill predictable.
  const AI_PER_VISITOR = Math.max(1, Number(process.env.AI_DAILY_LIMIT) || 15);
  const AI_PER_DAY = Math.max(1, Number(process.env.AI_GLOBAL_DAILY_LIMIT) || 300);
  const aiUse = { day: '', total: 0, byIp: new Map() };
  function takeAiCredit(ip) {
    const day = new Date().toISOString().slice(0, 10);
    if (aiUse.day !== day) Object.assign(aiUse, { day, total: 0, byIp: new Map() });
    const used = aiUse.byIp.get(ip) || 0;
    if (used >= AI_PER_VISITOR || aiUse.total >= AI_PER_DAY) throw new HttpError(429, 'aiLimit');
    // The whole shop's budget is shared by every copy of the app.
    if (!takeShopBudget('ai', AI_PER_DAY)) throw new HttpError(429, 'aiLimit');
    aiUse.byIp.set(ip, used + 1);
    aiUse.total += 1;
    return AI_PER_VISITOR - used - 1;
  }
  app.get('/api/ai/status', (req, res) => {
    res.json({ enabled: ai.enabled(), perDay: AI_PER_VISITOR });
  });
  const aiRoute = (fn) => async (req, res, next) => {
    try {
      if (!ai.enabled()) throw new HttpError(503, 'aiOff');
      const left = takeAiCredit(req.ip);
      const result = await fn(req.body || {});
      res.json({ ...result, left });
    } catch (e) {
      if (e instanceof ai.AiError) {
        if (e.status >= 500) console.warn('[ai]', e.key);
        return next(new HttpError(e.status, e.key));
      }
      next(e);
    }
  };
  app.post('/api/ai/slogans', express.json({ limit: '8kb' }), aiRoute(async (body) => ({ slogans: await ai.slogans(body) })));
  app.post('/api/ai/logos', express.json({ limit: '8kb' }), aiRoute(async (body) => ({ logos: await ai.logos(body) })));

  // ---------- Photo quality boost ----------
  // Enlarge a low-resolution photo (Lanczos) and sharpen it, so it prints crisper.
  const enhanceHits = new Map();
  /**
   * A real photo file by its own first bytes (PNG, JPEG or WebP), whatever type the request says: the AI photo tools
   * never get an SVG, PDF or anything else to decode (owner's OK, 26 Nov, from the security review).
   */
  const isPhotoFile = (b) => b.length >= 12 && (
    (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47)
    || (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff)
    || (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP'));
  app.post('/api/enhance', express.raw({ type: ['image/png', 'image/jpeg', 'image/webp'], limit: '15mb' }), async (req, res, next) => {
    try {
      const now = Date.now();
      const hits = (enhanceHits.get(req.ip) || []).filter((tm) => now - tm < 60000);
      if (hits.length >= 20 || limiter.hit(`enhanceDay:${req.ip}`, [{ max: 200, ms: 24 * 3600e3 }])) throw new HttpError(429, 'aiLimit');
      enhanceHits.set(req.ip, [...hits, now]);
      if (enhanceHits.size > 5000) enhanceHits.clear();
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (buf.length < 32 || !isPhotoFile(buf)) throw new HttpError(400, 'enhanceBad');
      const want = Math.min(4, Math.max(1, Number(req.get('x-scale')) || 2));
      const out = await printfiles.enhancePhoto(buf, want).catch(() => { throw new HttpError(400, 'enhanceBad'); });
      res.set('X-Scale', String(out.scale));
      res.set('Access-Control-Expose-Headers', 'X-Scale');
      res.type(out.format).send(out.data);
    } catch (e) {
      next(e);
    }
  });

  // ---------- iPhone photos (HEIC) as JPEG (#338) ----------
  // The iPhone keeps its photos as HEIC; a .heic from the Files app reaches the site as it is, and most browsers (and the
  // shop's image tool) cannot open it. The photo is turned into a JPEG here and sent back; nothing is kept. One at a time
  // (the decoder is plain JavaScript), the longest side at most 4096 px. Owner's OK for the package, 5 Dec 2026.
  const HEIC_BRANDS = new Set(['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1', 'mif2']);
  const isHeic = (b) => b.length > 12 && b.toString('latin1', 4, 8) === 'ftyp' && HEIC_BRANDS.has(b.toString('latin1', 8, 12));
  let heicChain = Promise.resolve();
  app.post('/api/images/heic-to-jpeg', express.raw({ type: ['image/heic', 'image/heif', 'application/octet-stream'], limit: '25mb' }), async (req, res, next) => {
    try {
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (!buf.length) { console.warn('[heic] not a HEIC: empty', `(${req.get('content-type') || '-'})`); throw new HttpError(400, 'heicBad'); }
      // (#365: every non-empty try counts, a HEIC or not.)
      rateLimit(req, 'heic');
      rateLimit(req, 'heicAll', '*');
      if (!isHeic(buf)) { console.warn('[heic] not a HEIC:', buf.toString('latin1', 4, 12).replace(/[^\x20-\x7e]/g, '?'), `(${Math.round(buf.length / 1024)} KB, ${req.get('content-type') || '-'})`); throw new HttpError(400, 'heicBad'); }
      // (#360: a photo far bigger than any iPhone's, 48 MP, is refused before it is decoded.)
      const size = heicWorker().heicSize(buf);
      // (#365: up to 50 MP, so every iPhone photo passes, the 48 MP mode too (8064 × 6048); a file declaring more, or no
      // size at all, is refused before it is decoded: a 58 KB file can declare 16000 × 16000 and cost 1.2 GB.)
      if (!size || size.w * size.h > 50e6) { console.warn('[heic] refused before decoding:', size ? `${size.w}×${size.h}` : 'no size declared', `(${Math.round(buf.length / 1024)} KB)`); throw new HttpError(400, 'heicBad'); }
      const job = heicChain.then(async () => {
        const jpeg = await heicWorker().convert(buf, { timeoutMs: 30000 });
        return sharp()(Buffer.from(jpeg)).rotate().resize({ width: 4096, height: 4096, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 92, mozjpeg: true }).toBuffer();
      });
      heicChain = job.catch(() => {});
      let out;
      try { out = await job; } catch (e) { console.warn('[heic] could not convert:', String((e && e.message) || e).slice(0, 300), `(${Math.round(buf.length / 1024)} KB)`); throw new HttpError(400, 'heicBad'); }
      res.set('Cache-Control', 'no-store');
      res.type('jpeg').send(out);
    } catch (e) {
      next(e);
    }
  });

  // ---------- AI background removal for customers' photos ----------
  app.get('/api/remove-bg', (req, res) => res.json({ ai: bgremove.available() }));
  app.post('/api/remove-bg', express.raw({ type: ['image/png', 'image/jpeg', 'image/webp'], limit: '15mb' }), async (req, res, next) => {
    try {
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (buf.length < 32 || !isPhotoFile(buf)) throw new HttpError(400, 'enhanceBad');
      rateLimit(req, 'removeBg');
      rateLimit(req, 'removeBgAll', '*');
      const t0 = Date.now();
      let png;
      try {
        png = await bgremove.removeBackground(buf, { dataDir, maxPx: Math.min(4000, Math.max(300, Number(req.get('x-max-px')) || 3000)) });
      } catch (e) {
        if (!(e instanceof bgremove.BgError)) throw e;
        if (e.reason !== 'busy' && e.reason !== 'off') console.warn('[bg] could not remove a background:', e.reason, String(e.detail || '').slice(0, 300));
        if (e.reason === 'bad') throw new HttpError(400, 'enhanceBad');
        throw new HttpError(503, e.reason === 'busy' ? 'bgBusy' : e.reason === 'loading' ? 'bgLoading' : 'bgFailed');
      }
      res.set('X-Took-Ms', String(Date.now() - t0));
      res.type('image/png').send(png);
    } catch (e) {
      next(e);
    }
  });
  // Get the model ready in the background, so the first customer doesn't wait for the download.
  if (cleanupEvery) setTimeout(() => bgremove.prepare(dataDir), 20e3).unref();

  // ---------- Illustrator (.ai) and EPS uploads ----------
  // Browsers cannot show these, so the server draws them to a transparent PNG.
  // ---------- Editor library: icons and stickers, searchable in Arabic and English ----------
  app.get('/api/assets/search', (req, res) => {
    const type = ['all', 'sticker', 'icon'].includes(req.query.type) ? req.query.type : 'all';
    const page = Math.min(200, Math.max(0, parseInt(req.query.page, 10) || 0));
    res.set('Cache-Control', 'public, max-age=3600');
    res.json(assets.search(String(req.query.q || '').slice(0, 80), { type, page }));
  });
  app.get('/api/assets/credits', (req, res) => res.json({ sets: assets.credits() }));
  // One icon or sticker (templates name them by id and fetch them when drawn).
  app.get('/api/assets/icon/:id', (req, res) => {
    const id = String(req.params.id || '');
    const it = /^[a-z0-9-]{1,40}:[a-z0-9-]{1,80}$/.test(id) ? assets.get(id) : null;
    if (!it) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'public, max-age=86400, no-transform');
    res.json(it);
  });

  // ---------- Import a design from a link (another shop's product page or an image link) ----------
  const importError = (e) => (e instanceof importer.ImportError ? new HttpError(['importBadUrl', 'importBlocked'].includes(e.code) ? 400 : 422, e.code) : e);
  app.post('/api/import/link', express.json({ limit: '8kb' }), async (req, res, next) => {
    try {
      rateLimit(req, 'importLink');
      const out = await importer.readLink((req.body || {}).url, importGet);
      res.set('Cache-Control', 'no-store');
      res.json(out);
    } catch (e) {
      if (e instanceof importer.ImportError && !['importBadUrl', 'importBlocked'].includes(e.code)) console.warn('[import] link:', e.code, e.message);
      next(importError(e));
    }
  });
  app.get('/api/import/image', async (req, res, next) => {
    try {
      rateLimit(req, 'importImage');
      const maxPx = Math.min(6000, Math.max(500, parseInt(req.get('x-max-px'), 10) || 4000));
      const img = await importer.fetchImage(String(req.query.url || ''), { maxPx, thumb: req.query.thumb ? 320 : 0 }, importGet);
      res.set('Cache-Control', 'private, max-age=900, no-transform');
      res.set('X-Image-Size', `${img.width}x${img.height}`);
      res.type(img.type).send(img.body);
    } catch (e) {
      next(importError(e));
    }
  });
  // Rights holders ask for a design to be taken down: kept for the admin and emailed to the shop.
  app.post('/api/takedown', express.json({ limit: '20kb' }), (req, res) => {
    const b = req.body || {};
    // (Text only, without invisible direction marks: "\u202Eدمحم" would show as another name to the team. QA 25 Nov.)
    const clean = (v, n) => (typeof v === 'string' ? v : '').replace(/[\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').trim().replace(/\s+/g, ' ').slice(0, n);
    const reqst = { name: clean(b.name, 120), contact: clean(b.contact, 200), owner: clean(b.owner, 200), link: clean(b.link, 500), details: (typeof b.details === 'string' ? b.details : '').replace(/[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, 3000) };
    if (reqst.name.length < 2 || reqst.contact.length < 5 || reqst.details.length < 10) throw new HttpError(400, 'takedownMissing');
    rateLimit(req, 'takedown');
    const saved = store.mutate((db) => {
      db.takedowns ||= [];
      const t = { id: crypto.randomUUID(), at: new Date().toISOString(), ...reqst, status: 'new' };
      db.takedowns.push(t);
      return t;
    });
    // To the owner like a new order (WhatsApp and email, within the shop's alert limit), and listed in
    // Admin → Rights requests (QA 25 Nov: they were kept but nobody was told).
    if (!limiter.hit('notify:*', LIMITS.notify)) notify.rightsRequest(saved, { origin: linkBase(req) }).catch((e) => console.warn('[takedown] alert failed:', e.message));
    else console.warn('[takedown] alert skipped: too many alerts this hour (the request is in the admin)');
    res.status(201).json({ ok: true });
  });

  // One file at a time per visitor: two looping files from one visitor took both converter turns and kept every other
  // customer waiting (QA 26 Nov). A visitor's next file waits for their own one before.
  const artQueues = new Map();
  function oneAtATime(key, fn) {
    const prev = artQueues.get(key) || Promise.resolve();
    const run = prev.then(fn, fn);
    const tail = run.then(() => {}, () => {});
    artQueues.set(key, tail);
    tail.then(() => { if (artQueues.get(key) === tail) artQueues.delete(key); });
    return run;
  }
  app.post('/api/artwork', (req, res, next) => {
    // Counted before the file is read, so repeated big uploads can't hold the server's memory (QA 25 Nov).
    rateLimit(req, 'artwork');
    next();
  }, express.raw({ type: () => true, limit: '40mb' }), async (req, res, next) => {
    try {
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (!artwork.sniff(buf)) throw new HttpError(400, 'artworkType');
      const px = Math.min(4000, Math.max(500, Number(req.get('x-max-px')) || 3000));
      let out;
      try {
        out = await oneAtATime(req.ip, () => artwork.convertArtwork(buf, { px }));
      } catch (e) {
        if (!(e instanceof artwork.ArtworkError)) throw e;
        if (e.reason === 'busy') throw new HttpError(429, 'artworkBusy');
        console.warn('[artwork] could not convert a', artwork.sniff(buf).kind, 'file of', buf.length, 'bytes:', e.reason, String(e.detail || '').slice(0, 400));
        throw new HttpError(400, e.reason === 'empty' ? 'artworkEmpty' : e.reason === 'locked' ? 'artworkLocked' : 'artworkBad');
      }
      // Several artboards (a logo "master" .ai): the first is drawn, and the editor says so.
      if (out.pages > 1) res.set('X-Artwork-Pages', String(Math.min(out.pages, 999)));
      // A photo saved as PDF / EPS, drawn bigger than its own pixels: how many real pixels it has, for the print
      // check (QA 26 Nov: a 300 x 200 photo passed as "ready to print").
      if (out.photoPx && out.photoPx.w > 0 && out.photoPx.h > 0) res.set('X-Artwork-Photo-Px', `${Math.round(out.photoPx.w)}x${Math.round(out.photoPx.h)}`);
      res.type('image/png').send(out.png);
    } catch (e) {
      next(e);
    }
  });

  // Booklets: a whole PDF, one picture per page, to put on the booklet's pages in order.
  // The PDF is kept for 45 days (designs copy it): the booklet print files are made from its pages.
  const pdfUploadsDir = path.join(dataDir, 'pdf-uploads');
  const PDF_ID_RE = /^[a-f0-9]{24}$/;
  app.post('/api/artwork/pages', (req, res, next) => {
    // Counted before the file is read, so repeated big uploads can't hold the server's memory (QA 25 Nov).
    rateLimit(req, 'artwork');
    next();
  }, express.raw({ type: () => true, limit: '60mb' }), async (req, res, next) => {
    try {
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const kind = artwork.sniff(buf);
      if (!kind || kind.kind !== 'pdf') throw new HttpError(400, 'pdfOnly');
      const clamp = (v, lo, hi, d) => Math.min(hi, Math.max(lo, Math.round(Number(v)) || d));
      const max = clamp(req.get('x-max-pages'), 1, 40, 32);
      // The shop's daily room for kept PDFs, checked before the work and taken only for a PDF that is kept.
      const mb = buf.length / 1048576;
      if (!shopBudgetLeft('pdfPagesMB', LIMITS.pdfPagesMB, mb)) throw new HttpError(429, 'pdfBudget');
      let out;
      try {
        out = await oneAtATime(req.ip, () => artwork.pdfPages(buf, { max }));
      } catch (e) {
        if (!(e instanceof artwork.ArtworkError)) throw e;
        if (e.reason === 'busy') throw new HttpError(429, 'artworkBusy');
        console.warn('[artwork] could not read the pages of a PDF of', buf.length, 'bytes:', e.reason, String(e.detail || '').slice(0, 400));
        // A PDF locked with a password says so (it can't be read until it's saved without one).
        throw new HttpError(400, /\/Encrypt\b/.test(buf.subarray(0, Math.min(buf.length, 4e6)).toString('latin1')) || /\/Encrypt\b/.test(buf.subarray(Math.max(0, buf.length - 2e5)).toString('latin1')) ? 'pdfLocked' : 'pdfBad');
      }
      if (!takeShopBudget('pdfPagesMB', LIMITS.pdfPagesMB, mb)) throw new HttpError(429, 'pdfBudget');
      // The PDF itself is kept (its pages are what gets printed; the pictures are only for the screen).
      const pdfId = crypto.randomBytes(12).toString('hex');
      fs.mkdirSync(pdfUploadsDir, { recursive: true });
      fs.writeFileSync(path.join(pdfUploadsDir, `${pdfId}.pdf`), artwork.sniff(buf).data);
      fs.writeFileSync(path.join(pdfUploadsDir, `${pdfId}.json`), JSON.stringify({ boxes: out.boxes, count: out.count }));
      res.set('Cache-Control', 'no-store');
      res.json({ pdfId, pages: out.pages.map((b) => `data:image/jpeg;base64,${b.toString('base64')}`), pageNums: out.pageNums, boxes: out.boxes, count: out.count, more: out.more });
    } catch (e) {
      next(e);
    }
  });

  // ---------- Shared designs (approval links) ----------
  const sharesDir = path.join(dataDir, 'shares');
  fs.mkdirSync(sharesDir, { recursive: true });
  const SHARE_RE = /^[A-Za-z0-9_-]{12}$/;
  const shareFile = (id, name) => path.join(sharesDir, id, name);
  function readShare(id) {
    if (!SHARE_RE.test(id || '')) return null;
    try {
      return JSON.parse(fs.readFileSync(shareFile(id, 'share.json'), 'utf8'));
    } catch (e) {
      return null;
    }
  }
  const writeShare = (share) => {
    const tmp = shareFile(share.id, `share.json.${process.pid}.tmp`);
    fs.writeFileSync(tmp, JSON.stringify(share));
    fs.renameSync(tmp, shareFile(share.id, 'share.json'));
  };
  const publicShare = (sh) => {
    const product = getProduct(sh.productId);
    return {
      id: sh.id,
      createdAt: sh.createdAt,
      productId: sh.productId,
      productName: product ? product.name : sh.productId,
      color: sh.color,
      size: sh.size && sh.size.open ? null : sh.size,
      sides: sh.sides.map((sd) => ({ id: sd.id, name: sd.name, preview: `/api/shares/${sh.id}/preview/${sd.id}.png` })),
      feedback: sh.feedback || [],
    };
  };
  const limitHits = (map, ip, max) => {
    const now = Date.now();
    const hits = (map.get(ip) || []).filter((tm) => now - tm < 60000);
    if (hits.length >= max) throw new HttpError(429, 'tooFast');
    map.set(ip, [...hits, now]);
    if (map.size > 5000) map.clear();
  };
  app.post('/api/shares', (req, res, next) => {
    rateLimit(req, 'shares');
    next();
  }, express.json({ limit: '15mb' }), asyncRoute(async (req, res) => {
    const b = req.body || {};
    const product = getProduct(b.productId);
    if (!product) throw new HttpError(400, 'unknownProduct', { id: String(b.productId || '').slice(0, 40) });
    // A new link: the robot check (invisible to people), as at checkout; signed-in customers passed it at sign-up
    // (owner, 26 Nov).
    if (!currentCustomer(req)) await checkCaptcha(req);
    const color = product.colors.find((c) => c.id === b.color) || product.colors[0];
    const size = product.sizes.find((z) => z.id === b.size) || product.sizes[0];
    const has = (id) => b.sides && b.sides[id] && Array.isArray(b.sides[id].objects) && b.sides[id].objects.length;
    const sides = product.sides.filter((sd) => has(sd.id));
    // The embroidery layer (on the front), shared with the rest.
    const host = product.embroidery && product.sides.find((sd) => sd.id === product.embroidery.side);
    if (host && has(EMB)) sides.push({ ...host, id: EMB, name: embSideName(host), emb: true });
    if (!sides.length) throw new HttpError(400, 'shareEmpty');
    const id = crypto.randomBytes(9).toString('base64url');
    fs.mkdirSync(path.join(sharesDir, id), { recursive: true });
    const editor = {};
    // Fabrics: the repeat style and tile size, checked as for a design (the shared copy opens with them).
    const asked = product.pattern && (Object.values(b.sides || {}).find((x) => x && x.pattern) || {}).pattern;
    const pattern = asked ? { repeat: REPEATS.includes(asked.repeat) ? asked.repeat : 'straight', tileCm: product.pattern.tiles.includes(Number(asked.tileCm)) ? Number(asked.tileCm) : product.pattern.tile } : null;
    for (const sd of sides) {
      const offset = sd.emb ? cleanEmbOffset(host, product.embroidery, b.sides[sd.id].offset) : cleanOffset(product, sd, size.id, b.sides[sd.id].offset);
      // The print area the objects were placed in (see placedAreaFor: hoodie fronts moved on 25 Nov 2026).
      const pa = b.sides[sd.id].area;
      const area = pa && typeof pa === 'object' && ['x', 'y', 'w', 'h'].every((k) => typeof pa[k] === 'number' && Number.isFinite(pa[k])) && pa.w > 0 && pa.h > 0 ? { x: pa.x, y: pa.y, w: pa.w, h: pa.h } : null;
      editor[sd.id] = { objects: b.sides[sd.id].objects, ...(offset ? { offset } : {}), ...(pattern ? { pattern } : {}), ...(area ? { area } : {}) };
      const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(String((b.previews || {})[sd.id] || ''));
      const png = m ? Buffer.from(m[1], 'base64') : null;
      if (!png || png.length > 4e6 || !png.subarray(0, 8).equals(PNG_SIGNATURE)) throw new HttpError(400, 'badImage');
      fs.writeFileSync(shareFile(id, `${sd.id}.png`), png);
    }
    fs.writeFileSync(shareFile(id, 'editor.json'), JSON.stringify(editor));
    // Its options (a booklet's binding...), so "Open a copy" starts from the same ones. Unknown ones are
    // left out: a share is not an order.
    const picked = cleanOptions(product, b.options);
    const share = {
      id, createdAt: new Date().toISOString(), productId: product.id,
      // (No size chosen yet: the shared copy opens on the first one, but the share page doesn't name it, QA 25 Nov.)
      color: { id: color.id, name: color.name, hex: color.hex }, size: { id: size.id, label: size.label, ...(b.sizePicked === false && product.sizes.length > 1 ? { open: true } : {}) },
      ...(picked.options ? { options: picked.options } : {}),
      sides: sides.map((sd) => ({ id: sd.id, name: sd.name })), feedback: [],
    };
    writeShare(share);
    res.status(201).json(publicShare(share));
  }));
  // ---------- View-only links: flip through a booklet, or see both sides (owner's decision, 26 Nov) ----------
  // Whoever has the link only looks (no approval, comments, prices or customer details); it shows the latest version
  // the customer saved (the editor sends the pictures again with the link's own key) and stops 60 days after that.
  const views = new Views(dataDir);
  const viewable = (p) => Boolean(p) && p.kind !== 'book' && (Boolean(p.paged) || p.sides.length >= 2);
  const viewErr = (e) => (e instanceof ViewError ? new HttpError(e.status, e.code) : e);
  /** The pictures and how a booklet turns (an Arabic one, bound on the right, unless the left binding was chosen). */
  function viewPictures(product, b) {
    try {
      return { pics: views.clean(b.pages, product.sides.map((sd) => ({ id: sd.id, name: sd.name }))), kind: product.paged ? 'pages' : 'sides', rtl: Boolean(product.paged) && !(b.options && b.options.binding === 'left') };
    } catch (e) {
      throw viewErr(e);
    }
  }
  app.post('/api/views', (req, res, next) => { rateLimit(req, 'views'); next(); }, express.json({ limit: '40mb' }), asyncRoute(async (req, res) => {
    const b = req.body || {};
    const product = getProduct(b.productId);
    if (!viewable(product)) throw new HttpError(400, 'viewProduct');
    const { pics, kind, rtl } = viewPictures(product, b);
    // A new link: the robot check (invisible to people); signed-in customers passed it at sign-up (owner, 26 Nov).
    if (!currentCustomer(req)) await checkCaptcha(req);
    if (!takeShopBudget('viewsMB', LIMITS.viewsMB, Math.max(1, Math.ceil(pics.reduce((n, p) => n + p.data.length, 0) / 1e6)))) throw new HttpError(429, 'tooManyWait', { min: 60 });
    const { view, key } = views.create({ productId: product.id, kind, rtl, pics });
    res.set('Cache-Control', 'no-store');
    res.status(201).json({ id: view.id, key, url: `/view?id=${view.id}` });
  }));
  // The customer's newer version (with the link's key): the same link shows it.
  app.put('/api/views/:id', (req, res, next) => { rateLimit(req, 'views'); next(); }, express.json({ limit: '40mb' }), (req, res) => {
    let v;
    try { v = views.owned(req.params.id, req.get('x-view-key')); } catch (e) { throw viewErr(e); }
    const b = req.body || {};
    const product = getProduct(b.productId);
    if (!viewable(product)) throw new HttpError(400, 'viewProduct');
    const { pics, kind, rtl } = viewPictures(product, b);
    // (Its older pictures go: an update doesn't add to the disk. Read again and written while no other copy of the app
    // writes it: 16 updates on two copies ended at version 13. Tester 1, 26 Nov.)
    v = store.exclusive(() => {
      const now = views.read(v.id) || v;
      Object.assign(now, { productId: product.id, kind, rtl });
      return views.put(now, pics);
    });
    res.set('Cache-Control', 'no-store');
    res.json({ id: v.id, url: `/view?id=${v.id}`, updatedAt: v.updatedAt });
  });
  app.delete('/api/views/:id', (req, res) => {
    try { views.owned(req.params.id, req.get('x-view-key')); } catch (e) { throw viewErr(e); }
    views.remove(req.params.id);
    res.json({ ok: true });
  });
  app.get('/api/views/:id', (req, res) => {
    const v = views.read(req.params.id);
    if (!v) throw new HttpError(404, 'viewNotFound');
    if (!views.live(v)) throw new HttpError(410, 'viewExpired');
    const product = getProduct(v.productId);
    res.set('Cache-Control', 'no-store');
    res.json({
      id: v.id,
      productId: v.productId,
      productName: product ? product.name : { en: v.productId, ar: v.productId },
      kind: v.kind,
      rtl: Boolean(v.rtl),
      pages: v.pages.map((p, n) => ({ name: p.name, url: `/api/views/${v.id}/page/${n}.${p.file.split('.').pop()}?v=${v.version}`, w: p.w, h: p.h })),
      updatedAt: v.updatedAt,
      makeOwn: `/product?id=${encodeURIComponent(v.productId)}`,
    });
  });
  app.get('/api/views/:id/page/:n.:ext', (req, res) => {
    const v = views.read(req.params.id);
    const p = v && views.live(v) && /^\d{1,2}$/.test(req.params.n) && v.pages[Number(req.params.n)];
    if (!p || p.file.split('.').pop() !== req.params.ext) throw new HttpError(404, 'viewNotFound');
    let data;
    try {
      data = fs.readFileSync(views.file(v.id, p.file));
    } catch (e) {
      throw new HttpError(404, 'viewNotFound'); // (a newer version replaced it just now, from another copy of the app)
    }
    res.set('Cache-Control', 'public, max-age=86400, no-transform');
    res.type(req.params.ext === 'png' ? 'png' : 'jpeg').send(data);
  });

  app.get('/api/shares/:id', (req, res) => {
    const sh = readShare(req.params.id);
    if (!sh) throw new HttpError(404, 'shareNotFound');
    res.set('Cache-Control', 'no-store');
    res.json(publicShare(sh));
  });
  app.get('/api/shares/:id/design', (req, res) => {
    const sh = readShare(req.params.id);
    if (!sh) throw new HttpError(404, 'shareNotFound');
    const editor = JSON.parse(fs.readFileSync(shareFile(sh.id, 'editor.json'), 'utf8'));
    res.json({ productId: sh.productId, color: sh.color.id, size: sh.size.id, options: sh.options || null, editor });
  });
  app.get('/api/shares/:id/preview/:side.png', (req, res) => {
    const sh = readShare(req.params.id);
    const sd = sh && sh.sides.find((x) => x.id === req.params.side);
    if (!sd) throw new HttpError(404, 'shareNotFound');
    res.set('Cache-Control', 'public, max-age=86400, no-transform');
    res.type('png').send(fs.readFileSync(shareFile(sh.id, `${sd.id}.png`)));
  });
  const feedbackHits = new Map();
  app.post('/api/shares/:id/feedback', express.json({ limit: '4kb' }), (req, res) => {
    limitHits(feedbackHits, req.ip, 6);
    const sh = readShare(req.params.id);
    if (!sh) throw new HttpError(404, 'shareNotFound');
    const b = req.body || {};
    const vote = b.vote === 'up' ? 'up' : 'change';
    // (Direction controls go too: "\u202Eabc" would show reversed or spoof another reply.)
    const BIDI = /[\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]/g;
    // (Text only: {"a":1} isn't a name. Cut by whole characters, so an emoji at the end isn't halved.)
    const cut = (v, n) => Array.from(v).slice(0, n).join('');
    const comment = cut((typeof b.comment === 'string' ? b.comment : '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(BIDI, '').trim(), 500);
    const name = cut((typeof b.name === 'string' ? b.name : '').replace(/[\u0000-\u001f\u007f]/g, '').replace(BIDI, '').trim(), 40);
    if (vote === 'change' && !comment) throw new HttpError(400, 'feedbackEmpty');
    // (Read again, changed and written while no other copy of the app writes it: two copies taking replies at once
    // lost some. Tester 1, 26 Nov.)
    const saved = store.exclusive(() => {
      const now = readShare(req.params.id) || sh;
      now.feedback = (now.feedback || []).slice(-99);
      now.feedback.push({ vote, comment, name, at: new Date().toISOString() });
      writeShare(now);
      return now;
    });
    res.status(201).json(publicShare(saved));
  });

  const proofHits = new Map();
  app.post('/api/proof', express.raw({ type: 'image/png', limit: '6mb' }), async (req, res, next) => {
    try {
      const now = Date.now();
      const hits = (proofHits.get(req.ip) || []).filter((tm) => now - tm < 60000);
      if (hits.length >= 30) throw new HttpError(429, 'tooFast');
      proofHits.set(req.ip, [...hits, now]);
      if (proofHits.size > 5000) proofHits.clear();
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (buf.length < 24 || !buf.subarray(0, 8).equals(PNG_SIGNATURE)) throw new HttpError(400, 'badImage');
      let out;
      try {
        out = await printfiles.cmykProof(buf);
      } catch (e) {
        throw new HttpError(400, 'badImage'); // a broken or impossibly large PNG
      }
      res.type('png').send(out);
    } catch (e) {
      next(e);
    }
  });

  // Re-open a saved design in the editor.
  app.get('/api/designs/:id', (req, res) => {
    const design = UUID_RE.test(req.params.id) && store.getDesign(req.params.id);
    // Books and photo sets are not opened in the editor (a book's answers stay private to its edit token).
    if (!design || design.kind === 'book' || design.kind === 'photoset' || design.kind === 'gangsheet') throw new HttpError(404, 'designNotFound');
    let editor;
    try {
      editor = JSON.parse(fs.readFileSync(store.designFile(design.id, 'editor.json'), 'utf8'));
    } catch (e) {
      throw new HttpError(404, 'designNotFound');
    }
    // A design id is in public picture links: it must not lead to the order (and the customer) it is in.
    // Nor to what was paid: the editor works prices out itself (the team sees design ids, and the
    // amounts are only for people allowed to see them).
    // Nor the visitor's anonymous daily key for «التسويق» (cartKey): it stays inside the server (#175).
    const { uploadTokenHash, listKeyHash, cartKeyHash, cartKey, orderId, revisionOf, price, unitPrice, ...pub } = design; // eslint-disable-line no-unused-vars
    if (Array.isArray(pub.quantities)) pub.quantities = withoutLinePrices(pub.quantities);
    // The names only for who may read them (else the editor asks for the list again).
    const list = design.merge && listOpenFor(req, design) ? readMergeList(design) : null;
    res.set('Cache-Control', 'no-store');
    res.json({ ...pub, editor, ...(list ? { mergeList: list } : design.merge ? { mergeLocked: true } : {}) });
  });

  // Mockup previews are public (design ids are unguessable); print files are admin-only.
  app.get('/files/designs/:id/:side-preview.png', (req, res) => {
    const { id, side } = req.params;
    const design = UUID_RE.test(id) && store.getDesign(id);
    if (!design || !design.sides.some((s) => s.id === side)) throw new HttpError(404, 'notFound');
    if (design.kind === 'book') {
      // The cover shows the child's photo and name: the same keys as its pages (the day's signature in the address, the edit
      // token, the order's key, the revise token or a sign-in), never the design id alone (QA #203).
      if (!bookSigned(req, design) && !bookOpenFor(req, design)) throw new HttpError(404, 'notFound');
      // A child's photo: never kept in shared caches, and gone once the photo is deleted.
      if (design.photoRemoved) return res.redirect(302, `/api/books/${encodeURIComponent(design.bookId)}/sample/0.jpg`);
      res.set('Cache-Control', 'private, no-store');
    } else {
      res.set('Cache-Control', 'public, max-age=31536000, immutable');
    }
    res.sendFile(store.designFile(id, `${side}-preview.png`));
  });

  // The production file as the customer approves it (a smaller copy, transparent background).
  app.get('/files/designs/:id/:side-proof.png', (req, res) => {
    const { id, side } = req.params;
    const design = UUID_RE.test(id) && store.getDesign(id);
    if (!design || design.kind === 'book' || !design.sides.some((s) => s.id === side)) throw new HttpError(404, 'notFound');
    const f = store.designFile(id, `${side}-proof.png`);
    if (!fs.existsSync(f)) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'public, max-age=300, no-transform');
    res.sendFile(f);
  });

  // ---------- Photo prints: many photos, one cart item ----------
  // The photos page crops each photo in the browser and uploads a print-ready JPEG at 300 DPI
  // (border drawn in) plus a small picture; the set is a design of kind "photoset".
  const photoProduct = () => PRODUCTS.find((p) => p.kind === 'photoset') || null;
  const photoPx = (cm, dpi) => Math.round((cm / 2.54) * dpi);
  const pad3 = (n) => String(n).padStart(3, '0');
  /** "12 photos · 18 prints" in both languages. */
  const photoSetLabel = (photos, prints) => {
    // Arabic counting: 3–10 (and 103–110, 203–210…) take the plural, other numbers the singular.
    const arN = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
    const ar = (n, one, two, few, many) => (n === 1 ? one : n === 2 ? two : n % 100 >= 3 && n % 100 <= 10 ? `${arN(n)} ${few}` : `${arN(n)} ${many}`);
    return {
      en: `${photos} photo${photos === 1 ? '' : 's'} · ${prints} print${prints === 1 ? '' : 's'}`,
      ar: `${ar(photos, 'صورة واحدة', 'صورتين', 'صور', 'صورة')}، ${ar(prints, 'نسخة واحدة', 'نسختين', 'نسخ', 'نسخة')}`, // (#363: «، », never a « · » beside a number)
    };
  };
  app.post('/api/photosets', (req, res, next) => {
    rateLimit(req, 'designs');
    rateLimit(req, 'designsAll', '*');
    next();
  }, express.json({ limit: '200kb' }), (req, res) => {
    const product = photoProduct();
    if (!product) throw new HttpError(404, 'unknownProduct');
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const colorDef = product.colors.find((c) => c.id === body.color);
    if (!colorDef) throw new HttpError(400, 'unknownColor');
    // Photo prints paused, or this border / size switched off or sold out: not orderable.
    const name = product.name[langOf(req)] || product.name.en;
    const off = catalog.unavailable(product, { colorId: colorDef.id });
    if (off) throw new HttpError(409, off, { name });
    const picked = cleanOptions(product, body.options);
    if (picked.error) throw new HttpError(400, 'badOption');
    const cfg = product.photo;
    const asked = Array.isArray(body.photos) ? body.photos : [];
    if (!asked.length || asked.length > cfg.maxPhotos) throw new HttpError(400, 'photosCount', { max: cfg.maxPhotos });
    const photos = asked.map((ph, i) => {
      const p = ph && typeof ph === 'object' ? ph : {};
      const sizeDef = product.sizes.find((z) => z.id === p.size);
      if (!sizeDef) throw new HttpError(400, 'unknownSize');
      const sizeOff = catalog.unavailable(product, { colorId: colorDef.id, sizeId: sizeDef.id });
      if (sizeOff) throw new HttpError(409, sizeOff, { name });
      const copies = Number(p.copies);
      if (!Number.isInteger(copies) || copies < 1 || copies > cfg.maxCopies) throw new HttpError(400, 'photoCopies', { max: cfg.maxCopies });
      const orientation = p.orientation === 'landscape' ? 'landscape' : 'portrait';
      const [a, b] = [photoPx(sizeDef.cm[0], cfg.dpi), photoPx(sizeDef.cm[1], cfg.dpi)];
      const dpi = Number.isFinite(Number(p.dpi)) && Number(p.dpi) > 0 ? Math.min(10000, Math.round(Number(p.dpi))) : null;
      const n = i + 1;
      return { n, file: `photo-${pad3(n)}.jpg`, thumb: `thumb-${pad3(n)}.jpg`, size: { id: sizeDef.id, label: sizeDef.label }, copies, orientation, px: orientation === 'landscape' ? [b, a] : [a, b], dpi };
    });
    const prints = photos.reduce((n, p) => n + p.copies, 0);
    const token = crypto.randomBytes(24).toString('hex');
    const design = {
      id: crypto.randomUUID(),
      kind: 'photoset',
      createdAt: new Date().toISOString(),
      status: 'uploading',
      uploadTokenHash: sha(token),
      productId: product.id,
      productName: product.name,
      process: product.process,
      ...(picked.options ? { options: picked.options } : {}),
      color: { id: colorDef.id, name: colorDef.name, hex: colorDef.hex },
      size: { id: 'set', label: withOptions(photoSetLabel(photos.length, prints), picked.options) },
      sides: [{ id: 'front', name: product.sides[0].name }],
      photos,
      copies: prints,
      price: 0,
      version: 1,
      currency: CURRENCY,
      orderId: null,
    };
    design.price = designPrice({ ...design, status: 'ready' });
    if (design.price == null) throw new HttpError(400, 'unknownSize');
    const files = photos.flatMap((p) => [p.file, p.thumb]);
    design.expectedFiles = files;
    store.createDesign(design, { 'editor.json': '{}' });
    res.status(201).json({ id: design.id, uploadToken: token, files, price: design.price });
  });
  // A plain item (a glass sold without printing, owner 28 Nov): a ready "design" of kind 'blank' with no print files;
  // its picture (cart, order page, proof, admin) is the product's photo.
  app.post('/api/blanks', (req, res, next) => {
    rateLimit(req, 'designs');
    rateLimit(req, 'designsAll', '*');
    next();
  }, express.json({ limit: '8kb' }), asyncRoute(async (req, res) => {
    const body = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
    const product = typeof body.productId === 'string' && getProduct(body.productId);
    if (!product || !product.blank || product.status === 'removed') throw new HttpError(404, 'unknownProduct');
    const name = product.name[langOf(req)] || product.name.en;
    const colorDef = product.colors.find((c) => c.id === (body.color || product.colors[0].id));
    if (!colorDef) throw new HttpError(400, 'unknownColor');
    const sizeDef = product.sizes.find((z) => z.id === (body.size || product.sizes[0].id));
    if (!sizeDef) throw new HttpError(400, 'unknownSize');
    const off = catalog.unavailable(product, { colorId: colorDef.id, sizeId: sizeDef.id });
    if (off) throw new HttpError(409, off, { name });
    const qty = body.qty === undefined ? 1 : Number(body.qty);
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_BLANK_QTY) throw new HttpError(400, 'qtyBad');
    const picked = cleanOptions(product, body.options);
    if (picked.error) throw new HttpError(400, 'badOption');
    const design = {
      id: crypto.randomUUID(),
      kind: 'blank',
      createdAt: new Date().toISOString(),
      status: 'ready',
      productId: product.id,
      productName: product.name,
      process: 'blank',
      ...(picked.options ? { options: picked.options } : {}),
      color: { id: colorDef.id, name: colorDef.name, hex: colorDef.hex },
      size: { id: sizeDef.id, label: withOptions(sizeDef.label, picked.options) },
      sides: [{ id: 'front', name: product.sides[0].name }],
      copies: qty,
      price: 0,
      version: 1,
      currency: CURRENCY,
      orderId: null,
    };
    design.price = designPrice(design);
    if (design.price == null) throw new HttpError(400, 'unknownSize');
    // Its picture: the product's photo (or a plain tile when it has none yet).
    const photo = path.join(__dirname, '..', 'public', 'img', 'lifestyle', `${product.base || product.id}.webp`);
    let png;
    try {
      png = await sharp()(photo).resize(600, 750, { fit: 'cover' }).png().toBuffer();
    } catch (e) {
      png = await sharp()({ create: { width: 600, height: 750, channels: 3, background: '#eef0f2' } }).png().toBuffer();
    }
    // The cart's key to change how many with − / + (owner, 28 Nov), as for a customer's own design.
    const designKey = crypto.randomBytes(24).toString('hex');
    design.cartKeyHash = sha(designKey);
    store.createDesign(design, { 'editor.json': '{}', 'front-preview.png': png, 'front-proof.png': png });
    res.status(201).json({ id: design.id, designKey, price: design.price, qty, productId: product.id, productName: product.name, color: design.color, size: design.size, previewUrl: `/files/designs/${design.id}/front-preview.png` });
  }));
  /** On /complete: every photo the exact size, then the contact sheet shown in the cart, proof and admin. */
  async function completePhotoset(design) {
    for (const p of design.photos) {
      for (const name of [p.file, p.thumb]) if (!fs.existsSync(store.designFile(design.id, name))) throw new HttpError(400, 'photoMissing', { n: p.n });
      let meta;
      try {
        meta = await sharp()(store.designFile(design.id, p.file)).metadata();
      } catch (e) {
        throw new HttpError(400, 'photoSize', { n: p.n });
      }
      if (meta.format !== 'jpeg' || meta.width !== p.px[0] || meta.height !== p.px[1]) throw new HttpError(400, 'photoSize', { n: p.n });
      // Browsers save canvas JPEGs at "72 DPI": mark them 300 DPI so a print shop's software prints them
      // at their real size (only the header changes, the picture is not re-compressed).
      const file = store.designFile(design.id, p.file);
      store.writeDesignFile(design.id, p.file, jpegWithDpi(fs.readFileSync(file), 300));
    }
    const sheet = await photoContactSheet(design);
    store.writeDesignFile(design.id, 'front-preview.png', sheet);
    store.writeDesignFile(design.id, 'front-proof.png', sheet);
    const dpis = design.photos.map((p) => p.dpi).filter(Boolean);
    design.sides[0].dpi = dpis.length ? Math.min(...dpis) : 300;
  }
  /**
   * A short label drawn with the shop's own font file (Cairo), not "sans-serif": the hosting has no system fonts, so
   * the server drew "1. 10×15" as empty boxes under every photo of the proof (owner, 29 Nov). Same way as the books.
   */
  const LABEL_FONT = path.join(__dirname, 'book-fonts', 'cairo-latin-700-normal.ttf');
  const labelImage = (text, px, color) => sharp()({ text: { text: `<span foreground="${color}">${String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;')}</span>`, font: `Cairo Bold ${px}`, fontfile: LABEL_FONT, dpi: 72, rgba: true } })
    .png().toBuffer({ resolveWithObject: true });
  /** The photos side by side (at most 36; "+N" for the rest), nothing written under them. */
  async function photoContactSheet(design) {
    const CELL = 240;
    const shown = design.photos.slice(0, design.photos.length > 36 ? 35 : 36);
    const more = design.photos.length - shown.length;
    const count = shown.length + (more ? 1 : 0);
    const cols = Math.min(6, count);
    const rows = Math.ceil(count / cols);
    const tiles = [];
    for (const [k, p] of shown.entries()) {
      const x = (k % cols) * CELL;
      const y = Math.floor(k / cols) * CELL;
      // The photo only, as it prints: no number or size written under it (owner, 29 Nov: it looked as if it would be
      // printed; the proof lists the sizes and copies in words).
      const pic = await sharp()(store.designFile(design.id, p.thumb)).resize(216, 216, { fit: 'inside' }).toBuffer({ resolveWithObject: true });
      tiles.push({ input: pic.data, left: x + Math.round((CELL - pic.info.width) / 2), top: y + Math.round((CELL - pic.info.height) / 2) });
    }
    if (more) {
      const k = shown.length;
      tiles.push({ input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${CELL}" height="${CELL}"><rect x="12" y="12" width="216" height="216" rx="8" fill="#e9ecef"/></svg>`), left: (k % cols) * CELL, top: Math.floor(k / cols) * CELL });
      const lab = await labelImage(`+${more}`, 38, '#555555');
      tiles.push({ input: lab.data, left: (k % cols) * CELL + Math.round((CELL - lab.info.width) / 2), top: Math.floor(k / cols) * CELL + Math.round((CELL - lab.info.height) / 2) });
    }
    return sharp()({ create: { width: cols * CELL, height: rows * CELL, channels: 3, background: '#f7f7f8' } }).composite(tiles).png({ compressionLevel: 8 }).toBuffer();
  }
  // One photo's small picture (for the proof and the admin): private, like the previews.
  app.get('/files/designs/:id/photos/:n.jpg', (req, res) => {
    const design = UUID_RE.test(req.params.id) && store.getDesign(req.params.id);
    const p = design && design.kind === 'photoset' && design.photos.find((x) => String(x.n) === req.params.n);
    if (!p || design.status !== 'ready') throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'private, max-age=3600, no-transform');
    res.sendFile(store.designFile(design.id, p.thumb));
  });
  /** The print shop's download: every photo, named by size and copies, sorted by size, with a list. */
  async function photosZip(design, base, { prints = null, pick = null } = {}) {
    // (#337 R2: a remake's ZIP holds only the remade photos with their remade copies, in a file of its own, never the
    // whole set's: `pick` is its key, made from the photos, and a link names it.)
    const key = prints ? crypto.createHash('sha256').update(JSON.stringify(prints)).digest('hex').slice(0, 12) : pick;
    const target = store.designFile(design.id, key ? `photos-v${design.version || 1}-redo-${key}.zip` : `photos-v${design.version || 1}.zip`);
    if (pick && !prints && !fs.existsSync(target)) throw new HttpError(404, 'linkExpired');
    const photos = prints ? remakeTicks.cutPhotos(design, prints) : design.photos;
    if (!fs.existsSync(target)) {
      const product = getProduct(design.productId);
      const order = (product && product.sizes.map((z) => z.id)) || [];
      const sorted = [...photos].sort((a, b) => order.indexOf(a.size.id) - order.indexOf(b.size.id) || a.n - b.n);
      const paper = pickEn(design.color.name);
      const border = design.options && design.options.border ? pickEn(design.options.border.name) : 'Borderless';
      const list = ['Photo,Size (cm),Copies,Orientation,File', ...sorted.map((p) => [p.n, p.size.id, p.copies, p.orientation, `${p.size.id}/${pad3(p.n)}_${p.size.id}_x${p.copies}.jpg`].join(','))];
      const totals = order.map((id) => [id, sorted.filter((p) => p.size.id === id).reduce((n, p) => n + p.copies, 0)]).filter(([, n]) => n);
      const readme = `${base}\r\nPaper: ${paper} · ${border} · 300 DPI, print at 100%\r\n${totals.map(([id, n]) => `${id} cm: ${n} print${n === 1 ? '' : 's'}`).join('\r\n')}\r\n`;
      async function* gen() {
        yield { name: 'README.txt', data: Buffer.from(readme) };
        yield { name: 'list.csv', data: Buffer.from(list.join('\r\n') + '\r\n') };
        for (const p of sorted) yield { name: `${p.size.id}/${pad3(p.n)}_${p.size.id}_x${p.copies}.jpg`, data: fs.readFileSync(store.designFile(design.id, p.file)) };
      }
      // Up to 100 photos of up to 15 MB each (ZIP files stay under 4 GB).
      await merge.writeZip(target, gen(), { maxBytes: 3.5e9 });
    }
    return { path: target, name: key ? `${base}-photos-redo.zip` : `${base}-photos.zip`, ...(key ? { pick: key } : {}) };
  }

  // ---------- Personalised children's books ----------
  // A book is a design of kind "book": the answers and the child's photo are
  // kept with it, and every page (previews and the print PDF) is drawn on the
  // server from them. Until it is ordered the shopper can change it with the
  // edit token. Photos are deleted 30 days after the book is shipped.
  const bookFor = (id) => (Object.prototype.hasOwnProperty.call(books.BOOKS, id) ? books.BOOKS[id] : null);
  const bookProduct = (book) => PRODUCTS.find((p) => p.kind === 'book' && p.book === book.id);
  app.get('/api/books', (req, res) => res.json({ ai: cartoon.enabled(), books: Object.values(books.BOOKS).map(books.publicBook) }));
  // (Pictures here and in the routes like it carry no-transform: the hosting's CDN re-made them as WebP for phones,
  // as it shrank the design pictures. QA 26 Nov.)
  app.get('/api/books/companion/:id.png', (req, res) => {
    const file = books.companionPath(req.params.id);
    if (!file) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'public, max-age=86400, no-transform');
    res.type('png').sendFile(file);
  });
  app.get('/api/books/:id', (req, res) => {
    const book = bookFor(req.params.id);
    if (!book) throw new HttpError(404, 'notFound');
    res.json({ ...books.publicBook(book), ai: cartoon.enabled() });
  });
  // A sample cover (no photo) for product cards and the book page before a photo is added.
  const samples = new Map();
  app.get('/api/books/:id/sample/:n.jpg', async (req, res, next) => {
    try {
      const book = bookFor(req.params.id);
      const n = Number(req.params.n);
      const lang = 'en';
      if (!book || !Number.isInteger(n) || n < 0 || n >= book.pages.length) throw new HttpError(404, 'notFound');
      const key = `${book.id}|${n}|${lang}`;
      if (!samples.has(key)) {
        if (samples.size > 100) samples.clear();
        const answers = { name: 'Your child', gender: 'boy', birthday: '2020-01-01', city: 'Cairo', father: 'Ahmed', mother: 'Mona', fruit: 'mango', animal: 'cat', friend: 'Omar', dedication: '' };
        samples.set(key, books.pageJpeg({ book, answers, lang }, n, 720).catch((e) => { samples.delete(key); throw e; }));
      }
      res.set('Cache-Control', 'public, max-age=86400, no-transform');
      res.type('jpeg').send(await samples.get(key));
    } catch (e) {
      next(e);
    }
  });

  const DATA_URL_RE = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/;
  async function readFace(dataUrl) {
    const m = DATA_URL_RE.exec(String(dataUrl || ''));
    if (!m) throw new HttpError(400, 'bookPhoto');
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length < 100 || buf.length > 8e6) throw new HttpError(400, 'bookPhoto');
    try {
      return await sharp()(buf, { limitInputPixels: 40e6 }).rotate().resize(720, 900, { fit: 'cover' }).flatten({ background: '#ffffff' }).jpeg({ quality: 90 }).toBuffer();
    } catch (e) {
      throw new HttpError(400, 'bookPhoto');
    }
  }
  const readIf = (file) => (fs.existsSync(file) ? fs.readFileSync(file) : null);
  /** Everything the renderer needs: answers, the face (AI cartoon if there is one), redrawn pages. */
  const bookData = (design, { withRedraws = true } = {}) => {
    const f = (name) => store.designFile(design.id, name);
    const book = bookFor(design.bookId);
    const redrawn = {};
    if (withRedraws) book.pages.forEach((_, i) => { const r = readIf(f(`redraw-${i}.jpg`)); if (r) redrawn[i] = r; });
    return {
      book,
      answers: design.answers,
      lang: design.lang,
      face: readIf(f('face-cartoon.jpg')) || readIf(f('face.jpg')),
      photo: readIf(f('face.jpg')), // the colouring book's own cover is painted: it takes the photo, not the line-art cartoon (QA #101)
      faceLine: readIf(f('face-line.png')),
      redrawn,
    };
  };
  /** The AI cartoon face for previews: once per photo, within the daily limits. */
  /** `free`: a boy/girl switch, drawn again in the other style, not counted against the parent's four a day (Management, 30 Nov). */
  async function makeCartoon(design, ip, { free = false } = {}) {
    const book = bookFor(design.bookId);
    const gender = design.answers && design.answers.gender === 'girl' ? 'girl' : 'boy';
    const photo = readIf(store.designFile(design.id, 'face.jpg'));
    const drop = async (status, reason) => {
      fs.rmSync(store.designFile(design.id, 'face-cartoon.jpg'), { force: true });
      design.cartoon = { status, reason, at: new Date().toISOString() };
      if (book.kind === 'coloring' && photo) store.writeDesignFile(design.id, 'face-line.png', await books.lineArt(photo));
    };
    if (!design.aiConsent || !cartoon.enabled()) return drop('off');
    // The same photo drawn in the last day (a save cancelled and pressed again, the same photo added twice): its
    // drawing is used again. It was a second paid image, and another of the parent's four for the day (QA #101).
    const photoKey = `${book.kind === 'coloring' ? 'c' : 's'}:${gender === 'girl' ? 'g:' : ''}${crypto.createHash('sha256').update(photo || '').digest('hex')}`;
    const was = (store.db.cartoonCache || {})[photoKey];
    const again = was && Date.now() - Date.parse(was.at) < 24 * 3600e3 ? readIf(store.designFile(was.designId, 'face-cartoon.jpg')) : null;
    if (again) {
      store.writeDesignFile(design.id, 'face-cartoon.jpg', again);
      if (book.kind === 'coloring') store.writeDesignFile(design.id, 'face-line.png', await books.lineArt(again));
      design.cartoon = { status: 'ready', gender, at: new Date().toISOString() };
      return;
    }
    if ((!free && limiter.hit(`cartoon:${ip}`, LIMITS.cartoon)) || limiter.hit('cartoonAll:*', LIMITS.cartoonAll)) return drop('limit');
    if (!takeShopBudget('cartoon', LIMITS.cartoonAll[0].max)) return drop('limit'); // shared by every copy of the app
    try {
      const face = await cartoon.cartoonFace(photo, fs.readFileSync(cartoon.styleRef(book.kind, gender)), book.kind);
      store.writeDesignFile(design.id, 'face-cartoon.jpg', face);
      if (book.kind === 'coloring') store.writeDesignFile(design.id, 'face-line.png', await books.lineArt(face));
      design.cartoon = { status: 'ready', gender, at: new Date().toISOString() };
      store.mutate((db) => {
        db.cartoonCache ||= {};
        db.cartoonCache[photoKey] = { designId: design.id, at: design.cartoon.at };
        // (A day's worth at most: the oldest go.)
        const all = Object.entries(db.cartoonCache).sort((x, y) => (x[1].at < y[1].at ? -1 : 1));
        for (const [k] of all.slice(0, Math.max(0, all.length - 400))) delete db.cartoonCache[k];
        for (const [k, v] of all) if (Date.now() - Date.parse(v.at) > 24 * 3600e3) delete db.cartoonCache[k];
      });
    } catch (e) {
      console.warn('[cartoon] face failed:', e.reason || '', e.message);
      await drop('failed', e.reason || 'failed');
    }
  }
  /**
   * The cover painted by the AI with the child in it, for the preview (the same as after an
   * order, which then skips it): a pasted face is what customers judge the book by first.
   * The real photo is the likeness; within the shop's daily drawing budget.
   */
  async function redrawCover(design, ip) {
    const book = bookFor(design.bookId);
    const i = book.pages.findIndex((p) => p.type === 'cover' && p.face);
    if (i < 0 || !design.aiConsent || !cartoon.enabled()) return;
    const file = store.designFile(design.id, `redraw-${i}.jpg`);
    const photo = readIf(store.designFile(design.id, 'face.jpg'));
    if (fs.existsSync(file) || !photo) return;
    // A paid image like the cartoon face, and it had no limit per visitor: 15 saves painted 15 covers, also after
    // «وصلت لحد معاينات الكرتون النهارده» (QA #100). As many covers a day as cartoon faces, and none once the faces'
    // allowance is used up (the book then shows the photo's own face, as it does without the AI).
    if (design.cartoon && design.cartoon.status === 'limit') return;
    if (limiter.hit(`cover:${ip}`, LIMITS.cover)) return;
    // Previews take a third of the day's pages at most: the rest is kept for books that were ordered (one visitor's
    // previews used the whole day's budget, and a paid book stopped at «اتوقف (حد اليوم)»).
    if (!takeShopBudget('redrawPreview', Math.max(1, Math.floor(LIMITS.redrawAll[0].max / 3)))) return;
    if (limiter.hit('redrawAll:*', LIMITS.redrawAll) || !takeShopBudget('redraw', LIMITS.redrawAll[0].max)) return;
    try {
      const data = { ...bookData(design, { withRedraws: false }), face: photo };
      const input = await (await books.renderPage(data, i, 1024, { noText: true })).jpeg({ quality: 90 }).toBuffer();
      // (The cover in its own colours, checked: it went out with the black-and-white page's prompt. QA #101.)
      const img = await cartoon.redrawCover(input, photo, book.kind);
      store.writeDesignFile(design.id, `redraw-${i}.jpg`, await sharp()(img).resize(2048, 2048, { fit: 'cover' }).jpeg({ quality: 93 }).toBuffer());
    } catch (e) {
      console.warn('[redraw] preview cover failed:', e.reason || '', e.message);
    }
  }
  // Saves of one book run one after the other: a failed save restores the book as it was before
  // *it* started, which must not undo a save that finished in between (two tabs, a retry).
  const bookSaves = new Map();
  // Across copies of the app sharing the data folder, saves of one book also take turns: a lock file in the book's
  // folder while one runs (QA 26 Nov: two copies saving at once left one tab's name with the other tab's photo).
  // A copy that crashed mid-save leaves it behind: older than BOOK_LOCK_STALE, it no longer counts.
  const BOOK_LOCK = '.saving.lock';
  const BOOK_LOCK_STALE = 5 * 60e3;
  const bookLocked = (id) => {
    try {
      return Date.now() - fs.statSync(store.designFile(id, BOOK_LOCK)).mtimeMs < BOOK_LOCK_STALE;
    } catch (e) {
      return false;
    }
  };
  async function takeBookLock(id, waitMs = 90e3) {
    const start = Date.now();
    for (;;) {
      try {
        fs.writeFileSync(store.designFile(id, BOOK_LOCK), String(process.pid), { flag: 'wx' });
        return;
      } catch (e) {
        if (e.code !== 'EEXIST') throw e;
        if (!bookLocked(id)) {
          fs.rmSync(store.designFile(id, BOOK_LOCK), { force: true });
          continue;
        }
        if (Date.now() - start > waitMs) throw new HttpError(409, 'bookSaving');
        await new Promise((r) => setTimeout(r, 200));
      }
    }
  }
  async function saveBook(design, body, ip, uiLang = 'en') {
    const prev = bookSaves.get(design.id) || Promise.resolve();
    const run = prev.catch(() => {}).then(async () => {
      await takeBookLock(design.id);
      try {
        // What another copy saved (or ordered) while this one waited: this save starts from it.
        store.sync();
        if (design.orderId) throw new HttpError(409, 'designOrdered');
        return await saveBookAtomic(design, body, ip, uiLang);
      } finally {
        fs.rmSync(store.designFile(design.id, BOOK_LOCK), { force: true });
      }
    });
    bookSaves.set(design.id, run);
    try {
      return await run;
    } finally {
      if (bookSaves.get(design.id) === run) bookSaves.delete(design.id);
    }
  }
  async function saveBookAtomic(design, body, ip, uiLang) {
    // All or nothing: if anything fails (a page that can't be drawn, a bad photo),
    // the book stays exactly as it was, so a half-saved book can't be ordered.
    const before = JSON.parse(JSON.stringify(design));
    // The photo, its line drawing (colouring books), the AI-redrawn pages and the preview as they are:
    // a save that fails half way puts all of them back, so the book never prints a face the customer
    // didn't approve (QA 25 Nov: only the photo came back, the line drawing stayed the new one).
    const KEPT = (f) => f === 'face.jpg' || f === 'face-line.png' || f === 'face-cartoon.jpg' || f === 'book-preview.png' || /^redraw-\d+\.jpg$/.test(f);
    let names = [];
    try { names = fs.readdirSync(store.designDir(design.id)).filter(KEPT); } catch (e) { names = []; }
    const saved = new Map(names.map((f) => [f, fs.readFileSync(store.designFile(design.id, f))]));
    try {
      await saveBookNow(design, body, ip, uiLang);
    } catch (e) {
      // Ordered while this save was running: the book stays ordered (never put back to "not ordered").
      const fresh = store.getDesign(design.id);
      const orderId = design.orderId || (fresh && fresh.orderId) || null;
      for (const k of Object.keys(design)) delete design[k];
      Object.assign(design, before);
      if (orderId) design.orderId = orderId;
      try {
        for (const f of fs.readdirSync(store.designDir(design.id))) if (KEPT(f) && !saved.has(f)) fs.rmSync(store.designFile(design.id, f), { force: true });
      } catch (err) { /* no folder */ }
      for (const [f, buf] of saved) store.writeDesignFile(design.id, f, buf);
      store.save();
      throw e;
    }
  }
  async function saveBookNow(design, body, ip, uiLang = 'en') {
    const { answers, face, size, aiConsent } = body && typeof body === 'object' ? body : {};
    const book = bookFor(design.bookId);
    const product = bookProduct(book);
    // AI-redrawn pages show this child: a new photo or boy/girl makes them out of date (names and
    // other words are drawn on top of the picture afterwards, so they don't).
    const genderBefore = design.answers ? design.answers.gender : undefined;
    let answersChanged = false;
    try {
      design.answers = books.cleanAnswers(book, answers);
      answersChanged = (design.answers ? design.answers.gender : undefined) !== genderBefore;
    } catch (e) {
      if (e.message === 'bookMissing') throw new HttpError(400, 'fieldRequired', { field: e.field });
      if (e.message === 'bookLatin') throw new HttpError(400, 'bookLatin', { field: e.field });
      if (e.message === 'bookBadDate') throw new HttpError(400, 'bookBadDate', { field: e.field });
      throw e;
    }
    design.lang = 'en'; // books are printed in English
    // A cover (size) that is sold out or off (admin → Products) can't be chosen; with none asked for, the first one
    // that can (QA 26 Nov: a sold-out hardcover was still saved and ordered).
    const asked = product.sizes.find((z) => z.id === size);
    if (asked && catalog.unavailable(product, { sizeId: asked.id }) === 'sizeUnavailable') {
      // (The book's name in the page's language: the body's `lang` is the book's print language, always English.)
      throw new HttpError(409, 'bookCoverUnavailable', { name: product.name[uiLang] || product.name.en });
    }
    const sizeDef = asked || product.sizes.find((z) => !catalog.unavailable(product, { sizeId: z.id })) || product.sizes[0];
    design.size = { id: sizeDef.id, label: sizeDef.label };
    design.price = priceFor(product, sizeDef.id, 1);
    const consent = aiConsent === true;
    const consentChanged = consent !== Boolean(design.aiConsent);
    design.aiConsent = consent;
    if (face) {
      const jpg = await readFace(face);
      store.writeDesignFile(design.id, 'face.jpg', jpg);
      if (book.kind === 'coloring') store.writeDesignFile(design.id, 'face-line.png', await books.lineArt(jpg));
    }
    if (!fs.existsSync(store.designFile(design.id, 'face.jpg'))) throw new HttpError(400, 'bookPhoto');
    if (face || answersChanged || (consentChanged && !consent)) {
      for (const f of fs.readdirSync(store.designDir(design.id))) if (/^redraw-\d+\.jpg$/.test(f)) fs.rmSync(store.designFile(design.id, f), { force: true });
    }
    // New photo, or the AI choice changed: make (or drop) the cartoon face.
    // With the AI, the cover is painted right away (the other pages after the order), at the same time as the cartoon face.
    // (Boy switched to girl or back, with a cartoon already drawn: drawn again in the other book's style, free of the
    // parent's four a day. Management, 30 Nov, #101.)
    const otherStyle = !face && !consentChanged && consent && cartoon.enabled() && answersChanged && genderBefore !== undefined
      && design.cartoon && design.cartoon.status === 'ready' && (design.cartoon.gender || 'boy') !== (design.answers.gender === 'girl' ? 'girl' : 'boy');
    await Promise.all([
      otherStyle ? makeCartoon(design, ip, { free: true })
        : face || consentChanged || (consent && cartoon.enabled() && !(design.cartoon && design.cartoon.status === 'ready')) ? makeCartoon(design, ip) : null,
      redrawCover(design, ip),
    ]);
    if (design.orderId) throw new HttpError(409, 'designOrdered');
    fs.rmSync(store.designFile(design.id, 'book-print.pdf'), { force: true });
        fs.rmSync(store.designFile(design.id, 'book-cover.pdf'), { force: true });
    fs.rmSync(store.designFile(design.id, 'book-preview.pdf'), { force: true });
    store.writeDesignFile(design.id, 'book-preview.png', await (await books.renderPage(bookData(design), 0, 600)).png().toBuffer());
    // Ordered while this save was running (here or on another copy of the app): the customer approved the book as it
    // was, which is what prints. Checked under the data lock with the latest data, and the new version saved in the
    // same step, so an order taken in between is never missed (QA 26 Nov); the save is then undone.
    store.mutate((db) => {
      const cur = db.designs[design.id];
      if (design.orderId || (cur && cur.orderId)) throw new HttpError(409, 'designOrdered');
      design.version = (design.version || 0) + 1;
    });
  }
  /**
   * Why the cartoon wasn't drawn, for the page's words (it said "try another clear photo" for everything: QA #101):
   * 'later' when it is on our side (the service is busy, its key is refused, it failed or timed out: the same photo
   * can be tried again in a while), 'photo' when the service answered and gave no picture for this photo.
   */
  const cartoonWhy = (design) => {
    const c = design.cartoon;
    if (!c || c.status !== 'failed') return {};
    return { cartoonWhy: ['busy', 'key', 'failed', 'off'].includes(c.reason) ? 'later' : 'photo' };
  };
  // #203 (SEC): a book's page images show the child (face, name, birthday, parents, city), so they need what the book's
  // data needs: the edit token, the order's key, the proof link or a sign-in. An <img> can't send a header, so the
  // links given to those people carry a signature good for this day and the next (`e` = the day, `s` = the signature),
  // tied to the design's version; a link copied out of the page stops working after that.
  const pageDay = () => Math.floor(Date.now() / 864e5);
  const pagesSig = (d, day) => crypto.createHmac('sha256', auth.linkKey).update(`book-pages.${d.id}.${d.version || 0}.${day}`).digest('base64url').slice(0, 22);
  const pagesQuery = (d) => { const day = pageDay() + 1; return `e=${day}&s=${pagesSig(d, day)}`; };
  /** A kids' book's cover address, signed for today and tomorrow like its pages (QA #203). */
  const bookCoverUrl = (d) => `/files/designs/${d.id}/book-preview.png?v=${d.version || 0}&${pagesQuery(d)}`;
  /** The signer the module's order views take (sidePreview): a book item's cover, by its design id. */
  const coverLink = (designId) => { const d = store.getDesign(designId); return d && d.kind === 'book' ? bookCoverUrl(d) : null; };
  /** True for a request carrying today's or tomorrow's signature of this book (its pages and its cover, QA #203). */
  const bookSigned = (req, d) => { const day = Number(req.query.e); return Number.isInteger(day) && day >= pageDay() && day <= pageDay() + 1 && typeof req.query.s === 'string' && sameSecret(req.query.s, pagesSig(d, day)); };
  function bookOpenFor(req, d) {
    if (d.uploadTokenHash && sameSecret(sha(String(req.get('x-edit-token') || '')), d.uploadTokenHash)) return true;
    const tok = security.bearer(req);
    if (tok && (auth.verify(tok) || auth.verifyStaff(tok, staffList()))) return true;
    const order = d.orderId && store.getOrder(d.orderId);
    if (order && order.linkKey && orderOpenFor(req, order)) return true;
    const rt = String(req.get('x-revise-token') || '');
    if (order && rt && order.items.some((it) => it.designId === d.id && it.reviseToken && sameSecret(rt, it.reviseToken))) return true;
    return false;
  }
  const bookResponse = (design, token) => {
    const { uploadTokenHash, answers, ...pub } = design; // eslint-disable-line no-unused-vars
    return { ...pub, ...(token ? { editToken: token } : {}), cartoon: design.cartoon ? design.cartoon.status : 'off', ...cartoonWhy(design), pages: bookFor(design.bookId).pages.length, pagesKey: pagesQuery(design), previewUrl: bookCoverUrl(design) };
  };

  app.post('/api/books/:id/designs', (req, res, next) => {
    rateLimit(req, 'designs');
    rateLimit(req, 'designsAll', '*');
    next();
  }, express.json({ limit: '10mb' }), async (req, res, next) => {
    try {
      const book = bookFor(req.params.id);
      if (!book) throw new HttpError(404, 'notFound');
      const product = bookProduct(book);
      // Paused or no longer sold (admin → Products).
      const why = catalog.unavailable(product);
      if (why) throw new HttpError(409, why, { name: product.name[langOf(req)] || product.name.en });
      const token = crypto.randomBytes(24).toString('hex');
      const side = product.sides[0];
      const px = books.PRINT_PX;
      const design = {
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        kind: 'book',
        bookId: book.id,
        status: 'uploading',
        uploadTokenHash: sha(token),
        productId: product.id,
        productName: product.name,
        process: 'paper',
        color: { id: product.colors[0].id, name: product.colors[0].name, hex: product.colors[0].hex },
        size: { id: product.sizes[0].id, label: product.sizes[0].label },
        sides: [{ id: side.id, name: side.name, widthIn: books.TRIM_IN, heightIn: books.TRIM_IN, bleedIn: books.BLEED_IN, widthPx: px, heightPx: px, dpi: 300 }],
        price: product.basePrice,
        currency: CURRENCY,
        orderId: null,
      };
      store.createDesign(design, {});
      try {
        await saveBook(design, req.body || {}, req.ip, langOf(req));
      } catch (e) {
        fs.rmSync(store.designDir(design.id), { recursive: true, force: true });
        store.mutate((db) => { delete db.designs[design.id]; });
        throw e;
      }
      design.status = 'ready';
      store.save();
      res.status(201).json(bookResponse(design, token));
    } catch (e) {
      next(e);
    }
  });
  const editableBook = (req) => {
    const design = UUID_RE.test(req.params.id) && store.getDesign(req.params.id);
    if (!design || design.kind !== 'book') throw new HttpError(404, 'designNotFound');
    if (design.orderId || design.uploadTokenHash !== sha(req.get('x-edit-token') || '')) throw new HttpError(403, 'notFound');
    return design;
  };
  app.put('/api/books/designs/:id', (req, res, next) => {
    // (Each save redraws pages: limited like making a book.)
    rateLimit(req, 'bookSaves');
    next();
  }, express.json({ limit: '10mb' }), async (req, res, next) => {
    try {
      const design = editableBook(req);
      await saveBook(design, req.body || {}, req.ip, langOf(req));
      res.json(bookResponse(design));
    } catch (e) {
      next(e);
    }
  });
  // Re-open a book from the cart (answers come back; the photo stays on the server).
  app.get('/api/books/designs/:id', (req, res) => {
    const design = editableBook(req);
    res.set('Cache-Control', 'no-store');
    res.json({ ...bookResponse(design), answers: design.answers, lang: design.lang });
  });
  // Page previews (the child's photo is in them, so they are never cached by shared caches).
  const pageCache = new Map();
  app.get('/api/books/designs/:id/pages/:n.jpg', async (req, res, next) => {
    try {
      const design = UUID_RE.test(req.params.id) && store.getDesign(req.params.id);
      if (!design || design.kind !== 'book' || design.photoRemoved) throw new HttpError(404, 'notFound');
      if (!bookSigned(req, design) && !bookOpenFor(req, design)) throw new HttpError(404, 'notFound');
      const book = bookFor(design.bookId);
      const n = Number(req.params.n);
      if (!Number.isInteger(n) || n < 0 || n >= book.pages.length) throw new HttpError(404, 'notFound');
      const key = `${design.id}|${design.version}|${n}`;
      if (!pageCache.has(key)) {
        if (pageCache.size > 120) pageCache.delete(pageCache.keys().next().value);
        pageCache.set(key, books.pageJpeg(bookData(design), n, 720).catch((e) => { pageCache.delete(key); throw e; }));
      }
      res.set('Cache-Control', 'private, max-age=600, no-transform');
      res.type('jpeg').send(await pageCache.get(key));
    } catch (e) {
      next(e);
    }
  });

  // ---------- AI page redraws for ordered books ----------
  // Runs one page at a time in the background; progress is kept on the order
  // item (admin sees it) and survives restarts. A page that fails twice keeps
  // the preview version, so a book can always be printed.
  const redrawQueue = [];
  let redrawBusy = false;
  const REDRAW_STALE = 5 * 60e3; // a claim not renewed for this long: that copy stopped
  function queueRedraw(order, item, { force = false, retry = false } = {}) {
    const design = store.getDesign(item.designId);
    if (!design || design.kind !== 'book' || design.photoRemoved) return false;
    if (!design.aiConsent || !cartoon.enabled()) {
      // Why: the customer didn't agree, or they did but the site's AI drawing is off (no key) — the dashboard says which (QA 26 Nov).
      item.redraw = { status: 'off', reason: design.aiConsent ? 'aiOff' : 'noConsent' };
      store.save();
      return false;
    }
    if (!force && !retry && item.redraw && ['done', 'queued', 'running'].includes(item.redraw.status)) return false;
    const book = bookFor(design.bookId);
    const pages = book.pages.map((p, i) => (p.face ? i : -1)).filter((i) => i >= 0);
    if (force) for (const i of pages) fs.rmSync(store.designFile(design.id, `redraw-${i}.jpg`), { force: true });
    // (retry: the pages already painted stay; only the missing ones are tried again.)
    item.redraw = { status: 'queued', total: pages.length, done: pages.filter((i) => fs.existsSync(store.designFile(design.id, `redraw-${i}.jpg`))).length, failed: [], at: new Date().toISOString() };
    store.save();
    if (!redrawQueue.includes(item.id)) redrawQueue.push(item.id);
    setImmediate(runRedraws);
    return true;
  }
  /**
   * The pages of an order's books: drawn now if nothing is waiting for payment, else marked «مستني الدفع» and started
   * when the payment is confirmed (paidNow). A cancelled order draws nothing.
   */
  function bookRedraws(order) {
    if (!order || order.cancelled) return;
    for (const item of order.items) {
      if (item.kind !== 'book') continue;
      if (!waitsForPayment(order)) { if (!item.redraw || item.redraw.status === 'payment') queueRedraw(order, item); continue; }
      if (item.redraw) continue;
      const design = store.getDesign(item.designId);
      if (!design || !design.aiConsent || !cartoon.enabled()) { queueRedraw(order, item); continue; } // (says why it is off)
      item.redraw = { status: 'payment', at: new Date().toISOString() };
      store.save();
    }
  }
  /** A payment was confirmed: the books' pages that waited for it start (after the change is saved). */
  const paidNow = (orderId) => setImmediate(() => {
    try { store.sync(); bookRedraws(store.getOrder(orderId)); } catch (e) { console.warn('[redraw] after payment', e.message); }
  });
  async function runRedraws() {
    if (redrawBusy) return;
    redrawBusy = true;
    try {
      while (redrawQueue.length) {
        store.sync();
        const found = store.findItem(redrawQueue[0]);
        if (!found) { redrawQueue.shift(); continue; }
        const { item } = found;
        const design = store.getDesign(item.designId);
        const book = design && bookFor(design.bookId);
        if (!book || design.photoRemoved) { redrawQueue.shift(); continue; }
        // Claim the book under the lock: another copy may be drawing it (it renews its claim every
        // page; a claim not renewed for a few minutes belongs to a copy that stopped).
        const mine = store.mutate(() => {
          const r = item.redraw;
          if (!r || r.status === 'done' || r.status === 'off' || r.status === 'failed') return false;
          if (r.claim && r.claim.pid !== process.pid && Date.now() - r.claim.at < REDRAW_STALE) return false;
          r.status = 'running';
          r.claim = { pid: process.pid, at: Date.now() };
          return true;
        });
        if (!mine) { redrawQueue.shift(); continue; }
        const pass = item.redraw;
        const pages = book.pages.map((p, i) => (p.face ? i : -1)).filter((i) => i >= 0);
        let waited = false;
        for (const i of pages) {
          const file = store.designFile(design.id, `redraw-${i}.jpg`);
          if (fs.existsSync(file) || item.redraw.failed.includes(i)) continue;
          // Shop-wide daily budget: wait for it to free up instead of failing.
          // Also the budget shared by every copy of the app: if it is used up, wait an hour.
          const wait = limiter.hit('redrawAll:*', LIMITS.redrawAll) || (takeShopBudget('redraw', LIMITS.redrawAll[0].max) ? 0 : 3600);
          if (wait) {
            item.redraw.status = 'waiting';
            store.save();
            await new Promise((r) => setTimeout(r, Math.min(wait, 3600) * 1000).unref());
            waited = true;
            break;
          }
          // The cover: its own prompt, painted from the photo. A colouring page: cleaned to black on white and checked;
          // one that still has grey or colour stays the preview page and is listed as such (QA #101).
          const isCover = book.pages[i].type === 'cover';
          const lineArtPage = book.kind === 'coloring' && !isCover;
          const coverPhoto = isCover ? readIf(store.designFile(design.id, 'face.jpg')) : null;
          const data = { ...bookData(design, { withRedraws: false }), ...(coverPhoto ? { face: coverPhoto } : {}) };
          const input = await (await books.renderPage(data, i, 1024, { noText: true })).jpeg({ quality: 90 }).toBuffer();
          let ok = false;
          for (let attempt = 0; attempt < 2 && !ok; attempt++) {
            try {
              let img = isCover ? await cartoon.redrawCover(input, data.face, book.kind) : await cartoon.redrawPage(input, data.face, book.kind);
              if (lineArtPage) {
                img = await books.cleanLineArt(img);
                const report = await books.lineArtReport(img);
                if (!report.ok) throw Object.assign(new Error(`not line art (${report.why}): grey ${report.grey}, colour ${report.colour}, grey lines ${report.greyLines}`), { reason: 'notLineArt' });
              }
              store.writeDesignFile(design.id, `redraw-${i}.jpg`, await sharp()(img).resize(2048, 2048, { fit: 'cover' }).jpeg({ quality: 93 }).toBuffer());
              ok = true;
            } catch (e) {
              console.warn(`[redraw] ${design.id} page ${i} attempt ${attempt + 1}:`, e.reason || '', e.message);
              // (A picture that came back and was refused by our check was paid for: not asked for a second time.)
              if (e.reason === 'off' || e.reason === 'key' || e.reason === 'badCover' || e.reason === 'notLineArt') break;
            }
          }
          if (!ok) item.redraw.failed.push(i);
          else item.redraw.drawn = (item.redraw.drawn || 0) + 1; // (painted by this redraw: the preview's cover isn't)
          item.redraw.claim = { pid: process.pid, at: Date.now() };
          item.redraw.done = pages.filter((p) => fs.existsSync(store.designFile(design.id, `redraw-${p}.jpg`))).length;
          fs.rmSync(store.designFile(design.id, 'book-print.pdf'), { force: true });
        fs.rmSync(store.designFile(design.id, 'book-cover.pdf'), { force: true });
          fs.rmSync(store.designFile(design.id, 'book-preview.pdf'), { force: true });
          store.save();
        }
        if (waited) continue;
        // (The preview first, the status last: the book said "done" while its preview was still being made, and a
        // "draw again" pressed in that moment was dropped from the queue with this pass. QA #100.)
        const preview = await (await books.renderPage(bookData(design), 0, 600)).png().toBuffer();
        if (item.redraw !== pass) continue; // (queued again meanwhile: drawn from the start, not dropped)
        store.writeDesignFile(design.id, 'book-preview.png', preview);
        // Nothing painted by this redraw (the key refused, the service down): "failed", even with the preview's cover
        // there. It read «خلص (١ من ١٢ صفحة)», and the customer was sent a "new proof" in which nothing had changed
        // (QA #101).
        const drawn = item.redraw.drawn || 0;
        item.redraw.status = item.redraw.done && (drawn || !item.redraw.failed.length) ? 'done' : 'failed';
        delete item.redraw.claim;
        item.redraw.finishedAt = new Date().toISOString();
        if (drawn) design.version = (design.version || 0) + 1; // (the book the customer approved is unchanged otherwise)
        // The pages changed after the customer approved them: they approve the redrawn book before it is printed.
        if (item.approval && drawn && !['printing', 'printed', 'shipped'].includes(item.status)) {
          item.status = 'awaiting_approval';
          item.history.push({ status: item.status, at: new Date().toISOString() });
          newProofLink(item);
          const ord = store.getOrder(design.orderId);
          if (ord) tellCustomer(ord, item, 'proof', '', { get: () => '', protocol: 'https' });
        }
        store.save();
        console.log(`[redraw] ${design.id}: ${item.redraw.done}/${item.redraw.total} pages redrawn${item.redraw.failed.length ? `, ${item.redraw.failed.length} kept as preview` : ''}`);
        redrawQueue.shift();
      }
    } catch (e) {
      console.error('[redraw]', e);
    } finally {
      redrawBusy = false;
    }
  }
  // Pick up books that are waiting or half-done (after a restart, or left by a copy that stopped), now and every 2 minutes.
  const scanRedraws = () => {
    store.sync();
    for (const order of store.listOrders()) {
      for (const item of order.items) {
        const r = item.redraw;
        if (item.kind === 'book' && r && r.status === 'payment' && !waitsForPayment(order) && !order.cancelled) { queueRedraw(order, item); continue; }
        if (item.kind !== 'book' || !r || !['queued', 'running', 'waiting'].includes(r.status) || redrawQueue.includes(item.id)) continue;
        if (r.claim && r.claim.pid !== process.pid && Date.now() - r.claim.at < REDRAW_STALE) continue;
        redrawQueue.push(item.id);
      }
    }
    runRedraws();
  };
  // c7: a save refused while another copy holds the data (src/store.js) waits for the next round, never stops the server.
  const scanRedrawsSafely = () => { try { scanRedraws(); } catch (e) { console.warn('[redraw] scan', e.message); } };
  if (cleanupEvery) setInterval(scanRedrawsSafely, 2 * 60e3).unref();
  setTimeout(() => {
    scanRedrawsSafely();
  }, 3000).unref();

  // ---------- Orders ----------
  /** Why a design can't be ordered now (product paused, no longer sold or sold out: admin → Products), or null. */
  const designUnavailable = (d) => {
    if (!d || d.kind === 'gangsheet') return null;
    const product = getProduct(d.productId);
    if (!product) return null;
    // (#340: finishes, a pack of 1,000 and more or the black card while switched off.)
    const finishOnly = (list, id) => Boolean(id && (list.find((x) => x.id === id) || {}).finishOnly);
    if (!finishesOn && (finishesMod.finishesOf(d).length || [d.size, ...(d.quantities || []).map((l) => l.size)].some((z) => z && finishOnly(product.sizes, z.id)) || (d.color && finishOnly(product.colors, d.color.id)))) return 'finishOff';
    if (d.kind === 'book') {
      // Its cover (QA 26 Nov): said as a cover, not a size (books have covers. QA 26 Nov, 3 pm).
      const why = catalog.unavailable(product, { sizeId: d.size && d.size.id });
      return why === 'sizeUnavailable' ? 'bookCoverUnavailable' : why;
    }
    if (d.kind === 'photoset') return catalog.unavailable(product, { colorId: d.color && d.color.id });
    // A plain item is only ever a 'blank' design; anything printed on it (made before the check above) can't be ordered.
    if (product.blank && d.kind !== 'blank') return 'productUnavailable';
    const lines = d.quantities && d.quantities.length ? d.quantities : [{ color: d.color, size: d.size }];
    for (const l of lines) {
      const why = catalog.unavailable(product, { colorId: l.color && l.color.id, sizeId: l.size && l.size.id, sideIds: (d.sides || []).map((sd) => sd.id).filter((id) => id !== EMB) });
      if (why) return why;
    }
    return null;
  };
  /**
   * Wraps ordered with "stick it on for me" (option apply) need a plain glass of their size in the same order, one
   * glass per wrap (QA 28 Nov: +40 paid for sticking a wrap on a glass that wasn't there, or didn't fit).
   * Returns Map designId -> the glass product, for each wrap that has none left, in the order given.
   */
  const wrapsWithoutGlass = (designs) => {
    const have = new Map();
    for (const d of designs) if (d && d.kind === 'blank') have.set(d.productId, (have.get(d.productId) || 0) + (d.copies || 1));
    const short = new Map();
    for (const d of designs) {
      if (!d || d.kind === 'blank' || !d.options || !d.options.apply || d.options.apply.id !== 'apply') continue;
      const p = getProduct(d.productId);
      const glass = p && p.pair && getProduct(p.pair);
      if (!glass || !glass.blank) continue;
      const n = copiesOf(d);
      const left = have.get(glass.id) || 0;
      have.set(glass.id, Math.max(0, left - n));
      if (left < n) short.set(d.id, glass);
    }
    return short;
  };
  /** Pieces of a design that come out of the product's counted stock. */
  /**
   * What a design takes from counted stock: [{ pid, combo, n }] (combo "colorId|sizeId" when the
   * product counts per colour and size, null for one count for the whole product).
   */
  const stockNeeds = (d) => {
    if (!d || d.kind === 'photoset' || d.kind === 'gangsheet') return [];
    const p = getProduct(d.productId);
    if (!p) return [];
    const lines = d.quantities && d.quantities.length
      ? d.quantities.map((l) => ({ c: l.color && l.color.id, s: l.size && l.size.id, n: l.qty }))
      : [{ c: d.color && d.color.id, s: d.size && d.size.id, n: copiesOf(d) }];
    if (p.variantStock) return lines.filter((l) => catalog.comboLeft(p, l.c, l.s) != null).map((l) => ({ pid: p.id, combo: `${l.c}|${l.s}`, n: l.n }));
    if (typeof p.stock === 'number') return [{ pid: p.id, combo: null, n: lines.reduce((a, l) => a + l.n, 0) }];
    return [];
  };
  /** Several designs' needs added up per product (and colour / size): Map key -> { pid, combo, n }. */
  const addNeeds = (designs) => {
    const m = new Map();
    for (const d of designs) {
      for (const x of stockNeeds(d)) {
        const k = `${x.pid}#${x.combo || ''}`;
        if (m.has(k)) m.get(k).n += x.n;
        else m.set(k, { ...x });
      }
    }
    return m;
  };
  /** How many are left now (from the product as laid over, or a saved edit). */
  const leftOf = (holder, combo) => (combo ? (holder.variantStock || {})[combo] : holder.stock);
  /**
   * A cancelled order's pieces go back on the shelf (QA #50): those not made yet, and the made ones too when Management
   * says they can be sold again. Called under the store's lock; what went back is kept on the cancel, so "Bring the
   * order back" takes exactly that again.
   */
  function stockBack(db, o, { made = false } = {}) {
    const designs = o.items.filter((it) => it.status !== 'shipped' && (made || it.status !== 'printed')).map((it) => db.designs && db.designs[it.designId]).filter(Boolean);
    const back = [];
    for (const x of addNeeds(designs).values()) {
      const e = db.catalog && db.catalog.products && db.catalog.products[x.pid];
      if (!e || typeof leftOf(e, x.combo) !== 'number' || !(x.n > 0)) continue;
      if (x.combo) e.variantStock[x.combo] += x.n;
      else e.stock += x.n;
      e.stockAt = new Date().toISOString();
      back.push({ pid: x.pid, combo: x.combo || null, n: x.n });
    }
    return back;
  }
  /** …and taken again when the order is brought back, refused when they have been sold meanwhile. */
  function stockRetake(db, list, req) {
    const counted = (list || []).map((x) => ({ ...x, e: db.catalog && db.catalog.products && db.catalog.products[x.pid] })).filter((x) => x.e && typeof leftOf(x.e, x.combo) === 'number');
    for (const x of counted) if (leftOf(x.e, x.combo) < x.n) throw new HttpError(409, 'notEnoughStock', { name: stockName(x.pid, x.combo, langOf(req)), left: leftOf(x.e, x.combo) });
    for (const x of counted) {
      if (x.combo) x.e.variantStock[x.combo] -= x.n;
      else x.e.stock -= x.n;
      x.e.stockAt = new Date().toISOString();
    }
  }
  /** "Classic T-Shirt (Black · XL)" for a stock message. */
  const stockName = (pid, combo, lang) => {
    const p = getProduct(pid);
    const name = p ? p.name[lang] || p.name.en : pid;
    if (!combo || !p) return name;
    const [c, s] = combo.split('|');
    const col = p.colors.find((x) => x.id === c);
    const size = p.sizes.find((x) => x.id === s);
    // (In Arabic: the shop's digits and comma, "مج سيراميك (أبيض، ٣٢٥ مل)", as the pages show it. QA 26 Nov.)
    const ar = lang === 'ar';
    const parts = [col && (col.name[lang] || col.name.en), size && (size.label[lang] || size.label.en)].filter(Boolean).map((x) => (ar ? i18n.arabicDigits(x) : x));
    return `${name} (${parts.join(ar ? '، ' : ' · ')})`;
  };
  /** What a design costs right now (prices the owner changed apply), or null if it can't be ordered. */
  /**
   * #340: what a design's finishes add (each pass its own line, for the item's total copies), or 0 without any; null when
   * one can't be priced (switched off, or under the minimum: never ordered).
   */
  const packCopiesOf = (product, d) => {
    const of = (id) => { const z = product.sizes.find((x) => x.id === id); return (z && z.copies) || 1; };
    return d.quantities && d.quantities.length ? d.quantities.reduce((n, l) => n + of(l.size && l.size.id) * (Number(l.qty) || 0), 0) : of(d.size && d.size.id);
  };
  const finishLines = (d) => {
    const list = finishesMod.finishesOf(d);
    if (!list.length) return { lines: [], total: 0 };
    if (!finishesOn) return { lines: [], total: null };
    const product = getProduct(d.productId);
    return product ? finishesMod.priceLines(product.id, list, packCopiesOf(product, d)) : { lines: [], total: null };
  };
  const designPrice = (d) => {
    const base = designPriceBase(d);
    if (base == null || !d || d.kind === 'gangsheet' || d.kind === 'blank' || d.kind === 'photoset') return base;
    const f = finishLines(d);
    return f.total == null ? null : round2(base + f.total);
  };
  const designPriceBase = (d) => {
    if (!d || (d.status && d.status !== 'ready') || d.orderId) return null;
    if (d.kind === 'gangsheet') return d.price;
    const product = getProduct(d.productId);
    if (!product) return null;
    // A plain item (a glass sold without printing): its price, with its options, times how many.
    if (d.kind === 'blank') {
      const u = priceFor(product, d.size && d.size.id, 1);
      return u == null ? null : round2((u + optionsPrice(product, d.options, d.size.id) + paperPrice(product, d.color && d.color.id, d.size.id)) * (d.copies || 1));
    }
    if (d.kind === 'photoset') {
      // Each photo: its size's price (prices the owner changed apply) times its copies.
      let sum = 0;
      for (const p of d.photos) {
        const u = priceFor(product, p.size.id, 1);
        if (u == null) return null;
        sum += (u + optionsPrice(product, d.options, p.size.id) + paperPrice(product, d.color && d.color.id, p.size.id)) * p.copies;
      }
      return round2(sum);
    }
    const unit = (sizeId, colorId) => {
      const p = priceFor(product, sizeId, decoratedSides(d));
      return p == null ? null : p + embExtra(product, d, sizeId, colorId);
    };
    // Packs of copies (100 envelopes, 10 menus): each colour's packs of one family never cost more than the cheapest
    // packs that make at least as many copies (owner, 27 Nov: 900 envelopes were 2,450 and 1,000 were 2,100).
    const isPack = (z) => Boolean(z && z.pack && typeof z.copies === 'number' && z.copies > 0);
    const capped = (lines) => {
      const groups = new Map();
      let total = 0;
      for (const l of lines) {
        const z = product.sizes.find((x) => x.id === l.size.id);
        const u = unit(l.size.id, l.color && l.color.id);
        if (u == null) return null;
        if (!isPack(z)) { total += u * l.qty; continue; }
        const k = `${l.color.id}|${z.family || ''}`;
        const g = groups.get(k) || { family: z.family, colorId: l.color && l.color.id, copies: 0, sum: 0 };
        g.copies += z.copies * l.qty;
        g.sum += u * l.qty;
        groups.set(k, g);
      }
      for (const g of groups.values()) {
        const packs = product.sizes.filter((x) => isPack(x) && x.family === g.family && !x.off && finishesMod.offered(x, finishesOn)).map((x) => ({ copies: x.copies, price: unit(x.id, g.colorId) }));
        const cover = coverPrice(packs, g.copies);
        total += cover != null && cover < g.sum ? cover : g.sum;
      }
      return total;
    };
    // Several colours / sizes: each line at its size's price.
    if (d.quantities && d.quantities.length) {
      if (!d.quantities.every((l) => product.colors.some((c) => c.id === l.color.id))) return null;
      // (A name list prints each person's pieces on their own: priced line by line, as before.)
      const sum = d.merge ? d.quantities.reduce((n, l) => n + (unit(l.size.id, l.color && l.color.id) == null ? NaN : unit(l.size.id, l.color && l.color.id) * l.qty), 0) : capped(d.quantities);
      if (Number.isNaN(sum)) return null;
      return sum == null ? null : round2(sum);
    }
    const u = unit(d.size.id);
    // A price of nothing (or less) can't be ordered (a mistake in the shop's prices).
    if (u == null || u < 1) return null;
    // (A name list prints each copy differently: priced per copy as before.)
    const one = d.merge ? null : capped([{ color: d.color || {}, size: d.size, qty: copiesOf(d) }]);
    return round2(one == null ? u * copiesOf(d) : one);
  };
  /** Pieces in a design: one per row of its name list, else the quantities asked for, else one. */
  const copiesOf = (d) => (!d ? 1 : d.kind === 'blank' ? d.copies || 1 : d.kind === 'photoset' ? d.photos.reduce((n, p) => n + p.copies, 0) : d.merge ? d.merge.count : d.quantities ? d.quantities.reduce((n, l) => n + l.qty, 0) : 1);
  /** A size label followed by the chosen options ({ en, ar }). */
  const withOptions = (label, options) => {
    if (!options) return label;
    const names = Object.values(options).map((o) => o.name);
    // (#345: in Arabic the comma joins them: a « · » before «٢٠٢٧» reads as «٠٢٠٢٧».)
    return { en: [label.en, ...names.map((n) => n.en)].join(' · '), ar: [label.ar, ...names.map((n) => n.ar)].join('، ') };
  };
  /**
   * What comes on top of the product price: embroidery, options such as lamination, and a paper that costs more («أسود
   * مطفي» on business cards, #306) (per piece of that size; the paper is the line's own when quantities have several).
   */
  const embExtra = (product, d, sizeId = d.size && d.size.id, colorId = d.color && d.color.id) => (d.method === 'embroidery' && product.embroidery ? product.embroidery.surcharge : 0) + optionsPrice(product, d.options, sizeId) + paperPrice(product, colorId, sizeId);
  // ---------- Customer accounts ----------
  const customerList = () => store.db.customers || [];
  const findCustomer = (id) => customerList().find((x) => x.id === id) || null;
  // Sessions signed out: a fingerprint of the token until it would have expired anyway (a copied
  // cookie stops working at sign-out; the customer's other devices stay signed in).
  const sessionPrint = (tok) => crypto.createHash('sha256').update(String(tok)).digest('base64url').slice(0, 32);
  const currentCustomer = (req) => {
    const tok = customers.tokenFrom(req);
    if (!tok) return null;
    const out = store.db.signedOut;
    if (out && Object.prototype.hasOwnProperty.call(out, sessionPrint(tok))) return null;
    return customers.readSession(auth.customerKey, tok, findCustomer);
  };
  // «التسويق» stage 4: who is signed in on the site (the account page's «ابعتولي عروض وأخبار» switch).
  marketing.useCustomer((req) => currentCustomer(req));
  const isHttps = (req) => String(req.get('x-forwarded-proto') || req.protocol).split(',')[0].trim() === 'https';
  const setSession = (req, res, cust) => res.set('Set-Cookie', customers.cookie(cust ? customers.sessionToken(auth.customerKey, cust) : '', { secure: isHttps(req) }));
  const signedIn = (req) => {
    const me = currentCustomer(req);
    if (!me) throw new HttpError(401, 'acctSignIn');
    return me;
  };
  const providers = () => {
    const cfg = oauth.config(oauthConfig);
    return Object.fromEntries(oauth.NAMES.map((n) => [n, Boolean(cfg[n])]));
  };
  app.get('/api/account', (req, res) => {
    res.set('Cache-Control', 'private, no-store');
    const me = currentCustomer(req);
    res.json({ customer: me ? customers.publicCustomer(me) : null, emailReset: notify.emailReady(), providers: providers() });
  });

  // Sign in (or sign up) with Google / Facebook: /auth/google?next=cart -> provider -> /auth/google/callback.
  const origin = (req) => `${isHttps(req) ? 'https' : 'http'}://${req.get('host')}`;
  const callbackUrl = (req, name) => `${origin(req)}/auth/${name}/callback`;
  const backTo = (next, extra = '') => (next === 'cart' && !extra ? '/cart' : `/account${extra ? `?oauth=${extra}${next === 'cart' ? '&next=cart' : ''}` : ''}`);
  app.get('/auth/:provider', (req, res) => {
    const name = req.params.provider;
    if (!oauth.NAMES.includes(name)) throw new HttpError(404, 'notFound');
    const cfg = oauth.config(oauthConfig)[name];
    const next = req.query.next === 'cart' ? 'cart' : '';
    if (!cfg) return res.redirect(302, backTo(next, 'unavailable'));
    try {
      rateLimit(req, 'oauthStart');
    } catch (e) {
      if (e instanceof HttpError && e.status === 429) return res.redirect(302, backTo(next, 'wait'));
      throw e;
    }
    const state = oauth.newState();
    res.set('Cache-Control', 'no-store');
    res.set('Set-Cookie', oauth.stateCookie(`${state}.${next}`, { secure: isHttps(req) }));
    res.redirect(302, oauth.authUrl(name, cfg, callbackUrl(req, name), state));
  });
  app.get('/auth/:provider/callback', async (req, res, next) => {
    try {
      await oauthCallback(req, res);
    } catch (e) {
      next(e);
    }
  });
  async function oauthCallback(req, res) {
    const name = req.params.provider;
    if (!oauth.NAMES.includes(name)) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'no-store');
    const saved = oauth.readStateCookie(req);
    const next = saved ? saved.next : '';
    const fail = (why) => {
      res.append('Set-Cookie', oauth.stateCookie('', { secure: isHttps(req) }));
      res.redirect(302, backTo(next, why));
    };
    const cfg = oauth.config(oauthConfig)[name];
    if (!cfg) return fail('unavailable');
    if (req.query.error) return fail('cancelled'); // the customer pressed Cancel
    if (!saved || !oauth.sameState(saved.state, req.query.state) || !req.query.code) return fail('failed');
    let prof;
    try {
      prof = await oauth.profile(name, cfg, req.query.code, callbackUrl(req, name), oauthFetch);
    } catch (e) {
      console.warn(`[account] ${name} sign-in failed:`, e.message);
      return fail('failed');
    }
    const key = `${name}Id`;
    const cust = store.mutate((db) => {
      db.customers ||= [];
      // The same provider account; else an account whose email is proven to be
      // the same person's (made with Google/Facebook, or its emailed reset link
      // was used); else a new account. An account that only typed this email
      // (never proven) is not joined, and loses the email: Google/Facebook just
      // proved who owns it.
      let c = db.customers.find((x) => x[key] === prof.id);
      if (!c && prof.email) {
        const same = db.customers.find((x) => x.email === prof.email);
        if (same && same.emailVerified) c = same;
        else if (same) {
          same.email = '';
          same.emailRemovedAt = new Date().toISOString();
        }
      }
      if (c) {
        c[key] = prof.id;
        if (prof.email && c.email === prof.email) c.emailVerified = true;
        return c;
      }
      const fallback = prof.email ? prof.email.split('@')[0] : 'Customer';
      c = {
        id: crypto.randomUUID(),
        // (Without hidden direction marks, as a typed name: "\u202Eevil\u202C" read backwards in the greeting and the
        // dashboard. Tester 2, 26 Nov.)
        name: ((n) => (/[\p{L}\p{N}]/u.test(n.replace(/\u0640/g, '')) ? n : fallback))(String(prof.name || '').replace(/[\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').trim()).replace(/\s+/g, ' ').slice(0, 120).padEnd(2, '.'),
        phone: '',
        email: prof.email,
        ...(prof.email ? { emailVerified: true } : {}),
        [key]: prof.id,
        pv: 1,
        createdAt: new Date().toISOString(),
      };
      db.customers.push(c);
      return c;
    });
    res.set('Set-Cookie', customers.cookie(customers.sessionToken(auth.customerKey, cust), { secure: isHttps(req) }));
    res.append('Set-Cookie', oauth.stateCookie('', { secure: isHttps(req) }));
    // New accounts (no mobile yet) land on the account page to add it; checkout needs it anyway.
    res.redirect(302, next === 'cart' ? '/cart' : `/account${cust.phone ? '' : '?welcome=1'}`);
  }
  app.post('/api/account/signup', express.json({ limit: '10kb' }), asyncRoute(async (req, res) => {
    const { fields, error } = customers.cleanSignup(req.body);
    if (error) throw new HttpError(400, error);
    rateLimit(req, 'accountSignup');
    await checkCaptcha(req);
    const { salt, hash } = customers.hashPassword(fields.password);
    const created = store.mutate((db) => {
      db.customers ||= [];
      if (db.customers.some((x) => x.phone === fields.phone)) throw new HttpError(409, 'acctPhoneTaken');
      if (fields.email && db.customers.some((x) => x.email === fields.email)) throw new HttpError(409, 'acctEmailTaken');
      const cust = { id: crypto.randomUUID(), name: fields.name, phone: fields.phone, email: fields.email, salt, passHash: hash, pv: 1, createdAt: new Date().toISOString() };
      db.customers.push(cust);
      return cust;
    });
    // «التسويق» stage 4: the «ابعتولي عروض وأخبار» box on the sign-up form, when ticked.
    marketing.consentAtSignup(req, created);
    setSession(req, res, created);
    res.status(201).json({ customer: customers.publicCustomer(created) });
  }));
  app.post('/api/account/login', express.json({ limit: '10kb' }), asyncRoute(async (req, res) => {
    const { login, password } = req.body || {};
    // Wrong passwords count toward the limits (per visitor and per account); signing in correctly doesn't.
    limitCheck(req, 'accountLogin');
    await checkCaptcha(req);
    const key = customers.loginKey(login);
    const cust = key && customerList().find((x) => (key.phone ? x.phone === key.phone : x.email === key.email));
    // The per-login lock counts wrong passwords only (signing in correctly never locks the owner out).
    // It is kept for the typed phone / email whether or not there is an account, so a lock doesn't
    // tell anyone that an account exists.
    const who = key ? `l:${key.phone || key.email}` : null;
    if (who) {
      const wait = limiter.check(`accountLoginId:${who}`, LIMITS.accountLoginId);
      if (typeof wait === 'number') throw new HttpError(429, wait > 90 ? 'tooManyWait' : 'tooFast', { min: Math.ceil(wait / 60) });
    }
    // Same answer whether the account exists or not.
    if (!cust) customers.hashPassword(String(password || '')); // same time as a real check
    if (!cust || !customers.checkPassword(cust, password)) {
      limitHit('accountLogin', req.ip);
      if (who) limitHit('accountLoginId', who);
      throw new HttpError(401, 'acctWrong');
    }
    setSession(req, res, cust);
    res.json({ customer: customers.publicCustomer(cust) });
  }));
  app.post('/api/account/logout', (req, res) => {
    // Another site can't sign a customer out (a form posted from elsewhere).
    if (req.get('sec-fetch-site') === 'cross-site') throw new HttpError(403, 'notFound');
    const origin = req.get('origin');
    if (origin && origin !== 'null' && linkBase(req) && origin !== linkBase(req) && !SHOP_HOSTS.some((h) => origin.endsWith('//' + h))) throw new HttpError(403, 'notFound');
    // This session ends on the server too (a copy of the cookie made before stops working).
    const tok = customers.tokenFrom(req);
    if (tok && customers.readSession(auth.customerKey, tok, findCustomer)) {
      const exp = parseInt(String(tok).split('.')[1], 36) * 1000 || Date.now() + 61 * 86400e3;
      store.mutate((db) => {
        const now = Date.now();
        const out = db.signedOut && typeof db.signedOut === 'object' ? db.signedOut : {};
        for (const [k, until] of Object.entries(out)) if (!(until > now)) delete out[k];
        out[sessionPrint(tok)] = exp;
        db.signedOut = out;
      });
    }
    setSession(req, res, null);
    res.json({ ok: true });
  });
  // ---------- Delete my account (owner's decision, 25 Nov; the privacy page and the app stores ask for it) ----------
  // The account and everything kept for it go at once: name, mobile, email, password, address, Google / Facebook
  // links, the cart and the designs saved on the account. Orders already placed stay (delivery and the shop's
  // accounts need them): they become guest orders, still opened from their links. With the password, or (an account
  // with none, made with Google) ticking that they're sure.
  app.post('/api/account/delete', express.json({ limit: '10kb' }), (req, res) => {
    if (req.get('sec-fetch-site') === 'cross-site') throw new HttpError(403, 'notFound');
    const origin = req.get('origin');
    if (origin && origin !== 'null' && linkBase(req) && origin !== linkBase(req) && !SHOP_HOSTS.some((h) => origin.endsWith('//' + h))) throw new HttpError(403, 'notFound');
    const me = signedIn(req);
    limitCheck(req, 'accountLoginId', me.id);
    const b = req.body || {};
    if (me.passHash) {
      if (typeof b.password !== 'string' || !customers.checkPassword(me, b.password)) {
        limitHit('accountLoginId', me.id);
        throw new HttpError(401, 'acctWrongCurrent');
      }
    } else if (b.confirm !== true) throw new HttpError(400, 'acctDeleteConfirm');
    store.mutate((db) => {
      db.customers = (db.customers || []).filter((x) => x.id !== me.id);
      for (const o of db.orders || []) if (o.customerId === me.id) delete o.customerId;
    });
    // «التسويق» stage 4: no more messages; the contact details kept with the account's choices go too.
    marketing.forgetCustomer(me);
    // (Its own folder only: never the folder of all accounts.)
    const own = String(me.id || '').replace(/[^A-Za-z0-9_-]/g, '');
    if (own) fs.rmSync(path.join(store.dataDir, 'accounts', own), { recursive: true, force: true });
    setSession(req, res, null);
    console.log('[account] a customer deleted their account');
    res.json({ ok: true });
  });
  app.put('/api/account', express.json({ limit: '10kb' }), (req, res) => {
    const me = signedIn(req);
    const b = req.body || {};
    // Text fields must be text (an object or a list is refused, not saved as "[object Object]").
    const text = (v) => (v == null ? '' : typeof v === 'string' ? v : (() => { throw new HttpError(400, 'badRequest'); })());
    // (Invisible characters don't count, as at sign-up.)
    const name = text(b.name).replace(/[\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').trim().replace(/\s+/g, ' ').slice(0, 120);
    const email = cleanEmail(text(b.email)).toLowerCase().slice(0, 200);
    // (A letter or a digit, as at sign-up and checkout: "..", "!!!" or Arabic letter marks alone left the greeting
    // blank. Tester 1, 26 Nov.)
    if (name.length < 2 || !/[\p{L}\p{N}]/u.test(name.replace(/\u0640/g, ''))) throw new HttpError(400, 'acctName');
    if (email && !EMAIL_RE.test(email)) throw new HttpError(400, 'badEmail');
    // Mobile number: accounts made with Google/Facebook add it here.
    const phone = b.phone === undefined || b.phone === null || b.phone === '' ? null : normalizeEgyptMobile(b.phone);
    if (b.phone && !phone) throw new HttpError(400, 'badPhone');
    let address = null;
    // An address with every field emptied: the saved one is removed.
    const clearAddress = Boolean(b.address && typeof b.address === 'object' && !text(b.address.address).trim() && !text(b.address.city).trim());
    if (b.address && typeof b.address === 'object' && !clearAddress) {
      const a = b.address;
      address = {
        governorate: typeof a.governorate === 'string' && governorate(a.governorate) ? a.governorate : '',
        city: text(a.city).trim().slice(0, 100),
        address: text(a.address).trim().slice(0, 300),
        notes: text(a.notes).trim().slice(0, 500),
      };
    }
    const updated = store.mutate((db) => {
      const cust = (db.customers || []).find((x) => x.id === me.id);
      if (!cust) throw new HttpError(401, 'acctSignIn');
      if (email && db.customers.some((x) => x.email === email && x.id !== cust.id)) throw new HttpError(409, 'acctEmailTaken');
      if (phone && db.customers.some((x) => x.phone === phone && x.id !== cust.id)) throw new HttpError(409, 'acctPhoneTaken');
      // A changed email is no longer proven.
      if (email !== cust.email) cust.emailVerified = false;
      Object.assign(cust, { name, email });
      if (phone) cust.phone = phone;
      if (address) cust.address = address;
      else if (clearAddress) delete cust.address;
      return cust;
    });
    res.json({ customer: customers.publicCustomer(updated) });
  });
  app.post('/api/account/password', express.json({ limit: '10kb' }), (req, res) => {
    const me = signedIn(req);
    const { current, password } = req.body || {};
    limitCheck(req, 'accountLoginId', me.id);
    if (me.passHash && !customers.checkPassword(me, current)) {
      limitHit('accountLoginId', me.id);
      throw new HttpError(401, 'acctWrongCurrent');
    }
    // (Text only: {"a":1} was saved as "[object Object]". QA 25 Nov.)
    const weak = typeof password !== 'string' ? 'acctPasswordShort' : customers.passwordProblem(password, me);
    if (weak) throw new HttpError(400, weak);
    const { salt, hash } = customers.hashPassword(password);
    const updated = store.mutate((db) => {
      const cust = db.customers.find((x) => x.id === me.id);
      Object.assign(cust, { salt, passHash: hash, pv: (cust.pv || 1) + 1 }); // other devices are signed out
      return cust;
    });
    setSession(req, res, updated);
    res.json({ ok: true });
  });
  app.get('/api/account/orders', (req, res) => {
    const me = signedIn(req);
    res.set('Cache-Control', 'private, no-store');
    res.json({ orders: store.listOrders().filter((o) => o.customerId === me.id).slice().reverse().map(customerOrder) });
  });
  app.post('/api/account/forgot', express.json({ limit: '10kb' }), async (req, res, next) => {
    try {
      rateLimit(req, 'accountForgot');
      // A signed-in customer asking for a link from their account page is already checked.
      if (!currentCustomer(req)) await checkCaptcha(req);
      const key = customers.loginKey((req.body || {}).login);
      const cust = key && customerList().find((x) => (key.phone ? x.phone === key.phone : x.email === key.email));
      const lang = langOf(req);
      // Only by email (a link valid for 1 hour); otherwise the shop helps on WhatsApp.
      const site = linkBase(req);
      if (cust && cust.email && notify.emailReady() && !site) console.warn('[account] reset email not sent: set SITE_URL (request for an unknown host)');
      if (cust && cust.email && notify.emailReady() && site && !limiter.hit(`accountForgotId:${cust.id}`, LIMITS.accountForgotId)) {
        const link = `${site}/account?reset=${encodeURIComponent(customers.resetToken(auth.customerKey, cust))}`;
        const ar = lang === 'ar';
        const subject = ar ? 'إعادة تعيين كلمة المرور · إبداع' : 'Reset your password · ebda3';
        const text = ar ? `اضغط الرابط ده خلال ساعة عشان تختار كلمة مرور جديدة:\n${link}\nلو مش انت اللي طلبت ده، تجاهل الرسالة.` : `Open this link within 1 hour to choose a new password:\n${link}\nIf you didn't ask for this, ignore this email.`;
        notify.emailTo(cust.email, subject, `<p dir="${ar ? 'rtl' : 'ltr'}">${text.replace(/\n/g, '<br>').replace(link, `<a href="${link}">${link}</a>`)}</p>`, text).catch((e) => console.warn('[account] reset email failed:', e.message));
      }
      // The same answer either way, so nobody can find out who has an account.
      res.json({ ok: true, byEmail: notify.emailReady(), whatsapp: notify.shopWhatsApp() || null });
    } catch (e) {
      next(e);
    }
  });
  app.post('/api/account/reset', express.json({ limit: '10kb' }), (req, res) => {
    const { token, password } = req.body || {};
    rateLimit(req, 'accountLogin');
    const link = customers.readReset(auth.customerKey, token, findCustomer);
    if (!link) throw new HttpError(400, 'acctResetExpired');
    const cust = link.customer;
    const weak = typeof password !== 'string' ? 'acctPasswordShort' : customers.passwordProblem(password, cust);
    if (weak) throw new HttpError(400, weak);
    const { salt, hash } = customers.hashPassword(password);
    // An emailed link was opened: the account's email is proven to be theirs.
    const updated = store.mutate((db) => Object.assign(db.customers.find((x) => x.id === cust.id), { salt, passHash: hash, pv: (cust.pv || 1) + 1 }, link.viaEmail && cust.email ? { emailVerified: true } : {}));
    setSession(req, res, updated);
    res.json({ customer: customers.publicCustomer(updated) });
  });

  // ---------- Coupons ----------
  // (The code as saved first; else without its dashes and underscores: "SALE50", "SALE 50" or "SALE–50" typed for
  // SALE-50 was "not valid". Tester 1, 26 Nov.)
  const looseCode = (c) => String(c || '').replace(/[-_\u2010-\u2015\u2212]/g, '');
  const findCoupon = (code) => {
    const n = coupons.normCode(code);
    const all = store.db.coupons || [];
    return all.find((c) => c.code === n) || (looseCode(n).length >= 3 && all.find((c) => looseCode(c.code) === looseCode(n))) || null;
  };
  /**
   * A code already saved, or one that differs from a saved one only by its dashes or underscores, is refused: the cart
   * takes "EID2026" for EID-2026, so EID2026 saved beside it gave a different discount (Tester 2, 26 Nov). A code kept
   * as it was (`was`, two made before this check) can still be edited.
   */
  const couponClash = (list, code, { id = null, was = null } = {}) => {
    if (list.some((c) => c.id !== id && c.code === code)) throw new HttpError(409, 'couponExists');
    if (code === was) return;
    const alike = list.find((c) => c.id !== id && looseCode(c.code) === looseCode(code));
    if (alike) throw new HttpError(409, 'couponAlike', { code: alike.code });
  };
  const couponLine = (design, price) => {
    const product = design && getProduct(design.productId);
    return { productId: design ? design.productId : '', category: product ? product.category : '', price: price || 0 };
  };

  // The cart asks for today's prices before the customer orders.
  // Phones whose coupon use the price check looked at, per visitor and day (a handful: a customer types one).
  const phoneChecks = new Map();
  function phoneCheckAllowed(ip, phone) {
    const day = new Date().toISOString().slice(0, 10);
    let e = phoneChecks.get(ip);
    if (!e || e.day !== day) {
      if (phoneChecks.size > 20000) phoneChecks.clear();
      e = { day, phones: new Set() };
      phoneChecks.set(ip, e);
    }
    if (e.phones.has(phone)) return true;
    if (e.phones.size >= 3) return false;
    e.phones.add(phone);
    return true;
  }
  /** A phone this visitor ordered with (all their details, the order's own checks): its prices may be asked for. A
   *  few a day past the usual three (tester 1, 26 Nov: no end to them, and the list of phones grew without a cap). */
  function allowPhoneCheck(ip, phone) {
    phoneCheckAllowed(ip, phone);
    const e = phoneChecks.get(ip);
    if (e && e.phones.size < 8) e.phones.add(phone);
  }
  /** Why a real coupon can't be used on a cart as it is now; a change to the cart can make it usable. */
  const CART_COUPON_REASONS = ['couponMinOrder', 'couponNoItems', 'couponNoDiscount', 'couponShipFree', 'couponCostsMore'];
  app.post('/api/cart/quote', express.json({ limit: '20kb' }), (req, res) => {
    // Coupon codes that don't work count per visitor (codes can't be guessed by trying thousands);
    // a working code re-checked on every cart visit doesn't.
    // (Any code the coupon check reads counts as a try: a number too, which it takes since this morning. QA 26 Nov.)
    const tryingCode = coupons.normCode((req.body || {}).couponCode) !== '';
    if (tryingCode) limitCheck(req, 'couponTry');
    const ids = Array.isArray((req.body || {}).designIds) ? req.body.designIds.slice(0, MAX_ITEMS_PER_ORDER) : [];
    const items = ids.map((id) => {
      const d = typeof id === 'string' && UUID_RE.test(id) ? store.getDesign(id) : null;
      // (#340: a design with finishes while they are switched off: said so with «عدّل», not dropped as gone.)
      if (d && !d.orderId && !finishesOn && finishesMod.finishesOf(d).length) return { designId: String(id).slice(0, 40), price: null, gone: false, unavailable: 'finishOff', unavailableText: format('finishOff', {}, langOf(req)) };
      const price = designPrice(d);
      const fin = price === null ? null : finishLines(d);
      // Already ordered (e.g. the answer to the order got lost): the cart can take the customer to it.
      const why = price === null ? null : designUnavailable(d);
      const p = why && getProduct(d.productId);
      // The cart's − / + (one artwork in one colour and size): how many now, and in what steps.
      const count = price === null || why ? null : cartCount(d);
      return { designId: String(id).slice(0, 40), price, gone: price === null, ...(fin && fin.lines.length ? { finishes: fin.lines } : {}), ...(count ? { count } : {}), ...(d && d.orderId ? { ordered: true } : {}), ...(why ? { unavailable: why, unavailableText: format(why, { name: p ? p.name[langOf(req)] || p.name.en : '' }, langOf(req)) } : {}) };
    });
    // A wrap to be stuck on with no glass of its size among these items: said on the wrap (QA 28 Nov).
    const noGlass = wrapsWithoutGlass(items.filter((i) => !i.gone && !i.unavailable).map((i) => store.getDesign(i.designId)));
    for (const i of items) {
      const glass = noGlass.get(i.designId);
      if (!glass) continue;
      i.unavailable = 'wrapNeedsGlass';
      i.unavailableText = format('wrapNeedsGlass', { glass: glass.name[langOf(req)] || glass.name.en }, langOf(req));
    }
    // Counted stock: the cart says so before checkout when it asks for more pieces than are left.
    // In cart order: the pieces that still fit what's left go through; only the items past it are flagged
    // (three shirts with two left: the third one, not all three).
    const taken = new Map();
    for (const i of items) {
      const d = !i.gone && !i.unavailable && store.getDesign(i.designId);
      if (!d) continue;
      const needs = stockNeeds(d);
      const short = needs.find((x) => {
        const left = leftOf(getProduct(x.pid), x.combo);
        return typeof left === 'number' && (taken.get(`${x.pid}#${x.combo || ''}`) || 0) + x.n > left;
      });
      if (short) {
        const left = leftOf(getProduct(short.pid), short.combo);
        const free = Math.max(0, left - (taken.get(`${short.pid}#${short.combo || ''}`) || 0));
        i.unavailable = 'notEnoughStock';
        // Nothing left for this item: the items above it in the cart take the last ones (never "Only 0 left").
        i.unavailableText = free > 0
          ? format('notEnoughStock', { name: stockName(short.pid, short.combo, langOf(req)), left: free }, langOf(req))
          : format('stockInCart', { name: stockName(short.pid, short.combo, langOf(req)) }, langOf(req));
        continue;
      }
      for (const x of needs) taken.set(`${x.pid}#${x.combo || ''}`, (taken.get(`${x.pid}#${x.combo || ''}`) || 0) + x.n);
    }
    // Only what can be ordered counts towards the subtotal, free shipping and coupons: an item the shop
    // can't take right now (paused, stopped, sold out, more than is left) blocks the order until it is
    // removed or saved for later, and is left out of the sums meanwhile.
    const orderable = items.filter((i) => !i.gone && !i.unavailable);
    const subtotal = round2(orderable.reduce((n, i) => n + (i.price || 0), 0));
    const lines = orderable.map((i) => couponLine(store.getDesign(i.designId), i.price));
    const code = coupons.normCode((req.body || {}).couponCode);
    let coupon = null;
    let couponError = null;
    let couponRetry = false;
    if (code) {
      // The phone typed at checkout (when there is one), so a coupon already used by this customer says so here too.
      // A visitor can have a few numbers checked a day, not any number (QA 25 Nov: anyone could learn which phones used
      // a coupon); the signed-in customer's own number always. Ordering checks every phone anyway.
      const typed = typeof (req.body || {}).phone === 'string' ? normalizeEgyptMobile(req.body.phone) : null;
      const me = typed && currentCustomer(req);
      const phone = typed && ((me && normalizeEgyptMobile(me.phone || '') === typed) || phoneCheckAllowed(req.ip, typed)) ? typed : null;
      const found = findCoupon(code);
      const r = coupons.apply(found, { lines, orders: store.listOrders(), ...(phone ? { phone } : {}), shipping: lines.length ? shippingFor(subtotal) : 0, shippingAfter: (d) => (lines.length ? shippingFor(round2(subtotal - d)) : 0) });
      // (The code as the shop keeps it: "SALE50" typed is the coupon SALE-50.)
      if (r.ok) coupon = { code: (found && found.code) || code, discount: r.discount, freeShipping: r.freeShipping };
      else {
        couponError = format(r.reason, r.params || {}, langOf(req));
        // A real code this cart can't use yet (under its minimum, none of its products): the cart keeps it and asks
        // again when the cart changes (QA 28 Nov: after adding pieces the old "needs EGP 300" stayed). Not a wrong try.
        couponRetry = CART_COUPON_REASONS.includes(r.reason);
      }
    }
    // Best value wins (owner, 26 Nov): an automatic coupon that saves more than the typed code (or any, with none
    // typed) is the one applied; a typed code that saves less is told so (not a refusal: it doesn't count as a wrong
    // try, and ordering goes on with the better offer).
    const refused = Boolean(couponError);
    let couponBeaten = false;
    if (lines.length) {
      const typedPhone = typeof (req.body || {}).phone === 'string' ? normalizeEgyptMobile(req.body.phone) : null;
      const me = typedPhone && currentCustomer(req);
      const autoPhone = typedPhone && ((me && normalizeEgyptMobile(me.phone || '') === typedPhone) || phoneCheckAllowed(req.ip, typedPhone)) ? typedPhone : null;
      const ctx = { lines, orders: store.listOrders(), ...(autoPhone ? { phone: autoPhone } : {}), shipping: shippingFor(subtotal), shippingAfter: (d) => shippingFor(round2(subtotal - d)) };
      const pick = coupons.best(store.db.coupons, coupon ? findCoupon(code) : null, coupon ? code : '', ctx);
      if (pick.best && pick.best.auto) {
        if (coupon) {
          couponError = format('couponAutoBetter', { code, offer: pick.best.coupon.code }, langOf(req));
          couponBeaten = true;
        }
        coupon = { code: pick.best.coupon.code, discount: pick.best.result.discount, freeShipping: pick.best.result.freeShipping, auto: true };
      }
    }
    const discount = coupon ? coupon.discount : 0;
    // "Print one sample first" adds about 2 business days to the promised day.
    const delivery = withSampleDays(deliveryFor((req.body || {}).delivery), (req.body || {}).sample === true);
    // Free delivery is judged on what the items cost after the coupon's discount (owner, 29 Nov: #82): items of 1,050
    // with 20% off (840) pay delivery when it is free from 1,000. A free-delivery coupon still makes it free.
    const baseShipping = !lines.length || (coupon && coupon.freeShipping) ? 0 : shippingFor(round2(subtotal - discount));
    // `shipping` includes the express fee; `delivery` says how fast and by which day.
    const shipping = round2(baseShipping + (lines.length ? delivery.fee : 0));
    const deliveryOptions = ['standard', 'express'].map((s) => withSampleDays(deliveryFor(s), (req.body || {}).sample === true));
    if (tryingCode && refused && !couponRetry) limitHit('couponTry', req.ip);
    // The wallet's credit comes off by itself, for a signed-in customer only (owner, 28 Nov: QA #30).
    const qTotal = round2(subtotal - discount + shipping);
    const qCredit = creditFor(req, qTotal);
    res.json({ items, subtotal, discount, coupon, couponError, ...(couponBeaten ? { couponBeaten } : {}), ...(couponRetry && !couponBeaten ? { couponRetry: true } : {}), shipping, baseShipping, delivery, deliveryOptions, total: qTotal, ...(qCredit ? { credit: qCredit, toPay: round2(qTotal - qCredit) } : {}), freeShippingOver: deliveryPrices().freeOver, shippingFlat: deliveryPrices().flat });
  });

  /** A sample printed and checked first: the expected day moves 2 business days later. */
  const withSampleDays = (d, sample, at = new Date()) => (sample ? { ...d, sampleDays: 2, by: businessDaysAfter(at, d.days + 2) } : d);
  // The order's one-time key from the cart: when the answer to an order got lost on the way (the phone
  // lost its connection), sending it again (or asking with the key) gives the same order, not an error.
  const ORDER_KEY_RE = /^[A-Za-z0-9-]{16,64}$/;
  const orderByKey = (key) => (ORDER_KEY_RE.test(String(key || '')) ? store.listOrders().find((o) => o.orderKey === key) || null : null);
  app.get('/api/orders/by-key/:key', (req, res) => {
    const order = orderByKey(req.params.key);
    res.set('Cache-Control', 'no-store');
    // Not placed: an empty answer (the cart asks this on every visit while it has a key).
    if (!order) return res.status(204).end();
    rememberOrderHere(req, res, order);
    res.json(customerOrder(order, payFor(order), coverLink));
  });
  // ---------- Who may open a customer's order page ----------
  // Its secret key (the x-order-key header, or ?k= from the customer's link), the account it was placed
  // from, or, for an order placed before the keys came in, its number alone (as the links already sent have).
  // The team sees order numbers, so a number alone must not open an order's amounts or act for the customer.
  const LINK_KEY_RE = /^[A-Za-z0-9_-]{16,64}$/;
  function orderOpenFor(req, order) {
    if (!order.linkKey) return true;
    const k = String(req.get('x-order-key') || (typeof req.query.k === 'string' ? req.query.k : '') || '');
    if (LINK_KEY_RE.test(k) && sameSecret(k, order.linkKey)) return true;
    // The browser a guest ordered from (its cookie, see rememberOrderHere): their own orders open there.
    if (ordersHere(req).some(([id, key]) => id === order.id && sameSecret(key, order.linkKey))) return true;
    const me = order.customerId ? currentCustomer(req) : null;
    return Boolean(me && me.id === order.customerId);
  }
  // ---------- A guest's orders on the browser they ordered from ----------
  // An HttpOnly cookie (only sent to /api/orders) with the last few guest orders and their keys: that browser
  // opens them even without the key in the link (a cart page opened before an update, storage switched off,
  // a proof link the shop sent by WhatsApp). Orders from an account are on the account instead.
  const ORDERS_COOKIE = 'pod_orders';
  const cookieOf = (req, name) => {
    const m = new RegExp(`(?:^|;\\s*)${name}=([^;]*)`).exec(req.get('cookie') || '');
    return m ? m[1] : '';
  };
  // Each entry is "<order id>~<link key>~<mark>". The id and key are in the order's link (shared on WhatsApp), so they
  // only open the order, as the link does; the mark is signed by the shop and only ever sent in this cookie, so it
  // proves this is the browser the order was placed from ("Save your orders"; security review, 26 Nov).
  const placedMark = (id, key) => crypto.createHmac('sha256', auth.linkKey).update(`guest-owner.${id}.${key}`).digest('base64url').slice(0, 22);
  /** [id, key, placedHere] for each order this browser keeps. */
  const ordersHere = (req) => cookieOf(req, ORDERS_COOKIE).split('|').slice(0, 8)
    .map((x) => x.split('~')).filter(([id, key]) => UUID_RE.test(id || '') && LINK_KEY_RE.test(key || ''))
    .map(([id, key, mark]) => [id, key, sameSecret(mark || '', placedMark(id, key))]);
  /**
   * #254 B (owner, 4 Dec 2026: guest orders join the account): a signed-in customer's guest orders placed from THIS
   * browser (the signed "placed here" mark, never the link alone) and with the account's own mobile go on the account.
   * Never by mobile alone (#57: anyone can sign up with someone else's number). The account page calls it; the
   * cookie only travels to /api/orders, so sign-up and sign-in can't do it themselves.
   */
  app.post('/api/orders/here/attach', (req, res) => {
    const me = currentCustomer(req);
    if (!me) throw new HttpError(401, 'acctSignIn');
    const here = new Map(ordersHere(req).filter(([, , placed]) => placed).map(([id, key]) => [id, key]));
    if (!me.phone || !here.size) return res.json({ attached: 0 });
    const attached = store.mutate((db) => {
      let n = 0;
      for (const x of db.orders || []) {
        if (x.customerId || !here.has(x.id) || !x.linkKey || !sameSecret(here.get(x.id), x.linkKey)) continue;
        if (!x.customer || x.customer.phone !== me.phone) continue;
        x.customerId = me.id;
        n += 1;
      }
      return n;
    });
    res.json({ attached });
  });
  function rememberOrderHere(req, res, order) {
    if (!order || !order.linkKey || order.customerId) return;
    const list = [[order.id, order.linkKey, true], ...ordersHere(req).filter(([id]) => id !== order.id)].slice(0, 8);
    const value = list.map(([id, key, placed]) => (placed ? `${id}~${key}~${placedMark(id, key)}` : `${id}~${key}`)).join('|');
    res.append('Set-Cookie', `${ORDERS_COOKIE}=${value}; Path=/api/orders; Max-Age=${180 * 86400}; HttpOnly; SameSite=Lax${isHttps(req) ? '; Secure' : ''}`);
  }
  /**
   * The item a "send a new version" request is about: with the order's key (or the account it was placed from),
   * or with that item's own edit link (x-revise-token, see newReviseLink). 404 / 403 otherwise.
   */
  function reviseItemFor(req) {
    const order = UUID_RE.test(String(req.params.id || '')) && store.getOrder(req.params.id);
    if (!order) throw new HttpError(404, 'orderNotFound');
    const item = order.items.find((it) => it.id === req.params.itemId);
    const rt = String(req.get('x-revise-token') || '');
    if (item && rt && sameSecret(rt, item.reviseToken || '')) return { order, item, byLink: true };
    if (!orderOpenFor(req, order)) throw new HttpError(403, 'orderLinkNeeded');
    if (!item) throw new HttpError(404, 'itemNotFound');
    return { order, item, byLink: false };
  }
  /**
   * A new version of an ordered item's design (the customer's "send it again", or the shop's own edit in the
   * editor), checked before the store's lock: a finished design of the same product, not ordered, with the same
   * pieces at today's prices (the customer keeps the price agreed at checkout).
   */
  function checkNewVersion(req, item, id) {
    const d = typeof id === 'string' && UUID_RE.test(id) && store.getDesign(id);
    if (!d || d.kind || (d.status && d.status !== 'ready')) throw new HttpError(400, 'designGone');
    if (d.orderId) throw new HttpError(409, 'designOrdered');
    if (d.productId !== item.productId) throw new HttpError(409, 'reviseOtherProduct');
    // A colour / size / side the shop stopped selling or that sold out since can't come in this way (the
    // product itself paused after the order doesn't stop the change the shop asked for).
    const why = designUnavailable(d);
    if (why && !['productUnavailable', 'productRetired'].includes(why)) {
      const p = getProduct(d.productId);
      throw new HttpError(409, why, { name: p ? p.name[langOf(req)] || p.name.en : '' });
    }
    // Counted stock: the old version's pieces go back, the new one's are taken (what changed only).
    const oldDesign = store.getDesign(item.designId);
    const delta = new Map([...addNeeds([d]).entries()].map(([k, x]) => [k, { ...x }]));
    for (const [k, x] of addNeeds(oldDesign ? [oldDesign] : [])) {
      if (delta.has(k)) delta.get(k).n -= x.n;
      else delta.set(k, { ...x, n: -x.n });
    }
    const fields = designItemFields(d);
    // Same pieces and options as before: the old and new designs at today's prices (the shop may have
    // changed its prices since the order); the customer keeps the price agreed at checkout.
    const old = store.getDesign(item.designId);
    // (#340, question 27: an ordered item's finishes may move or grow, none added and none removed; said in its own words.)
    if (old && finishesMod.paidProblem(finishesMod.finishesOf(old).map((f) => f.pass), finishesMod.finishesOf(d).map((f) => f.pass))) throw new HttpError(409, 'finishPaid');
    const oldToday = old ? designPrice({ ...old, status: 'ready', orderId: null }) : item.price;
    if (oldToday === null || Math.abs(fields.price - oldToday) > 0.009) throw new HttpError(409, 'revisePrice', { was: oldToday ?? item.price, now: fields.price });
    return { d, delta, fields };
  }
  /** …put in under the store's lock: the stock, the item's line at the agreed prices, the next version. */
  function putNewVersion(db, o, it, nd, { delta, fields, req }) {
    const counted = [...delta.values()].filter((x) => x.n).map((x) => ({ ...x, e: db.catalog && db.catalog.products && db.catalog.products[x.pid] })).filter((x) => x.e && typeof leftOf(x.e, x.combo) === 'number');
    for (const x of counted) if (x.n > 0 && leftOf(x.e, x.combo) < x.n) throw new HttpError(409, 'notEnoughStock', { name: stockName(x.pid, x.combo, langOf(req)), left: leftOf(x.e, x.combo) });
    for (const x of counted) {
      if (x.combo) x.e.variantStock[x.combo] -= x.n;
      else x.e.stock -= x.n;
      x.e.stockAt = new Date().toISOString(); // (a stock count waiting for approval is told: "changed since")
    }
    const prev = db.designs[it.designId];
    const now = new Date().toISOString();
    // The new design belongs to this order now (it can't be ordered again), as the next version.
    nd.orderId = o.id;
    nd.version = ((prev && prev.version) || 1) + 1;
    nd.revisionOf = it.designId;
    // A printed sample first, if the customer asked for one at checkout, stays asked for.
    const sample = Boolean(it.sampleWanted || (it.approval && it.approval.sample));
    const agreed = { price: it.price, unitPrice: it.unitPrice, lines: new Map((it.quantities || []).map((l) => [`${l.color && l.color.id}|${l.size && l.size.id}`, l.unitPrice])) };
    // The line now describes the new design (what the old one had and this one hasn't goes).
    for (const k of ['quantities', 'merge', 'method', 'emb', 'options', 'imports', 'rightsConfirmedAt', 'pattern', 'copies', 'unitPrice']) delete it[k];
    Object.assign(it, fields);
    // …at the prices agreed at checkout.
    it.price = agreed.price;
    if (agreed.unitPrice !== undefined) it.unitPrice = agreed.unitPrice;
    if (Array.isArray(it.quantities)) {
      // A colour / size the old version didn't have has no agreed price: then every line follows the agreed total
      // (today's prices scaled to it), so the invoice's lines add up to the item. QA 25 Nov.
      const allAgreed = it.quantities.every((l) => agreed.lines.has(`${l.color && l.color.id}|${l.size && l.size.id}`));
      if (allAgreed) for (const l of it.quantities) l.unitPrice = agreed.lines.get(`${l.color && l.color.id}|${l.size && l.size.id}`);
      else if (fields.price > 0) {
        const f = agreed.price / fields.price;
        for (const l of it.quantities) if (typeof l.unitPrice === 'number') l.unitPrice = round2(l.unitPrice * f);
      }
    }
    if (sample) it.sampleWanted = true;
    // What it costs to make follows the new version (another size or extra sides cost differently).
    const costs = db.costs || {};
    if (costs[it.productId]) it.costAtOrder = accounting.itemCostFrom(costs, it);
    // The approval was for the old version: the new one gets its own proof to approve.
    delete it.approval;
    delete it.replaced;
    it.preflight = nd.preflight ? { status: nd.preflight.status, checks: nd.preflight.checks } : null;
    return { now, sample };
  }
  // The editor's "edit it and send it again": is the item still waiting for changes, and the shop's note.
  app.get('/api/orders/:id/items/:itemId/revise', (req, res) => {
    res.set({ 'Cache-Control': 'private, no-store' });
    const { order, item, byLink } = reviseItemFor(req);
    const hist = Array.isArray(item.approvals) ? item.approvals : [];
    const last = [...hist].reverse().find((h) => h && (h.action === 'changes' || h.action === 'rejected'));
    const note = (last && last.note) || (item.review && item.review.note) || null;
    // (A cancelled order's link has nothing to change any more; its number is said after sending. QA #51.)
    res.json({ status: order.cancelled ? 'cancelled' : item.status, note, by: last ? last.by : null, number: order.number, ...(byLink && teamActingAsCustomer(req, order) ? { team: true } : {}) });
  });
  /** The order the customer asks about, or 404 / 403 (the link without its key: "open it from your email"). */
  // ---------- Paying in advance (launch; QA #24 / #30: the owner wants online payment and transfer, both) ----------
  // A transfer by Vodafone Cash or InstaPay is built now; paying online by card needs the owner's payment company and
  // its keys (later). The wallet number, the InstaPay address and how long an unpaid order waits are the owner's,
  // set in the dashboard (Settings → payment), never in the code. An unpaid order waits: it is not printed or shipped
  // until it is marked paid; the customer can say they have paid (with the transfer's reference), and the team marks
  // it paid once the money is seen.
  // ('transfer': the one card the owner approved, "Vodafone Cash or InstaPay"; the order shows both details.)
  const PAY_WAYS = ['transfer', 'wallet', 'instapay'];
  const paySettings = () => ({ wallet: '', instapay: '', holdHours: 24, ...(store.db.paySettings || {}) }); // (24 hours for now: owner, 28 Nov)
  const isPrepaid = (o) => Boolean(o && o.payment && o.payment.method && o.payment.method !== 'cod');
  /** An order that must be paid before it is made: paid in advance and not paid yet. */
  const waitsForPayment = (o) => isPrepaid(o) && o.payment.status !== 'paid';
  function prepayFor(req, total, { credit = 0 } = {}) {
    const b = req.body || {};
    // Paid in full from the wallet: nothing to send.
    if (credit && total <= 0.004) return { method: 'credit', status: 'paid', amount: 0, credit, paidAt: new Date().toISOString(), received: [], proofs: [] };
    const way = PAY_WAYS.includes(b.payWith) ? b.payWith : null;
    if (!way) throw new HttpError(400, 'payWithMissing');
    const st = paySettings();
    const to = way === 'transfer' ? st.wallet || st.instapay : way === 'wallet' ? st.wallet : st.instapay;
    if (!to) throw new HttpError(409, 'payWayOff');
    const all = way === 'transfer' ? { payToAll: { ...(st.wallet ? { wallet: st.wallet } : {}), ...(st.instapay ? { instapay: st.instapay } : {}) } } : {};
    const now = Date.now();
    return { method: way, status: 'awaiting', amount: total, payTo: to, ...all, ...(credit ? { credit } : {}), holdHours: Number(st.holdHours) || 24, received: [], proofs: [], dueAt: new Date(now + (Number(st.holdHours) || 24) * 3600e3).toISOString() };
  }
  function customerOrderFor(req, id) {
    const order = UUID_RE.test(String(id || '')) && store.getOrder(id);
    if (!order) throw new HttpError(404, 'orderNotFound');
    if (!orderOpenFor(req, order)) throw new HttpError(403, 'orderLinkNeeded');
    return order;
  }
  app.post('/api/orders', express.json({ limit: '100kb' }), asyncRoute(async (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const { designIds, expectedTotal } = body;
    const orderKey = typeof body.orderKey === 'string' && ORDER_KEY_RE.test(body.orderKey) ? body.orderKey : null;
    const already = orderKey && orderByKey(orderKey);
    if (already) {
      rememberOrderHere(req, res, already);
      return res.status(200).json(customerOrder(already, payFor(already), coverLink));
    }
    // Paying in advance: the way to pay is chosen and open before anything else is checked (QA #24 / #30).
    if (!arrivesPaid(body)) prepayFor(req, 0);
    const customer = body.customer && typeof body.customer === 'object' ? body.customer : {};
    const c = {
      name: cleanString(customer.name, 'name', { max: 120 }),
      phone: cleanString(customer.phone, 'phone', { max: 30 }),
      email: cleanEmail(cleanString(customer.email, 'email', { max: 200, required: false })),
      governorate: typeof customer.governorate === 'string' ? customer.governorate : '',
      city: cleanString(customer.city, 'city', { max: 100 }),
      // (An address typed on several lines: one line, its parts joined with the comma of its own language. QA 25 Nov.)
      address: cleanString(customer.address, 'address', { max: 300, lines: /[\u0600-\u06ff]/.test(String(customer.address || '')) ? '، ' : ', ' }),
      notes: cleanString(customer.notes, 'notes', { max: 500, required: false }),
    };
    c.phone = normalizeEgyptMobile(c.phone);
    if (!c.phone) throw new HttpError(400, 'badPhone');
    if (c.email && !EMAIL_RE.test(c.email)) throw new HttpError(400, 'badEmail');
    if (!governorate(c.governorate)) throw new HttpError(400, 'badGovernorate');
    if (!Array.isArray(designIds) || designIds.length === 0) throw new HttpError(400, 'cartEmpty');
    if (designIds.length > MAX_ITEMS_PER_ORDER) throw new HttpError(400, 'tooManyItems', { max: MAX_ITEMS_PER_ORDER });
    if (new Set(designIds).size !== designIds.length) throw new HttpError(400, 'duplicateDesign');

    const designs = designIds.map((id) => {
      const d = typeof id === 'string' && UUID_RE.test(id) && store.getDesign(id);
      if (!d || (d.status && d.status !== 'ready')) throw new HttpError(400, 'designGone');
      if (d.orderId) throw new HttpError(409, 'designOrdered');
      // A draft licensed collection's design: test orders from the team's browsers only.
      if (d.licensedDraft && !teamBrowser(req)) throw new HttpError(400, 'designGone');
      // A kids book being saved (another tab, or another copy of the app): ordered once the save is done, never
      // half saved (QA 25 and 26 Nov).
      if (bookSaves.has(d.id) || (d.kind === 'book' && bookLocked(d.id))) throw new HttpError(409, 'bookSaving');
      const why = designUnavailable(d);
      if (why) {
        const p = getProduct(d.productId);
        throw new HttpError(409, why, { name: p.name[langOf(req)] || p.name.en, designId: d.id });
      }
      return d;
    });
    const noGlass = wrapsWithoutGlass(designs);
    if (noGlass.size) {
      const [designId, glass] = [...noGlass][0];
      throw new HttpError(409, 'wrapNeedsGlass', { glass: glass.name[langOf(req)] || glass.name.en, designId });
    }
    // Counted stock (admin → Products): enough left for every piece.
    const wanted = addNeeds(designs);
    for (const x of wanted.values()) {
      const left = leftOf(getProduct(x.pid), x.combo);
      if (typeof left === 'number' && left < x.n) throw new HttpError(409, 'notEnoughStock', { name: stockName(x.pid, x.combo, langOf(req)), left });
    }

    // Every item approved by the customer against its current proof (see /api/designs/:id/proof).
    const approvals = body.approvals && typeof body.approvals === 'object' && !Array.isArray(body.approvals) ? { ...body.approvals } : {};
    // A ready design added as it is is taken as approved, and recorded the same way as a ticked one (its sample wish
    // kept); the customer's own designs still need theirs (owner, 26 Nov).
    for (const d of designs) {
      // (A plain item has nothing to approve.)
      if (!readyDesign(d) && d.kind !== 'blank') continue;
      const a = approvals[d.id];
      approvals[d.id] = { proofHash: proofHashOf(d), ...(a && typeof a === 'object' && a.sample === true ? { sample: true } : {}), finishes: true };
    }
    for (const d of designs) {
      const a = approvals[d.id];
      if (!a) {
        if (requireApproval) throw new HttpError(400, 'approvalRequired');
        continue;
      }
      if (a.proofHash !== proofHashOf(d)) throw new HttpError(409, 'proofChanged', { designId: d.id });
      // #340 (part 6 of the approved build file): a design with finishes is approved with the second tick too, «موافق على
      // مكان كل تشطيب ولونه».
      if (requireApproval && finishesMod.finishesOf(d).length && a.finishes !== true) throw new HttpError(400, 'finishApprove', { designId: d.id });
    }

    const now = new Date().toISOString();
    // One order line per design, always quantity 1: every item is its own print job.
    const items = designs.map((d) => {
      if (d.kind === 'photoset') {
        const product = getProduct(d.productId);
        return {
          id: crypto.randomUUID(), designId: d.id, kind: 'photoset', productId: d.productId, productName: d.productName,
          color: d.color, size: d.size, sides: d.sides, process: d.process, price: designPrice({ ...d, status: 'ready', orderId: null }),
          copies: copiesOf(d), photos: d.photos.map((p) => ({ n: p.n, size: p.size, copies: p.copies, orientation: p.orientation })),
          // Prints per size (invoice, order page, admin and printing-house messages show them like any multi-size item).
          quantities: product.sizes.map((z) => ({
            // The border (white / none) goes with each size, as it does with the set's own label.
            color: { id: d.color.id, name: d.color.name, hex: d.color.hex }, size: { id: z.id, label: withOptions(z.label, d.options) },
            qty: d.photos.filter((p) => p.size.id === z.id).reduce((n, p) => n + p.copies, 0),
            unitPrice: round2(priceFor(product, z.id, 1) + optionsPrice(product, d.options, z.id) + paperPrice(product, d.color && d.color.id, z.id)),
          })).filter((l) => l.qty),
          ...(d.options ? { options: JSON.parse(JSON.stringify(d.options)) } : {}),
          status: 'queued', history: [{ status: 'queued', at: now }],
        };
      }
      if (d.kind === 'blank') {
        return {
          id: crypto.randomUUID(), designId: d.id, kind: 'blank', productId: d.productId, productName: d.productName,
          color: d.color, size: d.size, sides: d.sides, process: 'blank', price: designPrice({ ...d, status: 'ready', orderId: null }),
          copies: d.copies || 1, ...(d.options ? { options: JSON.parse(JSON.stringify(d.options)) } : {}),
          status: 'queued', history: [{ status: 'queued', at: now }],
        };
      }
      if (d.kind === 'gangsheet') {
        return {
          id: crypto.randomUUID(), designId: d.id, kind: 'gangsheet', productId: d.productId, productName: d.productName,
          color: d.color, size: d.size, sides: d.sides, process: 'dtf', price: d.price, pieces: d.sheet.placements.length,
          status: 'queued', history: [{ status: 'queued', at: now }],
        };
      }
      return { id: crypto.randomUUID(), ...designItemFields(d), status: 'queued', history: [{ status: 'queued', at: now }] };
    });
    // The customer's approval of each proof, and whether the shop checks the job before printing.
    items.forEach((it, i) => {
      const d = designs[i];
      const a = approvals[d.id];
      // (#257: a ready design added as it is has no proof the customer looked at: `via: 'ready'`, «✓ تصميم جاهز».)
      if (a) recordApproval(it, d, { via: readyDesign(d) ? 'ready' : 'checkout', sample: a.sample === true && copiesOf(d) > 1 });
      it.preflight = d.preflight ? { status: d.preflight.status, checks: d.preflight.checks } : null;
      // Without approvals (switched off for older setups) the job goes straight to the queue.
      const reasons = requireApproval || a ? reviewReasons(d, { sample: Boolean(a && a.sample === true && copiesOf(d) > 1) }) : [];
      it.review = { needed: reasons.length > 0, reasons, status: reasons.length ? 'pending' : 'done' };
      if (reasons.length) {
        it.status = 'review';
        it.history = [{ status: 'review', at: now }];
      }
    });
    // Keep what each item cost to make today (when the costs are filled in), for the accounts.
    const costs = store.db.costs || {};
    for (const it of items) if (costs[it.productId]) it.costAtOrder = accounting.itemCostFrom(costs, it);
    // Each item keeps its product code(s) as given today (#137): the order, its job cards and the messages already sent
    // never change when the product changes later.
    for (const it of items) {
      const p = getProduct(it.productId);
      const idOf = (v) => (v && typeof v === 'object' ? v.id : v) || null;
      const one = p && skus.codeOf(store.db, p, idOf(it.color), idOf(it.size));
      if (one) it.sku = one;
      if (p && Array.isArray(it.quantities)) for (const l of it.quantities) { const c = skus.codeOf(store.db, p, idOf(l.color) || idOf(it.color), idOf(l.size) || idOf(it.size)); if (c) l.sku = c; }
    }
    const subtotal = round2(items.reduce((sum, i) => sum + i.price, 0));
    // A coupon code typed at checkout (checked again under the lock below, where uses are counted).
    const code = coupons.normCode(body.couponCode);
    const lines = designs.map((d, i) => couponLine(d, items[i].price));
    let applied = null;
    if (code) {
      const r = coupons.apply(findCoupon(code), { lines, orders: store.listOrders(), phone: c.phone, shipping: shippingFor(subtotal), shippingAfter: (d) => shippingFor(round2(subtotal - d)) });
      if (!r.ok) throw new HttpError(409, r.reason, r.params || {});
    }
    // Best value wins (owner, 26 Nov): the typed code, or an automatic coupon that saves more (one per order).
    const pick = coupons.best(store.db.coupons, code ? findCoupon(code) : null, code, { lines, orders: store.listOrders(), phone: c.phone, shipping: shippingFor(subtotal), shippingAfter: (d) => shippingFor(round2(subtotal - d)) });
    if (pick.best) {
      const { coupon: cp, result: r } = pick.best;
      // The items it came off (a coupon for one product): the accounts charge the discount to those.
      applied = { id: cp.id, code: cp.code, type: cp.type, discount: r.discount, freeShipping: r.freeShipping, ...(pick.best.auto ? { auto: true } : {}), ...(r.freeShipping ? { shippingWaived: shippingFor(subtotal) } : {}), items: r.lines.map((i) => items[i].id) };
    }
    const discount = applied ? applied.discount : 0;
    // Standard (5 business days) or express (2, for a fee added to the shipping).
    if (body.delivery !== undefined && body.delivery !== 'standard' && body.delivery !== 'express') throw new HttpError(400, 'badDelivery');
    const anySample = designs.some((d) => approvals[d.id] && approvals[d.id].sample === true && copiesOf(d) > 1);
    const delivery = withSampleDays(deliveryFor(body.delivery, new Date(now)), anySample, new Date(now));
    // (Free delivery judged after the coupon's discount, as the cart shows it: #82.)
    const shipping = round2((applied && applied.freeShipping ? 0 : shippingFor(round2(subtotal - discount))) + delivery.fee);
    const total = round2(subtotal - discount + shipping);
    // The customer must have seen this total: if a price changed since, show them the new one first.
    if (expectedTotal !== undefined && !(Math.abs(Number(expectedTotal) - total) <= 0.009)) {
      // (An offer this phone has had already: the cart's next price check may use this phone, past the few a visitor
      // can have checked a day, or it kept showing the offer and every order ended here. Tester 2, 26 Nov: customers
      // on one mobile-network address share that limit. This answer already says the price differs for the phone.)
      rateLimit(req, 'priceCheck');
      if (c.phone) allowPhoneCheck(req.ip, c.phone);
      throw new HttpError(409, 'priceChanged', { total });
    }
    // Only orders that passed every check (coupon, prices) count towards the limit,
    // so a typo or a changed price doesn't lock a customer out.
    rateLimit(req, 'orders');
    // The CAPTCHA last: a token works once, so earlier mistakes (a changed price) don't use it up.
    await checkCaptcha(req);
    const me = currentCustomer(req);
    // Wallet credit (signed in, paying in advance): taken off what is paid, checked again under the lock below.
    const credit = creditFor(req, total);
    const payment = arrivesPaid(req.body)
      ? { method: 'transfer', status: 'paid', amount: round2(total - credit), ...(credit ? { credit } : {}), paidAt: now, received: [], proofs: [] }
      : prepayFor(req, round2(total - credit), { credit });
    const order = store.createOrder({
      id: crypto.randomUUID(),
      createdAt: now,
      currency: CURRENCY,
      customer: c,
      ...(me ? { customerId: me.id } : {}),
      items,
      subtotal,
      ...(applied ? { discount, coupon: applied } : {}),
      shipping,
      delivery,
      total,
      // Paid in advance (QA #24 / #30; the only way since 1 Dec 2026): the way the customer chose, waiting for the money,
      // with where to send it as it was when they ordered; printing waits.
      payment,
      // (`creditFrom`: the wallet it came from, the account's own mobile, not the delivery one: it goes back there. #98)
      ...(credit ? { creditUsed: credit, creditFrom: walletKey(me && me.phone) } : {}),
      ...(orderKey ? { orderKey } : {}),
      // The order page's secret key: only the customer's links (email, cart, account) carry it.
      linkKey: crypto.randomBytes(16).toString('base64url'),
      lang: langOf(req),
      // «التسويق»: where the visitor came from (the order form sends pod-src), for exact sales per channel.
      ...(marketing.cleanSource(req.body.source) ? { source: marketing.cleanSource(req.body.source) } : {}),
      // The shop's address the order was placed from: the links in emails sent later in the background (the reminder
      // before the hold ends, the cancel when it ran out), when SITE_URL isn't set (QA #61).
      ...(linkBase(req) ? { site: linkBase(req) } : {}),
    }, (db) => {
      // The credit is taken from the wallet here, under the lock (it was spent by another order meanwhile: refused).
      if (credit) {
        const key = walletKey(me && me.phone);
        const w = key && (db.wallets || {})[key];
        if (!w || w.balance + 0.004 < credit) throw new HttpError(409, 'priceChanged', { total });
        // (With the order's number, taken under this same lock: «اتخصم من الطلب رقم …».)
        walletMove(db, me.phone, -credit, 'spent', { orderNo: `POD-${db.nextOrderNumber}` });
      }
      // Checked again under the lock with the latest data: another copy may have just ordered one of these.
      for (const d of designs) {
        const cur = db.designs[d.id];
        if (!cur || (cur.status && cur.status !== 'ready')) throw new HttpError(400, 'designGone');
        if (cur.orderId) throw new HttpError(409, 'designOrdered');
        if (cur.kind === 'book' && bookLocked(d.id)) throw new HttpError(409, 'bookSaving');
        // Still the version the customer approved (a save that finished meanwhile, on any copy: QA 26 Nov).
        if (approvals[d.id] && approvals[d.id].proofHash !== proofHashOf(cur)) throw new HttpError(409, 'proofChanged', { designId: d.id });
      }
      // The coupon's limits, with every order saved so far (by any copy of the app).
      if (applied) {
        const r = coupons.apply((db.coupons || []).find((x) => x.id === applied.id), { lines, orders: db.orders, phone: c.phone, shipping: shippingFor(subtotal) });
        // (An automatic offer used up meanwhile: the customer typed no code; the total changes, said as that. QA 26 Nov.)
        if (!r.ok) throw applied.auto ? new HttpError(409, 'priceChanged', { total: round2(subtotal + shippingFor(subtotal) + delivery.fee) }) : new HttpError(409, r.reason, r.params || {});
      }
      // Counted stock goes down by the pieces ordered (checked again with the latest count, every
      // product first, so a refused order takes nothing off).
      const counted = [...wanted.values()].map((x) => ({ ...x, e: db.catalog && db.catalog.products && db.catalog.products[x.pid] })).filter((x) => x.e && typeof leftOf(x.e, x.combo) === 'number');
      for (const x of counted) if (leftOf(x.e, x.combo) < x.n) throw new HttpError(409, 'notEnoughStock', { name: stockName(x.pid, x.combo, langOf(req)), left: leftOf(x.e, x.combo) });
      for (const x of counted) {
        if (x.combo) x.e.variantStock[x.combo] -= x.n;
        else x.e.stock -= x.n;
        x.e.stockAt = new Date().toISOString(); // (a stock count waiting for approval is told: "changed since")
      }
    });
    // A signed-in customer without a saved address keeps this one for next time.
    if (me && !me.address) {
      store.mutate((db) => {
        const cust = (db.customers || []).find((x) => x.id === me.id);
        if (cust && !cust.address) cust.address = { governorate: c.governorate, city: c.city, address: c.address, notes: c.notes || '' };
      });
    }
    rememberOrderHere(req, res, order);
    // «التسويق» stage 4: the «ابعتولي عروض وأخبار» box at checkout, when ticked.
    marketing.consentAtOrder(req, order);
    res.status(201).json(customerOrder(order, payFor(order), coverLink));
    // Books: the AI redraws every page with the child, in the background, once the order is paid (Management, 30 Nov:
    // the cover is drawn for everyone, the pages after payment; #100). Paid on the spot (wallet credit): now.
    bookRedraws(order);
    // Tell the shop and the customer, after answering: sending never holds up or fails an order.
    // The shop's alerts have an hourly budget for the whole shop; the customer's confirmation is always
    // sent, with a limit per email address (nobody can use the shop to flood someone's inbox).
    const toShop = !limiter.hit('notify:*', LIMITS.notify);
    const email = String(order.customer.email || '').toLowerCase();
    const toCustomer = !email || (!limiter.hit(`notifyCustomer:${email}`, LIMITS.notifyCustomer) && !limiter.hit('notifyCustomerAll:*', LIMITS.notifyCustomerAll));
    if (!toShop) console.warn(`[notify] skipped the shop's alerts for ${order.number}: too many orders this hour (the order is in the admin)`);
    if (!toShop && !toCustomer) {
      order.notifications = { skipped: 'too many orders this hour', at: new Date().toISOString() };
      store.save();
      return;
    }
    notify.orderPlaced(order, { origin: linkBase(req), lang: order.lang, admin: toShop, customer: toCustomer })
      .then((result) => {
        order.notifications = { ...result, at: new Date().toISOString() };
        store.save();
      })
      .catch((e) => console.warn('[notify]', e.message));
  }));

  /** What an order line keeps from its (editor-made or book) design: product, sides, pieces, price… */
  function designItemFields(d) {
    const product = getProduct(d.productId);
    return {
      designId: d.id,
      ...(d.kind === 'book' ? { kind: 'book', bookId: d.bookId } : {}),
      productId: d.productId,
      productName: product.name,
      color: d.color,
      size: d.size,
      sides: d.sides,
      process: d.process || product.process,
      price: designPrice({ ...d, status: 'ready', orderId: null }),
      ...(copiesOf(d) > 1 || d.quantities ? pieceInfo(product, JSON.parse(JSON.stringify(d))) : {}),
      ...(d.quantities ? { quantities: withPacks(d.productId, JSON.parse(JSON.stringify(d.quantities))).map((l) => ({ ...l, unitPrice: round2(priceFor(product, l.size.id, decoratedSides(d)) + embExtra(product, d, l.size.id, l.color && l.color.id)) })) } : {}),
      ...(d.merge ? { merge: { count: d.merge.count, columns: d.merge.columns } } : {}),
      ...(d.method === 'embroidery' ? { method: 'embroidery', emb: d.emb || null } : {}),
      ...(d.options ? { options: JSON.parse(JSON.stringify(d.options)) } : {}),
      ...(d.imports ? { imports: d.imports, rightsConfirmedAt: d.rightsConfirmedAt } : {}),
      ...(d.pattern ? { pattern: d.pattern } : {}),
      // (#340: the finishes as priced at checkout, one line per pass: the cart, the order page, the invoice and the e-mails.)
      ...(finishesMod.finishesOf(d).length ? { finishes: finishLines(d).lines } : {}),
    };
  }

  // ---------- Changes asked for: the customer edits the design and sends it again ----------
  // An item the shop (or the customer, on the proof page) sent back for changes: the customer opens
  // it in the editor, saves a new version (a new design), and it replaces the item's design. The
  // shop checks it again (Review tab); the customer then approves its proof as usual.
  // Same price only: a version that costs more or less is refused (the order total stays as agreed).
  app.post('/api/orders/:id/items/:itemId/revise', (req, res, next) => {
    rateLimit(req, 'reorder');
    next();
  }, express.json({ limit: '2kb' }), (req, res) => {
    const { order, item, byLink } = reviseItemFor(req);
    if (item.status !== 'changes_requested' || order.cancelled) throw new HttpError(409, 'reviseNotNeeded'); // (cancelled: QA #51)
    if (item.kind) throw new HttpError(409, 'reviseNotEditable'); // books, photo sets, film sheets
    if (byLink && teamActingAsCustomer(req, order)) throw new HttpError(403, 'reviseTeam');
    const { d, delta, fields } = checkNewVersion(req, item, (req.body || {}).designId);
    // Checked again and changed under the store's lock, on the latest data (another copy of the app
    // may have answered the same item or ordered the same design a moment ago).
    store.mutate((db) => {
      const o = db.orders.find((x) => x.id === order.id);
      const it = o && o.items.find((x) => x.id === item.id);
      const nd = db.designs[d.id];
      if (!it || it.status !== 'changes_requested' || o.cancelled) throw new HttpError(409, 'reviseNotNeeded');
      if (!nd || nd.orderId) throw new HttpError(409, 'designOrdered');
      const { now, sample } = putNewVersion(db, o, it, nd, { delta, fields, req });
      it.status = 'review';
      it.review = { needed: true, reasons: [...new Set(['revised', ...reviewReasons(nd, { sample })])], status: 'pending' };
      it.approvals = [...(it.approvals || []), { action: 'revised', by: 'customer', at: now, proofHash: proofHashOf(nd), version: nd.version }];
      it.history.push({ status: 'review', at: now });
      delete it.proofToken;
      delete it.reviseToken;
    });
    const saved = store.getOrder(order.id);
    // (With the item's own edit link only: no amounts and no key, just that it was sent.)
    res.json(byLink ? { ok: true, status: 'review' } : customerOrder(saved, payFor(saved), coverLink));
    // Tell the shop a new version is waiting in Review (after answering; it never holds up the customer).
    if (!limiter.hit('notify:*', LIMITS.notify)) {
      const it = saved.items.find((x) => x.id === item.id);
      notify.revisionSent(saved, it, { origin: linkBase(req) }).catch((e) => console.warn('[notify]', e.message));
    }
  });

  app.get('/api/orders/:id', (req, res) => {
    // (Before the check: a refusal is never kept by a cache either, for the customer whose link has the key.)
    res.set({ 'Cache-Control': 'private, no-store', Vary: 'x-order-key, Cookie' });
    const order = customerOrderFor(req, req.params.id);
    const offer = accountOfferFor(req, order);
    res.json({ ...customerOrder(order, payFor(order), coverLink), ...(offer ? { accountOffer: offer } : {}) });
  });
  // #337 R2: her own names list, for «أنهي أسماء فيها المشكلة؟» (with her order's key; asked when she picks the item).
  app.get('/api/orders/:id/items/:itemId/names', (req, res) => {
    res.set({ 'Cache-Control': 'private, no-store', Vary: 'x-order-key, Cookie' });
    const order = customerOrderFor(req, req.params.id);
    const item = order.items.find((x) => x.id === req.params.itemId);
    if (!item) throw new HttpError(404, 'itemNotFound');
    const rows = listRows(item);
    if (!rows) throw new HttpError(404, 'notFound');
    res.json({ count: rows.length, rows });
  });
  // The customer says they have paid in advance (a transfer's reference, if they have one): the team checks and marks
  // it paid; until then the order waits (QA #24 / #30).
  app.post('/api/orders/:id/paid', express.json({ limit: '2kb' }), (req, res) => {
    let order = customerOrderFor(req, req.params.id);
    if (!waitsForPayment(order) || order.cancelled) throw new HttpError(409, 'notWaitingPayment');
    const ref = String((req.body || {}).reference || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 80);
    store.mutate(() => {
      const o = store.getOrder(order.id);
      if (!waitsForPayment(o) || o.cancelled) throw new HttpError(409, 'notWaitingPayment');
      o.payment = { ...o.payment, status: 'checking', claim: { reference: ref || null, at: new Date().toISOString() } };
      order = o;
    });
    res.json(customerOrder(order, payFor(order), coverLink));
  });
  // The owner's payment details (where customers send a transfer) and how long an unpaid order waits.
  app.get('/api/admin/pay-settings', (req, res, next) => requireAdmin(req, res, next), (req, res) => res.json(paySettings()));
  app.put('/api/admin/pay-settings', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '2kb' }), (req, res) => {
    const b = req.body || {};
    const clean = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
    const wallet = clean(b.wallet, 20).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[\s-]/g, '');
    const instapay = clean(b.instapay, 80);
    const holdHours = Number(b.holdHours);
    if (wallet && !/^01[0-25]\d{8}$/.test(wallet)) throw new HttpError(400, 'badWallet');
    if (instapay && !/^[\w.+-]+@[\w.-]+$|^01[0-25]\d{8}$/.test(instapay)) throw new HttpError(400, 'badInstapay');
    if (!Number.isInteger(holdHours) || holdHours < 1 || holdHours > 240) throw new HttpError(400, 'badHoldHours');
    store.mutate((db) => { db.paySettings = { wallet, instapay, holdHours }; });
    res.locals.summary = enAr('Payment details changed', 'بيانات الدفع اتغيرت');
    res.json(paySettings());
  });

  // ---------- Transfers checked by the shop (owner's decisions, 28 Nov: QA #30, comments 1 and 2) ----------
  // The customer uploads a screenshot of the transfer; the shop types the amount that arrived and confirms it once
  // more (it can't be corrected afterwards; who confirmed is kept). The amounts add up: less than the total leaves the
  // order waiting, with a fresh hold from the first payment; the total or more makes it paid, the extra goes to the
  // customer's wallet. A team member's entry more than 5% over the amount due waits for Management under Approvals,
  // and nothing counts until then. An order not paid when its hold ends cancels itself; a part payment then becomes
  // credit. The wallet is kept by mobile number.
  const OVER_LIMIT = 0.05;
  /** A place of the cash book chosen with a payment or a refund: one in use, or none (then the way they paid decides). */
  const placeChosen = (id) => {
    if (id === undefined || id === null || id === '') return null;
    if (!finance.placesOf(store.db).some((x) => x.id === id && !x.archived)) throw new HttpError(400, 'badPlace');
    return String(id);
  };
  const holdMs = () => (Number(paySettings().holdHours) || 24) * 3600e3;
  const receivedOf = (o) => round2(((o.payment && o.payment.received) || []).reduce((n, r) => n + (Number(r.amount) || 0), 0));
  const walletKey = (phone) => normalizeEgyptMobile(phone) || null;
  /** Credit added to (or taken from) a customer's wallet, inside store.mutate. */
  function walletMove(db, phone, amount, why, extra = {}) {
    const key = walletKey(phone);
    if (!key || !amount) return null;
    db.wallets = db.wallets || {};
    const w = db.wallets[key] || (db.wallets[key] = { balance: 0, entries: [] });
    w.balance = round2(w.balance + amount);
    w.entries.push({ id: crypto.randomBytes(6).toString('hex'), amount: round2(amount), at: new Date().toISOString(), why, ...extra });
    if (w.entries.length > 200) w.entries = w.entries.slice(-200);
    return w;
  }
  const walletOf = (phone) => { const k = walletKey(phone); return (k && (store.db.wallets || {})[k]) || { balance: 0, entries: [] }; };
  /**
   * An account sees its store credit only once its mobile number is confirmed by a code (owner's decision, 29 Nov 2026:
   * #57): anyone can sign up with someone else's number, so until then the balance, the order numbers it came from and
   * the credit taken off at checkout stay hidden, in every payment mode. No code (OTP) is sent yet, so no account is
   * confirmed; the shop still sees and uses the credit from the dashboard.
   */
  // (Confirmed for that very number: `phoneConfirmedFor` is the mobile the code was sent to. An account that changes
  // its mobile is unconfirmed again until the new number gets its own code; it saw, and could spend, the credit of
  // whatever number it typed. #98)
  const phoneConfirmed = (me) => !!(me && me.phone && me.phoneConfirmedAt && me.phoneConfirmedFor && walletKey(me.phoneConfirmedFor) === walletKey(me.phone));
  /** The wallet an order's used credit goes back to: the one it was taken from (orders before #98: the delivery mobile). */
  const creditHome = (o) => o.creditFrom || (o.customer && o.customer.phone);
  /** The credit a signed-in customer's wallet takes off this total (paying in advance, a confirmed mobile), or 0. */
  function creditFor(req, total) {
    if (!(total > 0)) return 0;
    const me = currentCustomer(req);
    if (!phoneConfirmed(me)) return 0;
    const bal = walletOf(me.phone).balance || 0;
    return bal > 0 ? round2(Math.min(bal, total)) : 0;
  }
  /** The amount typed in the dashboard: a number above 0, at most 1,000,000. */
  /**
   * An amount read exactly as typed, as refunds are (QA #44, #58): Arabic or Western digits, one decimal mark ("." ","
   * or "٫"), at most two decimals; "1,5" is 1.5, not 15, and "-50" or "4 25" are refused, never guessed.
   */
  const exactMoney = (v, { signed = false } = {}) => {
    if (typeof v === 'number') return Number.isFinite(v) && Math.abs(v) <= 1e6 && round2(v) === v ? v : NaN;
    // (The dashboard's one rule for a comma: "1,250" is 1,250. "1,5" is 1.50 on the screen, which asks «قصدك ١٫٥٠
    // ج.م.؟» and sends the answer as a plain number: as text here it is one nobody was asked about, and refused. QA #76.)
    if (commaAsDecimal(v, { signed })) return NaN;
    const x = amountText(String(v == null ? '' : v), { signed });
    return x !== null && (signed ? /^-?\d{1,7}(\.\d{1,2})?$/ : /^\d{1,7}(\.\d{1,2})?$/).test(x) ? Number(x) : NaN;
  };
  const paidAmount = (v) => {
    const n = exactMoney(v);
    if (!Number.isFinite(n) || n <= 0 || n > 1e6) throw new HttpError(400, 'badAmount');
    return round2(n);
  };
  function paymentCheck(o, amount, { reopen = false } = {}) {
    if (!isPrepaid(o)) throw new HttpError(409, 'notWaitingPayment');
    if (o.payment.status === 'paid') throw new HttpError(409, 'alreadyPaid');
    if (o.cancelled && !reopen) throw new HttpError(409, 'orderCancelled');
    return round2(receivedOf(o) + amount);
  }
  /** Over 5% above the amount due, counting what came before. */
  const overLimit = (o, amount) => round2(receivedOf(o) + amount) > round2(Number(o.payment.amount) * (1 + OVER_LIMIT));
  /** Records an amount that arrived (inside store.mutate); returns what it did. */
  function recordPayment(o, amount, req, { reopen = false } = {}) {
    paymentCheck(o, amount, { reopen });
    const now = new Date();
    if (o.cancelled && reopen) { o.cancelledBefore = [...(o.cancelledBefore || []), o.cancelled].slice(-5); delete o.cancelled; }
    const p = o.payment;
    // (Where it arrived, as chosen by whoever confirmed it: the cash book counts it in that place.)
    const placeId = placeChosen(req.body && req.body.placeId);
    p.received = [...(p.received || []), { id: crypto.randomUUID() /* acct: its own id, §5.1 */, amount, at: now.toISOString(), ...(placeId ? { placeId } : {}), by: req.adminWho ? req.adminWho.id : null, name: whoName(req), ...(req.adminWho && req.adminWho.approvalId ? { approvedBy: req.adminWho.approvedBy || null } : {}) }];
    p.notFound = null;
    const got = receivedOf(o);
    const due = round2(Number(p.amount) || 0);
    if (got + 0.004 >= due) {
      p.status = 'paid';
      p.paidAt = now.toISOString();
      // The delivery date counts from the confirmed payment (owner, 28 Nov).
      if (o.delivery) o.delivery = { ...o.delivery, ...deliveryFor(o.delivery.speed, now), ...(o.delivery.sampleDays ? { sampleDays: o.delivery.sampleDays } : {}), fromPayment: true };
      const extra = round2(got - due);
      if (extra > 0) walletMove(store.db, o.customer && o.customer.phone, extra, 'overpaid', { orderNo: o.number });
      paidNow(o.id);
      return { status: 'paid', extra: extra > 0 ? extra : 0 };
    }
    p.status = 'partial';
    // A fresh hold from the first payment (owner, 28 Nov).
    p.dueAt = new Date(Date.parse(p.received[0].at) + holdMs()).toISOString();
    return { status: 'partial', left: round2(due - got) };
  }
  // A transfer's screenshot from the customer's order page (an image, made a JPEG here; ten at most per order).
  app.post('/api/orders/:id/proof', express.raw({ type: ['image/*', 'application/octet-stream'], limit: '12mb' }), asyncRoute(async (req, res) => {
    let order = customerOrderFor(req, req.params.id);
    if (!waitsForPayment(order) || order.cancelled) throw new HttpError(409, 'notWaitingPayment');
    if (!Buffer.isBuffer(req.body) || req.body.length < 100) throw new HttpError(400, 'badImage');
    if ((order.payment.proofs || []).length >= 10) throw new HttpError(429, 'tooManyProofs');
    let jpg;
    try {
      jpg = await sharp()(req.body, { limitInputPixels: 60e6 }).rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
    } catch (e) { throw new HttpError(400, 'badImage'); }
    let n = 0;
    store.mutate(() => {
      const o = store.getOrder(order.id);
      if (!waitsForPayment(o) || o.cancelled) throw new HttpError(409, 'notWaitingPayment');
      o.payment.proofs = o.payment.proofs || [];
      n = o.payment.proofs.length + 1;
      const dir = path.join(dataDir, 'payproofs', o.id);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${n}.jpg`), jpg);
      o.payment.proofs.push({ n, at: new Date().toISOString(), hash: crypto.createHash('sha256').update(jpg).digest('hex') });
      o.payment.notFound = null;
      if (o.payment.status === 'awaiting') o.payment.status = 'checking';
      order = o;
    });
    // Management is told a transfer waits, like a new order (owner, 28 Nov).
    notify.transferWaiting(order, { origin: linkBase(req) }).catch((e) => console.warn('[notify] transfer', e.message));
    res.json(customerOrder(order, payFor(order), coverLink));
    // Read in the background, for the team's payment box (#103, 3c; Management's yes, 30 Nov). It never confirms
    // anything: the team still confirms that the money arrived (Finance), and more than 5% over waits for Management.
    readShot(order.id, n, jpg).catch((e) => console.warn('[transfer read]', e.message));
  }));
  /**
   * A transfer screenshot, read by the AI: what is written in it and what to look at (the amount against what is
   * due, a number that isn't ours, a date before the order, the same receipt on another order, an edited look). Kept
   * on the screenshot (`shotRead`: hidden from people who don't see amounts); the same picture is read once.
   */
  async function readShot(orderId, n, jpg) {
    if (!transferReader.enabled()) return;
    const hash = crypto.createHash('sha256').update(jpg).digest('hex');
    const cached = (store.db.shotReads || {})[hash];
    let raw = cached && cached.raw;
    let failed = null;
    if (!raw) {
      if (limiter.hit('shotReadAll:*', LIMITS.shotReadAll) || !takeShopBudget('shotRead', LIMITS.shotReadAll[0].max)) failed = 'limit';
      else {
        try {
          raw = await transferReader.read(jpg);
        } catch (e) {
          failed = e.kind || 'failed';
        }
      }
    }
    store.mutate((db) => {
      const o = db.orders && store.getOrder(orderId);
      const shot = o && o.payment && (o.payment.proofs || []).find((x) => x.n === n);
      if (!shot) return;
      if (!raw) { shot.shotRead = { error: failed, at: new Date().toISOString() }; return; }
      if (!cached) {
        db.shotReads ||= {};
        db.shotReads[hash] = { raw, at: new Date().toISOString() };
        // (The latest 2,000 kept.)
        const all = Object.entries(db.shotReads).sort((x, y) => (x[1].at < y[1].at ? -1 : 1));
        for (const [k] of all.slice(0, Math.max(0, all.length - 2000))) delete db.shotReads[k];
      }
      const st = paySettings();
      const others = [];
      for (const x of store.listOrders()) {
        if (x.id === o.id || !x.payment) continue;
        for (const pr of x.payment.proofs || []) others.push({ orderNumber: x.number, reference: pr.shotRead && pr.shotRead.reference, hash: pr.hash });
      }
      const checked = transferReader.check(raw, { due: Number(o.payment.amount) || 0, orderAt: o.createdAt, shopTo: [st.wallet, st.instapay].filter(Boolean), others, hash, today: accounting.localDay(new Date().toISOString()) });
      shot.shotRead = { ...checked, lines: { en: transferReader.messages(checked, 'en'), ar: transferReader.messages(checked, 'ar') }, at: new Date().toISOString() };
    });
  }
  // ---------- Get help: the customer's problem reports (owner's option B, 29 Nov) ----------
  const problemText = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
  const problemOf = (o, pid) => {
    const p = (o.problems || []).find((x) => x.id === pid);
    if (!p) throw new HttpError(404, 'problemGone');
    return p;
  };
  const problemPhoto = (orderId, pid, n) => path.join(dataDir, 'problems', orderId, `${pid}-${n}.jpg`);
  app.post('/api/orders/:id/problems', express.json({ limit: '8kb' }), (req, res) => {
    rateLimit(req, 'problems');
    const order = customerOrderFor(req, req.params.id);
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    if (!PROBLEM_KINDS.includes(b.kind)) throw new HttpError(400, 'problemKind');
    const note = problemText(b.note, 1000);
    if (b.kind === 'other' && !note) throw new HttpError(400, 'problemNote');
    const itemId = b.itemId == null || b.itemId === '' ? null : String(b.itemId);
    if (itemId && !order.items.some((i) => i.id === itemId)) throw new HttpError(400, 'problemItem');
    // #337: an item of several pieces (or packs) asks how many have the problem: [{ key, qty }], whole packs, from 1 to the
    // line's count. One piece or one pack, a names list or a photo set: none (ignored).
    const reported = itemId ? order.items.find((i) => i.id === itemId) : null;
    let pieces = null;
    if (reported && remakePieces.takesPieces(reported)) {
      const c = remakePieces.clean(reported, b.pieces);
      if (c.error) throw new HttpError(400, 'problemPieces');
      pieces = c.pieces;
    }
    // #337 R2: a names list or a photo set of more than one piece: which names (`rows`, from 0) or photos (`prints`,
    // [{ n, copies }]) have the problem. Stored as given, each name as it reads today (and the list's version).
    let ticks = {};
    const listNow = reported && reported.merge ? listRows(reported) : null;
    const tk = reported ? remakeTicks.kindOf(reported, listNow ? listNow.length : undefined) : null;
    if (tk === 'names') {
      const c = listNow ? remakeTicks.cleanRows(b.rows, listNow.length) : { error: 'rows' };
      if (c.error) throw new HttpError(400, 'problemPieces');
      ticks = { rows: remakeTicks.rowsWithNames(c.rows, listNow), listVersion: (store.getDesign(reported.designId) || {}).version || 1 };
    } else if (tk === 'photos') {
      const c = remakeTicks.cleanPhotos(reported, b.prints);
      if (c.error) throw new HttpError(400, 'problemPieces');
      ticks = { prints: c.photos };
    }
    let saved;
    let problem;
    store.mutate(() => {
      const o = store.getOrder(order.id);
      if (!helpOf(o, Date.now(), itemId || undefined).open) throw new HttpError(409, 'helpClosed');
      o.problems = o.problems || [];
      if (o.problems.length >= 5) throw new HttpError(429, 'tooManyProblems');
      // (One open report per item, or for the whole order: more goes into it.)
      if (o.problems.some((p) => p.status !== 'solved' && (p.itemId || null) === itemId)) throw new HttpError(409, 'problemOpen');
      const now = new Date().toISOString();
      problem = { id: crypto.randomBytes(6).toString('hex'), at: now, itemId, kind: b.kind, note, ...(pieces ? { pieces } : {}), ...ticks, photos: [], notes: [], status: 'new', resolution: null, history: [{ status: 'new', at: now }] };
      o.problems.push(problem);
      saved = o;
    });
    notify.problemReported(saved, problem, { origin: linkBase(req) }).catch((e) => console.warn('[notify] problem', e.message));
    res.status(201).json({ problemId: problem.id, order: customerOrder(saved, payFor(saved), coverLink) });
  });
  app.post('/api/orders/:id/problems/:pid/photos', express.raw({ type: ['image/*', 'application/octet-stream'], limit: '12mb' }), asyncRoute(async (req, res) => {
    rateLimit(req, 'problemPhotos');
    let order = customerOrderFor(req, req.params.id);
    const p0 = problemOf(order, req.params.pid);
    if (p0.status === 'solved') throw new HttpError(409, 'problemSolved');
    if ((p0.photos || []).length >= 4) throw new HttpError(429, 'tooManyReportPhotos');
    if (!Buffer.isBuffer(req.body) || req.body.length < 100) throw new HttpError(400, 'badImage');
    let jpg;
    try {
      jpg = await sharp()(req.body, { limitInputPixels: 60e6 }).rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
    } catch (e) { throw new HttpError(400, 'badImage'); }
    store.mutate(() => {
      const o = store.getOrder(order.id);
      const p = problemOf(o, req.params.pid);
      if (p.status === 'solved') throw new HttpError(409, 'problemSolved');
      p.photos = p.photos || [];
      if (p.photos.length >= 4) throw new HttpError(429, 'tooManyReportPhotos');
      const n = p.photos.reduce((m, x) => Math.max(m, x.n), 0) + 1;
      fs.mkdirSync(path.dirname(problemPhoto(o.id, p.id, n)), { recursive: true });
      fs.writeFileSync(problemPhoto(o.id, p.id, n), jpg);
      p.photos.push({ n, at: new Date().toISOString() });
      order = o;
    });
    res.json({ order: customerOrder(order, payFor(order), coverLink) });
  }));
  app.post('/api/orders/:id/problems/:pid/notes', express.json({ limit: '4kb' }), (req, res) => {
    rateLimit(req, 'problems');
    let order = customerOrderFor(req, req.params.id);
    const text = problemText((req.body || {}).text, 1000);
    if (!text) throw new HttpError(400, 'problemNote');
    store.mutate(() => {
      const o = store.getOrder(order.id);
      const p = problemOf(o, req.params.pid);
      if (p.status === 'solved') throw new HttpError(409, 'problemSolved');
      p.notes = [...(p.notes || []), { at: new Date().toISOString(), by: 'customer', text }].slice(-30);
      order = o;
    });
    res.json({ order: customerOrder(order, payFor(order), coverLink) });
  });
  app.get('/api/orders/:id/problems/:pid/photos/:n', (req, res) => {
    const order = customerOrderFor(req, req.params.id);
    const p = problemOf(order, req.params.pid);
    const n = Number(req.params.n);
    if (!(p.photos || []).some((x) => x.n === n)) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'private, max-age=3600');
    res.sendFile(problemPhoto(order.id, p.id, n));
  });
  // Management's side: the list (newest first), a report's photos, and its answer (looking, a reply, solved).
  const adminProblem = (o, p, req) => {
    const idx = p.itemId ? o.items.findIndex((i) => i.id === p.itemId) : -1;
    const h = helpOf(o);
    return {
      ...publicProblem(o, p, null),
      photos: (p.photos || []).map((ph) => ({ n: ph.n, at: ph.at, url: `/api/admin/orders/${o.id}/problems/${p.id}/photos/${ph.n}` })),
      notes: (p.notes || []).map((x) => ({ at: x.at, by: x.by === 'customer' ? 'customer' : 'shop', ...(x.byName ? { byName: x.byName } : {}), text: x.text })),
      history: (p.history || []).map((x) => ({ status: x.status, at: x.at, ...(x.by ? { by: x.by } : {}), ...(x.resolution ? { resolution: x.resolution } : {}), ...(x.reason ? { reason: x.reason } : {}), ...(x.note ? { note: x.note } : {}) })),
      orderId: o.id, orderNo: o.number,
      customer: { name: (o.customer && o.customer.name) || '', phone: (o.customer && o.customer.phone) || '' },
      deliveredAt: (o.shipment && o.shipment.deliveredAt) || null,
      withinDays: h.open,
      // (A refund needs a paid order: said on the report itself, also when it is about the whole order. QA #104.)
      orderPaid: Boolean(o.payment && o.payment.status === 'paid'),
      // (Whether a refund's email really goes now: its confirm says so, #278.)
      emailsCustomer: Boolean(o.customer && String(o.customer.email || '').trim() && notify.emailReady()),
      item: idx >= 0 ? adminItem(o, o.items[idx], idx) : null,
      // (The printer or workshop that made the piece last: named in «اعملها تاني»'s «على حساب مين؟». #277.)
      madeBy: idx >= 0 ? lastMaker(o.items[idx]) : null,
    };
  };
  /**
   * A planned item's makers (#277 re-test): each job of its plan with the printer or workshop that made it last
   * ({ job, houseId, houseName }), in the plan's order; jobs never sent are left out.
   */
  const planMakers = (it) => (it && it.plan ? it.plan.jobs.map((job) => {
    const t = (job.house && job.house.houseId && job.house) || (job.trips || []).filter((x) => x && x.houseId).slice(-1)[0];
    return t ? { job, houseId: t.houseId, houseName: t.houseName || null } : null;
  }).filter(Boolean) : []);
  /** Several makers named once each: «مطبعة القاهرة + ورشة التطريز». */
  const makersName = (list) => [...new Set(list.map((m) => m.houseName).filter(Boolean))].join(' + ') || null;
  /** The printer or workshop that made an item last ({ houseId, houseName }), or null. A planned item: all its makers. */
  const lastMaker = (it) => {
    const t = (it.house && it.house.houseId && it.house) || (it.houseDone && it.houseDone.houseId && it.houseDone) || (it.houseTrips || []).filter((x) => x && x.houseId).slice(-1)[0];
    if (t) return { houseId: t.houseId, houseName: t.houseName || null };
    const made = planMakers(it);
    return made.length ? { houseId: made[made.length - 1].houseId, houseName: makersName(made) } : null;
  };
  app.get('/api/admin/problems', (req, res, next) => requireAdmin(req, res, next), (req, res) => {
    const list = [];
    for (const o of store.listOrders()) for (const p of o.problems || []) list.push(adminProblem(o, p, req));
    list.sort((a, b) => String(b.at).localeCompare(String(a.at)));
    const counts = { new: 0, looking: 0, solved: 0 };
    for (const p of list) counts[p.status] = (counts[p.status] || 0) + 1;
    res.json({ problems: list, counts });
  });
  app.get('/api/admin/orders/:orderId/problems/:pid/photos/:n', (req, res, next) => requireAdmin(req, res, next), (req, res) => {
    const order = orderFor(req);
    const p = problemOf(order, req.params.pid);
    const n = Number(req.params.n);
    if (!(p.photos || []).some((x) => x.n === n)) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'private, max-age=3600');
    res.sendFile(problemPhoto(order.id, p.id, n));
  });
  // Closing a report with nothing done asks why (owner, 30 Nov: issue #90): one of these, with a note for "something else".
  const PROBLEM_CLOSE_WHY = {
    whatsapp: { en: 'Sorted out on WhatsApp', ar: 'اتحلت على واتساب' },
    customerOk: { en: 'The customer said it is fine', ar: 'العميل قال خلاص' },
    notOurs: { en: 'Not a printing or shop fault', ar: 'مش من الطباعة ولا من عندنا' },
    other: { en: 'Something else', ar: 'حاجة تانية' },
  };
  app.patch('/api/admin/orders/:orderId/problems/:pid', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '4kb' }), (req, res) => {
    const b = req.body || {};
    const order = orderFor(req);
    problemOf(order, req.params.pid);
    if (b.status !== undefined && !['looking', 'solved'].includes(b.status)) throw new HttpError(400, 'badStatus', { list: 'looking, solved' });
    if (b.resolution !== undefined && !PROBLEM_ENDS.includes(b.resolution)) throw new HttpError(400, 'badStatus', { list: PROBLEM_ENDS.join(', ') });
    const reply = problemText(b.reply, 1000);
    if (b.status === undefined && !reply) throw new HttpError(400, 'problemNote');
    // How it ends: closed with nothing done needs its reason (issue #90); "refunded" and "made again" must be true (QA #89).
    const end = b.status === 'solved' ? (b.resolution || 'none') : null;
    const why = end === 'none' && typeof b.reason === 'string' ? b.reason : '';
    const whyNote = end === 'none' ? problemText(b.note, 500) : '';
    if (end === 'none') {
      if (!Object.prototype.hasOwnProperty.call(PROBLEM_CLOSE_WHY, why)) throw new HttpError(400, 'problemCloseWhy');
      if (why === 'other' && !whyNote) throw new HttpError(400, 'problemCloseNote');
    }
    // (A refund is for those who handle payments, as the dashboard's «رجّع فلوس» is.)
    if (end === 'refunded' && !(req.adminWho && req.adminWho.perms && req.adminWho.perms.has('payments'))) throw new HttpError(403, 'noPermission');
    let out;
    let told = null;
    let saidEn = '';
    let saidAr = '';
    store.mutate(() => {
      const o = store.getOrder(order.id);
      const p = problemOf(o, req.params.pid);
      const now = new Date().toISOString();
      const who = whoName(req);
      const changes = Boolean(b.status && (b.status !== p.status || (b.status === 'solved' && end !== p.resolution)));
      if (changes && end === 'refunded' && !(refundedOf(o) > 0)) throw new HttpError(409, 'problemRefundFirst');
      if (changes && end === 'remade') {
        // (Sent back to be made after the report came: a new piece after delivery, `again`, or simply made again before it.)
        const it = p.itemId ? o.items.find((i) => i.id === p.itemId) : null;
        const since = (at) => Boolean(at) && String(at) >= String(p.at);
        if (!it || !((it.again && since(it.again.at)) || (it.history || []).some((h) => (h.status === 'queued' || h.status === 'printing') && since(h.at)))) throw new HttpError(409, 'problemRemakeFirst');
      }
      if (reply) p.notes = [...(p.notes || []), { at: now, by: 'shop', byName: who, text: reply }].slice(-30);
      let closed = '';
      if (changes) {
        p.status = b.status;
        p.resolution = b.status === 'solved' ? end : null;
        p.history = [...(p.history || []), { status: p.status, at: now, by: who, ...(p.resolution ? { resolution: p.resolution } : {}), ...(end === 'none' ? { reason: why, ...(whyNote ? { note: whyNote } : {}) } : {}) }].slice(-30);
        if (end === 'none') closed = why;
      }
      const whyEn = closed ? `: ${PROBLEM_CLOSE_WHY[closed].en}${whyNote ? ` (${whyNote})` : ''}` : '';
      const whyAr = closed ? `: ${PROBLEM_CLOSE_WHY[closed].ar}${whyNote ? ` (${whyNote})` : ''}` : '';
      // (What the customer is told by email: the reply, and the report's new state. Owner, 29 Nov: QA #80 point 2.)
      told = { order: o, reply, status: changes ? p.status : '', resolution: changes ? p.resolution : null, itemId: p.itemId || null };
      saidEn = `#${o.number}: ${closed ? `closed without action${whyEn}` : p.status === 'solved' ? `solved (${p.resolution})` : p.status}${reply ? ', replied' : ''}`;
      saidAr = `\u2066#${o.number}\u2069: ${closed ? `اتقفلت من غير إجراء${whyAr}` : p.status === 'solved' ? `اتحلت (${{ remade: 'هتتعمل تاني', refunded: 'اترجعت الفلوس', none: 'مفيش حاجة تتعمل' }[p.resolution]})` : p.status === 'looking' ? 'بنراجعها' : 'جديدة'}${reply ? '، واترد عليها' : ''}`;
      out = adminProblem(o, p, req);
    });
    res.locals.summary = enAr(`Customer problem ${saidEn}`, `مشكلة عميل ${saidAr}`);
    if (told && (told.reply || told.status) && typeof notify.problemAnswered === 'function') {
      notify.problemAnswered(forCustomer(told.order), { reply: told.reply, status: told.status, resolution: told.resolution, item: told.itemId ? told.order.items.find((i) => i.id === told.itemId) : null }, { origin: linkBase(req) })
        .catch((e) => console.warn('[notify] problem answered', e.message));
    }
    res.json(out);
  });
  app.get('/api/admin/orders/:orderId/proofs/:n', (req, res, next) => requireAdmin(req, res, next), (req, res) => {
    const order = orderFor(req);
    const n = Number(req.params.n);
    if (!Number.isInteger(n) || !(order.payment && (order.payment.proofs || []).some((x) => x.n === n))) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'private, no-store');
    res.sendFile(path.join(dataDir, 'payproofs', order.id, `${n}.jpg`));
  });
  // The amount that arrived (confirmed in the page first). Over 5% by a team member: Approvals (APPROVAL_CHECKS).
  app.post('/api/admin/orders/:orderId/payments', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '1kb' }), (req, res) => {
    const b = req.body || {};
    const amount = paidAmount(b.amount);
    let order = orderFor(req);
    let out;
    store.mutate(() => {
      const o = store.getOrder(order.id);
      out = recordPayment(o, amount, req, { reopen: b.reopen === true });
      order = o;
    });
    res.locals.summary = enAr(`Recorded EGP ${amount} for order #${order.number}`, `سجّل ${amount} ج.م. للطلب #${order.number}`);
    // The customer is told: paid (with the new delivery date), or what is left and until when (QA #61).
    if (out.status === 'paid') notify.paymentConfirmed(forCustomer(order), { origin: linkBase(req) }).catch((e) => console.warn('[notify] paid', e.message));
    else if (out.status === 'partial') notify.paymentPartial(forCustomer(order), { origin: linkBase(req), left: out.left, dueAt: order.payment.dueAt }).catch((e) => console.warn('[notify] partial', e.message));
    res.json({ ...out, payment: order.payment, received: receivedOf(order) });
  });
  app.post('/api/admin/orders/:orderId/payments/not-found', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '1kb' }), (req, res) => {
    let order = orderFor(req);
    store.mutate(() => {
      const o = store.getOrder(order.id);
      if (!waitsForPayment(o) || o.cancelled) throw new HttpError(409, 'notWaitingPayment');
      o.payment.notFound = new Date().toISOString();
      if (o.payment.status === 'checking') o.payment.status = receivedOf(o) ? 'partial' : 'awaiting';
      order = o;
    });
    res.locals.summary = enAr(`Transfer not found yet for order #${order.number}`, `التحويل لسه ما وصلش للطلب #${order.number}`);
    res.json({ payment: order.payment });
  });
  // The signed-in customer's own wallet (the account page).
  app.get('/api/account/wallet', (req, res) => {
    const me = currentCustomer(req);
    if (!me) throw new HttpError(401, 'acctSignIn');
    // Nothing about credit before the mobile number is confirmed (#57).
    if (!phoneConfirmed(me)) return res.json({ balance: 0, entries: [] });
    const w = walletOf(me.phone);
    res.json({ balance: w.balance || 0, entries: (w.entries || []).slice(-50).reverse().map((e) => ({ amount: e.amount, at: e.at, why: e.why, ...(e.orderNo ? { orderNo: e.orderNo } : {}) })) });
  });
  // The customer's wallet, by mobile (Customers tab); only Management adds or corrects credit by hand (owner, 28 Nov).
  app.get('/api/admin/wallets/:phone', (req, res, next) => requireAdmin(req, res, next), (req, res) => {
    if (!walletKey(req.params.phone)) throw new HttpError(400, 'badPhone');
    res.json(walletOf(req.params.phone));
  });
  app.post('/api/admin/wallets/:phone', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '2kb' }), (req, res) => {
    const b = req.body || {};
    if (!walletKey(req.params.phone)) throw new HttpError(400, 'badPhone');
    const n = exactMoney(b.amount, { signed: true }); // (exactly as typed: QA #58)
    if (!Number.isFinite(n) || !n || Math.abs(n) > 1e6) throw new HttpError(400, 'badAmount');
    const note = shortText(b.note, 200);
    if (!note) throw new HttpError(400, 'walletNoteNeeded');
    let w;
    store.mutate((db) => {
      const cur = walletOf(req.params.phone);
      if (round2(cur.balance + n) < 0) throw new HttpError(409, 'walletBelowZero');
      w = walletMove(db, req.params.phone, n, 'manual', { note, name: whoName(req), ...(b.orderId && UUID_RE.test(String(b.orderId)) ? { orderId: b.orderId } : {}) });
    });
    res.locals.summary = enAr(`Wallet ${req.params.phone}: ${n > 0 ? '+' : ''}${n} (${note})`, `المحفظة ${req.params.phone}: ${n > 0 ? '+' : ''}${n} (${note})`);
    res.json(w);
  });
  /**
   * A transfer recorded by mistake, taken back by Management (QA #58; kept with the order and in the Activity log, as a
   * refund removed is): the order waits for its money again, and credit an overpayment gave is taken back too, while
   * the customer hasn't spent it.
   */
  app.delete('/api/admin/orders/:orderId/payments/:n', (req, res, next) => requireAdmin(req, res, next), (req, res) => {
    let order = orderFor(req);
    const n = Number(req.params.n);
    let gone;
    store.mutate((db) => {
      const o = store.getOrder(order.id);
      const p = o.payment || {};
      if (!isPrepaid(o) || !Array.isArray(p.received) || !Number.isInteger(n) || n < 0 || n >= p.received.length) throw new HttpError(404, 'notFound');
      const due = round2(Number(p.amount) || 0);
      const before = receivedOf(o);
      gone = p.received[n];
      if (gone && gone.at) acct.lockCheck(finance.dayOf(gone.at)); // (month lock, #181 review)
      const after = round2(before - (Number(gone.amount) || 0));
      const credited = round2(Math.max(0, before - due) - Math.max(0, after - due));
      if (credited > 0) {
        const key = walletKey(o.customer && o.customer.phone);
        const w = key && (db.wallets || {})[key];
        if (!w || w.balance + 0.004 < credited) throw new HttpError(409, 'paymentCreditSpent', { amount: credited });
        walletMove(db, o.customer.phone, -credited, 'paymentFix', { orderNo: o.number });
      }
      p.received = p.received.filter((_, i) => i !== n);
      p.receivedRemoved = [...(p.receivedRemoved || []), { ...gone, removedAt: new Date().toISOString(), removedBy: whoName(req) }].slice(-20);
      if (after + 0.004 < due) {
        p.status = after > 0 ? 'partial' : (p.proofs || []).length ? 'checking' : 'awaiting';
        p.paidAt = null;
        // (A fresh hold from now, so the order doesn't cancel itself the minute the mistake is put right.)
        if (!o.cancelled) p.dueAt = new Date(Date.now() + holdMs()).toISOString();
      }
      order = o;
    });
    res.locals.summary = enAr(`Took back a recorded transfer of ${moneyIn(gone.amount, 'en')} on order #${order.number}`, `شال تحويل متسجّل ${moneyIn(gone.amount, 'ar')} من الطلب #${order.number}`);
    res.json({ payment: order.payment });
  });
  /** Unpaid orders whose hold has ended cancel themselves; a part payment becomes credit (owner, 28 Nov). */
  /** A cancelled order's gifts from stock never left: back to stock (by hand or when the payment hold ends). */
  function extrasBack(db, o) {
    for (const ex of o.extras || []) {
      const mv = ex.moveId && (db.stockMoves || []).find((x) => x.id === ex.moveId && !x.undone);
      if (mv) stock.undoMove(db, mv, o.cancelled.at);
    }
  }
  function expireUnpaid() {
    const now = Date.now();
    const due = store.listOrders().filter((o) => isPrepaid(o) && !o.cancelled && o.payment.status !== 'paid' && o.payment.dueAt && Date.parse(o.payment.dueAt) < now);
    if (!due.length) return;
    const ended = [];
    store.mutate((db) => {
      for (const x of due) {
        const o = store.getOrder(x.id);
        if (!o || o.cancelled || o.payment.status === 'paid' || Date.parse(o.payment.dueAt) >= now) continue;
        ended.push(o);
        o.cancelled = { at: new Date().toISOString(), by: 'system', reason: 'notPaid', auto: true };
        o.payment.status = 'expired';
        // (Its pieces go back on the shelf: QA #46, #50.)
        const back = stockBack(db, o);
        if (back.length) o.cancelled.restocked = back;
        // (And the gifts packed with it, as a cancel by hand does: they stayed out of stock, counted as used. QA #95.)
        extrasBack(db, o);
        const part = receivedOf(o);
        if (part > 0) { walletMove(db, o.customer && o.customer.phone, part, 'partNotCompleted', { orderNo: o.number }); o.payment.toCredit = part; }
        // (Credit it used goes back to the wallet it came from.)
        if (o.creditUsed > 0) { walletMove(db, creditHome(o), o.creditUsed, 'creditBack', { orderNo: o.number }); o.cancelled.creditBack = o.creditUsed; }
      }
    });
    // The customer is told, by email when they gave one (QA #61).
    for (const o of ended) notify.orderCancelled(forCustomer(o), {}).catch((e) => console.warn('[notify] expired', e.message));
  }
  /**
   * #61 (the owner's choice C, point 4): a reminder email a few hours before an unpaid order's hold ends: 6 hours with
   * the 24-hour hold, a quarter of the hold when it is set shorter. Once per order (payment.remindedAt); not once part
   * has arrived, nor for paid, expired or cancelled orders; only customers who gave an email (customerEmail checks).
   */
  function remindUnpaid() {
    const now = Date.now();
    const due = store.listOrders().filter((o) => {
      if (!isPrepaid(o) || o.cancelled || !o.payment.dueAt || o.payment.remindedAt) return false;
      if (['paid', 'expired', 'partial'].includes(o.payment.status) || receivedOf(o) > 0) return false;
      const left = Date.parse(o.payment.dueAt) - now;
      const before = Math.min(6, (Number(o.payment.holdHours) || 24) / 4) * 3600e3;
      return left > 0 && left <= before && Boolean(o.customer && o.customer.email);
    });
    if (!due.length) return [];
    const sent = [];
    store.mutate(() => {
      for (const x of due) {
        const o = store.getOrder(x.id);
        if (!o || o.payment.remindedAt) continue;
        o.payment.remindedAt = new Date(now).toISOString();
        sent.push(o);
      }
    });
    for (const o of sent) notify.paymentReminder(forCustomer(o), {}).catch((e) => console.warn('[notify] reminder', e.message));
    return sent.map((o) => o.number);
  }
  if (cleanupEvery) setInterval(() => { try { expireUnpaid(); } catch (e) { console.warn('[expire unpaid]', e.message); } try { remindUnpaid(); } catch (e) { console.warn('[remind unpaid]', e.message); } }, 5 * 60e3).unref();

  // ---------- After a guest order: keep it on a new account (owner's OK, UX item 8, 26 Nov) ----------
  // The order page offers "Save your orders": the order's own name, mobile and email, and a password typed there.
  /**
   * The guest who placed this order: on the browser it was ordered from only. The order's link alone isn't enough: the
   * order page invites sharing it ("send me the order link on WhatsApp"), and whoever had it could make the
   * customer's account with their mobile and lock them out of it. (QA 26 Nov.)
   */
  function guestOwnerOf(req, order) {
    if (!order || order.customerId || !order.linkKey || !order.customer || !order.customer.phone) return false;
    // (The signed mark, never the link's own id and key: those are in the link.)
    return ordersHere(req).some(([id, key, placed]) => placed && id === order.id && sameSecret(key, order.linkKey));
  }
  /** The offer, when it applies: a guest's order, nobody signed in here, and no account with that mobile yet. */
  function accountOfferFor(req, order) {
    if (!guestOwnerOf(req, order) || currentCustomer(req)) return null;
    if ((store.db.customers || []).some((c) => c.phone === order.customer.phone)) return null;
    return { phone: order.customer.phone };
  }
  app.post('/api/orders/:id/account', express.json({ limit: '10kb' }), asyncRoute(async (req, res) => {
    const order = UUID_RE.test(String(req.params.id || '')) && store.getOrder(req.params.id);
    if (!order) throw new HttpError(404, 'orderNotFound');
    if (!guestOwnerOf(req, order)) throw new HttpError(403, 'orderLinkNeeded');
    const c = order.customer;
    const { fields, error } = customers.cleanSignup({ name: c.name, phone: c.phone, email: c.email || '', password: (req.body || {}).password });
    if (error) throw new HttpError(400, error);
    rateLimit(req, 'accountSignup');
    const { salt, hash } = customers.hashPassword(fields.password);
    // This browser's other guest orders from the same mobile go on the account too.
    const here = new Map(ordersHere(req).filter(([, , placed]) => placed).map(([id, key]) => [id, key]));
    const created = store.mutate((db) => {
      db.customers ||= [];
      if (db.customers.some((x) => x.phone === fields.phone)) throw new HttpError(409, 'acctPhoneTaken');
      const o = (db.orders || []).find((x) => x.id === order.id);
      if (!o || o.customerId) throw new HttpError(403, 'orderLinkNeeded');
      // (An email another account already has: the new account starts without one; it can be added on the account page.)
      const email = fields.email && !db.customers.some((x) => x.email === fields.email) ? fields.email : '';
      const cust = { id: crypto.randomUUID(), name: fields.name, phone: fields.phone, email, salt, passHash: hash, pv: 1, createdAt: new Date().toISOString() };
      // The order's delivery address is kept for next time, as for a signed-in customer's first order (QA 26 Nov).
      const oc = o.customer || {};
      if (oc.governorate && oc.address) cust.address = { governorate: oc.governorate, city: oc.city || '', address: oc.address, notes: oc.notes || '' };
      db.customers.push(cust);
      for (const x of db.orders || []) {
        const mine = x.id === o.id || (here.has(x.id) && x.linkKey && sameSecret(here.get(x.id), x.linkKey) && x.customer && x.customer.phone === fields.phone);
        if (mine && !x.customerId) x.customerId = cust.id;
      }
      return cust;
    });
    setSession(req, res, created);
    res.status(201).json({ customer: customers.publicCustomer(created) });
  }));

  // ---------- After the order: order again, drafts on the account, shipping ----------
  // Derived files that carry the old order's number or are cheap to make again.
  // (Every PDF made for printing carries the order's number on its label and title: made again for the new order, not
  // copied. QA 26 Nov: "Order again" printed POD-1011 on POD-1012's sheet.)
  const STALE_COPY = /^(\.saving\.lock|book-print\.pdf|book-cover\.pdf|fold-sheet-v[\d-]+\.pdf|.+-calendar(-marks)?\.pdf|.+-cut-(shape|contour)\.svg|.+-uv-white\.png|book-preview\.pdf|preview-v\d+\.pdf|merge-print(-marks)?\.pdf|merge-copies\.zip|photos-v\d+\.zip|.+-print(-marks)?\.pdf|.+-dtf-film\.pdf|booklet-(pdf|imposed)-v\d+\.pdf)$/;
  /** How many bytes a folder holds (its files, one level of sub-folders deep is plenty here). */
  function dirBytes(dir, depth = 0) {
    let n = 0;
    try {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const f = path.join(dir, e.name);
        if (e.isFile()) n += fs.statSync(f).size;
        else if (e.isDirectory() && depth < 2) n += dirBytes(f, depth + 1);
      }
    } catch (err) { /* gone */ }
    return n;
  }
  // The cart's key for one design (its upload token): changes how many from the cart.
  const DESIGN_KEY_RE = /^[a-f0-9]{48}$/;
  /** Plain items (glasses sold unprinted): 1 to this many in one cart item, on their page and with the cart's − / +. */
  const MAX_BLANK_QTY = 20;
  /** An exact copy of a saved design (files included), not ordered yet. Returns { design, token }. */
  function copyDesign(src) {
    const token = crypto.randomBytes(24).toString('hex');
    const copy = JSON.parse(JSON.stringify(src));
    Object.assign(copy, { id: crypto.randomUUID(), createdAt: new Date().toISOString(), status: 'ready', orderId: null, reorderOf: src.id });
    delete copy.uploadTokenHash;
    delete copy.cartKeyHash;
    delete copy.cartKey; // (the first visitor's «التسويق» key is not the copier's, #175)
    delete copy.orderedAt;
    delete copy.gift; // (a gift from Management ordered again is bought like any item)
    if (copy.kind === 'book') copy.uploadTokenHash = sha(token); // the book page edits with this token
    // One artwork (not a name list, book or set): the token is the cart's key to change how many.
    if ((!copy.kind || copy.kind === 'blank') && !copy.merge) copy.cartKeyHash = sha(token);
    // A name list: the copy's own key, kept with its new cart item.
    const listKey = copy.merge ? crypto.randomBytes(18).toString('base64url') : null;
    if (listKey) copy.listKeyHash = sha(listKey);
    else delete copy.listKeyHash;
    fs.cpSync(store.designDir(src.id), store.designDir(copy.id), { recursive: true, filter: (from) => !STALE_COPY.test(path.basename(from)) });
    store.createDesign(copy, {});
    return { design: copy, token, listKey };
  }
  /** What the cart keeps for a design (the same as the editor and book page put there). */
  /**
   * Several packs of one item (300 cards + 100 cards): the label a line shows says them all, "400 cards". It said the
   * first pack's, "100 cards", wherever only the label is shown (QA #105). null: one pack, or not packs.
   */
  const packsLabel = (d) => {
    const lines = (Array.isArray(d.quantities) ? d.quantities : []).filter((l) => l && Number(l.qty) > 0);
    if (!lines.length || !lines.every((l) => l.size && l.size.pack && Number(l.size.copies) > 0)) return null;
    const first = lines[0].size;
    const total = lines.reduce((n, l) => n + Number(l.qty) * Number(l.size.copies), 0);
    if (total === Number(first.copies) || !first.label || typeof first.label !== 'object') return null;
    const swap = (v) => (typeof v === 'string' && v.includes(String(first.copies)) ? v.replace(String(first.copies), String(total)) : null);
    const label = { en: swap(first.label.en), ar: swap(first.label.ar) };
    return label.en && label.ar ? label : null;
  };
  const cartEntry = (d, token, listKey = null) => ({
    designId: d.id,
    ...(d.kind === 'book' ? { bookId: d.bookId, editToken: token } : {}),
    ...(d.merge && listKey ? { listKey } : {}),
    ...((!d.kind || d.kind === 'blank') && !d.merge && DESIGN_KEY_RE.test(token || '') ? { designKey: token } : {}),
    // A plain item: as the product page puts it in the cart (no print sides; how many).
    ...(d.kind === 'blank' ? { kind: 'blank', qty: d.copies || 1 } : {}),
    productId: d.productId,
    productName: d.productName,
    colorName: d.color.name,
    sizeLabel: packsLabel(d) || d.size.label,
    sides: d.kind === 'blank' ? [] : d.sides.map((sd) => sd.name),
    price: d.price,
    // (A photo set's prints are of different sizes and prices: no "price each" in the cart.)
    ...(copiesOf(d) > 1 && d.kind !== 'photoset' ? { copies: copiesOf(d) } : {}),
    ...(d.quantities ? { quantities: d.quantities } : {}),
    ...(d.merge ? { merge: { count: d.merge.count } } : {}),
    // A side whose print file the shop replaced: its old mockup is out of date, the print file's picture is shown.
    previewUrl: d.kind === 'book' ? bookCoverUrl(d) : d.replaced && d.replaced[d.sides[0].id] ? `/files/designs/${d.id}/${d.sides[0].id}-proof.png?v=${d.version || 1}` : `/files/designs/${d.id}/${d.sides[0].id}-preview.png`,
    addedAt: new Date().toISOString(),
  });

  // Order again: an exact copy of every item, at today's prices, ready for the cart.
  // ---------- How many, changed from the cart (owner, 26 Nov) ----------
  // One artwork in one colour and size (or one pack): the cart's − / + changes the number without the editor. With the
  // cart's key (kept with the item) the design itself changes; without it (an item added before the key, or the
  // design was ordered) a copy is made at the new number, with its own key. Several sizes / colours, name lists, books
  // and photo sets still go through the editor.
  /** Copies in one pack of a size (1 for a size that isn't a pack). */
  const packSize = (z) => (z && z.pack && z.copies > 0 ? z.copies : 1);
  // A pack that counts copies (100 cards, 10 menus). Sizes marked as packs without a number of copies are physical
  // sizes or page counts (banners 100 × 50 or 200 × 100, a 100-page photo book): counted as pieces, never switched
  // for one another (as the editor counts them).
  const counted = (z) => Boolean(z && z.pack && typeof z.copies === 'number' && z.copies > 0);
  /**
   * The design's pieces as the cart counts them, or null when they change in the editor: one colour, and one size —
   * or, on a product that mixes sizes, packs of one family (500 + 4 × 100 envelopes).
   */
  function cartLines(d, product) {
    if (!d || d.kind || d.merge || !product) return null;
    const lines = d.quantities && d.quantities.length ? d.quantities : [{ color: d.color, size: d.size, qty: 1 }];
    const colourId = lines[0].color && lines[0].color.id;
    if (!lines.every((l) => l.color && l.color.id === colourId)) return null;
    const colour = product.colors.find((c) => c.id === colourId);
    const sizes = lines.map((l) => product.sizes.find((z) => z.id === (l.size && l.size.id)));
    if (!colour || sizes.some((z) => !z)) return null;
    // (Packs of one family mix on every product: owner, 26 Nov.)
    if (lines.length > 1 && !sizes.every((z) => counted(z) && z.family === sizes[0].family)) return null;
    const copies = lines.reduce((n, l, i) => n + (Number(l.qty) || 1) * packSize(sizes[i]), 0);
    return { lines, sizes, colour, size: sizes[0], copies };
  }
  /** A pack's family that can be printed in this colour now (the size itself first). */
  const packFamily = (product, d, size, colour) => [size, ...product.sizes.filter((z) => z !== size && counted(z) && z.family === size.family
    && finishesMod.offered(z, finishesOn) // (#340: a pack of 1,000 and more only while the finishes are switched on)
    && !catalog.unavailable(product, { colorId: colour.id, sizeId: z.id, sideIds: (d.sides || []).map((sd) => sd.id).filter((id) => id !== EMB) }))];
  /** One pack of each size of the family for this design (its sides, options, embroidery), or null when it can't be had. */
  const packPrices = (d, colour, family) => new Map(family.map((z) => [z.id, designPrice({ ...d, orderId: null, status: 'ready', quantities: [{ color: { id: colour.id }, size: { id: z.id }, qty: 1 }] })]));
  /**
   * The cheapest packs that make exactly `copies`: [{ size, qty }] and their price, or null: any mix of the family's
   * packs (one print file), on every product (owner, 26 Nov: 11 menus were 11 singles at 1,430 instead of a 10-pack and
   * a single at about 380; until then only products that mix sizes did).
   */
  function bestPacks(product, family, prices, copies) {
    const usable = family.filter((z) => prices.get(z.id) != null);
    if (!usable.length || copies < 1) return null;
    // Any mix: the cheapest way to exactly `copies` (in steps of the packs' common size).
    const gcd = (a, b) => (b ? gcd(b, a % b) : a);
    const g = usable.reduce((a, z) => gcd(a, packSize(z)), 0);
    if (copies % g) return null;
    const N = copies / g;
    const cost = new Float64Array(N + 1).fill(Infinity);
    const pick = new Int16Array(N + 1).fill(-1);
    cost[0] = 0;
    for (let n = 1; n <= N; n++) {
      usable.forEach((z, i) => {
        const k = packSize(z) / g;
        if (k <= n && cost[n - k] + prices.get(z.id) < cost[n] - 1e-9) {
          cost[n] = cost[n - k] + prices.get(z.id);
          pick[n] = i;
        }
      });
    }
    if (!Number.isFinite(cost[N])) return null;
    const count = new Map();
    for (let n = N; n > 0; n -= packSize(usable[pick[n]]) / g) count.set(usable[pick[n]], (count.get(usable[pick[n]]) || 0) + 1);
    const picks = usable.filter((z) => count.has(z)).map((z) => ({ size: z, qty: count.get(z) }));
    if (picks.some((p) => p.qty > MAX_PIECES)) return null;
    return { picks, price: round2(cost[N]) };
  }
  /** A bigger number of copies (a few steps up) that costs less than `price`: { copies, price } or null. */
  function cheaperMore(product, family, prices, copies, step, price) {
    for (let k = 1, c = copies + step; k <= 40 && c <= MAX_PACK_COPIES && c <= copies * 2 + Math.max(...family.map(packSize)); k++, c += step) {
      const b = bestPacks(product, family, prices, c);
      if (b && b.price < price - 0.5) return { copies: c, price: b.price };
    }
    return null;
  }
  /**
   * More copies for the same price (Management approved 2 Dec 2026, #157): 400 cards cost what 500 do, since the shop
   * never charges more than the cheapest packs making at least as many. The most copies, up to the biggest pack more,
   * that cost no more than now: { copies, price, label? } (label: the one pack that makes that many). null when a few
   * more copies cost less (cheaperMore says that) or none cost the same.
   */
  function sameMore(product, family, prices, copies, step, price) {
    let found = null;
    for (let k = 1, c = copies + step; k <= 40 && c <= MAX_PACK_COPIES && c <= copies + Math.max(...family.map(packSize)); k++, c += step) {
      const b = bestPacks(product, family, prices, c);
      if (!b) continue;
      if (b.price < price - 0.5) return null;
      if (b.price <= price + 0.5) {
        const one = family.find((z) => packSize(z) === c && prices.get(z.id) != null);
        found = { copies: c, price: b.price, ...(one ? { label: one.label } : {}) };
      }
    }
    return found;
  }
  /**
   * The cart's − / + for a design (owner, 26 Nov): { n, step, max, unit, cheaper? } where n counts pieces, or copies for
   * packs (in steps of the family's smallest pack), and `cheaper` a few more copies that cost less. null: changed in
   * the editor.
   */
  function cartCount(d) {
    // A plain item: 1 to 20 pieces (owner, 28 Nov: − / + in the cart).
    if (d && d.kind === 'blank') return d.orderId ? null : { n: d.copies || 1, step: 1, max: MAX_BLANK_QTY, unit: 'piece' };
    const product = d && getProduct(d.productId);
    const cl = cartLines(d, product);
    if (!cl || d.orderId) return null;
    if (!counted(cl.size)) return cl.lines.length === 1 ? { n: Number(cl.lines[0].qty) || 1, step: 1, max: MAX_PIECES, unit: 'piece' } : null;
    const family = packFamily(product, d, cl.size, cl.colour);
    const step = Math.min(...family.map(packSize));
    const now = designPrice({ ...d, orderId: null, status: 'ready' });
    const cheaper = now == null ? null : cheaperMore(product, family, packPrices(d, cl.colour, family), cl.copies, step, now);
    // (#157: when none cost less, the most copies costing the same.)
    const same = now == null || cheaper ? null : sameMore(product, family, packPrices(d, cl.colour, family), cl.copies, step, now);
    return { n: cl.copies, step, max: MAX_PACK_COPIES, unit: cl.size.unit === 'piece' ? 'packPiece' : 'copy', ...(cheaper ? { cheaper } : {}), ...(same ? { same } : {}) };
  }
  /** The design with these packs (or pieces) instead: price and pieces as the shop counts them. */
  function withPicks(x, product, colour, picks) {
    const line = (z, qty) => ({ color: { id: colour.id, name: colour.name, hex: colour.hex }, size: { id: z.id, label: withOptions(z.label, x.options), ...packOf(z) }, qty });
    // One size: the design's size follows (the editor's switch to a bigger pack does the same).
    if (picks.length === 1 && picks[0].size.id !== x.size.id) x.size = { ...x.size, id: picks[0].size.id, label: withOptions(picks[0].size.label, x.options) };
    if (picks.length === 1 && picks[0].qty === 1 && colour.id === x.color.id && picks[0].size.id === x.size.id) delete x.quantities;
    else x.quantities = picks.map((p) => line(p.size, p.qty));
    x.price = designPrice({ ...x, orderId: null, status: 'ready' });
    return x;
  }
  app.post('/api/designs/:id/quantity', express.json({ limit: '2kb' }), (req, res) => {
    const d = UUID_RE.test(req.params.id) && store.getDesign(req.params.id);
    if (!d || d.status !== 'ready') throw new HttpError(404, 'designNotFound');
    const product = getProduct(d.productId);
    if (!product) throw new HttpError(404, 'designNotFound');
    const b = req.body || {};
    const blank = d.kind === 'blank';
    const cl = blank ? null : cartLines(d, product);
    if (!blank && (!cl || (!counted(cl.size) && cl.lines.length > 1))) throw new HttpError(409, 'qtyInEditor');
    // Pieces, or for packs the copies: the cheapest packs of the family that make exactly that many.
    let picks;
    let cheaper = null;
    let switched = null;
    if (blank) {
      // A plain item: how many glasses (1 to 20), as on its page (owner, 28 Nov).
      const qty = Number(b.qty);
      if (!Number.isInteger(qty) || qty < 1 || qty > MAX_BLANK_QTY) throw new HttpError(400, 'qtyBad');
      picks = qty;
    } else if (!counted(cl.size)) {
      const qty = Number(b.qty);
      if (!Number.isInteger(qty) || qty < 1 || qty > MAX_PIECES) throw new HttpError(400, 'qtyBad');
      picks = [{ size: cl.size, qty }];
    } else {
      const copies = Number(b.copies);
      if (!Number.isInteger(copies) || copies < 1) throw new HttpError(400, 'qtyBad');
      if (copies > MAX_PACK_COPIES) throw new HttpError(400, 'qtyTooManyCopies', { max: MAX_PACK_COPIES.toLocaleString('en-US') });
      const family = packFamily(product, d, cl.size, cl.colour);
      const prices = packPrices(d, cl.colour, family);
      const best = bestPacks(product, family, prices, copies);
      if (!best) throw new HttpError(400, 'qtyBad');
      picks = best.picks;
      // Said only when bigger packs were taken for less than the smallest ones that make that many.
      const small = family.filter((z) => prices.get(z.id) != null).sort((a, c) => packSize(a) - packSize(c))[0];
      if (picks.some((p) => p.size !== small)) switched = picks.map((p) => ({ label: p.size.label, qty: p.qty }));
      // A few more copies that cost less ("1,000 for 2,100 against 900 for 2,450"): said, nothing changed.
      // (Compared with what these copies cost now: never more than the cheapest packs making at least as many.)
      const cover = coverPrice(family.filter((z) => prices.get(z.id) != null).map((z) => ({ copies: packSize(z), price: prices.get(z.id) })), copies);
      const now = cover != null && cover < best.price ? cover : best.price;
      cheaper = cheaperMore(product, family, prices, copies, Math.min(...family.map(packSize)), now);
      if (cheaper) cheaper.now = now;
    }
    // (Stock is checked when the order is placed, as for any cart.)
    const key = String(req.get('x-design-key') || '');
    const own = !d.orderId && d.cartKeyHash && DESIGN_KEY_RE.test(key) && sameSecret(sha(key), d.cartKeyHash);
    const apply = (x) => {
      if (blank) {
        x.copies = picks;
        x.price = designPrice({ ...x, orderId: null, status: 'ready' });
        if (x.price == null) throw new HttpError(409, 'productUnavailable', { name: product.name[langOf(req)] || product.name.en });
        return;
      }
      withPicks(x, product, cl.colour, picks);
      if (x.price == null) throw new HttpError(409, 'productUnavailable', { name: product.name[langOf(req)] || product.name.en });
      Object.assign(x, pieceInfo(product, x));
    };
    let design;
    let designKey = null;
    if (own) {
      store.mutate((db) => {
        const cur = db.designs[d.id];
        if (!cur || cur.orderId) throw new HttpError(409, 'designOrdered');
        apply(cur);
        design = cur;
      });
    } else {
      // Without the cart's key (added before it existed, or another device): a copy at the new number, with its own key.
      // Copies count against the shop's daily copy room, as "Order again" does (QA 26 Nov: 20 calls copied ~900 MB).
      rateLimit(req, 'designs');
      rateLimit(req, 'designsAll', '*');
      const mb = Math.max(1, Math.ceil(dirBytes(store.designDir(d.id)) / 1e6));
      if (!takeShopBudget('reorderMB', LIMITS.reorderMB, mb)) throw new HttpError(429, 'tooManyWait', { min: 60 });
      const copy = copyDesign(d);
      designKey = copy.token;
      store.mutate((db) => {
        apply(db.designs[copy.design.id]);
        design = db.designs[copy.design.id];
      });
    }
    res.set('Cache-Control', 'no-store');
    res.json({ entry: cartEntry(design, designKey), count: cartCount(design), copied: Boolean(designKey), ...(cheaper ? { cheaper } : {}), ...(switched ? { switched } : {}) });
  });

  app.post('/api/orders/:id/reorder', express.json({ limit: '8kb' }), (req, res) => {
    const order = customerOrderFor(req, req.params.id);
    // Only some of the items ({ items: [item ids] }), or the whole order.
    const asked = Array.isArray((req.body || {}).items) ? new Set(req.body.items.filter((x) => typeof x === 'string').slice(0, 100)) : null;
    // (A gift from Management is ordered again only when picked: "the whole order" would put it in the cart at full price.)
    const chosen = order.items.map((it, i) => ({ it, i })).filter(({ it }) => !hiddenGift(order, it) && (asked ? asked.has(it.id) : !it.gift));
    if (!chosen.length) throw new HttpError(400, 'badRequest');
    rateLimit(req, 'reorder');
    // Each order again copies the files it takes: a few times per order a day, and a shop-wide daily budget of
    // copied megabytes, so repeated requests can't fill the disk.
    rateLimit(req, 'reorderOrder', order.id);
    const mb = Math.ceil(chosen.reduce((n, { it }) => n + dirBytes(store.designDir(it.designId)), 0) / 1e6);
    if (!takeShopBudget('reorderMB', LIMITS.reorderMB, Math.max(1, mb))) throw new HttpError(429, 'tooManyWait', { min: 60 });
    const items = [];
    const skipped = [];
    chosen.forEach(({ it, i }) => {
      const d = store.getDesign(it.designId);
      const product = getProduct(it.productId);
      let reason = null;
      if (!d || !fs.existsSync(store.designDir(d.id))) reason = 'filesGone';
      else if (d.kind !== 'gangsheet' && (!product || !product.colors.some((c) => c.id === d.color.id) || (d.kind === 'photoset' ? !d.photos.every((p) => product.sizes.some((z) => z.id === p.size.id)) : !product.sizes.some((z) => z.id === d.size.id)))) reason = 'productGone';
      else if (d.photoRemoved) reason = 'photoGone';
      // (Paused, sold out or stopped now: said here, not first at checkout. QA 28 Nov.)
      else if (product && d.kind !== 'gangsheet' && catalog.unavailable(product, { colorId: d.color && d.color.id, ...(d.kind === 'photoset' ? {} : { sizeId: d.size && d.size.id }) })) reason = 'productUnavailable';
      if (reason) {
        skipped.push({ position: i + 1, productName: it.productName, reason });
        return;
      }
      const { design, token, listKey } = copyDesign(d);
      const price = d.kind === 'gangsheet' ? d.price : designPrice({ ...design, orderId: null, status: 'ready' });
      if (price == null) {
        skipped.push({ position: i + 1, productName: it.productName, reason: 'productGone' });
        return;
      }
      design.price = price;
      if (product && d.kind !== 'photoset') Object.assign(design, pieceInfo(product, design));
      store.save();
      items.push(cartEntry(design, token, listKey));
    });
    res.json({ items, skipped });
  });

  // ---------- The cart on the account ----------
  // Signed-in customers: the cart follows them to their other devices. Only design ids are kept
  // (with when they were added, and a book's edit token so it can still be edited); the entries
  // are rebuilt from the designs, so prices are today's and nothing the browser sent is shown back.
  const cartFile = (cust) => path.join(store.dataDir, 'accounts', cust.id, 'cart.json');
  const MAX_CART = 60;
  const BOOK_TOKEN_RE = /^[A-Za-z0-9_-]{16,128}$/;
  function readAccountCart(cust) {
    try {
      const c = JSON.parse(fs.readFileSync(cartFile(cust), 'utf8'));
      return c && Array.isArray(c.items) ? c : { items: [], updatedAt: null };
    } catch (e) {
      return { items: [], updatedAt: null };
    }
  }
  /** Cart entries for the account's saved items that can still be ordered. */
  function accountCartEntries(cust) {
    const c = readAccountCart(cust);
    const items = [];
    for (const rec of c.items) {
      const d = rec && UUID_RE.test(rec.designId || '') && store.getDesign(rec.designId);
      if (!d || d.orderId || (d.status && d.status !== 'ready')) continue;
      if (d.kind === 'book' && !rec.editToken) continue;
      items.push({ ...cartEntry(d, d.kind === 'book' ? rec.editToken : rec.designKey, rec.listKey), ...(rec.view ? { view: rec.view } : {}), addedAt: rec.addedAt || c.updatedAt || new Date().toISOString(), ...(rec.later ? { later: true } : {}), ...(rec.movedAt ? { movedAt: rec.movedAt } : {}) });
    }
    return { items, updatedAt: c.updatedAt };
  }
  app.get('/api/account/cart', (req, res) => {
    const me = signedIn(req);
    res.set('Cache-Control', 'no-store');
    res.set('X-Account', me.id);
    res.json(accountCartEntries(me));
  });
  app.put('/api/account/cart', (req, res, next) => {
    rateLimit(req, 'draftSave');
    next();
  }, express.json({ limit: '64kb' }), (req, res) => {
    const me = signedIn(req);
    // Sent for another account than the one signed in now (signed out / switched in between): refused.
    if (req.get('x-account') && req.get('x-account') !== me.id) throw new HttpError(409, 'acctSignIn');
    const list = (req.body || {}).items;
    if (!Array.isArray(list)) throw new HttpError(400, 'badRequest');
    const seen = new Set();
    const items = [];
    for (const it of list.slice(0, MAX_CART)) {
      if (!it || typeof it !== 'object' || !UUID_RE.test(it.designId || '') || seen.has(it.designId)) continue;
      const d = store.getDesign(it.designId);
      if (!d || d.orderId) continue;
      seen.add(it.designId);
      const when = (v) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);
      const at = when(it.addedAt) || new Date().toISOString();
      // "Saved for later" (kept out of the order), and when it last moved between cart and saved.
      const moved = when(it.movedAt);
      items.push({ designId: it.designId, addedAt: at, ...(it.later === true ? { later: true } : {}), ...(moved ? { movedAt: moved } : {}), ...(d.kind === 'book' && BOOK_TOKEN_RE.test(it.editToken || '') ? { editToken: it.editToken } : {}), ...(!d.kind && !d.merge && DESIGN_KEY_RE.test(it.designKey || '') ? { designKey: it.designKey } : {}), ...(d.merge && LIST_KEY_RE.test(it.listKey || '') ? { listKey: it.listKey } : {}), ...(it.view && typeof it.view === 'object' && /^[A-Za-z0-9_-]{12}$/.test(it.view.id || '') && /^[A-Za-z0-9_-]{32}$/.test(it.view.key || '') ? { view: { id: it.view.id, key: it.view.key } } : {}) });
    }
    // With `base` (the ids this device last agreed with the account): merged with what the account has
    // now, so a device with an old page open can't drop items added elsewhere or bring back removed ones.
    // Kept: in both, or added on this device since; added elsewhere since: kept too.
    const baseIds = Array.isArray((req.body || {}).base) ? new Set(req.body.base.filter((x) => typeof x === 'string').slice(0, 200)) : null;
    // (Read, merged and written while no other copy of the app writes it: two devices saving at the same moment on
    // two copies lost an item. Tester 2, 26 Nov.)
    store.exclusive(() => {
      let result = items;
      if (baseIds) {
        const stored = readAccountCart(me).items.filter((r) => r && UUID_RE.test(r.designId || ''));
        const mine = new Set(items.map((r) => r.designId));
        const theirs = new Map(stored.map((r) => [r.designId, r]));
        // In both: saved-for-later or not as moved last (on whichever device).
        const latest = (r) => {
          const o = theirs.get(r.designId);
          if (!o || String(o.movedAt || '') <= String(r.movedAt || '')) return r;
          const { later, movedAt, ...rest } = r;
          return { ...rest, ...(o.later ? { later: true } : {}), movedAt: o.movedAt };
        };
        result = [
          ...items.filter((r) => theirs.has(r.designId) || !baseIds.has(r.designId)).map(latest),
          ...stored.filter((r) => !mine.has(r.designId) && !baseIds.has(r.designId)),
        ].slice(0, MAX_CART);
      }
      fs.mkdirSync(path.dirname(cartFile(me)), { recursive: true });
      const updatedAt = new Date().toISOString();
      writeFileAtomic(cartFile(me), JSON.stringify({ items: result, updatedAt }));
    });
    res.set('X-Account', me.id);
    res.json(accountCartEntries(me));
  });

  // Drafts saved to the customer's account, so a design started on the phone opens on the laptop.
  const draftDir = (cust) => path.join(store.dataDir, 'accounts', cust.id, 'drafts');
  // (50, and never one deleted to make room: the customer is asked which to delete. #127, Management 1 Dec.)
  const MAX_DRAFTS = 50;
  const DRAFT_DAYS = 120; // drafts not touched for this long are forgotten
  const writeFileAtomic = (file, data) => {
    const tmp = `${file}.tmp-${process.pid}-${crypto.randomBytes(4).toString('hex')}`;
    fs.writeFileSync(tmp, data);
    fs.renameSync(tmp, file);
  };
  function draftIndex(cust) {
    try {
      return JSON.parse(fs.readFileSync(path.join(draftDir(cust), 'index.json'), 'utf8'));
    } catch (e) {
      return {};
    }
  }
  /**
   * A saved design's key: its product's id (the first one of that product, as before), or «<product>~<slot>» for each
   * more one: a customer can keep several designs of the same product (#109, Management 30 Nov: a second mug design
   * silently replaced the first). Files and the list are by key.
   */
  const DRAFT_KEY = /^([a-z0-9-]{1,40})(?:~([a-z0-9]{6,12}))?$/;
  const draftProduct = (req) => {
    const m = DRAFT_KEY.exec(String(req.params.productId || ''));
    const product = m && getProduct(m[1]);
    if (!product || product.kind === 'book') throw new HttpError(404, 'notFound');
    return Object.assign(Object.create(product), { draftKey: m[0] });
  };
  const keyProduct = (key) => String(key).split('~')[0];
  app.get('/api/account/drafts', (req, res) => {
    const me = signedIn(req);
    const idx = draftIndex(me);
    res.set('Cache-Control', 'private, no-store');
    const drafts = Object.entries(idx)
      .filter(([key]) => DRAFT_KEY.test(key) && getProduct(keyProduct(key)))
      .sort((a, b) => String(b[1].savedAt).localeCompare(String(a[1].savedAt)))
      .map(([key, m]) => ({ key, productId: keyProduct(key), productName: getProduct(keyProduct(key)).name, colorId: m.colorId, sizeId: m.sizeId, savedAt: m.savedAt, previewUrl: m.preview ? `/api/account/drafts/${key}/preview.png?v=${encodeURIComponent(m.savedAt)}` : null }));
    res.json({ drafts });
  });
  app.get('/api/account/drafts/:productId', (req, res) => {
    // Guests: nothing to load (204, not an error the browser logs on every product page).
    if (!currentCustomer(req)) return res.status(204).set('Cache-Control', 'private, no-store').end();
    const me = signedIn(req);
    // Which customer this is (the browser keeps drafts per customer on shared computers).
    res.set('X-Account', me.id);
    const product = draftProduct(req);
    const file = path.join(draftDir(me), `${product.draftKey}.json`);
    res.set('Cache-Control', 'private, no-store');
    // No draft: an empty answer (not an error the browser logs on every page).
    if (!fs.existsSync(file)) return res.status(204).end();
    res.type('application/json').send(fs.readFileSync(file));
  });
  app.get('/api/account/drafts/:productId/preview.png', (req, res) => {
    const me = signedIn(req);
    const product = draftProduct(req);
    const file = path.join(draftDir(me), `${product.draftKey}.png`);
    if (!fs.existsSync(file)) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'private, max-age=60, no-transform');
    res.type('png').send(fs.readFileSync(file));
  });
  app.put('/api/account/drafts/:productId', (req, res, next) => {
    rateLimit(req, 'draftSave');
    next();
  }, express.json({ limit: '15mb' }), (req, res) => {
    const me = signedIn(req);
    // Saved for another account than the one signed in now (signed out / switched in between): refused.
    if (req.get('x-account') && req.get('x-account') !== me.id) throw new HttpError(409, 'acctSignIn');
    const product = draftProduct(req);
    const b = req.body;
    if (!b || typeof b !== 'object' || !b.designs || typeof b.designs !== 'object' || Array.isArray(b.designs)) throw new HttpError(400, 'notFound');
    const savedAt = new Date().toISOString();
    const dir = draftDir(me);
    fs.mkdirSync(dir, { recursive: true });
    // The small picture is kept as its own file; the rest as sent (the editor checks it when loading).
    let preview = null;
    const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(typeof b.previewDataUrl === 'string' ? b.previewDataUrl : '');
    if (m) {
      const png = Buffer.from(m[1], 'base64');
      if (png.length < 3 * 1024 * 1024 && png.subarray(0, 8).equals(PNG_SIGNATURE)) preview = png;
    }
    const key = product.draftKey;
    // A new saved design with the list full: refused with the list, so the customer picks one to delete (#127).
    const cutoff0 = new Date(Date.now() - DRAFT_DAYS * 86400e3).toISOString();
    const have = Object.entries(draftIndex(me)).filter(([k, m]) => k !== key && DRAFT_KEY.test(k) && getProduct(keyProduct(k)) && String(m.savedAt) >= cutoff0);
    if (have.length >= MAX_DRAFTS && !draftIndex(me)[key]) {
      throw Object.assign(new HttpError(409, 'draftsFull', { max: MAX_DRAFTS }), { extra: {
        max: MAX_DRAFTS,
        drafts: have.sort((x, y) => String(y[1].savedAt).localeCompare(String(x[1].savedAt))).map(([k, m]) => ({ key: k, productId: keyProduct(k), productName: getProduct(keyProduct(k)).name, savedAt: m.savedAt, previewUrl: m.preview ? `/api/account/drafts/${k}/preview.png?v=${encodeURIComponent(m.savedAt)}` : null })),
      } });
    }
    const draft = { ...b, productId: product.id, key, savedAt };
    delete draft.previewDataUrl;
    writeFileAtomic(path.join(dir, `${key}.json`), JSON.stringify(draft));
    if (preview) writeFileAtomic(path.join(dir, `${key}.png`), preview);
    else fs.rmSync(path.join(dir, `${key}.png`), { force: true });
    // (The list of saved designs is read, changed and written while no other copy of the app writes it: 20 saved
    // as 10 pairs at once showed 17. Tester 2, 26 Nov.)
    store.exclusive(() => {
      const idx = draftIndex(me);
      const id40 = (v) => (typeof v === 'string' ? v.slice(0, 40) : '');
      idx[key] = { savedAt, colorId: id40(b.colorId), sizeId: id40(b.sizeId), preview: Boolean(preview) };
      // None older than DRAFT_DAYS. (Two saves of new designs at the same moment can pass the check above together: the
      // list may hold a few more than MAX_DRAFTS then; nothing is deleted to make room.)
      const cutoff = new Date(Date.now() - DRAFT_DAYS * 86400e3).toISOString();
      const old = Object.entries(idx).filter(([, m]) => String(m.savedAt) < cutoff);
      for (const [k] of old) {
        delete idx[k];
        if (DRAFT_KEY.test(k)) for (const ext of ['json', 'png']) fs.rmSync(path.join(dir, `${k}.${ext}`), { force: true });
      }
      writeFileAtomic(path.join(dir, 'index.json'), JSON.stringify(idx));
    });
    res.json({ savedAt });
  });
  app.delete('/api/account/drafts/:productId', (req, res) => {
    const me = signedIn(req);
    const product = draftProduct(req);
    const dir = draftDir(me);
    store.exclusive(() => {
      const idx = draftIndex(me);
      if (idx[product.draftKey]) {
        delete idx[product.draftKey];
        fs.mkdirSync(dir, { recursive: true });
        writeFileAtomic(path.join(dir, 'index.json'), JSON.stringify(idx));
      }
    });
    for (const ext of ['json', 'png']) fs.rmSync(path.join(dir, `${product.draftKey}.${ext}`), { force: true });
    res.status(204).end();
  });

  /** Tell the customer their order is on its way (once), without holding up the request. */
  function sendShipped(order, req) {
    if (typeof notify.orderShipped !== 'function') return;
    const siteUrl = linkBase(req);
    Promise.resolve()
      .then(() => notify.orderShipped(forCustomer(order), { siteUrl }))
      .then((result) => {
        order.notifications = { ...(order.notifications || {}), shipped: { ...(result || {}), at: new Date().toISOString() } };
        store.save();
      })
      .catch((e) => console.warn('[notify] shipped email failed:', e.message));
  }
  /** Every item shipped: the shipment date is set and the customer told (the first time only). */
  // ---------- Shelves (owner's design, 28 Nov: QA #42) ----------
  // An order of several items gets the lowest free shelf when its first item is finished; every later item goes on the
  // same shelf; shipping frees it. A cancelled order keeps its shelf until someone says it is empty. Nobody types
  // shelf numbers; how many shelves there are is a setting (20 to start).
  const SHELVES_DEFAULT = 20;
  const shelfCount = () => {
    const n = Number(store.db.shelves && store.db.shelves.count);
    return Number.isInteger(n) && n >= 1 && n <= 500 ? n : SHELVES_DEFAULT;
  };
  function freeShelf(orders) {
    const used = new Set(orders.filter((o) => o.shelf).map((o) => o.shelf));
    for (let n = 1; n <= shelfCount(); n += 1) if (!used.has(n)) return n;
    return null;
  }
  /** Under the lock, after one of the order's items changed. */
  function settleShelf(db, o) {
    if (o.items.length < 2 || o.cancelled) return;
    const onShelf = o.items.some((x) => x.status === 'printed');
    if (onShelf && !o.shelf) {
      const n = freeShelf(db.orders);
      if (n) { o.shelf = n; delete o.shelfWanted; } else o.shelfWanted = true;
    } else if (!onShelf) {
      delete o.shelfWanted;
      if (o.shelf) { delete o.shelf; giveFreedShelf(db); }
    }
  }
  /** A shelf came free: the order that has waited longest for one takes it. */
  function giveFreedShelf(db) {
    const next = db.orders.filter((x) => x.shelfWanted && !x.shelf && !x.cancelled).sort((a, b) => a.createdAt.localeCompare(b.createdAt))[0];
    if (!next) return;
    const n = freeShelf(db.orders);
    if (n) { next.shelf = n; delete next.shelfWanted; }
  }
  app.get('/api/admin/shelves', (req, res, next) => requireAdmin(req, res, next), (req, res) => res.json({ count: shelfCount() }));
  app.put('/api/admin/shelves', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '1kb' }), (req, res) => {
    const n = Number((req.body || {}).count);
    if (!Number.isInteger(n) || n < 1 || n > 500) throw new HttpError(400, 'badShelves');
    // (Not fewer than the highest shelf in use: an order sits on it.)
    const top = Math.max(0, ...store.listOrders().map((o) => o.shelf || 0));
    if (n < top) throw new HttpError(409, 'shelfInUse', { n: top });
    store.mutate((db) => { db.shelves = { count: n }; for (let i = 0; i < n; i += 1) giveFreedShelf(db); });
    res.locals.summary = enAr(`Shelves: ${n}`, `عدد الرفوف: ${n}`);
    res.json({ count: shelfCount() });
  });
  // A cancelled order's shelf, emptied by someone (it showed "Cancelled: empty shelf 7" until then).
  app.post('/api/admin/orders/:orderId/shelf-emptied', (req, res, next) => requireAdmin(req, res, next), (req, res) => {
    const order = UUID_RE.test(req.params.orderId) && store.getOrder(req.params.orderId);
    if (!order) throw new HttpError(404, 'orderNotFound');
    store.mutate((db) => {
      const o = store.getOrder(order.id);
      if (!o.cancelled || !o.shelf) return;
      o.shelfWas = o.shelf;
      delete o.shelf;
      giveFreedShelf(db);
    });
    res.json({ ok: true });
  });
  // A job sent to a printing house came back: it waits for its check before it counts as finished.
  app.post('/api/admin/items/:itemId/house-back', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '1kb' }), (req, res) => {
    const found = store.findItem(req.params.itemId);
    if (!found) throw new HttpError(404, 'itemNotFound');
    let cur;
    store.mutate(() => {
      cur = houseJob(req, { cancelled: true });
      if (cur.h.state !== 'away') throw new HttpError(409, 'jobMoved');
      // (Cancelled: back whatever the sample, the work is called off.)
      if (sampleWaits(cur.h) && !cur.order.cancelled) throw new HttpError(409, 'sampleFirst');
      Object.assign(cur.h, { state: 'back', step: 'back', backAt: new Date().toISOString() });
      // wh: count first (W-103, #288 cards 6 and 25): a job with blanks of ours out at that printer or workshop waits for
      // the storekeeper's count before its check; the count clears the flag and moves the job on.
      cur.cf = whRoutes.countFirst(store.db, cur.item.id, cur.job ? cur.job.id : null);
      if (cur.cf) {
        cur.h.countFirst = true;
        houseLog(cur.h, req, { kind: 'backCount' });
      } else houseLog(cur.h, req, { kind: 'step', step: 'back' });
    });
    res.json({ ...adminItem(cur.order, cur.item, cur.order.items.indexOf(cur.item)), ...(cur.cf ? { countFirst: { who: cur.cf.who } } : {}) });
  });

  // ---------- «عند المطابع والورش»: jobs at printing houses and workshops (Management's design, 30 Nov) ----------
  // Moved by hand by the team after talking to the house: sent → the house has it → working → ready → back with us.
  // The day agreed with the house is typed when sending (never filled in by itself); a job marked «محتاج عينة» waits
  // for a photo of its first piece, checked by the team, before it can be marked working, ready or back.
  const HOUSE_STEPS = ['sent', 'received', 'working', 'ready'];
  /** The day agreed with the printing house: YYYY-MM-DD, a real day, within a year either way. */
  function houseDueOf(v) {
    const d = String(v || '').trim();
    const t = Date.parse(`${d}T12:00:00Z`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !Number.isFinite(t) || new Date(t).toISOString().slice(0, 10) !== d || Math.abs(t - Date.now()) > 366 * 864e5) throw new HttpError(400, 'houseDue');
    return d;
  }
  /** One line of the job's story: when, who, what. */
  function houseLog(h, req, entry) {
    h.log = [...(h.log || []), { at: new Date().toISOString(), by: whoName(req), ...entry }].slice(-80);
  }
  /** Marked «محتاج عينة» and its sample photo not yet checked as fine. */
  const sampleWaits = (h) => Boolean(h && h.needsSample && !(h.sample && h.sample.ok));
  /**
   * The trip a change is for: the item's own (item.house), or, for an item with a work plan, one job's (?job= or
   * { jobId }). Returns { job, h }.
   */
  function tripOf(item, req) {
    if (!item.plan) return { job: null, h: item.house || null };
    const job = plans.jobOf(item.plan, String((req.body && req.body.jobId) || req.query.job || ''));
    if (!job) throw new HttpError(404, 'planJob');
    return { job, h: job.house || null };
  }
  /** Where a trip's sample photos are kept: the item's folder, a folder per job for a plan's jobs. */
  const sampleDir = (item, job) => path.join(dataDir, 'housesamples', item.id, ...(job ? [job.id.replace(/[^A-Za-z0-9]/g, '-')] : []));
  /** The job at a printing house, for a change (409 when it is no longer there, or the order was cancelled). */
  function houseJob(req, { back = false, cancelled = false } = {}) {
    const cur = store.findItem(req.params.itemId);
    if (!cur) throw new HttpError(404, 'itemNotFound');
    // (A cancelled order's job still out stays the shop's to follow: its step, a note, «رجعت» once collected. #120.)
    if (cur.order.cancelled && !cancelled) throw new HttpError(409, 'orderCancelled');
    const { job, h } = tripOf(cur.item, req);
    if (!h || !(h.state === 'away' || (back && h.state === 'back'))) throw new HttpError(409, 'jobMoved');
    return { ...cur, job, h };
  }
  const houseAnswer = (res, cur) => res.json(adminItem(cur.order, cur.item, cur.order.items.indexOf(cur.item)));
  app.post('/api/admin/items/:itemId/house-step', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '1kb' }), (req, res) => {
    const step = String((req.body || {}).step || '');
    if (!HOUSE_STEPS.includes(step)) throw new HttpError(400, 'houseStep');
    let cur;
    store.mutate(() => {
      cur = houseJob(req, { cancelled: true });
      const h = cur.h;
      if ((step === 'working' || step === 'ready') && sampleWaits(h)) throw new HttpError(409, 'sampleFirst');
      if ((h.step || 'sent') === step) return;
      h.step = step;
      h[`${step}At`] = new Date().toISOString();
      houseLog(h, req, { kind: 'step', step });
    });
    houseAnswer(res, cur);
  });
  app.post('/api/admin/items/:itemId/house-plan', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '1kb' }), (req, res) => {
    const b = req.body || {};
    const due = 'due' in b ? houseDueOf(b.due) : undefined;
    let cur;
    store.mutate(() => {
      cur = houseJob(req);
      const h = cur.h;
      if (due !== undefined && due !== h.due) {
        houseLog(h, req, { kind: 'due', due, was: h.due || null });
        h.due = due;
      }
      if ('needsSample' in b && Boolean(b.needsSample) !== Boolean(h.needsSample)) {
        h.needsSample = Boolean(b.needsSample);
        houseLog(h, req, { kind: 'needsSample', on: h.needsSample });
      }
    });
    houseAnswer(res, cur);
  });
  app.post('/api/admin/items/:itemId/house-note', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '4kb' }), (req, res) => {
    const text = String((req.body || {}).text || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 500);
    if (!text) throw new HttpError(400, 'houseNote');
    let cur;
    store.mutate(() => {
      cur = houseJob(req, { back: true, cancelled: true });
      houseLog(cur.h, req, { kind: 'note', text });
    });
    houseAnswer(res, cur);
  });
  // A photo of the first piece, sent by the house on WhatsApp and added by the team.
  app.post('/api/admin/items/:itemId/house-sample', (req, res, next) => requireAdmin(req, res, next), express.raw({ type: () => true, limit: '15mb' }), asyncRoute(async (req, res) => {
    houseJob(req);
    if (!Buffer.isBuffer(req.body) || req.body.length < 100) throw new HttpError(400, 'badImage');
    let jpg;
    try {
      jpg = await sharp()(req.body, { limitInputPixels: 60e6 }).rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82 }).toBuffer();
    } catch (e) { throw new HttpError(400, 'badImage'); }
    let cur;
    store.mutate(() => {
      cur = houseJob(req);
      const h = cur.h;
      h.samples = h.samples || [];
      if (h.samples.length >= 12) throw new HttpError(429, 'tooManySamples');
      const n = h.samples.reduce((m, x) => Math.max(m, x.n), 0) + 1;
      const dir = sampleDir(cur.item, cur.job);
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${n}.jpg`), jpg);
      h.samples.push({ n, at: new Date().toISOString(), by: whoName(req) });
      // (A new photo is checked again.)
      h.sample = null;
      houseLog(h, req, { kind: 'samplePhoto', n });
    });
    houseAnswer(res, cur);
  }));
  app.get('/api/admin/items/:itemId/house-sample/:n', (req, res, next) => requireAdmin(req, res, next), (req, res) => {
    const cur = store.findItem(req.params.itemId);
    const n = Number(req.params.n);
    let h = cur && (cur.item.house || cur.item.houseDone);
    let job = null;
    if (cur && cur.item.plan) {
      job = plans.jobOf(cur.item.plan, String(req.query.job || ''));
      h = job && (job.house || (job.trips || []).slice(-1)[0]);
    }
    if (!h || !Number.isInteger(n) || !(h.samples || []).some((x) => x.n === n)) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'private, no-store');
    res.sendFile(path.join(sampleDir(cur.item, job), `${n}.jpg`));
  });
  // ---------- Work plans: one item split between printers and workshops, by parts and steps (Management, 30 Nov) ----------
  // Saved before anything is sent (the plan of a job already out stays as it is); { clear: true } goes back to sending
  // the item as a whole.
  app.put('/api/admin/items/:itemId/plan', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '16kb' }), (req, res) => {
    let cur;
    store.mutate(() => {
      cur = store.findItem(req.params.itemId);
      if (!cur) throw new HttpError(404, 'itemNotFound');
      if (cur.order.cancelled) throw new HttpError(409, 'orderCancelled');
      const it = cur.item;
      if (['printed', 'shipped'].includes(it.status)) throw new HttpError(409, 'planFinished');
      if (it.house) throw new HttpError(409, 'planHouse');
      if (plans.started(it.plan)) throw new HttpError(409, 'planStarted');
      if ((req.body || {}).clear === true) { delete it.plan; return; }
      try {
        it.plan = plans.cleanPlan(it, req.body, copiesOf(it));
      } catch (e) {
        // (#340 F3 b3: the passes left out of every step, named.)
        if (e.code === 'planPassLeft') throw new HttpError(400, e.code, { list: (e.params.passes || []).map((p) => finishesMod.passName(p)[langOf(req) === 'ar' ? 'ar' : 'en']).join(langOf(req) === 'ar' ? '، ' : ', ') });
        if (e.code) throw new HttpError(400, e.code);
        throw e;
      }
    });
    res.json(adminItem(cur.order, cur.item, cur.order.items.indexOf(cur.item)));
  });
  /**
   * #340 F3 (part b point 8, part g point 5): where the problem is on an item with finishes, «المشكلة في إيه؟», several at once:
   * 'print' (not on the black card), each of its passes, 'cut', 'count'. Kept with the remake so the record and the charge can name
   * the pass. Returns the cleaned list (in that order), or null for an item without finishes; refused when nothing is chosen.
   */
  function redoWhereOf(item, raw) {
    const passes = finishWork.passesOf(item);
    if (!passes.length) return null;
    const allowed = [...(finishWork.isBlack(item) ? [] : ['print']), ...passes, 'cut', 'count'];
    const got = new Set(Array.isArray(raw) ? raw.map(String) : []);
    const out = allowed.filter((x) => got.has(x));
    if (!out.length) throw new HttpError(400, 'redoWhere');
    return out;
  }
  // A job of a plan back with us, checked: fine (done; the next step of that part can go), or a problem (why; it goes to
  // be sent again). When every job is done the page marks the item finished, as for any job.
  // (#337 Part B: 8 kb, as her report's: `redoPieces` for many lines and a 300-character Arabic reason.)
  app.post('/api/admin/items/:itemId/jobs/:jobId/check', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '8kb' }), (req, res) => {
    const b = req.body || {};
    const ok = b.ok === true;
    const why = String(b.reason || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 300);
    if (!ok && !why) throw new HttpError(400, 'redoReason');
    // Who pays for making it again (#240 N-3): the printer or workshop by default; «علينا إحنا» is Management's only.
    const pays = b.redoPays === 'us' ? 'us' : 'house';
    if (!ok && pays === 'us' && req.adminWho && req.adminWho.role !== 'owner') throw new HttpError(403, 'ownerOnly');
    let cur;
    store.mutate(() => {
      cur = store.findItem(req.params.itemId);
      if (!cur) throw new HttpError(404, 'itemNotFound');
      if (cur.order.cancelled) throw new HttpError(409, 'orderCancelled');
      const job = plans.jobOf(cur.item.plan, req.params.jobId);
      if (!job) throw new HttpError(404, 'planJob');
      if (!job.house || job.house.state !== 'back') throw new HttpError(409, 'jobMoved');
      if (whRoutes.countWait(store.db, cur.item.id, job.id)) throw new HttpError(409, 'waitsCount'); // wh: count first (W-103)
      // #337 Part B: which of the part's pieces go back (`redoPieces` [{ key, qty }]), checked whatever the screen sent:
      // lines of this part, at most its counts (or, for a remake, its remade counts). None sent: what came back (a remake's
      // own pieces), or the whole part (a tab from before the release).
      let pick = null;
      if (!ok) {
        const prev = jobPick(job);
        if (b.redoPieces != null && jobTakesPieces(cur.item, cur.item.plan, job)) {
          const c = remakePieces.clean(cur.item, b.redoPieces, { within: jobKeyLines(cur.item, cur.item.plan, job) });
          if (c.error) throw new HttpError(409, 'remakePieces', { button: REMAKE_BUTTON[b.from === 'plan' ? 'plan' : 'houseJobs'][langOf(req) === 'ar' ? 'ar' : 'en'] });
          const part = cur.item.plan.parts.find((p) => p.id === job.part);
          const wholePart = part && part.lines.filter((l) => l.qty > 0).every((l) => (c.pieces.find((p) => p.key === l.key) || {}).qty === l.qty);
          pick = wholePart ? null : c.pieces;
        } else pick = prev;
      }
      // (#340 F3 b8, checked before anything changes: where the problem is, on an item with finishes; a later step that spoiled the
      // printed sheets, «من أول مرحلة», reopens every earlier step of the same part.)
      const where = ok ? null : redoWhereOf(cur.item, b.redoWhere);
      const stepIx = cur.item.plan.steps.findIndex((x) => x.id === job.step);
      const fromFirst = Boolean(!ok && where && stepIx > 0 && b.redoScope === 'all');
      const at = new Date().toISOString();
      const trip = { ...job.house, state: ok ? 'done' : 'redo', checkedAt: at, checkedBy: whoName(req), ...(ok ? {} : { reason: why }) };
      houseLog(trip, req, { kind: ok ? 'checkedOk' : 'checkedRedo', ...(ok ? {} : { text: why }) });
      // (#373: the steps done there with it are checked with it: fine, all done; a problem, all go back there together.)
      const riders = (job.house.withJobs || []).map((id) => plans.jobOf(cur.item.plan, id)).filter((j) => j && !j.done && !j.house);
      job.trips = [...(job.trips || []), trip].slice(-10);
      job.house = null;
      const redo = ok ? null : { at, by: whoName(req), houseId: trip.houseId, houseName: trip.houseName, reason: why, pays, ...(pick ? { pieces: pick, src: 'check' } : {}), ...(where ? { where } : {}), ...(fromFirst ? { scope: 'all' } : {}) };
      if (ok) {
        job.done = true;
        job.doneAt = at;
      } else {
        job.redos = [...(job.redos || []), redo].slice(-10);
      }
      for (const r of riders) {
        if (ok) {
          r.trips = [...(r.trips || []), { houseId: trip.houseId, houseName: trip.houseName, at: trip.at, state: 'done', checkedAt: at, checkedBy: trip.checkedBy, with: job.id }].slice(-10);
          r.done = true;
          r.doneAt = at;
        } else r.redos = [...(r.redos || []), { ...redo, with: job.id }].slice(-10);
      }
      if (fromFirst) {
        for (const st of cur.item.plan.steps.slice(0, stepIx)) {
          const e = plans.jobOf(cur.item.plan, `${st.id}:${job.part}`);
          if (!e) continue;
          e.done = false;
          delete e.doneAt;
          e.redos = [...(e.redos || []), { ...redo, from: job.id }].slice(-10);
        }
      }
    });
    res.json(adminItem(cur.order, cur.item, cur.order.items.indexOf(cur.item)));
  });
  /** An item's trips at printers and workshops now: its own, or its plan's jobs'. */
  const tripsOut = (it) => (it.plan ? it.plan.jobs.map((j) => j.house).filter(Boolean) : it.house ? [it.house] : []);
  /** Whole days from one calendar day to another (YYYY-MM-DD). */
  const daysBetween = (a, b) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / 864e5);
  /**
   * The «عند المطابع والورش» screen: every job at a printing house or workshop (and back, waiting for its check), the late
   * ones first, and each house's record: on time, days on average, jobs made again this month, what we owe it.
   * Costs (`cost`, `owed`) are amounts: people who don't see amounts get the rest.
   */
  app.get('/api/admin/house-jobs', (req, res, next) => requireAdmin(req, res, next), (req, res) => {
    const today = finToday();
    const month = today.slice(0, 7);
    // (Cairo's month, as `today` is: just after midnight on the 1st, UTC still says the month before.)
    const monthOf = (at) => finance.dayOf(at).slice(0, 7);
    const since = new Date(Date.now() - 90 * 864e5).toISOString();
    const charges = store.db.jobCharges || [];
    // wh: count first (W-103): the jobs waiting for the storekeeper's count, and each count's gap (c06b).
    const cWaits = whRoutes.countWaits(store.db);
    const cGaps = whRoutes.countGaps(store.db);
    const jobs = [];
    const rec = {};
    const of = (id) => (rec[id] ||= { trips: 0, onTime: 0, timed: 0, days: 0, dayN: 0, sentMonth: 0, redosMonth: 0 });
    for (const order of store.listOrders()) {
      for (const item of order.items) {
        for (const r of item.sends || []) if (r.houseId && monthOf(r.at) === month && r === (item.sends || []).find((x) => x.houseId === r.houseId && monthOf(x.at) === month)) of(r.houseId).sentMonth += 1;
        const plan = item.plan;
        for (const r of [...(item.redos || []), ...(plan ? plan.jobs.flatMap((j) => j.redos || []) : [])]) if (r.houseId && !r.with && monthOf(r.at) === month) of(r.houseId).redosMonth += 1;
        // (A plan's jobs: each trip counts, the ones checked and the ones out.)
        const trips = plan ? plan.jobs.flatMap((j) => [...(j.trips || []), ...(j.house ? [j.house] : [])]) : [item.house || item.houseDone].filter(Boolean);
        for (const trip of trips) {
          if (!trip.houseId || trip.with || trip.at < since) continue; // (#373: a step done with another is that trip)
          const doneAt = trip.readyAt || trip.backAt;
          const r = of(trip.houseId);
          if (doneAt) {
            r.days += (Date.parse(doneAt) - Date.parse(trip.at)) / 864e5;
            r.dayN += 1;
            if (trip.due) {
              r.timed += 1;
              if (finance.dayOf(doneAt) <= trip.due) r.onTime += 1;
            }
          }
        }
        // A cancelled order: its jobs still out stay here, marked, until they are back with us (#120); nothing else.
        const out = (plan ? plan.jobs.filter((j) => j.house).map((j) => ({ job: j, h: j.house })) : item.house ? [{ job: null, h: item.house }] : [])
          .filter((x) => !order.cancelled || x.h.state === 'away');
        if (!out.length) continue;
        const view = adminItem(order, item, order.items.indexOf(item));
        for (const { job, h } of out) {
          const late = h.state === 'away' && h.step !== 'ready' && h.due && h.due < today ? daysBetween(h.due, today) : 0;
          const chargeOf = (jid) => charges.filter((c) => c.itemId === item.id && c.houseId === h.houseId && !c.void && (c.jobId || null) === jid).slice(-1)[0];
          // (#373: the steps done there with it: one row, its cost theirs too.)
          const riders = job && Array.isArray(h.withJobs) ? h.withJobs.map((id) => plans.jobOf(plan, id)).filter(Boolean) : [];
          const charge = ((list) => (list.length ? { amount: finance.round2(list.reduce((n, c) => n + (Number(c.amount) || 0), 0)), priced: list.every((c) => c.priced) } : null))([chargeOf(job ? job.id : null), ...riders.map((r) => chargeOf(r.id))].filter(Boolean));
          const step = job ? plan.steps.find((x) => x.id === job.step) : null;
          // (#377: an item sent whole and made again by piece, name or photo: the row counts what went back only.)
          const rcut = !job && item.redo && (item.redo.pieces || item.redo.prints) && !['printed', 'shipped'].includes(item.status) ? cutForRedo(item, item.redo) : null;
          const lines = job ? jobLines(item, plan, job, copiesOf(item)) : rcut && Array.isArray(rcut.quantities) && rcut.quantities.length ? rcut.quantities : null;
          jobs.push({
            itemId: item.id, orderId: order.id, orderNumber: order.number, customer: (view.customer || {}).name || '',
            productName: item.productName, color: item.color || null, size: item.size || null,
            // (Its product code, #136; a plan's part, its own lines' codes only.)
            ...(lines && item.quantities && item.quantities.length ? partSkus(item, lines) : { ...(view.sku ? { sku: view.sku } : {}), ...(view.skuLines ? { skuLines: view.skuLines } : {}) }),
            quantities: lines ? (item.quantities && item.quantities.length ? lines : null) : view.quantities || null,
            pieces: lines ? lines.reduce((n, l) => n + l.qty, 0) : rcut ? copiesOf(rcut) : copiesOf(item), preview: (view.sides[0] || {}).previewUrl || null, status: item.status,
            ...(rcut || (job && jobPick(job)) ? { remake: true } : {}),
            // (Packs: «٣ باكوهات (٣٠٠ نسخة)», the same words as the work plan's, #118.)
            ...((pk) => (pk ? { packText: pk } : {}))(dispatch.packCount({ productId: item.productId, size: item.size, quantities: lines ? (item.quantities && item.quantities.length ? lines : null) : item.quantities, copies: lines ? lines.reduce((n, l) => n + l.qty, 0) : rcut ? copiesOf(rcut) : copiesOf(item) })),
            deliverBy: (order.delivery && order.delivery.by) || null, house: h, late, waitsSample: sampleWaits(h),
            // (#337 Part B: «فيها مشكلة» asks which pieces: the job's part's lines, or the remade ones; and whether we gave
            // the blanks, for «على حساب مين؟».)
            ...((pl) => (pl ? { pieceLines: pl } : {}))(job ? jobPieceLines(item, plan, job) : itemCheckLines(item)),
            ...((job ? jobPick(job) : item.redo && item.redo.pieces) ? { pieceRemade: true } : {}),
            // (#337 R2: a names list or a photo set sent whole: its tick list at «فيها مشكلة», and a remake's own ticks.)
            ...(!job && remakeTicks.kindOf(item) ? { ticksKind: remakeTicks.kindOf(item), designId: item.designId, ...(item.photos ? { photos: item.photos.map((ph) => ({ n: ph.n, size: ph.size, copies: ph.copies })) } : {}), ...(item.redo && (item.redo.rows || item.redo.prints) ? { redoTicks: { ...(item.redo.rows ? { rows: item.redo.rows } : {}), ...(item.redo.prints ? { prints: item.redo.prints } : {}) } } : {}) } : {}),
            blanksOurs: Boolean(view.blanksOurs),
            ...(order.cancelled ? { cancelled: true } : {}),
            // (One job of a plan: which step of how many, its method, and its part.)
            ...(job ? { jobId: job.id, stage: { n: plan.steps.indexOf(step) + 1, of: plan.steps.length, process: step.process, name: dispatch.METHOD_NAMES[step.process] || (step.process === 'finish' ? { en: 'Finishes', ar: 'تشطيبات' } : null), part: job.part, parts: plan.parts.length, ...(riders.length ? { with: riders.map((r) => { const rs = plan.steps.find((x) => x.id === r.step); return { n: plan.steps.indexOf(rs) + 1, process: rs.process, name: dispatch.METHOD_NAMES[rs.process] || null }; }) } : {}) } } : {}),
            ...(charge ? { cost: { amount: charge.amount, priced: charge.priced } } : {}),
            ...((w) => (w ? { countWait: { who: w.who } } : {}))(h.state === 'back' && cWaits.get(`${item.id}|${job ? job.id : ''}`)),
            ...((g) => (g ? { countGap: g } : {}))(h.state === 'back' && cGaps.get(`${item.id}|${job ? job.id : ''}`)),
          });
        }
      }
    }
    const rank = (j) => (j.late ? 0 : j.house.state === 'back' ? 3 : j.house.step === 'ready' ? 1 : 2);
    jobs.sort((a, b) => rank(a) - rank(b) || b.late - a.late || String(a.house.due || '9').localeCompare(String(b.house.due || '9')) || String(a.house.at).localeCompare(String(b.house.at)));
    const parties = finance.partiesOf(store.db);
    const list = houses().map((h) => {
      const r = rec[h.id] || of(h.id);
      const party = parties.find((p) => p.id === `h-${h.id}`);
      return {
        id: h.id, name: h.name, whatsapp: h.whatsapp ? dispatch.whatsappDigits(h.whatsapp) : null, notes: h.notes || '',
        out: jobs.filter((j) => j.house.houseId === h.id).length,
        onTime: r.timed ? Math.round((r.onTime / r.timed) * 100) : null, timed: r.timed,
        avgDays: r.dayN ? Math.round((r.days / r.dayN) * 10) / 10 : null,
        sentMonth: r.sentMonth, redosMonth: r.redosMonth,
        ...(party ? { owed: finance.partySummary(store.db, party, today).balance } : {}),
      };
    });
    res.json({ today, jobs, houses: list });
  });
  // The team's check of the sample: fine (the rest can be made), or a problem (why; the house is told by WhatsApp).
  app.post('/api/admin/items/:itemId/house-sample-check', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '4kb' }), (req, res) => {
    const b = req.body || {};
    const ok = b.ok === true;
    const note = String(b.note || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 300);
    if (!ok && !note) throw new HttpError(400, 'sampleWhy');
    let cur;
    store.mutate(() => {
      cur = houseJob(req);
      const h = cur.h;
      const last = (h.samples || []).slice(-1)[0];
      if (!last) throw new HttpError(409, 'sampleNoPhoto');
      h.sample = { ok, n: last.n, at: new Date().toISOString(), by: whoName(req), ...(note ? { note } : {}) };
      houseLog(h, req, { kind: ok ? 'sampleOk' : 'sampleBad', n: last.n, ...(note ? { text: note } : {}) });
    });
    houseAnswer(res, cur);
  });

  function markShipped(order, req) {
    const now = new Date().toISOString();
    for (const it of order.items) {
      // (#337: a new piece being made again keeps its own state: shipped on its own.)
      if (it.again && !it.again.shippedAt && it.status !== 'printed' && it.status !== 'shipped') continue;
      if (it.status !== 'shipped') {
        it.status = 'shipped';
        it.history.push({ status: 'shipped', at: now });
      }
    }
    const first = !(order.shipment && order.shipment.shippedAt);
    order.shipment = { ...(order.shipment || {}), shippedAt: (order.shipment && order.shipment.shippedAt) || now };
    // Shipped: its shelf is free again (QA #42).
    if (order.shelf) { order.shelfWas = order.shelf; delete order.shelf; giveFreedShelf(store.db); }
    for (const it of order.items) { if (it.house) keepTrip(it, it.house); delete it.house; }
    return first;
  }

  /** A piece made again is on its way (QA #80): the customer is told, as for the order's first shipment. */
  function sendAgainShipped(order, item, req) {
    if (typeof notify.againShipped !== 'function') return;
    notify.againShipped(forCustomer(order), item, { origin: linkBase(req) })
      .then((result) => {
        item.again = { ...(item.again || {}), told: { ...(result || {}), at: new Date().toISOString() } };
        store.save();
      })
      .catch((e) => console.warn('[notify] new piece email failed:', e.message));
  }
  // A piece made again after the order was delivered (Get help → "Make it again"): shipped on its own (with its courier
  // and tracking number if any), then delivered, which opens 7 more days to report a problem with it (QA #80).
  app.patch('/api/admin/items/:itemId/again', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '2kb' }), (req, res) => {
    const b = req.body || {};
    for (const k of ['courier', 'trackingNumber']) if (b[k] != null && typeof b[k] !== 'string') throw new HttpError(400, 'badProductField', { field: k });
    const text = (v, max) => (v == null ? null : String(v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) || null);
    let cur;
    let told = false;
    store.mutate(() => {
      cur = store.findItem(req.params.itemId);
      if (!cur) throw new HttpError(404, 'itemNotFound');
      const { order: o, item: it } = cur;
      if (o.cancelled) throw new HttpError(409, 'orderCancelled');
      if (!it.again) throw new HttpError(409, 'jobMoved');
      const now = new Date().toISOString();
      if (b.shipped === true) {
        if (it.status !== 'printed' && it.status !== 'shipped') throw new HttpError(409, 'againNotReady');
        if (it.status !== 'shipped') { it.status = 'shipped'; it.history.push({ status: 'shipped', at: now }); }
        if (!it.again.shippedAt) { it.again.shippedAt = now; told = true; }
        if ('courier' in b) it.again.courier = text(b.courier, 60);
        // (Latin digits, as the order's own shipment keeps them: couriers and the English email use them. QA #80.)
        if ('trackingNumber' in b) it.again.trackingNumber = text(String(b.trackingNumber).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)), 80);
      } else if (b.delivered === true) {
        if (!it.again.shippedAt) throw new HttpError(409, 'againNotShipped');
        it.again.deliveredAt = it.again.deliveredAt || now;
      } else if (b.delivered === false) {
        delete it.again.deliveredAt; // (marked delivered by mistake)
      } else throw new HttpError(400, 'badRequest');
    });
    if (told) sendAgainShipped(cur.order, cur.item, req);
    const name = cur.item.productName || {};
    res.locals.summary = enAr(`#${cur.order.number}: new piece of ${name.en || ''} ${b.shipped ? 'shipped' : b.delivered ? 'delivered' : 'not delivered yet'}`, `#${cur.order.number}: القطعة الجديدة من ${name.ar || ''} ${b.shipped ? 'اتشحنت' : b.delivered ? 'اتسلمت' : 'لسه ما اتسلمتش'}`);
    res.json(adminItem(cur.order, cur.item, cur.order.items.indexOf(cur.item)));
  });

  // Shipping details and delivery, set by the shop.
  app.patch('/api/admin/orders/:orderId/shipment', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '4kb' }), (req, res) => {
    let order = UUID_RE.test(req.params.orderId) && store.getOrder(req.params.orderId);
    if (!order) throw new HttpError(404, 'orderNotFound');
    if (order.cancelled) throw new HttpError(409, 'orderCancelled');
    const b = req.body || {};
    if ((b.shipped === true || b.delivered === true) && waitsForPayment(order)) throw new HttpError(409, 'notPaidYet'); // (QA #24)
    // (Text or a number only: a list or an object showed as "[object Object]" on the customer's page. QA 25 Nov.)
    for (const k of ['courier', 'trackingNumber', 'trackingUrl', 'eta']) if (b[k] != null && typeof b[k] !== 'string' && typeof b[k] !== 'number') throw new HttpError(400, 'badProductField', { field: k });
    const text = (v, max) => (v == null ? null : String(v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) || null);
    const s = {}; // (only the fields sent: the rest is taken from the latest order under the lock)
    if ('courier' in b) s.courier = text(b.courier, 60);
    // (Typed with Arabic or Persian digits: kept in Latin digits, as couriers and the English email show them.)
    if ('trackingNumber' in b) s.trackingNumber = text(typeof b.trackingNumber === 'string' ? b.trackingNumber.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)) : b.trackingNumber, 80);
    if ('trackingUrl' in b) {
      const u = text(b.trackingUrl, 500);
      if (u && !/^https?:\/\/[^\s]+$/i.test(u)) throw new HttpError(400, 'badTrackingUrl');
      s.trackingUrl = u;
    }
    if ('eta' in b) {
      const d = text(b.eta, 10);
      if (d && (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d + 'T00:00:00Z')) || new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) !== d)) throw new HttpError(400, 'badDate');
      // Not before the day the order was placed (a month or year picked wrong on a phone went to the customer's page. QA #8).
      if (d && d < SHOP_DAY.format(new Date(order.createdAt))) throw new HttpError(400, 'etaBeforeOrder', { date: SHOP_DAY.format(new Date(order.createdAt)) });
      s.eta = d;
    }
    // A job still waiting for review or the customer's approval can't be shipped.
    if ((b.shipped === true || b.delivered === true) && order.items.some((it) => REVIEW_STATUSES.includes(it.status))) throw new HttpError(409, 'notApproved');
    // …nor one whose corrected print file is being saved right now (it goes back to the customer for approval). QA 25 Nov.
    if ((b.shipped === true || b.delivered === true) && order.items.some((it) => replacingItems.has(it.id))) throw new HttpError(409, 'fileBeingReplaced');
    // …nor an order with a piece not done yet (back from its printer or workshop and checked, or a plain item made
    // ready): it shipped nothing made, booked the sale and left the blanks in stock (#245, no printing in house).
    // (#337: a new piece being made again after the order shipped never holds the first parcel back.)
    const notMade = (o) => o.items.some((it) => it.status !== 'printed' && it.status !== 'shipped' && !(it.again && !it.again.shippedAt && o.shipment && o.shipment.shippedAt));
    if ((b.shipped === true || b.delivered === true) && notMade(order)) throw new HttpError(409, 'notMadeYet');
    // Saved under the lock with the latest order (an item marked shipped on another copy meanwhile: told once).
    let first = false;
    store.mutate(() => {
      const o = store.getOrder(order.id);
      if (!o) throw new HttpError(404, 'orderNotFound');
      // (Checked again on the latest order: a cancel pressed on another copy in the same second. QA #49.)
      if (o.cancelled) throw new HttpError(409, 'orderCancelled');
      if ((b.shipped === true || b.delivered === true) && waitsForPayment(o)) throw new HttpError(409, 'notPaidYet');
      if ((b.shipped === true || b.delivered === true) && o.items.some((it) => REVIEW_STATUSES.includes(it.status) || replacingItems.has(it.id))) {
        throw new HttpError(409, o.items.some((it) => REVIEW_STATUSES.includes(it.status)) ? 'notApproved' : 'fileBeingReplaced');
      }
      if ((b.shipped === true || b.delivered === true) && notMade(o)) throw new HttpError(409, 'notMadeYet');
      o.shipment = { ...(o.shipment || {}), ...s };
      if (b.shipped === true || b.delivered === true) first = markShipped(o, req);
      if (b.delivered === true) o.shipment.deliveredAt = o.shipment.deliveredAt || new Date().toISOString();
      if (b.delivered === false) o.shipment.deliveredAt = null;
      order = o;
    });
    if (first) sendShipped(order, req);
    res.json({ shipment: publicShipment(order), status: orderStatus(order), timeline: orderTimeline(order) });
  });
  /** The payment status button: { status: 'paid' | 'pending' }. Checked first (cancelled, a bad status). */
  const payStatusOf = (req, order) => {
    const status = (req.body || {}).status;
    if (!['paid', 'pending'].includes(status)) throw new HttpError(400, 'badStatus', { list: 'paid, pending' });
    // (A cancelled order isn't marked paid: QA #45.)
    if (status === 'paid' && order.cancelled) throw new HttpError(409, 'orderCancelled');
    // (Paid in advance: "not paid" is waiting for the money again. QA #24.)
    return status === 'pending' && isPrepaid(order) ? 'awaiting' : status;
  };
  const setPayStatus = (req) => {
    const order = UUID_RE.test(req.params.orderId) && store.getOrder(req.params.orderId);
    if (!order) throw new HttpError(404, 'orderNotFound');
    const status = payStatusOf(req, order);
    order.payment = { ...(order.payment || { method: 'transfer' }), status, ...(status === 'paid' ? { paidAt: new Date().toISOString() } : { paidAt: null }) };
    store.save();
    if (status === 'paid') paidNow(order.id);
    return { payment: order.payment };
  };
  app.patch('/api/admin/orders/:orderId/payment', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '1kb' }), (req, res) => {
    res.json(setPayStatus(req));
  });

  // ---------- Cancel, refund, team notes (owner's decision, 28 Nov: QA #9) ----------
  // Cancel: an order not shipped yet, with a reason; its jobs leave the queue and Review, it is no sale in Accounts,
  // and the customer's page says it was cancelled. Refund: on a paid order, all or part of what was paid, taken off
  // the sales. Notes: short lines for the team only, with who wrote them and when. A team member's cancel or refund
  // waits for an owner (src/roles.js).
  const orderFor = (req) => {
    const order = UUID_RE.test(req.params.orderId) && store.getOrder(req.params.orderId);
    if (!order) throw new HttpError(404, 'orderNotFound');
    return order;
  };
  const shortText = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
  const whoName = (req) => (req.adminWho && (req.adminWho.shown || req.adminWho.name)) || 'owner';
  const isShipped = (o) => Boolean(o.shipment && o.shipment.shippedAt) || o.items.some((i) => i.status === 'shipped');
  const refundedOf = (o) => round2((o.refunds || []).reduce((n, r) => n + (Number(r.amount) || 0), 0));
  const cancelCheck = (order, b) => {
    if (order.cancelled) throw new HttpError(409, 'orderCancelled');
    if (isShipped(order)) throw new HttpError(409, 'cancelShipped');
    if (!shortText(b.reason, 300)) throw new HttpError(400, 'cancelReason');
  };
  const refundCheck = (order, b) => {
    if (!order.payment || order.payment.status !== 'paid') throw new HttpError(409, 'refundNotPaid');
    const amount = accounting.money(b.amount, { min: 0.01 });
    const left = round2(accounting.cashPaid(order) - refundedOf(order)); // acct: up to the money received, not the total (§5.7)
    if (amount === null || amount === undefined || amount > left) throw new HttpError(400, 'refundAmount', { amount: left });
    return amount;
  };
  // ---------- Gifts from Management (owner's plan, 29 Nov; release 1: a copy of an item, a plain extra) ----------
  const GIFT_ITEM_KINDS = new Set(['product', 'blank']);
  const giftCopyable = (it) => !it.gift && !it.merge && GIFT_ITEM_KINDS.has(it.kind || 'product');
  const giftInReview = (it) => it.status === 'review' || Boolean(it.review && it.review.needed && it.review.status === 'pending');
  const giftOrderFor = (req) => {
    const o = orderFor(req);
    if (o.cancelled || isShipped(o)) throw new HttpError(409, 'giftTooLate');
    return o;
  };
  const GIFT_MOST = 20;
  const giftQty = (b, piece) => {
    const n = piece ? Number(b.qty) : stock.qtyOf(b.qty, { min: 0.001, max: 1e4 });
    if (!(n > 0) || (piece && !Number.isInteger(n))) throw new HttpError(400, 'badQty');
    // (21 was answered «اكتب كمية أكبر من صفر»: it says the most a gift takes. QA #99, G-10.)
    if (piece && n > GIFT_MOST) throw new HttpError(400, 'giftQtyMost', { n: GIFT_MOST });
    return n;
  };
  const giftMessage = (b) => {
    const m = String(b.message == null ? '' : b.message).replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
    if (m.length > 200) throw new HttpError(400, 'giftMessage');
    return m;
  };
  /** The copy's own shape: the item's first size, `qty` of them (a plain item: `qty` copies). */
  const giftShape = (x, qty) => {
    if (x.kind === 'blank') return { copies: qty };
    const first = x.quantities && x.quantities[0];
    // (Its pieces in copies too, as ordinary items have: the order page read "1 piece" beside "×2".)
    if (first) return { quantities: [{ ...first, qty, ...('unitPrice' in first ? { unitPrice: 0 } : {}) }], ...(qty > 1 ? { copies: qty } : {}) };
    return qty > 1 ? { quantities: [{ color: x.color, size: x.size, qty, unitPrice: 0 }], copies: qty } : {};
  };
  const shopNeeds = (designs) => [...addNeeds(designs).values()].filter((x) => x.n > 0).map((x) => ({ pid: x.pid, combo: x.combo || null, n: x.n }));
  const giftsSaid = (o, g, lang) => {
    // (QA #324: an extra's name is { en, ar } since #317; a stock piece keeps its warehouse name.)
    const nm = g.stockName || g.name;
    const name = (nm && typeof nm === 'object' ? nm[lang] || nm.en : nm) || (g.productName && (g.productName[lang] || g.productName.en)) || '';
    return lang === 'ar' ? `هدية على الطلب \u2066#${o.number}\u2069: ${name}${g.gift && g.gift.surprise ? ' (مفاجأة)' : ''}` : `Gift on order #${o.number}: ${name}${g.gift && g.gift.surprise ? ' (surprise)' : ''}`;
  };
  app.post('/api/admin/orders/:orderId/gifts', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '2kb' }), (req, res) => {
    const b = req.body || {};
    const order = giftOrderFor(req);
    const gift = { at: new Date().toISOString(), by: whoName(req), message: giftMessage(b), surprise: b.surprise !== false };
    let added;
    let saved;
    if (b.kind === 'copy') {
      const src = order.items.find((x) => x.id === String(b.itemId || ''));
      if (!src) throw new HttpError(404, 'itemNotFound');
      if (!giftCopyable(src)) throw new HttpError(409, 'giftNotCopyable');
      // An item still in Review (embroidery, a warned file, a sample first): no copy yet. The copy went straight to the
      // print queue with the design as it was before Review fixed it, past the rule that warned jobs are looked at
      // (#39). Once it is approved, the copy is made from the approved version (QA #88).
      if (giftInReview(src)) throw new HttpError(409, 'giftInReview');
      const qty = giftQty(b, true);
      const d = store.getDesign(src.designId);
      if (!d || !fs.existsSync(store.designDir(d.id))) throw new HttpError(409, 'giftNotCopyable');
      const mb = Math.max(1, Math.ceil(dirBytes(store.designDir(d.id)) / 1e6));
      if (!takeShopBudget('reorderMB', LIMITS.reorderMB, mb)) throw new HttpError(429, 'tooManyWait', { min: 60 });
      const { design } = copyDesign(d);
      const shape = giftShape(src, qty);
      store.mutate((db) => {
        const o = store.getOrder(order.id);
        if (o.cancelled || isShipped(o)) throw new HttpError(409, 'giftTooLate');
        const nd = db.designs[design.id];
        // (Its status stays "ready", as an ordered design's does: "ordered" kept its print files from being made.)
        Object.assign(nd, { orderId: o.id, status: 'ready', price: 0, gift: true }, nd.kind === 'blank' ? { copies: qty } : shape.quantities ? { quantities: shape.quantities } : {});
        // (A product counted in the shop's stock: the gift takes one too, given back if it's removed or cancelled.)
        stockRetake(db, shopNeeds([nd]), req);
        const now = new Date().toISOString();
        const it = JSON.parse(JSON.stringify(src));
        for (const k of ['house', 'houseDone', 'houseTrips', 'plan', 'again', 'redo', 'redos', 'sends', 'filmBatch', 'actualCost', 'actualCostAt', 'proofToken', 'unitPrice', 'quantities', 'copies', 'costAtOrder', 'sampleWanted']) delete it[k];
        Object.assign(it, { id: crypto.randomUUID(), designId: nd.id, price: 0, status: 'queued', history: [{ status: 'queued', at: now }], review: { needed: false, reasons: [], status: 'done' }, gift, ...shape });
        const costs = db.costs || {};
        if (costs[it.productId]) it.costAtOrder = accounting.itemCostFrom(costs, it);
        o.items.push(it);
        added = it;
        saved = o;
      });
    } else if (b.kind === 'extra') {
      const m = stock.materialOf(store.db, String(b.materialId || ''));
      if (!m) throw new HttpError(404, 'materialNotFound');
      if (!m.gift || m.archived) throw new HttpError(409, 'notGiftable');
      // (Blanks and returned ready-made pieces only, never production supplies or packaging: #202, W-95.)
      if (['supply', 'packaging'].includes(warehouse.kindOf(store.db, m))) throw new HttpError(409, 'notGiftable');
      const qty = giftQty(b, m.unit === 'piece');
      store.mutate((db) => {
        const o = store.getOrder(order.id);
        if (o.cancelled || isShipped(o)) throw new HttpError(409, 'giftTooLate');
        const now = new Date().toISOString();
        // (#269: a returned ready-made piece is one real piece: never given beyond what is left on the shelf. Blanks keep
        // "never a block": their counts can lag the shelf.)
        if (warehouse.kindOf(db, m) === 'ready' && qty > stock.lotsOf(db, m.id).reduce((n, l) => n + l.left, 0) + 1e-9) throw new HttpError(409, 'readyGone');
        // (#317: a returned ready-made piece is given under its product's own name, in the customer's language; the
        // warehouse's «مج سيراميك (مرتجع POD-1002)», with another order's number, stays for the dashboard: `stockName`.)
        const readyProduct = warehouse.kindOf(db, m) === 'ready' && m.productId ? getProduct(m.productId) : null;
        const ex = { id: crypto.randomUUID(), materialId: m.id, name: readyProduct ? { en: readyProduct.name.en, ar: readyProduct.name.ar } : m.name, ...(readyProduct ? { stockName: m.name } : {}), unit: m.unit, qty, gift };
        // (Out of stock it's still given: owed at the highest listed price, put right by the next bill.)
        ex.moveId = stock.consume(db, { materialId: m.id, qty, kind: 'use', date: finance.dayOf(now), at: now, id: crypto.randomUUID(), itemId: ex.id, orderNo: o.number, note: 'gift', by: whoName(req) }).id;
        o.extras = [...(o.extras || []), ex];
        added = ex;
        saved = o;
      });
    } else throw new HttpError(400, 'badRequest');
    res.locals.summary = enAr(giftsSaid(saved, added, 'en'), giftsSaid(saved, added, 'ar'));
    const row = adminOrderRows().find((x) => x.id === saved.id);
    res.status(201).json({ gift: added.designId ? adminItem(saved, added, saved.items.indexOf(added)) : { ...added }, order: row });
  });
  // A gift taken off before it ships: a copy not started yet (its design and shop stock given back), or an extra (back
  // to stock).
  app.delete('/api/admin/orders/:orderId/gifts/:id', (req, res, next) => requireAdmin(req, res, next), (req, res) => {
    const order = giftOrderFor(req);
    let gone;
    store.mutate((db) => {
      const o = store.getOrder(order.id);
      if (o.cancelled || isShipped(o)) throw new HttpError(409, 'giftTooLate');
      const i = o.items.findIndex((x) => x.id === req.params.id && x.gift);
      if (i >= 0) {
        const it = o.items[i];
        if (!['queued', 'review'].includes(it.status)) throw new HttpError(409, 'giftStarted');
        const d = db.designs[it.designId];
        if (d) {
          for (const x of shopNeeds([d])) {
            const e = db.catalog && db.catalog.products && db.catalog.products[x.pid];
            if (!e || typeof leftOf(e, x.combo) !== 'number') continue;
            if (x.combo) e.variantStock[x.combo] += x.n;
            else e.stock += x.n;
          }
          d.orderId = null;
          d.status = 'ready';
        }
        gone = o.items.splice(i, 1)[0];
      } else {
        const j = (o.extras || []).findIndex((x) => x.id === req.params.id);
        if (j < 0) throw new HttpError(404, 'notFound');
        const ex = o.extras[j];
        const mv = ex.moveId && (db.stockMoves || []).find((x) => x.id === ex.moveId && !x.undone);
        if (mv) stock.undoMove(db, mv, new Date().toISOString());
        gone = o.extras.splice(j, 1)[0];
      }
    });
    res.locals.summary = enAr(`Took a gift off order #${order.number}`, `شال هدية من الطلب \u2066#${order.number}\u2069`);
    res.json({ ok: true, removed: gone.id });
  });
  // The words on a gift's card, put right after it was added (a typo, a name): until the order ships. The card was
  // readable in a tooltip only and could not be changed without taking the gift off (QA #99, G-9).
  app.patch('/api/admin/orders/:orderId/gifts/:id', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '2kb' }), (req, res) => {
    const order = giftOrderFor(req);
    const message = giftMessage(req.body || {});
    let saved;
    let g;
    store.mutate(() => {
      const o = store.getOrder(order.id);
      if (o.cancelled || isShipped(o)) throw new HttpError(409, 'giftTooLate');
      g = o.items.find((x) => x.id === req.params.id && x.gift) || (o.extras || []).find((x) => x.id === req.params.id && x.gift);
      if (!g) throw new HttpError(404, 'notFound');
      g.gift.message = message;
      saved = o;
    });
    res.locals.summary = enAr(`Changed the card of a gift on order #${order.number}`, `غيّر كلام كارت هدية على الطلب \u2066#${order.number}\u2069`);
    const row = adminOrderRows().find((x) => x.id === saved.id);
    res.json({ gift: g.designId ? adminItem(saved, g, saved.items.indexOf(g)) : { ...g }, order: row });
  });
  /** What a gift would cost: a copy at the item's costs (stock, typed), an extra at the price its next pieces cost. */
  app.get('/api/admin/gifts/estimate', (req, res, next) => requireAdmin(req, res, next), (req, res) => {
    const q = req.query || {};
    let cost = null;
    if (q.kind === 'copy') {
      const o = UUID_RE.test(String(q.orderId || '')) && store.getOrder(String(q.orderId));
      const src = o && o.items.find((x) => x.id === String(q.itemId || ''));
      if (!src) throw new HttpError(404, 'itemNotFound');
      const qty = giftQty(q, true);
      const one = { ...src, ...giftShape(src, qty) };
      delete one.actualCost;
      const costs = store.db.costs || {};
      const typed = costs[src.productId] ? accounting.itemCostFrom(costs, one).total : null;
      const mat = (store.db.recipes || {})[src.productId] ? stock.recipeCost(store.db, src.productId).total * qty : null;
      cost = typed != null ? (mat != null ? round2(typed - accounting.itemCostFrom(costs, one).blank + mat) : typed) : mat != null ? round2(mat) : null;
    } else if (q.kind === 'extra') {
      const m = stock.materialOf(store.db, String(q.materialId || ''));
      if (!m) throw new HttpError(404, 'materialNotFound');
      const qty = giftQty(q, m.unit === 'piece');
      const lot = stock.lotsOf(store.db, m.id)[0];
      cost = round2(qty * (lot ? lot.unitCost : stock.zeroStockCost(store.db, m)));
    } else throw new HttpError(400, 'badRequest');
    res.json({ cost });
  });
  app.post('/api/admin/orders/:orderId/cancel', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '2kb' }), (req, res) => {
    const b = req.body || {};
    let order = orderFor(req);
    cancelCheck(order, b);
    store.mutate((db) => {
      const o = store.getOrder(order.id);
      cancelCheck(o, b);
      o.cancelled = { at: new Date().toISOString(), by: whoName(req), reason: shortText(b.reason, 300) };
      // Paid (in part or all) with the customer's credit: that credit goes back to their wallet, not counted as money to
      // refund (QA #63).
      if (o.creditUsed > 0) {
        walletMove(db, creditHome(o), o.creditUsed, 'cancelBack', { orderNo: o.number });
        o.cancelled.creditBack = o.creditUsed;
      }
      // (The pieces not made go back in stock; the made ones only when the person cancelling says so. QA #50.)
      const back = stockBack(db, o, { made: b.restockMade === true });
      if (back.length) o.cancelled.restocked = back;
      extrasBack(db, o);
      order = o;
    });
    res.locals.summary = enAr(`Cancelled order #${order.number}: ${order.cancelled.reason}`, `لغى الطلب #${order.number}: ${order.cancelled.reason}`);
    notify.orderCancelled(forCustomer(order), { origin: linkBase(req) }).catch((e) => console.warn('[notify] cancelled', e.message)); // (QA #61)
    res.json({ cancelled: order.cancelled, status: orderStatus(order) });
  });
  app.post('/api/admin/orders/:orderId/uncancel', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '1kb' }), (req, res) => {
    let order = orderFor(req);
    if (!order.cancelled) throw new HttpError(409, 'orderNotCancelled');
    store.mutate((db) => {
      const o = store.getOrder(order.id);
      if (!o.cancelled) throw new HttpError(409, 'orderNotCancelled');
      // (A book whose child's photo was removed after the cancel can't be printed any more: QA #100.)
      if (o.items.some((it) => it.kind === 'book' && (db.designs[it.designId] || {}).photoRemoved)) throw new HttpError(409, 'uncancelBookPhoto');
      // (Its coupon use was given back: brought back only while the coupon still has room for it. QA #50.)
      const cp = o.coupon && (db.coupons || []).find((x) => (o.coupon.id ? x.id === o.coupon.id : x.code === o.coupon.code));
      if (cp && cp.maxUses && coupons.usesOf(db.orders, cp) >= cp.maxUses) throw new HttpError(409, 'uncancelCoupon', { code: cp.code });
      if (cp && cp.perCustomer && o.customer && db.orders.filter((x) => coupons.usedOn(x, cp) && x.customer && x.customer.phone === o.customer.phone).length >= cp.perCustomer) throw new HttpError(409, 'uncancelCoupon', { code: cp.code });
      // (What went back on the shelf is taken again, or the order stays cancelled: QA #50.)
      if (o.cancelled.restocked) stockRetake(db, o.cancelled.restocked, req);
      // (Its gifts from stock taken again.)
      for (const ex of o.extras || []) {
        const mv = ex.moveId && (db.stockMoves || []).find((x) => x.id === ex.moveId);
        if (mv && mv.undone) {
          const at = new Date().toISOString();
          ex.moveId = stock.consume(db, { materialId: ex.materialId, qty: ex.qty, kind: 'use', date: finance.dayOf(at), at, id: crypto.randomUUID(), itemId: ex.id, orderNo: o.number, note: 'gift', by: whoName(req) }).id;
        }
      }
      // (The credit it gave back is taken again, while the wallet still has it: QA #63.)
      if (o.cancelled.creditBack > 0) {
        const key = walletKey(creditHome(o));
        const w = key && (db.wallets || {})[key];
        if (!w || w.balance + 0.004 < o.cancelled.creditBack) throw new HttpError(409, 'uncancelCredit');
        walletMove(db, creditHome(o), -o.cancelled.creditBack, 'spent', { orderNo: o.number });
      }
      o.cancelledBefore = [...(o.cancelledBefore || []), o.cancelled].filter(Boolean).slice(-5);
      delete o.cancelled;
      order = o;
    });
    res.locals.summary = enAr(`Brought back order #${order.number}`, `رجّع الطلب #${order.number}`);
    res.json({ cancelled: null, status: orderStatus(order) });
  });
  app.post('/api/admin/orders/:orderId/refunds', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '2kb' }), (req, res) => {
    const b = req.body || {};
    let order = orderFor(req);
    refundCheck(order, b);
    let r;
    store.mutate(() => {
      const o = store.getOrder(order.id);
      const amount = refundCheck(o, b);
      acct.lockCheck(finance.dayOf(new Date().toISOString())); // acct: month lock (§2)
      const placeId = placeChosen(b.placeId);
      // (#278 re-test: its e-mail goes after the answer; removed meanwhile, it still counts as e-mailed: `emailing`.)
      const willEmail = Boolean(o.customer && o.customer.email && notify.emailReady());
      r = { id: crypto.randomUUID(), amount, note: shortText(b.note, 300) || null, at: new Date().toISOString(), by: whoName(req), ...(placeId ? { placeId } : {}), ...(willEmail ? { emailing: true } : {}) };
      o.refunds = [...(o.refunds || []), r];
      order = o;
    });
    res.locals.summary = enAr(`Refund on order #${order.number}: ${moneyIn(r.amount, 'en')}`, `استرجاع على الطلب #${order.number}: ${moneyIn(r.amount, 'ar')}`);
    // (Its email's sending kept on the refund: removing it later offers the customer a correction. #278.)
    const settled = (ok) => store.mutate((db) => {
      const o = db.orders.find((x) => x.id === order.id);
      const kept = o && [...(o.refunds || []), ...(o.refundsRemoved || [])].find((x) => x.id === r.id);
      if (!kept) return;
      delete kept.emailing;
      if (ok) kept.emailedAt = new Date().toISOString();
    });
    notify.refundRecorded(forCustomer(order), r, { origin: linkBase(req) }).then((sent) => settled(Boolean(sent && sent.email === 'sent')))
      .catch((e) => { console.warn('[notify] refund', e.message); if (r.emailing) settled(false); }); // (QA #61)
    res.json({ refunds: order.refunds, refunded: refundedOf(order) });
  });
  // A refund recorded by mistake: taken back by Management (kept in the Activity log: QA #44).
  app.delete('/api/admin/orders/:orderId/refunds/:refundId', (req, res, next) => requireAdmin(req, res, next), (req, res) => {
    let order = orderFor(req);
    let gone;
    let correct = false;
    store.mutate(() => {
      const o = store.getOrder(order.id);
      gone = (o.refunds || []).find((r) => r.id === req.params.refundId);
      if (!gone) throw new HttpError(404, 'notFound');
      if (gone.at) acct.lockCheck(finance.dayOf(gone.at)); // (month lock, #181 review)
      o.refunds = o.refunds.filter((r) => r.id !== gone.id);
      // (An emailed refund taken back: the customer is sent a correction when the box's tick is on, #278 option B.)
      // (Its e-mail sent, or still being sent when removed right after it was recorded: #278 re-test.)
      const emailed = Boolean(gone.emailedAt || gone.emailing);
      correct = emailed && String(req.query.correct || '') === '1';
      o.refundsRemoved = [...(o.refundsRemoved || []), { ...gone, removedAt: new Date().toISOString(), removedBy: whoName(req), ...(emailed ? { correction: correct } : {}) }].slice(-20);
      order = o;
    });
    res.locals.summary = enAr(`Removed a refund of ${moneyIn(gone.amount, 'en')} from order #${order.number}${correct ? ' (the customer emailed a correction)' : ''}`, `شال استرجاع ${moneyIn(gone.amount, 'ar')} من الطلب #${order.number}${correct ? ' (واتبعت للعميل إيميل تصحيح)' : ''}`);
    if (correct) notify.refundCorrected(forCustomer(order), gone, { origin: linkBase(req) }).catch((e) => console.warn('[notify] refund correction', e.message));
    res.json({ refunds: order.refunds, refunded: refundedOf(order) });
  });
  app.post('/api/admin/orders/:orderId/notes', (req, res, next) => requireAdmin(req, res, next), express.json({ limit: '2kb' }), (req, res) => {
    const text = shortText((req.body || {}).text, 500);
    if (!text) throw new HttpError(400, 'noteEmpty');
    let order = orderFor(req);
    store.mutate(() => {
      const o = store.getOrder(order.id);
      o.teamNotes = [...(o.teamNotes || []), { id: crypto.randomUUID(), text, by: whoName(req), at: new Date().toISOString() }].slice(-50);
      order = o;
    });
    res.json({ teamNotes: order.teamNotes });
  });

  // ---------- Production (admin) ----------
  // Sign in once with the password; every other admin request carries the
  // session token (Authorization: Bearer). 5 wrong passwords lock that
  // visitor out for 15 minutes.
  app.post('/api/admin/login', express.json({ limit: '2kb' }), (req, res) => {
    const mark = (/(?:^|;\s*)pod-admin-device=([^;]+)/.exec(req.get('cookie') || '') || [])[1];
    // Staff (product managers) sign in with their username; the owner with the shop password only.
    const username = typeof (req.body || {}).username === 'string' ? req.body.username.trim() : '';
    // A team member's browser that signed in as them before: other people's wrong guesses don't lock them out.
    const staffMark = (/(?:^|;\s*)pod-staff-device=([^;]+)/.exec(req.get('cookie') || '') || [])[1];
    const result = username
      ? auth.staffLogin(req.ip, username, (req.body || {}).password, staffList(), { knownDevice: (u) => Boolean(u && auth.knownDevice(staffMark, `staff-${u.id}`)), deviceKey: staffMark ? crypto.createHash('sha256').update(staffMark).digest('hex').slice(0, 32) : null })
      : auth.login(req.ip, (req.body || {}).password, { knownDevice: auth.knownDevice(mark) });
    if (!result || result.wait) failedSignIn(req, username, Boolean(result && result.wait));
    if (!result) throw new HttpError(401, username ? 'wrongStaffLogin' : 'wrongPassword');
    if (result.wait) {
      // (Arabic counts: "دقيقة" for 1 and 11+, "دقيقتين" for 2, "دقائق" for 3 to 10.)
      const min = Math.ceil(result.wait / 60);
      throw new HttpError(429, min === 2 ? 'tooManyLoginsTwo' : min % 100 >= 3 && min % 100 <= 10 ? 'tooManyLoginsFew' : 'tooManyLogins', { min });
    }
    res.set('Cache-Control', 'no-store');
    // This browser is now known: a flood of wrong passwords from elsewhere won't lock the owner out of it.
    // (The owner's sign-in only: a staff member's browser gets no pass round the owner's lock.)
    if (!result.user) res.append('Set-Cookie', `pod-admin-device=${auth.deviceMark()}; Path=/api/admin/login; Max-Age=${180 * 24 * 3600}; HttpOnly; SameSite=Strict${isHttps(req) ? '; Secure' : ''}`);
    else res.append('Set-Cookie', `pod-staff-device=${auth.deviceMark(`staff-${result.user.id}`)}; Path=/api/admin/login; Max-Age=${180 * 24 * 3600}; HttpOnly; SameSite=Strict${isHttps(req) ? '; Secure' : ''}`);
    // The private preview lets this browser in too (the owner and staff see the shop as customers will).
    previewCookie(req, res, result.user ? staffWho(result.user) : ownerWho());
    const expiresAt = new Date(result.expiresAt).toISOString();
    if (result.user) {
      const w = whoOf(result.user);
      store.mutate((db) => {
        const u = (db.staff || []).find((x) => x.id === result.user.id);
        if (u) u.lastSignIn = new Date().toISOString();
      });
      activity.add({ whoId: w.id, who: w.shown, roles: w.roles, action: 'signIn', label: { en: 'Signed in', ar: 'دخل' }, summary: { en: 'Signed in', ar: 'دخل' }, method: 'POST', path: '/api/admin/login', status: 200, ip: req.ip });
      // (name: the username; shown: the person's name, for the header.)
      return res.json({ token: result.token, expiresAt, id: w.id, role: w.role, roles: w.roles, perms: [...w.perms], name: w.name, shown: w.shown, emailReady: notify.emailReady(), ...approvalCounts(w) });
    }
    // The shared password: the emergency way in, always written to the log.
    activity.add({ whoId: 'owner', who: 'owner', roles: ['owner'], emergency: true, action: 'signIn', label: { en: 'Signed in with the shared password', ar: 'دخل بكلمة السر المشتركة' }, summary: { en: 'Signed in with the shared password', ar: 'دخل بكلمة السر المشتركة' }, method: 'POST', path: '/api/admin/login', status: 200, ip: req.ip });
    const w = emergencyWho();
    res.json({ token: result.token, expiresAt, weakPassword: auth.weak, id: w.id, role: 'owner', roles: w.roles, perms: [...w.perms], name: 'owner', emergency: true, emailReady: notify.emailReady(), ...approvalCounts(w) });
  });
  app.post('/api/admin/logout', (req, res) => {
    auth.logout(security.bearer(req), staffList());
    // Signed out: the private preview's way in for this browser goes too (an invited person's stays).
    const v = preview.verify(auth.previewKey, preview.cookieFrom(req));
    if (v && !v.who.startsWith('p-')) res.append('Set-Cookie', preview.cookie('', { secure: isHttps(req) }));
    res.status(204).end();
  });
  // Wrong sign-ins and lock-outs, for the owner to see someone guessing (a short line each; at most 20 per address
  // per 10 minutes, then one line saying more came).
  const failSeen = new Map();
  function failedSignIn(req, username, locked) {
    const now = Date.now();
    const r = failSeen.get(req.ip) || { from: now, n: 0, told: false };
    if (now - r.from > 10 * 60e3) Object.assign(r, { from: now, n: 0, told: false });
    r.n += 1;
    failSeen.set(req.ip, r);
    if (failSeen.size > 2000) failSeen.clear();
    if (r.n > 20) {
      if (r.told) return;
      r.told = true;
    }
    // (Only a username that exists is written: a password typed into the username box by mistake never is.)
    const typed = String(username || '').trim().toLowerCase();
    const name = typed && staffAll().some((u) => u.username === typed) ? typed : typed ? '?' : '';
    const many = r.n > 20;
    activity.add({
      ...(() => {
        const u = name && name !== '?' ? staffAll().find((x) => x.username === name) : null;
        return u ? { whoId: u.id, who: u.name || u.username, roles: roles.rolesOf(u) } : name === '?' ? { whoId: 'unknown', who: '—', roles: [] } : { whoId: 'owner', who: 'owner', roles: ['owner'] };
      })(),
      action: locked ? 'signInLocked' : 'signInFailed', status: locked ? 429 : 401, ip: req.ip,
      ...(name ? {} : { emergency: true }),
      summary: many ? { en: 'Many wrong sign-ins from one address: the next ones in these 10 minutes are not listed', ar: 'محاولات دخول غلط كتير من نفس العنوان: اللي بعدها في العشر دقايق دي مش متسجلة' }
        : name === '?' ? { en: 'Wrong sign-in: a username that doesn\'t exist', ar: 'دخول غلط: اسم مستخدم مش موجود' }
          : locked ? { en: `Sign-in waiting (too many wrong passwords)${name ? `: ${name}` : ' (shared password)'}`, ar: `الدخول مستني (كلمات سر غلط كتير)${name ? `: ${name}` : ' (كلمة السر المشتركة)'}` }
            : { en: `Wrong password${name ? `: ${name}` : ' (shared password)'}`, ar: `كلمة سر غلط${name ? `: ${name}` : ' (كلمة السر المشتركة)'}` },
    });
  }
  // ---------- Who is signed in, and what they may do (src/roles.js) ----------
  // Team members sign in with their own username and password; the shared password is the owner's
  // emergency way in (it always works, and every use is in the activity log).
  const staffAll = () => store.db.staff || [];
  /** The people who can sign in: not switched off, and with a password set (a set-up link not used yet can't). */
  const staffList = () => staffAll().filter((u) => u.active !== false && u.hash);
  const whoOf = (u) => {
    const rs = roles.rolesOf(u);
    return { id: u.id, name: u.username, shown: u.name || u.username, roles: rs, role: roles.mainRole(rs), perms: roles.permsOf(rs, roles.permCtx(store.db, u)) }; // wh: the storekeeper's ticks, the Operations cover
  };
  const emergencyWho = () => ({ id: 'owner', name: 'owner', roles: ['owner'], role: 'owner', perms: roles.permsOf(['owner']), emergency: true });
  /** Changes still to decide (waiting, or failed when approved): the owner's count, and the person's own. */
  const approvalCounts = (w) => {
    const open = (store.db.approvals || []).filter((a) => a.status === 'pending' || a.status === 'failed' || a.status === 'applying');
    const whN = w.perms.has('approvals') ? whRoutes.waitingDecisions() : 0; // wh: the warehouse's cards waiting in «الموافقات» too
    return { pendingApprovals: w.perms.has('approvals') ? open.length + whN : 0, myPending: open.filter((a) => a.by && a.by.id === w.id).length }; // wh: + whN
  };
  const activity = new roles.ActivityLog(path.join(dataDir, 'activity.jsonl'));
  // Changes an owner approved, while they run again (see the approvals below): id -> who made them.
  const approvalRuns = new Map();
  const replayKey = crypto.randomBytes(24).toString('hex');
  const sameText = (a, b) => typeof a === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
  // Routes where people without orders.amounts get the answer with the amounts taken out.
  const NO_AMOUNTS = new Set(['orders.view', 'orders.work', 'review.view', 'review.work', 'production', 'customers.view', 'customers.contact', 'houses.view', 'houses.edit', 'rights', 'payments', 'stock']);
  /**
   * Every admin route: who is asking (401 if no one), may they (403), and for catalogue and money
   * changes by anyone but an owner: kept for an owner's approval (202) instead of done.
   */
  const adminGate = (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const key = `${req.method === 'HEAD' ? 'GET' : req.method} ${req.route.path}`;
    const route = roles.routeOf(req.method, req.route.path);
    let who = null;
    const run = req.get('x-approval-replay');
    if (run) {
      const [k, id] = String(run).split('.');
      const r = sameText(k, replayKey) && approvalRuns.get(id);
      if (!r) throw new HttpError(401, 'signInAgain');
      who = { ...r.who, perms: roles.permsOf(r.who.roles, roles.permCtx(store.db, staffAll().find((u) => u.id === r.who.id))), approvalId: id, approvedBy: r.by, approvedByEmergency: r.byEmergency }; // wh:
    } else {
      const token = security.bearer(req);
      if (auth.verify(token)) who = emergencyWho();
      else {
        const u = auth.verifyStaff(token, staffList());
        if (u) who = whoOf(u);
      }
    }
    if (!who) throw new HttpError(401, 'signInAgain');
    req.adminWho = who;
    if (!who.approvalId) {
      const allowed = route.perm === 'owner-only' ? who.role === 'owner' : !route.perm || who.perms.has(route.perm);
      if (!allowed) {
        if (!refusedTooMany(who, 403)) {
          // (Named like the allowed ones: «حاول يفتح النسخ الاحتياطي», not "GET /api/admin/backups". QA #33.)
          const area = refusedArea(key);
          const what = route.label || (area ? { en: `Tried to open ${area.en}`, ar: `حاول يفتح ${area.ar}` } : { en: 'Tried to open a dashboard page', ar: 'حاول يفتح صفحة في لوحة التحكم' });
          activity.add({ whoId: who.id, who: who.shown || who.name, roles: who.roles, action: key, label: route.label || null, method: req.method, path: req.originalUrl.split('?')[0].slice(0, 300), status: 403,
            summary: { en: `Not allowed for their role: ${what.en}`, ar: `مش مسموح للدور بتاعه: ${what.ar}` } });
        }
        throw new HttpError(403, 'noPermission');
      }
    }
    {
      // An order's secret keys never reach the dashboard (whoever asks), and amounts only people allowed them.
      const hideAmounts = !who.perms.has('orders.amounts') && NO_AMOUNTS.has(route.perm);
      const send = res.json.bind(res);
      res.json = (body) => send(roles.withoutSecrets(hideAmounts ? roles.withoutAmounts(body) : body));
    }
    if (req.method !== 'GET' && req.method !== 'HEAD' && !route.quiet) {
      res.on('finish', () => !refusedTooMany(who, res.statusCode) && activity.add({
        whoId: who.id, who: who.shown || who.name, roles: who.roles, ...(who.emergency ? { emergency: true } : {}),
        action: key, label: route.label || null, method: req.method, path: req.originalUrl.split('?')[0].slice(0, 300),
        // (outcome 'failed': an approval whose change couldn't be applied, and that change's own line.)
        status: res.statusCode, ...(res.locals.outcome || (who.approvalId && res.statusCode >= 400) ? { outcome: res.locals.outcome || 'failed' } : {}),
        ...(res.locals.approvalId || who.approvalId ? { approvalId: res.locals.approvalId || who.approvalId } : {}),
        ...(who.approvedBy ? { approvedBy: who.approvedBy } : {}), ...(who.approvedByEmergency ? { approvedByEmergency: true } : {}),
        ...(() => {
          const sum = res.locals.summary || (who.approvalId && (findApproval(who.approvalId) || {}).summary) || workAbout(route, req) || doneAbout(key, route, req) || route.label;
          return sum ? { summary: sum } : {};
        })(),
        // (Never a password: those routes log no body at all. A refused request: its field names only.)
        body: route.noBody ? undefined : res.statusCode >= 400 && res.statusCode !== 409 && req.body && !Buffer.isBuffer(req.body) && typeof req.body === 'object'
          ? { fields: Object.keys(req.body).slice(0, 20) }
          : roles.shortBody(req.body && (Buffer.isBuffer(req.body) || Object.keys(req.body).length) ? req.body : undefined),
      }));
    }
    // (A printing house about to go: its name kept for the activity line.)
    if (key === 'DELETE /api/admin/houses/:id') req.locals_houseName = ((store.db.printHouses || []).find((x) => x.id === req.params.id) || {}).name;
    if (route.approve && who.role !== 'owner' && !who.approvalId) return holdForApproval(req, res, key, route).catch(next);
    next();
  };
  const requireAdmin = adminGate;
  const requireCatalog = adminGate;
  // Refused requests are logged, but at most 30 per person per 10 minutes (one more line says the rest were left out).
  const refusedSeen = new Map();
  function refusedTooMany(who, status) {
    if (status < 400) return false;
    const now = Date.now();
    const r = refusedSeen.get(who.id) || { from: now, n: 0, told: false };
    if (now - r.from > 10 * 60e3) Object.assign(r, { from: now, n: 0, told: false });
    r.n += 1;
    refusedSeen.set(who.id, r);
    if (refusedSeen.size > 500) refusedSeen.clear();
    if (r.n <= 30) return false;
    if (!r.told) {
      r.told = true;
      activity.add({ whoId: who.id, who: who.shown || who.name, roles: who.roles, action: 'manyRefused', status: 429, summary: { en: 'Many refused requests: the next ones in these 10 minutes are not listed one by one', ar: 'طلبات كتير اترفضت: اللي بعدها في العشر دقايق دي مش متسجلة واحدة واحدة' } });
    }
    return true;
  }
  // What daily work was about, for the activity log: the order and item, and what was set.
  const WORK_WORDS = {
    // (QA #335: nothing is printed in house (#240): the words «الإنتاج» uses.)
    queued: ['not sent yet', 'مستني يتبعت'], printing: ['being made', 'في الشغل'], printed: ['finished', 'خلص'], shipped: ['shipped', 'اتشحن'], delivered: ['delivered', 'اتسلم'],
    paid: ['paid', 'اتدفع'], pending: ['not paid yet', 'لسه متدفعش'], approve: ['approved', 'اتوافق عليه'], changes: ['changes asked', 'اتطلب تعديلات'], reopen: ['sent back to Review after approval', 'رجع للمراجعة بعد الموافقة'],
    dtf: ['print method: DTF', 'طريقة الطباعة: DTF'], dtg: ['print method: DTG', 'طريقة الطباعة: DTG'], embroidery: ['embroidery', 'تطريز'],
    done: ['handled', 'اتعمل'], new: ['open again', 'اتفتح تاني'], whatsapp: ['WhatsApp', 'واتساب'], email: ['email', 'إيميل'],
  };
  /**
   * A change that needs the owner's approval when the team asks, made by someone allowed to make it directly (the
   * owner): said in the same words as the request would be ("Ready design: 1 design: pause", the product and its
   * prices), not only the bare label. QA 26 Nov.
   */
  function doneAbout(key, route, req) {
    if (!route.approve || !route.label) return null;
    try {
      const about = approvalAbout(key, req);
      if (!about || !(about.en || about.ar)) return null;
      return { en: [route.label.en, about.en].filter(Boolean).join(': '), ar: [route.label.ar, about.ar].filter(Boolean).join(': ') };
    } catch (e) {
      return null;
    }
  }
  function workAbout(route, req) {
    if (!route.label || route.approve) return null;
    const b = req.body && !Buffer.isBuffer(req.body) && typeof req.body === 'object' ? req.body : {};
    const p = req.params || {};
    // (A team member: by name and username, and what changed in words; the person as they were before, so a removed
    // one is still named. QA 25 Nov.)
    if (p.id && /^\/api\/admin\/staff\/[^/?]+/.test(req.originalUrl)) {
      const u = req.staffBefore || staffAll().find((x) => x.id === p.id);
      if (!u) return null;
      const who = `\u2068${u.name} (${u.username})\u2069`;
      const sep = (l) => (l === 'ar' ? '، ' : ', ');
      const what = (l) => {
        const out = [];
        if (Array.isArray(b.roles)) out.push(`${l === 'ar' ? 'الأدوار' : 'roles'} ${b.roles.map((r) => (roles.ROLE_NAMES[r] || {})[l] || String(r).slice(0, 20)).join(sep(l))}`);
        if (typeof b.active === 'boolean') out.push(b.active ? (l === 'ar' ? 'اتشغّل' : 'switched on') : (l === 'ar' ? 'اتقفل' : 'switched off'));
        if (typeof b.name === 'string' && cleanStaffName(b.name) && cleanStaffName(b.name) !== u.name) out.push(`${l === 'ar' ? 'الاسم' : 'name'} \u2068${cleanStaffName(b.name)}\u2069`);
        return out.join(sep(l));
      };
      return { en: [route.label.en, who, what('en')].filter(Boolean).join(': '), ar: [route.label.ar, who, what('ar')].filter(Boolean).join(': ') };
    }
    const found = p.itemId ? store.findItem(p.itemId) : null;
    const order = found ? found.order : p.orderId ? store.getOrder(p.orderId) : null;
    if (!order && !Object.keys(b).length) return null;
    // (The product: of the job, or the one a printing house is set for.)
    const prod = (found && getProduct(found.item.productId)) || (typeof b.productId === 'string' && getProduct(b.productId)) || null;
    // (A value someone typed is kept apart, in isolates (U+2068 … U+2069): its digits and direction stay as typed in the Arabic log,
    // "مطبعة 01012345678", not "٠١٠١٢٣٤٥٦٧٨". QA 26 Nov.)
    const typed = (v, n = 60) => { const x = String(v).trim().slice(0, n); return { en: x, ar: `\u2068${x}\u2069` }; };
    const word = (v) => (WORK_WORDS[v] ? { en: WORK_WORDS[v][0], ar: WORK_WORDS[v][1] } : v == null ? null : typed(v));
    const bits = [];
    for (const k of ['status', 'decision', 'action', 'process', 'via', 'channel']) if (typeof b[k] === 'string') bits.push(word(b[k]));
    if (typeof b.houseId === 'string') {
      const h = (store.db.printHouses || []).find((x) => x.id === b.houseId);
      if (h) bits.push(typed(h.name));
      else if (b.houseId === 'none' && /\/product-houses\b/.test(req.originalUrl)) bits.push({ en: 'no printer or workshop', ar: 'من غير مطبعة أو ورشة' });
    }
    // (A printing house for a group of products: which group.)
    if (/\/group-houses\b/.test(req.originalUrl) && typeof b.category === 'string') {
      const c = CATEGORIES.find((x) => x.id === b.category);
      if (c) bits.unshift({ en: c.name.en, ar: c.name.ar });
    }
    // (The tracking number as it is saved: Arabic-Indic digits typed become 0-9.)
    const latin = (x) => x.replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d));
    for (const k of ['courier', 'trackingNumber']) if (typeof b[k] === 'string' && b[k].trim()) bits.push(typed(k === 'trackingNumber' ? latin(b[k]) : b[k], 40));
    // (A printing house: its name, as sent or as it was before it went.)
    if (/\/houses\b/.test(req.originalUrl)) {
      const h = typeof b.name === 'string' && b.name.trim() ? b.name.trim() : (req.locals_houseName || ((store.db.printHouses || []).find((x) => x.id === p.id) || {}).name);
      if (h) bits.unshift(typed(h));
    }
    // (A rights request: whose, about which link.)
    const td = /\/takedowns\//.test(req.originalUrl) && (store.db.takedowns || []).find((x) => x.id === p.id);
    if (td) { const w = [td.name, td.link].filter(Boolean).join(' · ').slice(0, 80); if (w) bits.unshift(typed(w, 80)); }
    // (In Arabic the number is kept left to right: "#POD-1001", not "POD-1001#". QA 25 Nov.)
    const head = order ? `#${order.number}` : '';
    const en = [route.label.en, [head, prod ? prod.name.en : ''].filter(Boolean).join(' · '), bits.map((x) => x.en).join(', ')].filter(Boolean);
    const ar = [route.label.ar, [head ? `\u2066${head}\u2069` : '', prod ? prod.name.ar : ''].filter(Boolean).join(' · '), bits.map((x) => x.ar).join('، ')].filter(Boolean);
    return en.length > 1 ? { en: en.join(': '), ar: ar.join(': ') } : null;
  }
  // ---------- Private preview: on/off and the people invited (owner only) ----------
  const previewView = (req) => ({ on: previewOn(), people: previewPeople().map((x) => preview.personRow(x, linkBase(req))) });
  app.get('/api/admin/preview', requireAdmin, (req, res) => res.json(previewView(req)));
  app.put('/api/admin/preview', requireAdmin, express.json({ limit: '1kb' }), (req, res) => {
    if (typeof (req.body || {}).on !== 'boolean') throw new HttpError(400, 'badProductField', { field: 'on' });
    store.mutate((db) => {
      db.preview ||= { on: false, people: [] };
      db.preview.on = req.body.on;
    });
    res.json(previewView(req));
  });
  app.post('/api/admin/preview/people', requireAdmin, express.json({ limit: '2kb' }), (req, res) => {
    const name = preview.cleanName((req.body || {}).name);
    if (!name) throw new HttpError(400, 'fieldRequired', { field: { en: 'Name', ar: 'الاسم' } });
    // The owner's own code ("@ezzatinvite" -> "EZZATINVITE": letters and digits, 6 to 24), or a made-up one.
    const rawCode = typeof (req.body || {}).code === 'string' ? req.body.code.trim() : '';
    const own = rawCode ? preview.normCode(rawCode) : '';
    // (English letters and digits, Arabic digits read as digits; anything else is refused rather than dropped.)
    if (rawCode && (!preview.codeTyped(rawCode) || own.length < 6 || own.length > 24)) throw new HttpError(400, 'previewCodeBad');
    const person = store.mutate((db) => {
      db.preview ||= { on: false, people: [] };
      if (db.preview.people.length >= 500) throw new HttpError(400, 'badProductField', { field: 'people' });
      if (own && db.preview.people.some((x) => x.code === own)) throw new HttpError(409, 'previewCodeTaken');
      let code = own;
      while (!code || (!own && db.preview.people.some((x) => x.code === code))) code = preview.newCode();
      const p = { id: crypto.randomBytes(6).toString('hex'), name, code, createdAt: new Date().toISOString(), visits: 0 };
      db.preview.people.push(p);
      return p;
    });
    res.status(201).json(preview.personRow(person, linkBase(req)));
  });
  // { name } renames, { off: true|false } shuts them out / lets them in again.
  app.patch('/api/admin/preview/people/:id', requireAdmin, express.json({ limit: '2kb' }), (req, res) => {
    const b = req.body || {};
    const name = b.name === undefined ? null : preview.cleanName(b.name);
    if (b.name !== undefined && !name) throw new HttpError(400, 'fieldRequired', { field: { en: 'Name', ar: 'الاسم' } });
    if (b.off !== undefined && typeof b.off !== 'boolean') throw new HttpError(400, 'badProductField', { field: 'off' });
    const person = store.mutate((db) => {
      const p = ((db.preview && db.preview.people) || []).find((x) => x.id === req.params.id);
      if (!p) throw new HttpError(404, 'notFound');
      if (name) p.name = name;
      if (typeof b.off === 'boolean') p.off = b.off;
      return p;
    });
    res.json(preview.personRow(person, linkBase(req)));
  });
  app.delete('/api/admin/preview/people/:id', requireAdmin, (req, res) => {
    store.mutate((db) => {
      const list = (db.preview && db.preview.people) || [];
      if (!list.some((x) => x.id === req.params.id)) throw new HttpError(404, 'notFound');
      db.preview.people = list.filter((x) => x.id !== req.params.id);
    });
    res.json(previewView(req));
  });
  app.get('/api/admin/session', adminGate, (req, res) => {
    const w = req.adminWho;
    const list = store.db.approvals || [];
    res.json({
      ok: true, id: w.id, role: w.role, roles: w.roles, perms: [...w.perms], emailReady: notify.emailReady(),
      // (The dashboard's payment lines: paid in advance, nothing to collect on delivery.)
      payment: { ...PAYMENT, transfer: Boolean(paySettings().wallet || paySettings().instapay), online: false },
      ...(w.emergency ? { emergency: true, weakPassword: auth.weak } : { name: w.name, shown: w.shown || w.name }),
      ...approvalCounts(w),
    });
  });

  // ---------- Products (product manager) ----------
  // Changes are laid over the products as written (src/catalog.js); see the notes there.
  const catalogEdits = () => (store.db.catalog && store.db.catalog.products) || {};
  const adminProduct = (p) => {
    const row = catalog.forAdmin(p, catalogEdits()[p.id]);
    const pr = (store.db.pricing || {})[p.id] || {};
    // The built-in prices, so the screen can show what "back to the original" gives.
    const d = accounting.defaultsFor(p.id);
    // (Its product codes, #136: the product's number and each colour's and size's.)
    return { ...row, ...(lanternPack.hasPack(p.id) ? { workshopPack: true } : {}), sku: skus.numbersOf(store.db, p), pricesChanged: Boolean(Object.keys(pr).length), original: { ...row.original, ...(d ? { prices: { basePrice: d.basePrice, extraSidePrice: d.extraSidePrice, sizes: d.sizes } } : {}) } };
  };
  // Top-level fields of an edit and the keys each one holds (a field sent with its default value clears it).
  // The status carries its pause details (reason, note, return day): sending a status clears the
  // others it doesn't send. The return day can also be changed on its own.
  const EDIT_FIELDS = {
    name: ['name'], description: ['description'], category: ['category'], status: ['status', 'hiddenReason', 'hiddenNote', 'showAgainOn'], showAgainOn: ['showAgainOn'],
    stock: ['stock'], variantStock: ['variantStock'], lowStockAt: ['lowStockAt'], colors: ['colors'], addColors: ['addColors'], sizes: ['sizes'], addSizes: ['addSizes'],
    sides: ['sides'], process: ['process'], methods: ['methods'], embroidery: ['embroidery'],
  };
  const STATUS_LOG = { live: 'in the shop', hidden: 'paused', removed: 'stopped selling' };
  const logCatalog = (db, req, productId, what) => {
    db.catalogLog ||= [];
    // (A team member's change applied on an owner's approval: who approved it too.)
    const w = req.adminWho;
    db.catalogLog.push({ at: new Date().toISOString(), who: w.name, ...(w.approvalId ? { approvedBy: w.approvedByEmergency ? 'owner' : w.approvedBy } : {}), productId, what: String(what).slice(0, 200) });
    if (db.catalogLog.length > 500) db.catalogLog.splice(0, db.catalogLog.length - 500);
  };
  /** A product manager's edit with the money fields as they stand now (they can't change prices). */
  function staffPrices(product, body) {
    const prev = catalogEdits()[product.id] || {};
    const out = { ...body };
    if (Array.isArray(body.addSizes)) {
      const before = new Map((prev.addSizes || []).map((z) => [z && z.id, (z && z.surcharge) || 0]));
      out.addSizes = body.addSizes.map((z) => (z && typeof z === 'object' ? { ...z, surcharge: before.get(z.id) || 0 } : z));
    }
    if (body.embroidery && typeof body.embroidery === 'object') {
      const now = product.embroidery ? product.embroidery.surcharge
        : prev.embroidery && typeof prev.embroidery === 'object' ? prev.embroidery.surcharge
          : (productsMod.EMBROIDERY[product.base || product.id] || { surcharge: 150 }).surcharge;
      out.embroidery = { ...body.embroidery, surcharge: now };
    }
    return out;
  }
  /** Save the fields sent for a product (others stay as they were); prices go to the owner's price list. */
  const saveProductEdit = (req, product, body) => {
    // Every selling price is the owner's: a product manager's add-on for a new size and embroidery price
    // are kept as they are (a new size adds nothing; embroidery costs what the owner or the shop set).
    if (req.adminWho.role !== 'owner') body = staffPrices(product, body);
    const c = catalog.clean(product, body, { categories: CATEGORIES.map((x) => x.id), prev: catalogEdits()[product.id] || null });
    if (c.error) throw new HttpError(400, c.error, { field: c.field || '' });
    let pricing = null;
    // Selling prices are the owner's: a product manager sees them but can't change them.
    if (body.prices !== undefined && req.adminWho.role !== 'owner') throw new HttpError(403, 'ownerOnly');
    if (body.prices !== undefined) {
      const pr = accounting.cleanPricing(product, body.prices || {});
      if (pr.error) throw new HttpError(400, pr.error);
      pricing = pr.pricing;
    }
    const sent = Object.keys(EDIT_FIELDS).filter((k) => body[k] !== undefined);
    store.mutate((db) => {
      db.catalog ||= {};
      db.catalog.products ||= {};
      const prev = db.catalog.products[product.id] || {};
      const next = { ...prev };
      for (const k of sent) for (const key of EDIT_FIELDS[k]) delete next[key];
      for (const k of sent) for (const key of EDIT_FIELDS[k]) if (c.edit[key] !== undefined) next[key] = c.edit[key];
      // A pause whose return day has gone by: it is in the shop already, so it's saved as live.
      if (next.status === 'hidden' && next.showAgainOn && next.showAgainOn < catalog.today()) {
        for (const key of EDIT_FIELDS.status) delete next[key];
      }
      if (pricing) {
        db.pricing ||= {};
        if (Object.keys(pricing).length) db.pricing[product.id] = pricing;
        else delete db.pricing[product.id];
      }
      const changed = JSON.stringify(next) !== JSON.stringify(prev);
      if (changed) {
        next.updatedAt = new Date().toISOString();
        next.updatedBy = req.adminWho.name;
      }
      const keep = Object.keys(next).filter((k) => !['updatedAt', 'updatedBy'].includes(k));
      if (keep.length) db.catalog.products[product.id] = next;
      else delete db.catalog.products[product.id];
      // A new status is logged as what happened (paused, stopped selling, back in the shop).
      const was = prev.status || 'live';
      const now = next.status || 'live';
      const words = sent.filter((k) => k !== 'status' && !(k === 'showAgainOn' && sent.includes('status')));
      if (was !== now) words.unshift(STATUS_LOG[now]);
      else if (sent.includes('status')) words.unshift('status');
      if (changed || pricing) logCatalog(db, req, product.id, [...words, ...(pricing ? ['prices'] : [])].join(', '));
    });
    syncCatalog();
  };
  app.get('/api/admin/catalog', requireCatalog, (req, res) => {
    res.json({
      role: req.adminWho.role,
      categories: CATEGORIES,
      hideReasons: catalog.HIDE_REASONS,
      maxPhotos: catalog.MAX_PHOTOS,
      today: catalog.today(), // the shop's day: the earliest a pause can end
      mockup: { width: MOCKUP_WIDTH, height: MOCKUP_HEIGHT },
      // `costsSet`: for the list's «من غير تكاليف» (redesign stage 4, #67), only for people who see the accounts
      // (Catalogue never sees costs, nor whether there are any).
      products: req.adminWho.perms.has('accounts.view')
        ? PRODUCTS.map((p) => ({ ...adminProduct(p), costsSet: Boolean(store.db.costs && store.db.costs[p.id]) }))
        : PRODUCTS.map(adminProduct),
      log: (store.db.catalogLog || []).slice(-50).reverse(),
      // Who made a change, as the dashboard names them (#124: «آخر تعديل: الإدارة» / a team member's shown name, never
      // a sign-in name): { [username]: { shown, mgmt } } for the people named in the list and its log.
      people: (() => {
        const named = new Set([...PRODUCTS.map((p) => (catalogEdits()[p.id] || {}).updatedBy), ...(store.db.catalogLog || []).slice(-50).flatMap((l) => [l.who, l.approvedBy])].filter(Boolean));
        return Object.fromEntries(staffAll().filter((u) => named.has(u.username) || named.has(u.name)).map((u) => [u.username, { shown: u.name || u.username, ...(roles.rolesOf(u).includes('owner') ? { mgmt: true } : {}) }]));
      })(),
    });
  });
  app.get('/api/admin/catalog/:id', requireCatalog, (req, res) => {
    const p = getProduct(req.params.id);
    if (!p) throw new HttpError(404, 'unknownProduct');
    res.json(adminProduct(p));
  });
  app.put('/api/admin/catalog/:id', requireCatalog, express.json({ limit: '200kb' }), (req, res) => {
    const p = getProduct(req.params.id);
    if (!p) throw new HttpError(404, 'unknownProduct');
    saveProductEdit(req, p, req.body && typeof req.body === 'object' ? req.body : {});
    res.json(adminProduct(getProduct(p.id)));
  });
  // A new product, made from an existing one (its drawing, 3D model and print setup). It starts hidden.
  app.post('/api/admin/catalog', requireCatalog, express.json({ limit: '200kb' }), (req, res) => {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const n = catalog.cleanNew(body, PRODUCTS);
    if (n.error) throw new HttpError(400, n.error, { field: n.field || '' });
    const from = getProduct(n.template);
    store.mutate((db) => {
      db.catalog ||= {};
      db.catalog.products ||= {};
      if (db.catalog.products[n.id]) throw new HttpError(400, 'productIdTaken');
      db.catalog.products[n.id] = {
        template: n.template, createdAt: new Date().toISOString(), createdBy: req.adminWho.name,
        name: { en: `${from.name.en} (new)`, ar: `${from.name.ar} (جديد)` },
        status: 'hidden', hiddenReason: 'other', hiddenNote: 'New product: check it, then show it in the shop',
      };
      logCatalog(db, req, n.id, `new product from ${n.template}`);
    });
    syncCatalog();
    const fields = { ...body };
    delete fields.id;
    delete fields.template;
    // A product manager's new product starts at the template's prices (the owner sets its own).
    if (req.adminWho.role !== 'owner') delete fields.prices;
    if (Object.keys(fields).length) {
      try {
        saveProductEdit(req, getProduct(n.id), fields);
      } catch (e) {
        // A bad field: the product stays (hidden), and the manager fixes the field on its page.
        return res.status(201).json({ ...adminProduct(getProduct(n.id)), warning: e.code || 'badProductField' });
      }
    }
    res.status(201).json(adminProduct(getProduct(n.id)));
  });
  // Back to the product as written (built-in products). Products are never deleted, so old orders,
  // accounts and the change log keep naming them: they are archived instead ("stop selling", status 'removed')
  // and can be sold again any time.
  app.delete('/api/admin/catalog/:id', requireCatalog, (req, res) => {
    const p = getProduct(req.params.id);
    if (!p) throw new HttpError(404, 'unknownProduct');
    if (!catalog.isBuiltIn(p.id)) throw new HttpError(409, 'productsKept');
    store.mutate((db) => {
      if (db.catalog && db.catalog.products) delete db.catalog.products[p.id];
      logCatalog(db, req, p.id, 'reset to the original');
    });
    // Its uploaded photos went with the changes.
    fs.rmSync(photoDir(p.id), { recursive: true, force: true });
    syncCatalog();
    res.json(adminProduct(getProduct(p.id)));
  });

  // Product photos: stored in the data folder as WebP (up to 1600 px), the first (or chosen) one leads.
  const PHOTO_ID_RE = /^[a-f0-9]{16}$/;
  const photoDir = (pid) => path.join(dataDir, 'catalog-photos', pid);
  app.post('/api/admin/catalog/:id/photos', requireCatalog, express.raw({ type: () => true, limit: '15mb' }), asyncRoute(async (req, res) => {
    const p = getProduct(req.params.id);
    if (!p) throw new HttpError(404, 'unknownProduct');
    const prev = (catalogEdits()[p.id] || {}).photos || [];
    if (prev.length >= catalog.MAX_PHOTOS) throw new HttpError(400, 'tooManyPhotos', { max: catalog.MAX_PHOTOS });
    if (!Buffer.isBuffer(req.body) || req.body.length < 100) throw new HttpError(400, 'badPhoto');
    let webp;
    try {
      const meta = await sharp()(req.body, { limitInputPixels: 80e6 }).metadata();
      if (!['jpeg', 'png', 'webp'].includes(meta.format)) throw new Error('type');
      webp = await sharp()(req.body, { limitInputPixels: 80e6 }).rotate().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 84 }).toBuffer();
    } catch (e) {
      throw new HttpError(400, 'badPhoto');
    }
    const id = crypto.randomBytes(8).toString('hex');
    fs.mkdirSync(photoDir(p.id), { recursive: true });
    fs.writeFileSync(path.join(photoDir(p.id), `${id}.webp`), webp);
    try {
      store.mutate((db) => {
        db.catalog ||= {};
        db.catalog.products ||= {};
        const e = (db.catalog.products[p.id] ||= {});
        // Checked again under the lock: several photos sent at once can't go past the limit.
        if ((e.photos || []).length >= catalog.MAX_PHOTOS) throw new HttpError(400, 'tooManyPhotos', { max: catalog.MAX_PHOTOS });
        e.photos = [...(e.photos || []), { id }];
        e.updatedAt = new Date().toISOString();
        e.updatedBy = req.adminWho.name;
        logCatalog(db, req, p.id, 'photo added');
      });
    } catch (e) {
      fs.rmSync(path.join(photoDir(p.id), `${id}.webp`), { force: true });
      throw e;
    }
    syncCatalog();
    res.status(201).json(adminProduct(getProduct(p.id)));
  }));
  // Order of the photos and which one leads: { order: [ids], main: id }.
  app.put('/api/admin/catalog/:id/photos', requireCatalog, express.json({ limit: '8kb' }), (req, res) => {
    const p = getProduct(req.params.id);
    if (!p) throw new HttpError(404, 'unknownProduct');
    const b = req.body || {};
    store.mutate((db) => {
      const e = db.catalog && db.catalog.products && db.catalog.products[p.id];
      if (!e || !e.photos) throw new HttpError(404, 'notFound');
      // Both checked before anything changes: a refused request keeps nothing (QA 25 Nov).
      const ids = e.photos.map((ph) => ph.id);
      if (Array.isArray(b.order) && (b.order.length !== ids.length || !ids.every((id) => b.order.includes(id)))) throw new HttpError(400, 'badProductField', { field: 'order' });
      if (b.main !== undefined && b.main !== null && !ids.includes(b.main)) throw new HttpError(400, 'badProductField', { field: 'main' });
      if (Array.isArray(b.order)) e.photos = b.order.map((id) => e.photos.find((ph) => ph.id === id));
      if (b.main !== undefined) {
        if (b.main === null) delete e.mainPhoto;
        else e.mainPhoto = b.main;
      }
      e.updatedAt = new Date().toISOString();
      e.updatedBy = req.adminWho.name;
      logCatalog(db, req, p.id, 'photos arranged');
    });
    syncCatalog();
    res.json(adminProduct(getProduct(p.id)));
  });
  app.delete('/api/admin/catalog/:id/photos/:photoId', requireCatalog, (req, res) => {
    const p = getProduct(req.params.id);
    if (!p || !PHOTO_ID_RE.test(req.params.photoId)) throw new HttpError(404, 'notFound');
    store.mutate((db) => {
      const e = db.catalog && db.catalog.products && db.catalog.products[p.id];
      if (!e || !(e.photos || []).some((ph) => ph.id === req.params.photoId)) throw new HttpError(404, 'notFound');
      e.photos = e.photos.filter((ph) => ph.id !== req.params.photoId);
      if (!e.photos.length) delete e.photos;
      if (e.mainPhoto === req.params.photoId) delete e.mainPhoto;
      e.updatedAt = new Date().toISOString();
      e.updatedBy = req.adminWho.name;
      logCatalog(db, req, p.id, 'photo removed');
    });
    fs.rmSync(path.join(photoDir(p.id), `${req.params.photoId}.webp`), { force: true });
    syncCatalog();
    res.json(adminProduct(getProduct(p.id)));
  });
  app.get('/catalog-photos/:pid/:file', (req, res) => {
    const m = /^([a-f0-9]{16})\.webp$/.exec(req.params.file);
    if (!m || !/^[a-z0-9][a-z0-9-]{0,39}$/.test(req.params.pid)) throw new HttpError(404, 'notFound');
    const file = path.join(photoDir(req.params.pid), `${m[1]}.webp`);
    if (!fs.existsSync(file)) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'public, max-age=86400, no-transform');
    res.type('image/webp').send(fs.readFileSync(file));
  });
  // New product from measurements (round drinkware: straight or tapered cups and tumblers; slice 1 of "from photo").
  const photoProducts = photoProductRoutes.mount(app, { picsKey: auth.picsKey,
    store, guard: requireCatalog, HttpError, catalog, getProduct, PRODUCTS, syncCatalog, logCatalog,
    adminProduct, saveProductEdit, approvalsAll: () => approvalsAll(),
    // Slice 2 (from photos): the shoots' folders, pictures, the cut-out, and the catalogue photo folder.
    dataDir, sharp, bgremove, photoDir,
  });

  // ---------- The team (owners only): personal sign-ins, roles, set-up links ----------
  /** Cancels a person's changes still to decide (inside store.mutate), with why; their pictures go too. */
  const cancelOpenOf = (db, personId, who, which, why) => {
    const at = new Date().toISOString();
    for (const a of db.approvals || []) {
      if (!a.by || a.by.id !== personId || !(a.status === 'pending' || a.status === 'failed') || !which(a)) continue;
      a.status = 'cancelled';
      a.decidedBy = { id: who.id, name: who.shown || who.name };
      a.decidedAt = at;
      a.note = {
        'switched off': { en: 'Cancelled: the person was switched off.', ar: 'اتلغى: الشخص اتوقف.' },
        'role changed': { en: 'Cancelled: the person no longer has the role for it.', ar: 'اتلغى: الشخص مبقاش عنده الدور ده.' },
        removed: { en: 'Cancelled: the person was removed.', ar: 'اتلغى: الشخص اتشال من الفريق.' },
      }[why] || why;
      for (const f of [a.file, a.thumb, a.bodyFile]) if (f) fs.rmSync(path.join(dataDir, 'approvals', f), { force: true });
    }
  };
  const staffRow = (u) => {
    const rs = roles.rolesOf(u);
    return {
      id: u.id, name: u.name, username: u.username, roles: rs, role: roles.mainRole(rs), active: u.active !== false,
      createdAt: u.createdAt, lastSignIn: u.lastSignIn || null, setupPending: !u.hash,
      // (One of the protected Management accounts, src/owners.js: listed with nothing to change, turn off or remove.)
      ...(isLocked(u) ? { locked: true } : {}),
    };
  };
  // ---------- The protected Management accounts (src/owners.js; Management's rule, 30 Nov 2026) ----------
  const LOCKED_NAMES = new Set(protectedStaff.map((x) => String(x).trim().toLowerCase()).filter(Boolean));
  const isOwnerAccount = (u) => Boolean(u) && roles.rolesOf(u).includes('owner');
  /** Never changed, turned off or removed from the dashboard. */
  const isLocked = (u) => Boolean(u) && LOCKED_NAMES.has(String(u.username || '').toLowerCase());
  /** A protected sign-in name not Management yet becomes Management at start (signed out once, to sign in with it). */
  function ownersFromCode() {
    if (!LOCKED_NAMES.size || !(store.db.staff || []).some((u) => isLocked(u) && !isOwnerAccount(u))) return;
    store.mutate((db) => {
      for (const u of db.staff || []) {
        if (!isLocked(u) || isOwnerAccount(u)) continue;
        u.roles = ['owner'];
        delete u.role;
        u.everOwner = true;
        u.active = true;
        u.gen = (u.gen || 0) + 1;
      }
    });
  }
  ownersFromCode();
  const SETUP_MS = 48 * 3600e3;
  /** A new set-up link for a team member (48 hours; they choose their own password with it). */
  const newSetup = (req) => {
    const token = crypto.randomBytes(24).toString('base64url');
    return { token, setup: { hash: crypto.createHash('sha256').update(token).digest('hex'), exp: Date.now() + SETUP_MS }, link: `${linkBase(req)}/admin?setup=${token}` };
  };
  const cleanStaffName = (v) => {
    // (No invisible direction marks either: "\u202Enimda" would show as "admin" in the team list. QA 25 Nov.)
    // (Blank-looking letters too, the Hangul fillers and the Mongolian vowel separator, and the Arabic letter mark. QA 25 Nov.)
    const s = typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>\u00ad\u061c\u115f\u1160\u180e\u200b-\u200f\u202a-\u202e\u2060-\u2069\u3164\ufeff\uffa0]/g, '').trim().slice(0, 60) : '';
    return /[\p{L}\p{N}]/u.test(s) ? s : '';
  };
  // (The team's password check: src/passwords.js, with the list customers' passwords use too.)
  app.get('/api/admin/staff', requireAdmin, (req, res) => res.json({
    staff: staffAll().map(staffRow),
    roles: roles.ROLES.map((id) => ({ id, name: roles.ROLE_NAMES[id], perms: roles.rolePermsOf(id, store.db.rolePerms) })), // wh: the storekeeper's ticks as Management saved them
  }));
  // { name, username, roles } -> a set-up link to send them; ({ password } sets it straight away instead).
  // (The team member as they were before the change, for the activity line.)
  app.use('/api/admin/staff/:id', (req, res, next) => {
    if (req.method !== 'GET') req.staffBefore = staffAll().find((x) => x.id === req.params.id) || null;
    next();
  });
  app.post('/api/admin/staff', requireAdmin, express.json({ limit: '4kb' }), (req, res) => {
    const b = req.body || {};
    const name = cleanStaffName(b.name);
    const username = typeof b.username === 'string' ? b.username.trim().toLowerCase() : '';
    const rs = roles.cleanRoles(b.roles !== undefined ? b.roles : b.role !== undefined ? b.role : ['catalogue']);
    if (!name || !/^[a-z0-9][a-z0-9._-]{2,29}$/.test(username) || !rs) throw new HttpError(400, 'badStaff');
    if (b.password !== undefined && !staffPassword(b.password, { username, name })) throw new HttpError(400, 'passwordTooShort');
    if (b.password !== undefined && rs.includes('owner')) throw new HttpError(403, 'ownerPasswordLink');
    const s = b.password === undefined ? newSetup(req) : null;
    const user = {
      id: crypto.randomBytes(8).toString('hex'), name, username, roles: rs, active: true, gen: 0, ...(rs.includes('owner') ? { everOwner: true } : {}),
      createdAt: new Date().toISOString(), createdBy: req.adminWho.shown || req.adminWho.name,
      ...(s ? { setup: s.setup } : { ...security.AdminAuth.hashStaffPassword(b.password), passwordByOther: true }),
    };
    store.mutate((db) => {
      db.staff ||= [];
      if (db.staff.some((u) => u.username === username)) throw new HttpError(400, 'staffTaken');
      if (db.staff.length >= 100) throw new HttpError(400, 'badStaff');
      db.staff.push(user);
    });
    res.status(201).json({ ...staffRow(user), user: staffRow(user), ...(s ? { setupLink: s.link, setupExpiresAt: new Date(user.setup.exp).toISOString() } : {}) });
  });
  // { name?, roles?, active? }: new roles or switching someone off signs them out everywhere.
  app.patch('/api/admin/staff/:id', requireAdmin, express.json({ limit: '4kb' }), (req, res) => {
    const b = req.body || {};
    const name = b.name === undefined ? null : cleanStaffName(b.name);
    const rs = b.roles === undefined ? null : roles.cleanRoles(b.roles);
    if ((b.name !== undefined && !name) || (b.roles !== undefined && !rs) || (b.active !== undefined && typeof b.active !== 'boolean')) throw new HttpError(400, 'badStaff');
    // (No one takes away their own owner role or switches themselves off: another owner does.)
    if (req.params.id === req.adminWho.id && ((rs && !rs.includes('owner')) || b.active === false)) throw new HttpError(400, 'staffSelf');
    const user = store.mutate((db) => {
      const u = (db.staff || []).find((x) => x.id === req.params.id);
      if (!u) throw new HttpError(404, 'notFound');
      // (A protected Management account isn't changed from the dashboard.)
      if (isLocked(u)) throw new HttpError(403, 'staffProtected');
      const before = JSON.stringify([roles.rolesOf(u), u.active !== false]);
      // (Made an owner while on a password someone else typed: they choose their own first, with a set-up link.)
      // Checked before anything changes: a refused change keeps nothing, not even the new name (QA 25 Nov).
      if (rs && rs.includes('owner') && !roles.rolesOf(u).includes('owner') && u.passwordByOther) throw new HttpError(409, 'ownerOwnPassword');
      if (name) u.name = name;
      if (roles.rolesOf(u).includes('owner') || (rs && rs.includes('owner'))) u.everOwner = true;
      if (rs) {
        u.roles = rs;
        delete u.role;
      }
      if (typeof b.active === 'boolean') u.active = b.active;
      if (JSON.stringify([roles.rolesOf(u), u.active !== false]) !== before) {
        // (Not you: an owner adding a role to their own row stays signed in; they keep the owner role anyway.)
        if (u.id !== req.adminWho.id) u.gen = (u.gen || 0) + 1;
        // Their changes still waiting are cancelled (switched off), or the ones their new roles can't make.
        const perms = roles.permsOf(roles.rolesOf(u), roles.permCtx(db, u)); // wh:
        cancelOpenOf(db, u.id, req.adminWho, (a) => u.active === false || !perms.has((roles.ROUTES[a.action] || {}).perm),
          u.active === false ? 'switched off' : 'role changed');
      }
      return u;
    });
    res.json(staffRow(user));
  });
  // A new set-up link (a forgotten password, or the first link ran out). Their old password works until they use it.
  app.post('/api/admin/staff/:id/setup-link', requireAdmin, (req, res) => {
    const s = newSetup(req);
    const user = store.mutate((db) => {
      const u = (db.staff || []).find((x) => x.id === req.params.id);
      if (!u) throw new HttpError(404, 'notFound');
      if (isLocked(u)) throw new HttpError(403, 'staffProtected');
      // (A link for someone switched off wouldn't work: turn them on first.)
      if (u.active === false) throw new HttpError(409, 'staffOffLink');
      u.setup = s.setup;
      return u;
    });
    res.json({ user: staffRow(user), setupLink: s.link, setupExpiresAt: new Date(s.setup.exp).toISOString() });
  });
  app.put('/api/admin/staff/:id/password', requireAdmin, express.json({ limit: '4kb' }), (req, res) => {
    const pw = (req.body || {}).password;
    // (Not an owner's, and not your own: an owner gets a set-up link, and your own needs your current one.)
    const target = staffAll().find((x) => x.id === req.params.id);
    // (Ever an owner counts: demoting someone, typing their password, then making them owner again is refused too.)
    if (target && (target.id === req.adminWho.id || roles.rolesOf(target).includes('owner') || target.everOwner)) throw new HttpError(403, 'ownerPasswordLink');
    if (!staffPassword(pw, target)) throw new HttpError(400, 'passwordTooShort');
    store.mutate((db) => {
      const u = (db.staff || []).find((x) => x.id === req.params.id);
      if (!u) throw new HttpError(404, 'notFound');
      Object.assign(u, security.AdminAuth.hashStaffPassword(pw));
      u.passwordByOther = true;
      delete u.setup;
      u.gen = (u.gen || 0) + 1; // signs out everywhere
    });
    res.status(204).end();
  });
  app.delete('/api/admin/staff/:id', requireAdmin, (req, res) => {
    if (req.params.id === req.adminWho.id) throw new HttpError(400, 'staffSelf');
    if (isLocked(staffAll().find((x) => x.id === req.params.id))) throw new HttpError(403, 'staffProtected');
    store.mutate((db) => {
      const before = (db.staff || []).length;
      db.staff = (db.staff || []).filter((x) => x.id !== req.params.id);
      if (db.staff.length === before) throw new HttpError(404, 'notFound');
      cancelOpenOf(db, req.params.id, req.adminWho, () => true, 'removed');
    });
    res.status(204).end();
  });
  // The set-up link (/admin?setup=…): the team member chooses their password. No sign-in needed.
  app.post('/api/admin/setup', express.json({ limit: '2kb' }), (req, res) => {
    res.set('Cache-Control', 'no-store');
    limitCheck(req, 'staffSetup');
    const b = req.body || {};
    const token = typeof b.token === 'string' ? b.token.trim() : '';
    const hash = crypto.createHash('sha256').update(token).digest('hex');
    const found = token && staffAll().find((u) => u.setup && u.active !== false && sameText(u.setup.hash, hash) && u.setup.exp > Date.now());
    if (!found) {
      limitHit('staffSetup', req.ip);
      throw new HttpError(400, 'setupLinkBad');
    }
    if (!staffPassword(b.password, found)) throw new HttpError(400, 'passwordTooShort');
    const user = store.mutate((db) => {
      const u = (db.staff || []).find((x) => x.id === found.id);
      if (!u || !u.setup || u.setup.hash !== hash) throw new HttpError(400, 'setupLinkBad');
      Object.assign(u, security.AdminAuth.hashStaffPassword(b.password));
      delete u.setup;
      delete u.passwordByOther; // (their own now)
      u.gen = (u.gen || 0) + 1;
      return u;
    });
    activity.add({ whoId: user.id, who: user.name || user.username, roles: roles.rolesOf(user), action: 'setup', label: { en: 'Chose their password (set-up link)', ar: 'اختار كلمة السر (لينك التفعيل)' }, summary: { en: 'Chose their password (set-up link)', ar: 'اختار كلمة السر (لينك التفعيل)' }, method: 'POST', path: '/api/admin/setup', status: 200, ip: req.ip });
    res.json({ ok: true, username: user.username });
  });
  // A team member changes their own password ({ current, password }); they get a new sign-in back.
  app.put('/api/admin/me/password', adminGate, express.json({ limit: '2kb' }), (req, res) => {
    const w = req.adminWho;
    if (w.emergency) throw new HttpError(400, 'emergencyPassword');
    const b = req.body || {};
    const u = staffAll().find((x) => x.id === w.id);
    limitCheck(req, 'myPassword', w.id);
    const given = crypto.scryptSync(typeof b.current === 'string' ? b.current : '', u.salt, 32);
    if (!crypto.timingSafeEqual(given, Buffer.from(u.hash, 'hex'))) {
      limitHit('myPassword', w.id);
      throw new HttpError(400, 'wrongCurrentPassword');
    }
    // (The current password typed again as the new one changed nothing: QA #33.)
    if (typeof b.password === 'string' && b.password === b.current) throw new HttpError(400, 'samePassword');
    if (!staffPassword(b.password, u)) throw new HttpError(400, 'passwordTooShort');
    const user = store.mutate((db) => {
      const x = (db.staff || []).find((y) => y.id === w.id);
      Object.assign(x, security.AdminAuth.hashStaffPassword(b.password));
      delete x.passwordByOther; // (their own now)
      delete x.setup; // (a set-up link still open would replace it: QA 25 Nov)
      x.gen = (x.gen || 0) + 1; // other browsers are signed out
      return x;
    });
    const t = auth.staffToken(user);
    res.json({ ok: true, token: t.token, expiresAt: new Date(t.expiresAt).toISOString() });
  });

  // ---------- Owner approvals: catalogue and money changes by the team wait here ----------
  const approvalDir = path.join(dataDir, 'approvals');
  const approvalsAll = () => store.db.approvals || [];
  /** A kept change's body (from its own file when big). */
  const bodyOf = (a) => {
    if (!a.bodyFile) return a.body;
    try { return JSON.parse(fs.readFileSync(path.join(approvalDir, a.bodyFile), 'utf8')); } catch (e) { return null; }
  };
  /**
   * A transfer waiting for Management (more than 5% over): what was typed, what the order costs and what would go to
   * the customer's wallet beyond what is due, as things stand now (the Approvals screen's «المطلوب» and «المبلغ اللي وصل»).
   */
  const payFacts = (a) => {
    if (a.action !== 'POST /api/admin/orders/:orderId/payments') return {};
    const m = /\/orders\/([^/?#]+)\/payments/.exec(String(a.path || ''));
    let o = null;
    try { o = m ? store.getOrder(decodeURIComponent(m[1])) : null; } catch (e) { o = null; }
    const amount = Number((bodyOf(a) || {}).amount);
    if (!o || !o.payment || !(amount > 0)) return {};
    const due = round2(Number(o.payment.amount) || 0);
    const before = a.status === 'pending' ? receivedOf(o) : null;
    return { pay: { amount: round2(amount), due, ...(before === null ? {} : { extra: Math.max(0, round2(before + amount - due)) }), order: o.number } };
  };
  const approvalRow = (a) => ({
    id: a.id, at: a.at, by: a.by, roles: a.roles, action: a.action, label: a.label || null, summary: a.summary,
    details: a.file ? { bytes: a.bytes, type: a.contentType || null } : roles.shortBody(bodyOf(a)),
    // (Ready designs: every design a waiting request covers, for the «تعديل مستني» tag on its tile; `details` cuts lists to 30.)
    ...(a.action === 'PATCH /api/admin/library' && Array.isArray((bodyOf(a) || {}).ids) ? { ids: bodyOf(a).ids.slice(0, 2000).map(String) } : {}),
    // A picture waiting: a small copy to look at (the full one is applied as sent).
    ...(a.thumb && a.status !== 'approved' ? (() => {
      try { return { thumb: `data:image/webp;base64,${fs.readFileSync(path.join(approvalDir, a.thumb)).toString('base64')}` }; } catch (e) { return {}; }
    })() : {}),
    changes: changesOf(a),
    ...payFacts(a),
    ...(picsOf(a).length ? { pics: picsOf(a) } : {}),
    ...(changedSince(a) ? { changedSince: true } : {}),
    method: a.method, path: a.path, status: a.status === 'withdrawn' ? 'cancelled' : a.status,
    ...(a.decidedBy ? { decidedBy: a.decidedBy, decidedAt: a.decidedAt } : {}),
    ...(a.note ? { note: a.note } : {}), ...(a.error ? { error: a.error } : {}), ...(a.detail ? { detail: a.detail } : {}),
  });
  const nameOfProduct = (id) => {
    const p = getProduct(id);
    return p ? p.name : { en: String(id || ''), ar: String(id || '') };
  };
  const enAr = (en, ar) => ({ en, ar });
  // The product fields a change touches, as the owner reads them.
  const CATALOG_FIELD_NAMES = {
    name: enAr('name', 'الاسم'), description: enAr('description', 'الوصف'), category: enAr('category', 'القسم'),
    status: enAr('in the shop / paused', 'في الموقع / متوقف'), showAgainOn: enAr('back on', 'يرجع يوم'), hiddenReason: enAr('pause reason', 'سبب الإيقاف'), hiddenNote: enAr('pause note', 'ملاحظة الإيقاف'),
    stock: enAr('stock', 'المخزون'), variantStock: enAr('stock per colour and size', 'المخزون لكل لون ومقاس'), lowStockAt: enAr('low-stock alert', 'تنبيه المخزون القليل'),
    colors: enAr('colours', 'الألوان'), addColors: enAr('new colours', 'ألوان جديدة'), sizes: enAr('sizes', 'المقاسات'), addSizes: enAr('new sizes', 'مقاسات جديدة'),
    sides: enAr('print areas', 'أماكن الطباعة'), process: enAr('printing method', 'طريقة الطباعة'), methods: enAr('printing methods', 'طرق الطباعة'), embroidery: enAr('embroidery', 'التطريز'),
    prices: enAr('prices', 'الأسعار'), photos: enAr('photos', 'الصور'), order: enAr('photo order', 'ترتيب الصور'), main: enAr('main photo', 'الصورة الأساسية'),
  };
  // Every field a kept change can carry, as the owner reads it (the values asked for are shown under it).
  const OWNER_FIELD_NAMES = {
    ...CATALOG_FIELD_NAMES,
    // (Untranslated in Arabic before: «reason». QA #68.)
    reason: enAr('reason', 'السبب'), restockMade: enAr('made pieces back on the shelf', 'القطع اللي اتعملت ترجع الرف'), count: enAr('number', 'العدد'), redoReason: enAr('what was wrong', 'المشكلة'),
    code: enAr('code', 'الكود'), type: enAr('type', 'النوع'), value: enAr('value', 'القيمة'), minOrder: enAr('minimum order', 'أقل طلب'),
    maxDiscount: enAr('maximum discount', 'أقصى خصم'), maxUses: enAr('uses in all', 'عدد مرات الاستخدام'), perCustomer: enAr('uses per customer', 'مرات لكل عميل'),
    startsOn: enAr('starts on', 'يبدأ يوم'), endsOn: enAr('ends on', 'ينتهي يوم'), active: enAr('on', 'شغال'), auto: enAr('applies automatically', 'بيتطبق لوحده'), products: enAr('products', 'المنتجات'), categories: enAr('categories', 'الأقسام'),
    note: enAr('note', 'ملاحظة'), amount: enAr('amount', 'المبلغ'), date: enAr('date', 'التاريخ'),
    costs: enAr('costs', 'التكاليف'), blank: enAr('blank item', 'القطعة السادة'), printFirst: enAr('printer or workshop price (first side)', 'سعر المطبعة/الورشة (أول وش)'), printExtra: enAr('printer or workshop price (each extra side)', 'سعر المطبعة/الورشة (كل وش زيادة)'), other: enAr('other', 'أخرى'),
    actualCost: enAr('actual cost', 'التكلفة الفعلية'), actualShipping: enAr('actual shipping cost', 'تكلفة الشحن الفعلية'), shippingCost: enAr('shipping cost', 'تكلفة الشحن'),
    basePrice: enAr('base price', 'السعر الأساسي'), extraSidePrice: enAr('extra side', 'الوش الزيادة'),
    ids: enAr('designs', 'التصميمات'), hidden: enAr('paused', 'متوقف'), deleted: enAr('deleted', 'ممسوح'), share: enAr('share link', 'لينك المشاركة'),
    nameEn: enAr('English name', 'الاسم بالإنجليزي'), nameAr: enAr('Arabic name', 'الاسم بالعربي'), items: enAr('designs', 'التصميمات'),
    // The finance panel's requests (QA, 29 Nov: the card showed "placeId cash").
    placeId: enAr('place', 'المكان'), partyId: enAr('account', 'الحساب'), materialId: enAr('stock item', 'الصنف'), // (never plain «خامة»: #282 W3) qty: enAr('quantity', 'الكمية'),
    kind: enAr('which', 'النوع'), from: enAr('from', 'من'), to: enAr('to', 'لـ'), fee: enAr('fee on the way', 'رسوم التحويل'), counted: enAr('money found', 'الفلوس اللي اتعدت'),
    paidNow: enAr('paid now', 'اتدفع منها دلوقتي'), lines: enAr('lines', 'البنود'), no: enAr('bill number', 'رقم الفاتورة'), dueDate: enAr('due on', 'ميعاد الدفع'),
    text: enAr('details', 'البيان'), ref: enAr('reference', 'المرجع'), reopen: enAr('open it again', 'يتفتح تاني'),
  };
  /** A finance request's value by name: places, accounts and materials; a day in words; a bill's lines in short. */
  const FIN_VALUE_WORDS = {
    kind: { transfer: enAr('transfer', 'تحويل'), deposit: enAr('deposit (money in)', 'إيداع (فلوس داخلة)'), withdraw: enAr('withdrawal (money out)', 'سحب (فلوس خارجة)'), count: enAr('count', 'جرد') },
    reason: { capital: enAr('Management put money in', 'الإدارة حطت فلوس'), income: enAr('income not from an order', 'دخل مش من طلب'), drawings: enAr('Management took money out', 'الإدارة سحبت فلوس'), fees: enAr('bank or wallet fees', 'رسوم بنك أو محفظة') },
    status: { paid: enAr('paid', 'اتدفع'), pending: enAr('not paid yet', 'لسه متدفعش') },
  };
  const finValue = (v, field) => {
    const placeName = (id) => { const p = finance.placesOf(store.db).find((x) => x.id === id); return p ? enAr(p.name.en || p.name.ar, p.name.ar || p.name.en) : null; };
    if ((field === 'placeId' || field === 'from' || field === 'to') && typeof v === 'string') return placeName(v);
    if (field === 'partyId' && typeof v === 'string') { const p = finance.partyOf(store.db, v); return p ? enAr(p.name, p.name) : null; }
    if (field === 'materialId' && typeof v === 'string') { const m = stock.materialOf(store.db, v); return m ? enAr(m.name, m.name) : null; }
    if ((field === 'date' || field === 'dueDate') && finance.isDay(v)) return enAr(dayWords(v, 'en'), dayWords(v, 'ar'));
    if (field === 'paidNow' && v === 'all') return enAr('all of it', 'كلها');
    if ((field === 'counted' || field === 'fee') && finance.amountOf(v, { min: 0 }) !== undefined) { const n = finance.amountOf(v, { min: 0 }); return enAr(moneyIn(n, 'en'), moneyIn(n, 'ar')); }
    if (field === 'lines' && Array.isArray(v)) {
      const sum = finance.round2(v.reduce((n, l) => n + (Number(finance.amountOf(l && l.qty, { min: 0, places: 3 })) || 0) * (Number(finance.amountOf(l && l.price, { min: 0 })) || 0), 0));
      return enAr(`${v.length} ${v.length === 1 ? 'line' : 'lines'}, ${moneyIn(sum, 'en')} in all`, `${arNum(v.length)} ${v.length === 1 ? 'بند' : 'بنود'}، الإجمالي ${moneyIn(sum, 'ar')}`);
    }
    const words = FIN_VALUE_WORDS[field];
    return typeof v === 'string' && words && words[v] ? words[v] : null;
  };
  /** One value as the owner reads it (both languages of a name, yes / no, short lists). */
  const VALUE_WORDS = {
    type: { percent: enAr('percent off', 'نسبة خصم'), fixed: enAr('amount off', 'مبلغ خصم'), freeship: enAr('free shipping', 'شحن مجاني'), freeShipping: enAr('free shipping', 'شحن مجاني') },
    status: { live: enAr('in the shop', 'في الموقع'), hidden: enAr('paused', 'متوقف مؤقتًا'), removed: enAr('stopped selling', 'وقف البيع') },
    // (A pause's reason, as the Products tab says it. QA 25 Nov: the owner's card showed "stock".)
    // (A printing method by its name, as the Products tab says it.)
    process: {
      dtg: enAr('DTG (direct to garment)', 'DTG (طباعة مباشرة على القماش)'), dtf: enAr('DTF transfer', 'DTF (طباعة بالنقل الحراري)'),
      sublimation: enAr('Sublimation', 'سبلميشن (طباعة حرارية)'), uv: enAr('UV printing', 'طباعة UV'), paper: enAr('Paper (offset / digital)', 'ورق (أوفست / ديجيتال)'),
      canvas: enAr('Canvas', 'كانفاس'), textile: enAr('Textile roll', 'طباعة قماش بالمتر'), engrave: enAr('Laser engraving', 'حفر ليزر'), lasercut: enAr('Laser cutting', 'قص ليزر'), cnc: enAr('CNC routing', 'حفر وقص CNC'),
    },
    hiddenReason: {
      stock: enAr('out of stock', 'المخزون خلص'), season: enAr('out of season', 'مش موسمه'), quality: enAr('quality problem', 'مشكلة في الجودة'),
      supplier: enAr('supplier problem', 'مشكلة مع المورّد'), other: enAr('other', 'سبب تاني'),
    },
  };
  const ownerValue = (v, field) => {
    if (v === null || v === undefined || v === '') return enAr('(empty)', '(فاضي)');
    if (typeof v === 'boolean') return v ? enAr('yes', 'أيوه') : enAr('no', 'لأ');
    const fin = finValue(v, field);
    if (fin) return fin;
    // (Expense categories by name: looked up when used, the list being defined further down. A product's category
    // by the shop's own name for it.)
    // (An expense type by its name in the books' list: the form's fourteen types, not only the first nine. #282 F15.)
    if (field === 'category' && typeof v === 'string' && (ledger.categoriesOf(store.db).some((c) => c.id === v) || EXPENSE_NAMES[v])) return expenseName(v);
    const words = VALUE_WORDS[field];
    if (typeof v === 'string' && words && words[v]) return words[v];
    const cat = field === 'category' && typeof v === 'string' && CATEGORIES.find((c) => c.id === v);
    if (cat) return enAr(cat.name.en, cat.name.ar);
    // (A coupon code as it will be made: "EID٢٠" is saved as EID20. QA 25 Nov.)
    if (field === 'code' && typeof v === 'string') { const c = coupons.normCode(v).slice(0, 40); return enAr(c, c); }
    // (A coupon's categories and products, and a product's colours and sizes, by the shop's names for them.)
    const listOf = (ids, nameOf) => {
      const one = (l) => ids.slice(0, 20).map((id) => { const n = nameOf(String(id)); return n ? `\u2068${n[l] || n.en}\u2069` : String(id).slice(0, 40); }).join(l === 'ar' ? '، ' : ', ')
        + (ids.length > 20 ? (l === 'ar' ? ` … (${arNum(ids.length)})` : ` … (${ids.length})`) : '');
      return enAr(one('en') || '—', one('ar') || '—');
    };
    if (field === 'categories' && Array.isArray(v)) return listOf(v, (id) => { const c = CATEGORIES.find((x) => x.id === id); return c && c.name; });
    if (field === 'methods' && Array.isArray(v)) return listOf(v, (id) => VALUE_WORDS.process[id] || null);
    if (field === 'products' && Array.isArray(v)) return listOf(v, (id) => { const p = PRODUCTS.find((x) => x.id === id); return p && p.name; });
    if ((field === 'colors' || field === 'sizes') && v && typeof v === 'object' && !Array.isArray(v)) {
      const nameOf = (id) => {
        for (const p of PRODUCTS) {
          const x = (field === 'colors' ? p.colors : p.sizes).find((y) => y.id === id);
          if (x) return field === 'colors' ? x.name : x.label;
        }
        return null;
      };
      const state = (x) => (x && x.off ? enAr('off', 'مقفول') : x && x.soldOut ? enAr('sold out', 'خلصان') : enAr('on', 'شغال'));
      // (A size's new name too: "M: on, renamed Medium / وسط". QA 25 Nov: a rename was hidden from the owner.)
      const renamed = (x, l) => (x && x.label && typeof x.label === 'object' && (x.label.en || x.label.ar)
        ? `${l === 'ar' ? '، اسمه يبقى' : ', renamed'} \u2068${[x.label.en, x.label.ar].filter(Boolean).map((t) => String(t).slice(0, 40)).join(' / ')}\u2069` : '');
      const one = (l) => Object.entries(v).slice(0, 30).map(([id, x]) => { const n = nameOf(id); return `\u2068${n ? n[l] || n.en : String(id).slice(0, 40)}\u2069: ${state(x)[l]}${renamed(x, l)}`; }).join(l === 'ar' ? '، ' : ', ');
      return enAr(one('en') || '—', one('ar') || '—');
    }
    // New colours and sizes: by their names (and a colour's code), not as data.
    if ((field === 'addColors' || field === 'addSizes') && Array.isArray(v)) {
      const one = (l) => v.slice(0, 20).map((x) => {
        if (!x || typeof x !== 'object') return '';
        const nm = field === 'addColors' ? x.name : x.label;
        const name = nm && typeof nm === 'object' ? [nm[l] || nm.en || nm.ar, nm[l === 'ar' ? 'en' : 'ar']].filter(Boolean).filter((t, i, a) => a.indexOf(t) === i).join(' / ') : String(x.id || '');
        const extra = field === 'addColors' && typeof x.hex === 'string' ? ` (${x.hex.slice(0, 9)})` : field === 'addSizes' && Number(x.surcharge) ? ` (+${moneyIn(Number(x.surcharge), l)})` : '';
        return `\u2068${String(name).slice(0, 60)}\u2069${extra}`;
      }).filter(Boolean).join(l === 'ar' ? '، ' : ', ');
      return enAr(one('en') || '—', one('ar') || '—');
    }
    // Embroidery: off, or where, how big, the extra price and the thread colours.
    if (field === 'embroidery') {
      if (v === false || v === null) return enAr('off', 'مقفول');
      if (typeof v === 'object' && !Array.isArray(v)) {
        const AT = { chest: enAr('left chest', 'على الصدر (شمال)'), center: enAr('centre', 'في النص'), top: enAr('top', 'فوق'), same: enAr('same as the print area', 'نفس مكان الطباعة') };
        const one = (l) => [
          AT[v.at] ? AT[v.at][l] : '',
          Array.isArray(v.cm) && v.at !== 'same' && v.cm[0] ? (l === 'ar' ? `${arNum(v.cm[0])}×${arNum(v.cm[1])} سم` : `${v.cm[0]}×${v.cm[1]} cm`) : '',
          Number.isFinite(Number(v.surcharge)) ? `+${moneyIn(Number(v.surcharge), l)}` : '',
          v.maxColors ? (l === 'ar' ? `${arNum(v.maxColors)} ألوان خيط` : `${v.maxColors} thread colours`) : '',
        ].filter(Boolean).join(l === 'ar' ? '، ' : ', ');
        return enAr(one('en') || '—', one('ar') || '—');
      }
    }
    // Print areas, side by side: on/off, print width, safe margin, bleed, a moved area.
    if (field === 'sides' && v && typeof v === 'object' && !Array.isArray(v)) {
      const sideName = (id) => { for (const p of PRODUCTS) { const x = (p.sides || []).find((y) => y.id === id); if (x && x.name) return x.name; } return null; };
      const one = (l) => Object.entries(v).slice(0, 12).map(([id, o]) => {
        if (!o || typeof o !== 'object') return '';
        const n = sideName(id);
        const bits = [
          o.off === true ? (l === 'ar' ? 'مقفول' : 'off') : o.off === false ? (l === 'ar' ? 'شغال' : 'on') : '',
          typeof o.printWidthCm === 'number' ? (l === 'ar' ? `عرض الطباعة ${arNum(o.printWidthCm)} سم` : `print width ${o.printWidthCm} cm`) : '',
          typeof o.safeMm === 'number' ? (l === 'ar' ? `هامش ${arNum(o.safeMm)} مم` : `safe margin ${o.safeMm} mm`) : '',
          typeof o.bleedMm === 'number' ? (l === 'ar' ? `زيادة القص ${arNum(o.bleedMm)} مم` : `bleed ${o.bleedMm} mm`) : '',
          o.area && typeof o.area === 'object' ? (l === 'ar' ? 'مكان الطباعة اتنقل' : 'print area moved') : '',
        ].filter(Boolean).join(l === 'ar' ? '، ' : ', ');
        return bits ? `\u2068${n ? n[l] || n.en : String(id).slice(0, 30)}\u2069: ${bits}` : '';
      }).filter(Boolean).join(l === 'ar' ? '؛ ' : '; ');
      return enAr(one('en') || '—', one('ar') || '—');
    }
    if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) {
      const day = (l) => { try { return new Date(`${v}T12:00:00Z`).toLocaleDateString(l === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return v; } };
      return enAr(day('en'), day('ar'));
    }
    if (typeof v === 'number' || (typeof v === 'string' && ['amount', 'value', 'minOrder', 'maxDiscount', 'actualCost', 'actualShipping', 'shippingCost'].includes(field) && accounting.money(v) != null)) {
      const n = typeof v === 'number' ? v : accounting.money(v);
      return ['amount', 'minOrder', 'maxDiscount', 'actualCost', 'actualShipping', 'shippingCost'].includes(field) ? enAr(moneyIn(n, 'en'), moneyIn(n, 'ar')) : enAr(String(n), arNum(n));
    }
    if (typeof v === 'string') {
      const t = v.length > 600 ? `${v.slice(0, 600)}…` : v;
      return enAr(t, t);
    }
    if (field === 'items' && Array.isArray(v)) {
      const names = (l) => v.slice(0, 20).map((x) => (x && x.name && typeof x.name === 'object' ? `\u2068${String(x.name[l] || x.name.en || x.name.ar || '').slice(0, 60)}\u2069` : '')).filter(Boolean).join(l === 'ar' ? '، ' : ', ') || '—';
      return enAr(names('en'), names('ar'));
    }
    if (field === 'ids' && Array.isArray(v)) {
      const lib = new Map(library.all().map((d) => [d.id, d.name]));
      const names = (l) => v.slice(0, 20).map((id) => { const n = lib.get(String(id)); return n ? `\u2068${n[l] || n.en}\u2069` : String(id); }).join(l === 'ar' ? '، ' : ', ') + (v.length > 20 ? (l === 'ar' ? ` … (${arNum(v.length)})` : ` … (${v.length})`) : '');
      return enAr(names('en'), names('ar'));
    }
    if (field === 'costs' && typeof v === 'object' && !Array.isArray(v)) {
      // (A size's extra cost too, by size and amount: a change to one size read "costs: —". QA 25 Nov.)
      const sizes = (l) => (v.sizes && typeof v.sizes === 'object' && !Array.isArray(v.sizes) ? Object.entries(v.sizes).slice(0, 12).map(([id, x]) => {
        const m = accounting.money(x, { min: -1e6 });
        return `${l === 'ar' ? 'مقاس' : 'size'} \u2068${String(id).slice(0, 20)}\u2069 ${m != null ? moneyIn(m, l) : String(x).slice(0, 20)}`;
      }) : []);
      const parts = (l) => [...Object.entries(v).slice(0, 12).filter(([, x]) => typeof x !== 'object').map(([k, x]) => `${(OWNER_FIELD_NAMES[k] || enAr(k, k))[l]} ${accounting.money(x) != null ? moneyIn(accounting.money(x), l) : String(x).slice(0, 20)}`), ...sizes(l)].join(l === 'ar' ? '، ' : ', ');
      return enAr(parts('en') || '—', parts('ar') || '—');
    }
    if (typeof v === 'object' && !Array.isArray(v) && Object.keys(v).length && Object.keys(v).every((k) => k === 'en' || k === 'ar')) {
      // (Each language's own text in its own direction, so a mixed pair never reads jumbled.)
      const part = (x) => `\u2068${String(x).length > 600 ? `${String(x).slice(0, 600)}…` : String(x)}\u2069`;
      return enAr([v.en, v.ar].filter((x) => x !== undefined && x !== '').map(part).join(' / '), [v.ar, v.en].filter((x) => x !== undefined && x !== '').map(part).join(' / '));
    }
    if (Array.isArray(v) && v.every((x) => typeof x === 'string' || typeof x === 'number')) {
      const t = v.slice(0, 30).join(', ') + (v.length > 30 ? ` … (${v.length})` : '');
      return enAr(t, t.replace(/, /g, '، '));
    }
    const t = JSON.stringify(roles.shortBody(v)).slice(0, 400);
    return enAr(t, t);
  };
  /**
   * The product or coupon was changed after this request was made (by anyone): approving it replaces what's there
   * now, so the owner is told.
   */
  /** What a money change would replace, as it was when asked (compared when the owner looks). */
  const moneyNow = (action, path) => {
    const id = decodeURIComponent((/\/(?:items|orders|pricing)\/([^/?]+)/.exec(path) || [])[1] || '');
    if (action === 'PATCH /api/admin/items/:itemId/cost') { const f = store.findItem(id); return f ? f.item.actualCost ?? null : null; }
    if (action === 'PATCH /api/admin/orders/:orderId/shipping-cost') { const o = store.getOrder(id); return o ? o.actualShipping ?? null : null; }
    if (action === 'PUT /api/admin/accounts/settings') return (store.db.accountSettings || {}).shippingCost ?? null;
    if (action === 'PUT /api/admin/delivery-prices') return JSON.stringify(deliveryPrices());
    if (action === 'PUT /api/admin/pricing/:productId') return JSON.stringify((store.db.costs || {})[id] || {});
    return undefined;
  };
  const changedSince = (a) => {
    if (!(a.status === 'pending' || a.status === 'failed')) return false;
    if (a.before !== undefined) return JSON.stringify(moneyNow(a.action, a.path)) !== JSON.stringify(a.before);
    const id = (/^\/api\/admin\/(?:catalog|coupons|pricing)\/([^/?]+)/.exec(a.path) || [])[1];
    if (!id) return false;
    // (A stock count: pieces sold since it was asked count as a change too. QA 25 Nov.)
    const e = a.action.includes('/catalog') ? catalogEdits()[decodeURIComponent(id)] || {} : null;
    const kept = e ? bodyOf(a) || {} : {};
    const when = a.action.includes('/coupons') ? ((store.db.coupons || []).find((c) => c.id === id) || {}).updatedAt
      : e ? [e.updatedAt, ('stock' in kept || 'variantStock' in kept) ? e.stockAt : null].filter(Boolean).sort().pop() : null;
    return Boolean(when && when > a.at);
  };
  /** Pictures of the designs a change publishes (zip uploads, a share link), for the owner to look at. */
  const picsOf = (a) => {
    if (!(a.status === 'pending' || a.status === 'failed')) return [];
    // A product made from photos: its front and 3/4 photos.
    if (a.action === 'POST /api/admin/photo-products/:sid/product') return photoProducts.approvalPics(a);
    const b = bodyOf(a) || {};
    // The shop's edit to print without asking: the new version next to the one the customer approved.
    if (a.action === 'POST /api/admin/items/:itemId/shop-edit/print') {
      const nd = UUID_RE.test(String(b.designId || '')) && store.getDesign(b.designId);
      const od = UUID_RE.test(String(b.baseDesignId || '')) && store.getDesign(b.baseDesignId);
      const out = [];
      for (const [d, en, ar] of [[od, 'Approved by the customer', 'اللي العميل وافق عليه'], [nd, 'The shop\'s edit (to print)', 'تعديل إبداع (للطباعة)']]) {
        if (!d || !Array.isArray(d.sides)) continue;
        for (const sd of d.sides.slice(0, 4)) out.push({ url: `/files/designs/${d.id}/${sd.id}-proof.png?v=${d.version || 1}`, name: enAr(`${en} · ${(sd.name || {}).en || sd.id}`, `${ar} · ${(sd.name || {}).ar || (sd.name || {}).en || sd.id}`) });
      }
      return out;
    }
    // A product photo to delete, or a new photo order / main photo: the photos themselves, as the owner will see
    // them in the shop (they showed as hex ids. QA 25 Nov).
    const ph = /^\/api\/admin\/catalog\/([^/?]+)\/photos(?:\/([^/?]+))?$/.exec(a.path || '');
    if (ph) {
      const pid = decodeURIComponent(ph[1]);
      const have = new Set((((catalogEdits()[pid] || {}).photos) || []).map((x) => x.id));
      const url = (id) => `/catalog-photos/${encodeURIComponent(pid)}/${encodeURIComponent(id)}.webp`;
      if (a.method === 'DELETE' && ph[2] && have.has(decodeURIComponent(ph[2]))) return [{ url: url(decodeURIComponent(ph[2])), name: enAr('Photo to delete', 'الصورة اللي هتتمسح') }];
      if (a.method === 'PUT' && !ph[2]) {
        const out = [];
        if (typeof b.main === 'string' && have.has(b.main)) out.push({ url: url(b.main), name: enAr('New main photo', 'الصورة الأساسية الجديدة') });
        if (Array.isArray(b.order)) b.order.filter((id) => have.has(id)).slice(0, 12).forEach((id, i) => out.push({ url: url(id), name: enAr(`Photo ${i + 1}`, `صورة ${arNum(i + 1)}`) }));
        return out;
      }
    }
    const m = /\/library\/uploads\/([^/?]+)\/publish/.exec(a.path || '');
    if (m && Array.isArray(b.items)) {
      const batch = readBatch(decodeURIComponent(m[1]));
      if (!batch) return [];
      return b.items.slice(0, 24).filter((x) => x && batch.items.some((it) => it.id === x.id))
        .map((x) => ({ url: `/library-upload/${batch.id}/${x.id}.png`, name: x.name && typeof x.name === 'object' ? { en: String(x.name.en || ''), ar: String(x.name.ar || x.name.en || '') } : null }));
    }
    if (a.action === 'POST /api/admin/library') {
      const id = (String(b.share || '').match(/([A-Za-z0-9_-]{12})\/?(?:[?#].*)?$/) || [])[1];
      const sh = id && readShare(id);
      return sh ? [{ url: `/api/shares/${sh.id}/preview/${(sh.sides[0] || {}).id}.png`, name: null }] : [];
    }
    return [];
  };
  /** The values a kept change asks for, field by field. */
  // A cup made or measured again from measurements: in words, in the owner's language; a re-measure says was → now.
  const DW_KIND = { tumbler: enAr('Tumbler', 'تمبلر'), cup: enAr('Cup', 'كوباية'), mug: enAr('Mug', 'مج'), bottle: enAr('Bottle', 'زمزمية') };
  const DW_MATERIAL = { gloss: enAr('Glossy (ceramic, glass)', 'لامع (سيراميك، زجاج)'), matte: enAr('Matte', 'مطفي'), metal: enAr('Metal (stainless steel)', 'معدن (ستانلس ستيل)') };
  const drinkwareChanges = (a, body) => {
    const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : null);
    const mmE = (v) => (v == null ? '—' : `${v} mm`);
    const mmA = (v) => (v == null ? '—' : `${arNum(v)} مم`);
    const prevEdit = a.action === 'PUT /api/admin/catalog/:id/drinkware' ? (((store.db.catalog || {}).products || {})[(/\/catalog\/([^/]+)\/drinkware/.exec(a.path || '') || [])[1]] || {}).drinkware : null;
    const was = prevEdit ? {
      kind: prevEdit.kind, material: prevEdit.material,
      heightMm: num((prevEdit.dims || {}).heightMm), topDiaMm: num((prevEdit.dims || {}).topDiaMm), bottomDiaMm: num((prevEdit.dims || {}).bottomDiaMm),
      printTopMm: num((prevEdit.print || {}).topMm), printHeightMm: num((prevEdit.print || {}).heightMm), gapMm: num((prevEdit.print || {}).gapMm), safeMm: num((prevEdit.print || {}).safeMm),
    } : null;
    const typed = body.typed && typeof body.typed === 'object' ? body.typed : {};
    const now = { kind: body.kind, material: body.material, heightMm: num(typed.heightMm), topDiaMm: num(typed.topDiaMm), bottomDiaMm: num(typed.bottomDiaMm), printTopMm: num(typed.printTopMm), printHeightMm: num(typed.printHeightMm), gapMm: num(body.gapMm), safeMm: num(body.safeMm) };
    const out = [];
    const row = (field, w, n, fmtE, fmtA) => {
      if (n === undefined || n === null || n === '') return;
      const changed = was && w !== undefined && w !== null && w !== n;
      if (was && !changed) return; // (a re-measure lists what changes)
      out.push({ field, value: enAr(changed ? `${fmtE(w)} → ${fmtE(n)}` : fmtE(n), changed ? `${fmtA(w)} ← ${fmtA(n)}` : fmtA(n)) });
    };
    const word = (map) => [(v) => (map[v] || enAr(String(v), String(v))).en, (v) => (map[v] || enAr(String(v), String(v))).ar];
    if (!was && body.id) out.push({ field: enAr('Code', 'الكود'), value: enAr(String(body.id), String(body.id)) });
    if (!was && body.name && typeof body.name === 'object') out.push({ field: enAr('Name', 'الاسم'), value: enAr(String(body.name.en || ''), String(body.name.ar || '')) });
    row(enAr('Kind', 'النوع'), was && was.kind, now.kind, ...word(DW_KIND));
    row(enAr('Material', 'الخامة'), was && was.material, now.material, ...word(DW_MATERIAL));
    row(enAr('Height', 'الارتفاع'), was && was.heightMm, now.heightMm, mmE, mmA);
    row(enAr('Top diameter', 'القطر من فوق'), was && was.topDiaMm, now.topDiaMm, mmE, mmA);
    row(enAr('Bottom diameter', 'القطر من تحت'), was && was.bottomDiaMm, now.bottomDiaMm, mmE, mmA);
    row(enAr('Print band starts below the rim', 'منطقة الطباعة بتبدأ تحت الحافة بـ'), was && was.printTopMm, now.printTopMm, mmE, mmA);
    row(enAr('Print band height', 'ارتفاع منطقة الطباعة'), was && was.printHeightMm, now.printHeightMm, mmE, mmA);
    row(enAr('Seam gap', 'فراغ اللحام'), was && was.gapMm, now.gapMm, mmE, mmA);
    row(enAr('Safe margin', 'هامش الأمان'), was && was.safeMm, now.safeMm, mmE, mmA);
    const h = body.handle && typeof body.handle === 'object' ? body.handle : null;
    if (h) out.push({ field: enAr('Handle', 'الإيد'), value: enAr(`${mmE(num(h.widthMm))} wide, ${mmE(num(h.y0Mm))} to ${mmE(num(h.y1Mm))} below the rim`, `عرض ${mmA(num(h.widthMm))}، من ${mmA(num(h.y0Mm))} لـ ${mmA(num(h.y1Mm))} تحت الحافة`) });
    else if (!was && 'handle' in body) out.push({ field: enAr('Handle', 'الإيد'), value: enAr('none', 'مفيش') });
    if (was && !out.length) out.push({ field: enAr('Measurements', 'المقاسات'), value: enAr('the same numbers sent again', 'نفس الأرقام اتبعتت تاني') });
    return out;
  };
  const changesOf = (a) => {
    if (Array.isArray(a.shownChanges)) return a.shownChanges; // acct: #198 the books' changes, labelled
    if (a.action === 'POST /api/admin/photo-products/from-measurements' || a.action === 'PUT /api/admin/catalog/:id/drinkware') {
      const b = bodyOf(a);
      if (b && typeof b === 'object' && !Array.isArray(b)) return drinkwareChanges(a, b);
    }
    if (a.file) return [{ field: enAr('photo', 'صورة'), value: enAr(`${Math.max(1, Math.round((a.bytes || 0) / 1024))} KB`, `${Math.max(1, Math.round((a.bytes || 0) / 1024))} KB`) }];
    const kept = bodyOf(a);
    // (An expense as it will be saved: the amount read as a number, the category one of the list.)
    const body = a.action === 'POST /api/admin/expenses' && kept && typeof kept === 'object'
      ? { ...(accounting.cleanExpense(kept, { categories: acct.categoryIds() }).expense || kept), ...(typeof kept.placeId === 'string' && kept.placeId ? { placeId: kept.placeId } : {}) } : kept;
    if (!body || typeof body !== 'object' || Array.isArray(body)) return [];
    // (The shop's edit: its two versions are the pictures on the card, not their ids. QA 25 Nov.)
    // (A held count's expected difference is the server's own check, not something asked for.)
    const all = Object.entries(body).filter(([k]) => k !== 'expectDiff' && !(/\/shop-edit/.test(a.action || '') && (k === 'designId' || k === 'baseDesignId')));
    // (A photo order or main photo: in words, the photos themselves are shown with the card, not their ids.)
    const photoOrder = a.method === 'PUT' && /^\/api\/admin\/catalog\/[^/?]+\/photos$/.test(a.path || '');
    const valueOf = (k, v) => {
      if (photoOrder && k === 'main') return v ? enAr('the photo shown as "New main photo"', 'الصورة اللي مكتوب عليها "الصورة الأساسية الجديدة"') : enAr('(empty)', '(فاضي)');
      if (photoOrder && k === 'order' && Array.isArray(v)) return enAr(`${v.length} photos, in the order shown`, `${arNum(v.length)} صور، بالترتيب اللي ظاهر`);
      return ownerValue(v, k);
    };
    const fieldOf = (k) => (k === 'status' && a.action === 'PATCH /api/admin/orders/:orderId/payment' ? enAr('payment', 'الدفع') : OWNER_FIELD_NAMES[k] || enAr(k, k));
    const list = all.slice(0, 30).map(([k, v]) => ({ field: fieldOf(k), value: valueOf(k, v) }));
    // (More than fits here: said, so the owner knows the change holds more than shown.)
    if (all.length > 30) list.push({ field: enAr('more', 'كمان'), value: enAr(`${all.length - 30} more fields`, `${all.length - 30} خانات كمان`) });
    return list;
  };
  const EXPENSE_NAMES = {
    blanks: enAr('Blanks', 'خامات سادة'), supplies: enAr('Production supplies', 'مستلزمات إنتاج'), materials: enAr('Blanks', 'خامات سادة'), printing: enAr('Printing', 'طباعة'), shipping: enAr('Shipping', 'شحن'),
    marketing: enAr('Marketing & ads', 'تسويق وإعلانات'), rent: enAr('Rent & bills', 'إيجار وفواتير'), salaries: enAr('Salaries', 'مرتبات'),
    equipment: enAr('Equipment', 'معدات'), other: enAr('Other', 'أخرى'),
  };
  /** An expense type's name: the books' list of types (the form's), else an old type's own name, else «أخرى». #282 F15. */
  const expenseName = (id) => {
    const c = ledger.categoriesOf(store.db).find((x) => x.id === id);
    if (c && c.name) return enAr(c.name.en || c.name.ar, c.name.ar || c.name.en);
    return EXPENSE_NAMES[id] || EXPENSE_NAMES.other;
  };
  /** An amount as the site shows it ("٣٥٠ ج.م." / "EGP 350"). */
  const moneyIn = (n, lang) => {
    const v = Math.round((Number(n) || 0) * 100) / 100;
    try {
      return new Intl.NumberFormat(lang === 'ar' ? 'ar-EG' : 'en-EG', { style: 'currency', currency: 'EGP', minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }).format(v);
    } catch (e) {
      return `${v} EGP`;
    }
  };
  // "1 design" / "3 designs"; Arabic: تصميم واحد، تصميمين، ٣ تصميمات، ١١ تصميم.
  const designsEn = (n) => (n === 1 ? '1 design' : `${n} designs`);
  const arNum = (n) => String(n).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]).replace('.', '٫');
  const designsAr = (n) => (n === 1 ? 'تصميم واحد' : n === 2 ? 'تصميمين' : n >= 3 && n <= 10 ? `${arNum(n)} تصميمات` : `${arNum(n)} تصميم`);
  /** What the change is about, in a few words (the product, coupon, order…), for the owner's list. */
  function approvalAbout(key, req) {
    const b = req.body && !Buffer.isBuffer(req.body) ? req.body : {};
    const p = req.params;
    // (In Arabic the number is kept left to right: "#POD-1001", not "POD-1001#". QA 25 Nov.)
    const orderNo = (id, ar = false) => {
      const o = store.getOrder(id) || (store.findItem(id) || {}).order;
      return o ? (ar ? `\u2066#${o.number}\u2069` : `#${o.number}`) : '';
    };
    // A transfer more than 5% over what is due, waiting for Management: how much, for which order («سجّل دفعة: ٣٥٠ ج.م.
    // للطلب POD-1015»; the order number left to right, with no «#»: the approved redesign, #67 stage 5).
    if (key === 'POST /api/admin/orders/:orderId/payments') {
      const o = store.getOrder(p.orderId);
      const amount = paidAmount(b.amount);
      if (!o || !amount) return enAr('', '');
      return enAr(`${moneyIn(amount, 'en')} for ${o.number}`, `${moneyIn(amount, 'ar')} للطلب \u2066${o.number}\u2069`);
    }
    // The finance panel: who and how much, as the list of approvals shows it.
    if (key === 'POST /api/admin/bills' || key === 'POST /api/admin/supplier-payments' || key === 'POST /api/admin/supplier-returns') {
      const party = finance.partyOf(store.db, String(b.partyId || ''));
      const name = party ? party.name : '';
      if (key === 'POST /api/admin/bills') {
        const c = finance.cleanBill(b, { materials: store.db.materials || [] }).bill;
        const now = c && (b.paidNow === 'all' ? c.total : finance.amountOf(b.paidNow) || 0);
        return c ? enAr(`Bill from ${name}: ${moneyIn(c.total, 'en')}${now ? `, pay ${moneyIn(now, 'en')} now` : ''}`, `فاتورة من ${name}: ${moneyIn(c.total, 'ar')}${now ? `، يدفع ${moneyIn(now, 'ar')} دلوقتي` : ''}`) : enAr('', '');
      }
      const amount = finance.amountOf(b.amount);
      const from = b.placeId ? ` (${placeName(b.placeId, 'en')})` : '';
      const fromAr = b.placeId ? ` (${placeName(b.placeId, 'ar')})` : '';
      return key === 'POST /api/admin/supplier-payments'
        ? enAr(`Pay ${name} ${moneyIn(amount, 'en')}${from}`, `دفعة لـ ${name} ${moneyIn(amount, 'ar')}${fromAr}`)
        : enAr(`Return or discount from ${name}: ${moneyIn(amount, 'en')}`, `مرتجع أو خصم من ${name}: ${moneyIn(amount, 'ar')}`);
    }
    if (key === 'DELETE /api/admin/bills/:id') {
      const bill = (store.db.bills || []).find((x) => x.id === req.params.id && !x.void);
      const party = bill && finance.partyOf(store.db, bill.partyId);
      return bill ? enAr(`Cancel bill ${bill.no || ''} from ${party ? party.name : ''} (${dayWords(bill.date, 'en')}): ${moneyIn(bill.total, 'en')}`, `إلغاء فاتورة ${bill.no || ''} من ${party ? party.name : ''} (${dayWords(bill.date, 'ar')}): ${moneyIn(bill.total, 'ar')}`) : enAr('', '');
    }
    if (key === 'POST /api/admin/cash/moves') {
      const m = finance.cleanCashMove(b, { places: finance.placesOf(store.db) }).move;
      if (!m) return enAr('', '');
      if (m.kind === 'count') { const c = countOf(m); return enAr(cashSaid(c, 'en'), cashSaid(c, 'ar')); }
      return m.kind === 'transfer' ? enAr(`Move ${moneyIn(m.amount, 'en')}: ${placeName(m.from, 'en')} → ${placeName(m.to, 'en')}`, `تحويل ${moneyIn(m.amount, 'ar')}: ${placeName(m.from, 'ar')} ← ${placeName(m.to, 'ar')}`)
        : enAr(`${m.kind === 'deposit' ? 'Deposit' : 'Withdraw'} ${moneyIn(Math.abs(m.amount), 'en')}: ${placeName(m.placeId, 'en')}`, `${m.kind === 'deposit' ? 'إيداع' : 'سحب'} ${moneyIn(Math.abs(m.amount), 'ar')}: ${placeName(m.placeId, 'ar')}`);
    }
    // (A product made from measurements: its code and name; a re-measure says so in words.)
    if (key === 'POST /api/admin/photo-products/from-measurements') {
      const nm = b.name && typeof b.name === 'object' ? b.name : {};
      const id = String(b.id || '');
      return enAr([id, nm.en].filter(Boolean).join(' — ') + ' (from measurements)', [id, nm.ar ? `\u2068${nm.ar}\u2069` : ''].filter(Boolean).join(' — ') + ' (من المقاسات)');
    }
    if (key === 'PUT /api/admin/catalog/:id/drinkware') {
      const n = nameOfProduct(p.id);
      return enAr(`${n.en} (measurements)`, `${n.ar} (المقاسات)`);
    }
    if (key.includes('/catalog')) {
      const n = key === 'POST /api/admin/catalog' ? { en: String(b.id || ''), ar: String(b.id || '') } : nameOfProduct(p.id);
      // (A status names what it does: pause, stop selling, back in the shop.)
      const STATUS_WORDS = { live: enAr('back in the shop', 'يرجع الموقع'), hidden: enAr('pause', 'إيقاف مؤقت'), removed: enAr('stop selling', 'وقف البيع') };
      const fields = Buffer.isBuffer(req.body) ? [] : Object.keys(b).filter((k) => !['id', 'template'].includes(k)).map((k) => (k === 'status' && STATUS_WORDS[b.status]) || CATALOG_FIELD_NAMES[k] || enAr(k, k));
      const list = (lang, comma) => (fields.length ? `(${[...new Set(fields.map((f) => f[lang]))].join(comma)})` : '');
      return enAr([n.en, list('en', ', ')].filter(Boolean).join(' '), [n.ar, list('ar', '، ')].filter(Boolean).join(' '));
    }
    if (key === 'PATCH /api/admin/library') {
      const n = Array.isArray(b.ids) ? b.ids.length : 0;
      const what = b.deleted === true ? enAr('delete', 'مسح') : b.deleted === false ? enAr('bring back', 'رجوع') : b.hidden === true ? enAr('pause', 'إيقاف') : enAr('show', 'إظهار');
      return enAr(`${designsEn(n)}: ${what.en}`, `${designsAr(n)}: ${what.ar}`);
    }
    if (key.includes('/library/uploads')) {
      const batch = readBatch(p.batch);
      const n = batch ? publishPlan(batch, b.items).plan.length : Array.isArray(b.items) ? b.items.length : 0;
      return enAr(designsEn(n), designsAr(n));
    }
    if (key.includes('/library')) {
      const d = p.id && library.all().find((x) => x.id === p.id);
      const nm = d ? d.name : { en: String(b.nameEn || p.id || ''), ar: String(b.nameAr || b.nameEn || p.id || '') };
      const what = key.startsWith('DELETE') ? enAr('', '') : b.deleted === true ? enAr('delete', 'مسح') : b.deleted === false ? enAr('bring back', 'رجوع') : b.hidden === true ? enAr('pause', 'إيقاف') : b.hidden === false ? enAr('show', 'إظهار') : enAr('', '');
      return enAr([nm.en, what.en].filter(Boolean).join(': '), [nm.ar, what.ar].filter(Boolean).join(': '));
    }
    if (key.includes('/coupons')) {
      const c = p.id && (store.db.coupons || []).find((x) => x.id === p.id);
      // (The code as it will be made: capitals, no spaces.)
      const code = b.code ? coupons.normCode(b.code) : String((c && c.code) || '');
      // (Switching a coupon off or on says so.)
      const onOff = key.startsWith('PUT') && c && typeof b.active === 'boolean' && b.active !== (c.active !== false) ? (b.active ? enAr(' (switch on)', ' (تشغيل)') : enAr(' (pause)', ' (إيقاف)')) : enAr('', '');
      // (In Arabic the code keeps its own digits: "2026", not "٢٠٢٦", as the Coupons tab shows it.)
      return enAr(code + onOff.en, (code ? `\u2068${code}\u2069` : '') + onOff.ar);
    }
    // (Each language on its own: its digits, its currency and its words.)
    const expense = (e) => {
      const cat = expenseName(e.category);
      const desc = String(e.description || e.note || '').trim().slice(0, 80);
      return enAr([moneyIn(e.amount, 'en'), cat.en, desc].filter(Boolean).join(' — '), [moneyIn(e.amount, 'ar'), cat.ar, desc ? `\u2068${desc}\u2069` : ''].filter(Boolean).join(' — '));
    };
    // (From the cleaned values, as they will be saved: "0x2710" is 10,000.)
    if (key === 'POST /api/admin/expenses') return expense(accounting.cleanExpense(b, { categories: acct.categoryIds() }).expense || b);
    if (key === 'DELETE /api/admin/expenses/:id') {
      const e = (store.db.expenses || []).find((x) => x.id === p.id);
      return e ? expense(e) : enAr('', '');
    }
    const costText = (v, lang) => {
      const n = accounting.money(v);
      return n === null || v === '' ? (lang === 'ar' ? 'اتمسحت' : 'cleared') : n === undefined ? String(v).slice(0, 20) : moneyIn(n, lang);
    };
    if (key === 'POST /api/admin/items/:itemId/shop-edit/print') {
      const f = store.findItem(p.itemId);
      const name = (l) => (f ? `${l === 'ar' ? `\u2066#${f.order.number}\u2069` : `#${f.order.number}`} · ${(f.item.productName || {})[l] || (f.item.productName || {}).en || ''}` : '');
      const why = typeof b.note === 'string' ? b.note.trim().slice(0, 300) : '';
      return enAr([name('en'), why].filter(Boolean).join(': '), [name('ar'), why].filter(Boolean).join(': '));
    }
    if (key === 'PATCH /api/admin/items/:itemId/cost') {
      // (Which item: an order can have several.)
      const f = store.findItem(p.itemId);
      const prod = f && getProduct(f.item.productId);
      const what = (l) => [orderNo(p.itemId, l === 'ar'), prod ? prod.name[l] : '', f && f.order.items.length > 1 ? `${f.order.items.indexOf(f.item) + 1}/${f.order.items.length}` : ''].filter(Boolean).join(' · ');
      return enAr(`${what('en')} → ${costText(b.actualCost, 'en')}`, `${what('ar')} ← ${costText(b.actualCost, 'ar')}`);
    }
    if (key === 'PATCH /api/admin/orders/:orderId/shipping-cost') return enAr(`${orderNo(p.orderId)} → ${costText(b.actualShipping, 'en')}`, `${orderNo(p.orderId, true)} ← ${costText(b.actualShipping, 'ar')}`);
    if (key === 'PUT /api/admin/accounts/settings') return enAr(`shipping cost ${costText(b.shippingCost, 'en')}`, `تكلفة الشحن ${costText(b.shippingCost, 'ar')}`);
    if (key === 'POST /api/admin/orders/:orderId/cancel') return enAr(`cancel ${orderNo(p.orderId)}: ${String(b.reason || '').slice(0, 120)}`, `إلغاء ${orderNo(p.orderId, true)}: ${String(b.reason || '').slice(0, 120)}`);
    if (key === 'PATCH /api/admin/job-charges/:id') {
      const c = (store.db.jobCharges || []).find((x) => x.id === p.id);
      const h = c && findHouse(c.houseId);
      return enAr(`job ${c && c.orderNo ? `#${c.orderNo}` : ''} at ${h ? h.name : ''}: ${costText(c && c.amount, 'en')} → ${costText(b.amount, 'en')}`, `شغل ${c && c.orderNo ? `\u2066#${c.orderNo}\u2069` : ''} في ${h ? h.name : ''}: ${costText(c && c.amount, 'ar')} ← ${costText(b.amount, 'ar')}`);
    }
    if (key === 'PATCH /api/admin/orders/:orderId/payment') {
      const o = UUID_RE.test(p.orderId) && store.getOrder(p.orderId);
      const due = o && o.payment ? Number(o.payment.amount) || o.total : 0;
      return enAr(`${orderNo(p.orderId)} marked paid (${costText(due, 'en')})`, `${orderNo(p.orderId, true)} اتعلّم مدفوع (${costText(due, 'ar')})`);
    }
    if (key === 'POST /api/admin/orders/:orderId/refunds') return enAr(`refund ${costText(b.amount, 'en')} on ${orderNo(p.orderId)}`, `استرجاع ${costText(b.amount, 'ar')} على ${orderNo(p.orderId, true)}`);
    if (key === 'PUT /api/admin/delivery-prices') return enAr(`delivery ${costText(b.flat, 'en')}, free from ${costText(b.freeOver, 'en')}, express ${costText(b.express, 'en')}`, `التوصيل ${costText(b.flat, 'ar')}، مجاني من ${costText(b.freeOver, 'ar')}، السريع ${costText(b.express, 'ar')}`);
    if (key === 'PUT /api/admin/pricing/:productId') {
      const n = nameOfProduct(p.productId);
      return enAr(`${n.en} (costs)`, `${n.ar} (التكاليف)`);
    }
    return enAr('', '');
  }
  /** The checks a change can fail before it reaches the owner (so the team member hears now, not later). */
  const APPROVAL_CHECKS = {
    // The finance panel (owner's plan, 29 Nov): up to the limit Management set it is saved at once; more waits.
    'POST /api/admin/bills': (req) => {
      const b = req.body || {};
      const { bill, error } = finance.cleanBill(b, { materials: store.db.materials || [] });
      if (error) throw new HttpError(400, error);
      partyFor(b.partyId);
      const now = b.paidNow === 'all' ? bill.total : finance.amountOf(b.paidNow) || 0;
      // (A bill on credit is money owed too: over the limit, with that account's other bills entered today, it waits.
      // Owner, 29 Nov.)
      if (!dateOkFor(req, bill.date) || overPayLimit(bill.total, billedToday(String(b.partyId))) || (now > 0 && overPayLimit(now, paidToday(String(b.partyId))))) return {};
      const r = saveBill(req);
      req.res.locals.summary = enAr(finSaid.bill(r, 'en'), finSaid.bill(r, 'ar'));
      return { answer: r };
    },
    'POST /api/admin/supplier-payments': (req) => {
      const b = req.body || {};
      partyFor(b.partyId);
      const { payment, error } = finance.cleanPayment(b, { places: finance.placesOf(store.db) });
      if (error) throw new HttpError(400, error);
      if (!dateOkFor(req, payment.date) || overPayLimit(payment.amount, paidToday(String(b.partyId)))) return {};
      const r = savePayment(req);
      req.res.locals.summary = enAr(finSaid.pay(r, 'en'), finSaid.pay(r, 'ar'));
      return { answer: r };
    },
    'POST /api/admin/supplier-returns': (req) => {
      const b = req.body || {};
      partyFor(b.partyId);
      const { ret, error } = finance.cleanReturn(b, { materials: store.db.materials || [] });
      if (error) throw new HttpError(400, error);
      if (!dateOkFor(req, ret.date) || overPayLimit(ret.amount, returnedToday(String(b.partyId)))) return {};
      const r = saveReturn(req);
      req.res.locals.summary = enAr(finSaid.ret(r, 'en'), finSaid.ret(r, 'ar'));
      return { answer: r };
    },
    'POST /api/admin/cash/moves': (req) => {
      const { move, error } = finance.cleanCashMove(req.body, { places: finance.placesOf(store.db) });
      if (error) throw new HttpError(400, error);
      // (Moving money between our own places is daily work; taking it out or putting it in over the limit waits.)
      // A count: the first one of a place (its starting amount) is Management's; later ones when the difference is large.
      if (!dateOkFor(req, move.date)) return {};
      if (move.kind === 'count') {
        const c = countOf(move);
        // (Held: the difference Management is shown is the one saved when approved, even if money moved meanwhile.)
        if (c.start || overPayLimit(Math.abs(c.amount), countedToday(move.placeId))) { req.body = { ...req.body, expectDiff: c.amount }; return {}; }
      } else if (move.kind === 'withdraw' && overPayLimit(Math.abs(move.amount), takenToday(move.placeId))) return {};
      else if (move.kind === 'transfer' && move.fee && overPayLimit(move.fee, takenToday(move.from))) return {};
      else if (move.kind === 'deposit' && overPayLimit(move.amount, putToday(move.placeId))) return {};
      const m = saveCashMove(req);
      req.res.locals.summary = enAr(cashSaid(m, 'en'), cashSaid(m, 'ar'));
      return { answer: m };
    },
    // A job's cost at a printing house: what it adds to the house's account is checked against the limit, like a bill
    // (a 0 typed up to 50,000 was saved at once. Security review, 29 Nov).
    'PATCH /api/admin/job-charges/:id': (req) => {
      const { amount, charge } = jobChargeAmount(req);
      if (overPayLimit(amount - (Number(charge.amount) || 0))) return {};
      const out = saveJobCharge(req);
      req.res.locals.summary = jobChargeSaid(out);
      return { answer: out };
    },
    // Marked paid with the status button, nothing typed: paid in advance, the whole amount would enter the books with
    // no place and no check, so a team member's waits for Management (record the transfer instead, which is checked
    // against what is due). Back to not paid (or an order from before 1 Dec 2026 paid on delivery): at once. Review, 29 Nov.
    'PATCH /api/admin/orders/:orderId/payment': (req) => {
      const order = orderFor(req);
      if (payStatusOf(req, order) === 'paid' && isPrepaid(order) && order.payment.status !== 'paid') return {};
      return { answer: setPayStatus(req) };
    },
    // A payment typed by a team member: up to 5% over the amount due it counts at once; more waits for Management,
    // and nothing counts until then (owner, 28 Nov: QA #30).
    'POST /api/admin/orders/:orderId/payments': (req) => {
      const b = req.body || {};
      const amount = paidAmount(b.amount);
      const order = orderFor(req);
      paymentCheck(order, amount, { reopen: b.reopen === true });
      if (overLimit(order, amount)) {
        req.body = { amount, ...(b.reopen === true ? { reopen: true } : {}), ...(typeof b.placeId === 'string' && b.placeId ? { placeId: b.placeId } : {}) };
        return { extra: { overLimit: true } };
      }
      let out;
      let o2;
      store.mutate(() => { const o = store.getOrder(order.id); out = recordPayment(o, amount, req, { reopen: b.reopen === true }); o2 = o; });
      return { answer: { ...out, payment: o2.payment, received: receivedOf(o2) } };
    },
    // (The shop's edit: checked now, so a stale or empty one is refused at once; the design is kept as it is.)
    'POST /api/admin/items/:itemId/shop-edit/print': (req) => {
      shopEditCheck(req);
      const b = req.body || {};
      req.body = { designId: b.designId, baseDesignId: b.baseDesignId, note: noteText(b.note, 1000) };
    },
    'PUT /api/admin/catalog/:id': (req) => {
      const p = getProduct(req.params.id);
      if (!p) throw new HttpError(404, 'unknownProduct');
      const body = req.body && typeof req.body === 'object' ? req.body : {};
      if (body.prices !== undefined) throw new HttpError(403, 'ownerOnly');
      // (A field products don't have is refused now: it would wait, be approved and change nothing, QA 25 Nov.)
      // (Every field a product edit can carry: the top-level ones and those that go with them, e.g. a pause's reason.)
      const known = new Set([...Object.keys(EDIT_FIELDS), ...Object.values(EDIT_FIELDS).flat()]);
      const unknown = Object.keys(body).find((k) => !known.has(k));
      if (unknown) throw new HttpError(400, 'badProductField', { field: unknown });
      const c = catalog.clean(p, staffPrices(p, body), { categories: CATEGORIES.map((x) => x.id), prev: catalogEdits()[p.id] || null });
      if (c.error) throw new HttpError(400, c.error, { field: c.field || '' });
      // (Kept as it will be applied: the owner never approves a number that won't happen.)
      req.body = staffPrices(p, body);
    },
    'POST /api/admin/catalog': (req) => {
      const n = catalog.cleanNew(req.body && typeof req.body === 'object' ? req.body : {}, PRODUCTS);
      if (n.error) throw new HttpError(400, n.error, { field: n.field || '' });
      if (catalogEdits()[n.id]) throw new HttpError(400, 'productIdTaken');
      if (approvalsAll().some((a) => (a.status === 'pending' || a.status === 'failed') && a.action === 'POST /api/admin/catalog' && a.body && a.body.id === n.id)) throw new HttpError(409, 'productIdWaiting');
    },
    'DELETE /api/admin/catalog/:id': (req) => {
      const p = getProduct(req.params.id);
      if (!p) throw new HttpError(404, 'unknownProduct');
      if (!catalog.isBuiltIn(p.id)) throw new HttpError(409, 'productsKept');
    },
    'POST /api/admin/catalog/:id/photos': async (req) => {
      const p = getProduct(req.params.id);
      if (!p) throw new HttpError(404, 'unknownProduct');
      if (((catalogEdits()[p.id] || {}).photos || []).length >= catalog.MAX_PHOTOS) throw new HttpError(400, 'tooManyPhotos', { max: catalog.MAX_PHOTOS });
      // The same picture checks as the upload itself, now; and a small copy the owner sees before approving.
      if (!Buffer.isBuffer(req.body) || req.body.length < 100) throw new HttpError(400, 'badPhoto');
      try {
        const meta = await sharp()(req.body, { limitInputPixels: 80e6 }).metadata();
        if (!['jpeg', 'png', 'webp'].includes(meta.format)) throw new Error('type');
        return { thumb: await sharp()(req.body, { limitInputPixels: 80e6 }).rotate().resize(480, 480, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 72 }).toBuffer() };
      } catch (e) {
        throw new HttpError(400, 'badPhoto');
      }
    },
    'PUT /api/admin/catalog/:id/photos': (req) => { if (!getProduct(req.params.id)) throw new HttpError(404, 'unknownProduct'); },
    'DELETE /api/admin/catalog/:id/photos/:photoId': (req) => {
      if (!getProduct(req.params.id)) throw new HttpError(404, 'unknownProduct');
      if (!((catalogEdits()[req.params.id] || {}).photos || []).some((x) => x.id === req.params.photoId)) throw new HttpError(404, 'notFound');
    },
    'POST /api/admin/library': (req) => {
      const b = req.body || {};
      const id = (String(b.share || '').match(/([A-Za-z0-9_-]{12})\/?(?:[?#].*)?$/) || [])[1];
      if (!readShare(id)) throw new HttpError(400, 'shareNotFound');
      const nameEn = String(b.nameEn || '').trim();
      if (!String(b.nameAr || '').trim() && !nameEn) throw new HttpError(400, 'fieldRequired', { field: { en: 'Name', ar: 'الاسم' } });
      if (!nameEn) throw new HttpError(400, 'libNameEnMissing');
      if (ARABIC_LETTERS.test(nameEn)) throw new HttpError(400, 'libNameEnArabic');
    },
    'PATCH /api/admin/library': (req) => {
      const b = req.body || {};
      if (!Array.isArray(b.ids) || !b.ids.length || b.ids.length > 2000) throw new HttpError(400, 'badProductField', { field: 'ids' });
      libraryFlags(b);
      // (Only designs that exist, each once: "2000 designs" for one design, or nothing at all, never waits.)
      const known = new Set(library.all().map((d) => d.id));
      const ids = [...new Set(b.ids.map(String))].filter((id) => known.has(id));
      if (!ids.length) throw new HttpError(404, 'notFound');
      req.body = { ...b, ids };
    },
    'PATCH /api/admin/library/:id': (req) => {
      if (!library.all().some((d) => d.id === req.params.id)) throw new HttpError(404, 'notFound');
      const b = req.body || {};
      if (!(b.deleted === undefined && b.hidden !== undefined && typeof b.hidden !== 'boolean')) libraryFlags(b);
    },
    'DELETE /api/admin/library/:id': (req) => { if (!library.all().some((d) => d.id === req.params.id)) throw new HttpError(404, 'notFound'); },
    'POST /api/admin/library/uploads/:batch/publish': (req) => {
      const b = readBatch(req.params.batch);
      if (!b) throw new HttpError(404, 'uploadGone');
      if (b.status && b.status !== 'ready') throw new HttpError(409, 'uploadNotReady');
      // The items that can't be published are named now; with none left, there's nothing to approve.
      const { plan, skipped } = publishPlan(b, (req.body || {}).items);
      if (!plan.length) return { answer: { published: [], skipped } };
      return { extra: { skipped } };
    },
    'POST /api/admin/coupons': (req) => {
      const { coupon, error } = coupons.cleanCoupon(req.body, { products: PRODUCTS, categories: CATEGORIES });
      if (error) throw new HttpError(400, error);
      couponClash(store.db.coupons || [], coupon.code);
      // (A second request for a code already waiting would only fail when approved.)
      if (approvalsAll().some((a) => (a.status === 'pending' || a.status === 'failed') && a.action === 'POST /api/admin/coupons' && a.body && looseCode(coupons.normCode(a.body.code)) === looseCode(coupon.code))) throw new HttpError(409, 'couponWaiting');
    },
    'PUT /api/admin/coupons/:id': (req) => {
      const cur = (store.db.coupons || []).find((c) => c.id === req.params.id);
      if (!cur) throw new HttpError(404, 'couponGone');
      // (Only the changed fields come: checked as they'd be merged onto the coupon. See saveCoupon.)
      const { coupon, error } = coupons.cleanCoupon({ ...cur, ...(req.body && typeof req.body === 'object' ? req.body : {}) }, { products: PRODUCTS, categories: CATEGORIES, saved: cur });
      if (error) throw new HttpError(400, error);
      couponClash(store.db.coupons || [], coupon.code, { id: req.params.id, was: cur.code });
      // (Only the fields a coupon is made of: its id, dates and counts are the shop's own.)
      const own = ['code', 'type', 'value', 'minOrder', 'maxDiscount', 'maxUses', 'perCustomer', 'startsOn', 'endsOn', 'active', 'auto', 'products', 'categories', 'note'];
      req.body = Object.fromEntries(Object.entries(req.body || {}).filter(([k]) => own.includes(k)));
      // (A code already waiting in another request: one at a time.)
      if (approvalsAll().some((a) => (a.status === 'pending' || a.status === 'failed') && /^(POST|PUT) \/api\/admin\/coupons/.test(a.action) && a.body && coupons.normCode(a.body.code) === coupon.code && !a.path.endsWith(`/${req.params.id}`))) throw new HttpError(409, 'couponWaiting');
    },
    'DELETE /api/admin/coupons/:id': (req) => { if (!(store.db.coupons || []).some((c) => c.id === req.params.id)) throw new HttpError(404, 'couponGone'); },
    'PUT /api/admin/pricing/:productId': (req) => {
      const product = getProduct(req.params.productId);
      if (!product) throw new HttpError(404, 'unknownProduct');
      const b = req.body || {};
      // Costs only: without them there is nothing to approve, and a selling price is the owners' (refused now).
      if (!b.costs || typeof b.costs !== 'object' || Array.isArray(b.costs)) throw new HttpError(400, 'nothingToApprove');
      // (The screen sends the prices as they are shown: only a different one is a change of price.)
      const same = (v, cur) => v === undefined || v === null || v === '' || accounting.money(v) === cur;
      const extraNow = product.extraSidePrice != null ? product.extraSidePrice : EXTRA_SIDE_PRICE;
      const sizesSame = !b.sizes || typeof b.sizes !== 'object' || product.sizes.every((sz) => same(b.sizes[sz.id], sz.surcharge || 0));
      if (!same(b.basePrice, product.basePrice) || !same(b.extraSidePrice, extraNow) || !sizesSame) throw new HttpError(403, 'ownerOnly');
      const co = accounting.cleanCosts(product, b.costs);
      if (co.error) throw new HttpError(400, co.error);
      // What waits for the owner is the costs alone (the prices shown on the screen are never part of it), and only
      // the boxes changed: two requests for one product approved in turn don't undo each other. QA 25 Nov.
      const raw = (store.db.costs || {})[product.id] || {};
      const num = (v, min) => accounting.money(v, min === undefined ? undefined : { min }) || 0;
      const changed = {};
      for (const k of ['blank', 'printFirst', 'printExtra', 'embroidery', 'other']) if (b.costs[k] !== undefined && num(b.costs[k]) !== num(raw[k])) changed[k] = b.costs[k];
      const sz = {};
      for (const z of product.sizes) {
        const v = b.costs.sizes && typeof b.costs.sizes === 'object' ? b.costs.sizes[z.id] : undefined;
        if (v !== undefined && num(v, -1e6) !== num((raw.sizes || {})[z.id], -1e6)) sz[z.id] = v;
      }
      if (Object.keys(sz).length) changed.sizes = sz;
      if (!Object.keys(changed).length) throw new HttpError(400, 'nothingToApprove');
      req.body = { costs: changed };
    },
    'PUT /api/admin/accounts/settings': (req) => {
      const ship = accounting.money((req.body || {}).shippingCost);
      if (ship === undefined || ship === null) throw new HttpError(400, 'badCost');
    },
    'POST /api/admin/orders/:orderId/cancel': (req) => cancelCheck(orderFor(req), req.body || {}),
    // (Its place checked now, too: an unusable one failed only when Management approved it. Review, 29 Nov.)
    'POST /api/admin/orders/:orderId/refunds': (req) => { refundCheck(orderFor(req), req.body || {}); placeChosen((req.body || {}).placeId); },
    'PUT /api/admin/delivery-prices': (req) => {
      const { error, field } = cleanDeliveryPrices(req.body);
      if (error) throw new HttpError(400, error, { field });
    },
    'PATCH /api/admin/items/:itemId/cost': (req) => {
      if (!hasKey(req.body, 'actualCost') || accounting.money(req.body.actualCost) === undefined) throw new HttpError(400, 'badCost');
      if (!store.findItem(req.params.itemId)) throw new HttpError(404, 'itemNotFound');
    },
    'PATCH /api/admin/orders/:orderId/shipping-cost': (req) => {
      if (!hasKey(req.body, 'actualShipping') || accounting.money(req.body.actualShipping) === undefined) throw new HttpError(400, 'badCost');
      if (!store.getOrder(req.params.orderId)) throw new HttpError(404, 'notFound');
    },
    'POST /api/admin/expenses': (req) => {
      const { error } = accounting.cleanExpense(req.body || {}, { categories: acct.categoryIds() });
      if (error) throw new HttpError(400, error);
    },
    'DELETE /api/admin/expenses/:id': (req) => { if (!(store.db.expenses || []).some((e) => e.id === req.params.id && !e.void /* acct: */)) throw new HttpError(404, 'notFound'); },
  };
  Object.assign(APPROVAL_CHECKS, photoProducts.approvalChecks);
  const readBody = (req, res, route) => new Promise((resolve, reject) => {
    // (The route's own size limit: a request kept for approval is never one it would refuse.)
    const parse = route.raw ? express.raw({ type: () => true, limit: route.raw }) : express.json({ limit: route.limit || '100kb' });
    parse(req, res, (err) => (err ? reject(err) : resolve()));
  });
  /** A change kept for an owner: 202 { pending: true, approval } (nothing changes until it's approved). */
  async function holdForApproval(req, res, key, route) {
    await readBody(req, res, route);
    // (Nothing nested deeper than any real change: such a body can't be kept or saved safely.)
    // (Walked without recursion: every value, at most 50,000 of them, none deeper than 20.)
    const tooDeep = (root) => {
      const stack = [[root, 0]];
      let seen = 0;
      while (stack.length) {
        const [v, d] = stack.pop();
        if (++seen > 50000 || d > 20) return true;
        if (v && typeof v === 'object') for (const x of Object.values(v)) stack.push([x, d + 1]);
      }
      return false;
    };
    if (!Buffer.isBuffer(req.body) && tooDeep(req.body)) throw new HttpError(400, 'badRequest');
    // (A change with nothing in it is refused: an empty edit would only fill the owner's list.)
    if (req.method !== 'DELETE' && !Buffer.isBuffer(req.body) && (!req.body || typeof req.body !== 'object' || Array.isArray(req.body) || !Object.keys(req.body).length)) throw new HttpError(400, 'nothingToApprove');
    // (Keys that only trick JavaScript objects are never kept: what's approved is what the owner was shown.)
    const clean = (v, d = 0) => (d > 24 || !v || typeof v !== 'object' || Buffer.isBuffer(v) ? v : Array.isArray(v) ? v.map((x) => clean(x, d + 1))
      : Object.fromEntries(Object.entries(v).filter(([k]) => !['__proto__', 'constructor', 'prototype'].includes(k)).map(([k, x]) => [k, clean(x, d + 1)])));
    if (!Buffer.isBuffer(req.body)) req.body = clean(req.body);
    const checked = (APPROVAL_CHECKS[key] && await APPROVAL_CHECKS[key](req)) || {};
    if (checked.answer) return res.json(checked.answer);
    // One person's waiting changes are limited (50, of which 20 pictures), so nobody can fill the list for everyone.
    const mineOpen = approvalsAll().filter((x) => (x.status === 'pending' || x.status === 'failed') && x.by && x.by.id === req.adminWho.id);
    if (mineOpen.length >= 50 || (Buffer.isBuffer(req.body) && mineOpen.filter((x) => x.file).length >= 20)) throw new HttpError(429, 'tooManyMine');
    const w = req.adminWho;
    const raw = Buffer.isBuffer(req.body);
    // (The same change pressed again while it waits isn't a second request: the waiting one is answered.)
    const sameHash = crypto.createHash('sha256').update(raw ? req.body : JSON.stringify(req.body === undefined ? null : req.body)).digest('hex');
    const waitingSame = mineOpen.find((x) => x.status === 'pending' && x.action === key && x.path === req.originalUrl.slice(0, 500)
      && (x.sameHash ? x.sameHash === sameHash : (!raw && !x.file && !x.bodyFile && JSON.stringify(x.body === undefined ? null : x.body) === JSON.stringify(req.body === undefined ? null : req.body))));
    if (waitingSame) {
      res.locals.approvalId = waitingSame.id;
      res.locals.summary = waitingSame.summary;
      return res.status(202).json({ pending: true, already: true, approval: { ...approvalRow(waitingSame), already: true }, ...(checked.extra || {}) });
    }
    const id = crypto.randomBytes(8).toString('hex');
    const about = checked.about || approvalAbout(key, req); // acct: #198 the books' cards in words
    const label = route.label || enAr(key, key);
    const a = {
      id, at: new Date().toISOString(), status: 'pending',
      by: { id: w.id, name: w.shown || w.name, username: w.name }, roles: w.roles,
      action: key, label, summary: { en: [label.en, about.en].filter(Boolean).join(': '), ar: [label.ar, about.ar].filter(Boolean).join(': ') },
      method: req.method, path: req.originalUrl.slice(0, 500), contentType: String(req.get('content-type') || '').slice(0, 100),
      lang: langOf(req), sameHash,
      ...(moneyNow(key, req.originalUrl) !== undefined ? { before: moneyNow(key, req.originalUrl) } : {}),
      ...(raw ? { file: `${id}.bin`, bytes: req.body.length } : { body: req.body === undefined ? null : req.body }),
      ...(Array.isArray(checked.changes) ? { shownChanges: checked.changes } : {}), // acct: #198
    };
    // (A big change waits in its own file: the shop's data file stays small, so every save stays quick.)
    const text = raw ? '' : JSON.stringify(a.body);
    if (!raw && text.length > 16 * 1024) {
      fs.mkdirSync(approvalDir, { recursive: true });
      fs.writeFileSync(path.join(approvalDir, `${id}.json`), text);
      a.bodyFile = `${id}.json`;
      a.bytes = text.length;
      delete a.body;
    }
    if (raw) {
      fs.mkdirSync(approvalDir, { recursive: true });
      fs.writeFileSync(path.join(approvalDir, a.file), req.body);
      if (checked.thumb) {
        fs.writeFileSync(path.join(approvalDir, `${id}.thumb.webp`), checked.thumb);
        a.thumb = `${id}.thumb.webp`;
      }
    }
    store.mutate((db) => {
      db.approvals ||= [];
      if (db.approvals.filter((x) => x.status === 'pending').length >= 500) throw new HttpError(429, 'tooManyApprovals');
      db.approvals.push(a);
      // Decided ones: the latest 300 are kept.
      const done = db.approvals.filter((x) => !['pending', 'applying', 'failed'].includes(x.status));
      if (done.length > 300) {
        const old = done.slice(0, done.length - 300);
        const drop = new Set(old.map((x) => x.id));
        db.approvals = db.approvals.filter((x) => !drop.has(x.id));
        for (const x of old) for (const f of [x.file, x.thumb, x.bodyFile]) if (f) fs.rmSync(path.join(approvalDir, f), { force: true });
      }
    });
    res.locals.approvalId = id;
    res.locals.summary = a.summary;
    res.status(202).json({ pending: true, approval: approvalRow(a), ...(checked.extra || {}) });
  }
  let replayServer = null;
  const findApproval = (id) => approvalsAll().find((x) => x.id === id);
  // A change that was being applied when the app stopped (5 minutes on) can be approved again.
  // (A change being applied waits at most 2 minutes, the run's own time limit.)
  const openForDecision = (a) => a.status === 'pending' || a.status === 'failed' || (a.status === 'applying' && Date.now() - Date.parse(a.applyingAt || 0) > 2 * 60e3);
  /** Who decided a request (or is applying it right now: two copies of the dashboard approving at the same moment
   *  named "—". Tester 1, 26 Nov). */
  const deciderName = (x, req) => {
    const by = x.decidedBy || (x.status === 'applying' ? x.applyingBy : null);
    if (by && by.id === 'owner') return langOf(req) === 'ar' ? 'الإدارة (دخول الطوارئ)' : 'Management (emergency login)';
    return (by && by.name) || '—';
  };
  app.get('/api/admin/approvals', adminGate, (req, res) => {
    const w = req.adminWho;
    const status = typeof req.query.status === 'string' ? req.query.status : 'pending';
    const isOpen = (a) => a.status === 'pending' || a.status === 'failed' || a.status === 'applying';
    const mine = approvalsAll().filter((a) => w.perms.has('approvals') || (a.by && a.by.id === w.id));
    // (Those still to decide always; of the decided ones the latest 300.)
    const keep = new Set([...mine.filter(isOpen), ...mine.filter((a) => !isOpen(a)).slice(-300)]);
    const list = mine.filter((a) => keep.has(a))
      // ("pending": everything still to decide, including changes that failed when approved.)
      .filter((a) => status === 'all' || a.status === status || (status === 'pending' && (a.status === 'failed' || a.status === 'applying')))
      .reverse();
    res.json({ approvals: list.map(approvalRow) });
  });
  app.post('/api/admin/approvals/:id/approve', adminGate, express.json({ limit: '4kb' }), asyncRoute(async (req, res) => {
    const w = req.adminWho;
    const note = typeof (req.body || {}).note === 'string' ? req.body.note.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 500) : '';
    const a = store.mutate((db) => {
      const x = (db.approvals || []).find((y) => y.id === req.params.id);
      if (!x) throw new HttpError(404, 'notFound');
      // (Named on the activity line even when someone decided it first.)
      res.locals.approvalId = x.id;
      res.locals.summary = x.summary;
      // (Withdrawn by the person who asked, or cancelled when they were switched off: said so, not "decided by them".)
      if (x.status === 'cancelled') throw new HttpError(409, 'approvalWithdrawn');
      if (!openForDecision(x)) throw new HttpError(409, 'approvalDecidedBy', { name: deciderName(x, req) });
      x.status = 'applying';
      x.applyingAt = new Date().toISOString();
      x.applyingBy = { id: w.id, name: w.shown || w.name };
      return { ...x };
    });
    res.locals.approvalId = a.id;
    res.locals.summary = a.summary;
    // The person as they are now: still on, and still with the role the change needs (their current roles run it).
    const person = staffAll().find((u) => u.id === a.by.id);
    const nowRoles = person ? roles.rolesOf(person) : [];
    const need = (roles.ROUTES[a.action] || {}).perm;
    if (!person || person.active === false || (need && !roles.permsOf(nowRoles, roles.permCtx(store.db, person)).has(need))) { // wh:
      const done = store.mutate((db) => {
        const x = (db.approvals || []).find((y) => y.id === a.id);
        x.status = 'failed';
        x.error = { en: format('approvalPersonGone', {}, 'en'), ar: format('approvalPersonGone', {}, 'ar') };
        delete x.applyingAt;
        delete x.applyingBy;
        return x;
      });
      res.locals.outcome = 'failed';
      return res.json({ approval: approvalRow(done), result: null });
    }
    let out;
    approvalRuns.set(a.id, { who: { id: a.by.id, name: a.by.username, shown: a.by.name, roles: nowRoles, role: roles.mainRole(nowRoles) }, by: w.emergency ? '' : w.shown || w.name, byEmergency: Boolean(w.emergency) });
    try {
      let body = null;
      if (a.file) body = fs.readFileSync(path.join(approvalDir, a.file));
      else if (a.bodyFile) body = fs.readFileSync(path.join(approvalDir, a.bodyFile));
      else if (a.body !== null && a.body !== undefined) body = Buffer.from(JSON.stringify(a.body));
      replayServer ||= require('http').createServer(app);
      out = await roles.replay(replayServer, {
        method: a.method, url: a.path,
        headers: {
          ...(body ? { 'content-type': a.contentType || 'application/json' } : {}),
          'accept-language': a.lang === 'ar' ? 'ar' : 'en',
          'x-approval-replay': `${replayKey}.${a.id}`,
        },
        body,
      });
    } catch (e) {
      out = { status: 500, body: Buffer.from(JSON.stringify({ error: e.message })) };
    } finally {
      approvalRuns.delete(a.id);
    }
    let result = null;
    try { result = JSON.parse(out.body.toString('utf8')); } catch (e) { result = null; }
    let ok = out.status >= 200 && out.status < 300;
    // A zip publish that published nothing (already published, gone from the upload) didn't happen; part of it says so.
    let detail = null;
    if (ok && a.action === 'POST /api/admin/library/uploads/:batch/publish' && result && Array.isArray(result.published)) {
      const done = result.published.length;
      const left = Array.isArray(result.skipped) ? result.skipped.length : 0;
      if (!done) {
        ok = false;
        const why = Array.isArray(result.skipped) && result.skipped.length ? result.skipped[0].code : '';
        result.errorText = why === 'pickProducts'
          ? { en: 'Nothing was published: the products picked for these designs are no longer in the shop.', ar: 'متنشرش حاجة: المنتجات اللي اتختارت للتصميمات دي مبقتش في الموقع.' }
          : why ? { en: 'Nothing was published: check the designs\' names and products in the upload.', ar: 'متنشرش حاجة: راجع أسامي التصميمات ومنتجاتها في الرفع.' }
            : { en: 'Nothing was published: these designs were already published or are no longer in the upload.', ar: 'متنشرش حاجة: التصميمات دي اتنشرت قبل كده أو مبقتش في الرفع.' };
      } else if (left) {
        detail = { en: `${done} published, ${left} not (check their names and products in the upload).`, ar: `اتنشر ${done}، و${left} لأ (راجع أساميهم ومنتجاتهم في الرفع).` };
      }
    }
    const done = store.mutate((db) => {
      const x = (db.approvals || []).find((y) => y.id === a.id);
      x.status = ok ? 'approved' : 'failed';
      x.decidedBy = { id: w.id, name: w.shown || w.name };
      x.decidedAt = new Date().toISOString();
      delete x.applyingAt;
      delete x.applyingBy;
      if (note) x.note = note;
      if (ok) delete x.error;
      else x.error = result && result.errorText ? { en: String(result.errorText.en).slice(0, 300), ar: String(result.errorText.ar).slice(0, 300) } : String((result && result.error) || `HTTP ${out.status}`).slice(0, 300);
      if (detail) x.detail = detail;
      return x;
    });
    if (ok) for (const f of [a.file, a.thumb, a.bodyFile]) if (f) fs.rmSync(path.join(approvalDir, f), { force: true });
    if (!ok) res.locals.outcome = 'failed';
    res.json({ approval: approvalRow(done), result });
  }));
  const closeApproval = (req, status) => {
    const w = req.adminWho;
    const note = typeof (req.body || {}).note === 'string' ? req.body.note.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 500) : '';
    const a = store.mutate((db) => {
      const x = (db.approvals || []).find((y) => y.id === req.params.id);
      if (!x) throw new HttpError(404, 'notFound');
      // (The activity line says which change was refused or withdrawn, as an approval's does. QA 25 Nov.)
      req.res.locals.approvalId = x.id;
      if (x.summary && typeof x.summary === 'object') {
        const verb = status === 'rejected' ? enAr('Refused a change', 'رفض تعديل') : enAr('Withdrew a change', 'سحب تعديل');
        req.res.locals.summary = enAr(`${verb.en}: ${x.summary.en || x.summary.ar || ''}`, `${verb.ar}: ${x.summary.ar || x.summary.en || ''}`);
      }
      // (A team member withdraws only their own; an owner any.)
      if (status === 'cancelled' && !(x.by && x.by.id === w.id) && !w.perms.has('approvals')) throw new HttpError(403, 'noPermission');
      // (Withdrawn by the person who asked, or cancelled when they were switched off: said so, not "decided by them".)
      if (x.status === 'cancelled') throw new HttpError(409, 'approvalWithdrawn');
      if (!openForDecision(x)) throw new HttpError(409, 'approvalDecidedBy', { name: deciderName(x, req) });
      x.status = status;
      x.decidedBy = { id: w.id, name: w.shown || w.name };
      x.decidedAt = new Date().toISOString();
      delete x.applyingAt;
      delete x.applyingBy;
      if (note) x.note = note;
      return x;
    });
    for (const f of [a.file, a.thumb, a.bodyFile]) if (f) fs.rmSync(path.join(approvalDir, f), { force: true });
    return a;
  };
  app.post('/api/admin/approvals/:id/reject', adminGate, express.json({ limit: '4kb' }), (req, res) => {
    res.json({ approval: approvalRow(closeApproval(req, 'rejected')) });
  });
  app.delete('/api/admin/approvals/:id', adminGate, (req, res) => {
    // (Withdrawn by the person who asked: "cancelled", as the screens show it.)
    res.json({ approval: approvalRow(closeApproval(req, 'cancelled')) });
  });
  // ---------- Activity log: who changed what (owners see everyone; the team their own) ----------
  app.get('/api/admin/activity', adminGate, (req, res) => {
    const w = req.adminWho;
    const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null);
    const who = w.perms.has('activity.all') ? (typeof req.query.who === 'string' && req.query.who ? req.query.who.slice(0, 40) : null) : w.id;
    const limit = Math.min(500, Math.max(1, parseInt(req.query.limit, 10) || 200));
    // before=<at>|<id>: the page after the last line shown ("Show older"); more: older lines are there.
    const cursor = /^([0-9T:.Z-]{10,30})\|([0-9a-f]{1,24})$/.exec(String(req.query.before || ''));
    const found = activity.list({ who, from: day(req.query.from), to: day(req.query.to), limit: limit + 1, before: cursor ? { at: cursor[1], id: cursor[2] } : null });
    const more = found.length > limit;
    // (who: { id, name } for the screen; older lines without a summary read as what they did.)
    const entries = found.slice(0, limit)
      .map((e) => {
        // (The username too: two people can share a name.)
        const u = staffAll().find((x) => x.id === e.whoId);
        return { ...e, who: { id: e.whoId, name: e.who, ...(u ? { username: u.username } : {}) }, summary: e.summary || e.label || null };
      });
    const last = entries[entries.length - 1];
    res.json({ entries, more, ...(more && last ? { next: `${last.at}|${last.id}` } : {}) });
  });

  // ---------- «بلّغ الفريق التقني» (#385, #386): a team member's report to the tech team ----------
  // Every login sends and reads its own (the emergency login's show as «الإدارة (دخول الطوارئ)»); Management reads them
  // all and writes nothing (answer 78 A); the tech team reads and answers with its private key (TECH_REPORTS_KEY, kept
  // in the chats' cloud settings, never in the code). Pictures are kept as JPEGs without their metadata; they and the
  // saved actions and errors go 90 days after the last answer or the fix (answer 77 A), the words stay.
  const reportsDir = path.join(dataDir, 'team-reports');
  const reportPic = (no, n) => path.join(reportsDir, `${Number(no)}-${Number(n)}.jpg`);
  const reportByNo = (no) => (store.db.teamReports || []).find((r) => r.no === Number(no));
  const mineOf = (who) => (r) => r.whoId === who.id && Boolean(r.emergency) === Boolean(who.emergency);
  const reportMine = (req) => {
    const r = reportByNo(req.params.no);
    if (!r || !mineOf(req.adminWho)(r)) throw new HttpError(404, 'notFound');
    return r;
  };
  app.post('/api/admin/reports', adminGate, express.json({ limit: '64kb' }), (req, res) => {
    const who = req.adminWho;
    const c = teamReports.clean(req.body);
    if (c.error) throw new HttpError(400, c.error);
    if (limiter.hit(`teamReport:${who.emergency ? 'emergency' : who.id}`, [{ max: teamReports.LIMITS.perWindow, ms: teamReports.LIMITS.windowMin * 60e3 }])) throw new HttpError(429, 'reportMany');
    const d = teamReports.deviceOf(req.get('user-agent'));
    // (The person's last actions, as names only: build must 2.)
    const actions = teamReports.actionsFrom(activity.list({ who: who.id, limit: 120 }).filter((e) => Boolean(e.emergency) === Boolean(who.emergency)));
    const now = new Date().toISOString();
    const r = store.mutate((db) => {
      db.teamReports ||= [];
      db.teamReportNo = Math.max(Number(db.teamReportNo) || 0, ...db.teamReports.map((x) => x.no)) + 1;
      const rec = {
        no: db.teamReportNo, id: crypto.randomBytes(6).toString('hex'), at: now, whoId: who.id, who: who.emergency ? null : who.shown || who.name,
        roles: who.roles || [], ...(who.emergency ? { emergency: true } : {}), ...d, ...c.report, version: assetVersion,
        actions, pics: [], status: 'received', live: false, answers: [], changedAt: null, seenAt: now,
      };
      db.teamReports.push(rec);
      return rec;
    });
    res.locals.summary = enAr(`Sent report ${r.no} to the tech team`, `بعت بلاغ ${r.no} للفريق التقني`);
    // (Rule 17: only when it stops work; one line, the number and who, no details.)
    if (r.stop) {
      const role = (r.roles || []).map((x) => roles.ROLE_NAMES && roles.ROLE_NAMES[x] ? roles.ROLE_NAMES[x][notify.status().adminLang === 'en' ? 'en' : 'ar'] : x).join('، ');
      const shown = r.emergency ? (notify.status().adminLang === 'en' ? 'Management (emergency sign-in)' : 'الإدارة (دخول الطوارئ)') : r.who;
      notify.teamReportStop({ no: r.no, who: shown, role: r.emergency ? '' : role }, { origin: linkBase(req) }).catch((e) => console.warn('[reports] alert failed:', e.message));
    }
    res.status(201).json({ no: r.no, pics: r.picsWanted, whatsapp: Boolean(r.stop) });
  });
  app.put('/api/admin/reports/:no/pics/:n', adminGate, express.raw({ type: () => true, limit: `${teamReports.LIMITS.picMb + 1}mb` }), async (req, res, next) => {
    try {
      const r = reportMine(req);
      const n = Number(req.params.n);
      if (!Number.isInteger(n) || n < 1 || n > r.picsWanted) throw new HttpError(400, 'reportPics');
      // (Pictures go with their report: within an hour of sending it.)
      if (Date.now() - Date.parse(r.at) > 3600e3) throw new HttpError(409, 'reportLate');
      const buf = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (buf.length > teamReports.LIMITS.picMb * 2 ** 20) throw new HttpError(413, 'reportBig', { n, mb: teamReports.LIMITS.picMb });
      let out;
      try {
        out = await sharp()(buf, { limitInputPixels: 80e6 }).rotate().resize(2400, 2400, { fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 82, mozjpeg: true }).toBuffer({ resolveWithObject: true });
      } catch (e) {
        throw new HttpError(400, 'reportType', { n });
      }
      fs.mkdirSync(reportsDir, { recursive: true });
      fs.writeFileSync(reportPic(r.no, n), out.data);
      store.mutate(() => {
        const cur = reportByNo(r.no);
        cur.pics = (cur.pics || []).filter((p) => p.n !== n).concat({ n, w: out.info.width, h: out.info.height }).sort((a, b) => a.n - b.n);
      });
      res.json({ ok: true, n });
    } catch (e) { next(e); }
  });
  app.get('/api/admin/reports/mine', adminGate, (req, res) => {
    const list = (store.db.teamReports || []).filter(mineOf(req.adminWho)).sort(teamReports.mineOrder).map(teamReports.row);
    res.json({ reports: list, news: list.filter((x) => x.news).length });
  });
  app.get('/api/admin/reports/mine/:no', adminGate, (req, res) => {
    res.json({ report: teamReports.card(reportMine(req)) });
  });
  app.post('/api/admin/reports/mine/:no/seen', adminGate, (req, res) => {
    const r = reportMine(req);
    store.mutate(() => { reportByNo(r.no).seenAt = new Date().toISOString(); });
    res.json({ ok: true });
  });
  app.get('/api/admin/reports/pics/:no/:n', adminGate, (req, res) => {
    const r = reportByNo(req.params.no);
    const who = req.adminWho;
    if (!r || !(mineOf(who)(r) || who.role === 'owner') || r.purgedAt) throw new HttpError(404, 'notFound');
    const f = reportPic(r.no, req.params.n);
    if (!(r.pics || []).some((p) => p.n === Number(req.params.n)) || !fs.existsSync(f)) throw new HttpError(404, 'notFound');
    res.type('jpg').sendFile(f);
  });
  app.get('/api/admin/reports', adminGate, (req, res) => {
    const all = (store.db.teamReports || []).slice().sort(teamReports.allOrder);
    const people = [...new Map(all.map((r) => [`${r.emergency ? 'e' : 'u'}:${r.whoId}`, { id: `${r.emergency ? 'e' : 'u'}:${r.whoId}`, who: r.who, emergency: Boolean(r.emergency), roles: r.roles || [] }])).values()];
    res.json({ reports: all.map(teamReports.row), people, open: all.filter((r) => teamReports.OPEN.has(r.status)).length, stop: all.filter(teamReports.stopping).length });
  });
  app.get('/api/admin/reports/all/:no', adminGate, (req, res) => {
    const r = reportByNo(req.params.no);
    if (!r) throw new HttpError(404, 'notFound');
    res.json({ report: teamReports.card(r, { full: true }) });
  });
  // The tech team's side (#385: read in the hourly check, answered here): its key in the x-tech-key header.
  const techGate = (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const key = String(techReportsKey || '');
    if (key.length < 24) throw new HttpError(404, 'notFound');
    if (!sameText(String(req.get('x-tech-key') || ''), key)) throw new HttpError(403, 'noPermission');
    next();
  };
  app.get('/api/tech/reports', techGate, (req, res) => {
    const since = String(req.query.since || '');
    const all = (store.db.teamReports || []).filter((r) => !since || r.at > since || (r.changedAt && r.changedAt > since));
    res.json({ reports: all.map((r) => ({ ...teamReports.card(r, { full: true }), picUrls: (r.purgedAt ? [] : r.pics || []).map((p) => `/api/tech/reports/${r.no}/pics/${p.n}`) })) });
  });
  app.get('/api/tech/reports/:no/pics/:n', techGate, (req, res) => {
    const r = reportByNo(req.params.no);
    const f = r && reportPic(r.no, req.params.n);
    if (!r || r.purgedAt || !fs.existsSync(f)) throw new HttpError(404, 'notFound');
    res.type('jpg').sendFile(f);
  });
  app.post('/api/tech/reports/:no/answer', techGate, express.json({ limit: '16kb' }), (req, res) => {
    const c = teamReports.cleanAnswer(req.body);
    if (c.error) throw new HttpError(400, c.error);
    const out = store.mutate(() => {
      const r = reportByNo(req.params.no);
      if (!r) throw new HttpError(404, 'notFound');
      const now = new Date().toISOString();
      if (c.change.text) r.answers = [...(r.answers || []), { id: crypto.randomBytes(5).toString('hex'), at: now, who: 'tech', text: c.change.text }];
      const status = c.change.status || (c.change.text && teamReports.OPEN.has(r.status) ? 'answered' : null);
      if (status) {
        r.status = status;
        if (status === 'fixed') r.fixedAt = now;
      }
      if (c.change.live != null) r.live = c.change.live;
      // (A new answer or status is news for the person; "looking" too: rule 22.)
      r.changedAt = now;
      return teamReports.card(r, { full: true });
    });
    res.json({ report: out });
  });
  /**
   * Answer 77 A: the pictures and the saved actions and errors of a report go 90 days after the later of its last answer
   * and its fix (a new answer moves the day); its words and the answers stay. Run at start and every 6 hours.
   */
  function purgeReports(now = Date.now()) {
    const due = (store.db.teamReports || []).filter((r) => !r.purgedAt && teamReports.deleteOn(r) && Date.parse(teamReports.deleteOn(r)) <= now);
    if (!due.length) return 0;
    for (const r of due) for (const p of r.pics || []) fs.rmSync(reportPic(r.no, p.n), { force: true });
    store.mutate(() => {
      for (const d of due) {
        const r = reportByNo(d.no);
        if (!r) continue;
        r.purgedAt = new Date(now).toISOString();
        r.actions = [];
        r.errors = [];
      }
    });
    return due.length;
  }
  app.locals.purgeReports = purgeReports;
  if (cleanupEvery > 0) {
    setImmediate(() => { try { purgeReports(); } catch (e) { console.warn('[reports] clean-up failed:', e.message); } });
    const t = setInterval(() => { try { purgeReports(); } catch (e) { console.warn('[reports] clean-up failed:', e.message); } }, 6 * 3600e3);
    if (t.unref) t.unref();
  }

  // ---------- Backups (owners): the whole data folder as one file, made in the background ----------
  const backups = new Backups(dataDir);
  app.get('/api/admin/backups', adminGate, (req, res) => {
    const d = backups.list();
    res.json({ ...d, error: d.error ? { ...d.error, message: format(d.error.code, {}, langOf(req)) } : null });
  });
  app.post('/api/admin/backups', adminGate, (req, res) => {
    try {
      const { job } = backups.start();
      res.locals.summary = enAr(`Started a backup (${job.files} files)`, `بدأ نسخة احتياطية (${job.files} ملف)`);
      res.status(202).json({ making: { name: job.name, startedAt: job.startedAt, done: job.done, total: job.total, files: job.files } });
    } catch (e) {
      if (e.code === 'backupBusy') throw new HttpError(409, 'backupBusy');
      if (e.code === 'backupNoSpace') throw new HttpError(507, 'backupNoSpace');
      throw e;
    }
  });
  app.post('/api/admin/backups/:name/link', adminGate, (req, res) => {
    const name = req.params.name;
    if (!backups.fileOf(name)) throw new HttpError(404, 'backupGone');
    res.locals.summary = enAr(`Downloaded the backup ${name}`, `نزّل النسخة الاحتياطية ${name}`);
    res.json({ url: Backups.linkFor(auth.linkKey, name), name });
  });
  app.delete('/api/admin/backups/:name', adminGate, (req, res) => {
    if (!backups.remove(req.params.name)) throw new HttpError(404, 'backupGone');
    res.locals.summary = enAr(`Deleted the backup ${req.params.name}`, `مسح النسخة الاحتياطية ${req.params.name}`);
    res.json({ ok: true });
  });
  // The download itself: a signed link (6 hours) the browser saves on its own, so a big file never sits in the
  // page's memory; it can be resumed if the connection drops (the file is served with ranges).
  app.get('/dl/backup/:name', (req, res, next) => {
    try {
      rateLimit(req, 'downloads');
      const name = req.params.name;
      const file = backups.fileOf(name);
      if (!file || !Backups.linkOk(auth.linkKey, name, req.query.e, req.query.s)) throw new HttpError(404, 'linkExpired');
      res.set('Cache-Control', 'private, no-store');
      res.set('X-Robots-Tag', 'noindex');
      res.download(file, name, { headers: { 'Content-Type': 'application/gzip' } });
    } catch (e) {
      next(e);
    }
  });

  app.get('/api/admin/notifications', requireAdmin, (req, res) => {
    res.json(notify.status());
  });
  const testHits = new Map();
  app.post('/api/admin/notifications/test', requireAdmin, async (req, res, next) => {
    try {
      limitHits(testHits, req.ip, 5);
      res.json(await notify.adminTest());
    } catch (e) {
      next(e);
    }
  });
  // Every design, deleted ones too (the admin filters): hidden = paused (out of the shop for now),
  // deleted = out of the shop and the main list (can be brought back), artwork = drawn with the shop's
  // own artwork files (not only text, shapes and icons).
  app.get('/api/admin/library', requireCatalog, (req, res) => {
    // settings.textOnlyLimited: text-only designs only on products with no artwork design in the shop;
    // limited = this design is offered on fewer products because of it (`products` are the ones left).
    res.json({ categories: DESIGN_CATEGORIES, settings: library.settings(), designs: library.all().map((d) => ({ ...libraryCard(d), hidden: d.hidden, deleted: d.deleted, custom: d.kind === 'objects' || Boolean(d.uploaded), uploaded: Boolean(d.uploaded), artwork: hasArtwork(d), limited: Boolean(d.limited), createdAt: d.createdAt || null, addedOn: library.addedOn(d), by: d.by || null })) });
  });
  app.put('/api/admin/library/settings', requireAdmin, express.json({ limit: '1kb' }), (req, res) => {
    const b = req.body || {};
    if (typeof b.textOnlyLimited !== 'boolean') throw new HttpError(400, 'badProductField', { field: 'textOnlyLimited' });
    res.json(library.setSettings({ textOnlyLimited: b.textOnlyLimited }));
  });
  // Publish a design made in the editor: the owner shares it, then pastes the link here.
  app.post('/api/admin/library', requireCatalog, express.json({ limit: '8kb' }), (req, res) => {
    const b = req.body || {};
    const id = (String(b.share || '').match(/([A-Za-z0-9_-]{12})\/?(?:[?#].*)?$/) || [])[1];
    const sh = readShare(id);
    if (!sh) throw new HttpError(400, 'shareNotFound');
    const nameAr = String(b.nameAr || '').trim().slice(0, 60);
    const nameEn = String(b.nameEn || '').trim().slice(0, 60);
    if (!nameAr && !nameEn) throw new HttpError(400, 'fieldRequired', { field: { en: 'Name', ar: 'الاسم' } });
    // The English shop shows the English name: never the Arabic one copied over (QA 25 Nov, as for zip uploads).
    if (!nameEn) throw new HttpError(400, 'libNameEnMissing');
    if (ARABIC_LETTERS.test(nameEn)) throw new HttpError(400, 'libNameEnArabic');
    const category = DESIGN_CATEGORIES.some((c) => c.id === b.category) ? b.category : DESIGN_CATEGORIES[0].id;
    const product = getProduct(sh.productId);
    // A printed side first; a design that is only embroidery keeps the embroidery's own spot.
    const side = sh.sides.find((sd) => sd.id !== EMB) || sh.sides[0];
    const editor = JSON.parse(fs.readFileSync(shareFile(sh.id, 'editor.json'), 'utf8'));
    const meta = library.addCustom({
      name: { ar: nameAr || nameEn, en: nameEn },
      category,
      product: product.id,
      color: sh.color.id,
      objects: editor[side.id].objects,
      // A moved print area: the ready design is re-centred on the standard spot.
      area: (() => {
        // (Print sides: the area the share's objects were placed in, which may be an earlier one.)
        if (!(side.id === EMB && product.embroidery)) return placedAreaFor(product, side.id, sh.size.id, editor[side.id]);
        const a = product.embroidery.area;
        const o = editor[side.id].offset;
        return o ? { ...a, x: a.x + o.dx, y: a.y + o.dy } : a;
      })(),
      preview: fs.readFileSync(shareFile(sh.id, `${side.id}.png`)),
    });
    res.status(201).json(libraryCard(meta));
  });
  /** { hidden: true|false } pauses / shows, { deleted: true|false } deletes / brings back (both may be given). */
  const libraryFlags = (b) => {
    const flags = {};
    for (const key of ['hidden', 'deleted']) {
      if (b[key] === undefined) continue;
      if (typeof b[key] !== 'boolean') throw new HttpError(400, 'badProductField', { field: key });
      flags[key] = b[key];
    }
    if (!Object.keys(flags).length) throw new HttpError(400, 'badProductField', { field: 'hidden' });
    return flags;
  };
  // Several at once: { ids: [...], hidden?, deleted? }.
  app.patch('/api/admin/library', requireCatalog, express.json({ limit: '64kb' }), (req, res) => {
    const b = req.body || {};
    if (!Array.isArray(b.ids) || !b.ids.length || b.ids.length > 2000) throw new HttpError(400, 'badProductField', { field: 'ids' });
    const flags = libraryFlags(b);
    res.json({ ok: true, changed: library.setFlags(b.ids.map(String), flags) });
  });
  app.patch('/api/admin/library/:id', requireCatalog, express.json({ limit: '1kb' }), (req, res) => {
    const b = req.body || {};
    // (Older dashboards send { hidden } only, possibly not as a boolean.)
    const flags = b.deleted === undefined && b.hidden !== undefined && typeof b.hidden !== 'boolean' ? { hidden: Boolean(b.hidden) } : libraryFlags(b);
    if (!library.setFlags([req.params.id], flags)) throw new HttpError(404, 'notFound');
    res.json({ ok: true });
  });
  // Delete: out of the shop and of the admin's main list, kept so it can be brought back (any design,
  // the starter ones too). Its files stay; orders made from it never depended on them.
  app.delete('/api/admin/library/:id', requireCatalog, (req, res) => {
    if (!library.setFlags([req.params.id], { deleted: true })) throw new HttpError(404, 'notFound');
    res.json({ ok: true });
  });

  // ---------- Rights requests (Admin → Rights requests): someone says a design uses their work ----------
  // Newest first; the owner marks each one handled (and can open it again). Owner only.
  app.get('/api/admin/takedowns', requireAdmin, (req, res) => {
    const list = (store.db.takedowns || []).slice().sort((a, b) => String(b.at).localeCompare(String(a.at)));
    res.json({ takedowns: list, open: list.filter((t) => t.status !== 'done').length });
  });
  app.patch('/api/admin/takedowns/:id', requireAdmin, express.json({ limit: '4kb' }), (req, res) => {
    const b = req.body || {};
    if (b.status !== undefined && b.status !== 'new' && b.status !== 'done') throw new HttpError(400, 'badRequest');
    const out = store.mutate((db) => {
      const t = (db.takedowns || []).find((x) => x.id === req.params.id);
      if (!t) return null;
      if (b.status) {
        t.status = b.status;
        if (b.status === 'done') t.doneAt = new Date().toISOString();
        else delete t.doneAt;
      }
      if (typeof b.note === 'string') t.note = b.note.trim().slice(0, 1000);
      return t;
    });
    if (!out) throw new HttpError(404, 'notFound');
    res.json({ takedown: out });
  });

  // ---------- Fonts added by the team (#351, Management 5 Dec 2026; src/custom-fonts.js) ----------
  // Management uploads a font file (TTF / OTF / WOFF2) and ticks «عندنا حق استخدام الخط ده»; a Catalogue member's upload
  // waits in «الموافقات» and is added when approved. Added fonts join the editor's list for every customer
  // (/fonts/custom.css, /api/fonts/custom) and keep a PSD's words in their own font.
  const { CustomFonts } = require('./custom-fonts');
  const psdDesign = require('./psd-design');
  const pdfTemplate = require('./pdf-template'); // (#342: AI / PDF print templates read like a PSD)
  const vectorDesign = require('./vector-design');
  const vectorRead = require('./vector-read');
  const vcut = require('./vector-cut');
  const customFonts = new CustomFonts(path.join(dataDir, 'fonts'));
  /** The font's details from the upload's address (the file itself is the body). */
  const fontAsk = (req) => ({
    nameEn: String(req.query.nameEn || '').trim().slice(0, 60), nameAr: String(req.query.nameAr || '').trim().slice(0, 60),
    scripts: String(req.query.scripts || '').split(',').map((x) => x.trim()).filter(Boolean).slice(0, 2),
    licence: req.query.licence === '1', filename: String(req.query.file || '').slice(0, 200),
  });
  const fontError = (e) => (e && e.code && /^font/.test(e.code) ? new HttpError(400, e.code) : e);
  APPROVAL_CHECKS['POST /api/admin/fonts'] = (req) => {
    // (Checked now on a throwaway copy, so a font that can't be added never waits in «الموافقات».)
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'font-check-'));
    try {
      const f = new CustomFonts(tmp);
      const rec = f.add({ buffer: req.body, ...fontAsk(req), by: req.adminWho.name, approved: true });
      if (customFonts.list().some((x) => x.family.toLowerCase() === rec.family.toLowerCase() && x.weight === rec.weight && x.italic === rec.italic)) throw new HttpError(400, 'fontExists');
      return { about: { en: `${rec.family} ${rec.weight}`, ar: `${rec.family} ${rec.weight}` } };
    } catch (e) {
      throw fontError(e);
    } finally {
      fs.rmSync(tmp, { recursive: true, force: true });
    }
  };
  app.get('/api/admin/fonts', requireCatalog, (req, res) => {
    const waiting = approvalsAll().filter((a) => a.status === 'pending' && a.action === 'POST /api/admin/fonts').map((a) => {
      let q = {};
      try { q = Object.fromEntries(new URL(a.path, 'http://x').searchParams); } catch (e) { q = {}; }
      return { id: a.id, at: a.at, by: a.by && a.by.name, nameEn: String(q.nameEn || '').slice(0, 60), nameAr: String(q.nameAr || '').slice(0, 60) };
    });
    res.json({ fonts: customFonts.list().map((f) => ({ id: f.id, family: f.family, nameAr: f.nameAr, weight: f.weight, italic: f.italic, scripts: f.scripts, by: f.by, createdAt: f.createdAt, url: `/fonts/custom/${f.file}` })), waiting, siteFamilies: siteFontFamilies().length });
  });
  app.post('/api/admin/fonts', requireCatalog, express.raw({ type: () => true, limit: '10mb' }), (req, res) => {
    if (!Buffer.isBuffer(req.body)) throw new HttpError(400, 'fontBadType');
    let rec;
    try { rec = customFonts.add({ buffer: req.body, ...fontAsk(req), by: req.adminWho.shown || req.adminWho.name, approved: true }); } catch (e) { throw fontError(e); }
    res.locals.summary = { en: `${rec.family} ${rec.weight}`, ar: `${rec.family} ${rec.weight}` };
    res.status(201).json({ font: rec });
  });
  app.delete('/api/admin/fonts/:id', requireCatalog, (req, res) => {
    if (!customFonts.remove(String(req.params.id))) throw new HttpError(404, 'notFound');
    res.json({ ok: true });
  });
  // (Public: the editor's list and the files themselves. Only approved fonts are ever listed.)
  app.get('/fonts/custom.css', (req, res) => { res.type('text/css').set('Cache-Control', 'no-cache').send(customFonts.cssText('/fonts/custom/')); });
  app.get('/api/fonts/custom', (req, res) => { res.set('Cache-Control', 'no-cache').json({ fonts: customFonts.siteFontEntries() }); });
  app.get('/fonts/custom/:file', (req, res) => {
    const f = customFonts.approved().find((x) => x.file === String(req.params.file));
    if (!f) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'public, max-age=31536000, immutable').sendFile(customFonts.filePath(f.id));
  });
  /** The site's own font families (public/fonts/fonts.css), read once. */
  let siteFamiliesCache = null;
  function siteFontFamilies() {
    if (!siteFamiliesCache) {
      try { siteFamiliesCache = require('./font-match').siteFonts(fs.readFileSync(path.join(__dirname, '..', 'public', 'fonts', 'fonts.css'), 'utf8')); } catch (e) { siteFamiliesCache = []; }
    }
    return siteFamiliesCache;
  }
  /** Every font a PSD's words can keep: the site's and the team's approved ones. */
  const allFonts = () => [...siteFontFamilies(), ...customFonts.siteFontEntries()];

  // ---------- Upload designs (zip): Admin → Ready designs (src/design-upload.js) ----------
  // The owner or a product manager uploads a zip of design pictures; each picture is checked, given
  // product suggestions and kept in a batch to review; published ones become ready designs (artwork) on
  // the products picked. Batches live in DATA_DIR/library/uploads/<batch>/ until published or discarded.
  const uploadsDir = path.join(dataDir, 'library', 'uploads');
  const BATCH_RE = /^[0-9a-f]{20}$/;
  const ITEM_RE = /^[0-9a-f]{12}$/;
  const batchDir = (id) => path.join(uploadsDir, id);
  const readBatch = (id) => {
    if (!BATCH_RE.test(String(id || ''))) return null;
    try { return JSON.parse(fs.readFileSync(path.join(batchDir(id), 'batch.json'), 'utf8')); } catch (e) { return null; }
  };
  const writeBatch = (b) => {
    const tmp = path.join(batchDir(b.id), `batch.json.${process.pid}.tmp`);
    fs.writeFileSync(tmp, JSON.stringify(b));
    fs.renameSync(tmp, path.join(batchDir(b.id), 'batch.json'));
  };
  /** A batch as the admin sees it (the pictures' web addresses filled in). */
  const batchView = (b) => ({ ...b, items: b.items.map((it) => ({
    ...it, web: `/library-upload/${b.id}/${it.id}.png`,
    // (#351: each PSD side's picture and its picture layers' addresses.)
    ...(it.psd ? { psd: { ...it.psd, sides: it.psd.sides.map((sd, si) => ({ ...sd, web: `/library-upload/${b.id}/${it.id}/s${si}.png`, layers: sd.layers.map((l) => (l.kind === 'image' ? { ...l, web: `/library-upload/${b.id}/${it.id}/s${si}.L${l.file}.png` } : l)) })) } } : {}),
  })) });
  const liveProducts = () => PRODUCTS.filter((p) => catalog.visible(p));
  // Zips up to 5 GB (the owner's choice: 600 MB on 25 Nov, 5 GB on 5 Dec). The zip goes straight to disk as it arrives and its
  // pictures are read one at a time in the background, so memory stays low whatever the size. A small zip
  // answers once read (201); a big one answers "reading" (202) and the admin's page follows its progress.
  // (Raised to 5 GB, up to 300 MB a file and 1,500 files: Management, 5 Dec 2026, for PSDs. Over 4 GB a zip is ZIP64.)
  const ZIP_MAX_MB = LIMITS.zipMaxMB || 5 * 1024;
  const ZIP_MAX = ZIP_MAX_MB * 2 ** 20;
  const WAIT_READING = LIMITS.zipWaitMs ?? 20000;
  const SKIP_REASONS = new Set(['notPicture', 'tooSmall', 'tooBig', 'badPicture', 'blankPicture', 'psdUnreadable', 'psdUnsupported', 'cdrAlone', 'vectorUnreadable', 'vectorEmpty', 'dxfBinary', 'pdfEncrypted']);
  // (From a folder or file name like "ramadan/…"; otherwise "Painted art": these are pictures, not phrases.)
  const uploadCategory = (p) => {
    const c = designUpload.guessCategory(p);
    if (DESIGN_CATEGORIES.some((x) => x.id === c)) return c;
    return DESIGN_CATEGORIES.some((x) => x.id === 'artsy') ? 'artsy' : DESIGN_CATEGORIES[0].id;
  };
  // #351: a PSD's sides and layers, kept beside the batch: each side's picture (as the PSD looks) and each picture layer
  // as its own file (<item>.s<side>.png, <item>.s<side>.L<n>.png); the batch keeps the layers' details only.
  function keepPsd(batchId, itemId, psd) {
    const dir = batchDir(batchId);
    const sides = psd.sides.map((s, si) => {
      fs.writeFileSync(path.join(dir, `${itemId}.s${si}.png`), s.composite);
      s.files.forEach((png, n) => fs.writeFileSync(path.join(dir, `${itemId}.s${si}.L${n}.png`), png));
      return { key: s.key, name: s.name, w: s.w, h: s.h, layers: s.layers };
    });
    // (#342: `asks`, the texts whose field the upload couldn't tell, for the team to answer before publishing.)
    return { sides, fonts: psd.fonts, effects: psd.effects, warnings: psd.warnings.slice(0, 20), asks: (psd.asks || []).slice(0, 200), ...(psd.from ? { from: psd.from } : {}) };
  }
  /**
   * #352: one laser / CNC design from its vector files (the group of one name): the drawing read from the best file
   * (SVG, DXF, PDF, AI, EPS; a CDR is only kept), each colour's role, the cut checks, a preview, the laser products it
   * suits and how it fits each. A lone SVG with no red cut lines is a picture like any other ({ picture: true }).
   */
  const VEC_SKIP = { dxfBinary: 'dxfBinary', pdfEncrypted: 'pdfEncrypted' };
  async function readVectorGroup(batchId, group, zip, products) {
    const files = group.map((f) => ({ ...f, ent: zip.entries[f.i] }));
    const primary = vectorDesign.pickPrimary(files);
    const lone = files.length === 1 && files[0].ext === 'svg';
    if (!primary) return { skip: { path: String(files[0].path).slice(0, 200), reason: 'cdrAlone' } };
    let model;
    try {
      model = await vectorRead.readVector(primary.ent.load(), primary.ext);
    } catch (e) {
      if (lone) return { picture: true };
      return { skip: { path: String(primary.path).slice(0, 200), reason: VEC_SKIP[e.code] || 'vectorUnreadable' } };
    }
    const roles = vcut.colourRoles(model);
    if (lone && !roles.some((r) => r.role === 'cut')) return { picture: true };
    if (!model.items.length && !(model.texts || []).length) return { skip: { path: String(primary.path).slice(0, 200), reason: 'vectorEmpty' } };
    const roled = vcut.applyRoles(model, {});
    const checks = await vcut.cutChecks(roled, { onePiece: true }).catch(() => null);
    const png = await vectorPreview(roled);
    let a = await designUpload.analyze(png, `${primary.path}.png`).catch(() => ({ ok: false }));
    if (!a.ok) {
      const m = await sharp()(png).metadata();
      a = { ok: true, w: m.width, h: m.height, web: png, print: png, printExt: 'png', printPx: Math.max(m.width, m.height), transparent: false, ink: 'dark', colors: [] };
    }
    const itemId = crypto.randomBytes(6).toString('hex');
    const dir = batchDir(batchId);
    fs.writeFileSync(path.join(dir, `${itemId}.png`), a.web);
    fs.writeFileSync(path.join(dir, `${itemId}.print.png`), png);
    fs.writeFileSync(path.join(dir, `${itemId}.vec.json`), JSON.stringify(model));
    // (Every file of the design kept as it came, a CDR too, for the workshop when the customer changes nothing.)
    const kept = [];
    for (const f of files) {
      const buf = f.ent.load();
      if (buf.length > 50 * 2 ** 20) continue;
      fs.writeFileSync(path.join(dir, `${itemId}.orig.${f.ext}`), buf);
      kept.push({ ext: f.ext, path: String(f.path).slice(0, 200), bytes: buf.length });
    }
    const laser = products.filter((p) => p.laser);
    const suggestions = designUpload.suggest(a, laser, { path: primary.path });
    const color = {};
    for (const x of suggestions) { const p = laser.find((q) => q.id === x.productId); if (p) color[p.id] = designUpload.analysisColor(a, p); }
    const fitFor = {};
    for (const p of laser) {
      const side = (p.sides || [])[0];
      const size = (p.sizes || [])[0];
      if (!side) continue;
      const w = printWidthFor(p, side, size && size.id) * 25.4;
      const h = printHeightFor(p, side, size && size.id) * 25.4;
      if (!(w > 0 && h > 0)) continue;
      const f = vcut.fitToArea(model, { w, h });
      fitFor[p.id] = { w: Math.round(w * 10) / 10, h: Math.round(h * 10) / 10, scale: Math.round(f.scale * 1000) / 1000, changed: f.changed, onePiece: Boolean(p.laser.pieces === 'one' || p.laser.kind === 'cut') };
    }
    const stem = String(primary.path).replace(/\.[a-z0-9]+$/i, '');
    return {
      item: {
        id: itemId, path: (files.length > 1 ? `${stem}.*` : String(primary.path)).slice(0, 200), name: designUpload.nameFrom(primary.path),
        w: a.w, h: a.h, transparent: Boolean(a.transparent), ink: a.ink, colors: a.colors || [], printPx: a.printPx, printExt: 'png',
        textLike: false, background: null, suggestions, picked: designUpload.pickProducts(suggestions, 8), color,
        dpiFor: Object.fromEntries(suggestions.map((x) => [x.productId, x.dpi])), category: uploadCategory(primary.path),
        vector: {
          primary: primary.ext, files: kept, roles, size: { w: Math.round(model.width * 10) / 10, h: Math.round(model.height * 10) / 10 }, unitsKnown: model.unitsKnown !== false,
          warnings: (model.warnings || []).map((x) => x.code).slice(0, 20),
          checks: checks ? { pieces: checks.pieces, islands: checks.islands.length, thin: checks.thin.length, thinMin: checks.thin.length ? Math.min(...checks.thin.map((x) => x.w)) : null } : null,
          texts: (model.texts || []).map((x) => ({ id: x.id, text: String(x.text).slice(0, 80), font: x.font || null })).slice(0, 30),
          shapes: model.items.length, fitFor,
        },
      },
    };
  }
  /** A laser design's picture for the review and the shop: cut lines red, engraving black, scores blue, on white. */
  async function vectorPreview(model) {
    const W = model.width;
    const H = model.height;
    const hair = Math.max(W, H) / 400;
    const paths = model.items.filter((it) => it.role !== 'skip').map((it) => {
      const d = vectorRead.toSvgPath(it.d);
      if (it.role === 'cut') return `<path d="${d}" fill="none" stroke="#d62828" stroke-width="${hair}"/>`;
      if (it.role === 'score') return `<path d="${d}" fill="none" stroke="#1f4fd6" stroke-width="${hair}" stroke-dasharray="${hair * 4} ${hair * 2}"/>`;
      if (it.role === 'unknown') return `<path d="${d}" fill="none" stroke="#16a34a" stroke-width="${hair}"/>`;
      return it.fill ? `<path d="${d}" fill="#222222" fill-rule="${it.fillRule === 'evenodd' ? 'evenodd' : 'nonzero'}"/>` : `<path d="${d}" fill="none" stroke="#222222" stroke-width="${Math.max(hair, it.strokeWidth || 0)}"/>`;
    }).join('');
    const pad = Math.max(W, H) * 0.03;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${W + 2 * pad} ${H + 2 * pad}" width="${Math.round((W + 2 * pad) * 8)}" height="${Math.round((H + 2 * pad) * 8)}"><rect x="${-pad}" y="${-pad}" width="${W + 2 * pad}" height="${H + 2 * pad}" fill="#ffffff"/>${paths}</svg>`;
    return sharp()(Buffer.from(svg), { limitInputPixels: 2e8 }).resize(1600, 1600, { fit: 'inside', withoutEnlargement: false }).png().toBuffer();
  }
  /**
   * #351: front and back files of one design, paired by their names (src/design-upload.js pairByName): the front item
   * keeps `pair` (the back item's id), the back one `pairOf`. A PSD that already has two sides is never paired again.
   */
  function pairItems(b) {
    const free = b.items.filter((x) => !(x.psd && x.psd.sides.length > 1) && !x.vector); // (#352: laser designs are one-sided)
    for (const { front, back } of designUpload.pairByName(free.map((x) => ({ id: x.id, path: x.path }))).pairs) {
      const f = b.items.find((x) => x.id === front);
      const k = b.items.find((x) => x.id === back);
      if (f && k) { f.pair = k.id; k.pairOf = f.id; }
    }
  }
  let zipQueue = Promise.resolve(); // one zip read at a time (pictures are big)
  const zipJobs = new Map(); // batch id -> its reading, in this process
  const readUploadedZip = (id) => {
    if (!zipJobs.has(id)) {
      const job = zipQueue.then(() => readZipPictures(id)).catch((e) => console.error('[uploads]', id, e && e.message)).finally(() => zipJobs.delete(id));
      zipQueue = job;
      zipJobs.set(id, job);
    }
    return zipJobs.get(id);
  };
  async function readZipPictures(id) {
    const b = readBatch(id);
    if (!b || b.status !== 'reading') return;
    const here = () => fs.existsSync(batchDir(id)); // (discarded meanwhile: stop)
    const save = () => { if (here()) writeBatch(b); };
    const zipFile = path.join(batchDir(id), 'upload.zip');
    let zip;
    try {
      zip = designUpload.openZip(zipFile, { maxTotal: 3 * ZIP_MAX });
    } catch (e) {
      Object.assign(b, { status: 'failed', code: e instanceof designUpload.UploadError ? e.code : 'zipBad' });
      return save();
    }
    const products = liveProducts();
    let saved = Date.now();
    // #352: vector files grouped by name (gold.svg + gold.dxf + gold.cdr → one laser design); each group read once.
    const vecGroupOf = new Map();
    for (const g of vectorDesign.groupByStem(zip.entries.map((e, i) => ({ path: e.path, i }))).values()) for (const f of g) vecGroupOf.set(f.i, g);
    const vecRead = new Set();
    try {
      for (let i = b.done || 0; i < zip.entries.length && b.items.length < 300; i++) {
        if (!here()) return;
        let ent = zip.entries[i];
        const vg = vecGroupOf.get(i);
        // #342 (Management, 6 Dec 2026): an AI or PDF with pictures in it (and no SVG, DXF or CDR of the same name) is a
        // print template, read like a PSD: its words editable, its photo windows ready for the customer's photo. A
        // drawing with no picture stays a laser / CNC design (#352).
        let printTpl = false;
        if (vg && !vecRead.has(vg) && vg.every((f) => f.ext === 'ai' || f.ext === 'pdf')) {
          const first = vectorDesign.pickPrimary(vg);
          const e = first && zip.entries[first.i];
          let buf = null;
          try { buf = e && e.load(); } catch (x) { buf = null; }
          if (buf && pdfTemplate.hasPictures(buf)) { printTpl = true; ent = e; vecRead.add(vg); }
        }
        if (vg && !printTpl) {
          if (vecRead.has(vg)) { b.done = i + 1; continue; }
          vecRead.add(vg);
          const r = await readVectorGroup(id, vg, zip, products);
          if (r.skip) b.skipped.push(r.skip);
          else if (r.item && here()) b.items.push(r.item);
          if (!r.picture) { b.done = i + 1; continue; }
        }
        let a;
        // #351: a PSD is read with its layers; its front, as the PSD looks, is checked and suggested like any picture.
        let psd = null;
        try {
          if (/\.psd$/i.test(ent.path)) {
            try {
              psd = await psdDesign.readPsdItem(ent.load(), { fonts: allFonts() });
            } catch (e) {
              psd = null;
              a = { ok: false, reason: e.code === 'psdTooBig' ? 'tooBig' : e.code === 'psdUnsupported' ? 'psdUnsupported' : 'psdUnreadable' };
            }
            if (psd) a = await designUpload.analyze(psd.sides[0].composite, ent.path.replace(/\.psd$/i, '.png'));
          } else if (printTpl) {
            try {
              psd = { ...(await pdfTemplate.readPdfTemplate(ent.load(), { fonts: allFonts() })), from: 'pdf' };
            } catch (e) {
              psd = null;
              a = { ok: false, reason: e.code === 'pdfEncrypted' ? 'pdfEncrypted' : 'vectorUnreadable' };
            }
            if (psd) a = await designUpload.analyze(psd.sides[0].composite, ent.path.replace(/\.(ai|pdf)$/i, '.png'));
          } else a = await designUpload.analyze(ent.load(), ent.path);
        } catch (e) {
          a = { ok: false, reason: e instanceof designUpload.UploadError && SKIP_REASONS.has(e.code) ? e.code : 'badPicture' };
        }
        if (!a.ok) b.skipped.push({ path: String(ent.path).slice(0, 200), reason: SKIP_REASONS.has(a.reason) ? a.reason : 'badPicture', ...(designUpload.skipSizes ? designUpload.skipSizes(a) : {}) });
        else if (here()) {
          const itemId = crypto.randomBytes(6).toString('hex');
          const printExt = a.printExt === 'jpg' ? 'jpg' : 'png';
          fs.writeFileSync(path.join(batchDir(id), `${itemId}.png`), a.web);
          fs.writeFileSync(path.join(batchDir(id), `${itemId}.print.${printExt}`), a.print);
          const suggestions = designUpload.suggest(a, products, { path: ent.path });
          const color = {};
          for (const x of suggestions) {
            const p = products.find((q) => q.id === x.productId);
            if (p) color[p.id] = designUpload.analysisColor(a, p);
          }
          b.items.push({
            id: itemId, path: String(ent.path).slice(0, 200), name: designUpload.nameFrom(ent.path),
            w: a.w, h: a.h, transparent: Boolean(a.transparent), ink: a.ink, colors: a.colors || [], printPx: a.printPx, printExt,
            textLike: Boolean(a.textLike), background: a.background || null, suggestions, picked: designUpload.pickProducts(suggestions, 8), color,
            dpiFor: Object.fromEntries(suggestions.map((x) => [x.productId, x.dpi])),
            category: uploadCategory(ent.path),
            ...(psd ? { psd: keepPsd(id, itemId, psd) } : {}),
          });
        }
        b.done = i + 1;
        if (Date.now() - saved > 1500) { save(); saved = Date.now(); }
      }
    } finally {
      zip.close();
    }
    if (!here()) return;
    pairItems(b);
    Object.assign(b, { done: b.total, status: b.items.length ? 'ready' : 'failed', ...(b.items.length ? {} : { code: 'zipEmpty' }) });
    save();
    fs.rmSync(zipFile, { force: true });
  }
  // Zips still being read when the shop stopped (a restart, a deploy) carry on where they were.
  setImmediate(() => {
    let ids = [];
    try { ids = fs.readdirSync(uploadsDir).filter((x) => BATCH_RE.test(x)); } catch (e) { ids = []; }
    for (const id of ids) {
      const b = readBatch(id);
      if (b && b.status === 'reading') readUploadedZip(id);
    }
  });
  /** The zip's name as the admin's list shows it (sent URL-encoded when it isn't plain ASCII, e.g. Arabic). */
  const zipName = (raw) => {
    let name = String(raw || '');
    try { name = decodeURIComponent(name); } catch (e) { /* as sent */ }
    return name.replace(/[^\w .()؀-ۿ-]/g, '').slice(0, 120);
  };
  /** The batch's zip is on disk: check it, then read its pictures (201 once read, or 202 while reading). */
  async function beginReading(req, res, id, file) {
    const zipFile = path.join(batchDir(id), 'upload.zip');
    let zip;
    try {
      zip = designUpload.openZip(zipFile, { maxTotal: 3 * ZIP_MAX });
    } catch (e) {
      if (e instanceof designUpload.UploadError) throw new HttpError(400, e.code, e.params || {});
      throw e;
    }
    // (Files the zip reader left out: too big, an unusual compression…)
    const skipped = zip.skipped.map((x) => ({ path: String(x.path).slice(0, 200), reason: SKIP_REASONS.has(x.reason) ? x.reason : 'badPicture' }));
    const total = zip.entries.length;
    zip.close();
    if (!total) throw new HttpError(400, 'zipEmpty', { n: skipped.length });
    const before = readBatch(id) || {};
    writeBatch({
      id, createdAt: before.createdAt || new Date().toISOString(), by: before.by || req.adminWho.shown || req.adminWho.name,
      file, status: 'reading', total, done: 0, items: [], skipped,
    });
    await Promise.race([readUploadedZip(id), new Promise((resolve) => setTimeout(resolve, WAIT_READING).unref())]);
    const b = readBatch(id);
    if (!b) throw new HttpError(404, 'uploadGone');
    if (b.status === 'failed') throw new HttpError(400, b.code || 'zipEmpty', { n: b.skipped.length });
    res.status(b.status === 'reading' ? 202 : 201).json({ batch: batchView(b) });
  }
  // A small zip in one request.
  app.post('/api/admin/library/uploads', requireCatalog, async (req, res, next) => {
    let id = null;
    try {
      rateLimit(req, 'designZip');
      if (Number(req.get('content-length')) > ZIP_MAX) throw new HttpError(413, 'zipOver', { max: ZIP_MAX_MB });
      id = crypto.randomBytes(10).toString('hex');
      fs.mkdirSync(batchDir(id), { recursive: true });
      let got = 0;
      await streamPipeline(req, new Transform({
        transform(chunk, enc, cb) {
          got += chunk.length;
          cb(got > ZIP_MAX ? new HttpError(413, 'zipOver', { max: ZIP_MAX_MB }) : null, chunk);
        },
      }), fs.createWriteStream(path.join(batchDir(id), 'upload.zip')));
      await beginReading(req, res, id, zipName(req.get('x-file-name')));
    } catch (e) {
      // (Not a usable zip, or nothing in it: nothing is kept.)
      const st = id && (readBatch(id) || {}).status;
      if (id && (!st || st === 'failed')) fs.rmSync(batchDir(id), { recursive: true, force: true });
      next(e);
    }
  });
  // A big zip in pieces: each piece is its own short request (the hosting stops any request after
  // 2 minutes, and a dropped piece is just sent again). Start → pieces in order → finish.
  const ZIP_PIECE = 8 * 2 ** 20;
  app.post('/api/admin/library/uploads/start', requireCatalog, express.json({ limit: '4kb' }), (req, res) => {
    rateLimit(req, 'designZip');
    const size = Number((req.body || {}).size);
    if (!Number.isInteger(size) || size < 22) throw new HttpError(400, 'zipBad');
    if (size > ZIP_MAX) throw new HttpError(413, 'zipOver', { max: ZIP_MAX_MB });
    const id = crypto.randomBytes(10).toString('hex');
    fs.mkdirSync(batchDir(id), { recursive: true });
    fs.writeFileSync(path.join(batchDir(id), 'upload.zip'), Buffer.alloc(0));
    writeBatch({ id, createdAt: new Date().toISOString(), by: req.adminWho.shown || req.adminWho.name, file: zipName(req.body.name), status: 'uploading', size, total: 0, done: 0, items: [], skipped: [] });
    res.status(201).json({ id, piece: ZIP_PIECE });
  });
  app.put('/api/admin/library/uploads/:batch/piece', requireCatalog, express.raw({ type: () => true, limit: ZIP_PIECE + 64 * 1024 }), (req, res) => {
    const b = readBatch(req.params.batch);
    if (!b) throw new HttpError(404, 'uploadGone');
    if (b.status !== 'uploading') throw new HttpError(409, 'uploadNotReady');
    const file = path.join(batchDir(b.id), 'upload.zip');
    const received = fs.statSync(file).size;
    const at = Number(req.query.at);
    const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
    // (A piece sent again after a dropped connection, or out of order: where to go on from.)
    if (!Number.isInteger(at) || at !== received) return res.status(409).json({ received });
    if (received + body.length > b.size) throw new HttpError(400, 'zipBad');
    fs.appendFileSync(file, body);
    res.json({ received: received + body.length });
  });
  app.post('/api/admin/library/uploads/:batch/finish', requireCatalog, async (req, res, next) => {
    const id = String(req.params.batch);
    try {
      const b = readBatch(id);
      if (!b) throw new HttpError(404, 'uploadGone');
      // (Asked again after a dropped answer: as it is now.)
      if (b.status === 'reading' || b.status === 'ready') return res.status(b.status === 'reading' ? 202 : 201).json({ batch: batchView(b) });
      if (b.status !== 'uploading') throw new HttpError(409, 'uploadNotReady');
      const received = fs.statSync(path.join(batchDir(id), 'upload.zip')).size;
      if (received !== b.size) return res.status(409).json({ received });
      await beginReading(req, res, id, b.file);
    } catch (e) {
      // (A zip that can't be used goes: the admin uploads it again.)
      if (e instanceof HttpError && e.status === 400) fs.rmSync(batchDir(id), { recursive: true, force: true });
      next(e);
    }
  });
  app.get('/api/admin/library/uploads', requireCatalog, (req, res) => {
    let ids = [];
    try { ids = fs.readdirSync(uploadsDir).filter((x) => BATCH_RE.test(x)); } catch (e) { ids = []; }
    const batches = ids.map(readBatch).filter((b) => b && b.status !== 'uploading').sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((b) => ({ id: b.id, createdAt: b.createdAt, by: b.by, file: b.file, count: b.items.length, status: b.status || 'ready', done: b.done || 0, total: b.total || b.items.length, ...(b.code ? { code: b.code } : {}) }));
    res.json({ batches });
  });
  app.get('/api/admin/library/uploads/:batch', requireCatalog, (req, res) => {
    const b = readBatch(req.params.batch);
    if (!b) throw new HttpError(404, 'uploadGone');
    // (#351: the fonts a PSD's words can take, for the review's font choices: the site's and the team's.)
    res.json({ batch: batchView(b), fonts: allFonts().map((f) => ({ family: f.family, arabic: Boolean(f.arabic), latin: Boolean(f.latin), weights: f.weights || [400] })) });
  });
  app.delete('/api/admin/library/uploads/:batch', requireCatalog, (req, res) => {
    if (!readBatch(req.params.batch)) throw new HttpError(404, 'uploadGone');
    fs.rmSync(batchDir(req.params.batch), { recursive: true, force: true });
    res.json({ ok: true });
  });
  // The light pictures of a batch, for the review screen (unguessable addresses; the admin's browser).
  app.get('/library-upload/:batch/:item.png', (req, res) => {
    const b = readBatch(req.params.batch);
    const it = b && ITEM_RE.test(req.params.item) && b.items.find((x) => x.id === req.params.item);
    if (!it) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'private, max-age=3600, no-transform');
    res.type('png').send(fs.readFileSync(path.join(batchDir(b.id), `${it.id}.png`)));
  });
  // #351: a PSD's side as it looks (s0) and its picture layers (s0.L3), for the review.
  app.get('/library-upload/:batch/:item/:file', (req, res) => {
    const b = readBatch(req.params.batch);
    const it = b && ITEM_RE.test(req.params.item) && b.items.find((x) => x.id === req.params.item);
    const m = /^s(\d)(?:\.L(\d{1,3}))?\.png$/.exec(String(req.params.file));
    if (!it || !it.psd || !m || !it.psd.sides[Number(m[1])]) throw new HttpError(404, 'notFound');
    const f = path.join(batchDir(b.id), `${it.id}.s${m[1]}${m[2] !== undefined ? `.L${m[2]}` : ''}.png`);
    if (!fs.existsSync(f)) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'private, max-age=3600, no-transform');
    res.type('png').send(fs.readFileSync(f));
  });
  // Published ones: the screen copy and the full-size original (print files use it).
  app.get('/library-art/:id/:file', (req, res) => {
    const id = String(req.params.id);
    const file = String(req.params.file);
    // (#351: a PSD design's picture layers, one file each: L-f-3.png is the front's fourth layer, L-b-0.png the back's first.)
    const layerFile = /^c-[0-9a-f]{12}$/.test(id) && /^L-[fb]-\d{1,3}\.png$/.test(file);
    if (!layerFile && (!/^u-[0-9a-f]{12}$/.test(id) || !['web.png', 'print.png', 'print.jpg', 'nowords-web.png', 'nowords-print.png', 'nowords-print.jpg'].includes(file))) throw new HttpError(404, 'notFound');
    const d = library.get(id);
    const f = path.join(library.artDir(id), file);
    // A deleted design (taken down, e.g. after a rights complaint) is no longer public, its full-size original
    // least of all. (A paused one stays: customers' drafts made from it still print at full size.)
    if (!d || d.deleted || !fs.existsSync(f)) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', d.hidden ? 'private, max-age=300, no-transform' : 'public, max-age=3600, no-transform'); // (an hour: a takedown is gone from caches soon)
    res.type(file.endsWith('.jpg') ? 'jpeg' : 'png').send(fs.readFileSync(f));
  });
  /** Which items of a batch can be published as asked (names, products), and why the others can't. */
  function publishPlan(b, items) {
    const asked = Array.isArray(items) ? items.slice(0, 300) : [];
    const live = new Map(liveProducts().map((p) => [p.id, p]));
    const plan = [];
    const skipped = [];
    const seen = new Set();
    for (const a of asked) {
      const it = a && b.items.find((x) => x.id === a.id);
      if (!it || seen.has(it.id)) continue;
      const products = [...new Set((Array.isArray(a.products) ? a.products : []).map(String))].filter((id) => live.has(id)).slice(0, 60);
      if (!products.length) { skipped.push({ itemId: it.id, code: 'pickProducts' }); continue; }
      const clean = (v) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f<>]/g, '').trim().replace(/\s+/g, ' ').slice(0, 60) : '');
      // The English name in English letters (an Arabic file name goes in the Arabic name only: the English shop
      // would show Arabic, QA 25 Nov); the Arabic name falls back to the English one.
      const askedEn = clean(a.name && a.name.en);
      const askedAr = clean(a.name && a.name.ar);
      const en = askedEn || (askedAr || ARABIC_LETTERS.test(it.name.en) ? '' : it.name.en);
      if (!en) { skipped.push({ itemId: it.id, code: 'nameEnMissing' }); continue; }
      if (ARABIC_LETTERS.test(en)) { skipped.push({ itemId: it.id, code: 'nameEnArabic' }); continue; }
      const ar = askedAr || (ARABIC_LETTERS.test(it.name.ar) ? it.name.ar : '') || en;
      const category = DESIGN_CATEGORIES.some((c) => c.id === a.category) ? a.category : it.category;
      const first = live.get(products[0]);
      const wantColor = a.color && typeof a.color === 'object' ? a.color[first.id] : typeof a.color === 'string' ? a.color : it.color[first.id];
      const color = (first.colors.find((c) => c.id === wantColor) || first.colors.find((c) => c.id === it.color[first.id]) || first.colors[0]).id;
      seen.add(it.id);
      plan.push({ it, products, first, en, ar, category, color, ask: a });
    }
    return { plan, skipped };
  }
  // Editable words in the designs published from a zip (src/words.js): made in the background after publishing.
  const wordsJobs = wordsRoutes.mount(app, { library, guard: requireCatalog, HttpError });
  /**
   * #351: one design of separate pieces from a PSD (its own two sides, or one side) and / or a front / back pair of files.
   * Front and back can be swapped (ask.swap); a text layer's site font can be changed (ask.fonts { '<item id>:<side>:<layer>':
   * { family, weight } }). Two-sided designs go only on products with a back. Gives { designId, backId } or { skip }.
   */
  async function publishLayered(req, b, { it, back, products, en, ar, category, color, ask }) {
    const dir0 = batchDir(b.id);
    const two = (it.psd && it.psd.sides.length > 1) || Boolean(back);
    const live = new Map(liveProducts().map((p) => [p.id, p]));
    const prods = two ? products.filter((pid) => (live.get(pid).sides || []).some((sd) => sd.id === 'back')) : products;
    if (!prods.length) return { skip: 'pickTwoSided' };
    // The sides in order: [front, back?], each { item, side (a PSD side's index) | null for a plain picture }.
    let sides = [{ item: it, side: it.psd ? 0 : null }];
    if (it.psd && it.psd.sides.length > 1) sides.push({ item: it, side: 1 });
    else if (back) sides.push({ item: back, side: back.psd ? 0 : null });
    if (ask && ask.swap === true && sides.length === 2) sides = [sides[1], sides[0]];
    const fontsAsked = ask && ask.fonts && typeof ask.fonts === 'object' ? ask.fonts : {};
    // #342 (Management, 6 Dec 2026): the team's answers for the texts' fields, checked; with the fill-in form switched on
    // (`readyForms`), a design whose texts aren't all answered or recognised is not published.
    const fieldsAsked = {};
    for (const [k, v] of Object.entries(ask && ask.fields && typeof ask.fields === 'object' ? ask.fields : {}).slice(0, 400)) {
      const c = readyFields.clean(v);
      if (c.error) return { skip: 'badField' };
      fieldsAsked[k] = c.field;
    }
    if (readyFormsOn) {
      const open = sides.flatMap((sd) => (sd.item.psd && sd.side !== null ? (sd.item.psd.asks || []).filter((q) => q.side === sd.side).map((q) => `${sd.item.id}:${sd.side}:${q.layer}`) : []));
      if (open.some((k) => !Object.prototype.hasOwnProperty.call(fieldsAsked, k))) return { skip: 'fieldsAsk' };
    }
    const known = new Set(allFonts().map((f) => f.family));
    const designId = `c-${crypto.randomBytes(6).toString('hex')}`;
    const dir = library.artDir(designId);
    fs.mkdirSync(dir, { recursive: true });
    const built = [];
    for (const [n, sd] of sides.entries()) {
      const fb = n === 0 ? 'f' : 'b';
      const src = (k) => `/library-art/${designId}/L-${fb}-${k}.png`;
      if (sd.side === null) {
        // A plain picture: its full-size file as the side's one piece (a JPG kept as PNG: every layer is a PNG).
        const from = path.join(dir0, `${sd.item.id}.print.${sd.item.printExt}`);
        const png = sd.item.printExt === 'png' ? fs.readFileSync(from) : await sharp()(from).png().toBuffer();
        fs.writeFileSync(path.join(dir, `L-${fb}-0.png`), png);
        const m = await sharp()(png).metadata();
        built.push({ objects: psdDesign.pictureSide({ w: m.width, h: m.height }, src(0)), area: { x: 0, y: 0, w: m.width, h: m.height } });
        continue;
      }
      const side = sd.item.psd.sides[sd.side];
      for (const l of side.layers) if (l.kind === 'image') fs.copyFileSync(path.join(dir0, `${sd.item.id}.s${sd.side}.L${l.file}.png`), path.join(dir, `L-${fb}-${l.file}.png`));
      const fontFor = (i) => {
        const f = fontsAsked[`${sd.item.id}:${sd.side}:${i}`];
        return f && known.has(String(f.family)) ? { family: String(f.family), weight: Number(f.weight) >= 600 ? 700 : 400 } : null;
      };
      // #342: each text's field, the team's answer (ask.fields { '<item>:<side>:<layer>': field | 'fixed' }) over the guess.
      const fieldFor = (i) => {
        const k = `${sd.item.id}:${sd.side}:${i}`;
        if (Object.prototype.hasOwnProperty.call(fieldsAsked, k)) return fieldsAsked[k];
        return side.layers[i].field || undefined;
      };
      built.push({ objects: psdDesign.sideObjects(side, { srcFor: src, fontFor, fieldFor }), area: { x: 0, y: 0, w: side.w, h: side.h } });
    }
    const preview = fs.readFileSync(path.join(dir0, `${it.id}.png`));
    const fonts = [...new Set(built.flatMap((x) => x.objects.filter((o) => o.type === 'i-text').map((o) => o.fontFamily)))];
    library.addLayered({
      id: designId, name: { en, ar }, category, product: prods[0], color: prods[0] === products[0] ? color : (live.get(prods[0]).colors[0] || {}).id,
      products: prods, objects: built[0].objects, area: built[0].area, back: built[1] || null, preview, by: req.adminWho.shown || req.adminWho.name,
      from: it.psd ? (it.psd.from || 'psd') : 'pair', fonts,
    });
    return { designId, backId: back ? back.id : null };
  }
  /**
   * #352: a laser / CNC design from vector files: on laser products only; each colour's role as the admin left it
   * (ask.roles { key: role }); a drawing that doesn't fit the first product's area keeps its shape and is scaled, once
   * the admin agreed (ask.sizeOk). Its pieces are kept as vectors, the files it came in as they were.
   */
  const VEC_ROLES = new Set(['cut', 'engrave', 'score', 'skip']);
  async function publishVector(req, b, { it, products, en, ar, category, color, ask }) {
    const live = new Map(liveProducts().map((p) => [p.id, p]));
    const prods = products.filter((pid) => live.get(pid) && live.get(pid).laser);
    if (!prods.length) return { skip: 'pickLaser' };
    const fit = (it.vector.fitFor || {})[prods[0]];
    if (fit && fit.changed && !(ask && ask.sizeOk === true)) return { skip: 'vectorSize' };
    const asked = ask && ask.roles && typeof ask.roles === 'object' ? ask.roles : {};
    const roleMap = Object.fromEntries(Object.entries(asked).filter(([k, v]) => /^(stroke|fill):#[0-9a-f]{6}$/.test(k) && VEC_ROLES.has(v)).slice(0, 50));
    if (it.vector.roles.some((r) => r.role === 'unknown' && !roleMap[r.key])) return { skip: 'vectorRoles' };
    const dir0 = batchDir(b.id);
    const model = JSON.parse(fs.readFileSync(path.join(dir0, `${it.id}.vec.json`), 'utf8'));
    const roled = vcut.applyRoles(model, roleMap);
    const designId = `c-${crypto.randomBytes(6).toString('hex')}`;
    const objects = vectorDesign.toObjects(roled, (x) => x.role).map((o) => ({ ...o, vecDesign: designId }));
    const dir = library.artDir(designId);
    fs.mkdirSync(dir, { recursive: true });
    for (const f of it.vector.files) {
      const src = path.join(dir0, `${it.id}.orig.${f.ext}`);
      if (fs.existsSync(src)) fs.copyFileSync(src, path.join(dir, `orig.${f.ext}`));
    }
    fs.writeFileSync(library.vectorPath(designId), JSON.stringify(model));
    const P = vectorDesign.PX;
    library.addLayered({
      id: designId, name: { en, ar }, category, product: prods[0], color: prods[0] === products[0] ? color : ((live.get(prods[0]).colors || [])[0] || {}).id,
      products: prods, objects, area: { x: 0, y: 0, w: model.width * P, h: model.height * P }, preview: fs.readFileSync(path.join(dir0, `${it.id}.png`)),
      by: req.adminWho.shown || req.adminWho.name, from: 'vector',
      extra: { vector: { roles: roleMap, files: it.vector.files.map((f) => f.ext), primary: it.vector.primary, size: it.vector.size } },
    });
    return { designId };
  }
  app.post('/api/admin/library/uploads/:batch/publish', requireCatalog, express.json({ limit: '256kb' }), async (req, res) => {
    const b = readBatch(req.params.batch);
    if (!b) throw new HttpError(404, 'uploadGone');
    if (b.status && b.status !== 'ready') throw new HttpError(409, 'uploadNotReady');
    const { plan, skipped } = publishPlan(b, (req.body || {}).items);
    const published = [];
    const done = new Set();
    // #351: the back each design takes (the pair found by name, or the admin's own choice: `back` an item id, or null to
    // keep it one-sided); an item used as another's back isn't published on its own.
    const backOf = new Map();
    for (const { it, ask } of plan) {
      if (it.psd && it.psd.sides.length > 1) continue;
      const want = ask && Object.prototype.hasOwnProperty.call(ask, 'back') ? ask.back : it.pair || null;
      const k = want && want !== it.id ? b.items.find((x) => x.id === String(want)) : null;
      if (k && !(k.psd && k.psd.sides.length > 1) && ![...backOf.values()].includes(k)) backOf.set(it.id, k);
    }
    const usedAsBack = new Set([...backOf.values()].map((k) => k.id));
    for (const { it, products, first, en, ar, category, color, ask } of plan) {
      if (usedAsBack.has(it.id)) continue;
      if (it.vector) {
        const r = await publishVector(req, b, { it, products, en, ar, category, color, ask });
        if (r.skip) { skipped.push({ itemId: it.id, code: r.skip }); continue; }
        published.push({ itemId: it.id, designId: r.designId });
        done.add(it.id);
        continue;
      }
      if (it.psd || backOf.has(it.id)) {
        const r = await publishLayered(req, b, { it, back: backOf.get(it.id) || null, products, en, ar, category, color, ask });
        if (r.skip) { skipped.push({ itemId: it.id, code: r.skip }); continue; }
        published.push({ itemId: it.id, designId: r.designId, ...(r.backId ? { backItemId: r.backId } : {}) });
        done.add(it.id);
        if (r.backId) done.add(r.backId);
        continue;
      }
      const designId = `u-${crypto.randomBytes(6).toString('hex')}`;
      const dir = library.artDir(designId);
      fs.mkdirSync(dir, { recursive: true });
      fs.copyFileSync(path.join(batchDir(b.id), `${it.id}.png`), path.join(dir, 'web.png'));
      fs.copyFileSync(path.join(batchDir(b.id), `${it.id}.print.${it.printExt}`), path.join(dir, `print.${it.printExt}`));
      library.addUploaded({
        id: designId, kind: 'template', uploaded: true, category, name: { en, ar }, product: first.id, color, products, aspect: 0.75,
        items: [{ kind: 'image', src: `/library-art/${designId}/web.png`, printSrc: `/library-art/${designId}/print.${it.printExt}`, printPx: it.printPx, fit: 0.92, x: 0.5, y: 0.5, w: 0.92 }],
        createdAt: new Date().toISOString(), by: req.adminWho.shown || req.adminWho.name,
      });
      wordsJobs.enqueue(designId);
      published.push({ itemId: it.id, designId });
      done.add(it.id);
    }
    // What's published leaves the batch; an empty batch goes.
    const left = b.items.filter((x) => !done.has(x.id));
    for (const x of b.items.filter((y) => done.has(y.id))) {
      // (Its PSD sides and layers too: every file of the item starts with its id.)
      for (const f of fs.readdirSync(batchDir(b.id)).filter((n) => n.startsWith(`${x.id}.`))) fs.rmSync(path.join(batchDir(b.id), f), { force: true });
    }
    // (An item paired with one published now is paired no more.)
    for (const x of left) { if (x.pair && done.has(x.pair)) delete x.pair; if (x.pairOf && done.has(x.pairOf)) delete x.pairOf; }
    if (!left.length) fs.rmSync(batchDir(b.id), { recursive: true, force: true });
    else writeBatch({ ...b, items: left });
    res.json({ published, skipped });
  });
  /**
   * wh: what an order item takes from stock when it is made (src/stock.js useForItem; the warehouse reserves and issues
   * the same, src/wh-issue.js): pieces (a pack of 100 cards is 100 cards), printed sides (none for a plain item), and
   * whether a printing house printed it (its printing consumables are its own). Moved here unchanged from the item-done
   * step.
   */
  function whUseArgs(o, it) {
    // (#337: made again by piece after it was done: only the remade pieces are handed over, reserved and taken again.)
    // (#377 note: a photo set made again by photo: its remade prints only. A names list's remake carries its pieces already.)
    const cut = it.redo && it.redo.src === 'customer' && Array.isArray(it.redo.prints) && it.redo.prints.length ? cutForRedo(it, it.redo).quantities
      : it.redo && it.redo.pieces && it.redo.src === 'customer' ? remakePieces.cutLines(it, it.redo.pieces) : null;
    const lines = cut ? cut.map((l) => ({ qty: l.qty, size: l.size })) : it.quantities && it.quantities.length ? it.quantities.map((l) => ({ qty: l.qty, size: l.size })) : [{ qty: it.redo && it.redo.pieces && it.redo.src === 'customer' ? remakePieces.count(it.redo.pieces) : copiesOf(it), size: it.size }];
    // (The pack's size from the product: an item of one size keeps only its id and label.)
    const prodNow = getProduct(it.productId);
    const packCopies = (z) => {
      const def = z && prodNow && (prodNow.sizes || []).find((x) => x.id === z.id);
      const pk = z && z.pack ? z : def && def.pack ? def : null;
      return pk && pk.copies ? Number(pk.copies) : 1;
    };
    const pieces = lines.reduce((n, l) => n + (Number(l.qty) || 0) * packCopies(l.size), 0);
    const atHouse = (store.db.jobCharges || []).some((c) => c.itemId === it.id && !c.void);
    return { pieces: Math.max(1, pieces), sides: (it.sides || []).filter((sd) => sd && sd.process !== 'embroidery' && !isMaskSide(sd)).length, atHouse }; // ed: raised gloss (#306): a gloss mask is no printed side (no side charge)
  }
  /** wh: stage 4, the library design an item's ready design was added from, unchanged, for a ready-made piece (W-52). */
  function whReadyOf(o, it) {
    const d = it && it.designId ? store.getDesign(it.designId) : null;
    return d && readyDesign(d) ? d.readyFrom : null;
  }
  /**
   * wh: stage 3, a work plan's job (Management, 30 Nov): its part's pieces, as an item of their own, and what they take
   * (the warehouse's hand-over slip for that job). Null when the item has no plan or no such job.
   */
  function whJobArgs(o, it, jobId) {
    const job = it.plan ? plans.jobOf(it.plan, String(jobId || '')) : null;
    if (!job) return null;
    const lines = jobLines(it, it.plan, job, copiesOf(it)); // (#337 Part B: a remake's pieces only)
    const part = { ...it, quantities: lines.map((l) => ({ qty: l.qty, size: l.size, color: l.color })) };
    return { job, item: part, args: whUseArgs(o, part) };
  }
  app.get('/api/admin/queue', requireAdmin, (req, res) => {
    const all = [];
    const whWait = whRoutes.waitingMap(); // wh: the items whose share of the shelf isn't there (never a block)
    for (const order of store.listOrders()) {
      if (order.cancelled) continue; // (a cancelled order's jobs are not made: QA #9)
      // (Paid in advance and not paid yet: waits apart, never printed. QA #24.)
      const unpaid = waitsForPayment(order);
      order.items.forEach((item, i) => all.push({ ...adminItem(order, item, i), delivery: order.delivery || null, ...(unpaid ? { unpaid: true, payment: { method: order.payment.method, status: order.payment.status, dueAt: order.payment.dueAt || null, claim: order.payment.claim || null, ...(paymentWaitingFor(order) ? { approval: true } : {}) } } : {}), ...(whWait.has(item.id) ? { waitingStock: whWait.get(item.id) } : {}) })); // wh: «مستني الخامة»
    }
    // Oldest first. Several items can be on the presses at once, in any order.
    const byAge = (a, b) => a.orderedAt.localeCompare(b.orderedAt) || a.position - b.position;
    // Waiting to print: the job due first comes first (an express order paid to arrive in 2 business days waited under
    // every standard job, 7,000 px down a phone. QA #22), then the oldest.
    const dueBy = (i) => (i.delivery && /^\d{4}-\d{2}-\d{2}$/.test(i.delivery.by || '') ? i.delivery.by : '9999-12-31');
    const byDue = (a, b) => dueBy(a).localeCompare(dueBy(b)) || byAge(a, b);
    // (A job still in Review is listed too: its customer may have paid and sent the screenshot already. QA #46.)
    const awaitingPayment = all.filter((i) => i.unpaid && i.status !== 'shipped').sort(byAge);
    // No printing in house (Management, 3 Dec 2026, #240): three groups by where each job is, not by our own press.
    // «رجعت ومستنية الفحص» (back from a printer or workshop, to check), «عند المطابع والورش» (sent, not back),
    // «مستني يتبعت» (not sent yet; a plain item: straight to packing). The late and express ones first, as before.
    const jobsOf = (i) => (i.plan ? i.plan.jobs.map((j) => j.house).filter(Boolean) : i.house ? [i.house] : []);
    const making = all.filter((i) => ['queued', 'printing'].includes(i.status) && !i.unpaid);
    // (wh: a job back and waiting for the storekeeper's count of our blanks is neither to check yet nor out: it shows
    // once counted. W-103.)
    const counting = (i) => jobsOf(i).length > 0 && jobsOf(i).every((h) => h.state !== 'back' || h.countFirst) && jobsOf(i).some((h) => h.countFirst) && !jobsOf(i).some((h) => h.state === 'away');
    // (QA #327: a piece made in steps, every step back and checked: it waits for «خلصت», with the pieces back to check,
    // not among those not sent yet.)
    const planDone = (i) => Boolean(i.plan && plans.allDone(i.plan));
    const back = making.filter((i) => planDone(i) || jobsOf(i).some((h) => h.state === 'back' && !h.countFirst)).sort(byAge);
    const printing = making.filter((i) => !back.includes(i) && !counting(i) && jobsOf(i).length).sort(byDue);
    const waiting = making.filter((i) => !back.includes(i) && !jobsOf(i).length).sort(byDue);
    const toShip = all.filter((i) => i.status === 'printed').sort(byAge);
    const counts = Object.fromEntries(ITEM_STATUSES.map((s) => [s, all.filter((i) => i.status === s).length]));
    // "Gather and ship orders" (owner's design, QA #42): orders, not items. An order with something finished and
    // nothing shipped yet: complete (every item finished: one ship button) or waiting for an item (no ship button).
    const gather = [];
    for (const order of store.listOrders()) {
      // QA #332: an order already shipped can still have a remade piece («اعملها تاني») finished and checked: it is
      // shipped on its own («سجّل إنها اتشحنت», as in the order panel), so it gets its own card here.
      if (!order.cancelled && order.shipment && order.shipment.shippedAt) {
        order.items.forEach((x, i) => {
          if (!x.again || x.again.shippedAt || x.status !== 'printed') return;
          const a = adminItemBase(order, x, i, coverLink);
          gather.push({
            orderId: order.id, orderNumber: order.number, orderedAt: order.createdAt, delivery: null, again: true,
            customer: adminCustomer(order.customer), shelf: null, shelfWanted: false, done: 1, of: 1, complete: true,
            since: (x.history || []).filter((h) => h.status === 'printed').map((h) => h.at).pop() || x.again.at,
            items: [{ id: x.id, productName: a.productName, status: x.status, house: x.house || null, previewUrl: a.sides[0] && a.sides[0].previewUrl, color: a.color || null, size: a.size || null, quantity: a.quantity || null, copies: x.again.pieces && !(Array.isArray(a.quantities) && a.quantities.length) ? remakePieces.count(x.again.pieces) : a.copies || null, ...(Array.isArray(a.quantities) && a.quantities.length ? { quantities: x.again.pieces ? (remakePieces.cutLines(x, x.again.pieces) || a.quantities) : a.quantities } : {}), ...(x.kind ? { kind: x.kind } : {}) }], // (#337: the new parcel holds only the remade pieces)
            extras: [], giftMessages: [],
          });
        });
        continue;
      }
      if (order.cancelled) continue;
      const its = order.items;
      const done = its.filter((x) => x.status === 'printed');
      if (!done.length || its.some((x) => x.status === 'shipped')) continue;
      const lastDone = done.map((x) => (x.history || []).filter((h) => h.status === 'printed').map((h) => h.at).pop() || order.createdAt).sort();
      gather.push({
        orderId: order.id, orderNumber: order.number, orderedAt: order.createdAt, delivery: order.delivery || null,
        customer: adminCustomer(order.customer), shelf: order.shelf || null, shelfWanted: Boolean(order.shelfWanted),
        done: done.length, of: its.length, complete: done.length === its.length,
        // Waiting for the rest since its first piece was finished.
        since: lastDone[0],
        items: its.map((x, i) => {
          const a = adminItemBase(order, x, i, coverLink);
          return { id: x.id, productName: a.productName, status: x.status, house: x.house || null, previewUrl: a.sides[0] && a.sides[0].previewUrl, color: a.color || null, size: a.size || null, quantity: a.quantity || null, copies: a.copies || null, ...(Array.isArray(a.quantities) && a.quantities.length ? { quantities: a.quantities } : {}), ...(x.kind ? { kind: x.kind } : {}), ...(x.gift ? { gift: x.gift } : {}) }; // (QA #326: the size lines and copies, so the packer packs them all)
        }),
        // Gifts packed with it (a plain extra from stock), and every gift's message for the card in the box.
        extras: (order.extras || []).map((x) => ({ id: x.id, name: x.stockName || x.name, unit: x.unit, qty: x.qty, gift: x.gift })),
        giftMessages: [...new Set([...its, ...(order.extras || [])].filter((x) => x.gift && x.gift.message).map((x) => x.gift.message))],
      });
    }
    // Express first, then the oldest; complete orders before the ones waiting.
    const fast = (g) => (g.delivery && g.delivery.speed === 'express' ? 0 : 1);
    gather.sort((a, b) => Number(b.complete) - Number(a.complete) || fast(a) - fast(b) || a.orderedAt.localeCompare(b.orderedAt));
    // A cancelled order still holding a shelf: "Cancelled: empty shelf 7" until someone says it is empty.
    const emptyShelves = store.listOrders().filter((o) => o.cancelled && o.shelf).map((o) => ({ orderId: o.id, orderNumber: o.number, shelf: o.shelf }));
    const used = store.listOrders().filter((o) => o.shelf).length;
    const shelves = { count: shelfCount(), used, full: used >= shelfCount(), wanting: store.listOrders().filter((o) => o.shelfWanted && !o.cancelled).length };
    res.json({ printing, waiting, back, toShip, counts, awaitingPayment, gather, emptyShelves, shelves });
  });

  /** A team member's over-5% payment waiting for Management under Approvals (it counts only once approved). */
  const paymentWaitingFor = (o) => {
    const a = (store.db.approvals || []).find((x) => x.status === 'pending' && x.action === 'POST /api/admin/orders/:orderId/payments' && String(x.path || '').includes(`/orders/${o.id}/`));
    return a ? { id: a.id, at: a.at, by: a.by && a.by.name, amount: a.body && a.body.amount } : null;
  };
  // All orders a page at a time (QA #34): the dashboard's own filters (public/js/admin-order-filters.js), run here on
  // the same rows, so the search, chips, counts and order are the ones it showed when it had every order.
  let orderFiltersKit = null;
  const orderFilters = () => {
    if (!orderFiltersKit) {
      const ctx = { window: {} };
      require('vm').runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'public', 'js', 'admin-order-filters.js'), 'utf8'), ctx);
      orderFiltersKit = ctx.window;
    }
    return orderFiltersKit;
  };
  /** One page for these filters, with the numbers the controls show (choices in both languages). */
  function ordersPage(all, rawView, who) {
    const win = orderFilters();
    const OF = win.AdminOrderFilters;
    let wanted = null;
    try { wanted = JSON.parse(String(rawView).slice(0, 2000)); } catch (e) { wanted = null; }
    const F = OF.sanitize(wanted);
    const r = OF.apply(all, F, { coupons: who.perms.has('orders.amounts') });
    const choices = {};
    for (const lang of ['en', 'ar']) {
      win.POD = { lang, tr: (v) => (v && typeof v === 'object' ? v[lang] || v.en || '' : v == null ? '' : String(v)) };
      choices[lang] = OF.choices(all);
    }
    delete win.POD;
    // The payments line over the list (QA #30): transfers to check, orders waiting for their money.
    const open = all.filter((o) => o.payment && o.payment.method && o.payment.method !== 'cod' && !o.cancelled && o.payment.status !== 'paid' && o.payment.status !== 'expired');
    // (A transfer recorded and waiting for Management's approval of an overpayment is not one to check: it reads
    // «مستني موافقة الإدارة» everywhere. #282 F14.)
    const check = open.filter((o) => o.payment.status === 'checking' && !o.payment.approvalWaiting).length;
    return { orders: r.list.slice(0, F.limit), view: { allOrders: all.length, matching: r.list.length, counts: r.counts, choices, pay: { check, waiting: open.length - check } } };
  }
  /** Every order as the team sees it, newest first (amounts are taken out by the route for people not allowed them). */
  const adminOrderRows = () => {
    const whNs = whRoutes.noSlipAll(); // wh: the items handed to a printer or workshop with no slip (picture ni-w2), once
    return [...store.listOrders()].reverse().map((o) => ({
    ...publicOrder(o, payFor(o), coverLink),
    // (The team sees the whole payment: each amount, who confirmed it, the screenshots; and a waiting over-5% entry.)
    payment: o.payment ? { ...o.payment, ...(paymentWaitingFor(o) ? { approvalWaiting: paymentWaitingFor(o) } : {}) } : o.payment,
    delivery: o.delivery || null,
    customer: adminCustomer(o.customer),
    items: o.items.map((item, i) => ({ ...adminItem(o, item, i), ...(whNs.has(item.id) ? { noSlip: whNs.get(item.id) } : {}) })), // wh:
    extras: (o.extras || []).map((x) => ({ ...x, name: x.stockName || x.name })), // (#317: the warehouse's name in the dashboard)
    notifications: o.notifications || null,
    // (The team's own: why it was cancelled, refunds, notes. QA #9.)
    cancelled: o.cancelled || null,
    refunds: o.refunds || [],
    teamNotes: o.teamNotes || [],
    // (Whether a customer email really goes now: the refund boxes say so, #278.)
    emailsCustomer: Boolean(o.customer && String(o.customer.email || '').trim() && notify.emailReady()),
  }));
  };
  app.get('/api/admin/orders', requireAdmin, (req, res) => {
    const orders = adminOrderRows();
    // A page for the dashboard's filters (?view=…), or only some orders (?ids=…: a job's order), or all of them.
    if (typeof req.query.view === 'string') return res.json(ordersPage(orders, req.query.view, req.adminWho));
    if (typeof req.query.ids === 'string') {
      const want = new Set(req.query.ids.split(',').slice(0, 200));
      return res.json({ orders: orders.filter((o) => want.has(o.id)) });
    }
    res.json({ orders });
  });

  // ---------- "Today" and the one search box (the dashboard's new layout, owner's design: QA #67) ----------
  // Each person sees only what their roles open: the counts of the screens they can use, money only for people who
  // see money. The numbers are the screens' own: the order chips run the same file the Orders screen runs.
  /** One order as a short row (Today's latest orders, the search box): amounts only for people allowed them. */
  const shortOrder = (o, who, OF) => {
    const st = OF.stageOf(o);
    const pay = o.payment && o.payment.method && o.payment.method !== 'cod' ? o.payment.status || null : null;
    return {
      id: o.id, number: o.number, createdAt: o.createdAt, name: (o.customer && o.customer.name) || '', phone: (o.customer && o.customer.phone) || '',
      stage: st.stage, late: st.late, pay, items: o.items.length,
      ...(who.perms.has('orders.amounts') ? { total: o.total } : {}),
    };
  };
  /** Pictures the shop has for a product (the photo index files), read again when they change. */
  const picIndex = { at: 0, keys: new Set() };
  const picKeys = () => {
    if (Date.now() - picIndex.at < 60e3) return picIndex.keys;
    const keys = new Set();
    for (const dir of ['lifestyle', 'designed']) {
      try { Object.keys(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'public', 'img', dir, 'index.json'), 'utf8'))).forEach((k) => keys.add(k)); } catch (e) { /* no index */ }
    }
    Object.assign(picIndex, { at: Date.now(), keys });
    return keys;
  };
  /**
   * A product with no picture of its own: no photo uploaded, no shop photo of this very product. (One made from another
   * still showing that one's picture has none: the owner's meaning of «من غير صورة», as the Products screen counts it.)
   */
  /** Arabic-Indic and Persian digits as 0-9 (a number typed on an Arabic keyboard). */
  const latinDigits = (v) => String(v || '').replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/[\u06f0-\u06f9]/g, (c) => String(c.charCodeAt(0) - 0x06f0));
  const noPicture = (p) => !(Array.isArray(p.photos) && p.photos.length) && !p.mainPhoto && !picKeys().has(p.id) && !(p.drinkware && (p.drinkware.shootId || p.drinkware.photo));
  const libraryOfOld = new Map();
  app.get('/api/admin/today', adminGate, (req, res) => {
    const who = req.adminWho;
    const has = (perm) => who.perms.has(perm);
    const counts = {};
    const out = { date: accounting.localDay(new Date().toISOString()), name: who.emergency ? null : who.shown || who.name || null, counts };
    // «بلّغ الفريق التقني» (#386, rule 35): Management's card, the open reports and how many stop someone's work.
    if (who.role === 'owner') {
      const reps = store.db.teamReports || [];
      out.reports = { open: reps.filter((r) => teamReports.OPEN.has(r.status)).length, stop: reps.filter(teamReports.stopping).length };
      // (A card in «محتاج منك دلوقتي» only while one stops someone's work; otherwise a quiet number.)
      counts.reportsUrgent = out.reports.stop > 0 ? out.reports.open : 0;
      counts.reportsOpen = out.reports.open;
    }
    // wh: the storekeeper's «اليوم» (#288, card 6): what waits for them in «المخزن», by their ticks and places.
    if ((who.roles || []).includes('warehouse')) { const w = whRoutes.todayCounts(store.db, who); if (w) out.wh = w; }
    if (has('orders.view')) {
      const OF = orderFilters().AdminOrderFilters;
      const rows = adminOrderRows();
      const r = OF.apply(rows, OF.sanitize({}), { coupons: false });
      const live = store.listOrders().filter((o) => !o.cancelled);
      const items = live.flatMap((o) => o.items.map((it) => ({ it, unpaid: waitsForPayment(o) })));
      const today = out.date;
      // (Designs, as the Review badge counts them: each one waiting for the shop's check.)
      if (has('review.view')) counts.review = items.filter((x) => x.it.status === 'review').length;
      Object.assign(counts, {
        late: r.counts.late || 0,
        fresh: r.counts.received || 0,
        // (QA #332: plus a remade piece of an order already shipped, finished and checked: it ships on its own.)
        ready: (r.counts.ready || 0) + live.reduce((n, o) => n + (o.shipment && o.shipment.shippedAt ? o.items.filter((x) => x.again && !x.again.shippedAt && x.status === 'printed').length : 0), 0),
        waitingCustomer: r.counts.customer || 0,
        // «الإنتاج»'s groups (no printing in house, #240): not sent yet, and at printers & workshops (not back yet).
        toMake: items.filter((x) => ['queued', 'printing'].includes(x.it.status) && !x.unpaid && !tripsOut(x.it).length && !(x.it.plan && plans.allDone(x.it.plan))).length, // (QA #327: all steps checked is not "to send")
        printing: items.filter((x) => ['queued', 'printing'].includes(x.it.status) && !x.unpaid && tripsOut(x.it).length && !tripsOut(x.it).some((h) => h.state === 'back')).length,
        // (wh: a job waiting for the storekeeper's count isn't to check yet: W-103.)
        houseBack: items.flatMap((x) => tripsOut(x.it)).filter((h) => h.state === 'back' && !h.countFirst).length
          + items.filter((x) => ['queued', 'printing'].includes(x.it.status) && x.it.plan && plans.allDone(x.it.plan)).length, // (QA #327)
        // («عند المطابع والورش»: past the day agreed with the printing house, and not ready yet.)
        houseLate: items.flatMap((x) => tripsOut(x.it)).filter((h) => h.state === 'away' && h.step !== 'ready' && h.due && h.due < finToday()).length,
        // (#123 1.1: out at a printer or workshop for a day after the customer's; 1.2: a sample photo waiting for our check.)
        houseAfterCustomer: live.flatMap((o) => o.items.flatMap((it) => tripsOut(it).filter((h) => h.state === 'away' && h.due && o.delivery && o.delivery.by && h.due > String(o.delivery.by).slice(0, 10)))).length,
        sampleArrived: items.flatMap((x) => tripsOut(x.it)).filter((h) => h.state === 'away' && h.needsSample && (h.samples || []).length && !h.sample).length,
        // "Gather and ship" orders still waiting for an item (something finished, not all, nothing shipped).
        waitingItem: live.filter((o) => !(o.shipment && o.shipment.shippedAt) && o.items.some((x) => x.status === 'printed') && !o.items.every((x) => x.status === 'printed') && !o.items.some((x) => x.status === 'shipped')).length,
        shippedToday: store.listOrders().filter((o) => o.shipment && o.shipment.shippedAt && accounting.localDay(o.shipment.shippedAt) === today).length,
        last24: live.filter((o) => Date.now() - Date.parse(o.createdAt) < 864e5).length,
        shelves: { used: store.listOrders().filter((o) => o.shelf).length, count: shelfCount() },
      });
      if (has('orders.amounts') || has('payments')) {
        const pay = ordersPage(rows, '{}', who).view.pay;
        Object.assign(counts, { transfers: pay.check, unpaidOrders: pay.waiting });
      }
      out.latest = rows.slice(0, 6).map((o) => shortOrder(o, who, OF));
      // «الأرقام» (Management's approved picture, 30 Nov): what is in the works now, and today's, this week's, this
      // month's and this year's counts; no amounts.
      out.numbers = stats.numbersOf({ live, dayOf: finance.dayOf, today: finToday() });
    }
    const ap = approvalCounts(who);
    if (has('approvals')) counts.approvals = ap.pendingApprovals;
    // Returned made pieces waiting for Management's decision (kept as ready-made, or waste: owner, 3 Dec, W-95).
    if (who.role === 'owner') counts.returnsWaiting = require('./wh-control').returnsWaiting(store.db);
    if (who.role !== 'owner') {
      counts.myPending = ap.myPending;
      // A team member's latest changes and where each stands (Catalogue's "Your latest changes").
      out.mine = approvalsAll().filter((a) => a.by && a.by.id === who.id).slice(-5).reverse()
        .map((a) => ({ id: a.id, status: a.status, at: a.at, summary: a.summary || null }));
    }
    const selling = PRODUCTS.filter((p) => p.status !== 'removed');
    if (has('accounts.view')) {
      counts.noCosts = selling.filter((p) => !(store.db.costs && store.db.costs[p.id])).length;
      // This month in Cairo, as Accounts shows it.
      const t = accounting.report({ orders: store.listOrders(), costs: store.db.costs, expenses: store.db.expenses, settings: store.db.accountSettings, jobCharges: store.db.jobCharges, stockMoves: store.db.stockMoves, stockLots: store.db.stockLots, materials: store.db.materials, recipes: store.db.recipes, cashMoves: store.db.cashMoves, from: `${out.date.slice(0, 8)}01`, to: out.date }).totals;
      // (Expenses: all that was paid this month, those for costs the orders already count too. QA, 29 Nov: a materials
      // expense showed 0 here.)
      out.money = { paid: accounting.round2(t.paid), unpaid: accounting.round2(t.unpaid), expenses: accounting.round2(t.expenses + (t.expensesInOrders || 0)), net: t.netProfit, rough: t.missingCosts > 0 };
    }
    // The finance panel (part 4): what needs Finance today (bills overdue or due within 7 days, jobs without a price) and,
    // for Operations and Finance, materials running low (a warning, never a block).
    if (has('payables')) {
      const today = finToday();
      let overdue = 0;
      let dueSoon = 0;
      let overdueParties = 0;
      for (const p of finance.partiesOf(store.db)) {
        const sum = finance.partySummary(store.db, p, today);
        overdue += sum.overdue;
        dueSoon += sum.dueSoon;
        if (sum.overdue > 0.004) overdueParties += 1;
      }
      counts.billsOverdue = overdueParties;
      counts.jobsUnpriced = (store.db.jobCharges || []).filter((c) => !c.void && c.priced === false).length;
      out.payables = { overdue: finance.round2(overdue), dueSoon: finance.round2(dueSoon) };
    }
    // Running low, each kind on its own (blanks vs production supplies, owner 3 Dec, #202: never one count for both).
    if (has('stock')) {
      const low = stock.lowStock(store.db).map((m) => warehouse.kindOf(store.db, m));
      counts.lowBlanks = low.filter((k) => k === 'blank').length;
      counts.lowSupplies = low.filter((k) => k === 'supply').length;
      counts.lowPackaging = low.filter((k) => k === 'packaging').length;
    }
    // Customers' problem reports (Get help): new ones, all still open (Today's card and the menu's badge: issue #90), and
    // how many of the open ones have waited more than a working day with no reply from us on the report. A working
    // day is Sunday to Thursday in Cairo (as deliveries count them): sent on one, the same hour of the next one has
    // passed; sent on a Friday or a Saturday, the whole of the next working day has.
    if (has('orders.view')) {
      const all = store.listOrders().flatMap((o) => o.problems || []);
      const open = all.filter((p) => p.status !== 'solved');
      const wallFmt = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
      const wall = (d) => { const x = Object.fromEntries(wallFmt.formatToParts(new Date(d)).map((q) => [q.type, q.value])); return `${x.year}-${x.month}-${x.day}T${x.hour}:${x.minute}:${x.second}`; };
      const nowWall = wall(Date.now());
      const overADay = (at) => {
        if (!at || Number.isNaN(Date.parse(at))) return false;
        const sent = wall(at);
        const weekday = new Date(`${sent.slice(0, 10)}T12:00:00Z`).getUTCDay();
        const next = businessDaysAfter(at, 1);
        return weekday === 5 || weekday === 6 ? nowWall.slice(0, 10) > next : nowWall > `${next}T${sent.slice(11)}`;
      };
      counts.problemsNew = all.filter((p) => p.status === 'new').length;
      counts.problemsOpen = open.length;
      counts.problemsLate = open.filter((p) => !(p.notes || []).some((x) => x.by === 'shop') && overADay(p.at)).length;
    }
    // (Only once the cash book has started: opening Today doesn't start it.)
    if (has('cash') && store.db.finSettings && store.db.finSettings.startDate) out.cashNow = finance.round2(finance.placeBalances(store.db, finance.cashMoves(store.db, finStart())).reduce((n, x) => n + x.balance, 0));
    if (has('catalog.view')) {
      counts.productsLive = selling.filter((p) => p.status !== 'hidden').length;
      counts.noPhoto = selling.filter(noPicture).length;
    }
    if (has('library.view')) {
      const designs = library.all().filter((d) => !d.deleted);
      counts.designs = designs.filter((d) => !d.hidden).length;
      counts.pausedDesigns = designs.filter((d) => d.hidden).length;
    }
    // «الأرقام» for Catalogue (Management's approved picture and answers, 1 Dec): products and ready designs, counts only.
    // (Whoever sees orders has the orders' «الأرقام» card instead.)
    if (has('catalog.view') && !has('orders.view')) {
      // (Designs made before 1 Dec don't say which ready design they came from: their saved editor does, read once.)
      const libraryOf = (it) => {
        const d = store.getDesign(it.designId);
        if (!d) return null;
        if (d.fromLibrary || d.readyFrom) return d.fromLibrary || d.readyFrom;
        if (!libraryOfOld.has(d.id)) {
          let id = null;
          try {
            const ed = JSON.parse(fs.readFileSync(store.designFile(d.id, 'editor.json'), 'utf8'));
            const ids = [...new Set(Object.values(ed || {}).map((x) => x && x.library).filter((x) => typeof x === 'string'))];
            id = ids.length === 1 ? ids[0] : null;
          } catch (e) { /* no editor saved */ }
          libraryOfOld.set(d.id, id);
        }
        return libraryOfOld.get(d.id);
      };
      const designName = (id) => { const d = library.get(id); return d && d.name ? d.name : null; };
      out.catalogue = stats.catalogueOf({
        live: store.listOrders().filter((o) => !o.cancelled),
        products: selling.map((p) => ({ id: p.id, name: p.name, live: p.status !== 'hidden', addedOn: p.createdAt ? finance.dayOf(p.createdAt) : null })),
        now: { live: selling.filter((p) => p.status !== 'hidden').length, off: selling.filter((p) => p.status === 'hidden').length, noPhoto: selling.filter(noPicture).length, ...(has('library.view') ? { designs: counts.designs } : {}) },
        dayOf: finance.dayOf, today: finToday(), libraryOf, designName,
      });
    }
    res.json(out);
  });
  app.get('/api/admin/search', adminGate, (req, res) => {
    const who = req.adminWho;
    const has = (perm) => who.perms.has(perm);
    const q = String(req.query.q || '').trim().slice(0, 80);
    const out = { q };
    // (One letter finds everything: two at least, or one digit for an order number.)
    if (q.length < 2 && !/\d/.test(latinDigits(q))) return res.json(out);
    if (has('orders.view')) {
      const OF = orderFilters().AdminOrderFilters;
      // (Nothing to look for, "--" or "+20" half typed: no orders, not every order.)
      let list = OF.parseQuery(q).words.length ? OF.apply(adminOrderRows(), OF.sanitize({ q }), { coupons: has('orders.amounts') }).list : [];
      // A product code (#136, «1001-02-02», or the start of one): the orders with an item of it too, after the rest.
      // (A bare «1001» is an order's number first: orders by code only once a colour or size is typed, «1001-02».)
      const code = skus.readCode(q);
      if (code && code.includes('-')) {
        const ids = new Set(store.listOrders().filter((o) => o.items.some((it) => { const x = itemSkus(it); return [x.sku, ...(x.skuLines || []).map((l) => l.sku)].some((c) => c && (c === code || c.startsWith(`${code}-`))); })).map((o) => o.id));
        const have = new Set(list.map((o) => o.id));
        list = [...list, ...adminOrderRows().filter((o) => ids.has(o.id) && !have.has(o.id))];
      }
      out.orderCount = list.length;
      // (#150 point 4: an order found by a product code says which item, colour, size and code matched.)
      const typed = code && code.includes('-') ? code : '';
      out.orders = list.slice(0, 6).map((o) => {
        const m = typed && OF.codeMatch(o, typed);
        return { ...shortOrder(o, who, OF), ...(m ? { matched: { name: m.item.productName, color: m.line.color ? { name: m.line.color.name } : null, size: m.line.size ? { label: m.line.size.label } : null, qty: m.line.qty, sku: m.sku, more: m.more } } : {}) };
      });
    }
    if (has('customers.view')) {
      const lower = q.toLowerCase();
      let digits = latinDigits(q).replace(/\D/g, '');
      digits = digits.replace(/^(00)?20(?=1)/, '0');
      const orders = store.listOrders();
      // Each word in the name or the email, in any order ("fathy salma" finds Salma Fathy), or the number in the phone.
      const words = looseName(q).split(' ').filter((w) => /[\p{L}\p{N}]/u.test(w));
      const found = customerList().filter((c) => {
        const text = `${looseName(c.name)} ${(c.email || '').toLowerCase()}`;
        return (words.length && words.every((w) => text.includes(w))) || (c.email || '').toLowerCase().includes(lower) || (digits.length >= 3 && String(c.phone || '').includes(digits));
      });
      out.customerCount = found.length;
      out.customers = found.slice().sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt))).slice(0, 5).map((c) => ({
        id: c.id, name: c.name || '', phone: c.phone || '', email: c.email || '',
        // (The account's own orders; guest ones with the same mobile apart until the number is confirmed: #57.)
        ...(({ own, samePhone }) => ({ orders: own.length, ...(samePhone.length ? { samePhone: samePhone.length } : {}) }))(ordersOfAccount(c, orders)),
      }));
    }
    if (has('catalog.view')) {
      const k = looseName(q);
      // (Its product code too, #136: «1001» or «1001-02-02» finds the T-shirt, first.)
      const code = skus.readCode(q);
      const byCode = code ? PRODUCTS.filter((p) => p.status !== 'removed' && String((skus.numbersOf(store.db, p) || {}).n) === code.split('-')[0]) : [];
      const found = [...byCode, ...PRODUCTS.filter((p) => p.status !== 'removed' && !byCode.includes(p) && (String(p.id).toLowerCase().includes(q.toLowerCase()) || [p.name && p.name.en, p.name && p.name.ar].some((n) => n && looseName(n).includes(k))))];
      out.productCount = found.length;
      out.products = found.slice(0, 5).map((p) => ({ id: p.id, name: p.name, category: p.category, status: p.status || 'live', ...(skus.numbersOf(store.db, p) ? { sku: String(skus.numbersOf(store.db, p).n) } : {}) }));
    }
    res.json(out);
  });

  // ---------- The order page as the team sees it (a link that works for 30 minutes) ----------
  // The dashboard asks for a link; the order page shows the order as the customer sees it, without the
  // amounts for people not allowed them, and without the customer's buttons. The link holds no secret of
  // the customer's (an order's key never reaches the dashboard). It is signed (any copy of the app can check
  // it, also after a restart), works only in the browser that asked for it (an HttpOnly cookie), and every use
  // checks the sign-in that made it again: signed out, switched off or a changed role ends it at once.
  const TEAM_VIEW_MS = 30 * 60e3;
  const TEAM_COOKIE = 'pod_tv';
  const TEAM_TICKET_RE = /^([A-Za-z0-9_-]{20,600})\.([A-Za-z0-9_-]{43})$/;
  app.post('/api/admin/orders/:orderId/team-view', requireAdmin, (req, res) => {
    const order = UUID_RE.test(req.params.orderId) && store.getOrder(req.params.orderId);
    if (!order) throw new HttpError(404, 'orderNotFound');
    const who = req.adminWho;
    const token = security.bearer(req);
    if (!token || who.approvalId) throw new HttpError(401, 'signInAgain');
    // This browser's mark (made once per browser session), so the link works only here.
    let mark = cookieOf(req, TEAM_COOKIE);
    if (!/^[A-Za-z0-9_-]{32}$/.test(mark)) {
      mark = crypto.randomBytes(24).toString('base64url');
      res.append('Set-Cookie', `${TEAM_COOKIE}=${mark}; Path=/api/orders; HttpOnly; SameSite=Strict${isHttps(req) ? '; Secure' : ''}`);
    }
    const exp = Date.now() + TEAM_VIEW_MS;
    const body = Buffer.from(JSON.stringify({
      o: order.id, e: exp, k: who.emergency ? 'o' : 's', i: who.id, g: who.emergency ? 0 : ((staffAll().find((u) => u.id === who.id) || {}).gen || 0),
      x: parseInt(token.split('.')[0], 36) || 0, h: sha(token), b: sha(mark).slice(0, 32),
    })).toString('base64url');
    const ticket = `${body}.${auth.sign(`team-view.${body}`)}`;
    const q = `id=${encodeURIComponent(order.id)}&team=${ticket}`;
    res.json({ link: `/order?${q}`, invoice: who.perms.has('orders.amounts') ? `/invoice?${q}` : null, expiresAt: new Date(exp).toISOString() });
  });
  /** The person a team link was made for, as they are now (null: the link is over, or not this browser's). */
  function teamViewer(req, orderId) {
    const m = TEAM_TICKET_RE.exec(String(req.get('x-team-view') || ''));
    if (!m || !sameSecret(m[2], auth.sign(`team-view.${m[1]}`))) return null;
    let t;
    try { t = JSON.parse(Buffer.from(m[1], 'base64url').toString('utf8')); } catch (e) { return null; }
    const now = Date.now();
    if (!t || t.o !== orderId || !(t.e > now) || !(t.x > now)) return null;
    const mark = cookieOf(req, TEAM_COOKIE);
    if (!/^[A-Za-z0-9_-]{32}$/.test(mark) || !sameSecret(sha(mark).slice(0, 32), String(t.b || ''))) return null;
    // The sign-in that made it: not signed out since (any copy of the app sees that), not expired.
    if (typeof t.h !== 'string' || auth.revoked()[t.h]) return null;
    let who = null;
    if (t.k === 'o') who = emergencyWho();
    else if (t.k === 's') {
      const u = staffList().find((x) => x.id === t.i);
      if (u && (u.gen || 0) === t.g) who = whoOf(u);
    }
    if (!who || !who.perms.has('orders.view')) return null;
    return { who, exp: t.e };
  }
  app.get('/api/orders/:id/team', (req, res) => {
    res.set('Cache-Control', 'no-store');
    const order = UUID_RE.test(req.params.id) && store.getOrder(req.params.id);
    const t = order && teamViewer(req, order.id);
    if (!t) throw new HttpError(401, 'teamViewOver');
    const amounts = t.who.perms.has('orders.amounts');
    const view = {
      ...publicOrder(order, payFor(order), coverLink),
      team: { amounts, owner: t.who.role === 'owner', expiresAt: new Date(t.exp).toISOString() },
      // An owner can pass the customer their own link again (a guest who lost the email).
      ...(t.who.role === 'owner' && order.linkKey ? { customerLink: notify.orderLink(linkBase(req), order) || `/order?id=${encodeURIComponent(order.id)}&k=${encodeURIComponent(order.linkKey)}` } : {}),
    };
    res.json(amounts ? view : roles.withoutAmounts(view));
  });

  // Redraw a book's pages again (after fixing the AI key, or if the shop wants a fresh try).
  // { only: 'failed' }: the pages that stayed as the preview are tried again (the work team may: a few images the
  // book was meant to have). Without it every page is painted again, the cover too: 12 to 14 paid images and the
  // customer approves the book again, so that is Management's (QA #100: it was one tap for anyone).
  // Never once printing has started: the pages swapped under the printer, the PDF was refused and the job stuck.
  app.post('/api/admin/items/:itemId/redraw', requireAdmin, express.json({ limit: '1kb' }), (req, res) => {
    const found = store.findItem(req.params.itemId);
    if (!found || found.item.kind !== 'book') throw new HttpError(404, 'itemNotFound');
    const { order, item } = found;
    const failedOnly = (req.body || {}).only === 'failed';
    if (!failedOnly && req.adminWho && req.adminWho.role !== 'owner') throw new HttpError(403, 'redrawAllOwner');
    if (order.cancelled) throw new HttpError(409, 'orderCancelled');
    if (['printing', 'printed', 'shipped'].includes(item.status)) throw new HttpError(409, 'redrawStarted');
    if (item.redraw && ['queued', 'running', 'waiting'].includes(item.redraw.status)) throw new HttpError(409, 'redrawRunning');
    if (failedOnly && !(item.redraw && (item.redraw.failed || []).length)) throw new HttpError(409, 'redrawNoneFailed');
    if (!cartoon.enabled()) throw new HttpError(400, 'aiOff');
    queueRedraw(order, item, failedOnly ? { retry: true } : { force: true });
    res.locals.summary = failedOnly
      ? enAr(`Tried the pages kept as preview again, order #${order.number}`, `جرّب تاني الصفحات اللي فضلت زي المعاينة، الطلب \u2066#${order.number}\u2069`)
      : enAr(`Drew every page of a book again, order #${order.number}`, `رسم كل صفحات كتاب من جديد، الطلب \u2066#${order.number}\u2069`);
    res.json({ ok: true, redraw: item.redraw });
  });
  /** Made by nobody (no printing in house, #240): a plain item, or one filled by a returned ready-made piece («منتج جاهز
   * (مرتجع)», the only ready-made pieces: owner, 3 Dec evening). */
  const madeByNobody = (it) => it.kind === 'blank' || (store.db.stockNotes || []).some((n) => n.type === 'issue' && n.ready && n.itemId === it.id && n.status !== 'undone');
  /** Sent to a printer or workshop (now, or before it came back): it or a job of its plan has a trip. */
  // (Its trip now, or the one it came back from when «سليمة ✓» is taken back from the toast; not an earlier trip kept for
  // the statistics: one made again («فيه مشكلة: يتعاد», or after delivery) goes back to "not sent yet" and is sent again.)
  const sentOut = (it) => Boolean(it.house || it.houseDone || (it.plan && it.plan.jobs.some((j) => j.house || (j.trips || []).length)));
  // #337 (R4, Management 5 Dec 2026): the charge of making the chosen pieces again at our cost, shown in the step before
  // pressing, to Management only. The same number the send will charge: the last maker's price list over those pieces.
  // { count, amount, price, noPrice, houseName }; refused for anyone but Management (the step shows no amount to them).
  // #337 R2: every name of an item's list (also once shipped, all of them, up to 1,000), for the remake's step and the check.
  app.get('/api/admin/items/:itemId/names', requireAdmin, (req, res) => {
    const found = store.findItem(req.params.itemId);
    if (!found) throw new HttpError(404, 'itemNotFound');
    const rows = listRows(found.item);
    if (!rows) throw new HttpError(404, 'notFound');
    res.json({ count: rows.length, rows });
  });
  app.post('/api/admin/items/:itemId/remake-cost', requireAdmin, express.json({ limit: '8kb' }), (req, res) => {
    if (!req.adminWho || req.adminWho.role !== 'owner') throw new HttpError(403, 'ownerOnly');
    const found = store.findItem(req.params.itemId);
    if (!found) throw new HttpError(404, 'itemNotFound');
    const { item } = found;
    // (#337 Part B: a work plan's job at its check: its part's pieces, priced at that job's printer or workshop, for its step.)
    const job = (req.body || {}).jobId && item.plan ? plans.jobOf(item.plan, String((req.body || {}).jobId)) : null;
    if ((req.body || {}).jobId && !job) throw new HttpError(404, 'planJob');
    if (job) {
      const c = jobTakesPieces(item, item.plan, job) ? remakePieces.clean(item, (req.body || {}).pieces, { within: jobKeyLines(item, item.plan, job) }) : { pieces: null };
      if (c.error) throw new HttpError(409, 'remakePieces', { button: REMAKE_BUTTON.plan[langOf(req) === 'ar' ? 'ar' : 'en'] });
      const h = job.house || (job.trips || []).filter((x) => x && x.houseId).slice(-1)[0] || null;
      const as = c.pieces ? { ...job, done: false, redos: [...(job.redos || []), { src: 'check', pieces: c.pieces }] } : job;
      const cost = h && h.houseId ? jobListCost(item, h.houseId, item.plan, as, item.plan.steps.find((x) => x.id === job.step)) : null;
      const count = jobKeyLines(item, item.plan, as).reduce((n, l) => n + l.qty, 0);
      const priced = Boolean(cost && cost.priced);
      return res.json({ count, amount: priced ? cost.amount : null, price: priced ? round2(cost.amount / Math.max(1, count)) : null, noPrice: !priced, houseName: h ? h.houseName || null : null });
    }
    // (#337 R2: a names list's `rows` or a photo set's `prints`, as the remake will take them.)
    const tkind = remakeTicks.kindOf(item);
    let c;
    if (tkind === 'names' && Array.isArray((req.body || {}).rows)) {
      const all = listRows(item) || [];
      const r = remakeTicks.cleanRows(req.body.rows, all.length);
      if (r.error) throw new HttpError(409, 'remakePieces', { button: REMAKE_BUTTON.problems[langOf(req) === 'ar' ? 'ar' : 'en'] });
      c = { pieces: rowsToPieces(item, r.rows, all) };
    } else if (tkind === 'photos' && Array.isArray((req.body || {}).prints)) {
      const r = remakeTicks.cleanPhotos(item, req.body.prints);
      if (r.error) throw new HttpError(409, 'remakePieces', { button: REMAKE_BUTTON.problems[langOf(req) === 'ar' ? 'ar' : 'en'] });
      c = { pieces: null, prints: r.photos };
    } else c = remakePieces.takesPieces(item) ? remakePieces.clean(item, (req.body || {}).pieces, { within: item.house && item.house.state === 'back' && item.redo && item.redo.pieces ? item.redo.pieces : null }) : { pieces: null };
    if (c.error) throw new HttpError(409, 'remakePieces', { button: REMAKE_BUTTON.problems[langOf(req) === 'ar' ? 'ar' : 'en'] });
    const maker = lastMaker(item);
    const cut = c.prints ? cutForRedo(item, { prints: c.prints }) : c.pieces ? remakePieces.cutItem(item, c.pieces) : item;
    const cost = maker && maker.houseId ? jobListCost(cut, maker.houseId, null, null, null) : null;
    const count = c.prints ? remakeTicks.photoCopies(c.prints) : c.pieces ? remakePieces.count(c.pieces) : remakePieces.units(item);
    const priced = Boolean(cost && cost.priced);
    // (`price`: one piece's (or pack's) share, for «(١ × ٧٠ ج.م.)».)
    res.json({ count, amount: priced ? cost.amount : null, price: priced ? round2(cost.amount / Math.max(1, count)) : null, noPrice: !priced, houseName: maker ? maker.houseName : null });
  });
  app.patch('/api/admin/items/:itemId', requireAdmin, express.json(), (req, res) => {
    const { status, process: method } = req.body || {};
    const found = store.findItem(req.params.itemId);
    if (!found) throw new HttpError(404, 'itemNotFound');
    const { order, item } = found;
    if (order.cancelled) throw new HttpError(409, 'orderCancelled'); // (QA #9)
    // Paid in advance and not paid yet: not printed (QA #24).
    if (status !== undefined && status !== 'queued' && waitsForPayment(order)) throw new HttpError(409, 'notPaidYet');
    if (method !== undefined) {
      // Switch an item between DTG and DTF (for products that allow both).
      const allowed = getProduct(item.productId)?.methods || [];
      // Embroidered items stay embroidered: the stitch file can't be printed instead.
      if (item.process === 'embroidery' && method !== 'embroidery') throw new HttpError(400, 'badProcess', { list: 'embroidery' });
      if (!allowed.includes(method)) throw new HttpError(400, 'badProcess', { list: allowed.join(', ') });
      if (item.process !== method) {
        // The print PDFs made before name the old method on their label: made again on the next download.
        const d = store.getDesign(item.designId);
        for (const sd of (d && d.sides) || []) {
          for (const f of Object.values(FORMATS)) if (f.ext === 'pdf' && !f.make) fs.rmSync(store.designFile(d.id, f.file(sd.id)), { force: true });
        }
      }
      item.process = method;
      store.save();
      if (status === undefined) return res.json(adminItem(order, item, order.items.indexOf(item)));
    }
    if (!ITEM_STATUSES.includes(status)) throw new HttpError(400, 'badStatus', { list: ITEM_STATUSES.join(', ') });
    // (A button on a list that's out of date: someone else moved the job meanwhile. QA admin round.)
    const from = (req.body || {}).from;
    // Checked and changed under the lock with the latest data: the last two jobs marked shipped at the same moment on
    // two copies of the app both see the order complete there (it stayed "not shipped" before. QA 26 Nov).
    let first = false;
    let againOut = false;
    let redone = null;
    const cur = store.mutate(() => {
      const now = store.findItem(req.params.itemId);
      if (!now) throw new HttpError(404, 'itemNotFound');
      const { order: o, item: it } = now;
      // (Cancelled or still unpaid on the latest order: a cancel on another copy in the same second. QA #49.)
      if (o.cancelled) throw new HttpError(409, 'orderCancelled');
      if (status !== 'queued' && waitsForPayment(o)) throw new HttpError(409, 'notPaidYet');
      if (typeof from === 'string' && from !== it.status) throw new HttpError(409, 'jobMoved');
      // A job waiting for review or for the customer's approval is cleared from the Review tab, not here.
      if (REVIEW_STATUSES.includes(it.status) && status !== it.status) throw new HttpError(409, 'notApproved');
      // A corrected file for it is being processed (it then waits for the customer's approval): not now (QA 25 Nov).
      if (replacingItems.has(it.id) && status !== it.status) throw new HttpError(409, 'fileBeingReplaced');
      // A planned item is finished when every job of every step is back and checked (Management, 30 Nov).
      if (status === 'printed' && it.status !== 'printed' && it.plan && !plans.allDone(it.plan)) throw new HttpError(409, 'planNotDone');
      // No printing in house (Management, 3 Dec 2026, #240): every made item is made at a printer or workshop. It is
      // «at the printer» (printing) from the day it is sent, and done (printed) only once it is back and checked (or every
      // job of its plan is). A plain item and a ready-made piece from stock are made by nobody: done directly.
      if (status !== it.status && !madeByNobody(it)) {
        if (status === 'printed' && it.status !== 'shipped' && !(it.house && it.house.state === 'back') && !(it.plan && plans.allDone(it.plan))) throw new HttpError(409, 'backFirst');
        if (status === 'printed' && it.status !== 'printed' && !it.plan && it.house && it.house.state === 'back' && whRoutes.countWait(store.db, it.id, null)) throw new HttpError(409, 'waitsCount'); // wh: count first (W-103)
        // (A shipped piece's trip, kept by the shipping box, is over: made again, it is sent again first.)
        if (status === 'printing' && !sentOut(it.status === 'shipped' ? { ...it, houseDone: null } : it)) throw new HttpError(409, 'sendFirst');
      }
      // Shipped only once it is done (back and checked, or ready for a plain item): shipping straight from «at the
      // printer» skipped the plan's check and the blank taken from stock (#245).
      if (status === 'shipped' && it.status !== 'shipped' && it.status !== 'printed') throw new HttpError(409, it.plan && !plans.allDone(it.plan) ? 'planNotDone' : 'notMadeYet');
      const prevStatus = it.status;
      const houseBefore = it.house;
      // #337 (Management, 5 Dec 2026): «اعملها تاني» by piece. `redoPieces` [{ key, qty }] says which pieces are made again;
      // only those are sent, charged and checked. Checked here whatever the screen sent (build note, "Server" point 2).
      let redoPick = null;
      // #337 R2: a names list or a photo set: which names (`redoRows`, from 0) or photos (`redoPrints`, [{ n, copies }]) are
      // made again; kept on `redo` (and `again`) as `rows` (each with its name) or `prints`; a names list's `redoPick` is
      // worked out from its rows, so the send, the charge and the stock read one shape.
      let redoTicks = null;
      let redoShare = null;
      const reasonGiven = Boolean(String((req.body || {}).redoReason || '').trim());
      const listNow = status === 'queued' && reasonGiven && it.merge ? listRows(it) : null;
      const tk = status === 'queued' && reasonGiven ? remakeTicks.kindOf(it, listNow ? listNow.length : undefined) : null;
      // (#340 F3 g5, checked before anything changes: where the problem is, on an item with finishes back from its maker.)
      const redoWhere = status === 'queued' && it.house && it.house.state === 'back' && reasonGiven ? redoWhereOf(it, (req.body || {}).redoWhere) : null;
      if (status === 'queued' && reasonGiven) {
        const rawPick = (req.body || {}).redoPieces;
        const atCheck = Boolean(it.house && it.house.state === 'back');
        const fromDone = it.status === 'printed' || it.status === 'shipped';
        const btn = (k) => REMAKE_BUTTON[k][langOf(req) === 'ar' ? 'ar' : 'en'];
        if (!atCheck && !fromDone && it.redo && tk) {
          // (R2: names or photos already being made again: the same, or others while that remake is out.)
          const raw = tk === 'names' ? (req.body || {}).redoRows : (req.body || {}).redoPrints;
          const c = tk === 'names' ? (listNow ? remakeTicks.cleanRows(raw, listNow.length) : { error: 1 }) : remakeTicks.cleanPhotos(it, raw);
          const outside = tk === 'names' ? c.rows && it.redo.rows && !remakeTicks.rowsInside(c.rows, it.redo.rows.map((r) => r.i)) : c.photos && it.redo.prints && !remakeTicks.photosInside(c.photos, it.redo.prints);
          if (outside) throw new HttpError(409, 'remakeStillOut', { name: (it.productName && (it.productName[langOf(req)] || it.productName.en)) || '', button: btn('problems') });
          throw new HttpError(409, 'remakePieces', { button: btn('problems') });
        }
        if ((atCheck || fromDone) && tk) {
          const raw = tk === 'names' ? (req.body || {}).redoRows : (req.body || {}).redoPrints;
          if (raw == null) {
            if (fromDone) throw new HttpError(400, 'badRequest');
            // At the check without ticks: what came back (a remake's own names or photos), never the whole list again.
            redoTicks = it.redo && it.redo.rows ? { rows: it.redo.rows } : it.redo && it.redo.prints ? { prints: it.redo.prints } : null;
          } else if (tk === 'names') {
            const c = listNow ? remakeTicks.cleanRows(raw, listNow.length, { within: atCheck && it.redo && it.redo.rows ? it.redo.rows.map((r) => r.i) : null }) : { error: 'rows' };
            // (A list corrected since: its rows may be other names now. Open point 4.)
            const v = (store.getDesign(it.designId) || {}).version || 1;
            if (c.error || (it.redo && it.redo.listVersion && it.redo.listVersion !== v && atCheck)) throw new HttpError(409, 'remakePieces', { button: btn(atCheck ? 'check' : 'problems') });
            redoTicks = remakeTicks.allRows(c.rows, listNow.length) ? null : { rows: remakeTicks.rowsWithNames(c.rows, listNow), listVersion: v };
          } else {
            const c = remakeTicks.cleanPhotos(it, raw, { within: atCheck && it.redo && it.redo.prints ? it.redo.prints : null });
            if (c.error) throw new HttpError(409, 'remakePieces', { button: btn(atCheck ? 'check' : 'problems') });
            redoTicks = remakeTicks.allPhotos(it, c.photos) ? null : { prints: c.photos };
          }
          if (redoTicks && redoTicks.rows) {
            redoPick = rowsToPieces(it, redoTicks.rows.map((r) => r.i), listNow);
            redoShare = redoTicks.rows.length / Math.max(1, listNow.length);
          } else if (redoTicks && redoTicks.prints) {
            redoShare = remakeTicks.photoCopies(redoTicks.prints) / Math.max(1, remakeTicks.photoCopies(it.photos));
          }
        }
        if (!atCheck && !fromDone && it.redo) {
          // Already being made again (a second press, two people at once, or her other pieces while the first remake is out).
          const c = Array.isArray(rawPick) ? remakePieces.clean(it, rawPick) : null;
          const out = it.redo.pieces || null;
          if (c && c.pieces && out && !remakePieces.inside(c.pieces, out)) throw new HttpError(409, 'remakeStillOut', { name: (it.productName && (it.productName[langOf(req)] || it.productName.en)) || '', button: REMAKE_BUTTON.problems[langOf(req) === 'ar' ? 'ar' : 'en'] });
          throw new HttpError(409, 'remakePieces', { button: REMAKE_BUTTON.problems[langOf(req) === 'ar' ? 'ar' : 'en'] });
        }
        if ((atCheck || fromDone) && !tk && remakePieces.takesPieces(it)) {
          if (rawPick == null) {
            // From «مشاكل العملاء» the pieces are required (a tab from before the release would remake all 23 again: #330).
            if (fromDone) throw new HttpError(400, 'badRequest');
            // At the check without a pick: what came back (a remake's own pieces), never back to the whole item.
            redoPick = it.redo && it.redo.pieces ? it.redo.pieces : null;
          } else {
            const c = remakePieces.clean(it, rawPick, { within: atCheck && it.redo && it.redo.pieces ? it.redo.pieces : null });
            if (c.error) throw new HttpError(409, 'remakePieces', { button: REMAKE_BUTTON[atCheck ? 'check' : 'problems'][langOf(req) === 'ar' ? 'ar' : 'en'] });
            redoPick = remakePieces.whole(it, c.pieces) ? null : c.pieces;
          }
        }
      }
      if (it.status !== status) {
        const was = it.status;
        it.status = status;
        it.history.push({ status, at: new Date().toISOString() });
        // Done, and now back to be made (the finance panel, part 3): remade (a reason given) = the first try's materials
        // were spoiled (waste) and new ones are taken when it's done again; set back by mistake = they go back to stock.
        if ((was === 'printed' || was === 'shipped') && (status === 'queued' || status === 'printing')) {
          const why = String((req.body || {}).redoReason || '').trim();
          stock.itemBack(store.db, it.id, { remade: Boolean(why), at: new Date().toISOString(), note: why ? `${o.number}: ${why.slice(0, 150)}` : '', ...(redoShare != null ? { share: redoShare } : redoPick ? { share: remakePieces.count(redoPick) / Math.max(1, remakePieces.units(it)) } : {}) }); // (#337: only the remade pieces' blanks are waste; R2: names or photos)
          // (A planned item made again: every job of its plan is to be done again, the trips kept.)
          if (it.plan) for (const j of it.plan.jobs) j.done = false;
          // Made again after the order was delivered (Get help → "Make it again"): a new piece with its own way to the
          // customer, shipped and delivered on its own (QA #80). (Before delivery the order is simply shipped again.)
          // (#337, Management's answer of 5 Dec 19:56: from shipping on, delivered or not, the remade pieces are a new piece of
          // their own; the order stays on its way. They carry the pieces being made again.)
          if (was === 'shipped' && o.shipment && (o.shipment.deliveredAt || (why && o.shipment.shippedAt))) it.again = { at: new Date().toISOString(), n: ((it.again && it.again.n) || 0) + 1, ...(redoPick ? { pieces: redoPick } : {}), ...(redoTicks || {}) };
        }
        // Sent back from "shipped" by mistake (no reason): the order isn't on its way any more. (A remake with a reason keeps
        // it on its way: the new pieces go on their own, #337.)
        if (status !== 'shipped' && o.shipment && o.shipment.shippedAt && !o.shipment.deliveredAt && !(was === 'shipped' && it.again && status === 'queued' && reasonGiven)) o.shipment = { ...o.shipment, shippedAt: null };
        // The last item shipped: the order is on its way (the customer is told once).
        first = o.items.every((x) => x.status === 'shipped') && markShipped(o, req);
        // A new piece (QA #80) marked shipped from Production: on its way, the customer told once.
        if (status === 'shipped' && it.again && !it.again.shippedAt) { it.again.shippedAt = new Date().toISOString(); againOut = true; }
        // The order's shelf: taken with its first finished item, given back when nothing of it is finished (QA #42).
        if (!first) settleShelf(store.db, o);
      }
      // "Problem: redo it": why, and which printing house, kept on the job and in the activity log (QA #66).
      if (status === 'queued' && it.house && it.house.state === 'back') {
        const why = String((req.body || {}).redoReason || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 300);
        if (!why) throw new HttpError(400, 'redoReason');
        // Who pays for making it again (Management, 3 Dec 2026, #240 N-3): the printer or workshop by default (it is made
        // again free); «علينا إحنا» (our mistake, e.g. our file) is Management's choice only, and then the new trip is
        // charged as usual.
        const pays = (req.body || {}).redoPays === 'us' ? 'us' : 'house';
        if (pays === 'us' && req.adminWho && req.adminWho.role !== 'owner') throw new HttpError(403, 'ownerOnly');
        const where = redoWhere; // (#340 F3 g5: where the problem is, on an item with finishes; checked above)
        it.redo = { ...(redoPick ? { pieces: redoPick } : {}), ...(redoTicks || {}), src: 'check', at: new Date().toISOString(), by: (req.adminWho && (req.adminWho.shown || req.adminWho.name)) || 'owner', houseName: it.house.houseName || null, ...(it.house.houseId ? { houseId: it.house.houseId } : {}), reason: why, pays, ...(where ? { where } : {}) };
        it.redos = [...(it.redos || []), it.redo].slice(-10);
        redone = it.redo;
      } else if (status === 'queued' && ['printed', 'shipped'].includes(prevStatus) && String((req.body || {}).redoReason || '').trim()) {
        // Made again after it was finished, shipped or delivered («اعملها تاني» in «مشاكل العملاء»): the same question as
        // Production's redo, about the printer or workshop that made it last (Management, 4 Dec 2026, #277 option A).
        // The printer pays by default (sent to it again: no new charge); «علينا إحنا», Management only: the next trip there
        // is charged as any other, so the remake's cost reaches «الأرباح والطلبات» and the books.
        const last = houseBefore && houseBefore.houseId ? houseBefore : it.houseDone && it.houseDone.houseId ? it.houseDone : (it.houseTrips || []).filter((x) => x && x.houseId).slice(-1)[0] || null;
        const why = String((req.body || {}).redoReason || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 300);
        // (QA #334: the problem's kind as a key and her note apart: each reader sees the kind in their language.)
        const kindIn = (req.body || {}).redoKind;
        const told = typeof kindIn === 'string' && REDO_KINDS[kindIn] ? { kind: kindIn, note: String((req.body || {}).redoNote || '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 280) } : {};
        const pays = (req.body || {}).redoPays === 'us' ? 'us' : 'house';
        if (pays === 'us' && req.adminWho && req.adminWho.role !== 'owner') throw new HttpError(403, 'ownerOnly');
        const by = (req.adminWho && (req.adminWho.shown || req.adminWho.name)) || 'owner';
        const at = new Date().toISOString();
        const made = last ? [] : planMakers(it);
        if (last) {
          it.redo = { at, by, houseName: last.houseName || null, houseId: last.houseId, reason: why, ...told, pays, after: prevStatus, src: 'customer', ...(redoPick ? { pieces: redoPick } : {}), ...(redoTicks || {}) };
          it.redos = [...(it.redos || []), it.redo].slice(-10);
          redone = it.redo;
        } else if (made.length) {
          // (#277 re-test: a piece made in steps: each job is made again at its own printer or workshop, who pays as
          // answered (a job's charge reads its own redos), and the item says who made it, all of them.)
          for (const m of made) m.job.redos = [...(m.job.redos || []), { at, by, houseId: m.houseId, houseName: m.houseName, reason: why, ...told, pays, ...(redoPick ? { pieces: redoPick } : {}), ...(redoTicks || {}) }].slice(-10);
          it.redo = { at, by, houseName: makersName(made), houseId: made[made.length - 1].houseId, reason: why, ...told, pays, after: prevStatus, plan: true, src: 'customer', ...(redoPick ? { pieces: redoPick } : {}), ...(redoTicks || {}) };
          it.redos = [...(it.redos || []), it.redo].slice(-10);
          redone = it.redo;
        }
      }
      const redoNow = it.redo || null; // (#337: read before it is cleared, for what is taken again below)
      if (status === 'printed') delete it.redo;
      // Done: its product's materials come out of stock, once (the finance panel, part 3). Never blocked: with none in
      // stock they are still taken, at the highest listed price, and put right by the next bill.
      if (status === 'printed' && redoNow && (redoNow.pieces || redoNow.prints) && redoNow.src === 'customer') {
        // (#337: made again by piece after it was done: the other pieces' blanks are still used; only the remade pieces'
        // recipe is taken again.)
        const nowAt = new Date().toISOString();
        const part = { ...it, redo: redoNow };
        const whArgs = whUseArgs(o, part);
        stock.useForItem(store.db, cutForRedo(it, redoNow), { ...whArgs, date: finance.dayOf(nowAt), at: nowAt, newId: () => crypto.randomUUID(), orderNo: o.number, by: whoName(req), again: true });
      } else if (status === 'printed') {
        const nowAt = new Date().toISOString();
        // (wh: what it takes is worked out by whUseArgs, below: the warehouse reserves and issues the same. Issued
        // already by the warehouse («إذن صرف»): nothing more is taken.)
        // (wh: stage 3: less what was handed over to a workshop for it, or came back made: whHouse.planLeft.)
        const whArgs = whUseArgs(o, it); // wh:
        stock.useForItem(store.db, it, { ...whArgs, plan: whHouse.planLeft(store.db, it, whArgs), date: finance.dayOf(nowAt), at: nowAt, newId: () => crypto.randomUUID(), orderNo: o.number, by: whoName(req) }); // wh:
      }
      // Finished, or to be made again: no longer at a printing house (QA #42). (The trip kept for the statistics: made
      // again when a reason was given.)
      if (it.house && ((status === 'printed') || (status === 'queued' && it.house.state === 'back'))) keepTrip(it, it.house, status === 'queued' && String((req.body || {}).redoReason || '').trim() ? 'redo' : 'done');
      if ((status === 'printed' || status === 'queued') && it.house && it.house.state === 'back') delete it.house;
      if (status === 'printed') delete it.house;
      // (Where it was with a printing house, kept while it is done: «سليم: خلص» taken back from the toast puts it back
      // to "back from the printing house", not the plain waiting list. QA, 29 Nov.)
      if (status === 'printed' && prevStatus !== 'printed') {
        if (houseBefore) it.houseDone = houseBefore;
        else delete it.houseDone;
      } else if (prevStatus === 'printed' && status !== 'printed') {
        if (status !== 'shipped' && it.houseDone && !String((req.body || {}).redoReason || '').trim()) it.house = it.houseDone;
        delete it.houseDone;
      } else if (prevStatus === 'shipped' && (status === 'queued' || status === 'printing')) {
        // Shipped with the order's shipping box (which keeps where it was made) and now to be made again: that trip is
        // over (kept in houseTrips), so the new piece is sent to a printer or workshop first (#245: every shipped piece
        // was made outside, so it always had one).
        delete it.houseDone;
      }
      return now;
    });
    if (first) sendShipped(cur.order, req);
    if (againOut) sendAgainShipped(cur.order, cur.item, req);
    if (redone) res.locals.summary = enAr(`Printer or workshop ${redone.houseName || ''}: redo #${cur.order.number} · ${(cur.item.productName && cur.item.productName.en) || ''}: ${redoWhy(redone, 'en')}`, `المطبعة/الورشة ${redone.houseName || ''}: يتعاد #${cur.order.number}، ${(cur.item.productName && cur.item.productName.ar) || ''}: ${redoWhy(redone, 'ar')}`);
    const o = cur.order;
    const done = o.items.filter((x) => x.status === 'printed' || x.status === 'shipped').length;
    // "Finished": where it goes and how far the order is (said with the way back. QA #42).
    const finished = status === 'printed' ? { shelf: o.shelf || null, done, of: o.items.length, complete: done === o.items.length, shelvesFull: Boolean(o.shelfWanted) } : null;
    res.json({ ...adminItem(o, cur.item, o.items.indexOf(cur.item)), ...(finished ? { finished } : {}) });
  });

  // Print files in every format the shop may need. Derived files are made on
  // first request and cached next to the original.
  const FORMATS = {
    png: { file: (sd) => `${sd}-print.png`, ext: 'png', type: 'image/png' },
    'png-mirror': { file: (sd) => `${sd}-print-mirrored.png`, ext: 'png', type: 'image/png', make: (buf, side) => printfiles.mirroredPng(buf, side.dpi) },
    svg: { file: (sd) => `${sd}-design.svg`, ext: 'svg', type: 'image/svg+xml' },
    pdf: { file: (sd) => `${sd}-print.pdf`, ext: 'pdf', type: 'application/pdf' },
    'pdf-marks': { file: (sd) => `${sd}-print-marks.pdf`, ext: 'pdf', type: 'application/pdf' },
    // ed: #340 (Management, 5-6 Dec 2026: finishes on letterheads and folders): the printer's black K100 mask page of a FINISH layer.
    // ed: The format id 'gloss-pdf' is internal and kept from #306. Made by makeFile's finish branch (which also serves pdf / pdf-marks /
    // ed: png of a finish layer), never from a printed side; no SUFFIX (its name ends _<PASS>, e.g. _HOTFOIL-GOLD).
    'gloss-pdf': { file: (sd) => `${sd}-mask.pdf`, ext: 'pdf', type: 'application/pdf' }, // ed: #340: a known send format
    // UV (print production, 28 Nov): the same PDF mirrored, for a clear sticker stuck inside the glass; and the
    // white-ink layer of a white-backed piece.
    'pdf-mirror': { file: (sd) => `${sd}-print-mirrored.pdf`, ext: 'pdf', type: 'application/pdf', mirror: true },
    // Cut lines for a print-and-cut machine (print production, 28 Nov): the product's shape, or round the artwork.
    'cut-shape-svg': { file: (sd) => `${sd}-cut-shape.svg`, ext: 'svg', type: 'image/svg+xml', cutLine: true, make: (buf, side, design) => cutLines.shapeCutSvg(getProduct(design.productId), side, design.size.id) },
    'cut-contour-svg': { file: (sd) => `${sd}-cut-contour.svg`, ext: 'svg', type: 'image/svg+xml', cutLine: true, make: async (buf, side) => {
      if (side.fan) {
        const f = fanFiles.fullFan(side.fan);
        return cutLines.contourCutSvg(await fanFiles.fanPng(buf, side.fan, side.dpi), { widthMm: f.W, heightMm: f.H });
      }
      return cutLines.contourCutSvg(buf, { widthMm: side.widthIn * 25.4, heightMm: side.heightIn * 25.4, bleedMm: (side.bleedIn || 0) * 25.4 });
    } },
    'uv-white': { file: (sd) => `${sd}-uv-white.png`, ext: 'png', type: 'image/png', make: (buf, side) => printfiles.uvWhite(buf, side.dpi) },
    tiff: { file: (sd) => `${sd}-print-cmyk.tif`, ext: 'tif', type: 'image/tiff', make: (buf, side) => printfiles.cmykTiff(buf, side.dpi) },
    'dtf-film': { file: (sd) => `${sd}-dtf-film.png`, ext: 'png', type: 'image/png', make: (buf, side) => printfiles.dtfFilmPng(buf, side.dpi) },
    'dtf-pdf': { file: (sd) => `${sd}-dtf-film.pdf`, ext: 'pdf', type: 'application/pdf', make: async (buf, side) => printfiles.printPdf(await printfiles.dtfFilmPng(buf, side.dpi), side, { title: 'DTF film' }) },
    'dtg-white': { file: (sd) => `${sd}-dtg-white.png`, ext: 'png', type: 'image/png', make: (buf, side) => printfiles.dtgUnderbase(buf, side.dpi, Math.max(1, Math.round(side.dpi / 150))) },
    // CO2 laser: one LightBurn file (engraving image + red cut lines), or the two parts on their own.
    // #352: a design made from a vector laser design (its pieces remember it): rebuilt from the vectors with the customer's
    // changes, the words as outlines; any other laser design: traced from its print picture, as before.
    'laser-svg': { file: (sd) => `${sd}-laser.svg`, ext: 'svg', type: 'image/svg+xml', laser: true, make: async (buf, side, design) => {
      const v = await vectorJob(side, design);
      return v ? vcut.toLightBurnSvg(v.model) : laserFiles.laserSvg(buf, laserSpec(side, design));
    } },
    // (#352: the other files a workshop may take, Management 5 Dec 2026: DXF and AI / PDF.)
    'laser-dxf': { file: (sd) => `${sd}-laser.dxf`, ext: 'dxf', type: 'application/dxf', laser: true, make: async (buf, side, design) => {
      const v = await vectorJob(side, design);
      if (v) return vcut.toDxf(v.model);
      // (A traced design: its cut lines, from the cut file; the engraving is a picture, which DXF can't carry.)
      const svg = await laserFiles.cutSvg(buf, laserSpec(side, design));
      return vcut.toDxf(vcut.applyRoles(await vectorRead.readVector(Buffer.from(String(svg)), 'svg'), {}));
    } },
    'laser-pdf': { file: (sd) => `${sd}-laser.pdf`, ext: 'pdf', type: 'application/pdf', laser: true, make: async (buf, side, design) => {
      const v = await vectorJob(side, design);
      return v ? vcut.toPdf(v.model) : printfiles.printPdf(buf, side, { title: 'Laser' });
    } },
    'engrave-png': { file: (sd) => `${sd}-engrave.png`, ext: 'png', type: 'image/png', laser: true, make: (buf, side, design) => laserFiles.engravePng(buf, laserSpec(side, design)) },
    'cut-svg': { file: (sd) => `${sd}-cut.svg`, ext: 'svg', type: 'image/svg+xml', laser: true, make: (buf, side, design) => laserFiles.cutSvg(buf, laserSpec(side, design)) },
    // A raised layer (calligraphy board's gold words; owner, 28 Nov: offer both ways): the design's own outlines to cut
    // that layer, and one LightBurn file with the carving, the board and those outlines.
    'letters-svg': { file: (sd) => `${sd}-raised-cut.svg`, ext: 'svg', type: 'image/svg+xml', laser: true, raised: true, make: (buf, side, design) => laserFiles.cutSvg(buf, { ...laserSpec(side, design), laser: { kind: 'cut', pieces: 'many' } }) },
    'layers-svg': { file: (sd) => `${sd}-layers.svg`, ext: 'svg', type: 'image/svg+xml', laser: true, raised: true, make: async (buf, side, design) => {
      const both = await laserFiles.laserSvg(buf, laserSpec(side, design));
      const raised = await laserFiles.cutSvg(buf, { ...laserSpec(side, design), laser: { kind: 'cut', pieces: 'many' } });
      const inner = (/<g id="cut">([\s\S]*?)<\/g>/.exec(raised) || [])[1] || '';
      return both.replace('</svg>', `<g id="raised" stroke="#0000ff">${inner.replace(/stroke="#ff0000"/g, 'stroke="#0000ff"')}</g>\n</svg>`);
    } },
    // A tapered cup (a product made from measurements): the design bent to the cup's fan, as it wraps the cone.
    'fan-png': { file: (sd) => `${sd}-fan.png`, ext: 'png', type: 'image/png', fan: true, make: (buf, side) => fanFiles.fanPng(buf, side.fan, side.dpi) },
    'fan-mirror': { file: (sd) => `${sd}-fan-mirrored.png`, ext: 'png', type: 'image/png', fan: true, make: (buf, side) => fanFiles.fanPng(buf, side.fan, side.dpi, { mirror: true }) },
    'fan-pdf': { file: (sd) => `${sd}-fan.pdf`, ext: 'pdf', type: 'application/pdf', fan: true, make: async (buf, side, design) => fanFiles.fanPdf(await fanFiles.fanPng(buf, side.fan, side.dpi), side.fan, { title: `${design.productId} ${side.id}`, slug: `fan wrap · ${side.dpi} DPI · TOP = rim side` }) },
  };
  /** The words typed on a design (each side's text objects, in order), e.g. the name on a lantern's plaque. */
  function designTexts(design) {
    try {
      const ed = JSON.parse(fs.readFileSync(store.designFile(design.id, 'editor.json'), 'utf8'));
      return Object.values(ed || {}).flatMap((sd) => ((sd && sd.objects) || []).filter((o) => o && typeof o.text === 'string' && o.text.trim()).map((o) => o.text.replace(/\s+/g, ' ').trim().slice(0, 80))).slice(0, 6);
    } catch (e) {
      return [];
    }
  }
  /**
   * #352: a side made from a vector laser design (its pieces carry vecDesign): the workshop's drawing rebuilt from the
   * design's vectors with the customer's changes (moved / resized pieces, the words as outlines in their font), cut
   * checked and, on cut-out products, its letters' insides bridged. Null for any other side (traced as before).
   */
  async function vectorJob(side, design) {
    let ed;
    try { ed = JSON.parse(fs.readFileSync(store.designFile(design.id, 'editor.json'), 'utf8')); } catch (e) { return null; }
    const sd = ed && ed[side.id];
    const objects = (sd && Array.isArray(sd.objects) && sd.objects) || [];
    const libId = (objects.find((o) => o && typeof o.vecDesign === 'string') || {}).vecDesign;
    if (!libId || !/^c-[0-9a-f]{12}$/.test(libId)) return null;
    let model;
    try { model = JSON.parse(fs.readFileSync(library.vectorPath(libId), 'utf8')); } catch (e) { return null; }
    const meta = library.all().find((d) => d.id === libId);
    const roled = vcut.applyRoles(model, (meta && meta.vector && meta.vector.roles) || {});
    const roleById = new Map(roled.items.map((x) => [x.id, x.role]));
    const product = getProduct(design.productId);
    const area = placedAreaFor(product, side.id, (design.size && design.size.id) || design.sizeId, sd);
    const spec = laserSpec(side, design);
    const fontsFor = (family, bold) => {
      const own = customFonts.fontkitFor(family, bold ? 700 : 400);
      return own ? [own] : vectorDesign.siteFontsFor(family, bold);
    };
    const { model: out, changed } = vectorDesign.rebuild({ model, roleOf: (it) => roleById.get(it.id) || 'engrave', objects, area, mm: { w: spec.widthMm, h: spec.heightMm }, fontsFor });
    const cutOut = spec.laser.kind === 'cut';
    const checks = await vcut.cutChecks(out, { onePiece: cutOut && spec.laser.pieces === 'one', bridgeMm: spec.laser.bridgeMm || 0.8 }).catch(() => null);
    return { model: cutOut && checks && checks.islands.length ? checks.bridged : out, changed, checks, libId };
  }
  /**
   * #352: a design made from a vector laser design that the customer didn't change: { libId, files: [ext…] } (the
   * original files kept with it), else null. Remembered by the design's version.
   */
  const vecOrigCache = new Map();
  function vecOrigOf(design) {
    if (!design || !(getProduct(design.productId) || {}).laser) return null;
    const key = `${design.id}:${design.version || 0}`;
    if (vecOrigCache.has(key)) return vecOrigCache.get(key);
    let out = null;
    try {
      const ed = JSON.parse(fs.readFileSync(store.designFile(design.id, 'editor.json'), 'utf8'));
      const sd = ed[(design.sides[0] || {}).id];
      const objects = (sd && sd.objects) || [];
      const libId = (objects.find((o) => o && typeof o.vecDesign === 'string') || {}).vecDesign;
      if (libId && /^c-[0-9a-f]{12}$/.test(libId)) {
        const meta = library.all().find((d) => d.id === libId);
        const model = JSON.parse(fs.readFileSync(library.vectorPath(libId), 'utf8'));
        const roled = vcut.applyRoles(model, (meta && meta.vector && meta.vector.roles) || {});
        const roleById = new Map(roled.items.map((x) => [x.id, x.role]));
        const files = ((meta && meta.vector && meta.vector.files) || []).filter((ext) => fs.existsSync(path.join(library.artDir(libId), `orig.${ext}`)));
        if (files.length && vectorDesign.isUnchanged(model, (it) => roleById.get(it.id) || 'engrave', objects)) out = { libId, files };
      }
    } catch (e) { out = null; }
    if (vecOrigCache.size > 2000) vecOrigCache.clear();
    vecOrigCache.set(key, out);
    return out;
  }
  /** A laser side's physical size and the product's laser settings. */
  function laserSpec(side, design) {
    const product = getProduct(design.productId);
    return { widthMm: Math.round(side.widthIn * 25.4 * 100) / 100, heightMm: Math.round(side.heightIn * 25.4 * 100) / 100, laser: (product && product.laser) || { kind: 'engrave' }, dpi: 254 };
  }
  // (Laser files each their own name: the LightBurn file, the cut lines and the plain SVG were all "…-front.svg". QA 25 Nov.)
  const SUFFIX = { 'cut-shape-svg': '-cut-shape', 'cut-contour-svg': '-cut-contour', 'png-mirror': '-mirrored', 'pdf-mirror': '-mirrored', 'uv-white': '-uv-white', 'pdf-marks': '-cropmarks', tiff: '-cmyk', 'dtf-film': '-dtf-film', 'dtf-pdf': '-dtf-film', 'dtg-white': '-dtg-white-underbase', 'sheet-pdf': '-film-mirrored', 'sheet-pdf-plain': '', proof: '-proof', 'laser-svg': '-laser-lightburn', 'laser-dxf': '-laser', 'laser-pdf': '-laser', 'engrave-png': '-engrave', 'cut-svg': '-cut-lines', 'letters-svg': '-raised-letters-cut', 'layers-svg': '-both-layers-lightburn', 'fan-png': '-fan', 'fan-mirror': '-fan-mirrored', 'fan-pdf': '-fan' };

  /** Pieces of a customer's gang sheet, laid out exactly as they saw it. */
  async function gangSheetPdf(design, mirror) {
    const sheet = design.sheet;
    const sources = await Promise.all(sheet.items.map((it) => printfiles.hardAlpha(fs.readFileSync(store.designFile(design.id, it.file)))));
    const pieces = sheet.placements.map((pl) => ({ png: sources[pl.item], widthIn: sheet.items[pl.item].wCm / 2.54, heightIn: sheet.items[pl.item].hCm / 2.54 }));
    const placements = sheet.placements.map((pl, i) => ({ id: i, x: pl.x / 2.54, y: pl.y / 2.54, w: pl.w / 2.54, h: pl.h / 2.54, rotated: pl.rotated }));
    return printfiles.filmPdf(pieces, { rollWidthIn: sheet.widthCm / 2.54, mirror, labels: false, margin: 0, placements, lengthIn: sheet.lengthCm / 2.54, title: `DTF gang sheet ${sheet.widthCm}x${sheet.lengthCm}cm` });
  }
  /**
   * Makes (or reuses) one downloadable file for a design: a print file of one
   * side, the book or gang-sheet PDF, or the customer-design preview PDF.
   * Returns { path, name } or throws an HttpError.
   */
  /** Embroidery: the stitches (DST), a picture of them and the thread list, from the print file. */
  async function makeEmbroidery(design) {
    const sd = design.sides.find((x) => x.id === embSideOf(design)) || design.sides[0];
    try {
      const d = await embroidery.digitize(fs.readFileSync(store.designFile(design.id, `${sd.id}-print.png`)), sd.widthIn * 25.4, sd.heightIn * 25.4);
      const dst = embroidery.toDst(d, `EBDA3 ${design.id.slice(0, 6)}`);
      store.writeDesignFile(design.id, `${sd.id}-stitches.dst`, dst.buffer);
      store.writeDesignFile(design.id, `${sd.id}-stitches.png`, await embroidery.stitchPreview(d, { pxPerMm: 8, background: (design.color && design.color.hex) || '#ffffff' }));
      design.emb = { colors: d.colors.map((c) => ({ name: c.name, hex: c.hex, stitches: c.stitches })), stitches: dst.stitches, trims: d.trims, warnings: d.warnings, widthMm: Math.round(d.widthMm), heightMm: Math.round(d.heightMm) };
    } catch (e) {
      console.warn('[embroidery] digitising failed:', e.message);
      design.emb = { colors: [], stitches: 0, trims: 0, warnings: ['failed'] };
    }
    return design.emb;
  }
  /**
   * How a side is made: an embroidered side stays embroidery; otherwise the ordered item's method (the shop may switch
   * it between DTG and DTF after the order: QA 26 Nov, the label and the proof still said DTG), else the design's.
   */
  function sideProcess(side, design, item, product = getProduct(design.productId)) {
    if (side && side.process === 'embroidery') return 'embroidery';
    if (gloss.isGlossSide(side)) return 'finish'; // ed: #340: a finish layer is always its own pass ('finish'), whatever the item's method
    if (item && item.process && item.process !== 'embroidery') return item.process;
    return (side && side.process) || design.process || (product && product.process) || null;
  }
  async function makeFile(design, sideId, format, { now = false, rows = null, prints = null, pick = null } = {}) {
    // Only finished designs (their files were checked when they were completed). (A gift copy made on the first day
    // of gifts says "ordered": it is finished too.)
    if (design.status && design.status !== 'ready' && !(design.status === 'ordered' && design.gift)) throw new HttpError(404, 'notFound');
    const designId = design.id;
    const side = design.sides.find((s) => s.id === sideId);
    const order = design.orderId && store.getOrder(design.orderId);
    const base = `${order ? order.number : 'design'}-${design.productId}-${sideId}`;
    // Production files only from what the customer approved, and only once the job is cleared to print.
    const ordered = order && order.items.find((it) => it.designId === design.id);
    if (ordered && !['preview-pdf', 'merge-csv', 'proof'].includes(format || 'png')) {
      if (REVIEW_STATUSES.includes(ordered.status) || !approvedFilesMatch(ordered, design)) throw new HttpError(409, 'notApproved');
    }
    // ed: #340: a finish layer has only its mask. The mask PDF (black K100, the print page's size and boxes, no marks or
    // ed: slug: glossMaskPdf) serves 'gloss-pdf', 'pdf' and 'pdf-marks' (no marks on a mask: any black is read as a finish), cached as
    // ed: <side>-mask.pdf; 'png' (or none) is the mask as stored; anything else is not found. Names end _<PASS> (gloss.fileTag).
    // 'gloss-pdf' on a printed side is not found. // ed: #340: the printer's file
    if (side && gloss.isGlossSide(side)) { // ed: #340: the finish branch
      const gbase = finishWork.fileBase(order ? order.number : 'design', design, side); // (#340 F3: 1047-letterhead-front_04_RAISEDFOIL-GOLD, the pass's place in the order of work; a folder's outside is `outside`)
      if (!format || format === 'png') return { path: store.designFile(designId, `${sideId}-print.png`), name: `${gbase}.png` }; // ed: raised gloss (#306): the mask as stored
      if (!['gloss-pdf', 'pdf', 'pdf-marks'].includes(format)) throw new HttpError(404, 'notFound'); // ed: raised gloss (#306): no other format of a mask
      const target = store.designFile(designId, `${sideId}-mask.pdf`); // ed: raised gloss (#306): cached next to the original
      if (!fs.existsSync(target)) store.writeDesignFile(designId, `${sideId}-mask.pdf`, await printfiles.glossMaskPdf(fs.readFileSync(store.designFile(designId, `${sideId}-print.png`)), side, { title: gbase })); // ed: raised gloss (#306): made on first request
      return { path: target, name: `${gbase}.pdf` }; // ed: raised gloss (#306): download name
    } // ed: raised gloss (#306)
    if (format === 'gloss-pdf') throw new HttpError(404, 'notFound'); // ed: raised gloss (#306): a printed side has no gloss mask
    if (format === 'preview-pdf') {
      // What the customer designed (all sides, or every book page), as one PDF.
      const target = store.designFile(designId, design.kind === 'book' ? 'book-preview.pdf' : `preview-v${design.version || 0}.pdf`);
      if (!fs.existsSync(target)) {
        const title = `${order ? order.number + ' · ' : ''}${pickEn(design.productName) || ''}`;
        // Several colours / sizes: each with its count ("White · 200 cards ×1, White · 1000 cards ×1"), not only the
        // first one (QA 25 Nov).
        const qtyLines = Array.isArray(design.quantities) ? design.quantities.filter((l) => l && Number(l.qty) > 0) : [];
        const lines = [
          qtyLines.length > 1 || (qtyLines.length === 1 && Number(qtyLines[0].qty) > 1)
            ? qtyLines.map((l) => `${[l.color && pickEn(l.color.name), l.size && pickEn(l.size.label)].filter(Boolean).join(' · ')} ×${l.qty}`).join(', ')
            : [design.color && pickEn(design.color.name), design.size && pickEn(design.size.label)].filter(Boolean).join(' · '),
          order ? `Ordered ${SHOP_DAY.format(new Date(order.createdAt))}` : '', // (the Cairo day, as the invoice and accounts)
        ].filter(Boolean);
        let pages;
        if (design.kind === 'book') {
          if (design.photoRemoved) throw new HttpError(404, 'notFound');
          const book = bookFor(design.bookId);
          const data = bookData(design);
          pages = [];
          for (let i = 0; i < book.pages.length; i++) pages.push({ img: await books.pageJpeg(data, i, 900, 85), label: `Page ${i + 1}` });
        } else {
          pages = design.sides
            // A side the shop replaced: its corrected print file (the mockup shows the old artwork).
            .map((sd) => ({ file: store.designFile(designId, design.replaced && design.replaced[sd.id] ? `${sd.id}-proof.png` : `${sd.id}-preview.png`), label: pickEn(sd.name) || sd.id }))
            .filter((pg) => fs.existsSync(pg.file))
            .map((pg) => ({ img: fs.readFileSync(pg.file), label: pg.label }));
        }
        if (!pages.length) throw new HttpError(404, 'notFound');
        store.writeDesignFile(designId, path.basename(target), await printfiles.previewPdf(pages, { title, lines }));
      }
      return { path: target, name: `${order ? order.number : 'design'}-${design.productId}-preview.pdf` };
    }
    if (format && format.startsWith('merge-')) return makeMergeFile(design, format, base.replace(`-${sideId}`, ''), rows, { pick });
    // A lantern's whole workshop pack (#84): its drawings, the assembly sheet, the slot test and this order's name
    // (LightBurn, SVG and DXF outlines), named with the order number. Made again when the design changes.
    // #352 (Management, 5 Dec 2026): the laser design's own files (CDR, AI, DXF…), only while the customer changed nothing.
    if (format === 'laser-orig') {
      const v = vecOrigOf(design);
      if (!v) throw new HttpError(404, 'notFound');
      const entries = v.files.map((ext) => ({ name: `${order ? order.number : 'design'}-original.${ext}`, data: fs.readFileSync(path.join(library.artDir(v.libId), `orig.${ext}`)) }));
      const target = store.designFile(designId, `laser-original-v${design.version || 0}.zip`);
      if (!fs.existsSync(target)) store.writeDesignFile(designId, path.basename(target), lanternPack.zip(entries));
      return { path: target, name: `${order ? order.number : 'design'}-${design.productId}-original-files.zip` };
    }
    if (format === 'workshop-zip') {
      if (!lanternPack.hasPack(design.productId)) throw new HttpError(404, 'notFound');
      const sd = design.sides[0];
      // (Two lanterns in one order: each pack and its name files carry the piece's number in the order, or both ZIPs
      // had one name and their files overwrote each other in the workshop's folder. QA #99.)
      const packs = order ? order.items.filter((it) => lanternPack.hasPack(it.productId)) : [];
      const piece = packs.length > 1 ? order.items.findIndex((it) => it.designId === designId) + 1 : 0;
      const target = store.designFile(designId, `workshop-pack-v${design.version || 0}${piece ? `-p${piece}` : ''}.zip`);
      if (!fs.existsSync(target)) {
        const product = getProduct(design.productId);
        const color = (product && product.colors.find((c) => c.id === (design.color && design.color.id))) || design.color || null;
        const spec = laserSpec(sd, design);
        const zip = await lanternPack.orderPackZip(design.productId, {
          png: fs.readFileSync(store.designFile(designId, `${sd.id}-print.png`)), widthMm: spec.widthMm, heightMm: spec.heightMm, color,
          order: { number: order ? order.number : 'design', names: designTexts(design), ...(piece ? { piece } : {}) },
        });
        store.writeDesignFile(designId, path.basename(target), zip);
      }
      return { path: target, name: `${order ? order.number : 'design'}${piece ? `-${piece}` : ''}-${design.productId}-workshop-pack.zip` };
    }
    if (format === 'dst' || format === 'stitches') {
      // Only the embroidered side has stitches (a printed back has print files).
      if (design.method !== 'embroidery' || sideId !== embSideOf(design)) throw new HttpError(404, 'notFound');
      const sd = side;
      const file = store.designFile(designId, `${sd.id}-stitches.${format === 'dst' ? 'dst' : 'png'}`);
      if (!fs.existsSync(file)) await makeEmbroidery(design);
      if (!fs.existsSync(file)) throw new HttpError(404, 'notFound');
      return { path: file, name: `${base}-embroidery${format === 'dst' ? '.dst' : '-stitches.png'}` };
    }
    if (format === 'source-pdf') {
      // The PDF the customer uploaded, exactly as it came.
      const sd = (design.sides || []).find((x) => x.vector);
      const file = sd && store.designFile(designId, `source-${sd.vector.pdfId}.pdf`);
      if (!file || !fs.existsSync(file)) throw new HttpError(404, 'notFound');
      return { path: file, name: `${base.replace(`-${sideId}`, '')}-customer-original.pdf` };
    }
    if (format === 'booklet-pdf' || format === 'booklet-imposed') {
      // Booklets: every page in reading order (blank pages left white), or arranged on sheets
      // for folding and stapling (saddle stitch), turning the way the binding says.
      const product = getProduct(design.productId);
      if (!product || !product.paged) throw new HttpError(404, 'notFound');
      const order = pageSides(product, design.size.id);
      const spec = design.sides[0];
      const pages = order.map((ps) => {
        const sd = design.sides.find((x) => x.id === ps.id);
        const file = sd && store.designFile(designId, `${sd.id}-print.png`);
        return file && fs.existsSync(file) ? fs.readFileSync(file) : null;
      });
      const rtl = !(design.options && design.options.binding && design.options.binding.id === 'left');
      const target = store.designFile(designId, `${format}-v${design.version || 1}.pdf`);
      const size = { widthIn: spec.widthIn, heightIn: spec.heightIn, bleedIn: spec.bleedIn || 0 };
      if (!fs.existsSync(target)) {
        let made = null;
        // Pages from the customer's PDF: printed from the PDF pages themselves (sharp text and drawings,
        // their images untouched), with anything added on top; the other pages from their print files.
        const vec = order.map((ps) => design.sides.find((x) => x.id === ps.id)).map((sd) => (sd && sd.vector && fs.existsSync(store.designFile(designId, `source-${sd.vector.pdfId}.pdf`)) ? sd : null));
        if (vec.some(Boolean)) {
          try {
            const PW = (size.widthIn + 2 * size.bleedIn) * 72;
            const PH = (size.heightIn + 2 * size.bleedIn) * 72;
            const partPngs = [];
            const entries = order.map((ps, i) => {
              const sd = vec[i];
              if (sd) {
                const ov = store.designFile(designId, `${sd.id}-overlay.png`);
                let overlay = null;
                if (sd.vector.overlay && fs.existsSync(ov)) overlay = partPngs.push(fs.readFileSync(ov)) - 1;
                return { pdf: sd.vector.pdfId, page: sd.vector.page, src: sd.vector.src, box: sd.vector.box, overlay };
              }
              return pages[i] ? { part: partPngs.push(pages[i]) - 1 } : null;
            });
            const parts = partPngs.length ? await printfiles.imagesPdf(partPngs, PW, PH) : null;
            const sources = {};
            for (const sd of vec.filter(Boolean)) sources[sd.vector.pdfId] ||= fs.readFileSync(store.designFile(designId, `source-${sd.vector.pdfId}.pdf`));
            made = await artwork.bookletFromPdf({ sources, parts, pages: entries, spec: size, imposed: format === 'booklet-imposed', rtl, title: `${base} booklet` });
          } catch (e) {
            console.warn('[booklet] could not print from the customer\'s PDF, using the print files:', e.reason || e.message, String(e.detail || '').slice(-300));
          }
        }
        store.writeDesignFile(designId, path.basename(target), made || await printfiles.bookletPdf(pages, size, { imposed: format === 'booklet-imposed', rtl, title: `${base} booklet` }));
      }
      return { path: target, name: `${base.replace(`-${sideId}`, '')}-booklet-${order.length}p${format === 'booklet-imposed' ? '-imposed' : ''}.pdf` };
    }
    if (format === 'fold-pdf') {
      // Folded paper (print production, 28 Nov): the whole item as ONE flat sheet, outside and inside, with crop and
      // fold marks. (Name lists are not covered yet: one sheet per name.)
      if (!foldSheets.foldSheetFor(design.productId) || design.merge) throw new HttpError(404, 'notFound');
      const fold = (design.options && design.options.fold && design.options.fold.id) || null;
      const stamp = [design.version || 0, ...Object.values(design.replaced || {})].join('-');
      const target = store.designFile(designId, `fold-sheet-v${stamp}.pdf`);
      if (!fs.existsSync(target)) {
        const panels = {};
        // (#340 F3 a2: a black folder has nothing printed: its flat piece is the cutting and folding guide, lines only.)
        if (!finishWork.isBlack(design)) for (const sd of design.sides) {
          if (finishesMod.isFinishSide(sd)) continue;
          const file = store.designFile(designId, `${sd.id}-print.png`);
          if (fs.existsSync(file)) panels[sd.id] = fs.readFileSync(file);
        }
        const one = design.sides[0];
        const slug = `${order ? order.number + ' · ' : ''}${pickEn(design.productName)} · ${pickEn(design.size.label)} · flat sheet`;
        store.writeDesignFile(designId, path.basename(target), await foldSheets.foldSheetPdf(panels, { productId: design.productId, widthIn: one.widthIn, heightIn: one.heightIn, bleedIn: one.bleedIn || 0 }, { title: base, slug, fold }));
      }
      return { path: target, name: `${base.replace(`-${sideId}`, '')}-flat-sheet.pdf` };
    }
    if (format === 'repeat') {
      // Fabric: the whole piece with the tile repeated, to check before printing.
      if (!design.pattern) throw new HttpError(404, 'notFound');
      const target = store.designFile(designId, `repeat-v${design.version || 0}.jpg`);
      if (!fs.existsSync(target)) store.writeDesignFile(designId, path.basename(target), await printfiles.repeatPreview(fs.readFileSync(store.designFile(designId, `${design.sides[0].id}-print.png`)), design.pattern));
      const p = design.pattern;
      return { path: target, name: `${base}-repeat-${p.repeat}-${p.tileCm}cm-${p.fabricCm[0]}x${p.fabricCm[1]}cm.jpg` };
    }
    if (design.kind === 'book') {
      const f = format || 'book-pdf';
      const title = `${base}-${design.bookId}`;
      if (f === 'proof') return { path: store.designFile(designId, 'book-preview.png'), name: `${title}-cover.png` };
      if ((f !== 'book-pdf' && f !== 'book-cover') || design.photoRemoved) throw new HttpError(404, 'notFound');
      const item = order && order.items.find((it) => it.designId === design.id);
      if (item && item.redraw && ['queued', 'running', 'waiting'].includes(item.redraw.status) && !now) {
        throw new HttpError(409, 'bookDrawing', { done: item.redraw.done || 0, total: item.redraw.total || 0 });
      }
      if (f === 'book-cover') {
        // The cover as one spread (back, spine, front) for the binder (print production, 28 Nov). Its sizes are
        // the module's assumptions, printed on the sheet's slug, until the binder confirms them.
        const cover = store.designFile(designId, 'book-cover.pdf');
        if (!fs.existsSync(cover)) {
          const data = bookData(design);
          const pages = books.printPages(data.book);
          const jpg = async (i) => (await books.renderPage(data, i, books.PRINT_PX)).jpeg({ quality: 92 }).toBuffer();
          const spec = bookCover.coverSpec({ trimWmm: books.TRIM_IN * 25.4, trimHmm: books.TRIM_IN * 25.4, pages: Math.max(2, pages.length), /* (the inside file's pages: covers left out) */ cover: design.size && design.size.id === 'hard' ? 'hard' : 'soft', rtl: false });
          store.writeDesignFile(designId, 'book-cover.pdf', await bookCover.coverSpreadPdf({ front: await jpg(0), back: await jpg(data.book.pages.length - 1), title: '', label: `${order ? order.number + ' · ' : ''}${pickEn(design.productName)}`, pdfTitle: title }, spec));
        }
        return { path: cover, name: `${title}-cover-spread.pdf` };
      }
      const target = store.designFile(designId, 'book-print.pdf');
      if (!fs.existsSync(target)) store.writeDesignFile(designId, 'book-print.pdf', await books.bookPdf(bookData(design), { title }));
      return { path: target, name: `${title}.pdf` };
    }
    if (design.kind === 'photoset') {
      const f = format || 'photos-zip';
      if (f === 'proof') return { path: store.designFile(designId, 'front-proof.png'), name: `${base}-proof.png` };
      if (f !== 'photos-zip') throw new HttpError(404, 'notFound');
      return photosZip(design, base, { prints, pick });
    }
    if (design.kind === 'gangsheet') {
      const f = format || 'sheet-pdf';
      if (f === 'proof') return { path: store.designFile(designId, 'front-preview.png'), name: `${base}-proof.png` };
      if (f !== 'sheet-pdf' && f !== 'sheet-pdf-plain') throw new HttpError(404, 'notFound');
      const name = f === 'sheet-pdf' ? 'sheet-film-mirrored.pdf' : 'sheet-film.pdf';
      const target = store.designFile(designId, name);
      if (!fs.existsSync(target)) store.writeDesignFile(designId, name, (await gangSheetPdf(design, f === 'sheet-pdf')).pdf);
      return { path: target, name: `${base}${SUFFIX[f]}.pdf` };
    }
    // A plain item: no print files, only its picture.
    if (design.kind === 'blank') {
      if (format !== 'proof') throw new HttpError(404, 'notFound');
      return { path: store.designFile(designId, 'front-proof.png'), name: `${base}-picture.png` };
    }
    const fmt = Object.hasOwn(FORMATS, format || 'png') ? FORMATS[format || 'png'] : null;
    if (!side || !fmt) throw new HttpError(404, 'notFound');
    if (format === 'svg' && design.replaced && design.replaced[sideId]) throw new HttpError(404, 'notFound');
    if (fmt.laser && !(getProduct(design.productId) || {}).laser) throw new HttpError(404, 'notFound');
    if (format === 'cut-svg' && !laserFiles.hasCutLines((getProduct(design.productId) || {}).laser)) throw new HttpError(404, 'notFound');
    if (fmt.fan && !(side && side.fan)) throw new HttpError(404, 'notFound');
    if (fmt.cutLine && !cutFormatsOf(getProduct(design.productId)).includes(format)) throw new HttpError(404, 'notFound');
    if (fmt.raised && !((getProduct(design.productId) || {}).model || {}).raised) throw new HttpError(404, 'notFound');
    // A calendar's print PDF is the whole calendar: the customer's art with the 12 month pages (print production,
    // 28 Nov), under its own file name (the art-only PDFs made before are not served again).
    const calendar = fmt.ext === 'pdf' && !fmt.make && !fmt.mirror && calendarGrid.calendarKind(design.productId);
    const fileName = calendar ? `${sideId}-calendar${format === 'pdf-marks' ? '-marks' : ''}.pdf` : fmt.file(sideId);
    const target = store.designFile(designId, fileName);
    if (!fs.existsSync(target)) {
      const png = fs.readFileSync(store.designFile(designId, `${sideId}-print.png`));
      let out;
      if (fmt.make) out = await fmt.make(png, side, design);
      else if (fmt.ext === 'pdf') {
        const product = getProduct(design.productId);
        const label = `${order ? order.number + ' · ' : ''}${pickEn(design.productName)} · ${pickEn(design.size.label)} · ${pickEn(design.color.name)} · ${pickEn(side.name)} · trim ${side.widthIn} x ${side.heightIn} in${side.bleedIn ? ` + ${side.bleedIn} in bleed` : ''}${side.offsetCm ? ` · PLACEMENT moved ${placementEn(side.offsetCm)} from standard` : ''} · ${side.dpi} DPI · ${String(sideProcess(side, design, ordered, product) || '').toUpperCase()}`;
        // (Holidays: the fixed and certain days only; the ones that follow the moon stay off. Owner, 28 Nov.)
        if (calendar) {
          out = await calendarGrid.calendarPdf(design.productId, png, side, {
            lang: design.lang === 'en' ? 'en' : 'ar',
            year: (design.options && design.options.year && design.options.year.id) || undefined,
            orderDate: (order && order.createdAt) || design.createdAt,
            holidays: 'certain',
            marks: format === 'pdf-marks', title: base, slug: label,
          });
        } else out = await (fmt.mirror ? printfiles.printPdfMirrored : printfiles.printPdf)(png, side, { marks: format === 'pdf-marks', title: base, slug: label });
      } else throw new HttpError(404, 'notFound');
      store.writeDesignFile(designId, fileName, out);
    }
    return { path: target, name: `${base}${calendar ? '-calendar-13-pages' : ''}${SUFFIX[format] || ''}.${fmt.ext}` };
  }

  app.get('/api/admin/files/:designId/:side', requireAdmin, async (req, res, next) => {
    try {
      const { designId, side: sideId } = req.params;
      const design = UUID_RE.test(designId) && store.getDesign(designId);
      if (!design) throw new HttpError(404, 'notFound');
      if (req.query.format !== undefined && typeof req.query.format !== 'string') throw new HttpError(404, 'notFound');
      const f = await makeFile(design, sideId, req.query.format, { now: req.query.now === '1' });
      res.download(f.path, f.name);
    } catch (e) {
      next(e);
    }
  });

  // A lantern's workshop pack without an order (prototypes: #84): the drawings, the assembly sheet and the slot test.
  // The shop's own cutting files: for the team with the job files only, never a public page.
  app.get('/api/admin/lanterns/:productId/workshop-pack.zip', requireAdmin, (req, res) => {
    const id = String(req.params.productId || '');
    if (!getProduct(id) || !lanternPack.hasPack(id)) throw new HttpError(404, 'notFound');
    const zip = lanternPack.lanternPackZip(id);
    res.set('Cache-Control', 'no-store');
    res.attachment(`${id}-workshop-pack.zip`).type('application/zip').send(zip);
  });

  // ---------- Customers (admin): find a customer, help with a forgotten password ----------
  /**
   * An account's orders (#57, Management's decision of 1 Dec): its own are those placed while signed in to it; guest
   * orders with the same mobile count too only once the number is confirmed by a code. Until then they are `samePhone`:
   * shown apart, «بنفس رقم الموبايل، ومش متأكدين إنه صاحب الحساب», so nobody takes them (or the number's credit) for the
   * account holder's.
   */
  const ordersOfAccount = (c, orders) => {
    const sure = phoneConfirmed(c);
    const own = [];
    const samePhone = [];
    for (const o of orders) {
      if (o.customerId === c.id) own.push(o);
      else if (c.phone && o.customer && o.customer.phone === c.phone) (sure ? own : samePhone).push(o);
    }
    return { own, samePhone };
  };
  app.get('/api/admin/customers', requireAdmin, (req, res) => {
    const q = String(req.query.q || '').trim().toLowerCase().slice(0, 80);
    let digits = q.replace(/[\u0660-\u0669]/g, (c) => String(c.charCodeAt(0) - 0x0660)).replace(/[\u06f0-\u06f9]/g, (c) => String(c.charCodeAt(0) - 0x06f0)).replace(/\D/g, '');
    // +20 100 … / 0020 100 … / 20100…: the Egyptian number as stored (0100…).
    digits = digits.replace(/^(00)?20(?=1)/, '0');
    const seesMoney = Boolean(req.adminWho && (req.adminWho.perms.has('orders.amounts') || req.adminWho.perms.has('payments')));
    const orders = store.listOrders();
    const list = customerList()
      .filter((c) => !q || looseName(c.name).includes(looseName(q)) || (c.email || '').includes(q) || (digits.length >= 3 && String(c.phone || '').includes(digits)))
      .slice()
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .slice(0, 200)
      .map((c) => {
        const { own: mine, samePhone } = ordersOfAccount(c, orders);
        return {
          ...customers.publicCustomer(c),
          // (Nobody proved the mobile is theirs yet: said next to the credit, which follows the number. #98)
          phoneConfirmed: phoneConfirmed(c),
          orders: mine.length,
          spent: round2(mine.reduce((n, o) => n + (o.total || 0), 0)),
          lastOrder: mine.length ? mine[mine.length - 1].createdAt : null,
          // Guest orders with the same mobile, the number not confirmed as theirs (#57): apart, never as theirs.
          ...(samePhone.length ? { samePhone: { orders: samePhone.length, numbers: samePhone.slice(-5).reverse().map((o) => o.number), spent: round2(samePhone.reduce((n, o) => n + (o.total || 0), 0)), lastOrder: samePhone[samePhone.length - 1].createdAt } } : {}),
          // Gifts they've had from Management (so the same person isn't gifted every time): the mobile's guest orders
          // too, so nobody is gifted twice because an account isn't confirmed yet (#57).
          gifts: [...mine, ...samePhone].filter((o) => !o.cancelled).reduce((n, o) => n + (o.items || []).filter((x) => x.gift).length + (o.extras || []).length, 0),
          // The wallet's credit and where it came from (QA #30).
          // (Only for people who see money: Operations saw each customer's credit. QA #65.)
          ...(seesMoney && c.phone && walletOf(c.phone).entries.length ? { wallet: { balance: walletOf(c.phone).balance, entries: walletOf(c.phone).entries.slice(-10).reverse().map((e) => ({ amount: e.amount, at: e.at, why: e.why, ...(e.orderNo ? { orderNo: e.orderNo } : {}), ...(e.note ? { note: e.note } : {}), ...(e.name ? { name: e.name } : {}) })) } } : {}),
        };
      });
    res.set('Cache-Control', 'no-store');
    res.json({ customers: list, total: customerList().length });
  });
  // A password-reset link the shop sends the customer (WhatsApp or anything), valid 24 hours.
  app.post('/api/admin/customers/:id/reset-link', requireAdmin, (req, res) => {
    const c = findCustomer(req.params.id);
    if (!c) throw new HttpError(404, 'notFound');
    const url = `${notify.siteUrl() || `${isHttps(req) ? 'https' : 'http'}://${req.get('host')}`}/account?reset=${encodeURIComponent(customers.resetToken(auth.customerKey, c, 24, 'a'))}`;
    const phone = String(c.phone || '').replace(/^0/, '20');
    res.json({ url, hours: 24, whatsapp: phone ? `https://wa.me/${phone}` : null });
  });

  // ---------- Coupons (admin) ----------
  // What a coupon gave: the discounts, and the shipping a free-shipping coupon waived (QA 25 Nov: it showed 0).
  const waivedOf = (o) => (o.coupon && o.coupon.freeShipping ? Number(o.coupon.shippingWaived != null ? o.coupon.shippingWaived : shippingFor(o.subtotal)) || 0 : 0);
  const couponRow = (c) => ({ ...c, uses: coupons.usesOf(store.listOrders(), c), discountGiven: accounting.round2(store.listOrders().filter((o) => coupons.usedOn(o, c)).reduce((n, o) => n + (o.discount || 0) + waivedOf(o), 0)) });
  /**
   * Products for the admin's pick lists (coupons, printing houses): archived products ("stop selling")
   * are left out, except ones still in use there (`keep`), marked `archived` so the screen can say so.
   */
  const adminProductList = (keep = new Set()) => PRODUCTS.filter((p) => p.status !== 'removed' || keep.has(p.id))
    .map((p) => ({ id: p.id, name: p.name, category: p.category, ...(p.status === 'removed' ? { archived: true } : {}) }));
  app.get('/api/admin/coupons', requireAdmin, (req, res) => {
    const list = store.db.coupons || [];
    // A change to a coupon waiting for an owner: the row says so, so nobody presses it again (QA 25 Nov).
    const waiting = {};
    for (const a of approvalsAll()) {
      const m = a.status === 'pending' && /^\/api\/admin\/coupons\/([^/?#]+)/.exec(a.path || '');
      if (!m) continue;
      let cid;
      try { cid = decodeURIComponent(m[1]); } catch (e) { continue; }
      (waiting[cid] ||= []).push({ id: a.id, summary: a.summary, by: a.by ? a.by.name : null, at: a.at });
    }
    res.json({ coupons: list.map((c) => ({ ...couponRow(c), ...(waiting[c.id] ? { waiting: waiting[c.id] } : {}) })), products: adminProductList(new Set(list.flatMap((c) => c.products || []))), categories: CATEGORIES });
  });
  const saveCoupon = (req, id) => {
    // An edit sends only what changed (the form, or the list's pause switch): merged onto the coupon as it is now,
    // so a colleague's change made meanwhile stays (QA 25 Nov). A whole coupon, as before, works the same.
    const cur = id && (store.db.coupons || []).find((c) => c.id === id);
    if (id && !cur) throw new HttpError(404, 'couponGone');
    const input = cur && req.body && typeof req.body === 'object' && !Array.isArray(req.body)
      ? (({ id: x, createdAt, updatedAt, ...rest }) => rest)({ ...cur, ...req.body }) // eslint-disable-line no-unused-vars
      : req.body;
    const { coupon, error } = coupons.cleanCoupon(input, { products: PRODUCTS, categories: CATEGORIES, saved: cur || null });
    if (error) throw new HttpError(400, error);
    return store.mutate((db) => {
      db.coupons ||= [];
      couponClash(db.coupons, coupon.code, { id, was: cur ? cur.code : null });
      if (id) {
        const cur = db.coupons.find((c) => c.id === id);
        if (!cur) throw new HttpError(404, 'couponGone');
        for (const k of Object.keys(cur)) if (!['id', 'createdAt'].includes(k)) delete cur[k];
        return Object.assign(cur, coupon, { updatedAt: new Date().toISOString() });
      }
      if (db.coupons.length >= 500) throw new HttpError(400, 'couponValueBad');
      const c = { id: crypto.randomUUID(), ...coupon, createdAt: new Date().toISOString() };
      db.coupons.push(c);
      return c;
    });
  };
  app.post('/api/admin/coupons', requireAdmin, express.json(), (req, res) => res.status(201).json(couponRow(saveCoupon(req))));
  app.put('/api/admin/coupons/:id', requireAdmin, express.json(), (req, res) => res.json(couponRow(saveCoupon(req, req.params.id))));
  app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
    // (One already gone, deleted by someone else meanwhile: said, not "done". QA 26 Nov.)
    store.mutate((db) => {
      if (!(db.coupons || []).some((c) => c.id === req.params.id)) throw new HttpError(404, 'couponGone');
      db.coupons = db.coupons.filter((c) => c.id !== req.params.id);
    });
    res.json({ ok: true });
  });

  // ---------- Accounts: prices, costs, profit, expenses ----------
  const nameOf = (v) => pickEn(v);
  function pricingRow(p) {
    const d = accounting.defaultsFor(p.id);
    const c = (store.db.costs || {})[p.id] || {};
    const extra = p.extraSidePrice != null ? p.extraSidePrice : EXTRA_SIDE_PRICE;
    // (Unit cost and profit for the first regular pack, not a 1-copy one: those cost more per copy.)
    const ref = p.sizes.find((sz) => !sz.smallPack) || p.sizes[0];
    const unit = accounting.itemCostFrom(store.db.costs, { productId: p.id, size: ref, sides: [p.sides[0]], ...(p.blank ? { kind: 'blank' } : {}) });
    return {
      id: p.id, name: p.name, category: p.category, kind: p.kind || 'product', sideCount: p.sides.length,
      // (Sold plain, never made at a printer or workshop: no making boxes, «—». #305)
      ...(p.blank ? { plain: true } : {}),
      basePrice: p.basePrice, extraSidePrice: extra,
      sizes: p.sizes.map((sz) => ({ id: sz.id, label: sz.label, surcharge: sz.surcharge || 0, costExtra: (c.sizes && c.sizes[sz.id]) || 0, ...(sz.smallPack ? { smallPack: true, ownPrice: Boolean(sz.ownPrice) } : {}), ...(sz.off ? { off: true } : {}) })),
      refSize: ref.id,
      defaults: d, costs: { blank: c.blank || 0, printFirst: c.printFirst || 0, printExtra: c.printExtra || 0, embroidery: c.embroidery || 0, other: c.other || 0 },
      // Embroidered products: a stitching cost per piece.
      embroidered: Boolean(p.embroidery),
      costsSet: Boolean(store.db.costs && store.db.costs[p.id]),
      unitCost: unit.total, unitProfit: accounting.round2(p.basePrice + (ref.surcharge || 0) - unit.total),
    };
  }
  // Archived products ("stop selling") are left out; their saved prices and costs stay in the data.
  app.get('/api/admin/pricing', requireAdmin, (req, res) => {
    res.json({ categories: CATEGORIES, products: PRODUCTS.filter((p) => p.status !== 'removed').map(pricingRow), settings: store.db.accountSettings || { shippingCost: 0 }, shippingCharged: deliveryPrices().flat, freeShippingOver: deliveryPrices().freeOver });
  });
  app.put('/api/admin/pricing/:productId', requireAdmin, express.json(), (req, res) => {
    const product = getProduct(req.params.productId);
    if (!product) throw new HttpError(404, 'unknownProduct');
    // Selling prices are the owners': a cost change by finance keeps the prices as they are.
    // (A request with costs only, such as a finance person's cost change approved after they were made an owner,
    // changes the costs only: no price sent isn't "every price emptied". QA 25 Nov.)
    // (A held request being approved, kept with its costs only: it was a cost change by someone without the prices,
    // even when they've been made an owner since. Sent by an owner directly, costs alone still means "back to the
    // built-in prices" too.)
    const sentKeys = Object.keys(req.body || {});
    const costsOnly = sentKeys.length > 0 && sentKeys.every((k) => k === 'costs');
    const ownPrices = req.adminWho.perms.has('prices.edit') && !(req.adminWho.approvalId && costsOnly);
    const pr = ownPrices ? accounting.cleanPricing(product, req.body || {}) : { pricing: null };
    if (pr.error) throw new HttpError(400, pr.error);
    // (A held cost change carries only the boxes it changed: on top of the costs saved now.)
    let costsBody = (req.body || {}).costs || {};
    if (req.adminWho.approvalId && costsOnly && costsBody && typeof costsBody === 'object') {
      const raw = (store.db.costs || {})[product.id] || {};
      costsBody = { ...raw, ...costsBody, sizes: { ...(raw.sizes || {}), ...((costsBody.sizes && typeof costsBody.sizes === 'object') ? costsBody.sizes : {}) } };
    }
    const co = accounting.cleanCosts(product, costsBody);
    if (co.error) throw new HttpError(400, co.error);
    // (No costs sent: the saved ones stay; they're never wiped by a request about prices only.)
    const costsSent = (req.body || {}).costs !== undefined;
    // The activity log says what changed: the selling price old → new, the sizes' prices, the costs (QA 26 Nov: a
    // price change read "(costs)").
    const baseBefore = product.basePrice;
    const sizesBefore = JSON.stringify(product.sizes.map((z) => z.surcharge || 0));
    store.mutate((db) => {
      db.pricing ||= {};
      db.costs ||= {};
      if (!pr.pricing) { /* prices unchanged */ } else if (Object.keys(pr.pricing).length) db.pricing[product.id] = pr.pricing;
      else delete db.pricing[product.id];
      if (!costsSent) return;
      if (Object.keys(co.costs).length) db.costs[product.id] = co.costs;
      else delete db.costs[product.id];
    });
    accounting.applyPricing(PRODUCTS, store.db.pricing);
    const nm = nameOfProduct(product.id);
    const changed = (l) => [
      product.basePrice !== baseBefore ? (l === 'ar' ? `السعر ${moneyIn(baseBefore, l)} ← ${moneyIn(product.basePrice, l)}` : `price ${moneyIn(baseBefore, l)} → ${moneyIn(product.basePrice, l)}`) : '',
      JSON.stringify(product.sizes.map((z) => z.surcharge || 0)) !== sizesBefore ? (l === 'ar' ? 'أسعار المقاسات' : 'size prices') : '',
      costsSent ? (l === 'ar' ? 'التكاليف' : 'costs') : '',
    ].filter(Boolean).join(l === 'ar' ? '، ' : ', ');
    if (changed('en')) res.locals.summary = enAr(`${nm.en} (${changed('en')})`, `${nm.ar} (${changed('ar')})`);
    res.json(pricingRow(product));
  });
  app.put('/api/admin/accounts/settings', requireAdmin, express.json(), (req, res) => {
    const ship = accounting.money((req.body || {}).shippingCost);
    // (An empty box is not 0: the owner types 0 for free shipping.)
    if (ship === undefined || ship === null) throw new HttpError(400, 'badCost');
    const settings = store.mutate((db) => (db.accountSettings = { ...(db.accountSettings || {}), shippingCost: ship }));
    res.json(settings);
  });
  // ---------- Delivery prices (what customers pay; owner's decision, 28 Nov: QA #16) ----------
  // The flat fee, the order value from which delivery is free, and the express fee. An owner changes them; a staff
  // member's change waits for an owner (src/roles.js). Saved for every copy of the app; the shop uses them at once.
  const cleanDeliveryPrices = (b) => {
    const out = {};
    const limits = { flat: 2000, freeOver: 100000, express: 2000 };
    for (const k of Object.keys(limits)) {
      const v = accounting.money((b || {})[k]);
      if (v === undefined || v === null || v > limits[k]) return { error: 'badDeliveryPrice', field: k };
      out[k] = v;
    }
    return { prices: out };
  };
  app.get('/api/admin/delivery-prices', requireAdmin, (req, res) => {
    res.json({ prices: deliveryPrices(), saved: Boolean(store.db.deliveryPrices), defaults: { flat: SHIPPING_FLAT, freeOver: FREE_SHIPPING_OVER } });
  });
  app.put('/api/admin/delivery-prices', requireAdmin, express.json({ limit: '2kb' }), (req, res) => {
    const { prices, error, field } = cleanDeliveryPrices(req.body);
    if (error) throw new HttpError(400, error, { field });
    const before = deliveryPrices();
    store.mutate((db) => { db.deliveryPrices = { ...prices, at: new Date().toISOString() }; });
    const now = deliveryPrices();
    const ch = (l) => [['flat', 'delivery', 'التوصيل'], ['freeOver', 'free from', 'مجاني من'], ['express', 'express', 'السريع']]
      .filter(([k]) => before[k] !== now[k]).map(([k, en, ar]) => `${l === 'ar' ? ar : en} ${moneyIn(before[k], l)} ${l === 'ar' ? '←' : '→'} ${moneyIn(now[k], l)}`).join(l === 'ar' ? '، ' : ', ');
    if (ch('en')) res.locals.summary = enAr(`Delivery prices: ${ch('en')}`, `أسعار التوصيل: ${ch('ar')}`);
    res.json({ prices: now, saved: true });
  });
  const reportFor = (req) => {
    const d = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null);
    return accounting.report({ orders: store.listOrders(), costs: store.db.costs, expenses: store.db.expenses, settings: store.db.accountSettings, jobCharges: store.db.jobCharges, stockMoves: store.db.stockMoves, stockLots: store.db.stockLots, materials: store.db.materials, recipes: store.db.recipes, cashMoves: store.db.cashMoves, houses: store.db.printHouses, from: d(req.query.from), to: d(req.query.to) });
  };
  // ---------- «الإحصائيات» (Management's approved picture, 30 Nov): totals, four lists, every product, one product ----------
  // Money from the Accounts report (the same as «الحسابات»), counts and problems from the orders. Amounts are hidden from
  // people who don't see them (revenue, cost, profit, margin, avgOrder).
  const statsPeriod = (req) => {
    const d = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null);
    const from = d(req.query.from);
    const to = d(req.query.to);
    const live = store.listOrders().filter((o) => !o.cancelled);
    const reportOf = (f, t) => accounting.report({ orders: store.listOrders(), costs: store.db.costs, expenses: store.db.expenses, settings: store.db.accountSettings, jobCharges: store.db.jobCharges, stockMoves: store.db.stockMoves, stockLots: store.db.stockLots, materials: store.db.materials, recipes: store.db.recipes, cashMoves: store.db.cashMoves, from: f, to: t });
    return { from, to, live, report: reportOf(from, to), reportOf, orders: live.filter((o) => stats.within(finance.dayOf, o, from, to)) };
  };
  app.get('/api/admin/stats', requireAdmin, (req, res) => {
    const p = statsPeriod(req);
    const today = finToday();
    // (The period to compare with: the page sends the like-for-like one, e.g. the same days of last month; else the
    // same number of days just before.)
    const d = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : null);
    const prev = d(req.query.pfrom) && d(req.query.pto) ? { from: d(req.query.pfrom), to: d(req.query.pto) } : stats.previous(p.from, p.to);
    const catalog = PRODUCTS.filter((x) => x.status !== 'removed').map((x) => ({ id: x.id, name: x.name, category: x.category }));
    // (Delays, complaints, made again: the second approved picture, 30 Nov.)
    const serviceFor = (f, t) => stats.serviceOf({ orders: p.live.filter((o) => stats.within(finance.dayOf, o, f, t)), allOrders: p.live, from: f, to: t, dayOf: finance.dayOf, today });
    const service = serviceFor(p.from, p.to);
    const products = stats.productsOf({ report: p.report, orders: p.orders, allOrders: p.live, catalog, dayOf: finance.dayOf, today, lateIds: new Set(service.late.orderIds) });
    const { orderIds, ...late } = service.late;
    res.json({
      from: p.from, to: p.to, today,
      totals: { ...stats.totalsOf(p.report, p.orders), ...service.totals },
      ...(prev ? { previous: { ...prev, totals: { ...stats.totalsOf(p.reportOf(prev.from, prev.to), p.live.filter((o) => stats.within(finance.dayOf, o, prev.from, prev.to))), ...serviceFor(prev.from, prev.to).totals } } } : {}),
      late, complaints: service.complaints, noDue: service.noDue,
      houses: stats.housesOf({ allOrders: p.live, houses: houses(), charges: store.db.jobCharges, from: p.from, to: p.to, dayOf: finance.dayOf, today }),
      products,
      lists: stats.listsOf(products, new Set(catalog.map((x) => x.id))),
      reason: stats.topReason(p.orders),
      categories: CATEGORIES.filter((c) => catalog.some((x) => x.category === c.id)).map((c) => ({ id: c.id, name: c.name })),
      lowMargin: stats.LOW_MARGIN,
    });
  });
  // One printer or workshop in the period: its jobs (the late ones first, with the days) and the products it made.
  app.get('/api/admin/stats/houses/:houseId', requireAdmin, (req, res) => {
    const p = statsPeriod(req);
    const h = houses().find((x) => x.id === req.params.houseId);
    const d = stats.houseDetail({ houseId: req.params.houseId, allOrders: p.live, from: p.from, to: p.to, dayOf: finance.dayOf, today: finToday() });
    if (!h && !d.jobs.length) throw new HttpError(404, 'houseNotFound');
    res.json({ ...d, name: h ? h.name : null });
  });
  // The product table as a file for Excel (money columns only for people who see amounts).
  app.get('/api/admin/stats.csv', requireAdmin, (req, res) => {
    const p = statsPeriod(req);
    const catalog = PRODUCTS.filter((x) => x.status !== 'removed').map((x) => ({ id: x.id, name: x.name }));
    const service = stats.serviceOf({ orders: p.orders, allOrders: p.live, from: p.from, to: p.to, dayOf: finance.dayOf, today: finToday() });
    const products = stats.productsOf({ report: p.report, orders: p.orders, allOrders: p.live, catalog, dayOf: finance.dayOf, today: finToday(), lateIds: new Set(service.late.orderIds) });
    const houseRows = stats.housesOf({ allOrders: p.live, houses: houses(), charges: store.db.jobCharges, from: p.from, to: p.to, dayOf: finance.dayOf, today: finToday() });
    const lang = langOf(req);
    const who = req.adminWho;
    res.set('Content-Disposition', `attachment; filename="statistics-${p.from || 'start'}-to-${p.to || 'today'}.csv"`);
    res.type('text/csv; charset=utf-8').send(stats.statsCsv(products, { lang, amounts: Boolean(who && who.perms.has('orders.amounts')), nameOf: (v) => (v && typeof v === 'object' ? v[lang] || v.en : v), houses: houseRows }));
  });
  app.get('/api/admin/stats/products/:productId', requireAdmin, (req, res) => {
    const p = statsPeriod(req);
    const houseNames = new Map(houses().map((h) => [h.id, h.name]));
    res.json(stats.productDetail({ productId: req.params.productId, report: p.report, orders: p.orders, allOrders: p.live, dayOf: finance.dayOf, today: finToday(), houseNames }));
  });
  // (With the cash book's places: an expense can say where it was paid from, and comes off that place.)
  // (Each item with what it has really used so far: a typed cost below it is asked about first, #298.)
  const withReal = (r) => { const ev = ledger.realEvents(store.db); for (const o of r.orders || []) for (const i of o.items || []) i.realUsed = Math.round((ev.get(i.id) || []).reduce((n, e) => n + e.cost, 0) * 100) / 100; return r; };
  app.get('/api/admin/accounts', requireAdmin, (req, res) => res.json({ ...withReal(reportFor(req)), categories: acct.categoryList().filter((c) => !c.archived).map((c) => c.id), categoryList: acct.categoryList() /* acct: categories as data (§3) */, places: finance.placesOf(store.db).filter((x) => !x.archived) }));
  app.get('/api/admin/accounts.csv', requireAdmin, (req, res) => {
    const r = reportFor(req);
    res.set('Content-Disposition', `attachment; filename="accounts-${r.from || 'start'}-to-${r.to || 'today'}.csv"`);
    // (Each item with its product code, for the accountant: #136.)
    const codes = new Map(store.listOrders().flatMap((o) => o.items.map((it) => { const x = itemSkus(it); return [it.id, x.skuLines ? [...new Set(x.skuLines.map((l) => l.sku))].join(' ') : x.sku || '']; })));
    res.type('text/csv; charset=utf-8').send(accounting.reportCsv(r, nameOf, { lang: langOf(req), skuOf: (id) => codes.get(id) || '' }));
  });
  // (Only a cost sent clears or sets it: a request without the field changed nothing but cleared the saved cost. An
  // explicit null or empty clears it, as the dashboard's emptied box does. QA 26 Nov.)
  const hasKey = (b, k) => Boolean(b) && typeof b === 'object' && !Array.isArray(b) && Object.prototype.hasOwnProperty.call(b, k);
  app.patch('/api/admin/items/:itemId/cost', requireAdmin, express.json(), (req, res) => {
    if (!hasKey(req.body, 'actualCost')) throw new HttpError(400, 'badCost');
    const v = accounting.money(req.body.actualCost);
    if (v === undefined) throw new HttpError(400, 'badCost');
    store.mutate(() => {
      const found = store.findItem(req.params.itemId);
      if (!found) throw new HttpError(404, 'itemNotFound');
      // (D-76, #266: the books take a typed cost from the day it was typed, so its day is kept with it.)
      if (v === null) { delete found.item.actualCost; delete found.item.actualCostAt; } else { found.item.actualCost = v; found.item.actualCostAt = finance.dayOf(new Date().toISOString()); }
    });
    res.json({ ok: true });
  });
  app.patch('/api/admin/orders/:orderId/shipping-cost', requireAdmin, express.json(), (req, res) => {
    if (!hasKey(req.body, 'actualShipping')) throw new HttpError(400, 'badCost');
    const v = accounting.money(req.body.actualShipping);
    if (v === undefined) throw new HttpError(400, 'badCost');
    store.mutate(() => {
      const order = store.getOrder(req.params.orderId);
      if (!order) throw new HttpError(404, 'notFound');
      if (v === null) delete order.actualShipping;
      else order.actualShipping = v;
    });
    res.json({ ok: true });
  });
  app.post('/api/admin/expenses', requireAdmin, express.json(), (req, res) => {
    const { expense, error } = accounting.cleanExpense(req.body || {}, { categories: acct.categoryIds() }); // acct: categories as data (§3)
    if (error) throw new HttpError(400, error);
    acct.lockCheck(expense.date); // acct: month lock (§2)
    // «التسويق» stage 3: an «إعلانات» expense keeps its channel and campaign or influencer (picture m5).
    Object.assign(expense, marketing.adFields(req.body, expense.category));
    // (Paid from a place in the cash book: it comes off that place's balance. Optional, as before.)
    const pid = req.body && req.body.placeId;
    if (pid) {
      if (!finance.placesOf(store.db).some((x) => x.id === pid && !x.archived)) throw new HttpError(400, 'badPlace');
      expense.placeId = pid;
    }
    const created = store.mutate((db) => {
      db.expenses ||= [];
      if (db.expenses.length >= 5000) throw new HttpError(400, 'badCost');
      const e = { id: crypto.randomUUID(), ...expense, createdAt: new Date().toISOString(), ...whoStamp(req) }; // acct: who recorded it (§5.3)
      db.expenses.push(e);
      return e;
    });
    res.status(201).json(created);
  });
  app.delete('/api/admin/expenses/:id', requireAdmin, (req, res) => {
    const was = (store.db.expenses || []).find((e) => e.id === req.params.id && !e.void); // acct:
    if (was) acct.lockCheck(was.date); // acct: month lock (§2)
    store.mutate((db) => {
      // (Already deleted: said so, e.g. a second approved request to delete it.)
      if (!(db.expenses || []).some((e) => e.id === req.params.id && !e.void)) throw new HttpError(404, 'expenseGone'); // acct: a voided one is gone
      acct.voidRecord('expense', req.params.id, req); // acct: void, never delete (§5.2)
    });
    res.json({ ok: true });
  });


  // ---------- The finance panel (owner's plan, 29 Nov 2026): suppliers, printing houses, the cash book ----------
  // The rules are in src/finance.js. What we owe each supplier and printing house (bills, and later the houses' job
  // charges), what we paid (from a place of the cash book), returns and discounts; a statement for any period, as a
  // file (Excel) or a private link for WhatsApp; each place's balance from the day the panel started.
  const finSettings = () => ({ payLimit: 5000, ...(store.db.finSettings || {}) });
  /** A calendar day in words, as people read it: "29 November 2026" / «٢٩ نوفمبر ٢٠٢٦». */
  function dayWords(d, lang) {
    if (!finance.isDay(d)) return String(d || '');
    return new Date(`${d}T12:00:00Z`).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  }
  const finToday = () => finance.dayOf(new Date().toISOString());
  /** The day the cash book counts from: set the first time anyone opens the panel (no opening amounts). */
  const finStart = () => {
    if (store.db.finSettings && store.db.finSettings.startDate) return store.db.finSettings.startDate;
    return store.mutate((db) => {
      db.finSettings = { ...(db.finSettings || {}) };
      if (!db.finSettings.startDate) db.finSettings.startDate = finToday();
      return db.finSettings.startDate;
    });
  };
  const partyFor = (id) => {
    const p = finance.partyOf(store.db, String(id || ''));
    if (!p) throw new HttpError(404, 'partyNotFound');
    return p;
  };
  const placeName = (id, lang = 'ar') => { const x = finance.placesOf(store.db).find((y) => y.id === id); return x ? (typeof x.name === 'object' ? x.name[lang] || x.name.en : x.name) : id; };
  /** Over the limit Management set: a team member's payment, return or cash movement waits for Management. */
  // (The day's total counts: a large payment split into small ones the same day waits like the large one.)
  const overPayLimit = (amount, sameDay = 0) => finance.round2(Number(amount) + sameDay) > Number(finSettings().payLimit || 0);
  // (The day's total is what was ENTERED today, whatever date was typed: back-dating several payments slipped past it.
  // Security review, 29 Nov. Transfer fees count as money taken out; a count's difference either way counts too.)
  const enteredToday = (x) => x.createdAt && finance.dayOf(x.createdAt) === finToday();
  const paidToday = (partyId) => (store.db.supPayments || []).filter((x) => x.partyId === partyId && !x.void /* acct: */ && enteredToday(x)).reduce((n, x) => n + x.amount, 0);
  const billedToday = (partyId) => (store.db.bills || []).filter((x) => x.partyId === partyId && !x.void && enteredToday(x)).reduce((n, x) => n + x.total, 0);
  const returnedToday = (partyId) => (store.db.supReturns || []).filter((x) => x.partyId === partyId && !x.void /* acct: */ && enteredToday(x)).reduce((n, x) => n + x.amount, 0);
  const takenToday = (placeId) => (store.db.cashMoves || []).filter((x) => !x.void /* acct: */ && enteredToday(x) && ((x.kind === 'withdraw' && x.placeId === placeId) || (x.kind === 'transfer' && x.from === placeId && x.fee))).reduce((n, x) => n + (x.kind === 'withdraw' ? -x.amount : x.fee), 0);
  const putToday = (placeId) => (store.db.cashMoves || []).filter((x) => !x.void /* acct: */ && enteredToday(x) && x.kind === 'deposit' && x.placeId === placeId).reduce((n, x) => n + x.amount, 0);
  const countedToday = (placeId) => (store.db.cashMoves || []).filter((x) => !x.void /* acct: */ && enteredToday(x) && x.kind === 'count' && !x.start && x.placeId === placeId).reduce((n, x) => n + Math.abs(x.amount), 0);
  /**
   * A team member's date: not in the future, and not more than 45 days back (older, or before the cash book started,
   * is Management's: it changes statements already sent). Management may enter any date.
   */
  const dateOkFor = (req, day) => {
    if (!req.adminWho || req.adminWho.role === 'owner' || (req.adminWho.perms && req.adminWho.perms.has('approvals'))) return true;
    const today = finToday();
    return day <= today && day >= finance.addDays(today, -45);
  };
  const whoStamp = (req) => ({ by: req.adminWho ? req.adminWho.id : null, byName: whoName(req), ...(req.adminWho && req.adminWho.approvalId ? { approvedBy: req.adminWho.approvedBy || null } : {}) });
  // acct: «الدفاتر» (Management's plan, 1 Dec 2026, #142): the books' routes, the month lock and their approval checks.
  const acct = acctRoutes.mount(app, { store, guard: requireAdmin, HttpError, express, dataDir, finSettings, whoStamp, enAr, moneyIn, langOf, staff: staffList, timers: Boolean(cleanupEvery), linkKey: auth.statementKey, siteUrl: notify.siteUrl }); // acct:
  Object.assign(APPROVAL_CHECKS, acct.approvalChecks); // acct:
  // wh: «المخزن» (Management's decisions of 2 Dec 2026, #202; docs/warehouse/how-it-works.md §4).
  const whRoutes = warehouseRoutes.mount(app, { store, guard: requireAdmin, HttpError, express, products: () => PRODUCTS, getProduct, parties: () => finance.partiesOf(store.db), lockCheck: acct.lockCheck, whoName, isLocked,
    orders: () => store.listOrders(), waitsForPayment, useArgsOf: whUseArgs, // wh: (stage 2: the paid items to make, and what each takes)
    jobArgsOf: whJobArgs, dataDir, sharp, // wh: (stage 3: a work plan's job; the notes' photos)
    readyOf: whReadyOf }); // wh: (stage 4: an item's ready design, for a ready-made piece)
  Object.assign(APPROVAL_CHECKS, whRoutes.approvalChecks); // wh:
  // ni: «سجّل فاتورتهم», a printer's or workshop's invoice matched to its open jobs (#240 additions 4 to 6; D-72).
  const hinvDeps = { store, guard: requireAdmin, HttpError, express, lockCheck: acct.lockCheck, whoName, finSettings, finToday, dateOkFor, enAr, moneyIn, dataDir, sharp, products: () => PRODUCTS.filter((p) => p.status !== 'removed') }; // ni:
  houseInvoiceRoutes.mount(app, hinvDeps); // ni:
  Object.assign(APPROVAL_CHECKS, houseInvoiceRoutes.approvalChecks(hinvDeps)); // ni:

  app.get('/api/admin/finance/settings', requireAdmin, (req, res) => res.json({ ...finSettings(), startDate: finStart(), places: finance.placesOf(store.db) }));
  app.put('/api/admin/finance/settings', requireAdmin, express.json({ limit: '2kb' }), (req, res) => {
    const b = req.body || {};
    // The limit. (Nothing about VAT for now: owner, 29 Nov.)
    const next = {};
    if ('payLimit' in b) {
      const limit = finance.amountOf(b.payLimit, { min: 0, max: 1e8 });
      if (limit === undefined) throw new HttpError(400, 'badAmount');
      next.payLimit = limit;
    }
    if (!Object.keys(next).length) throw new HttpError(400, 'badRequest');
    const out = store.mutate((db) => { db.finSettings = { ...(db.finSettings || {}), ...next }; return db.finSettings; });
    const said = [];
    if ('payLimit' in next) said.push([`Payments over ${moneyIn(next.payLimit, 'en')} wait for Management`, `الدفعات اللي أكتر من ${moneyIn(next.payLimit, 'ar')} تستنى الإدارة`]);
    res.locals.summary = enAr(said.map((x) => x[0]).join('; '), said.map((x) => x[1]).join('، '));
    res.json({ ...finSettings(), ...out });
  });

  /** The list: every supplier and printing house with what we owe, what is late, what is due soon. */
  app.get('/api/admin/parties', requireAdmin, (req, res) => {
    const today = finToday();
    // (A printing house: how many of its jobs still have no price, for the tag on the list.)
    const unpriced = new Map();
    for (const c of store.db.jobCharges || []) if (!c.void && c.priced === false) unpriced.set(c.partyId, (unpriced.get(c.partyId) || 0) + 1);
    const list = finance.partiesOf(store.db).map((p) => ({ ...p, ...finance.partySummary(store.db, p, today), ...(p.kind === 'house' ? { unpriced: unpriced.get(p.id) || 0 } : {}) }));
    const sum = (k) => finance.round2(list.reduce((n, p) => n + Math.max(0, p[k] || 0), 0));
    res.json({ today, parties: list, totals: { owed: sum('balance'), overdue: sum('overdue'), dueSoon: sum('dueSoon'), paidMonth: sum('paidMonth') }, payLimit: finSettings().payLimit, places: finance.placesOf(store.db), materials: store.db.materials || [] });
  });
  app.post('/api/admin/parties', requireAdmin, express.json({ limit: '4kb' }), (req, res) => {
    const { party, error } = finance.cleanParty(req.body);
    if (error) throw new HttpError(400, error);
    const made = store.mutate((db) => {
      db.parties ||= [];
      if (db.parties.length >= 2000) throw new HttpError(400, 'tooMany');
      if (finance.partiesOf(db).some((x) => !x.archived && x.name.toLowerCase() === party.name.toLowerCase())) throw new HttpError(409, 'partyExists');
      const p = { id: crypto.randomUUID(), kind: 'supplier', ...party, createdAt: new Date().toISOString() };
      db.parties.push(p);
      return p;
    });
    res.locals.summary = enAr(`New supplier: ${made.name}`, `مورد جديد: ${made.name}`);
    res.status(201).json(made);
  });
  app.put('/api/admin/parties/:id', requireAdmin, express.json({ limit: '4kb' }), (req, res) => {
    const cur = partyFor(req.params.id);
    const { party, error } = finance.cleanParty(req.body, { house: cur.kind === 'house' });
    if (error) throw new HttpError(400, error);
    const saved = store.mutate((db) => {
      db.parties ||= [];
      const i = db.parties.findIndex((x) => x.id === cur.id);
      // (A printing house: its money details only; its name and numbers stay the house's.)
      const next = cur.kind === 'house' ? { id: cur.id, kind: 'house', houseId: cur.houseId, ...party } : { ...(db.parties[i] || {}), ...party, id: cur.id, kind: 'supplier' };
      if (cur.kind !== 'house') for (const k of ['phone', 'whatsapp', 'email', 'note', 'termsDays']) if (!(k in party)) delete next[k];
      if (!party.archived) delete next.archived;
      next.updatedAt = new Date().toISOString();
      if (i >= 0) db.parties[i] = next;
      else db.parties.push(next);
      return next;
    });
    // (A printer or workshop is never «مورد»: Management's wording rule of 30 Nov. #282.)
    res.locals.summary = cur.kind === 'house' ? enAr(`Printer / workshop details: ${cur.name}`, `بيانات مطبعة/ورشة: ${cur.name}`) : enAr(`Supplier details: ${cur.name}`, `بيانات مورد: ${cur.name}`);
    res.json(finance.partyOf(store.db, saved.id));
  });
  /** One account: its numbers, its open bills, and the statement for the period asked (from / to, else 3 months). */
  function partyView(p, q) {
    const today = finToday();
    const day = (v) => (finance.isDay(v) ? v : null);
    const to = day(q.to) || today;
    const from = day(q.from) || finance.addDays(today, -90);
    const entries = finance.entriesOf(store.db, p.id);
    return { party: p, summary: finance.partySummary(store.db, p, today), open: finance.openItemsFor(entries, today, p), statement: finance.statement(entries, from, to), today };
  }
  app.get('/api/admin/parties/:id', requireAdmin, (req, res) => {
    const p = partyFor(req.params.id);
    const v = partyView(p, req.query);
    // (The bills in full: their lines, for the bill's own view.)
    v.bills = (store.db.bills || []).filter((b) => b.partyId === p.id && !b.void).slice(-200).reverse();
    // A printing house: the jobs sent to it, newest first (each with where it is now), and its price list.
    if (p.kind === 'house') {
      v.jobs = finance.houseJobs(store.db, p, v.today);
      v.prices = (store.db.housePrices || {})[p.houseId] || [];
      // (#292: what it makes, set in «المطابع والورش» → «مين يطبع كل منتج».)
      printersOnce();
      v.makes = finance.houseMakes(store.db, p.houseId);
    }
    res.json({ ...v, places: finance.placesOf(store.db), payLimit: finSettings().payLimit, pending: pendingForParty(p.id) });
  });
  app.get('/api/admin/parties/:id/statement.csv', requireAdmin, (req, res) => {
    const p = partyFor(req.params.id);
    const v = partyView(p, req.query);
    const lang = req.query.lang === 'en' ? 'en' : 'ar';
    res.set('Content-Type', 'text/csv; charset=utf-8');
    // (Only plain letters in filename="…": Node refuses an Arabic name there, 500 for any Arabic supplier; the name as
    // it is goes in filename*, which browsers and the dashboard's download read first.)
    const asciiName = String(p.name).replace(/[^\w-]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'account';
    res.set('Content-Disposition', `attachment; filename="statement-${asciiName}-${v.statement.from}-${v.statement.to}.csv"; filename*=UTF-8''${encodeURIComponent(`statement-${String(p.name).slice(0, 40)}-${v.statement.from}-${v.statement.to}.csv`)}`);
    res.send(finance.statementCsv(v.statement, p, { lang, placeName: (id) => placeName(id, lang) }));
  });
  // A private link to one statement (WhatsApp, print, PDF): signed, read-only, for 30 days; no sign-in, no other data.
  const STATEMENT_DAYS = 30;
  /** A statement link's signature: its own key (never the sign-in key: security review, 29 Nov). */
  const statementSign = (body) => crypto.createHmac('sha256', auth.statementKey).update(`statement.${body}`).digest('base64url');
  app.post('/api/admin/parties/:id/statement-link', requireAdmin, express.json({ limit: '1kb' }), (req, res) => {
    const p = partyFor(req.params.id);
    const b = req.body || {};
    const v = partyView(p, b);
    const exp = Date.now() + STATEMENT_DAYS * 864e5;
    const lang = b.lang === 'en' ? 'en' : 'ar';
    const body = Buffer.from(JSON.stringify({ p: p.id, f: v.statement.from, t: v.statement.to, e: exp, l: lang })).toString('base64url');
    const token = `${body}.${statementSign(body)}`;
    const url = `${notify.siteUrl() || `${isHttps(req) ? 'https' : 'http'}://${req.get('host')}`}/statement?t=${token}`;
    const wa = String(p.whatsapp || p.phone || '').replace(/[^\d]/g, '').replace(/^0(?=1)/, '20');
    const owed = v.statement.closing;
    const msg = lang === 'ar'
      ? `كشف حساب من إبداع لـ ${p.name}\nمن ${dayWords(v.statement.from, 'ar')} لـ ${dayWords(v.statement.to, 'ar')}\nالرصيد ${owed >= 0 ? 'المستحق لكم' : 'لينا عندكم'}: ${moneyIn(Math.abs(owed), 'ar')}\nالتفاصيل: ${url}`
      : `Statement from ebda3 for ${p.name}\n${dayWords(v.statement.from, 'en')} to ${dayWords(v.statement.to, 'en')}\nBalance ${owed >= 0 ? 'due to you' : 'in our favour'}: ${moneyIn(Math.abs(owed), 'en')}\nDetails: ${url}`;
    res.locals.summary = enAr(`Statement link for ${p.name} (${dayWords(v.statement.from, 'en')} to ${dayWords(v.statement.to, 'en')})`, `لينك كشف حساب لـ ${p.name} (من ${dayWords(v.statement.from, 'ar')} لـ ${dayWords(v.statement.to, 'ar')})`);
    res.json({ url, expiresAt: new Date(exp).toISOString(), whatsapp: wa ? `https://wa.me/${wa}?text=${encodeURIComponent(msg)}` : null, text: msg });
  });
  /** The statement a link opens (the supplier's own view): its lines only, in the language it was made in. */
  app.get('/api/statement', (req, res) => {
    res.set('Cache-Control', 'no-store');
    const m = /^([A-Za-z0-9_-]{20,800})\.([A-Za-z0-9_-]{43})$/.exec(String(req.query.t || ''));
    if (!m || !sameSecret(m[2], statementSign(m[1]))) throw new HttpError(404, 'statementGone');
    let t;
    try { t = JSON.parse(Buffer.from(m[1], 'base64url').toString('utf8')); } catch (e) { throw new HttpError(404, 'statementGone'); }
    if (!t || !(t.e > Date.now())) throw new HttpError(410, 'statementOld');
    const p = finance.partyOf(store.db, t.p);
    if (!p) throw new HttpError(404, 'statementGone');
    const st = finance.statement(finance.entriesOf(store.db, p.id), t.f, t.t);
    const lang = t.l === 'en' ? 'en' : 'ar';
    // (Only what a statement says: no bill lines' costs beyond the bill, no other suppliers, no cash places' balances.)
    res.json({
      lang, party: { name: p.name }, shop: { name: 'إبداع · ebda3.me', whatsapp: notify.shopWhatsApp() || '' }, expiresAt: new Date(t.e).toISOString(), printedAt: new Date().toISOString(),
      statement: { ...st, lines: st.lines.map((e) => ({ date: e.date, kind: e.kind, no: e.no || '', orderNo: e.orderNo || '', text: e.text || '', ref: e.ref || '', place: e.placeId ? placeName(e.placeId, lang) : '', debit: e.debit, credit: e.credit, balance: e.balance })) },
    });
  });
  app.get(/^\/statement(?:\.html)?$/, (req, res, next) => {
    const html = pageFor('statement');
    if (!html) return next();
    res.set({ 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', 'Content-Security-Policy': pageCsp.get('statement') });
    res.type('html').send(html);
  });

  /** A bill, saved; with what was paid at once (from a place) as a payment of its own. */
  function saveBill(req) {
    const b = req.body || {};
    const p = partyFor(b.partyId);
    const { bill, error } = finance.cleanBill(b, { materials: store.db.materials || [] });
    if (error) throw new HttpError(400, error);
    acct.lockCheck(bill.date); // acct: month lock (§2)
    // How it is paid: all now, part now (the rest on credit), or on credit (nothing now).
    const paidNow = b.paidNow === 'all' ? bill.total : b.paidNow == null || b.paidNow === '' || b.paidNow === 0 ? 0 : finance.amountOf(b.paidNow);
    if (paidNow === undefined || paidNow > bill.total + 0.004) throw new HttpError(400, 'badPaidNow');
    if (paidNow > 0 && !finance.placesOf(store.db).some((x) => x.id === b.placeId && !x.archived)) throw new HttpError(400, 'badPlace');
    if (paidNow < bill.total && !bill.dueDate) bill.dueDate = finance.addDays(bill.date, p.termsDays || 0);
    const now = new Date().toISOString();
    // wh: a receipt note Finance matches this bill to (the storekeeper counted the goods in before it was entered).
    const whNote = b.receiptId ? whIn.noteOf(store.db, String(b.receiptId)) : null; // wh:
    if (b.receiptId && (!whNote || whNote.partyId !== p.id)) throw new HttpError(400, 'whReceiptGone'); // wh:
    return store.mutate((db) => {
      db.bills ||= [];
      if (db.bills.length >= 50000) throw new HttpError(400, 'tooMany');
      const saved = { id: crypto.randomUUID(), partyId: p.id, ...bill, createdAt: now, ...whoStamp(req) };
      // (Filled from a photo: the photo stays with the bill, shown on it and on the statement. #102.)
      const read = typeof b.readId === 'string' && READ_ID.test(b.readId) ? (db.billReads || {})[b.readId] : null;
      if (read && !read.billId) {
        read.billId = saved.id;
        saved.photo = { readId: b.readId, pages: (read.files || []).length };
        if (read.etaUuid) saved.etaUuid = read.etaUuid;
        // What the person set or changed against the read is remembered for this supplier's next bill (#103, 2a).
        const got = billLearning.learn({ aliases: db.billAliases || {}, units: db.billUnits || {} }, { supplierId: p.id, draftLines: read.draftLines || [], savedLines: Array.isArray(b.lines) ? b.lines : [], materials: db.materials || [] });
        if (got.learned.length) {
          db.billAliases = got.aliases;
          db.billUnits = got.units;
        }
      }
      db.bills.push(saved);
      // (D-50: a line ticked «ده أصل (ماكينة)» is a machine in «الشركاء والأصول», bought with this bill: its cost is the
      // bill's line (the bill posts Dr 1500 / Cr the supplier), spread over its life from the bill's month.)
      for (const l of saved.lines) {
        if (!l.asset) continue;
        db.assets ||= [];
        const a = { id: crypto.randomUUID(), name: l.text, cost: l.total, scrap: 0, lifeMonths: l.asset.lifeMonths, date: saved.date, from: { billId: saved.id, partyId: p.id }, createdAt: now, ...whoStamp(req) };
        db.assets.push(a);
        l.assetId = a.id;
      }
      // Lines naming a material: into stock at their price (first settling pieces used while there was none).
      // (wh: a stock item the warehouse runs: «في الطريق» until the storekeeper counts it in, src/wh-receive.js.)
      for (const l of saved.lines) if (l.materialId) stock.addLot(db, { materialId: l.materialId, qty: l.qty, unitCost: l.price, date: saved.date, source: 'bill', billId: saved.id, partyId: p.id, at: now, id: crypto.randomUUID(), placeId: whIn.billPlace(db, l.materialId, p.id) }); // wh:
      if (whNote) saved.matched = whIn.matchNote(db, whNote, saved, { date: saved.date > whNote.date ? saved.date : whNote.date, at: now, newId: () => crypto.randomUUID() }); // wh:
      let pay = null;
      if (paidNow > 0) {
        db.supPayments ||= [];
        pay = { id: crypto.randomUUID(), partyId: p.id, amount: finance.round2(paidNow), date: bill.date, placeId: b.placeId, billId: saved.id, ref: bill.no ? `#${bill.no}` : '', createdAt: now, ...whoStamp(req) };
        db.supPayments.push(pay);
      }
      return { bill: saved, payment: pay, party: { id: p.id, name: p.name, ...finance.partySummary(db, p, finToday()) } };
    });
  }
  function savePayment(req) {
    const b = req.body || {};
    const p = partyFor(b.partyId);
    const { payment, error } = finance.cleanPayment(b, { places: finance.placesOf(store.db) });
    if (error) throw new HttpError(400, error);
    acct.lockCheck(payment.date); // acct: month lock (§2)
    return store.mutate((db) => {
      db.supPayments ||= [];
      const saved = { id: crypto.randomUUID(), partyId: p.id, ...payment, createdAt: new Date().toISOString(), ...whoStamp(req) };
      db.supPayments.push(saved);
      return { payment: saved, party: { id: p.id, name: p.name, ...finance.partySummary(db, p, finToday()) } };
    });
  }
  function saveReturn(req) {
    const b = req.body || {};
    const p = partyFor(b.partyId);
    const { ret, error } = finance.cleanReturn(b, { materials: store.db.materials || [] });
    if (error) throw new HttpError(400, error);
    acct.lockCheck(ret.date); // acct: month lock (§2)
    return store.mutate((db) => {
      db.supReturns ||= [];
      const saved = { id: crypto.randomUUID(), partyId: p.id, ...ret, createdAt: new Date().toISOString(), ...whoStamp(req) };
      // (Goods sent back leave stock, oldest first, as a 'return': not waste, so not a loss in Accounts.)
      if (ret.materialId) saved.moveId = stock.consume(db, { materialId: ret.materialId, qty: ret.qty, kind: 'return', date: ret.date, at: saved.createdAt, id: crypto.randomUUID(), note: ret.text, by: whoName(req), placeId: whIn.returnPlace(db, ret.materialId, p.id, ret.qty) }).id; // wh: billed, never delivered: from what is on the way
      db.supReturns.push(saved);
      return { ret: saved, party: { id: p.id, name: p.name, ...finance.partySummary(db, p, finToday()) } };
    });
  }
  /** A place's balance in the book now, and whether it was ever counted (the first count is its starting amount). */
  const placeNow = (placeId) => {
    const moves = finance.cashMoves(store.db, finStart());
    return { balance: finance.round2(moves.filter((m) => m.placeId === placeId).reduce((n, m) => n + m.amount, 0)), counted: (store.db.cashMoves || []).some((m) => m.kind === 'count' && !m.void /* acct: */ && m.placeId === placeId) };
  };
  /** A count: the difference between the money found and the book (a shortage is negative). */
  const countOf = (move) => {
    const now = placeNow(move.placeId);
    return { ...move, amount: finance.round2(move.counted - now.balance), ...(now.counted ? {} : { start: true }) };
  };
  function saveCashMove(req) {
    const { move, error } = finance.cleanCashMove(req.body, { places: finance.placesOf(store.db) });
    if (error) throw new HttpError(400, error);
    acct.lockCheck(move.date); // acct: month lock (§2)
    finStart();
    return store.mutate((db) => {
      db.cashMoves ||= [];
      const shown = move.kind === 'count' && req.adminWho && req.adminWho.approvalId && typeof (req.body || {}).expectDiff === 'number' ? finance.round2(req.body.expectDiff) : null;
      const counted = move.kind === 'count' ? countOf(move) : null;
      const saved = { id: crypto.randomUUID(), ...(move.kind === 'count' ? (shown == null ? counted : { ...counted, amount: shown }) : move), createdAt: new Date().toISOString(), ...whoStamp(req) };
      db.cashMoves.push(saved);
      return saved;
    });
  }
  const finSaid = {
    bill: (r, lang) => (lang === 'ar' ? `فاتورة شراء من ${r.party.name}: ${moneyIn(r.bill.total, 'ar')}${r.payment ? `، اتدفع منها ${moneyIn(r.payment.amount, 'ar')}` : ''}` : `Purchase bill from ${r.party.name}: ${moneyIn(r.bill.total, 'en')}${r.payment ? `, ${moneyIn(r.payment.amount, 'en')} paid` : ''}`),
    pay: (r, lang) => (lang === 'ar' ? `دفعة لـ ${r.party.name}: ${moneyIn(r.payment.amount, 'ar')} من ${placeName(r.payment.placeId, 'ar')}` : `Payment to ${r.party.name}: ${moneyIn(r.payment.amount, 'en')} from ${placeName(r.payment.placeId, 'en')}`),
    ret: (r, lang) => (lang === 'ar' ? `مرتجع أو خصم من ${r.party.name}: ${moneyIn(r.ret.amount, 'ar')}` : `Return or discount from ${r.party.name}: ${moneyIn(r.ret.amount, 'en')}`),
  };
  /** «لـ» before a name in Arabic: «للخزنة» for «الخزنة», «لـ فودافون كاش» otherwise (#75). */
  const arTo = (name) => (/^ال/.test(String(name)) ? `لل${String(name).slice(2)}` : `لـ ${name}`);
  const cashSaid = (m, lang) => (m.kind === 'count' ? (m.start
    ? (lang === 'ar' ? `أول جرد ${arTo(placeName(m.placeId, 'ar'))}: فيها ${moneyIn(m.counted, 'ar')}` : `First count of ${placeName(m.placeId, 'en')}: ${moneyIn(m.counted, 'en')} in it`)
    : (lang === 'ar' ? `جرد ${placeName(m.placeId, 'ar')}: فيها ${moneyIn(m.counted, 'ar')}${m.amount ? `، ${m.amount < 0 ? 'عجز' : 'زيادة'} ${moneyIn(Math.abs(m.amount), 'ar')}` : '، مظبوطة'}` : `Count of ${placeName(m.placeId, 'en')}: ${moneyIn(m.counted, 'en')}${m.amount ? `, ${m.amount < 0 ? 'short' : 'over'} by ${moneyIn(Math.abs(m.amount), 'en')}` : ', matches'}`))
    : m.kind === 'transfer' ? `${lang === 'ar' ? 'تحويل' : 'Transfer'} ${moneyIn(m.amount, lang)}: ${placeName(m.from, lang)} ${lang === 'ar' ? '←' : '→'} ${placeName(m.to, lang)}` : `${m.kind === 'deposit' ? (lang === 'ar' ? 'إيداع' : 'Deposit') : (lang === 'ar' ? 'سحب' : 'Withdrawal')} ${moneyIn(Math.abs(m.amount), lang)}: ${placeName(m.placeId, lang)}${m.note ? ` (${m.note})` : ''}`);
  // ---------- A bill read from its photo (#102, the owner's plan of 30 Nov) ----------
  // The photo (or PDF) of a supplier's bill is read into a DRAFT that fills «فاتورة شراء جديدة»: nothing is saved here
  // but the photo itself, kept privately and linked to the bill when a person saves it (see saveBill). The reading and
  // every check on what was read are src/bill-reader.js.
  const billPhotosDir = path.join(dataDir, 'bill-photos');
  const READ_ID = /^[0-9a-f]{24}$/;
  const billPhotoUrls = (readId, n) => Array.from({ length: n }, (_, i) => `/api/admin/bills/photos/${readId}/${i + 1}`);
  app.post('/api/admin/bills/read', requireAdmin, express.json({ limit: '30mb' }), asyncRoute(async (req, res) => {
    if (!billReader.enabled()) throw new HttpError(503, 'aiKey');
    const sent = (req.body || {}).pages;
    if (!Array.isArray(sent) || !sent.length || sent.length > billReader.MAX_PAGES) throw new HttpError(400, 'billPhotoBad');
    const uploads = sent.map((p) => {
      if (!p || typeof p.data !== 'string' || !/^[A-Za-z0-9+/=\s]+$/.test(p.data.slice(0, 2000))) throw new HttpError(400, 'billPhotoBad');
      return { type: String(p.type || ''), data: Buffer.from(p.data, 'base64') };
    });
    // (A paid call each: so many an hour per person, and a cap for the day shared by every copy of the app.)
    rateLimit(req, 'billRead', (req.adminWho && req.adminWho.id) || 'owner');
    if (!takeShopBudget('billRead', LIMITS.billReadAll[0].max)) throw new HttpError(429, 'tooManyWait', { min: 60 });
    const readId = crypto.randomBytes(12).toString('hex');
    const dir = path.join(billPhotosDir, readId);
    const drop = () => fs.rmSync(dir, { recursive: true, force: true });
    let draft;
    let out;
    try {
      out = await billReader.savePages(dir, uploads);
      // (The same photo as a bill already saved: said as a duplicate.)
      const known = new Map();
      for (const r of Object.values(store.db.billReads || {})) if (r.billId) for (const h of r.hashes || []) known.set(h, { billId: r.billId });
      const parties = finance.partiesOf(store.db);
      const materials = store.db.materials || [];
      // (What was learned from this shop's own corrections: a supplier's printed names and how its units convert. #103.)
      const aliases = store.db.billAliases || {};
      const units = store.db.billUnits || {};
      const raw = await billReader.read({ pages: out.pages, context: billReader.contextFor({ parties, materials, aliases }) });
      draft = billReader.check(raw, { parties, materials, bills: store.db.bills || [], today: finToday(), hashes: known, pageHashes: out.hashes, aliases, units });
    } catch (e) {
      drop();
      if (e instanceof billReader.BillReadError) throw new HttpError(e.status, e.key);
      throw e;
    }
    store.mutate((db) => {
      db.billReads ||= {};
      // (The lines as read, kept to learn from what the person changes before saving; the e-invoice's id, for duplicates.)
      const eta = billReader.etaKey(draft.etaUuid);
      db.billReads[readId] = { at: new Date().toISOString(), hashes: out.hashes, files: out.files, draftLines: draft.draftLines || [], ...(eta ? { etaUuid: eta } : {}), ...whoStamp(req) };
    });
    delete draft.draftLines;
    res.locals.summary = enAr('Read a bill from its photo', 'قرا فاتورة بالصورة');
    res.json({ readId, photos: billPhotoUrls(readId, out.files.length), draft });
  }));
  // The photo, for the people who record bills (never public: with the dashboard's sign-in only).
  app.get('/api/admin/bills/photos/:readId/:n', requireAdmin, (req, res) => {
    const r = READ_ID.test(req.params.readId) ? (store.db.billReads || {})[req.params.readId] : null;
    const file = r && (r.files || [])[Number(req.params.n) - 1];
    if (!file || !/^page-\d\.(jpg|pdf)$/.test(file)) throw new HttpError(404, 'notFound');
    const full = path.join(billPhotosDir, req.params.readId, file);
    if (!fs.existsSync(full)) throw new HttpError(404, 'notFound');
    res.set({ 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Content-Disposition': 'inline' });
    res.type(file.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg').send(fs.readFileSync(full));
  });
  // What the reader has learned for one supplier (its printed names, its units), and «شيل» for one of them.
  app.get('/api/admin/parties/:id/bill-names', requireAdmin, (req, res) => {
    const p = partyFor(req.params.id);
    res.json(billLearning.listFor({ aliases: store.db.billAliases || {}, units: store.db.billUnits || {} }, p.id, store.db.materials || []));
  });
  app.post('/api/admin/parties/:id/bill-names/forget', requireAdmin, express.json({ limit: '2kb' }), (req, res) => {
    const p = partyFor(req.params.id);
    const b = req.body || {};
    const out = store.mutate((db) => {
      const got = billLearning.forget({ aliases: db.billAliases || {}, units: db.billUnits || {} }, b.kind === 'unit' ? { supplierId: p.id, kind: 'unit', materialId: String(b.materialId || ''), unit: String(b.unit || '') } : { supplierId: p.id, kind: 'alias', key: String(b.text || '') });
      if (!got.forgotten) throw new HttpError(404, 'notFound');
      db.billAliases = got.aliases;
      db.billUnits = got.units;
      return billLearning.listFor(got, p.id, db.materials || []);
    });
    res.locals.summary = enAr(`Removed a learned bill ${b.kind === 'unit' ? 'unit' : 'name'} for ${p.name}`, `شال ${b.kind === 'unit' ? 'وحدة' : 'اسم صنف'} متعلّم من فواتير ${p.name}`);
    res.json(out);
  });
  app.post('/api/admin/bills', requireAdmin, express.json({ limit: '64kb' }), (req, res) => {
    const r = saveBill(req);
    res.locals.summary = enAr(finSaid.bill(r, 'en'), finSaid.bill(r, 'ar'));
    res.status(201).json(r);
  });
  app.delete('/api/admin/bills/:id', requireAdmin, (req, res) => {
    const was = (store.db.bills || []).find((x) => x.id === req.params.id && !x.void); // acct:
    if (was) acct.lockCheck(was.date); // acct: month lock (§2)
    const out = store.mutate((db) => {
      const b = (db.bills || []).find((x) => x.id === req.params.id && !x.void);
      if (!b) throw new HttpError(404, 'billGone');
      b.void = { at: new Date().toISOString(), ...whoStamp(req) };
      // (Its stock: what is still there goes; what was already used stays used, at what it cost.)
      whIn.unmatchBill(db, b.id, { at: b.void.at }); // wh: what the storekeeper counted in stays on the shelf, with no bill
      stock.voidBillLots(db, b.id, b.void.at);
      // (A machine bought with it goes with it: D-50.)
      for (const a of db.assets || []) if (!a.void && a.from && a.from.billId === b.id) a.void = { at: b.void.at, ...whoStamp(req), withBill: b.id };
      // (What was paid with it stays as a payment on the account: it is money that left.)
      return b;
    });
    const p = finance.partyOf(store.db, out.partyId);
    res.locals.summary = enAr(`Cancelled bill ${out.no || ''} from ${p ? p.name : ''}: ${moneyIn(out.total, 'en')}`, `لغى فاتورة ${out.no || ''} من ${p ? p.name : ''}: ${moneyIn(out.total, 'ar')}`);
    res.json({ ok: true });
  });
  app.post('/api/admin/supplier-payments', requireAdmin, express.json({ limit: '4kb' }), (req, res) => {
    const r = savePayment(req);
    res.locals.summary = enAr(finSaid.pay(r, 'en'), finSaid.pay(r, 'ar'));
    res.status(201).json(r);
  });
  app.delete('/api/admin/supplier-payments/:id', requireAdmin, (req, res) => {
    const was = (store.db.supPayments || []).find((x) => x.id === req.params.id && !x.void); // acct:
    if (was) acct.lockCheck(was.date); // acct: month lock (§2)
    const out = store.mutate(() => {
      const r = acct.voidRecord('supPayment', req.params.id, req); // acct: void, never delete (§5.2)
      if (!r) throw new HttpError(404, 'paymentGone');
      return r;
    });
    const p = finance.partyOf(store.db, out.partyId);
    res.locals.summary = enAr(`Took back a payment to ${p ? p.name : ''}: ${moneyIn(out.amount, 'en')}`, `شال دفعة لـ ${p ? p.name : ''}: ${moneyIn(out.amount, 'ar')}`);
    res.json({ ok: true });
  });
  // Taken back by Management (owner's decision, 29 Nov): the return leaves the account; goods it sent back return to stock.
  app.delete('/api/admin/supplier-returns/:id', requireAdmin, (req, res) => {
    const was = (store.db.supReturns || []).find((x) => x.id === req.params.id && !x.void); // acct:
    if (was) acct.lockCheck(was.date); // acct: month lock (§2)
    const out = store.mutate((db) => {
      const r = acct.voidRecord('supReturn', req.params.id, req); // acct: void, never delete (§5.2)
      if (!r) throw new HttpError(404, 'notFound');
      const mv = r.moveId && (db.stockMoves || []).find((x) => x.id === r.moveId && !x.undone);
      if (mv) stock.undoMove(db, mv, new Date().toISOString());
      return r;
    });
    const p = finance.partyOf(store.db, out.partyId);
    res.locals.summary = enAr(`Took back a return or discount from ${p ? p.name : ''}: ${moneyIn(out.amount, 'en')}`, `شال مرتجع أو خصم من ${p ? p.name : ''}: ${moneyIn(out.amount, 'ar')}`);
    res.json({ ok: true });
  });
  app.post('/api/admin/supplier-returns', requireAdmin, express.json({ limit: '4kb' }), (req, res) => {
    const r = saveReturn(req);
    res.locals.summary = enAr(finSaid.ret(r, 'en'), finSaid.ret(r, 'ar'));
    res.status(201).json(r);
  });

  /** The cash book: each place's balance, and the movements (newest first, 300 at a time; ?place= one place). */
  /**
   * Money movements a team member recorded that wait for Management's approval (#75): shown greyed, not in any balance,
   * until approved (they become ordinary rows) or refused (they go). From the waiting request's own body, read as the
   * server will save it; one that wouldn't save is left out.
   */
  const pendingMoney = (actions, pick) => (store.db.approvals || []).filter((a) => a.status === 'pending' && actions.includes(a.action) && a.body && typeof a.body === 'object')
    .map((a) => {
      const row = pick(a);
      return row ? { approvalId: a.id, at: a.at, by: (a.by && a.by.name) || '', action: a.action, ...row } : null;
    }).filter(Boolean);
  const pendingCash = () => [
    ...pendingMoney(['POST /api/admin/cash/moves'], (a) => {
      const { move } = finance.cleanCashMove(a.body, { places: finance.placesOf(store.db) });
      return move || null;
    }),
    // (A supplier paid, or a bill paid now, from a place: the money it would take out of that place.)
    ...pendingMoney(['POST /api/admin/supplier-payments', 'POST /api/admin/bills'], (a) => {
      const party = (finance.partiesOf(store.db) || []).find((x) => x.id === a.body.partyId);
      if (!party) return null;
      const out = a.action === 'POST /api/admin/bills' ? (pendingForParty(party.id).find((x) => x.approvalId === a.id) || {}).paidNow : finance.amountOf(a.body.amount);
      if (!out || !a.body.placeId) return null;
      return { kind: 'supplier', date: a.body.date || null, placeId: a.body.placeId, amount: -out, party: party.name };
    }),
  ];
  const pendingForParty = (partyId) => pendingMoney(['POST /api/admin/supplier-payments', 'POST /api/admin/bills', 'POST /api/admin/supplier-returns'], (a) => {
    if (a.body.partyId !== partyId) return null;
    const kind = { 'POST /api/admin/supplier-payments': 'payment', 'POST /api/admin/bills': 'bill', 'POST /api/admin/supplier-returns': 'return' }[a.action];
    if (kind === 'bill') {
      // A bill: its total, and what was to be paid now (all, part or nothing).
      const { bill } = finance.cleanBill(a.body, { materials: store.db.materials || [] });
      if (!bill) return null;
      const paidNow = a.body.paidNow === 'all' ? bill.total : finance.amountOf(a.body.paidNow, { min: 0 }) || 0;
      return { kind, date: bill.date, amount: bill.total, ...(paidNow ? { paidNow, placeId: a.body.placeId || null } : {}), ...(bill.no ? { no: bill.no } : {}) };
    }
    const amount = finance.amountOf(a.body.amount);
    if (amount === undefined) return null;
    return { kind, date: a.body.date || null, amount, ...(a.body.placeId ? { placeId: a.body.placeId } : {}) };
  });
  app.get('/api/admin/cash', requireAdmin, (req, res) => {
    const start = finStart();
    // (Salaries and advances: one line per day and place for anyone without payroll, so the cash book never shows one
    // person's pay (Management's rule: Finance sees the salaries' total only). #181 review.)
    const seesPay = Boolean(req.adminWho && (req.adminWho.role === 'owner' || (req.adminWho.perms && req.adminWho.perms.has('payroll'))));
    const raw = finance.cashMoves(store.db, start);
    const moves = seesPay ? raw : (() => {
      const out = [];
      const by = new Map();
      for (const m of raw) {
        if (m.kind !== 'salary') { out.push(m); continue; }
        const k = `${m.date}|${m.placeId}`;
        let x = by.get(k);
        if (!x) { x = { id: `sal-${m.date}-${m.placeId}`, kind: 'salary', date: m.date, at: m.at, placeId: m.placeId, amount: 0, text: '' }; by.set(k, x); out.push(x); }
        x.amount = finance.round2(x.amount + m.amount);
        if (String(m.at || '') > String(x.at || '')) x.at = m.at;
      }
      return out;
    })();
    const place = typeof req.query.place === 'string' ? req.query.place : '';
    const list = place ? moves.filter((m) => m.placeId === place) : moves;
    const limit = Math.min(2000, Math.max(50, Number(req.query.limit) || 300));
    // (Each place says whether it was ever counted: its first count is its starting amount.)
    const counted = new Set((store.db.cashMoves || []).filter((m) => m.kind === 'count' && !m.void /* acct: */).map((m) => m.placeId));
    const waiting = pendingCash().filter((m) => !place || m.placeId === place || m.from === place || m.to === place);
    res.json({ startDate: start, places: finance.placeBalances(store.db, moves).map((x) => ({ ...x, counted: counted.has(x.id) })), moves: list.slice(0, limit), more: list.length > limit, total: finance.round2(moves.reduce((n, m) => n + m.amount, 0)), payLimit: finSettings().payLimit, pending: waiting });
  });
  // Taken back by Management (owner's decision, 29 Nov): a transfer, deposit, withdrawal or count typed in the cash book.
  // (A transfer is listed as two lines, "<id>-out" and "<id>-in": either takes back the whole transfer.)
  app.delete('/api/admin/cash/moves/:id', requireAdmin, (req, res) => {
    const id = String(req.params.id).replace(/-(out|in)$/, '');
    const was = (store.db.cashMoves || []).find((x) => x.id === id && !x.void); // acct:
    if (was) acct.lockCheck(was.date); // acct: month lock (§2)
    const out = store.mutate(() => {
      const r = acct.voidRecord('cashMove', id, req); // acct: void, never delete (§5.2)
      if (!r) throw new HttpError(404, 'notFound');
      return r;
    });
    res.locals.summary = enAr(`Took back: ${cashSaid(out, 'en')}`, `شال: ${cashSaid(out, 'ar')}`);
    res.json({ ok: true });
  });
  app.post('/api/admin/cash/moves', requireAdmin, express.json({ limit: '4kb' }), (req, res) => {
    const m = saveCashMove(req);
    res.locals.summary = enAr(cashSaid(m, 'en'), cashSaid(m, 'ar'));
    res.status(201).json(m);
  });
  /** The places themselves (Management): names, kinds, a new one, one not used any more (archived, never deleted). */
  app.put('/api/admin/cash/places', requireAdmin, express.json({ limit: '8kb' }), (req, res) => {
    const list = Array.isArray(req.body && req.body.places) ? req.body.places : null;
    if (!list || !list.length || list.length > 20) throw new HttpError(400, 'badPlace');
    const cur = finance.placesOf(store.db);
    const out = list.map((x) => {
      const old = x && cur.find((c) => c.id === x.id);
      const name = x && typeof x.name === 'object' ? { en: String(x.name.en || '').trim().slice(0, 40), ar: String(x.name.ar || '').trim().slice(0, 40) } : null;
      if (!name || (!name.en && !name.ar) || !finance.PLACE_KINDS.includes(x.kind)) throw new HttpError(400, 'badPlace');
      return { id: old ? old.id : crypto.randomUUID().slice(0, 8), kind: x.kind, name: { en: name.en || name.ar, ar: name.ar || name.en }, ...(x.archived === true ? { archived: true } : {}) };
    });
    // (A place with movements is never dropped: archived instead.)
    for (const c of cur) if (!out.some((x) => x.id === c.id)) out.push({ ...c, archived: true });
    if (!out.some((x) => !x.archived)) throw new HttpError(400, 'badPlace');
    // (Not while it still holds money: move it to another place first, or the books' total and Today's "cash now"
    // would differ by it. Review, 29 Nov.)
    const bal = finance.placeBalances(store.db, finance.cashMoves(store.db, finStart()));
    for (const x of out) {
      const was = cur.find((c) => c.id === x.id);
      const left = bal.find((b) => b.id === x.id);
      if (x.archived && !(was && was.archived) && left && Math.abs(left.balance) > 0.004) throw new HttpError(409, 'placeHasMoney');
    }
    store.mutate((db) => { db.cashPlaces = out; });
    const names = (lang) => out.filter((x) => !x.archived).map((x) => x.name[lang]).join(lang === 'ar' ? '، ' : ', ');
    res.locals.summary = enAr(`Cash places: ${names('en')}`, `أماكن الفلوس: ${names('ar')}`);
    res.json({ places: out });
  });

  // ---------- Printing houses' price lists and the jobs on their accounts (finance panel, part 2) ----------
  // (With their sizes: a price can be for one size; the admin list leaves the sizes out.)
  const priceProducts = () => PRODUCTS.filter((p) => p.status !== 'removed');
  const productsForPrices = () => priceProducts().map((p) => ({ id: p.id, name: p.name, sizes: (p.sizes || []).map((z) => ({ id: z.id, label: z.label || z.name || { en: z.id, ar: z.id } })) }));
  app.get('/api/admin/houses/:id/prices', requireAdmin, (req, res) => {
    const h = findHouse(req.params.id);
    if (!h) throw new HttpError(404, 'houseNotFound');
    res.json({ house: { id: h.id, name: h.name }, prices: (store.db.housePrices || {})[h.id] || [], products: productsForPrices() });
  });
  app.put('/api/admin/houses/:id/prices', requireAdmin, express.json({ limit: '64kb' }), (req, res) => {
    const h = findHouse(req.params.id);
    if (!h) throw new HttpError(404, 'houseNotFound');
    const { prices, error } = finance.cleanHousePrices((req.body || {}).prices, { products: priceProducts() });
    if (error) throw new HttpError(400, error);
    store.mutate((db) => { db.housePrices = { ...(db.housePrices || {}), [h.id]: prices }; });
    res.locals.summary = enAr(`Price list of ${h.name}: ${prices.length} lines`, `قايمة أسعار ${h.name}: ${prices.length} سطر`);
    res.json({ prices });
  });
  // (#340 F3, part d: the maker's finish prices, a second list beside its price list; letterheads and folders, their packs.)
  const finishPriceProducts = () => priceProducts().filter((p) => finishesMod.config(p.id));
  const finishKindsAll = ['spotuv', 'raisedgloss', 'raisedfoil', 'hotfoil'];
  const foilsOfKind = (kind) => (kind === 'hotfoil' ? [...finishesMod.FOILS, 'white'] : kind === 'raisedfoil' ? finishesMod.FOILS : []);
  app.get('/api/admin/houses/:id/finish-prices', requireAdmin, (req, res) => {
    const h = findHouse(req.params.id);
    if (!h) throw new HttpError(404, 'houseNotFound');
    res.json({ on: finishesOn, house: { id: h.id, name: h.name }, prices: (store.db.houseFinishPrices || {})[h.id] || [], products: finishPriceProducts().map((p) => ({ id: p.id, name: p.name, sizes: (p.sizes || []).filter((z) => (Number(z.copies) || 0) >= finishesMod.MIN).map((z) => ({ id: z.id, label: z.label || z.name || { en: z.id, ar: z.id } })) })), kinds: finishKindsAll.map((k) => ({ kind: k, colours: foilsOfKind(k) })) });
  });
  app.put('/api/admin/houses/:id/finish-prices', requireAdmin, express.json({ limit: '64kb' }), (req, res) => {
    const h = findHouse(req.params.id);
    if (!h) throw new HttpError(404, 'houseNotFound');
    const { prices, error } = finance.cleanFinishPrices((req.body || {}).prices, { products: finishPriceProducts(), finishKinds: finishKindsAll, foils: foilsOfKind });
    if (error) throw new HttpError(400, error);
    store.mutate((db) => { db.houseFinishPrices = { ...(db.houseFinishPrices || {}), [h.id]: prices }; });
    res.locals.summary = enAr(`Finish prices of ${h.name}: ${prices.length} lines`, `أسعار تشطيبات ${h.name}: ${prices.length} سطر`);
    res.json({ prices });
  });
  /** A job's cost put right when it comes back (or set when the house had no price for it). */
  const jobChargeAmount = (req) => {
    const amount = finance.amountOf((req.body || {}).amount, { min: 0, max: 1e7 });
    if (amount === undefined) throw new HttpError(400, 'badAmount');
    const c = (store.db.jobCharges || []).find((x) => x.id === req.params.id && !x.void);
    if (!c) throw new HttpError(404, 'jobChargeGone');
    return { amount, charge: c };
  };
  const jobChargeSaid = (out) => enAr(`Job ${out.orderNo ? `#${out.orderNo}` : ''} at ${(findHouse(out.houseId) || {}).name || ''}: ${moneyIn(out.amount, 'en')}`, `شغل ${out.orderNo ? `\u2066#${out.orderNo}\u2069` : ''} في ${(findHouse(out.houseId) || {}).name || ''}: ${moneyIn(out.amount, 'ar')}`);
  /**
   * #340 F3 (part e point 2): a charge with finishes is one charge with lines: the printing (the cutting and folding on a black card),
   * then one line per pass. `lines: { print, finishes: { [pass]: amount } }` sets each of them; the charge's amount is their sum.
   * Returns null when no lines were sent (the one amount, as before).
   */
  const jobChargeLines = (req) => {
    const b = req.body || {};
    if (!b.lines || typeof b.lines !== 'object') return null;
    const c = (store.db.jobCharges || []).find((x) => x.id === req.params.id && !x.void);
    if (!c) throw new HttpError(404, 'jobChargeGone');
    if (!Array.isArray(c.finishes) || !c.finishes.length) throw new HttpError(400, 'badAmount');
    const one = (v) => { const n = finance.amountOf(v, { min: 0, max: 1e7 }); if (n === undefined) throw new HttpError(400, 'badAmount'); return n; };
    const print = one(b.lines.print);
    const got = b.lines.finishes && typeof b.lines.finishes === 'object' ? b.lines.finishes : {};
    const finishes = c.finishes.map((l) => ({ ...l, amount: one(got[l.pass]), priced: true }));
    return { print, finishes, amount: finance.round2(print + finishes.reduce((n, l) => n + l.amount, 0)) };
  };
  const saveJobCharge = (req) => {
    const b = req.body || {};
    const lines = jobChargeLines(req);
    const { amount } = lines ? { amount: lines.amount } : jobChargeAmount(req);
    const note = String(b.note || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 200);
    return store.mutate((db) => {
      const c = (db.jobCharges || []).find((x) => x.id === req.params.id && !x.void);
      if (!c) throw new HttpError(404, 'jobChargeGone');
      c.was = c.was == null ? c.amount : c.was;
      Object.assign(c, { amount, priced: true, editedAt: new Date().toISOString(), editedBy: whoName(req) });
      if (lines) Object.assign(c, { printAmount: lines.print, finishes: lines.finishes }); // (#340 F3 e2: the lines, their sum above)
      require('./wh-control').settleHouseCost(db, c.itemId); // wh: #267, a made piece back from a customer that took the estimate takes the real charge
      // (A note sent empty clears it.)
      if ('note' in b) { if (note) c.note = note; else delete c.note; }
      return c;
    });
  };
  app.patch('/api/admin/job-charges/:id', requireAdmin, express.json({ limit: '2kb' }), (req, res) => {
    // (The month lock: a charge in a closed month stays as it was. #181 review.)
    const was = (store.db.jobCharges || []).find((x) => x.id === req.params.id && !x.void);
    if (was) acct.lockCheck(was.date || finance.dayOf(was.createdAt));
    const out = saveJobCharge(req);
    res.locals.summary = jobChargeSaid(out);
    res.json(out);
  });

  // ---------- Materials and stock (finance panel, part 3; the owner's decisions of 29 Nov) ----------
  // Rules in src/stock.js: first in first out; never blocking (no stock: the highest listed price, put right by the
  // next bill); a recipe per product taken when an item is done; counts and waste by Operations and Finance. Operations
  // gets the same answers with the money taken out ('stock' is one of the routes without amounts).
  const materialRow = (m) => {
    const st = stock.stockOf(store.db, m.id);
    return { ...m, stock: st.qty, stockValue: st.value, low: m.lowAt != null && st.qty <= m.lowAt };
  };
  app.get('/api/admin/materials', requireAdmin, (req, res) => {
    const mats = (store.db.materials || []).map(materialRow);
    const moves = (store.db.stockMoves || []).slice(-300).reverse();
    // (Which bill and supplier a lot came from: for people who see the money only. QA, 29 Nov: Operations got the ids.)
    const money = Boolean(req.adminWho && req.adminWho.perms && req.adminWho.perms.has('orders.amounts'));
    // (A cancelled bill's lots too, marked `void`, so a material's history shows them as cancelled; the screen leaves them
    // out of stock and prices. Bills cancelled before 29 Nov marked them `voided`.)
    const lots = (store.db.stockLots || []).slice(-300).reverse().map((l) => ({ id: l.id, materialId: l.materialId, qty: l.qty, left: l.left, unitCost: l.unitCost, date: l.date, createdAt: l.createdAt, source: l.source, ...(l.void || l.voided ? { void: true } : {}), ...(money && l.billId ? { billId: l.billId } : {}), ...(money && l.partyId ? { partyId: l.partyId } : {}) }));
    const recipes = store.db.recipes || {};
    res.json({
      materials: mats, units: stock.UNITS, moves, lots, counts: (store.db.stockCounts || []).slice(-100).reverse(), recipes,
      low: mats.filter((m) => m.low && !m.archived).map((m) => m.id),
      suppliers: finance.partiesOf(store.db).filter((p) => !p.archived).map((p) => ({ id: p.id, name: p.name, kind: p.kind })),
      products: PRODUCTS.filter((p) => p.status !== 'removed').map((p) => ({ id: p.id, name: p.name })),
      // A product's material cost for one piece today (one printed side; Finance's view).
      recipeCosts: Object.fromEntries(Object.keys(recipes).filter((k) => recipes[k].length).map((k) => [k, stock.recipeCost(store.db, k).total])),
    });
  });
  const saveMaterial = (req, cur) => {
    // (Every stock item has a kind: required on a new one, W-95; a change of kind checked against the recipes.)
    const { material, error } = stock.cleanMaterial(req.body, { parties: finance.partiesOf(store.db), needKind: !cur });
    if (error) throw new HttpError(400, error);
    if (cur && material.kind !== undefined && material.kind !== cur.kind) {
      const p = warehouse.kindProblem(store.db, cur, material.kind);
      if (p) throw new HttpError(400, p.error);
    }
    return store.mutate((db) => {
      db.materials ||= [];
      if (db.materials.some((m) => m.id !== (cur && cur.id) && !m.archived && m.name.toLowerCase() === material.name.toLowerCase())) throw new HttpError(409, 'materialExists');
      if (cur) {
        const i = db.materials.findIndex((m) => m.id === cur.id);
        const saved = { ...warehouse.keepOf(cur), ...material, id: cur.id, createdAt: cur.createdAt, updatedAt: new Date().toISOString() }; // wh: its kind, product, sizes × colours and supply mode stay
        // wh: #230 (one blank per product): an archived blank brought back here while another is linked to its product is refused.
        const other = warehouse.blankTaken(db, saved, cur);
        if (other) throw Object.assign(new HttpError(409, 'whBlankLinked', { product: (getProduct(saved.productId) || {}).name || saved.productId, name: other.name }), { extra: { itemId: other.id } });
        db.materials[i] = saved;
        return db.materials[i];
      }
      if (db.materials.length >= 2000) throw new HttpError(400, 'tooMany');
      const m = { id: crypto.randomUUID(), ...material, createdAt: new Date().toISOString() };
      db.materials.push(m);
      return m;
    });
  };
  app.post('/api/admin/materials', requireAdmin, express.json({ limit: '8kb' }), (req, res) => {
    const m = saveMaterial(req, null);
    res.locals.summary = enAr(`New stock item: ${m.name}`, `صنف جديد: ${m.name}`);
    res.status(201).json(materialRow(m));
  });
  app.put('/api/admin/materials/:id', requireAdmin, express.json({ limit: '8kb' }), (req, res) => {
    const cur = stock.materialOf(store.db, req.params.id);
    if (!cur) throw new HttpError(404, 'materialGone');
    const m = saveMaterial(req, cur);
    res.locals.summary = enAr(`Stock item details: ${m.name}`, `بيانات صنف: ${m.name}`);
    res.json(materialRow(m));
  });
  app.put('/api/admin/recipes/:productId', requireAdmin, express.json({ limit: '8kb' }), (req, res) => {
    const p = PRODUCTS.find((x) => x.id === req.params.productId);
    if (!p) throw new HttpError(404, 'unknownProduct');
    const { recipe, error } = stock.cleanRecipe((req.body || {}).recipe, { materials: store.db.materials || [], recipes: store.db.recipes || {} });
    if (error) throw new HttpError(400, error);
    store.mutate((db) => { db.recipes = { ...(db.recipes || {}), [p.id]: recipe }; });
    res.locals.summary = enAr(`Blanks for ${p.name.en}: ${recipe.length}`, `الخامات السادة بتاعة ${p.name.ar}: ${recipe.length}`);
    res.json({ productId: p.id, recipe, cost: stock.recipeCost(store.db, p.id).total });
  });
  /** A count (the stock found) or waste (spoiled, used for tests): by Operations or Finance. */
  const stockAct = (kind) => (req, res) => {
    const b = req.body || {};
    const m = stock.materialOf(store.db, String(b.materialId || ''));
    if (!m) throw new HttpError(404, 'materialGone');
    const note = String(b.note || '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 200);
    const at = new Date().toISOString();
    const by = whoName(req);
    if (kind === 'count') {
      const counted = stock.qtyOf(b.counted, { min: 0 });
      if (counted === undefined) throw new HttpError(400, 'badQty');
      // (The count of the whole material, as this screen shows it: every place. #282 F2.)
      const out = store.mutate((db) => stock.countStock(db, { materialId: m.id, counted, date: finance.dayOf(at), at, id: crypto.randomUUID(), by, note, whole: true }));
      res.locals.summary = enAr(`Count of ${m.name}: ${counted} (${out.diff > 0 ? '+' : ''}${out.diff})`, `جرد ${m.name}: ${counted} (${out.diff > 0 ? '+' : ''}${out.diff})`);
      return res.status(201).json({ diff: out.diff, material: materialRow(stock.materialOf(store.db, m.id)) });
    }
    const qty = stock.qtyOf(b.qty);
    if (qty === undefined) throw new HttpError(400, 'badQty');
    store.mutate((db) => stock.consume(db, { materialId: m.id, qty, kind: 'waste', date: finance.dayOf(at), at, id: crypto.randomUUID(), by, note }));
    res.locals.summary = enAr(`Waste of ${m.name}: ${qty}`, `هالك ${m.name}: ${qty}`);
    return res.status(201).json({ material: materialRow(stock.materialOf(store.db, m.id)) });
  };
  app.post('/api/admin/stock/count', requireAdmin, express.json({ limit: '2kb' }), stockAct('count'));
  app.post('/api/admin/stock/waste', requireAdmin, express.json({ limit: '2kb' }), stockAct('waste'));
  // Taken back by Management (owner's decision, 29 Nov): a waste entry's pieces go back to stock; a count is undone (a
  // shortage's pieces back, a surplus's lot out) and leaves the list. The activity log keeps what was taken back.
  app.delete('/api/admin/stock/waste/:id', requireAdmin, (req, res) => {
    const wasMv = (store.db.stockMoves || []).find((x) => x.id === req.params.id && x.kind === 'waste' && !x.undone);
    if (wasMv) acct.lockCheck(wasMv.date || finance.dayOf(wasMv.createdAt)); // (month lock, #181 review)
    const mv = store.mutate((db) => stock.undoWaste(db, req.params.id, new Date().toISOString()));
    if (!mv) throw new HttpError(404, 'notFound');
    const m = stock.materialOf(store.db, mv.materialId);
    res.locals.summary = enAr(`Took back waste: ${mv.qty} × ${m ? m.name : ''}`, `شال هالك: ${arNum(mv.qty)} × ${m ? m.name : ''}`);
    res.json({ ok: true });
  });
  app.delete('/api/admin/stock/counts/:id', requireAdmin, (req, res) => {
    const wasCount = (store.db.stockCounts || []).find((x) => x.id === req.params.id);
    if (wasCount) acct.lockCheck(wasCount.date || finance.dayOf(wasCount.createdAt)); // (month lock, #181 review)
    const c = store.mutate((db) => stock.undoCount(db, req.params.id, new Date().toISOString()));
    if (!c) throw new HttpError(404, 'notFound');
    const m = stock.materialOf(store.db, c.materialId);
    res.locals.summary = enAr(`Took back a stock count: ${m ? m.name : ''} (${dayWords(c.date, 'en')})`, `شال جرد صنف: ${m ? m.name : ''} (${dayWords(c.date, 'ar')})`);
    res.json({ ok: true });
  });

  // ---------- Printing houses: who prints what, and sending them the job ----------
  // Read-only views; changes go through store.mutate (writing to store.db outside it loses data between copies).
  const houses = () => store.db.printHouses || [];
  const productHouses = () => store.db.productHouses || {};
  const findHouse = (id) => houses().find((h) => h.id === id) || null;
  // A printing house per group of products (the product's category), with single products set apart (the approved
  // dashboard redesign, #67: 11 choices in place of one per product). `groupHouses`: category id -> house id.
  // `productHouses` holds the exceptions only: a product's own house, or NO_HOUSE ("this one goes nowhere, whatever
  // its group says"). A product with no entry follows its group, so a new product does too.
  const groupHouses = () => store.db.groupHouses || {};
  const NO_HOUSE = 'none';
  const houseOfProduct = (p) => {
    const own = productHouses()[p.id];
    if (own) return own === NO_HOUSE ? '' : own;
    return groupHouses()[p.category] || '';
  };
  /**
   * Each printer / workshop's record with us (#143, the send panel's comparison): jobs it has now (away), on time in
   * its last 20 jobs that had an agreed day and came back, and when it last had one.
   */
  function houseRecords() {
    const rec = {};
    const timed = {};
    const of = (id) => (rec[id] ||= { out: 0, onTime: 0, timed: 0, lastAt: null });
    for (const order of store.listOrders()) {
      for (const item of order.items) {
        const plan = item.plan;
        const trips = plan ? plan.jobs.flatMap((j) => [...(j.trips || []), ...(j.house ? [j.house] : [])]) : [item.houseDone, item.house].filter(Boolean);
        for (const trip of trips) {
          if (!trip || !trip.houseId) continue;
          const r = of(trip.houseId);
          if (trip.state === 'away' && !order.cancelled) r.out += 1;
          if (trip.at && (!r.lastAt || trip.at > r.lastAt)) r.lastAt = trip.at;
          const doneAt = trip.readyAt || trip.backAt;
          if (doneAt && trip.due) (timed[trip.houseId] ||= []).push({ at: trip.at || '', ok: finance.dayOf(doneAt) <= trip.due });
        }
      }
    }
    for (const [id, list] of Object.entries(timed)) {
      const last = list.sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 20);
      Object.assign(of(id), { timed: last.length, onTime: last.filter((x) => x.ok).length });
    }
    return rec;
  }
  /**
   * What a job costs at a printer / workshop from its price list: each size at its own price, a plan's step at its
   * method's price when the list has one. { amount, priced, unit (one price for every line), pieces, sides }.
   */
  // The product's size as it is now (an order's item keeps only its id and label).
  const sizeDefOf = (item, size) => {
    const p = getProduct(item.productId);
    const id = size && (size.id || size);
    return (p && (p.sizes || []).find((z) => z.id === id)) || null;
  };
  /** Copies in one of this size: a pack's copies (a booklet «٣٢ صفحة × ١٠٠ نسخة» is 100), else 1 (QA #154). */
  const perPack = (item, size) => {
    const z = sizeDefOf(item, size);
    const c = Number((size && size.pack && size.copies) || (z && z.pack && z.copies)) || 1;
    return Math.max(1, c);
  };
  function jobListCost(item, houseId, plan, job, step) {
    // A paged product (booklets) prints all its pages, designed or not: the size's pages (32), not the 6 designed
    // ones (QA #154). Other products: the sides with something printed on them.
    const zPaged = getProduct(item.productId) && getProduct(item.productId).paged ? sizeDefOf(item, item.size) : null;
    const sides = step ? Math.max(1, step.sides.filter((id) => !isMaskId(id)).length) : zPaged && zPaged.pages ? zPaged.pages : Math.max(1, (item.sides || []).filter((sd) => sd && sd.process !== 'embroidery' && !isMaskSide(sd)).length); // ed: raised gloss (#306): printed sides only, also in a planned step (its side ids with no gloss layer): the job cost counts printed sides only
    const partLines = job ? jobLines(item, plan, job, copiesOf(item)) : null; // (#337 Part B: a remake's pieces only)
    // Each size at its own price (12 M at 50 and one 2XL at 80 is 680, not 13 × 50. Review, 29 Nov). A pack counts its
    // copies: 100 booklets at 25 each is 2,500, not 25 (QA #154); a names list of 100 × a pack of 100 cards is 10,000.
    const lines = (partLines ? partLines.map((l) => ({ qty: l.qty, size: l.size || item.size }))
      : item.quantities && item.quantities.length ? item.quantities.map((l) => ({ qty: l.qty, size: l.size }))
        : item.kind === 'photoset' && Array.isArray(item.photos) ? item.photos.map((ph) => ({ qty: ph.copies, size: ph.size })) : [{ qty: copiesOf(item), size: item.size }])
      .map((l) => ({ ...l, qty: (Number(l.qty) || 0) * perPack(item, l.size) }));
    const pieces = lines.reduce((n, l) => n + l.qty, 0);
    // (A step at its own price when the list has one for that method: Management, 30 Nov. A job sent whole uses the
    // item's own method when it has one (a booklet is «paper»), then any-method lines: QA #154.)
    // (An embroidery-only item sent whole is priced from the workshop's embroidery line: #247. With print too, the
    // print's method decides, and the embroidery is its own step or its own charge.)
    const all = dispatch.processesOf(item);
    const procs = all.filter((x) => x !== 'embroidery');
    const how = step ? step.process : procs.length === 1 ? procs[0] : !procs.length && all.includes('embroidery') ? 'embroidery' : undefined;
    const priced = lines.map((l) => ({ ...l, price: finance.housePriceFor(store.db, houseId, { productId: item.productId, size: l.size }, how) }));
    const price = priced.every((l) => l.price) ? priced[0].price : null;
    const amount = price ? finance.round2(priced.reduce((n, l) => n + finance.jobAmount(l.price, sides, Number(l.qty) || 0), 0)) : 0;
    const same = price && priced.every((l) => l.price === price);
    return { amount, priced: Boolean(price), price, sides, pieces, ...(same && sides === 1 ? { unit: price.first } : {}) };
  }
  /** product id -> the house its jobs go to (products with none are left out). */
  const effectiveHouses = () => Object.fromEntries(PRODUCTS.map((p) => [p.id, houseOfProduct(p)]).filter(([, h]) => h));
  /**
   * Once, for choices made before there were groups: a group whose products on sale were ALL set to the same house
   * becomes that group's choice (and its products follow it), instead of showing as a group "not set" with every
   * product an exception. Nothing changes about where any job goes.
   */
  function houseGroupsOnce() {
    if (store.db.houseGroupsTidied) return;
    store.mutate((db) => {
      db.houseGroupsTidied = true;
      const own = db.productHouses || {};
      for (const c of CATEGORIES) {
        if ((db.groupHouses || {})[c.id]) continue;
        const onSale = PRODUCTS.filter((p) => p.category === c.id && p.status !== 'removed');
        const first = onSale.length ? own[onSale[0].id] : '';
        if (!first || first === NO_HOUSE || !onSale.every((p) => own[p.id] === first)) continue;
        (db.groupHouses ||= {})[c.id] = first;
        for (const p of PRODUCTS) if (p.category === c.id && own[p.id] === first) delete own[p.id];
      }
    });
  }
  // Formats made once per item (not once per side).
  const ONCE = new Set(['laser-orig', 'workshop-zip', 'fold-pdf', 'book-cover', 'preview-pdf', 'book-pdf', 'booklet-pdf', 'booklet-imposed', 'source-pdf', 'proof', 'sheet-pdf', 'sheet-pdf-plain', 'repeat', 'dst', 'stitches', 'photos-zip', 'merge-pdf', 'merge-pdf-marks', 'merge-zip', 'merge-csv', 'merge-names-zip']);
  const SEND_FORMATS = new Set([...Object.keys(FORMATS), ...ONCE]);
  const FILE_LABELS = {
    'gloss-pdf': t('Finish mask (black K100 PDF)', 'ماسك التشطيب (PDF أسود K100)'), // ed: #340: the printer's mask file of a finish layer
    'fold-pdf': t('Flat sheet with fold marks (PDF)', 'الفرخ مفرود بعلامات الطي (PDF)'), 'book-cover': t('Book cover spread (PDF)', 'غلاف الكتاب مفرود (PDF)'),
    'cut-shape-svg': t('Cut line: product shape (SVG)', 'خط القص: شكل المنتج (SVG)'), 'cut-contour-svg': t('Cut line: around the artwork (SVG)', 'خط القص: حوالين التصميم (SVG)'),
    'pdf-mirror': t('Print PDF (mirrored)', 'ملف الطباعة PDF (معكوس)'), 'uv-white': t('UV white layer', 'طبقة الأبيض لطباعة UV'),
    pdf: t('Print PDF', 'ملف الطباعة PDF'), 'pdf-marks': t('Print PDF with crop marks', 'ملف الطباعة PDF بعلامات القص'), png: t('Print PNG (transparent)', 'ملف الطباعة PNG (خلفية شفافة)'), 'png-mirror': t('Print PNG (mirrored)', 'ملف الطباعة PNG (معكوس)'),
    'letters-svg': t('Raised letters: cut lines', 'الحروف البارزة: خطوط القص'), 'layers-svg': t('Both layers: LightBurn (carving + board + raised letters)', 'الطبقتين: LightBurn (الحفر + اللوح + الحروف البارزة)'),
    'fan-png': t('Fan print file PNG (tapered cup)', 'ملف المروحة PNG (كوباية بتضيق)'), 'fan-mirror': t('Fan print file PNG (mirrored)', 'ملف المروحة PNG (معكوس)'), 'fan-pdf': t('Fan print file PDF (true size)', 'ملف المروحة PDF بالمقاس الحقيقي'),
    tiff: t('Print TIFF (CMYK)', 'ملف الطباعة TIFF (CMYK)'), svg: t('Vector SVG', 'ملف فيكتور SVG'), 'dtf-film': t('DTF film PNG', 'فيلم DTF بصيغة PNG'), 'dtf-pdf': t('DTF film PDF', 'فيلم DTF بصيغة PDF'), 'dtg-white': t('DTG white underbase', 'طبقة الأبيض لطباعة DTG'),
    'laser-svg': t('Laser file for LightBurn (SVG)', 'ملف الليزر لـ LightBurn (SVG)'), 'laser-dxf': t('Laser file (DXF)', 'ملف الليزر (DXF)'), 'laser-pdf': t('Laser file (PDF, for AI)', 'ملف الليزر (PDF، لـ AI)'), 'engrave-png': t('Engraving bitmap (PNG)', 'صورة الحفر (PNG)'), 'cut-svg': t('Cut lines (SVG)', 'خطوط القص (SVG)'),
    'preview-pdf': t('Preview PDF (customer design)', 'معاينة PDF (تصميم العميل)'), repeat: t('Repeat preview (whole fabric piece)', 'معاينة التكرار (قطعة القماش كاملة)'), dst: t('Embroidery file (DST)', 'ملف التطريز (DST)'), stitches: t('Stitch preview', 'معاينة الغرز'), 'book-pdf': t('Book print PDF', 'ملف طباعة الكتاب PDF'), 'booklet-pdf': t('Booklet PDF (all pages in order)', 'الكتيب PDF (كل الصفحات بالترتيب)'), 'booklet-imposed': t('Booklet imposed for saddle stitching', 'الكتيب مترتب للطباعة والتدبيس'), 'source-pdf': t('Customer\'s original PDF', 'ملف الـ PDF الأصلي من العميل'), proof: t('Preview image', 'صورة المعاينة'), 'sheet-pdf': t('Gang sheet PDF (mirrored)', 'شيت DTF بصيغة PDF (معكوس)'), 'sheet-pdf-plain': t('Gang sheet PDF', 'شيت DTF بصيغة PDF'),
    'photos-zip': t('All photos (ZIP, a folder per size)', 'كل الصور (ZIP، فولدر لكل مقاس)'),
    'laser-orig': t('The design’s original files (ZIP: CDR, AI…; nothing changed by the customer)', 'ملفات التصميم الأصلية (ZIP: CDR وAI…؛ العميل ما غيّرش حاجة)'),
    'workshop-zip': t('Workshop pack (ZIP): drawings, assembly and the name', 'ملف الورشة كامل (ZIP): الرسومات والتركيب والاسم'),
    'merge-pdf': t('All names (PDF, one page per copy)', 'كل الأسماء (PDF، صفحة لكل نسخة)'), 'merge-pdf-marks': t('All names (PDF with crop marks)', 'كل الأسماء (PDF بعلامات القص)'), 'merge-zip': t('One PDF per name (ZIP)', 'ملف PDF لكل اسم (ZIP)'), 'merge-csv': t('Names list (CSV)', 'قائمة الأسماء (CSV)'), 'merge-names-zip': t('Names only (ZIP of PNGs)', 'الأسماء بس (ZIP صور PNG)'),
  };
  /** One part's names files (#119): «الأسماء ١–٣ من ٥ (PDF، صفحة لكل نسخة)» / "Names 1–3 of 5 (PDF, one page per copy)". */
  const MERGE_PART_LABELS = (() => {
    const which = (rows, of, lang) => (lang === 'ar' ? i18n.arabicDigits(`الأسماء ${rows.from + 1}–${rows.to} من ${of}`) : `Names ${rows.from + 1}–${rows.to} of ${of}`);
    const make = (en, ar) => (rows, of, lang) => `${which(rows, of, lang)} ${lang === 'ar' ? ar : en}`;
    return {
      'merge-pdf': make('(PDF, one page per copy)', '(PDF، صفحة لكل نسخة)'), 'merge-pdf-marks': make('(PDF with crop marks)', '(PDF بعلامات القص)'),
      'merge-zip': make('(ZIP, one PDF per name)', '(ZIP، ملف PDF لكل اسم)'), 'merge-csv': make('(list, CSV)', '(قائمة CSV)'), 'merge-names-zip': make('(names only, ZIP of PNGs)', '(الأسماء بس، ZIP صور PNG)'),
    };
  })();

  // Several printers / workshops per product (#143): the lists made once from the group choices made before.
  const printersOnce = () => { if (!store.db.productPrinters) store.mutate((db) => printers.migrate(db, PRODUCTS, { none: NO_HOUSE })); };
  /** A product's photo for the dashboard's lists (small), or null. */
  const productPhoto = (p) => {
    const k = p.base || p.id;
    for (const dir of ['designed', 'lifestyle']) if (fs.existsSync(path.join(__dirname, '..', 'public', 'img', dir, `${k}.webp`))) return `/img-w/320/${dir}/${k}.webp`;
    return null;
  };
  app.get('/api/admin/houses', requireAdmin, (req, res) => {
    houseGroupsOnce();
    printersOnce();
    const lists = store.db.productPrinters || {};
    res.json({
      houses: houses(),
      productHouses: productHouses(),
      groupHouses: groupHouses(),
      effective: effectiveHouses(),
      // (#143) Each product's printers / workshops, each with the kinds of work it does for it.
      printers: lists,
      // Archived products only while a house is still set for them.
      products: adminProductList(new Set([...Object.keys(productHouses()), ...Object.keys(lists)])).map((p) => {
        const full = getProduct(p.id);
        return { ...p, kinds: printers.kindsOf(full, { finishes: finishesOn }), photo: full ? productPhoto(full) : null, sku: full ? (skus.numbersOf(store.db, full) || {}).n || null : null };
      }),
      kindNames: Object.fromEntries([...finance.HOUSE_PROCESSES.map((k) => [k, dispatch.METHOD_NAMES[k] || { en: k, ar: k }]), ...(finishesOn ? finishesMod.KINDS.map((k) => [k, finishesMod.KIND_NAMES[k]]) : [])]),
      finishKinds: finishesOn ? finishesMod.KINDS : [], // (#340 F3 b4: shown under their own «تشطيبات» label)
      categories: CATEGORIES,
      email: notify.emailReady(),
    });
  });
  /** One product's printers / workshops (#143): [{ houseId, kinds }], each place once. */
  app.put('/api/admin/product-printers/:productId', requireAdmin, express.json(), (req, res) => {
    const product = getProduct(req.params.productId);
    if (!product) throw new HttpError(400, 'unknownProduct');
    printersOnce();
    const { list, error } = printers.clean((req.body || {}).printers, product, new Set(houses().map((h) => h.id)), { finishes: finishesOn });
    if (error) throw new HttpError(400, error);
    store.mutate((db) => {
      db.productPrinters ||= {};
      if (list.length) db.productPrinters[product.id] = list;
      else delete db.productPrinters[product.id];
    });
    res.locals.summary = enAr(`Printers of ${pickEn(product.name)}: ${list.map((x) => (findHouse(x.houseId) || {}).name).join(', ') || 'none'}`, `مطابع وورش ${(product.name && product.name.ar) || product.id}: ${list.map((x) => (findHouse(x.houseId) || {}).name).join('، ') || 'ولا واحدة'}`);
    res.json({ printers: store.db.productPrinters || {} });
  });
  /**
   * Several products at once (#143): `add` a place (with the kinds of work ticked; each product keeps only the ones it
   * is made with, none of them: left out and named in `skipped`), or `remove` a place from all of them.
   */
  app.post('/api/admin/product-printers', requireAdmin, express.json(), (req, res) => {
    const b = req.body || {};
    const ids = Array.isArray(b.productIds) ? [...new Set(b.productIds.filter((x) => typeof x === 'string'))].slice(0, 300) : [];
    const list = ids.map((id) => getProduct(id)).filter(Boolean);
    if (!list.length) throw new HttpError(400, 'unknownProduct');
    const add = b.add && typeof b.add === 'object' ? b.add : null;
    const remove = typeof b.remove === 'string' ? b.remove : '';
    if (!add === !remove) throw new HttpError(400, 'badPrinters');
    const houseId = add ? String(add.houseId || '') : remove;
    if (!findHouse(houseId)) throw new HttpError(404, 'houseNotFound');
    printersOnce();
    const skipped = [];
    store.mutate((db) => {
      db.productPrinters ||= {};
      for (const p of list) {
        const cur = (db.productPrinters[p.id] || []).filter((x) => x.houseId !== houseId);
        if (add) {
          const own = printers.kindsOf(p, { finishes: finishesOn });
          const want = Array.isArray(add.kinds) && add.kinds.length ? add.kinds.map((k) => String(k).toLowerCase()).filter((k) => own.includes(k)) : printers.kindsOf(p); // (none ticked: its own ways of making it, never a finish)
          if (!want.length) { skipped.push(p.id); if (cur.length) db.productPrinters[p.id] = [...(db.productPrinters[p.id] || [])]; continue; }
          db.productPrinters[p.id] = [...cur, { houseId, kinds: want }];
        } else if (cur.length) db.productPrinters[p.id] = cur;
        else delete db.productPrinters[p.id];
      }
    });
    const h = findHouse(houseId);
    res.locals.summary = enAr(`${add ? 'Added' : 'Removed'} ${h.name} ${add ? 'to' : 'from'} ${list.length - skipped.length} products`, `${add ? 'اتضافت' : 'اتشالت'} ${h.name} ${add ? 'لـ' : 'من'} ${list.length - skipped.length} منتج`);
    res.json({ printers: store.db.productPrinters || {}, skipped });
  });
  /**
   * Who can make this job (#143): the product's printers / workshops that do its kind of work, side by side with their
   * price for it (their price list), how many of our jobs they have now, on time in their last 20 jobs with an agreed
   * day, and when they last had one. `others`: the product's places that don't do this kind of work. None is picked.
   */
  app.get('/api/admin/items/:itemId/printers', requireAdmin, (req, res) => {
    const found = store.findItem(req.params.itemId);
    if (!found) throw new HttpError(404, 'itemNotFound');
    const { order, item } = found;
    printersOnce();
    const plan = item.plan || null;
    const job = plan && req.query.job ? plan.jobs.find((j) => j.id === req.query.job) : null;
    if (req.query.job && !job) throw new HttpError(404, 'jobNotFound');
    const step = job ? plan.steps.find((x) => x.id === job.step) : null;
    // (#340 F3, part a point 4: an item with finishes goes to a maker that does all of its work: the printing (none on the black
    // card) and each of its finishes, per finish, never per foil colour.)
    const finKinds = [...new Set(finishWork.passesOf(item).map((p) => (finishesMod.parsePass(p) || {}).kind).filter(Boolean))];
    // (A plan's step: its method (none for a «تشطيبات» step) and the kinds of the passes it carries.)
    const stepKinds = step ? [...new Set((step.sides || []).map((id) => (finishesMod.parseLayerId(id) || {}).pass).filter(Boolean).map((p) => (finishesMod.parsePass(p) || {}).kind).filter(Boolean))] : [];
    const kinds = step ? [...(step.process === 'finish' ? [] : [step.process]), ...stepKinds] : [...(finKinds.length && finishWork.isBlack(item) ? [] : dispatch.processesOf(item)), ...finKinds];
    const can = printers.forKinds(store.db, item.productId, kinds);
    const rec = houseRecords();
    const choices = can.map((x) => ({ x, h: findHouse(x.houseId) })).filter((c) => c.h).map(({ x, h }) => {
      const r = rec[h.id] || {};
      const cost = jobListCost(item, h.id, plan, job, step);
      // (#340 F3, part a point 4: an item with finishes: printing + finishes, the passes with no price in its list, the days its
      // finish prices add; the sum stands for the card's price.)
      const fin = finishWork.passesOf(item).length ? finishCharge(item, h.id, step) : null;
      const finOnly = fin && finishOnlySend(item, step);
      const priceNow = fin ? ((finOnly || cost.priced) ? finance.round2((finOnly ? 0 : cost.amount) + fin.total) : null) : cost.priced ? cost.amount : null;
      return { id: h.id, name: h.name, price: priceNow, ...(cost.unit && !fin ? { unitPrice: cost.unit, pieces: cost.pieces } : {}), ...(fin ? { fin: { cost: { print: finOnly ? null : cost.priced ? cost.amount : null, finishes: fin.total }, missing: fin.missing, days: fin.days } } : {}), out: r.out || 0, onTime: r.timed ? Math.round((r.onTime / r.timed) * 100) : null, timed: r.timed || 0, lastAt: r.lastAt || null, kinds: x.kinds || [] }; // (fin.cost: hidden from roles that see no amounts)
    });
    const others = printers.listOf(store.db, item.productId).filter((x) => !can.includes(x)).map((x) => ({ id: x.houseId, name: (findHouse(x.houseId) || {}).name || '', kinds: x.kinds })).filter((x) => x.name);
    res.json({ kinds, choices, others, orderNumber: order.number });
  });
  app.post('/api/admin/houses', requireAdmin, express.json(), (req, res) => {
    const { house, error } = dispatch.cleanHouse(req.body);
    if (error) throw new HttpError(400, error);
    const created = store.mutate(() => {
      if (houses().length >= 50) throw new HttpError(400, 'houseMany');
      const h = { id: crypto.randomUUID(), ...house, createdAt: new Date().toISOString() };
      (store.db.printHouses ||= []).push(h);
      return h;
    });
    res.status(201).json(created);
  });
  app.put('/api/admin/houses/:id', requireAdmin, express.json(), (req, res) => {
    const { house, error } = dispatch.cleanHouse(req.body);
    if (error) throw new HttpError(400, error);
    const updated = store.mutate(() => {
      const h = findHouse(req.params.id);
      if (!h) throw new HttpError(404, 'houseNotFound');
      return Object.assign(h, house);
    });
    res.json(updated);
  });
  app.delete('/api/admin/houses/:id', requireAdmin, (req, res) => {
    store.mutate((db) => {
      const gone = houses().find((h) => h.id === req.params.id);
      if (!gone) throw new HttpError(404, 'houseNotFound');
      // (Its account stays, with its name: what we owe it, its jobs and its statement don't disappear. Review, 29 Nov.)
      const pid = `h-${gone.id}`;
      db.parties ||= [];
      const kept = db.parties.find((x) => x.id === pid);
      if (kept) Object.assign(kept, { kind: 'house', houseId: gone.id, name: gone.name });
      else db.parties.push({ id: pid, kind: 'house', houseId: gone.id, name: gone.name, whatsapp: gone.whatsapp || '', email: gone.email || '' });
      db.printHouses = houses().filter((h) => h.id !== req.params.id);
      for (const [pid, hid] of Object.entries(productHouses())) if (hid === req.params.id) delete db.productHouses[pid];
      for (const [cid, hid] of Object.entries(groupHouses())) if (hid === req.params.id) delete db.groupHouses[cid];
      printers.dropHouse(db, req.params.id);
    });
    res.json({ ok: true });
  });
  /**
   * One product set apart from its group: `houseId` a house, 'none' (no printing house, whatever the group says), or
   * empty to follow the group again. The group's own choice is never stored as an exception.
   */
  app.put('/api/admin/product-houses', requireAdmin, express.json(), (req, res) => {
    const { productId, houseId } = req.body || {};
    const product = getProduct(productId);
    if (!product) throw new HttpError(400, 'unknownProduct');
    const none = houseId === NO_HOUSE;
    if (houseId && !none && !findHouse(houseId)) throw new HttpError(404, 'houseNotFound');
    store.mutate((db) => {
      db.productHouses ||= {};
      const group = (db.groupHouses || {})[product.category] || '';
      if (!houseId || houseId === group || (none && !group)) delete db.productHouses[productId];
      else db.productHouses[productId] = houseId;
    });
    res.json({ productHouses: productHouses(), groupHouses: groupHouses(), effective: effectiveHouses() });
  });
  /**
   * The house of a whole group. Its exceptions stay as they are, except the ones that now say what the group says
   * (they follow the group again): `dropped` lists them, so the page's Undo can put them back.
   */
  app.put('/api/admin/group-houses', requireAdmin, express.json(), (req, res) => {
    const { category, houseId } = req.body || {};
    if (typeof category !== 'string' || !CATEGORIES.some((c) => c.id === category)) throw new HttpError(400, 'unknownGroup');
    if (houseId && !findHouse(houseId)) throw new HttpError(404, 'houseNotFound');
    const dropped = store.mutate((db) => {
      db.groupHouses ||= {};
      db.productHouses ||= {};
      if (houseId) db.groupHouses[category] = houseId;
      else delete db.groupHouses[category];
      const gone = [];
      for (const p of PRODUCTS) {
        const own = p.category === category ? db.productHouses[p.id] : '';
        if (!own || !(own === houseId || (own === NO_HOUSE && !houseId))) continue;
        gone.push({ productId: p.id, houseId: own });
        delete db.productHouses[p.id];
      }
      return gone;
    });
    res.json({ productHouses: productHouses(), groupHouses: groupHouses(), effective: effectiveHouses(), dropped });
  });

  /** Send one item's files to a printing house by email or WhatsApp. */
  // ---------- Sending work to a printer or workshop: the steps one piece goes through ----------
  // (#286: shared by the single send and the send of several pieces together, so both check, make and record a piece
  // the same way.)
  /** A piece about to be sent, checked as the single send checks it (nothing made, held or recorded yet). */
  function sendCheck(req, { itemId, jobId, formats, due }) {
    const found = store.findItem(itemId);
    if (!found) throw new HttpError(404, 'itemNotFound');
    const { order, item } = found;
    // (#123 2.2 and 2.4: a job still to be made goes with an agreed day, today or later: a typed past day made it
    // «متأخر» the moment it was sent, and one without a day showed «من غير معاد».)
    if (!['printed', 'shipped'].includes(item.status)) {
      if (!due) throw new HttpError(400, 'houseDue');
      if (due < finToday()) throw new HttpError(400, 'houseDuePast');
    }
    // (Not for a cancelled order, nor one still waiting for its money: it would be made, and charged. Review, 29 Nov.)
    if (order.cancelled) throw new HttpError(409, 'orderCancelled');
    if (waitsForPayment(order)) throw new HttpError(409, 'notPaidYet');
    let wanted = [...new Set(Array.isArray(formats) ? formats.map(String) : [])].filter((f) => SEND_FORMATS.has(f));
    if (!wanted.length) throw new HttpError(400, 'houseNoFiles');
    // (#340 F3 a4: a black folder has nothing printed: the cutting and folding guide always goes, first, with the customer's
    // design for reference; no print file of a black card is sent.)
    if (finishWork.isBlack(item) && foldSheets.foldSheetFor(item.productId)) wanted = ['fold-pdf', ...wanted.filter((f) => f === 'preview-pdf')];
    const design = store.getDesign(item.designId);
    if (!design) throw new HttpError(404, 'notFound');
    // Only what the customer approved goes to a printing house (not while a corrected file is being saved, nor
    // a job waiting for review or the customer's approval). QA 25 Nov.
    if (replacingItems.has(item.id)) throw new HttpError(409, 'fileBeingReplaced');
    if (REVIEW_STATUSES.includes(item.status) || !approvedFilesMatch(item, design)) throw new HttpError(409, 'notApproved');
    // A planned item (Management, 30 Nov): one job at a time, its step's sides and files and its part's pieces; a
    // later step only once the step before (same part) is back and checked.
    const plan = item.plan || null;
    const job = plan ? plans.jobOf(plan, String(jobId || '')) : null;
    if (plan && !job) throw new HttpError(400, 'planJob');
    const step = job ? plan.steps.find((x) => x.id === job.step) : null;
    const resend = Boolean(job && job.house && job.house.state === 'away');
    if (job && !resend && !plans.canSend(plan, job)) throw new HttpError(409, job.done || job.house ? 'jobMoved' : 'planBefore');
    return { order, item, design, wanted, plan, job, step };
  }
  /** Its files made now (so problems show up here, not at the printer or workshop) and what its message says. */
  async function sendFiles(req, c, { lang, siteUrl }) {
    const { order, item, design, wanted, plan, job, step } = c;
    // A names list split into parts: this part's names only, in its files and its message (#119, Management 1 Dec).
    const rows = job && design.merge ? plans.partRows(plan, job.part) : null;
    // (#337 R2: a photo set made again: the ZIP of the remade photos only.)
    const redoPrints = !job && item.redo && Array.isArray(item.redo.prints) && item.redo.prints.length && !['printed', 'shipped'].includes(item.status) ? item.redo.prints : null;
    // (#337 R2: a names list made again: the names files of the ticked rows only, each with its own number, #371.)
    const redoRows = !job && design.merge && item.redo && Array.isArray(item.redo.rows) && item.redo.rows.length && !['printed', 'shipped'].includes(item.status) ? item.redo.rows.map((r) => r.i) : null;
    // Make every file now, so problems show up here and not at the printing house.
    const files = [];
    let expires = '';
    for (const format of wanted) {
      // Embroidered chest with a printed back: stitches for the stitched side, film for the printed ones.
      const embSide = embSideOf(design);
      // Print files skip the stitched layer when there's something printed too; it goes as DST.
      const printed = design.sides.map((sd) => sd.id).filter((id) => id !== embSide);
      let sideIds = ['dst', 'stitches'].includes(format) ? [embSide].filter(Boolean)
        : ONCE.has(format) ? [design.sides[0].id]
          : embSide && printed.length ? printed
            : design.sides.map((sd) => sd.id);
      // (A step: its own sides only, e.g. the embroidered chest, not the printed back.)
      if (step) sideIds = sideIds.filter((id) => step.sides.includes(id));
      sideIds = format === 'gloss-pdf' ? [] : sideIds.filter((id) => !gloss.isGlossId(id)); // ed: #340: the formats are for the printed sides; each finish layer goes once, below
      for (const sideId of sideIds) {
        let f;
        try {
          f = await makeFile(design, sideId, format, { rows: format.startsWith('merge-') ? redoRows || rows : null, prints: format === 'photos-zip' ? redoPrints : null });
        } catch (e) {
          // A side without a vector file (e.g. a photo-only side): send the others.
          if (format === 'svg' && e.status === 404) continue;
          throw e;
        }
        const link = dispatch.signLink(auth.linkKey, { designId: design.id, side: sideId, format, ...(rows && !f.pick && format.startsWith('merge-') ? { rows } : {}), ...(f.pick ? { pick: f.pick } : {}) });
        expires = link.expires;
        // (A booklet's "صفحة 2" in the Arabic message: Arabic digits, as in its print-areas line. QA 26 Nov.)
        const sideName = (design.sides.find((sd) => sd.id === sideId).name || {})[lang] || pickEn(design.sides.find((sd) => sd.id === sideId).name);
        const sideLabel = !ONCE.has(format) && design.sides.length > 1 ? ` · ${lang === 'ar' ? i18n.arabicDigits(sideName) : sideName}` : '';
        // (A part's names: «الأسماء ١–٣ من ٥ (PDF، صفحة لكل نسخة)», not «كل الأسماء».)
        const REDO_NAMES = { 'merge-pdf': ['Names to remake (PDF, one page per copy)', 'الأسماء اللي تتعاد (PDF، صفحة لكل نسخة)'], 'merge-pdf-marks': ['Names to remake (PDF with crop marks)', 'الأسماء اللي تتعاد (PDF بعلامات القص)'], 'merge-zip': ['Names to remake (ZIP, one PDF per name)', 'الأسماء اللي تتعاد (ZIP، ملف PDF لكل اسم)'], 'merge-csv': ['Names to remake (CSV list)', 'الأسماء اللي تتعاد (قائمة CSV)'], 'merge-names-zip': ['Names to remake (names only, ZIP of PNG pictures)', 'الأسماء اللي تتعاد (الأسماء بس، ZIP صور PNG)'] };
        const partLabel = f.pick && format.startsWith('merge-') && REDO_NAMES[format] ? REDO_NAMES[format][lang === 'ar' ? 1 : 0]
          : rows && format.startsWith('merge-') && MERGE_PART_LABELS[format] ? MERGE_PART_LABELS[format](rows, design.merge.count, lang) : f.pick ? (lang === 'ar' ? 'الصور اللي تتعاد (ZIP، فولدر لكل مقاس)' : 'Photos to remake (ZIP, a folder per size)') : null;
        files.push({ format, side: sideId, name: f.name, path: f.path, size: fs.statSync(f.path).size, label: `${partLabel || (format === 'fold-pdf' && finishWork.isBlack(item) ? (lang === 'ar' ? 'دليل التقطيع والتطبيق: القطعة كلها مفرودة (PDF)' : 'Cutting and folding guide: the whole piece, flat (PDF)') : FILE_LABELS[format] ? FILE_LABELS[format][lang] : format)}${sideLabel}`, url: `${siteUrl}/dl/${link.token}` });
      }
    }
    for (const sideId of gloss.sendSides(design, step)) { // ed: #340: every finish layer (of this step) as its black K100 mask PDF, once, whatever formats were ticked
      const f = await makeFile(design, sideId, 'gloss-pdf'); // ed: raised gloss (#306)
      const link = dispatch.signLink(auth.linkKey, { designId: design.id, side: sideId, format: 'gloss-pdf' }); // ed: raised gloss (#306)
      expires = link.expires; // ed: raised gloss (#306)
      const sideName = (design.sides.find((sd) => sd.id === sideId).name || {})[lang] || pickEn(design.sides.find((sd) => sd.id === sideId).name); // ed: #340: the layer's name, e.g. «لمعة مسطّحة (الأمام)» / "Flat gloss (Front)"
      files.push({ format: 'gloss-pdf', side: sideId, name: f.name, path: f.path, size: fs.statSync(f.path).size, label: `${FILE_LABELS['gloss-pdf'][lang]} · ${lang === 'ar' ? i18n.arabicDigits(sideName) : sideName}`, url: `${siteUrl}/dl/${link.token}` }); // ed: raised gloss (#306)
    } // ed: raised gloss (#306)
    if (!files.length) throw new HttpError(400, 'houseNoFiles');
    let view = adminItem(order, item, order.items.indexOf(item));
    // #337 (R3, Management 5 Dec 2026): a remake says so, lists only the pieces being made again, why (the kind's words,
    // never her note), and that it is at the maker's cost when it is.
    if (!job && item.redo && item.status !== 'printed' && item.status !== 'shipped') {
      const cut = item.redo.pieces ? remakePieces.cutLines(item, item.redo.pieces) : null;
      if (cut) {
        view = { ...view, quantities: cut, copies: cut.reduce((n, l) => n + (Number(l.qty) || 0), 0) };
        delete view.skuLines;
        Object.assign(view, partSkus(item, cut));
      } else if (item.redo.pieces) view = { ...view, copies: remakePieces.count(item.redo.pieces) }; // (one line of several)
      const r = item.redo;
      const why = r.kind ? (r.kind !== 'other' && REDO_KINDS[r.kind] ? REDO_KINDS[r.kind][lang] || REDO_KINDS[r.kind].en : null) : !r.after ? r.reason || null : null;
      view.remake = { list: Boolean(cut) || remakePieces.takesPieces(item), why, pays: r.pays === 'us' ? 'us' : 'house', houseId: r.houseId || null, houseName: r.houseName || null };
      // (#337 R2: a names list: only these names (the first 10, then how many more); a photo set: these photos, each with
      // its size and remade copies; «الكمية» counts them.)
      if (r.rows && r.rows.length) {
        view.remake.names = { n: r.rows.length, of: item.merge ? item.merge.count : r.rows.length, list: r.rows.slice(0, 10).map((x) => x.name || `#${x.i + 1}`), more: Math.max(0, r.rows.length - 10) };
      } else if (r.prints && r.prints.length) {
        const sizeWords = (ph) => { const l = ph.size && (ph.size.label || (sizeDefOf(item, ph.size) || {}).label); return l ? (typeof l === 'object' ? l[lang] || l.en || '' : String(l)) : ''; };
        view.remake.photos = printsView(item, r.prints).map((ph) => ({ n: ph.n, copies: ph.copies, size: sizeWords(ph) }));
        view = { ...view, copies: remakeTicks.photoCopies(r.prints), quantities: cutForRedo(item, r).quantities };
        delete view.skuLines;
      }
    }
    let msgDesign = design;
    let stage = null;
    if (job) {
      // The message says the job only: its method, its sides, its part's pieces, and which step of how many.
      const lines = jobLines(item, plan, job, copiesOf(item)); // (#337 Part B: a remake's pieces only)
      view = { ...view, process: step.process, method: null, quantities: item.quantities && item.quantities.length ? lines : null, copies: lines.reduce((n, l) => n + l.qty, 0) };
      // (Its own lines' product codes, #136.)
      if (item.quantities && item.quantities.length) { delete view.skuLines; Object.assign(view, partSkus(item, lines)); }
      msgDesign = { ...design, sides: design.sides.filter((sd) => step.sides.includes(sd.id)) };
      // (#340 F3: a step of an item with finishes: its message numbers its work in the whole item's order, as its files are named.
      // Not enumerable: the stage is kept with the send, the design is not.)
      if (finishWork.passesOf(design).length) Object.defineProperty(msgDesign, 'finStep', { value: { sides: step.sides, last: plan.steps.indexOf(step) === plan.steps.length - 1, full: design } });
      stage = { n: plan.steps.indexOf(step) + 1, of: plan.steps.length, part: plan.parts.length > 1 ? plans.partName(job.part, lang) : null, method: (dispatch.METHOD_NAMES[step.process] || (step.process === 'finish' ? { en: 'Finishes', ar: 'تشطيبات' } : {}))[lang] || step.process };
      if (rows) {
        const list = readMergeList(design);
        const vc = design.merge.variantCols || {};
        const nameOf = (r) => ((list && list.rows[r]) || []).filter((v, k) => v && k !== vc.size && k !== vc.color).slice(0, 2).join(' ');
        stage.names = { from: rows.from + 1, to: rows.to, of: design.merge.count, list: Array.from({ length: Math.min(10, rows.to - rows.from) }, (_, i) => nameOf(rows.from + i)).filter(Boolean), more: Math.max(0, rows.to - rows.from - 10) };
      }
      // (#337 Part B: a job's pieces made again after its check: said as a remake, with why and who pays.)
      const jr = jobPick(job) ? (job.redos || []).slice(-1)[0] : null;
      if (jr) view.remake = { list: true, why: jr.reason || null, pays: jr.pays === 'us' ? 'us' : 'house', houseId: jr.houseId || null, houseName: jr.houseName || null };
    }
    return { ...c, files, expires, view, msgDesign, stage };
  }
  /** Recorded, inside store.mutate: its charge on the printer's or workshop's account, its send, its trip. */
  function sendRecord(req, c, { house, channel, record, due, needsSample }) {
    const { item, job } = c;
    // The job's cost on the house's account (the finance panel, part 2): from its price list, once per trip; sent
    // again after a redo because of the same house: no second charge (it can be set if the mistake was ours).
    // (#373: the steps going with it at the same place, each priced from that place's list on this one send.)
    for (const x of [c, ...(c.with || [])]) sendCharge(req, x, { house, record });
    item.sends = [...(item.sends || []), { ...record, ...(job ? { jobId: job.id } : {}), ...(c.with && c.with.length ? { withJobs: c.with.map((w) => w.job.id) } : {}) }].slice(-20);
    // At the printing house until it comes back (QA #42); a job already finished is not sent away.
    if (!['printed', 'shipped'].includes(item.status)) {
      // Sent again to the same house while it is there (a corrected file): its story and sample photos go on.
      const cur = job ? job.house : item.house;
      const was = cur && cur.state === 'away' && cur.houseId === house.id ? cur : null;
      const trip = {
        state: 'away', houseId: house.id, houseName: house.name, at: was ? was.at : record.at, step: 'sent', due, needsSample,
        samples: was ? was.samples || [] : [], sample: null, log: was ? was.log || [] : [],
        // (#373: the next steps of its part done there too; it comes back once, after the last of them.)
        ...(job && c.with && c.with.length ? { withJobs: c.with.map((w) => w.job.id) } : {}),
      };
      if (job) job.house = trip;
      else {
        // (Sent to another printer or workshop while one had it: that trip is kept, as moved.)
        if (item.house && !was) keepTrip(item, item.house, 'moved');
        item.house = trip;
      }
      houseLog(trip, req, { kind: was ? 'resent' : 'sent', channel, files: record.files, ...(due ? { due } : {}), ...(needsSample ? { needsSample } : {}), ...(trip.withJobs ? { withJobs: trip.withJobs } : {}) });
      // No printing in house (#240): sent = being made («بنجهّزه»), from the first send. Its step is kept in history.
      if (item.status === 'queued') {
        item.status = 'printing';
        item.history.push({ status: 'printing', at: record.at });
      }
    }
  }
  /** One job's (or the item's) charge on the printer's or workshop's account for a send, unless one is open already. */
  function sendCharge(req, c, { house, record }) {
    const { order, item, plan, job, step } = c;
    if (!['printed', 'shipped'].includes(item.status)) {
      const charges = (store.db.jobCharges ||= []);
      // (A plan's job has charges of its own; the item as a whole, those without a job.)
      const mine = charges.filter((c) => c.itemId === item.id && !c.void && (c.jobId || null) === (job ? job.id : null));
      const lastRedo = ((job ? job.redos : item.redos) || []).slice(-1)[0] || null;
      const open = mine.some((c) => c.houseId === house.id && (!lastRedo || c.createdAt > lastRedo.at));
      if (!open) {
        // (Made again at our cost, «علينا إحنا» (#240 N-3): the new trip is charged as any other.)
        const redoSame = Boolean(lastRedo && lastRedo.pays !== 'us' && (lastRedo.houseId ? lastRedo.houseId === house.id : lastRedo.houseName === house.name) && mine.some((c) => c.houseId === house.id));
        // (#337: made again by piece: priced for the remade pieces only, 1 × 70, not 23 × 70.)
        const cutNow = !job && item.redo && (item.redo.pieces || item.redo.prints) ? cutForRedo(item, item.redo) : null;
        const { amount: listAmount, price, sides, pieces } = jobListCost(cutNow || item, house.id, plan, job, step);
        // (QA #326: an item of several sizes names none here, never its first line's size as if all were that size.)
        const size = new Set((item.quantities || []).map((l) => l && l.size && l.size.id)).size > 1 ? null : item.size && (item.size.id || item.size);
        // (#340 F3, part d: each finish of this send priced from the maker's finish list, one line per pass; a pass with no
        // price there goes at 0 until set, as any job without a price.)
        const fin = finishCharge(item, house.id, step);
        charges.push({
          id: crypto.randomUUID(), partyId: `h-${house.id}`, houseId: house.id, itemId: item.id, orderId: order.id, orderNo: order.number,
          date: finance.dayOf(record.at), amount: redoSame ? 0 : finance.round2(listAmount + fin.total), priced: redoSame || ((finishOnlySend(item, step) || Boolean(price)) && !fin.missing.length),
          ...(fin.lines.length ? { finishes: redoSame ? fin.lines.map((l) => ({ ...l, amount: 0 })) : fin.lines, printAmount: redoSame ? 0 : listAmount, ...(finishOnlySend(item, step) ? { finOnly: true } : {}) } : {}), // (#340 F3 e4: a remake at the maker's cost: every line at 0)
          // (The size's name, «٣٢ صفحة × ١٠٠ نسخة», not its id «32-100»: QA #154.)
          text: `${(item.productName && (item.productName.ar || item.productName.en)) || item.productId}${size ? ` ${(item.size.label && (item.size.label.ar || item.size.label.en)) || size}` : ''}`, productId: item.productId, sides, pieces,
          ...(redoSame ? { redo: true } : {}), ...(job ? { jobId: job.id, process: step.process, part: job.part } : {}), ...(c.lead ? { withJob: c.lead } : {}), createdAt: record.at, by: req.adminWho ? req.adminWho.id : null, byName: whoName(req),
        });
        // #340 F3 (part e point 5, Management's answer 31): sheets an earlier maker printed, spoiled by a later step and made again
        // «من أول مرحلة» at that workshop's cost: the earlier maker is paid for its second run (above), and the same amount comes
        // off what we owe the workshop that spoiled them, as one line on its account (no new account in the books).
        const spoiler = !redoSame && lastRedo && lastRedo.from && lastRedo.scope === 'all' && lastRedo.pays !== 'us' && lastRedo.houseId && lastRedo.houseId !== house.id ? findHouse(lastRedo.houseId) : null;
        const paid = charges[charges.length - 1];
        if (spoiler && paid && paid.amount > 0) {
          charges.push({
            id: crypto.randomUUID(), partyId: `h-${spoiler.id}`, houseId: spoiler.id, itemId: item.id, orderId: order.id, orderNo: order.number,
            date: paid.date, amount: -paid.amount, priced: true, spoiledFor: paid.id, spoiledJob: lastRedo.from,
            text: `${paid.text}: ${house.name}`, productId: item.productId, sides: paid.sides, pieces: paid.pieces,
            ...(job ? { jobId: job.id, process: step.process, part: job.part } : {}), createdAt: record.at, by: paid.by, byName: paid.byName,
          });
        }
      }
    }
  }
  /**
   * #340 F3 (part d): the finishes a send makes, priced from the maker's finish list per pass, for every pack line of the item:
   * { lines: [{ pass, amount, priced }], total, missing: [pass] }. A step of a work plan: its own passes only.
   */
  /** A send with nothing printed: the black card, or a work plan's step with finish layers only. */
  const finishOnlySend = (item, step) => (step ? step.sides.every((id) => finishesMod.isFinishId(id)) : finishWork.isBlack(item));
  function finishCharge(item, houseId, step) {
    const passes = finishWork.passesOf(item).filter((p) => !step || step.sides.some((id) => { const l = finishesMod.parseLayerId(id); return l && l.pass === p; }));
    const packLines = Array.isArray(item.quantities) && item.quantities.length ? item.quantities : [{ size: item.size, qty: item.copies || 1 }];
    const lines = passes.map((pass) => {
      let amount = 0;
      let priced = true;
      let days = 0;
      for (const l of packLines) {
        const got = finance.finishPriceFor(store.db, houseId, { productId: item.productId, sizeId: l.size && (l.size.id || l.size) }, pass);
        if (!got) { priced = false; continue; }
        amount += got.amount * (Number(l.qty) || 1);
        days = Math.max(days, got.days || 0);
      }
      return { pass, amount: finance.round2(amount), priced, ...(days ? { days } : {}) };
    });
    return { lines: lines.map(({ days, ...l }) => l), total: finance.round2(lines.reduce((n, l) => n + l.amount, 0)), missing: lines.filter((l) => !l.priced).map((l) => l.pass), days: lines.reduce((n, l) => Math.max(n, l.days || 0), 0) };
  }
  /**
   * #373 (Management, 6 Dec 2026): the next steps of a job's part sent with it to the same place, done there and back with
   * us once. `raw`: [{ jobId, formats }], the next steps in order (step 2, then 3…), each still to be sent. Returns their
   * send contexts (as sendCheck's), or [] when none.
   */
  function sendWith(c0, raw) {
    const { item, plan, job } = c0;
    if (!job || !Array.isArray(raw) || !raw.length || ['printed', 'shipped'].includes(item.status)) return [];
    const next = plans.nextSteps(plan, job);
    if (raw.length > next.length) throw new HttpError(409, 'planWith');
    return raw.map((x, i) => {
      if (!x || String(x.jobId || '') !== next[i].id) throw new HttpError(409, 'planWith');
      const wanted = [...new Set(Array.isArray(x.formats) ? x.formats.map(String) : [])].filter((f) => SEND_FORMATS.has(f));
      if (!wanted.length) throw new HttpError(400, 'houseNoFiles');
      return { ...c0, job: next[i], step: plan.steps.find((st) => st.id === next[i].step), wanted, lead: job.id };
    });
  }
  app.post('/api/admin/items/:itemId/send', requireAdmin, express.json(), async (req, res, next) => {
    let held = null;
    try {
      const { houseId, channel, formats, note } = req.body || {};
      // («عند المطابع والورش», Management 30 Nov:) the day agreed with the printing house, typed each time, and whether a
      // photo of the first piece is wanted before the rest is made.
      const due = req.body && req.body.due ? houseDueOf(req.body.due) : null;
      const needsSample = Boolean(req.body && req.body.needsSample);
      const c0 = sendCheck(req, { itemId: req.params.itemId, jobId: (req.body || {}).jobId, formats, due });
      const { order, item, job } = c0;
      c0.with = sendWith(c0, (req.body || {}).with); // (#373: the next steps at the same place, with it)
      const house = findHouse(houseId);
      if (!house) throw new HttpError(404, 'houseNotFound');
      if (channel !== 'email' && channel !== 'whatsapp') throw new HttpError(400, 'houseChannel');
      if (channel === 'email' && !house.email) throw new HttpError(400, 'houseNoEmail');
      // Numbers saved before they were checked (e.g. a mobile without its 0): put right when sending.
      const wa = house.whatsapp ? dispatch.whatsappDigits(house.whatsapp) : null;
      if (channel === 'whatsapp' && !wa) throw new HttpError(400, house.whatsapp ? 'houseWhatsApp' : 'houseNoWhatsApp');
      if (channel === 'email' && !notify.emailReady()) throw new HttpError(400, 'emailOff');
      // wh: the blanks going with it, on one slip (picture ni-w1a, `slip: { place, lines }`): checked before anything is
      // made or sent (a refusal stops the send), made with the send below.
      const whSlip = !['printed', 'shipped'].includes(item.status) && req.body && req.body.slip && typeof req.body.slip === 'object' ? req.body.slip : null; // wh:
      if (whSlip) whRoutes.handOverForSend(req, store.db, { jobs: [{ order, item, job }], houseId: house.id, slip: whSlip, due, dry: true }); // wh:
      let whMade = null; // wh:
      // (Held while its files are made and the message goes out: no corrected file meanwhile. #240.)
      sendingItems.add(item.id);
      held = item.id;
      const lang = req.get('x-lang') === 'en' ? 'en' : 'ar';
      const siteUrl = notify.siteUrl() || `${req.protocol}://${req.get('host')}`;
      const c = await sendFiles(req, c0, { lang, siteUrl });
      let { files, expires } = c;
      const { view, msgDesign, stage } = c;
      // (#373: each step's own files, named by their step; the message lists the steps and asks for one trip back.)
      if (c0.with.length) {
        const stepTag = (st) => (lang === 'ar' ? `المرحلة ${i18n.arabicDigits(String(st.n))} (${st.method})` : `Step ${st.n} (${st.method})`);
        files = files.map((f) => ({ ...f, label: `${stepTag(stage)}: ${f.label}` }));
        stage.with = [];
        for (const w of c0.with) {
          const m = await sendFiles(req, w, { lang, siteUrl });
          files.push(...m.files.map((f) => ({ ...f, label: `${stepTag(m.stage)}: ${f.label}` })));
          if (m.expires && (!expires || m.expires < expires)) expires = m.expires;
          stage.with.push({ n: m.stage.n, method: m.stage.method });
        }
      }
      const msg = { house, order, item: needsSample ? { ...view, sample: true } : view, design: msgDesign, files, note: String(note || '').trim().slice(0, 500), lang, expires, due, stage };
      let result;
      if (channel === 'email') {
        // Attach the files when they fit comfortably in an email; the links are always there too.
        const total = files.reduce((n, f) => n + f.size, 0);
        const attach = total <= 10 * 1024 * 1024;
        const body = dispatch.emailBody({ ...msg, attached: attach });
        try {
          await notify.emailTo(house.email, body.subject, body.html, body.text, attach ? files.map((f) => ({ name: f.name, data: fs.readFileSync(f.path) })) : []);
        } catch (e) {
          console.warn(`[houses] email to ${house.name} failed: ${e.message}`);
          throw new HttpError(502, 'houseEmailFailed');
        }
        result = { status: 'sent', attached: attach };
      } else {
        const text = dispatch.whatsappText(msg);
        result = { status: 'opened', whatsappUrl: `https://wa.me/${wa}?text=${encodeURIComponent(text)}` };
      }
      const record = {
        id: crypto.randomUUID(), houseId: house.id, houseName: house.name, channel,
        to: channel === 'email' ? house.email : `+${wa}`, files: files.map((f) => f.label), at: new Date().toISOString(), status: result.status,
      };
      store.mutate(() => {
        // wh: the slip, made now; refused now (the shelf changed while the message went out): the send stands and says
        // so, and the slip is made from «المخزن» → «الورش».
        if (whSlip) { // wh:
          try { whMade = whRoutes.handOverForSend(req, store.db, { jobs: [{ order, item, job }], houseId: house.id, slip: whSlip, due, at: record.at }); } catch (e) { whMade = { error: e.key ? i18n.format(e.key, e.params || {}, lang) : String(e.message || e) }; } // wh:
        } // wh:
        sendRecord(req, c, { house, channel, record, due, needsSample });
      });
      res.json({ ...result, send: record, item: adminItem(order, item, order.items.indexOf(item)), ...(whMade && whMade.note ? { slip: whMade.note, ...(whMade.more && whMade.more.length ? { slipsMore: whMade.more } : {}) } : {}), ...(whMade && whMade.asides && whMade.asides.length ? { slipAside: whMade.asides } : {}), ...(whMade && whMade.error ? { slipError: whMade.error } : {}) }); // wh: slip / slipsMore (the other places' slips waiting for «سلّم», stage 2) / slipAside (our free pieces at the printer set aside, stage 3) / slipError
    } catch (e) {
      next(e);
    } finally {
      if (held) sendingItems.delete(held);
    }
  });

  /**
   * #286 (approved design, cards 4, 21 and 23): several pieces of one order sent together to one printer or workshop:
   * one WhatsApp message (the order once, then each piece with its own files), one agreed day, one note, one sample
   * tick, and one hand-over slip for all their blanks from our stock. Each piece is checked as the single send checks
   * it, all or nothing: one refused, nothing is sent. Each is recorded as a single send records it (its charge, its
   * send, its trip). Pieces of several orders and the e-mail version wait for their pictures.
   * { pieces: [{ itemId, jobId?, formats }], houseId, channel: 'whatsapp', due, note, needsSample, slip? }.
   */
  app.post('/api/admin/items/send-batch', requireAdmin, express.json({ limit: '64kb' }), async (req, res, next) => {
    const held = [];
    try {
      const b = req.body || {};
      const asked = Array.isArray(b.pieces) ? b.pieces.slice(0, 50) : [];
      if (asked.length < 2) throw new HttpError(400, 'sendManyFew');
      const seen = new Set();
      for (const x of asked) {
        const k = `${String((x && x.itemId) || '')}|${String((x && x.jobId) || '')}`;
        if (seen.has(k)) throw new HttpError(400, 'sendManyFew');
        seen.add(k);
      }
      const due = b.due ? houseDueOf(b.due) : null;
      if (!due) throw new HttpError(400, 'houseDue');
      if (due < finToday()) throw new HttpError(400, 'houseDuePast');
      const needsSample = Boolean(b.needsSample);
      // Every piece checked first: one refused, nothing is sent (the refusal as the single send says it).
      const checked = asked.map((x) => sendCheck(req, { itemId: String(x.itemId || ''), jobId: x.jobId || null, formats: x.formats, due }));
      // #286 S1 (Management's yes, 5 Dec): pieces of several orders go together. In ascending order number (as numbers:
      // POD-999 before POD-1000), then as sent, before the slip, the files and the message, whatever order the page sent.
      const orderNo = (o) => { const m = /(\d+)\s*$/.exec(String(o.number || '')); return m ? Number(m[1]) : Infinity; };
      checked.forEach((c, i) => { c.at = i; });
      checked.sort((a, b) => orderNo(a.order) - orderNo(b.order) || String(a.order.number).localeCompare(String(b.order.number)) || a.at - b.at);
      // (Together only from «مستني يتبعت»: a piece already at a printer or workshop is sent again on its own, its corrected
      // file, as today.)
      if (checked.some((c) => { const h = c.job ? c.job.house : c.item.house; return h && h.state === 'away'; })) throw new HttpError(409, 'sendManyAway');
      const house = findHouse(b.houseId);
      if (!house) throw new HttpError(404, 'houseNotFound');
      // (The e-mail version comes with its own picture: WhatsApp for now.)
      if (b.channel !== 'whatsapp') throw new HttpError(400, 'sendManyEmail');
      const wa = house.whatsapp ? dispatch.whatsappDigits(house.whatsapp) : null;
      if (!wa) throw new HttpError(400, house.whatsapp ? 'houseWhatsApp' : 'houseNoWhatsApp');
      const order = checked[0].order;
      // wh: one hand-over slip for all their blanks (card 23): checked before anything is made or sent.
      const toMake = checked.filter((c) => !['printed', 'shipped'].includes(c.item.status));
      const whSlip = toMake.length && b.slip && typeof b.slip === 'object' ? b.slip : null; // wh:
      const jobsOf = () => toMake.map((c) => ({ order: c.order, item: c.item, job: c.job })); // wh:
      if (whSlip) whRoutes.handOverForSend(req, store.db, { jobs: jobsOf(), houseId: house.id, slip: whSlip, due, dry: true }); // wh:
      let whMade = null; // wh:
      for (const c of checked) { sendingItems.add(c.item.id); held.push(c.item.id); }
      const lang = req.get('x-lang') === 'en' ? 'en' : 'ar';
      const siteUrl = notify.siteUrl() || `${req.protocol}://${req.get('host')}`;
      const made = [];
      for (const c of checked) made.push(await sendFiles(req, c, { lang, siteUrl }));
      const expires = made.map((m) => m.expires).filter(Boolean).sort()[0] || '';
      const note = String(b.note || '').trim().slice(0, 500);
      const text = dispatch.whatsappTextMany({ house, order, pieces: made.map((m) => ({ item: m.view, design: m.msgDesign, files: m.files, stage: m.stage, order: m.order })), note, lang, expires, due, needsSample });
      const result = { status: 'opened', whatsappUrl: `https://wa.me/${wa}?text=${encodeURIComponent(text)}` };
      const at = new Date().toISOString();
      const records = made.map((m) => ({ id: crypto.randomUUID(), houseId: house.id, houseName: house.name, channel: 'whatsapp', to: `+${wa}`, files: m.files.map((f) => f.label), at, status: result.status, batch: true }));
      store.mutate(() => {
        if (whSlip) { // wh:
          try { whMade = whRoutes.handOverForSend(req, store.db, { jobs: jobsOf(), houseId: house.id, slip: whSlip, due, at }); } catch (e) { whMade = { error: e.key ? i18n.format(e.key, e.params || {}, lang) : String(e.message || e) }; } // wh:
        } // wh:
        made.forEach((m, i) => sendRecord(req, m, { house, channel: 'whatsapp', record: records[i], due, needsSample }));
      });
      const sentOrders = [...new Set(made.map((m) => m.order.number))];
      // (#286 S1: several orders named in «سجل النشاط»; one order: today's line, unchanged.)
      const arNum = (v) => String(v).replace(/\d/g, (d) => '٠١٢٣٤٥٦٧٨٩'[d]);
      // (#358, the #286 note: a ticked row is a «شغلانة» / "job".)
      const arPcs = (k) => (k === 1 ? 'شغلانة واحدة' : k === 2 ? 'شغلانتين' : k <= 10 ? `${arNum(k)} شغلانات` : `${arNum(k)} شغلانة`);
      const arOrd = (k) => (k === 2 ? 'طلبين' : k <= 10 ? `${arNum(k)} طلبات` : `${arNum(k)} طلب`);
      res.locals.summary = sentOrders.length > 1
        ? enAr(`${made.length} jobs of ${sentOrders.length} orders (${sentOrders.map((x) => `#${x}`).join(', ')}) sent to ${house.name}`, `اتبعت ${arPcs(made.length)} من ${arOrd(sentOrders.length)} (${sentOrders.map((x) => `#${x}`).join('، ')}) إلى ${house.name}`)
        : enAr(`${made.length} jobs of order #${order.number} sent to ${house.name}`, `اتبعت ${arPcs(made.length)} من الطلب #${order.number} إلى ${house.name}`);
      res.json({
        ...result, sends: records, pieces: made.length, house: { id: house.id, name: house.name }, due,
        items: made.map((m) => adminItem(m.order, m.item, m.order.items.indexOf(m.item))),
        ...(whMade && whMade.note ? { slip: whMade.note, ...(whMade.more && whMade.more.length ? { slipsMore: whMade.more } : {}) } : {}), ...(whMade && whMade.asides && whMade.asides.length ? { slipAside: whMade.asides } : {}), ...(whMade && whMade.error ? { slipError: whMade.error } : {}), // wh:
      });
    } catch (e) {
      next(e);
    } finally {
      for (const id of held) sendingItems.delete(id);
    }
  });

  /**
   * «ابعت الفيلم للمطبعة» (no printing in house, Management 3 Dec 2026, #240, pictures ni-4a / ni-4b, "yes for all"): the
   * DTF film goes to a DTF printer, nothing is printed or pressed at our place. Each piece on it gets a work plan: the film
   * at that printer, then the pressing at a workshop («كبس»), then its embroidery if it has some. The film's step is sent
   * now (its trip with the film's number, its charge on the printer's account at its price list), so the piece is «عند
   * المطابع والورش · فيلم F12». One message: the film's link (signed, 30 days; attached to an email when it fits), the
   * agreed day and a note. { itemIds, houseId, channel: 'whatsapp'|'email', due: 'YYYY-MM-DD', note }.
   */
  app.post('/api/admin/dtf-film/send', requireAdmin, express.json(), async (req, res, next) => {
    let held = [];
    const escHtml = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
    try {
      const b = req.body || {};
      const ids = Array.isArray(b.itemIds) ? b.itemIds.map(String) : [];
      const chosen = dtfOpen().filter((i) => ids.includes(i.id));
      if (!chosen.length) throw new HttpError(400, 'itemNotFound');
      const house = findHouse(b.houseId);
      if (!house) throw new HttpError(404, 'houseNotFound');
      const channel = b.channel === 'email' ? 'email' : 'whatsapp';
      if (channel === 'email' && !house.email) throw new HttpError(400, 'houseNoEmail');
      const wa = channel === 'whatsapp' ? dispatch.whatsappDigits(house.whatsapp) : '';
      if (channel === 'whatsapp' && !wa) throw new HttpError(400, 'houseNoWhatsApp');
      const due = b.due ? houseDueOf(b.due) : null;
      if (!due) throw new HttpError(400, 'houseDue');
      if (due < finToday()) throw new HttpError(400, 'houseDuePast');
      const note = String(b.note || '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').trim().slice(0, 500);
      for (const it of chosen) {
        if (replacingItems.has(it.id) || filmMaking.has(it.id)) throw new HttpError(409, replacingItems.has(it.id) ? 'fileBeingReplaced' : 'filmBeingMade');
        const f = store.findItem(it.id);
        const dz = f && store.getDesign(f.item.designId);
        if (!f || !dz || !approvedFilesMatch(f.item, dz)) throw new HttpError(409, 'notApproved');
        if (f.order.cancelled) throw new HttpError(409, 'orderCancelled');
        if (waitsForPayment(f.order)) throw new HttpError(409, 'notPaidYet');
      }
      for (const it of chosen) filmMaking.add(it.id);
      held = chosen.map((it) => it.id);
      const film = await buildFilm(chosen);
      const batchId = store.mutate((db) => `F${(db.nextFilmNumber = (db.nextFilmNumber || 0) + 1)}`);
      fs.mkdirSync(path.join(dataDir, 'films'), { recursive: true });
      fs.writeFileSync(path.join(dataDir, 'films', `${batchId}.pdf`), film.pdf);
      const siteUrl = notify.siteUrl() || `${req.protocol}://${req.get('host')}`;
      const { token, expires } = dispatch.signLink(auth.linkKey, { film: batchId });
      const link = `${siteUrl}/dl/${token}`;
      const lang = req.get('x-lang') === 'en' ? 'en' : 'ar';
      const ar = lang === 'ar';
      const cm = Math.round(film.lengthIn * 2.54);
      const prints = chosen.length;
      const lines = [
        ar ? `أهلًا ${house.name}،` : `Hello ${house.name},`,
        ar ? `ده فيلم DTF ${batchId} من إبداع: عرضه ٥٦ سم وطوله حوالي ${i18n.arabicDigits(String(cm))} سم، ${i18n.arabicDigits(String(prints))} منتجات، معكوس.` : `This is DTF film ${batchId} from ebda3: 56 cm wide, about ${cm} cm long, ${prints} items, mirrored.`,
        ar ? `مطلوب جاهز يوم ${dispatch.dayText(due, 'ar')}.` : `Needed ready on ${dispatch.dayText(due, 'en')}.`,
        ...(note ? [ar ? `ملاحظة: ${note}` : `Note: ${note}`] : []),
        '',
        ar ? `الملف (اللينك شغال لحد ${dispatch.dayText(expires.slice(0, 10), 'ar')}):` : `The file (the link works until ${dispatch.dayText(expires.slice(0, 10), 'en')}):`,
        link,
      ];
      const text = lines.join('\n');
      let result;
      if (channel === 'email') {
        const attach = film.pdf.length <= 10 * 1024 * 1024;
        const html = `<div dir="${ar ? 'rtl' : 'ltr'}" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">${lines.map((l) => (l === link ? `<p><a href="${link}">${ar ? 'نزّل الفيلم PDF' : 'Download the film (PDF)'}</a></p>` : `<p>${escHtml(l)}</p>`)).join('')}</div>`;
        try {
          await notify.emailTo(house.email, ar ? `فيلم DTF ${batchId} من إبداع` : `DTF film ${batchId} from ebda3`, html, text, attach ? [{ name: `dtf-film-${batchId}.pdf`, data: film.pdf }] : []);
        } catch (e) {
          console.warn(`[houses] film ${batchId} to ${house.name} failed: ${e.message}`);
          throw new HttpError(502, 'houseEmailFailed');
        }
        result = { status: 'sent', attached: attach };
      } else {
        result = { status: 'opened', whatsappUrl: `https://wa.me/${wa}?text=${encodeURIComponent(text)}` };
      }
      const at = new Date().toISOString();
      const sent = store.mutate((db) => {
        const out = [];
        for (const c of chosen) {
          const f = store.findItem(c.id);
          if (!f || !['queued', 'printing'].includes(f.item.status) || f.item.plan || tripsOut(f.item).length) continue;
          const { order, item } = f;
          const design = store.getDesign(item.designId);
          const filmSides = (design.sides || []).filter((sd) => (sd.process || item.process) !== 'embroidery').map((sd) => sd.id);
          const embSides = (design.sides || []).filter((sd) => sd.process === 'embroidery').map((sd) => sd.id);
          const lines = plans.linesOf(item, copiesOf(item)).map((l) => ({ key: l.key, qty: l.qty }));
          item.plan = plans.cleanPlan(item, { parts: [{ lines }], steps: [{ process: 'dtf', sides: filmSides }, { process: 'press', sides: filmSides }, ...(embSides.length ? [{ process: 'embroidery', sides: embSides }] : [])] }, copiesOf(item));
          const job = item.plan.jobs[0];
          const step = item.plan.steps[0];
          const trip = { state: 'away', houseId: house.id, houseName: house.name, at, step: 'sent', due, needsSample: false, samples: [], sample: null, log: [], film: batchId };
          job.house = trip;
          houseLog(trip, req, { kind: 'sent', channel, files: [`DTF film ${batchId}`], due });
          const { amount, price } = jobListCost(item, house.id, item.plan, job, step);
          const size = new Set((item.quantities || []).map((l) => l && l.size && l.size.id)).size > 1 ? null : item.size && (item.size.id || item.size); // (QA #326)
          (db.jobCharges ||= []).push({
            id: crypto.randomUUID(), partyId: `h-${house.id}`, houseId: house.id, itemId: item.id, orderId: order.id, orderNo: order.number,
            date: finance.dayOf(at), amount, priced: Boolean(price),
            text: `${(item.productName && (item.productName.ar || item.productName.en)) || item.productId}${size ? ` ${(item.size.label && (item.size.label.ar || item.size.label.en)) || size}` : ''} · DTF ${batchId}`, productId: item.productId,
            jobId: job.id, process: 'dtf', part: job.part, film: batchId, createdAt: at, by: req.adminWho ? req.adminWho.id : null, byName: whoName(req),
          });
          item.sends = [...(item.sends || []), { id: crypto.randomUUID(), houseId: house.id, houseName: house.name, channel, to: channel === 'email' ? house.email : `+${wa}`, files: [`DTF film ${batchId}`], at, status: result.status, jobId: job.id, film: batchId }].slice(-20);
          item.filmBatch = { id: batchId, at, houseId: house.id, houseName: house.name };
          if (item.status === 'queued') {
            item.status = 'printing';
            item.history.push({ status: 'printing', at });
          }
          out.push({ id: item.id, orderNumber: order.number, productName: item.productName });
        }
        return out;
      });
      res.locals.summary = enAr(`DTF film ${batchId} sent to ${house.name}: ${sent.length} items`, `فيلم DTF ${batchId} اتبعت لـ ${house.name}: ${sent.length} منتجات`);
      res.json({ ...result, film: batchId, lengthIn: film.lengthIn, house: { id: house.id, name: house.name }, due, items: sent });
    } catch (e) {
      next(e);
    } finally {
      for (const id of held) filmMaking.delete(id);
    }
  });

  // Download links in the messages to printing houses (signed, expire after 30 days).
  app.get('/dl/:token', async (req, res, next) => {
    try {
      rateLimit(req, 'downloads');
      const link = dispatch.readLink(auth.linkKey, req.params.token);
      if (!link) throw new HttpError(404, 'linkExpired');
      // (A DTF film sent to a printer, #240: its saved file.)
      if (link.film) {
        const fp = path.join(dataDir, 'films', `${link.film}.pdf`);
        if (!fs.existsSync(fp)) throw new HttpError(404, 'linkExpired');
        res.set('Cache-Control', 'private, no-store');
        res.set('X-Robots-Tag', 'noindex');
        return res.download(fp, `dtf-film-${link.film}.pdf`);
      }
      const design = UUID_RE.test(link.designId) && store.getDesign(link.designId);
      if (!design || !design.orderId) throw new HttpError(404, 'linkExpired');
      const f = await makeFile(design, link.side, link.format, { rows: link.rows || null, pick: link.pick || null });
      res.set('Cache-Control', 'private, no-store');
      res.set('X-Robots-Tag', 'noindex');
      res.download(f.path, f.name);
    } catch (e) {
      next(e);
    }
  });

  // ---------- DTF film: nest several orders onto one roll ----------
  const dtfOpen = () => {
    const list = [];
    for (const order of store.listOrders()) {
      // Never a piece of a cancelled order, nor of one not paid yet (prepayment only; nothing is made without a
      // customer's paid order): they are neither listed, nor in «شوف الفيلم PDF», nor sent. QA #279 point 2.
      if (order.cancelled || waitsForPayment(order)) continue;
      order.items.forEach((item, i) => {
        const method = item.process || getProduct(item.productId)?.process;
        if (item.kind === 'gangsheet' || !(item.status === 'queued' || item.status === 'printing')) return;
        // (No printing in house, #240: only what isn't at a printer or workshop yet, nor planned already; the film is sent
        // to a DTF printer as the first step of each piece's plan.)
        if (tripsOut(item).length || item.plan) return;
        if (method === 'dtf') return list.push(adminItem(order, item, i));
        // Embroidered chest with a DTF-printed back: on the film with its printed sides only.
        const a = adminItem(order, item, i);
        const film = (a.sides || []).filter((sd) => sd.process === 'dtf');
        if (film.length) list.push({ ...a, sides: film });
      });
    }
    return list.sort((a, b) => a.orderedAt.localeCompare(b.orderedAt));
  };
  /** The film's PDF for the chosen jobs: every transfer of every piece, labelled (one per name-list row, per size line). */
  async function buildFilm(chosen) {
    const pieces = [];
    for (const it of chosen) {
      // Name lists: one transfer per row, each with that row's name (background + the row's picture).
      const design = it.merge && store.getDesign(it.designId);
      if (design && design.merge) {
        const lays = await merge.layers(design, (n) => fs.readFileSync(store.designFile(design.id, n)), { keepAlpha: true });
        const list = readMergeList(design);
        for (const lay of lays) {
          const sd = lay.side;
          for (let r = 0; r < design.merge.count; r++) {
            let png = lay.base;
            if (lay.overlays && lay.overlays[r]) {
              // The row's picture goes in its box (print pixels), as in the name-list PDF.
              const bx = lay.box;
              const name = await sharp()(lay.overlays[r]).resize(Math.max(1, Math.round(bx.w)), Math.max(1, Math.round(bx.h)), { fit: 'fill' }).png().toBuffer();
              png = await sharp()(lay.base, { limitInputPixels: 130e6 }).composite([{ input: name, left: Math.round(bx.x), top: Math.round(bx.y) }]).png().toBuffer();
            }
            // Film labels use a Latin font: Latin text only, plus the row's size so each name goes on the right garment.
            const row = (list && list.rows[r]) || [];
            const vc = design.merge.variantCols || {};
            const size = vc.size >= 0 ? row[vc.size] : pickEn(it.size.label);
            const who = [row.filter((v, k) => v && k !== vc.size && k !== vc.color).slice(0, 2).join(' / ').replace(/[^\x20-\x7e]+/g, '').trim(), size && `size ${String(size).replace(/[^\x20-\x7e]+/g, '')}`].filter(Boolean).join(' · ');
            pieces.push({
              png,
              widthIn: sd.widthIn + 2 * (sd.bleedIn || 0),
              heightIn: sd.heightIn + 2 * (sd.bleedIn || 0),
              label: `${it.orderNumber} #${it.position} · ${pickEn(it.productName)} · ${pickEn(sd.name)} · ${r + 1}/${design.merge.count}${who ? ` ${who}` : ''}`.slice(0, 120),
            });
          }
        }
        continue;
      }
      // One transfer per piece: an item of several sizes / colours gets one per piece, labelled with its size.
      const lines = Array.isArray(it.quantities) && it.quantities.length ? it.quantities.map((l) => ({ label: [pickEn(l.color && l.color.name), pickEn(l.size.label)].filter(Boolean).join(' '), qty: l.qty })) : [{ label: pickEn(it.size.label), qty: 1 }];
      for (const sd of it.sides) {
        if (sd.process === 'embroidery') continue; // stitched, not printed
        const png = fs.readFileSync(store.designFile(it.designId, `${sd.id}-print.png`));
        for (const line of lines) {
          for (let k = 0; k < line.qty; k++) {
            pieces.push({
              png,
              widthIn: sd.widthIn + 2 * (sd.bleedIn || 0),
              heightIn: sd.heightIn + 2 * (sd.bleedIn || 0),
              label: `${it.orderNumber} #${it.position} · ${pickEn(it.productName)} · ${pickEn(sd.name)} · ${line.label}`,
            });
          }
        }
      }
    }
    return printfiles.filmPdf(pieces, { title: 'DTF film' });
  }
  app.get('/api/admin/dtf-items', requireAdmin, (req, res) => {
    const items = dtfOpen();
    // The places the film can go to (#240): each printer or workshop with the products it makes DTF for (from each
    // product's «المطابع والورش»), and how it can be reached.
    printersOnce();
    const lists = store.db.productPrinters || {};
    const houseList = houses().filter((h) => !h.gone).map((h) => ({
      id: h.id, name: h.name, whatsapp: Boolean(dispatch.whatsappDigits(h.whatsapp)), email: Boolean(h.email), prefer: h.prefer || null,
      dtfFor: Object.keys(lists).filter((pid) => (lists[pid] || []).some((x) => x.houseId === h.id && (x.kinds || []).includes('dtf'))),
    }));
    res.json({ items, rollWidthIn: 22, houses: houseList });
  });
  app.post('/api/admin/dtf-film', requireAdmin, express.json(), async (req, res, next) => {
    let filmHeld = [];
    try {
      const ids = Array.isArray(req.body && req.body.itemIds) ? req.body.itemIds : [];
      const chosen = dtfOpen().filter((i) => ids.includes(i.id));
      if (!chosen.length) throw new HttpError(400, 'itemNotFound');
      // Only what the customer approved goes on a film: not a job whose corrected file is being saved, nor one whose
      // files are no longer the approved ones. QA 25 Nov.
      for (const it of chosen) {
        if (replacingItems.has(it.id) || filmMaking.has(it.id)) throw new HttpError(409, replacingItems.has(it.id) ? 'fileBeingReplaced' : 'filmBeingMade');
        const f = store.findItem(it.id);
        const dz = f && store.getDesign(f.item.designId);
        if (!f || !dz || !approvedFilesMatch(f.item, dz)) throw new HttpError(409, 'notApproved');
      }
      // (While the film is made, its jobs can't be sent back to Review: one sent back meanwhile stayed on it. QA 25 Nov.)
      for (const it of chosen) filmMaking.add(it.id);
      filmHeld = chosen.map((it) => it.id);
      const film = await buildFilm(chosen);
      // («شوف الفيلم PDF» before sending, #240: the file only, no number given out and nothing marked.)
      if (req.body && req.body.preview === true) {
        res.set('X-Film-Length-In', film.lengthIn.toFixed(2));
        res.set('Access-Control-Expose-Headers', 'X-Film-Length-In');
        return res.type('pdf').attachment('dtf-film-preview.pdf').send(film.pdf);
      }
      const at = new Date().toISOString();
      // Number the film under the lock, so two copies never hand out the same number.
      const batchId = store.mutate((db) => {
        // A job that left the queue meanwhile (sent back, printed elsewhere, on this copy or another: checked with the
        // latest data, QA 26 Nov): the film isn't given out.
        for (const it of chosen) {
          const f = store.findItem(it.id);
          if (!f || !['queued', 'printing'].includes(f.item.status)) throw new HttpError(409, 'filmItemChanged');
        }
        const id = `F${(db.nextFilmNumber = (db.nextFilmNumber || 0) + 1)}`;
        for (const it of chosen) {
          const found = store.findItem(it.id);
          // (Still waiting to print or on the press: one sent back to Review meanwhile isn't marked as on this film.)
          if (found && ['queued', 'printing'].includes(found.item.status)) found.item.filmBatch = { id, at };
        }
        return id;
      });
      res.set('X-Film-Length-In', film.lengthIn.toFixed(2));
      res.set('X-Film-Batch', batchId);
      res.set('Access-Control-Expose-Headers', 'X-Film-Length-In, X-Film-Batch');
      res.type('pdf').attachment(`dtf-film-${batchId}.pdf`).send(film.pdf);
    } catch (e) {
      next(e);
    } finally {
      for (const id of filmHeld) filmMaking.delete(id);
    }
  });

  // ---------- Static site ----------
  app.use('/fonts', express.static(path.join(__dirname, '..', 'public', 'fonts'), { maxAge: '30d', immutable: true }));
  // The installed app's worker (public/sw.js): always checked for a newer copy, and with a policy a worker can run
  // under (the files' own one is sandboxed, which a service worker can't be). It only fetches from this shop.
  const swFile = path.join(__dirname, '..', 'public', 'sw.js');
  app.get('/sw.js', (req, res) => {
    res.set({ 'Cache-Control': 'no-cache', 'Content-Security-Policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'" });
    res.type('application/javascript').send(fs.readFileSync(swFile));
  });
  // ---------- The phone apps (branch mobile-apps, folder mobile/): what Google, Apple and the apps read here ----------
  // (Open while the shop is private, see src/preview.js. Owner's OK, 26 Nov.)
  const APP_ID = 'me.ebda3.app';
  // Android: order, proof and share links tapped in WhatsApp open in the app. The signing keys' fingerprints come from
  // APP_ANDROID_SHA256 (comma-separated, "AA:BB:…"); until it is set, not found.
  app.get('/.well-known/assetlinks.json', (req, res) => {
    const prints = String(process.env.APP_ANDROID_SHA256 || '').split(',').map((x) => x.trim().toUpperCase()).filter((x) => /^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(x));
    if (!prints.length) throw new HttpError(404, 'notFound');
    res.set('Cache-Control', 'public, max-age=3600');
    res.json([{ relation: ['delegate_permission/common.handle_all_urls'], target: { namespace: 'android_app', package_name: APP_ID, sha256_cert_fingerprints: [...new Set(prints)] } }]);
  });
  // iPhone: the same (universal links), for the Apple team in APP_APPLE_TEAM_ID; the dashboard, the API, sign-in and
  // files stay in the browser. Until it is set, not found.
  app.get('/.well-known/apple-app-site-association', (req, res) => {
    const team = String(process.env.APP_APPLE_TEAM_ID || '').trim().toUpperCase();
    if (!/^[A-Z0-9]{10}$/.test(team)) throw new HttpError(404, 'notFound');
    const components = [...['/admin*', '/api/*', '/auth/*', '/files/*', '/dl/*'].map((x) => ({ '/': x, exclude: true })), { '/': '/*' }];
    res.set('Cache-Control', 'public, max-age=3600');
    res.type('application/json').send(JSON.stringify({ applinks: { details: [{ appIDs: [`${team}.${APP_ID}`], components }] } }));
  });
  // The apps' settings, so the shop can ask for an update or switch an app feature on without a new app version:
  // the defaults here, with what DATA_DIR/app-config.json says on top (every field optional; anything else ignored).
  const APP_CONFIG_FILE = path.join(dataDir, 'app-config.json');
  const appBuild = (v, fallback) => (Number.isInteger(v) && v >= 0 && v <= 99999999 ? v : fallback);
  const appUrl = (v) => (typeof v === 'string' && /^https:\/\/[^\s"<>]{4,300}$/.test(v) ? v : null);
  function appConfig() {
    let own = {};
    try { own = JSON.parse(fs.readFileSync(APP_CONFIG_FILE, 'utf8')) || {}; } catch (e) { /* none yet, or unreadable: the defaults */ }
    const side = (k, store) => {
      const o = own[k] && typeof own[k] === 'object' ? own[k] : {};
      const url = appUrl(o.storeUrl) || store;
      // (The latest build is never below the oldest one allowed: the apps would be sent to update to a build the store
      // doesn't have. QA 26 Nov.)
      const minBuild = appBuild(o.minBuild, 10000);
      return { minBuild, latestBuild: Math.max(minBuild, appBuild(o.latestBuild, 10000)), ...(url ? { storeUrl: url } : {}) };
    };
    const msg = own.message && typeof own.message === 'object' ? own.message : null;
    const text = (v) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 300) : '');
    const f = own.features && typeof own.features === 'object' ? own.features : {};
    const social = f.socialLogin && typeof f.socialLogin === 'object' ? f.socialLogin : {};
    const hosts = Array.isArray(own.inAppHosts) ? own.inAppHosts.map((h) => String(h).toLowerCase().trim()).filter((h) => /^(?=.{3,100}$)[a-z0-9-]+(?:\.[a-z0-9-]+)+$/.test(h)).slice(0, 10) : [];
    return {
      android: side('android', `https://play.google.com/store/apps/details?id=${APP_ID}`),
      ios: side('ios', appUrl(process.env.APP_IOS_STORE_URL)),
      ...(msg && (text(msg.ar) || text(msg.en)) ? { message: { ar: text(msg.ar) || text(msg.en), en: text(msg.en) || text(msg.ar) } } : {}),
      features: { push: f.push === true, socialLogin: { android: social.android === true, ios: social.ios === true } },
      inAppHosts: hosts,
    };
  }
  app.get('/app/config.json', (req, res) => {
    res.set('Cache-Control', 'no-cache');
    res.json(appConfig());
  });
  // The manifest: checked again too (a changed name or icon reaches installed apps), read as a web manifest.
  app.get('/site.webmanifest', (req, res, next) => {
    res.set('Cache-Control', 'no-cache');
    res.type('application/manifest+json');
    next();
  });
  // Pages are served with every script and stylesheet URL stamped with a
  // version (a hash of the site's files), so after a deploy no browser or CDN
  // cache can mix old and new code. Pages themselves are never cached.
  const publicDir = path.join(__dirname, '..', 'public');
  const assetVersion = siteVersion(publicDir);
  const pages = new Map();
  // The shop's pages, listed once: an address that isn't one of them is never looked up or kept (any made-up
  // address used to be remembered, so endless made-up addresses could fill the server's memory; QA 25 Nov).
  const pageNames = new Set(fs.readdirSync(publicDir).filter((f) => f.endsWith('.html')).map((f) => f.slice(0, -5)));
  const pageFor = (name) => {
    if (!pageNames.has(name)) return null;
    if (!pages.has(name)) {
      const file = path.join(publicDir, name + '.html');
      const html = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
      if (!html) return null;
      pages.set(name, html && html.replace(/((?:src|href)=")(\/(?:js|css|vendor|fonts)\/[^"?#]+\.(?:js|css))"/g, `$1$2?v=${assetVersion}"`));
      if (html) pageCsp.set(name, security.pageCsp(html, { captcha: Boolean(captcha) && CAPTCHA_PAGES.has(name) }));
    }
    return pages.get(name);
  };
  const pageCsp = new Map();
  // Pages with a CAPTCHA widget may load Cloudflare's script and frame. (The editor too: a guest's share link and live
  // view need the check; without it here the page refused Cloudflare's script and said the check "couldn't load".
  // Owner, 29 Nov.)
  const CAPTCHA_PAGES = new Set(['cart', 'account', 'editor']);
  const sendPage = (res, name, html) => {
    res.set('Cache-Control', 'no-cache');
    // (The page policy with the marketing tools that are on: unchanged while Google Analytics is off.)
    res.set('Content-Security-Policy', marketing.csp(pageCsp.get(name)));
    res.type('html').send(html);
  };
  // ---------- Link previews (WhatsApp, Facebook) ----------
  // A shared design, a product, a ready design or a kids book previews as itself (its name and picture), not as
  // the shop's general card: the page's own og:/twitter: tags are replaced (QA 25 Nov).
  const escAttr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  function withPreview(html, { title, description, image, url }) {
    const tags = [
      `<meta property="og:title" content="${escAttr(title)}">`,
      `<meta property="og:description" content="${escAttr(description)}">`,
      `<meta property="og:image" content="${escAttr(image)}">`,
      `<meta property="og:url" content="${escAttr(url)}">`,
      '<meta property="og:type" content="website">',
      '<meta name="twitter:card" content="summary_large_image">',
    ].join('\n  ');
    // (Functions, not strings, as replacements: a name with "$'" or "$&" stays as typed, QA 25 Nov.)
    return html
      .replace(/[ \t]*<meta (?:property="og:[^"]*"|name="twitter:[^"]*")[^>]*>\n?/g, '')
      .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escAttr(title)}</title>`)
      .replace('</head>', () => `  ${tags}\n</head>`);
  }
  const both = (t) => (t && typeof t === 'object' ? [t.ar, t.en].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' · ') : String(t || ''));
  /** The preview of /product, /design or /book for its id, or null (the general card). */
  function previewFor(name, req) {
    const origin = linkBase(req);
    const thumb = (productId, colorId) => {
      const p = getProduct(productId);
      const c = p && (p.colors.find((x) => x.id === colorId) || p.colors[0]);
      return c ? `${origin}/api/thumbs/${p.id}/${c.id}.webp` : `${origin}/img/og-ebda3.png`;
    };
    if (name === 'product') {
      const p = getProduct(String(req.query.id || ''));
      if (!p || !catalog.visible(p)) return null;
      return { title: `${both(p.name)} · إبداع`, description: both(p.description), image: thumb(p.id), url: `${origin}/product?id=${encodeURIComponent(p.id)}` };
    }
    if (name === 'design') {
      const d = library.shown(String(req.query.id || ''));
      if (!d || licensed.isDraft(d)) return null; // (a draft licensed design: never in a link preview)
      // A picture of the design itself when the shop has one; else the shop's card (never a blank product, which
      // would look like the design is missing, QA 25 Nov).
      // (The shop's own picture designs: their artwork, a PNG or JPG in the shop's files. Shown only as the logo
      // before. Tester 1, 26 Nov.)
      const art = d.kind === 'template' && (d.items || []).find((i) => i && i.kind === 'image' && /^\/img\/art\/[\w/-]+\.(png|jpe?g|webp)$/i.test(i.src || '')
        && fs.existsSync(path.join(publicDir, i.src)));
      const image = d.uploaded ? `${origin}/library-art/${d.id}/web.png` : d.kind === 'objects' && fs.existsSync(library.previewPath(d.id)) ? `${origin}/api/library/${d.id}/preview.png`
        // (Its 1200 px copy, as the product pages' pictures: the original artwork is up to 2.4 MB, and WhatsApp drops
        // preview pictures much over 300 KB. Tester 1, 26 Nov.)
        : art ? `${origin}${art.src.replace(/^\/img\/art\//, '/img-w/1200/art/')}` : `${origin}/img/og-ebda3.png`;
      return { title: `${both(d.name)} · إبداع`, description: 'تصميم جاهز تطبعه على منتجك، أو تعدّله على ذوقك · A ready design to print as it is, or make it yours', image, url: `${origin}/design?id=${encodeURIComponent(d.id)}` };
    }
    if (name === 'book') {
      const b = bookFor(String(req.query.b || ''));
      if (!b) return null;
      // The title's {name} is the child's: "Your child" until it's theirs.
      const named = (t) => (t && typeof t === 'object' ? { ar: String(t.ar || '').replace(/\{name\}/g, 'طفلك'), en: String(t.en || '').replace(/\{name\}('s)?/g, (m, s) => (s ? 'Your child\'s' : 'Your child')) } : t);
      return { title: `${both(named(b.title))} · إبداع`, description: both(named(b.blurb)), image: `${origin}/api/books/${b.id}/sample/0.jpg`, url: `${origin}/book?b=${encodeURIComponent(b.id)}` };
    }
    return null;
  }
  // Short share links: the share page with the shared design as its preview.
  app.get('/s/:id', (req, res, next) => {
    const sh = readShare(req.params.id);
    const html = pageFor('share');
    if (!html) return next();
    // An old or wrong link: the share page itself says the design wasn't found.
    if (!sh) return sendPage(res.status(404), 'share', html);
    const product = getProduct(sh.productId);
    // The shop's own address (never whatever Host header the request came with).
    const origin = linkBase(req);
    sendPage(res, 'share', withPreview(html, {
      title: `${product ? both(product.name) : 'تصميم · Design'} · إبداع`,
      description: 'شوف تصميمي وقولي رأيك · What do you think of my design?',
      image: `${origin}/api/shares/${sh.id}/preview/${sh.sides[0].id}.png`,
      url: `${origin}/s/${sh.id}`,
    }));
  });
  app.get(/^\/(?:([a-z0-9-]+)(?:\.html)?)?$/, (req, res, next) => {
    const name = req.params[0] || 'index';
    const html = pageFor(name);
    if (!html) return next();
    const preview = (name === 'product' || name === 'design' || name === 'book') && previewFor(name, req);
    sendPage(res, name, preview ? withPreview(html, preview) : html);
  });
  app.use(express.static(publicDir, {
    extensions: ['html'],
    setHeaders(res, file) {
      if (/\.(js|css)$/.test(file)) {
        // Versioned URLs never change; unversioned ones (ES module imports) revalidate.
        res.set('Cache-Control', res.req.query.v ? 'public, max-age=31536000, immutable' : 'no-cache');
      } else if (/[\\/]mockups[\\/]/.test(file)) {
        // The photo and its mask must arrive exactly as stored (no CDN resizing or recompression).
        res.set('Cache-Control', 'public, max-age=3600, no-transform');
      } else if (/[\\/]img[\\/]art[\\/]/.test(file) || /[\\/]img[\\/]og-ebda3\.png$/.test(file)) {
        // The ready designs' artwork goes into print files exactly as stored: the hosting's CDN shrank pictures
        // for phones (a 3598 px design arrived 800 px wide, 68 DPI on a T-shirt, and printed blurred: owner, 26 Nov).
        // (The link-preview picture too: public, so the live site can be checked from outside.)
        res.set('Cache-Control', 'public, max-age=3600, no-transform');
      }
    },
  }));

  app.use('/api', (req, res) => res.status(404).json({ error: format('notFound', {}, langOf(req)) }));
  // Any other unknown address: the shop's own "page not found" page.
  function notFound(req, res, next) {
    // (While private, a stranger asking for a missing file gets "Opening soon", not the shop's own 404.)
    if (previewOn() && !previewWho(req)) return previewClosed(req, res);
    const html = (req.method === 'GET' || req.method === 'HEAD') && req.accepts('html') && pageFor('404');
    if (!html) return next();
    sendPage(res.status(404), '404', html);
  }
  app.use(notFound);

  // ---------- Housekeeping ----------
  const BOOK_CANCELLED_DAYS = 7;
  // Unordered designs (abandoned carts) and old share links are removed so
  // the disk cannot fill up. Ordered designs are kept.
  const runCleanup = () => {
    try {
      // Design uploads (admin) left unpublished for 14 days.
      try {
        const oldBatch = Date.now() - 14 * 864e5;
        for (const f of fs.readdirSync(path.join(dataDir, 'library', 'uploads'))) {
          const dir = path.join(dataDir, 'library', 'uploads', f);
          if (!/^[0-9a-f]{20}$/.test(f)) continue;
          if (fs.statSync(dir).mtimeMs < oldBatch) { fs.rmSync(dir, { recursive: true, force: true }); continue; }
          // An upload stopped half way (nothing sent for a day) goes too.
          let open = false;
          try { open = JSON.parse(fs.readFileSync(path.join(dir, 'batch.json'), 'utf8')).status === 'uploading'; } catch (e) { open = false; }
          if (open && fs.statSync(path.join(dir, 'upload.zip')).mtimeMs < Date.now() - 864e5) fs.rmSync(dir, { recursive: true, force: true });
        }
      } catch (e) { /* none yet */ }
      // Uploaded booklet PDFs not used within 45 days (designs keep their own copy).
      try {
        const old = Date.now() - 45 * 864e5;
        for (const f of fs.readdirSync(pdfUploadsDir)) {
          const file = path.join(pdfUploadsDir, f);
          if (fs.statSync(file).mtimeMs < old) fs.rmSync(file, { force: true });
        }
      } catch (e) { /* no uploads yet */ }
      // Children's photos in books: removed 30 days after the book was shipped, and 7 days after its order was
      // cancelled (by hand, or by itself when it wasn't paid in time). A cancelled order kept the photo for ever: it
      // is "ordered", so the clean-up of designs never ordered skipped it, and it never ships (QA #100). The parent
      // is promised: 30 days after shipping, or 7 days if not ordered.
      const monthAgo = Date.now() - 30 * 864e5;
      const weekAgo = Date.now() - BOOK_CANCELLED_DAYS * 864e5;
      const due = store.mutate((db) => {
        const ids = [];
        for (const order of db.orders) {
          const cancelledAt = order.cancelled ? Date.parse(order.cancelled.at) : NaN;
          for (const item of order.items) {
            if (item.kind !== 'book') continue;
            const design = db.designs[item.designId];
            if (!design || design.photoRemoved) continue;
            const shipped = item.status === 'shipped' ? (item.history || []).find((h) => h.status === 'shipped') : null;
            const old = shipped ? Date.parse(shipped.at) <= monthAgo : cancelledAt <= weekAgo;
            if (!old) continue;
            design.photoRemoved = true;
            ids.push(design.id);
          }
        }
        return ids;
      });
      // Everything made from the photo goes: the photo, the drawn face, the redrawn pages, the cover and the PDFs.
      for (const id of due) {
        let files = [];
        try { files = fs.readdirSync(store.designDir(id)); } catch (e) { files = []; }
        for (const f of files) {
          if (/^(face.*|redraw-\d+\.jpg|book-.*\.(pdf|png))$/.test(f)) fs.rmSync(store.designFile(id, f), { force: true });
        }
      }
      if (due.length) console.log(`[cleanup] removed the child's photo from ${due.length} shipped or cancelled book(s)`);
      // Bill photos read and never saved as a bill: removed after 7 days (one waiting for Management's approval stays).
      try {
        const waiting = new Set((store.db.approvals || []).filter((a) => ['pending', 'applying', 'failed'].includes(a.status) && a.body && a.body.readId).map((a) => a.body.readId));
        const oldReads = Object.entries(store.db.billReads || {}).filter(([id, r]) => !r.billId && !waiting.has(id) && Date.parse(r.at) < Date.now() - 7 * 864e5).map(([id]) => id);
        if (oldReads.length) {
          store.mutate((db) => { for (const id of oldReads) delete db.billReads[id]; });
          for (const id of oldReads) if (/^[0-9a-f]{24}$/.test(id)) fs.rmSync(path.join(dataDir, 'bill-photos', id), { recursive: true, force: true });
        }
      } catch (e) { console.warn('[cleanup] bill photos', e.message); }
      const goneViews = views.cleanup();
      if (goneViews) console.log(`[cleanup] removed ${goneViews} view-only link(s) not updated for 60 days`);
      return security.cleanup({ store, sharesDir });
    } catch (e) {
      console.error('[cleanup]', e.message);
      return null;
    }
  };
  app.locals.cleanup = runCleanup;
  app.locals.remindUnpaid = remindUnpaid;
  app.locals.auth = auth;
  app.locals.store = store;
  if (cleanupEvery) {
    setTimeout(runCleanup, 60e3).unref();
    setInterval(runCleanup, cleanupEvery).unref();
  }

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    // c7: the answer has started (a download, a streamed PDF): Express's own handler closes the connection, as its docs
    // say a custom handler must leave it to; writing a second answer here threw and left the download hanging.
    if (res.headersSent) {
      console.error(err);
      return next(err);
    }
    const lang = langOf(req);
    // A field sent as an object where text belongs ({"login": {"toString": 1}}) can't be turned into text: the request
    // is wrong, not the server (QA 26 Nov: a 500 from sign-in, password reset, the cart quote, shares, name lists...).
    if (err instanceof TypeError && /Cannot convert object to primitive value/.test(err.message || '')) err = Object.assign(new HttpError(400, 'badRequest'), { cause: err });
    // c7: only a real HTTP error code (400-599) is answered with; anything else (a library's own "status", a code
    // outside HTTP) is a server error. Express 5's res.status() throws on a code outside 100-999 (Migrating to Express 5).
    const given = Number(err.status || err.statusCode);
    const status = Number.isInteger(given) && given >= 400 && given <= 599 ? given : 500;
    if (status >= 500) console.error(err);
    let key = err.key;
    // Errors without a message of ours (bad JSON, a missing file...): a translated general message,
    // never the raw text (it can hold server paths).
    if (!key) key = err.type === 'entity.too.large' ? 'uploadTooLarge' : status >= 500 ? 'serverError' : status === 404 ? 'notFound' : status === 429 ? 'tooFast' : 'badRequest';
    const message = format(key, err.params || {}, lang);
    // The field the admin's product screen should point at (admin → Products).
    const field = err.params && typeof err.params.field === 'string' && err.params.field ? { field: err.params.field } : {};
    // (An approved change run again: both languages of the reason, so the owner and the person each read their own.)
    // (A product field by its name in each language, not its code.)
    const named = (l) => {
      const f = err.params && typeof err.params.field === 'string' && OWNER_FIELD_NAMES[err.params.field];
      return f ? { ...err.params, field: f[l] } : err.params || {};
    };
    const both = req.adminWho && req.adminWho.approvalId ? { errorText: { en: format(key, named('en'), 'en'), ar: format(key, named('ar'), 'ar') } } : {};
    // (What the page needs to go on, e.g. the saved designs to pick one from when the list is full: #127.)
    const extra = err instanceof HttpError && err.extra && typeof err.extra === 'object' ? err.extra : {};
    // (#362: how many minutes to wait, so a page can say "add them again in 3 minutes" next to the files it could not add.)
    const wait = status === 429 && err.params && Number(err.params.min) > 0 ? { waitMin: Number(err.params.min) } : {};
    res.status(status).json({ ...extra, error: message, code: key || undefined, ...field, ...both, ...wait });
  });

  return app;
}

module.exports = { createApp, ITEM_STATUSES, offsetCm };
