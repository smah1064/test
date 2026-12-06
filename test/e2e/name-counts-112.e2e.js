'use strict';

// #112: the editor's name lists counted names and copies with one plural form for every number («٥ اسم», "1 names").
// The price line (#buy-sum, "… , 5 names") and the list block (.merge-sum strong, "5 copies") must use the language's
// own forms: Arabic one / two / 3-10 / 11+ / 100, English singular and plural. Phone (Arabic) and computer (English).
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { loadPlaywright, startServer } = require('./helpers');

const EXPECT = {
  ar: {
    1: ['اسم واحد', 'نسخة واحدة'],
    2: ['اسمين', 'نسختين'],
    5: ['٥ أسماء', '٥ نسخ'],
    11: ['١١ اسم', '١١ نسخة'],
    100: ['١٠٠ اسم', '١٠٠ نسخة'],
  },
  en: {
    1: ['1 name', '1 copy'],
    2: ['2 names', '2 copies'],
    5: ['5 names', '5 copies'],
    11: ['11 names', '11 copies'],
    100: ['100 names', '100 copies'],
  },
};

test('#112: names and copies are counted with the right plural forms', { timeout: 300000 }, async () => {
  const srv = await startServer();
  const browser = await loadPlaywright().chromium.launch();
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pod-names-'));
  try {
    for (const [lang, phone] of [['ar', true], ['en', false]]) {
      for (const n of [1, 2, 5, 11, 100]) {
        const csv = path.join(dir, `n${n}.csv`);
        fs.writeFileSync(csv, `Name\n${Array.from({ length: n }, (_, i) => `Name ${i + 1}`).join('\n')}\n`);
        const ctx = await browser.newContext({ viewport: { width: phone ? 360 : 1366, height: phone ? 780 : 900 }, ...(phone ? { isMobile: true, hasTouch: true } : {}) });
        await ctx.addInitScript((l) => { try { localStorage.setItem('pod-lang', l); } catch (e) { /* ignore */ } }, lang);
        const page = await ctx.newPage();
        page.on('dialog', (d) => d.accept().catch(() => {}));
        const errors = [];
        page.on('pageerror', (e) => errors.push(String(e)));
        await page.goto(`${srv.base}/editor?product=bizcards&names=1`);
        await page.waitForFunction(() => window.__editor && window.__editor.st && window.__editor.st.product, null, { timeout: 30000 });
        await page.setInputFiles('#merge-file', csv);
        await page.waitForFunction((k) => window.__editor.st.mergeList && window.__editor.st.mergeList.rows.length === k, n, { timeout: 30000 });
        await page.waitForSelector('.merge-sum strong', { state: 'attached', timeout: 15000 });
        await page.waitForTimeout(500);
        const got = await page.evaluate(() => {
          const sum = document.getElementById('buy-sum');
          const strong = document.querySelector('.merge-sum strong');
          return {
            // (The price line is "colour, size, 5 names": the names count is its last part.)
            names: sum ? sum.textContent.trim().split(/[,،] /).pop() : null,
            copies: strong ? strong.textContent.trim() : null,
            sideways: document.documentElement.scrollWidth - innerWidth,
          };
        });
        const [names, copies] = EXPECT[lang][n];
        const where = `${lang} ${n}: ${JSON.stringify(got)}`;
        assert.strictEqual(got.names, names, `names count, ${where}`);
        assert.strictEqual(got.copies, copies, `copies count, ${where}`);
        if (phone) assert.ok(got.sideways <= 0, `no sideways scroll, ${where}`);
        assert.deepStrictEqual(errors, []);
        await ctx.close();
      }
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
    await browser.close();
    await srv.close();
  }
});
