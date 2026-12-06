'use strict';

/**
 * A job's work plan (Management's design and answers, 30 Nov 2026): one item made by several printers and workshops.
 *
 *  - Parts («دفعات»): the item's quantity split any way, by size and colour lines or plain numbers (200 → 120 + 80),
 *    each part going to its own printer or workshop.
 *  - Steps («مراحل»): done in order, each by a printer or workshop, the pieces coming back to us and checked between
 *    two steps at different places (e.g. DTF print on the back, then embroidery on the chest). Steps in a row at one
 *    place go together and come back once (#373). No step is made in-house.
 *  - Each part of each step is a job: its own trip (sent, agreed day, sample, steps, cost), shown on «عند المطابع
 *    والورش». The item is finished when every job of every step is back and checked.
 *
 * The plan lives on the item as { parts, steps, jobs }; an item without one is sent as a whole (item.house), as before.
 * Pure helpers (no store, no request): cleaning what the page sends, the suggestion, which job may be sent, what is left.
 */
const { METHOD_NAMES, processesOf } = require('./dispatch');

// (#340 F3, part b point 2: «تشطيبات», a step that carries finish passes only; a print step may carry passes too.)
const STEP_PROCESSES = [...Object.keys(METHOD_NAMES), 'finish'];
const isFinLayer = (id) => /^fin-/.test(String(id));
const passOfLayer = (id) => { const m = /^fin-(.+)-[a-z0-9]+$/.exec(String(id)); return m ? m[1] : null; };
const MAX_PARTS = 10;
const MAX_STEPS = 5;
const PART_IDS = 'ABCDEFGHIJ'.split('');
/** A part's name in the page's language: «أ، ب، ج…» in Arabic, A, B, C… in English. */
const AR_PARTS = 'أبجدهوزحطي'.split('');
const partName = (id, lang) => (lang === 'ar' ? AR_PARTS[PART_IDS.indexOf(id)] || id : id);

/** The item's quantity as lines (a size and colour each, or the whole when it has none): { key, size, color, qty }. */
function linesOf(item, copies) {
  if (Array.isArray(item.quantities) && item.quantities.length) return item.quantities.map((l, key) => ({ key, size: l.size || null, color: l.color || null, qty: Number(l.qty) || 0, ...(l.sku ? { sku: l.sku } : {}) }));
  return [{ key: 0, size: item.size || null, color: item.color || null, qty: Math.max(1, Number(copies) || 1) }];
}

/**
 * The plan suggested for an item: an embroidered item with printed sides too gets two steps, the print first, then the
 * embroidery (Management's example); anything else one step. One part, the whole quantity.
 */
function suggest(item, copies) {
  const sides = (item.sides || []).map((s) => s.id);
  const procs = processesOf(item);
  let steps;
  if (procs[0] === 'embroidery' && procs.length > 1) {
    const embSides = (item.sides || []).filter((s) => s.process === 'embroidery').map((s) => s.id);
    const stitched = embSides.length ? embSides : sides.slice(0, 1);
    const printed = sides.filter((id) => !stitched.includes(id));
    steps = [{ process: procs[1], sides: printed.length ? printed : sides }, { process: 'embroidery', sides: stitched }];
  } else {
    steps = [{ process: procs[0] || String(item.process || 'dtf').toLowerCase(), sides }];
  }
  steps = steps.filter((s) => STEP_PROCESSES.includes(s.process));
  if (!steps.length) steps = [{ process: 'dtf', sides }];
  return { parts: [{ lines: linesOf(item, copies).map((l) => ({ key: l.key, qty: l.qty })) }], steps };
}

const bad = (code) => Object.assign(new Error(code), { code });

/**
 * The methods a step of this item may use (#123 3.2, #369; the dashboard's stepKeysFor): its own, and the others of its
 * kind of product. Embroidery only on cloth: a mug never gets an embroidery step.
 */
const STEP_FAMILIES = [['dtf', 'dtg', 'embroidery', 'textile', 'press'], ['sublimation', 'uv'], ['engrave', 'lasercut', 'cnc', 'uv'], ['paper', 'photo', 'canvas', 'book', 'uv']];
function stepMethods(item) {
  const own = [...new Set([...processesOf(item), item.process, ...(item.sides || []).map((sd) => sd && sd.process)].filter(Boolean).map((p) => String(p).toLowerCase()))];
  const cloth = own.some((p) => ['dtf', 'dtg', 'textile', 'embroidery'].includes(p));
  const fam = STEP_FAMILIES.filter((f) => own.some((p) => f.includes(p)) && (cloth || !f.includes('embroidery'))).flat();
  const ok = new Set([...own, ...fam]);
  const list = STEP_PROCESSES.filter((k) => ok.has(k));
  return list.length ? list : STEP_PROCESSES;
}

/**
 * What the page sends, checked against the item: { parts: [{ lines: [{ key, qty }] }], steps: [{ process, sides }] }.
 * Every line's quantity is split exactly between the parts (any numbers), each part has something, steps are known
 * methods on the item's own sides. Returns { parts, steps, jobs } with fresh jobs, or throws { code }.
 */
/**
 * #340 F3 (part b point 3): a plan of an item with finishes. Every finish layer is in exactly one step; a «تشطيبات» step has finish
 * layers only, at least one; the printing is the first step (a black card has none: its first step is a «تشطيبات» one); the order of
 * work is kept: a step can't take a pass that comes before the last step's passes. Throws { code } (planPassLeft with `list`,
 * planPrintFirst, planPassOrder, planFinEmpty, planSteps).
 */
function finishRules(item, steps) {
  const layers = (item.sides || []).map((s) => s.id).filter(isFinLayer);
  if (!layers.length) {
    if (steps.some((s) => s.process === 'finish')) throw bad('planSteps');
    return;
  }
  const order = require('./finishes').PASSES;
  const at = (id) => order.indexOf(passOfLayer(id));
  const seen = new Map();
  for (const s of steps) for (const id of s.sides.filter(isFinLayer)) { if (seen.has(id)) throw bad('planSteps'); seen.set(id, s.id); }
  const left = layers.filter((id) => !seen.has(id));
  if (left.length) { const e = bad('planPassLeft'); e.params = { passes: [...new Set(left.map(passOfLayer))] }; throw e; }
  steps.forEach((s, i) => {
    const printed = s.sides.filter((id) => !isFinLayer(id));
    if (s.process === 'finish' && printed.length) throw bad('planSteps');
    if (s.process === 'finish' && !s.sides.some(isFinLayer)) throw bad('planFinEmpty');
    if (i > 0 && printed.length) throw bad('planPrintFirst');
  });
  let last = -1;
  for (const s of steps) {
    const mine = s.sides.filter(isFinLayer).map(at);
    if (!mine.length) continue;
    if (Math.min(...mine) < last) throw bad('planPassOrder');
    last = Math.max(last, ...mine);
  }
}
function cleanPlan(item, body, copies) {
  const b = body || {};
  const lines = linesOf(item, copies);
  const sides = (item.sides || []).map((s) => s.id);
  if (!Array.isArray(b.parts) || !b.parts.length || b.parts.length > MAX_PARTS) throw bad('planParts');
  if (!Array.isArray(b.steps) || !b.steps.length || b.steps.length > MAX_STEPS) throw bad('planSteps');
  const parts = b.parts.map((p, i) => {
    const got = new Map();
    for (const l of (p && Array.isArray(p.lines) ? p.lines : [])) {
      const key = Number(l && l.key);
      const qty = Number(l && l.qty);
      if (!Number.isInteger(key) || !lines.some((x) => x.key === key) || !Number.isInteger(qty) || qty < 0 || got.has(key)) throw bad('planParts');
      got.set(key, qty);
    }
    const out = lines.map((x) => ({ key: x.key, qty: got.get(x.key) || 0 }));
    if (!out.some((x) => x.qty > 0)) throw bad('planPartEmpty');
    return { id: PART_IDS[i], lines: out };
  });
  // Every line split exactly: nothing lost, nothing made twice.
  for (const l of lines) if (parts.reduce((n, p) => n + p.lines.find((x) => x.key === l.key).qty, 0) !== l.qty) throw bad('planSplit');
  const fits = stepMethods(item);
  const steps = b.steps.map((s, i) => {
    const process = String((s && s.process) || '');
    const on = [...new Set(Array.isArray(s && s.sides) ? s.sides.map(String) : [])];
    if (STEP_PROCESSES.includes(process) && !fits.includes(process)) throw bad('planStepMethod'); // (#369: said plainly)
    if (!STEP_PROCESSES.includes(process) || !on.length || on.some((id) => !sides.includes(id))) throw bad('planSteps');
    return { id: `s${i + 1}`, process, sides: on };
  });
  finishRules(item, steps);
  const jobs = [];
  for (const s of steps) for (const p of parts) jobs.push({ id: `${s.id}:${p.id}`, step: s.id, part: p.id, house: null, done: false });
  return { parts, steps, jobs };
}

const jobOf = (plan, jobId) => (plan && (plan.jobs || []).find((j) => j.id === jobId)) || null;
const stepIndex = (plan, stepId) => (plan.steps || []).findIndex((s) => s.id === stepId);
/** The job of the step before, for the same part (null for the first step). */
function before(plan, job) {
  const i = stepIndex(plan, job.step);
  return i > 0 ? jobOf(plan, `${plan.steps[i - 1].id}:${job.part}`) : null;
}
/** May this job be sent now: not done, not out, and the step before (same part) back and checked. */
function canSend(plan, job) {
  if (!job || job.done || (job.house && (job.house.state === 'away' || job.house.state === 'back'))) return false;
  const prev = before(plan, job);
  return !prev || prev.done;
}
/**
 * #373 (Management, 6 Dec 2026): steps in a row at one printer or workshop go together and come back once. The jobs that
 * may go with this one: the next steps of the same part, in order, each not done and not out (up to the first that isn't).
 */
function nextSteps(plan, job) {
  const out = [];
  if (!plan || !job) return out;
  for (let i = stepIndex(plan, job.step) + 1; i > 0 && i < plan.steps.length; i += 1) {
    const j = jobOf(plan, `${plan.steps[i].id}:${job.part}`);
    if (!j || j.done || j.house) break;
    out.push(j);
  }
  return out;
}
/** The job this one went out with (its trip lists it in `withJobs`), or null. */
const ridesWith = (plan, job) => ((plan && plan.jobs) || []).find((j) => j.house && Array.isArray(j.house.withJobs) && j.house.withJobs.includes(job.id)) || null;
/** Started: something was sent or checked; the plan is then kept as it is. */
const started = (plan) => Boolean(plan && (plan.jobs || []).some((j) => j.done || j.house || (j.trips || []).length || (j.redos || []).length));
/** Every job of every step back and checked: the item is finished. */
const allDone = (plan) => Boolean(plan && (plan.jobs || []).length && plan.jobs.every((j) => j.done));
/** A part's pieces, and its lines with their sizes and colours as the item has them. */
function partLines(item, plan, partId, copies) {
  const part = (plan.parts || []).find((p) => p.id === partId);
  const lines = linesOf(item, copies);
  return part ? part.lines.filter((l) => l.qty > 0).map((l) => { const x = lines.find((y) => y.key === l.key) || {}; return { size: x.size, color: x.color, qty: l.qty, ...(x.sku ? { sku: x.sku } : {}) }; }) : [];
}
const partPieces = (item, plan, partId, copies) => partLines(item, plan, partId, copies).reduce((n, l) => n + l.qty, 0);
/**
 * A names-list item split into parts (#119, Management 1 Dec): each part has its own names, in the list's order, part A
 * the first ones, part B the next. The rows as { from, to } (from included, to not; 0 = the list's first row), or null
 * when the item isn't split (the whole list) or the part is unknown.
 */
function partRows(plan, partId) {
  if (!plan || !Array.isArray(plan.parts) || plan.parts.length < 2) return null;
  let from = 0;
  for (const p of plan.parts) {
    const n = (p.lines || []).reduce((m, l) => m + (Number(l.qty) || 0), 0);
    if (p.id === partId) return n > 0 ? { from, to: from + n } : null;
    from += n;
  }
  return null;
}

module.exports = { partName, STEP_PROCESSES, stepMethods, MAX_PARTS, MAX_STEPS, linesOf, suggest, cleanPlan, jobOf, before, canSend, nextSteps, ridesWith, started, allDone, partLines, partPieces, partRows, stepIndex };
