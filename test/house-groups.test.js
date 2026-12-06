'use strict';

// A printing house per group of products, with single products set apart (the approved dashboard redesign, #67,
// decision 4): one choice per group in place of one per product. A product's own choice wins, else its group's, else
// none; a product nobody touched follows its group, so a new product does too.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');
const { PRODUCTS } = require('../src/products');

function start(seed = null) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-house-groups-'));
  if (seed) fs.writeFileSync(path.join(dir, 'db.json'), JSON.stringify(seed));
  const app = createApp({ ordersArrivePaid: true, dataDir: dir, adminPassword: 'secret', cleanupEvery: 0 });
  return new Promise((resolve) => {
    const server = app.listen(0, async () => {
      const base = `http://127.0.0.1:${server.address().port}`;
      const send = (method, url, body, headers = {}) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', ...headers }, body: body === undefined ? undefined : JSON.stringify(body) });
      const token = (await (await send('POST', '/api/admin/login', { password: 'secret' })).json()).token;
      const admin = (method, url, body) => send(method, url, body, { Authorization: `Bearer ${token}` });
      resolve({ dir, admin, close: () => { server.close(); fs.rmSync(dir, { recursive: true, force: true }); } });
    });
  });
}
const apparel = PRODUCTS.filter((p) => p.category === 'apparel' && p.status !== 'removed').map((p) => p.id);
const json = async (r) => { assert.ok(r.status < 300, `${r.status} ${await r.clone().text()}`); return r.json(); };

test('a group\'s house reaches every product in it; one product can be set apart, to another house or to none', async () => {
  const s = await start();
  try {
    const nour = await json(await s.admin('POST', '/api/admin/houses', { name: 'Al Nour', whatsapp: '01001112223' }));
    const amal = await json(await s.admin('POST', '/api/admin/houses', { name: 'Al Amal', whatsapp: '01005556667' }));
    assert.ok(apparel.length >= 3 && apparel.includes('tshirt'));
    const [a, b] = apparel.filter((id) => id !== 'tshirt');

    // Nothing set: nobody prints anything.
    let d = await json(await s.admin('GET', '/api/admin/houses'));
    assert.deepStrictEqual(d.groupHouses, {});
    assert.deepStrictEqual(d.effective, {});

    // The group: every apparel product, and nothing else.
    let r = await json(await s.admin('PUT', '/api/admin/group-houses', { category: 'apparel', houseId: nour.id }));
    assert.deepStrictEqual(r.groupHouses, { apparel: nour.id });
    assert.deepStrictEqual(r.dropped, []);
    for (const id of apparel) assert.strictEqual(r.effective[id], nour.id, id);
    assert.strictEqual(r.effective.mug, undefined);
    assert.deepStrictEqual(r.productHouses, {}, 'no exception was written');

    // One product to another house, one to none: exceptions; the rest still follow the group.
    r = await json(await s.admin('PUT', '/api/admin/product-houses', { productId: a, houseId: amal.id }));
    r = await json(await s.admin('PUT', '/api/admin/product-houses', { productId: b, houseId: 'none' }));
    assert.deepStrictEqual(r.productHouses, { [a]: amal.id, [b]: 'none' });
    assert.strictEqual(r.effective[a], amal.id);
    assert.strictEqual(r.effective[b], undefined, '"none" goes nowhere, whatever the group says');
    assert.strictEqual(r.effective.tshirt, nour.id);

    // The group's own house picked for a product is no exception; nor is "follow the group".
    r = await json(await s.admin('PUT', '/api/admin/product-houses', { productId: 'tshirt', houseId: nour.id }));
    assert.strictEqual(r.productHouses.tshirt, undefined);
    r = await json(await s.admin('PUT', '/api/admin/product-houses', { productId: b, houseId: null }));
    assert.strictEqual(r.productHouses[b], undefined);
    assert.strictEqual(r.effective[b], nour.id);

    // The group moves to the house of its exception: the exception follows the group again, and is named for Undo.
    r = await json(await s.admin('PUT', '/api/admin/group-houses', { category: 'apparel', houseId: amal.id }));
    assert.deepStrictEqual(r.dropped, [{ productId: a, houseId: amal.id }]);
    assert.deepStrictEqual(r.productHouses, {});
    for (const id of apparel) assert.strictEqual(r.effective[id], amal.id, id);
    // Undo, as the page does it: the group back, then the dropped exception back.
    await json(await s.admin('PUT', '/api/admin/group-houses', { category: 'apparel', houseId: nour.id }));
    r = await json(await s.admin('PUT', '/api/admin/product-houses', { productId: a, houseId: amal.id }));
    assert.deepStrictEqual(r.productHouses, { [a]: amal.id });
    assert.strictEqual(r.effective.tshirt, nour.id);

    // The group cleared: its exception stays, the rest go nowhere; "none" in a group with no house is not kept.
    r = await json(await s.admin('PUT', '/api/admin/group-houses', { category: 'apparel', houseId: '' }));
    assert.deepStrictEqual(r.groupHouses, {});
    assert.deepStrictEqual(r.effective, { [a]: amal.id });
    r = await json(await s.admin('PUT', '/api/admin/product-houses', { productId: b, houseId: 'none' }));
    assert.strictEqual(r.productHouses[b], undefined);

    // Refusals.
    assert.strictEqual((await s.admin('PUT', '/api/admin/group-houses', { category: 'nope', houseId: nour.id })).status, 400);
    assert.strictEqual((await s.admin('PUT', '/api/admin/group-houses', { category: 'apparel', houseId: 'nope' })).status, 404);
    assert.strictEqual((await s.admin('PUT', '/api/admin/group-houses', { houseId: nour.id })).status, 400);
    assert.strictEqual((await s.admin('PUT', '/api/admin/product-houses', { productId: 'tshirt', houseId: 'nope' })).status, 404);

    // A house deleted leaves its groups and its exceptions.
    await json(await s.admin('PUT', '/api/admin/group-houses', { category: 'home', houseId: amal.id }));
    assert.strictEqual((await s.admin('DELETE', `/api/admin/houses/${amal.id}`)).status, 200);
    d = await json(await s.admin('GET', '/api/admin/houses'));
    assert.deepStrictEqual(d.groupHouses, {});
    assert.deepStrictEqual(d.productHouses, {});
    assert.deepStrictEqual(d.effective, {});

    // The activity log names the group and the house.
    await json(await s.admin('PUT', '/api/admin/group-houses', { category: 'apparel', houseId: nour.id }));
    await json(await s.admin('PUT', '/api/admin/product-houses', { productId: 'tshirt', houseId: 'none' }));
    const log = (await json(await s.admin('GET', '/api/admin/activity'))).entries;
    const group = log.find((e) => e.path === '/api/admin/group-houses' && e.body.houseId === nour.id);
    assert.strictEqual(group.summary.en, 'Printer or workshop for a group of products: Apparel, Al Nour');
    assert.match(group.summary.ar, /مطبعة\/ورشة لمجموعة منتجات: ملابس/);
    const one = log.find((e) => e.path === '/api/admin/product-houses' && e.body.houseId === 'none');
    assert.match(one.summary.en, /Classic T-Shirt.*no printer or workshop/);
    assert.match(one.summary.ar, /من غير مطبعة أو ورشة/);
  } finally {
    s.close();
  }
});

test('choices made before there were groups: a group all set to one house becomes the group\'s choice, once', async () => {
  const home = PRODUCTS.filter((p) => p.category === 'home' && p.status !== 'removed').map((p) => p.id);
  const H1 = { id: 'h1', name: 'One', whatsapp: '201001112223', email: '', prefer: 'whatsapp', notes: '' };
  const H2 = { id: 'h2', name: 'Two', whatsapp: '201005556667', email: '', prefer: 'whatsapp', notes: '' };
  const before = { ...Object.fromEntries(apparel.map((id) => [id, 'h1'])), ...Object.fromEntries(home.slice(0, 2).map((id) => [id, 'h2'])) };
  const s = await start({ printHouses: [H1, H2], productHouses: before });
  try {
    const d = await json(await s.admin('GET', '/api/admin/houses'));
    // Apparel was all at One: the group's choice now, with no exceptions left in it.
    assert.strictEqual(d.groupHouses.apparel, 'h1');
    for (const id of apparel) assert.strictEqual(d.productHouses[id], undefined, id);
    // Home was only partly set: left as it was (two exceptions in a group with no house).
    assert.strictEqual(d.groupHouses.home, undefined);
    for (const id of home.slice(0, 2)) assert.strictEqual(d.productHouses[id], 'h2');
    // Where every job goes is exactly as before.
    assert.deepStrictEqual(d.effective, before);

    // Once only: a group emptied by hand later is not filled in again.
    await json(await s.admin('PUT', '/api/admin/group-houses', { category: 'apparel', houseId: '' }));
    for (const id of apparel) await json(await s.admin('PUT', '/api/admin/product-houses', { productId: id, houseId: 'h2' }));
    const again = await json(await s.admin('GET', '/api/admin/houses'));
    assert.strictEqual(again.groupHouses.apparel, undefined);
    assert.strictEqual(again.productHouses[apparel[0]], 'h2');
  } finally {
    s.close();
  }
});

test('who may change it: the route is in the rights list with the houses\' own right', () => {
  const roles = require('../src/roles');
  const src = fs.readFileSync(path.join(__dirname, '..', 'src', 'roles.js'), 'utf8');
  assert.match(src, /'PUT \/api\/admin\/group-houses': \{ perm: 'houses\.edit'/);
  assert.ok(roles);
});
