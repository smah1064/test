'use strict';

/**
 * No printing in house (Management, 3 Dec 2026, #240): every made item is made at a printer or workshop. It is «being
 * made» (printing) from the day it is sent and done (printed) only once it is back and checked. Tests that used to press
 * «ابدأ» / «خلص» use these steps instead, as the team does: send it to a printer (WhatsApp, so nothing is mailed), mark it
 * «استلمناها», then «سليمة ✓».
 *
 * `call(url, method, body)` is the test file's own admin request; it may answer a fetch Response or { status, json }.
 */
const houses = new WeakMap();

async function answer(r) {
  if (r && typeof r.json === 'function') {
    const text = await r.text();
    let json = null;
    try { json = JSON.parse(text); } catch (e) { /* not JSON */ }
    return { status: r.status, json, text };
  }
  return { status: r.status, json: r.json, text: r.text || JSON.stringify(r.json) };
}

async function houseFor(call) {
  if (houses.has(call)) return houses.get(call);
  const r = await answer(await call('/api/admin/houses', 'POST', { name: 'مطبعة التجربة', whatsapp: '01112223344' }));
  if (r.status !== 201) throw new Error(`test printer not added: ${r.status} ${r.text}`);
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

/** Back from the printer (sent first when it wasn't): waiting to be checked. */
async function bringBack(call, itemId, opts = {}) {
  const r = await answer(await call(`/api/admin/items/${encodeURIComponent(itemId)}/house-back`, 'POST', {}));
  if (r.status === 200) return r.json;
  await sendOut(call, itemId, opts);
  const again = await answer(await call(`/api/admin/items/${encodeURIComponent(itemId)}/house-back`, 'POST', {}));
  if (again.status !== 200) throw new Error(`not back: ${again.status} ${again.text}`);
  return again.json;
}

/** Made outside and checked good: sent, back, «سليمة ✓» (printed). Answers the PATCH's answer. */
async function madeOutside(call, itemId, opts = {}) {
  await bringBack(call, itemId, opts);
  return answer(await call(`/api/admin/items/${encodeURIComponent(itemId)}`, 'PATCH', { status: 'printed' }));
}

module.exports = { houseFor, sendOut, bringBack, madeOutside, answer };
