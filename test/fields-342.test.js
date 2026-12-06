'use strict';

// #342 (Management, 6 Dec 2026): one kind of field for every ready design, and its recognition when the team uploads a
// zip of PSD templates: each text layer's field guessed from its layer name and its words; a text it can't tell is asked.
const test = require('node:test');
const assert = require('node:assert');
const { writePsdBuffer, initializeCanvas } = require('ag-psd');
const F = require('../src/fields');
const { readPsdItem } = require('../src/psd-design');
const { siteFonts } = require('../src/font-match');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');
const { createApp } = require('../src/app');

initializeCanvas(() => { throw new Error('no canvas'); }, (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }));

test('recognise: the layer name first, then the words; plain words with no clue are asked', () => {
  const r = (n, t) => { const f = F.recognise(n, t); return f && [f.key, f.kind, f.how]; };
  assert.deepStrictEqual(r('اسم العروسة', 'سارة'), ['bride', 'name', 'layer']);
  assert.deepStrictEqual(r('groom name', 'Mohamed'), ['groom', 'name', 'layer']);
  assert.deepStrictEqual(r('venue', 'قاعة الماسة'), ['place', 'place', 'layer']);
  assert.deepStrictEqual(r('Layer 4', 'الجمعة ١٢ ديسمبر ٢٠٢٦'), ['date', 'date', 'words']);
  assert.deepStrictEqual(r('', '12/12/2026'), ['date', 'date', 'words']);
  assert.deepStrictEqual(r('', 'الساعة ٨ مساءً'), ['time', 'time', 'words']);
  assert.deepStrictEqual(r('Text', '8:30 PM'), ['time', 'time', 'words']);
  assert.deepStrictEqual(r('', '٠١٠١٢٣٤٥٦٧٨'), ['phone', 'phone', 'words']);
  assert.deepStrictEqual(r('', '+20 100 123 4567'), ['phone', 'phone', 'words']);
  assert.deepStrictEqual(r('', 'فندق النيل ريتز كارلتون'), ['place', 'place', 'words']);
  // A couple's names, «دعوة فرح»: names and fixed words look alike, so the team is asked.
  assert.strictEqual(F.recognise('', 'سارة و محمد'), null);
  assert.strictEqual(F.recognise('Layer 2', 'دعوة فرح'), null);
  assert.strictEqual(F.recognise('دعوة فرح', 'دعوة فرح'), null, 'a layer named after its own words says nothing');
  assert.deepStrictEqual(F.recognise('date', 'x').label, { en: 'Date', ar: 'التاريخ' });
});

test('keys made unique; a field set by the team is checked', () => {
  const two = F.uniqueKeys([F.recognise('name', 'A'), null, F.recognise('name', 'B')]);
  assert.deepStrictEqual(two.map((f) => f && f.key), ['name', null, 'name2']);
  assert.deepStrictEqual(F.clean('fixed'), { field: null });
  assert.deepStrictEqual(F.clean({ kind: 'date' }).field, { key: 'date', kind: 'date', label: { en: 'Date', ar: 'التاريخ' }, required: true, minScale: 0.6 });
  assert.deepStrictEqual(F.clean({ kind: 'name', key: 'Bride!', label: { ar: 'اسم العروسة' }, max: 24, required: false }).field, { key: 'bride', kind: 'name', label: { en: 'Name', ar: 'اسم العروسة' }, required: false, max: 24, minScale: 0.6 });
  for (const bad of [{ kind: 'colour' }, { kind: 'name', max: 0 }, { kind: 'name', minScale: 0.1 }, 'x', 5]) assert.strictEqual(F.clean(bad).error, 'badField', JSON.stringify(bad));
});

test('a PSD invitation: each text layer gets its field; the ones it cannot tell are listed to ask', async () => {
  const text = (name, words, y) => ({ name, text: { text: words, transform: [1, 0, 0, 1, 10, y], style: { font: { name: 'Arial' }, fontSize: 12, fillColor: { r: 0, g: 0, b: 0 } } } });
  const psd = {
    width: 200, height: 300,
    children: [
      text('دعوة فرح', 'دعوة فرح', 20),
      text('اسم العروسة', 'سارة', 60),
      text('اسم العريس', 'محمد', 90),
      text('Layer 5', 'الجمعة ١٢ ديسمبر ٢٠٢٦', 130),
      text('Layer 6', 'الساعة ٨ مساءً', 160),
      text('Layer 7', 'قاعة الماسة، فندق النيل', 190),
      text('Layer 8', 'بكل الحب ندعوكم', 220),
    ],
  };
  const out = await readPsdItem(writePsdBuffer(psd), { fonts: siteFonts() });
  const texts = out.sides[0].layers.filter((l) => l.kind === 'text');
  assert.deepStrictEqual(texts.map((l) => l.field && l.field.key), [null, 'bride', 'groom', 'date', 'time', 'place', null]);
  assert.deepStrictEqual(out.asks.map((a) => a.text), ['دعوة فرح', 'بكل الحب ندعوكم']);
  assert.ok(out.asks.every((a) => a.side === 0 && Number.isInteger(a.layer)));
});

const layer = (name, left, top, w, h, rgba) => ({ name, left, top, right: left + w, bottom: top + h, imageData: img(w, h, rgba) });
function makeZip(files) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8');
    const raw = f.data;
    const packed = zlib.deflateRawSync(raw);
    const crc = zlib.crc32(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x800, 6); local.writeUInt16LE(8, 8);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(packed.length, 18); local.writeUInt32LE(raw.length, 22); local.writeUInt16LE(name.length, 26);
    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0); central.writeUInt16LE(20, 4); central.writeUInt16LE(20, 6); central.writeUInt16LE(0x800, 8); central.writeUInt16LE(8, 10);
    central.writeUInt32LE(crc, 16); central.writeUInt32LE(packed.length, 20); central.writeUInt32LE(raw.length, 24); central.writeUInt16LE(name.length, 28); central.writeUInt32LE(offset, 42);
    locals.push(local, name, packed);
    centrals.push(central, name);
    offset += 30 + name.length + packed.length;
  }
  const cd = Buffer.concat(centrals);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...locals, cd, end]);
}


// The upload: each text's field kept with the batch, the texts it couldn't tell listed; with the fill-in form switched on a
// design with an unanswered text is not published; the team's answers (and the guesses) land on the design's texts.
test('the admin\'s zip of PSDs: fields recognised, the rest asked; answered, they are on the published design', async () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-fields342-'));
  const app = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret-owner-pass', cleanupEvery: 0, requireApproval: false, readyForms: true });
  const server = await new Promise((resolve) => { const s = app.listen(0, () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  const call = (url, method, body, token, headers = {}) => fetch(base + url, {
    method,
    headers: { ...(Buffer.isBuffer(body) ? { 'Content-Type': 'application/zip' } : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
    body: body === undefined ? undefined : Buffer.isBuffer(body) ? body : JSON.stringify(body),
  });
  try {
    const owner = (await (await call('/api/admin/login', 'POST', { password: 'secret-owner-pass' })).json()).token;
    const text = (name, words, y) => ({ name, text: { text: words, transform: [1, 0, 0, 1, 100, y], style: { font: { name: 'Arial' }, fontSize: 40, fillColor: { r: 0, g: 0, b: 0 } } } });
    const bg = { name: 'bg', left: 0, top: 0, right: 600, bottom: 800, imageData: { width: 600, height: 800, data: (() => { const d = new Uint8ClampedArray(600 * 800 * 4); for (let i = 0; i < 600 * 800; i++) d.set(i % 600 < 300 ? [232, 184, 74, 255] : [15, 45, 74, 255], i * 4); return d; })() } }; // (two colours: a plain white page is skipped as a blank picture)
    const psd = writePsdBuffer({ width: 600, height: 800, children: [bg, text('Layer 2', 'دعوة فرح', 100), text('اسم العروسة', 'سارة', 250), text('Layer 4', 'الجمعة ١٢ ديسمبر ٢٠٢٦', 400)] });
    const up = await call('/api/admin/library/uploads', 'POST', makeZip([{ name: 'cards/sara.psd', data: psd }]), owner, { 'x-file-name': 'wedding.zip' });
    assert.ok([201, 202].includes(up.status), await up.clone().text());
    let batch = (await up.json()).batch;
    for (let i = 0; batch.status === 'reading' && i < 100; i++) {
      await new Promise((r) => setTimeout(r, 200));
      batch = (await (await call(`/api/admin/library/uploads/${batch.id}`, 'GET', undefined, owner)).json()).batch;
    }
    assert.strictEqual(batch.status, 'ready', JSON.stringify(batch.skipped));
    const it = batch.items[0];
    assert.deepStrictEqual(it.psd.sides[0].layers.filter((l) => l.kind === 'text').map((l) => l.field && l.field.key), [null, 'bride', 'date']);
    assert.deepStrictEqual(it.psd.asks.map((a) => [a.side, a.layer, a.text]), [[0, 1, 'دعوة فرح']]);
    const publish = (extra) => call(`/api/admin/library/uploads/${batch.id}/publish`, 'POST', { items: [{ id: it.id, name: { en: 'Sara', ar: 'سارة' }, products: ['invitations'], ...extra }] }, owner);
    // Not answered: not published.
    let r = await (await publish({})).json();
    assert.deepStrictEqual([r.published.length, r.skipped.map((x) => x.code)], [0, ['fieldsAsk']]);
    // A wrong answer is refused.
    r = await (await publish({ fields: { [`${it.id}:0:1`]: { kind: 'colour' } } })).json();
    assert.deepStrictEqual(r.skipped.map((x) => x.code), ['badField']);
    // «دعوة فرح» is fixed text; the date's guess is corrected to a required date with a limit.
    r = await (await publish({ fields: { [`${it.id}:0:1`]: 'fixed', [`${it.id}:0:3`]: { kind: 'date', label: { ar: 'تاريخ الفرح' }, max: 40 } } })).json();
    assert.strictEqual(r.published.length, 1, JSON.stringify(r.skipped));
    const one = await (await fetch(`${base}/api/library/${r.published[0].designId}`)).json();
    const d = one.design || one;
    const texts = d.objects.filter((o) => o.type === 'i-text');
    assert.deepStrictEqual(texts.map((o) => o.field ? [o.field.key, o.field.kind, o.field.label.ar] : null), [null, ['bride', 'name', 'اسم العروسة'], ['date', 'date', 'تاريخ الفرح']]);
  } finally {
    if (server.closeAllConnections) server.closeAllConnections();
    server.close();
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});
