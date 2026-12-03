'use strict';

/**
 * No printing in house (Management, 3 Dec 2026, #240): every made item is made at a printer or workshop. It is «being
 * made» (printing) from the day it is sent and done (printed) only once it is back and checked. Tests that used to press
 * «ابدأ» / «خلص» use these steps instead, as the team does: send it to a printer (WhatsApp, so nothing is mailed), mark it
 * «استلمناها», then «سليمة ✓».
 *
 * `call(url, method, body)` is the test file's own admin request; it may answer a fetch Response, { status, json }, or
 * (a helper that checks the answer is OK itself, as the browser tests' `asOwner`) the answer's JSON. Nothing here asks
 * for something that is refused, so such a helper never throws on a step.
 */
const houses = new WeakMap();

async function answer(r) {
  if (r && typeof r.json === 'function') {
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
    return { status: r.status, json, text };
  }
  if (r && typeof r.status === 'number' && ('json' in r || 'text' in r)) return { status: r.status, json: r.json, text: r.text || JSON.stringify(r.json) };
  // (A helper that checked the answer was OK and gives its JSON.)
  return { status: 200, json: r, text: JSON.stringify(r) };
}

async function houseFor(call) {
  if (houses.has(call)) return houses.get(call);
  const r = await answer(await call('/api/admin/houses', 'POST', { name: 'مطبعة التجربة', whatsapp: '01112223344' }));
  if (r.status >= 300 || !r.json || !r.json.id) throw new Error(`test printer not added: ${r.status} ${r.text}`);
  houses.set(call, r.json);
  return r.json;
}

/** The day agreed with the printer: a few days on (a job still to be made is sent with one, today or later). */
const dueDay = () => new Date(Date.now() + 3 * 864e5).toISOString().slice(0, 10);

/**
 * Sent to the test printer (or `opts.houseId`, a printer or workshop of the test's own; `opts.formats`, other files):
 * the item is «being made» (printing).
 */
async function sendOut(call, itemId, opts = {}) {
  const houseId = opts.houseId || (await houseFor(call)).id;
  const r = await answer(await call(`/api/admin/items/${encodeURIComponent(itemId)}/send`, 'POST', { houseId, channel: 'whatsapp', formats: opts.formats || ['png'], due: dueDay() }));
  if (r.status !== 200) throw new Error(`not sent: ${r.status} ${r.text}`);
  return r.json;
}

/** Where the item is now, as «الإنتاج» shows it: its trip's state ('away', 'back') or null (not sent). */
async function stateOf(call, itemId) {
  const q = await answer(await call('/api/admin/queue', 'GET'));
  const it = Object.values(q.json || {}).filter(Array.isArray).flat().find((x) => x && x.id === itemId);
  return (it && it.house && it.house.state) || null;
}

/** Back from the printer (sent first when it wasn't): waiting to be checked. */
async function bringBack(call, itemId, opts = {}) {
  const state = await stateOf(call, itemId);
  if (state === 'back') return null;
  if (state !== 'away') await sendOut(call, itemId, opts);
  const r = await answer(await call(`/api/admin/items/${encodeURIComponent(itemId)}/house-back`, 'POST', {}));
  if (r.status !== 200) throw new Error(`not back: ${r.status} ${r.text}`);
  return r.json;
}

/** Made outside and checked good: sent, back, «سليمة ✓» (printed). Answers the PATCH's answer. */
async function madeOutside(call, itemId, opts = {}) {
  await bringBack(call, itemId, opts);
  return answer(await call(`/api/admin/items/${encodeURIComponent(itemId)}`, 'PATCH', { status: 'printed' }));
}

module.exports = { houseFor, sendOut, bringBack, madeOutside, answer };
