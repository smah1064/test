'use strict';

// The owner's rule of 5 Dec 2026 (#339, docs/finishes/plan.md): no finishes on business cards ("None of the three") and none
// on folded cards ("Remove"); only letterheads and folders will take them, once the UI/UX account's pictures (#340) are
// approved. Raised gloss was built on business and folded cards (#306), so they are now TEST-ONLY products
// (public/js/gloss-rules.js TEST_PRODUCTS): the gloss tests keep running on them (the owner's answer the same day, in the
// «editor» chat: "Keep, test-only product"), but a customer can never get gloss on them, even with the switch on.
//
// This file checks the customers' side: switched on the way the shop does it (RAISED_GLOSS=on; the shop's server.js never
// passes `raisedGloss: true`), business and folded cards get no gloss option and a gloss choice is refused. It runs in a file
// of its own because the rules module is one per process: once a test app (`raisedGloss: true`) has turned the test
// products on, they stay on in that process. The LAST test here makes a test app and checks it does get them.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const rules = require('../public/js/gloss-rules');
const { createApp } = require('../src/app');

const open = [{ max: 1e6, ms: 1000 }];
async function start(extra) {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-finishes339-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', cleanupEvery: 0, requireApproval: false, limits: { designs: open, orders: open }, ...extra });
  const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const products = async () => (await (await fetch(`${base}/api/products`)).json()).products;
  const stop = async () => { if (server.closeAllConnections) server.closeAllConnections(); await new Promise((r) => server.close(r)); fs.rmSync(dataDir, { recursive: true, force: true }); };
  return { post, products, stop };
}
const SIDE = { editor: { objects: [{ type: 'i-text', text: 'Sara' }] } };
const BODIES = {
  bizcards: (gloss) => ({ productId: 'bizcards', color: 'matte', size: '100', options: { gloss, lamination: 'matte' }, sides: { front: SIDE, back: SIDE } }),
  foldedcards: (gloss) => ({ productId: 'foldedcards', color: 'matte', size: '25', options: { gloss }, sides: { front: SIDE } }),
};
const CHOICES = { bizcards: ['front', 'both'], foldedcards: ['cover'] };
const hasGloss = (p) => (p.options || []).some((o) => o.id === 'gloss');

test('#339: the rules offer gloss on no product, and see business and folded cards only once a test turns them on', () => {
  assert.deepStrictEqual(Object.keys(rules.PRODUCTS), [], 'no product offers gloss until letterheads and folders get their pictures (#340)');
  assert.deepStrictEqual(Object.keys(rules.TEST_PRODUCTS).sort(), ['bizcards', 'foldedcards']);
  for (const id of ['bizcards', 'foldedcards']) {
    assert.ok(rules.isTestProduct(id), id);
    assert.strictEqual(rules.config(id), null, `${id}: no gloss data for customers`);
  }
  assert.deepStrictEqual(rules.sidesFor('bizcards', 'both'), [], 'no sides for a product without gloss data');
  assert.strictEqual(rules.isTestProduct('mugs'), false);
});

test('#339: switched on for customers (RAISED_GLOSS=on), business and folded cards get no gloss and a gloss choice is refused', { timeout: 120000 }, async () => {
  const before = process.env.RAISED_GLOSS;
  process.env.RAISED_GLOSS = 'on';
  const s = await start({});
  try {
    const list = await s.products();
    for (const id of ['bizcards', 'foldedcards']) {
      const p = list.find((x) => x.id === id);
      assert.ok(p, `${id} is still sold`);
      assert.ok(!hasGloss(p), `${id}: no gloss option`);
      assert.ok(!('raisedGloss' in p) && !('glossTest' in p), `${id}: no gloss marker`);
      for (const choice of CHOICES[id]) {
        const r = await s.post('/api/designs', BODIES[id](choice));
        assert.strictEqual(r.status, 400, `${id} ${choice}: ${await r.clone().text()}`);
        assert.match(await r.text(), /isn.t available|مش متاح/, `${id} ${choice}: refused as badOption`);
      }
      // The same card without gloss is still made as before.
      const plain = await s.post('/api/designs', BODIES[id]('none'));
      assert.strictEqual(plain.status, 201, `${id} without gloss: ${await plain.clone().text()}`);
    }
    assert.ok(!list.some((p) => hasGloss(p) || 'glossTest' in p), 'no product at all offers gloss to customers');
    assert.strictEqual(rules.config('bizcards'), null, 'the customers\' switch does not turn the test products on');
  } finally {
    await s.stop();
    if (before === undefined) delete process.env.RAISED_GLOSS; else process.env.RAISED_GLOSS = before;
  }
});

// (Last: from here on the test products are on in this process.)
test('#339: a test app (raisedGloss: true) still gets gloss on business and folded cards, marked glossTest', { timeout: 120000 }, async () => {
  const s = await start({ raisedGloss: true });
  try {
    const list = await s.products();
    for (const id of ['bizcards', 'foldedcards']) {
      const p = list.find((x) => x.id === id);
      assert.ok(hasGloss(p), `${id}: the gloss option, for the tests`);
      assert.strictEqual(p.glossTest, true, `${id}: marked as a test product, so the editor reads its rules`);
      assert.ok(rules.config(id), `${id}: its rules are on`);
    }
    assert.ok(list.filter((p) => !['bizcards', 'foldedcards'].includes(p.id)).every((p) => !hasGloss(p) && !('glossTest' in p)), 'no other product');
    const r = await s.post('/api/designs', BODIES.bizcards('front'));
    assert.strictEqual(r.status, 201, await r.clone().text());
  } finally { await s.stop(); }
});
