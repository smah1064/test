// The money and management screens, before and after. node draw.js <job>   (jobs: see JOBS; run one at a time, through the lock)
//   timeout 280 flock -w 240 LAB/browser.lock node draw.js acc-desk
// Every job starts from a fresh copy of the seeded data. All but `empty` and `nothrow` first add rows to that copy through
// the shop's own API (seed-more.js: a team of four, requests for approval, customer accounts and a wallet, rights requests,
// invited people, two backups, a refund and a paid order that was cancelled), so "before" and "after" show the same rows.
const path = require('path'); const fs = require('fs');
const out = path.join(__dirname, 'out'); const job = process.argv[2] || '';
// `before-credit` only: the copy runs with payment in advance on, as the site will at launch. Today's dashboard shows
// "add or correct credit" only then. (lib.js is not edited: the lab's copy-maker is swapped before lib.js loads it.)
if (job === 'before-credit') {
  const lab = require('../../admin-audit/lab');
  lab.startCopy = async (name = 'run') => {
    const dst = path.join(path.dirname(require.resolve('../../admin-audit/lab')), 'data', `${name}-${process.pid}`);
    fs.rmSync(dst, { recursive: true, force: true }); fs.cpSync(path.join(path.dirname(dst), 'seed'), dst, { recursive: true });
    const s = await lab.startAt(dst, { prepay: true }); const close = s.close;
    s.close = async () => { await close(); fs.rmSync(dst, { recursive: true, force: true }); };
    return s;
  };
}
const { session } = require('../lib'); const more = require('./seed-more');
const css = () => fs.readFileSync(path.join(__dirname, 'mod.css'), 'utf8'); const js = () => fs.readFileSync(path.join(__dirname, 'mod.js'), 'utf8');
const EDITS = { mug: { blank: '85', printFirst: '30', other: '10' }, tshirt: { blank: '160', printFirst: '45', printExtra: '35', other: '12' } };
const PLAIN = ['empty', 'nothrow']; // the seeded copy as it is
(async () => {
  const s = await session('money-' + (job || 'x'), out);
  // one page: the dashboard with the shell and this module, as a role, on a tab, in a state
  async function open(pf, lang, role, start, state) {
    const v = await s.open(pf, lang, { role, start, css: css(), js: `window.__nm = ${JSON.stringify({ role, still: true, state: state || {} })};\n` + js() });
    await v.page.evaluate(() => window.__nmReady); await v.page.waitForTimeout(500);
    v.set = async (patch) => { await v.page.evaluate((p) => window.__nmSet(p), patch); await v.page.waitForTimeout(350); };
    v.top = async () => { await v.page.evaluate(() => scrollTo(0, 0)); await v.page.waitForTimeout(150); };
    // (a team member's id is made by the server: found by sign-in name)
    v.member = (user) => v.page.evaluate(async (u) => { const r = await fetch('/api/admin/staff', { headers: { Authorization: 'Bearer ' + sessionStorage.getItem('pod-admin-token') } }).then((x) => x.json()); return ((r.staff || []).find((x) => x.username === u) || {}).id || ''; }, user);
    return v;
  }
  // the credit form, filled in: take off 5 with a reason
  const credit = async (v) => { await v.page.locator('#nm-layer .nm-credit .na-chip').nth(1).click(); await v.page.waitForTimeout(250); await v.page.locator('#nm-layer .nm-credit input').nth(0).fill(v.ar ? '٥' : '5'); await v.page.locator('#nm-layer .nm-credit input').nth(1).fill(v.ar ? 'خصم رسوم التحويل' : 'Transfer fee taken off'); await v.page.waitForTimeout(200); };
  const JOBS = {
    // today's screens (no shell), on the same rows as the "after" pictures
    async before() {
      for (const pf of (process.argv[3] ? [process.argv[3]] : ['desk', 'm360'])) {
        const v = await s.open(pf, 'ar', { shell: false }); const tag = `${pf}.ar`;
        await v.go('accounts'); await v.page.waitForTimeout(800); await v.shot(`accounts-before.${tag}`, { tall: true, max: 3200 });
        await v.page.click('[data-acc-view="prices"]'); await v.page.waitForTimeout(1200); await v.shot(`accounts-prices-before.${tag}`, { tall: true, max: 1800 });
        await v.page.click('[data-acc-view="expenses"]'); await v.page.waitForTimeout(900); await v.shot(`accounts-expenses-before.${tag}`, { tall: true });
        for (const t of ['coupons', 'customers', 'approvals', 'staff', 'activity', 'rights', 'preview', 'backup']) {
          await v.go(t); await v.shot(`${t}-before.${tag}`, { tall: true });
          if (t === 'customers' && pf === 'desk') { await v.page.locator('#cu-list details.cu-wallet summary').first().click().catch(() => {}); await v.page.waitForTimeout(300); await v.shot(`customers-before-wallet.${tag}`, { tall: true }); }
        }
        await v.close();
      }
    },
    // today's own "add or correct credit" form (shown only with payment in advance on)
    async 'before-credit'() {
      const v = await s.open('desk', 'ar', { shell: false });
      // (right after signing in the page does not yet know that payment in advance is on: it reads that with its session, so the page is loaded again)
      await v.page.reload({ waitUntil: 'load' }); await v.page.waitForSelector('#tab-queue', { state: 'visible' }); await v.page.waitForTimeout(1500);
      await v.go('customers'); await v.shot('customers-before-prepay.desk.ar', { tall: true }); await v.page.locator('#cu-list [data-cu-credit]').first().click(); await v.page.waitForTimeout(500); await v.shot('customers-before-credit.desk.ar');
      await v.close();
    },
    async 'acc-desk'() {
      const v = await open('desk', 'ar', 'owner', 'accounts');
      await v.shot('accounts-after.desk.ar', { tall: true });
      await v.page.locator('.nm-orders .btn').first().click(); await v.page.waitForTimeout(300); await v.page.evaluate(() => { const el = document.querySelector('.nm-orders'); scrollTo(0, el.getBoundingClientRect().top + scrollY - 150); }); await v.page.waitForTimeout(200); await v.shot('accounts-after-costs.desk.ar'); await v.set({ accOpen: '' });
      await v.set({ accGone: true }); await v.page.evaluate(() => { const el = document.querySelector('.nm-gone'); scrollTo(0, el.getBoundingClientRect().top + scrollY - 420); }); await v.page.waitForTimeout(200); await v.shot('accounts-after-cancelled.desk.ar'); await v.set({ accGone: false }); await v.top();
      await v.set({ part: 'prices' }); await v.shot('accounts-prices-after.desk.ar');
      await v.page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight)); await v.page.waitForTimeout(200); await v.shot('accounts-prices-after-more.desk.ar'); await v.top();
      await v.set({ edits: EDITS }); await v.shot('accounts-prices-after-unsaved.desk.ar');
      await v.set({ edits: {}, part: 'expenses' }); await v.shot('accounts-expenses-after.desk.ar');
      await v.set({ part: 'settings' }); await v.shot('accounts-settings-after.desk.ar', { tall: true });
      await v.page.fill('#nm-dlv-free', v.ar ? '٠' : '0'); await v.page.click('[data-nm-dlv]'); await v.page.waitForTimeout(350); await v.shot('accounts-settings-after-free.desk.ar');
      await v.close();
    },
    async 'acc-m'() {
      const v = await open('m360', 'ar', 'owner', 'accounts');
      await v.shot('accounts-after.m360.ar', { tall: true, max: 4200 });
      await v.set({ part: 'prices' }); await v.shot('accounts-prices-after.m360.ar');
      await v.set({ edits: { mug: EDITS.mug }, priceCat: 'home', priceOpen: 'mug' }); await v.shot('accounts-prices-after-open.m360.ar', { tall: true, max: 1500 });
      await v.shot('accounts-prices-after-open-screen.m360.ar');
      await v.set({ edits: {}, priceCat: 'all', priceOpen: '', part: 'expenses' }); await v.shot('accounts-expenses-after.m360.ar', { tall: true });
      await v.set({ expForm: true }); await v.shot('accounts-expenses-after-open.m360.ar', { tall: true });
      await v.set({ expForm: false, part: 'settings' }); await v.shot('accounts-settings-after.m360.ar', { tall: true });
      await v.page.fill('#nm-dlv-free', '٠'); await v.page.click('[data-nm-dlv]'); await v.page.waitForTimeout(350); await v.shot('accounts-settings-after-free.m360.ar');
      await v.close();
    },
    async 'acc-fin'() {
      const v = await open('desk', 'ar', 'finance', 'accounts');
      await v.shot('accounts-after-finance.desk.ar');
      await v.set({ part: 'prices', edits: { mug: EDITS.mug } }); await v.shot('accounts-prices-after-finance.desk.ar');
      await v.set({ edits: {}, part: 'expenses' }); await v.shot('accounts-expenses-after-finance.desk.ar');
      await v.close();
      const m = await open('m360', 'ar', 'finance', 'accounts', { part: 'expenses' }); await m.shot('accounts-expenses-after-finance.m360.ar', { tall: true }); await m.close();
    },
    async cp() {
      const v = await open('desk', 'ar', 'owner', 'coupons');
      await v.shot('coupons-after.desk.ar');
      await v.set({ cpForm: true }); await v.shot('coupons-after-open.desk.ar');
      await v.set({ cpLimits: true }); await v.shot('coupons-after-open-limits.desk.ar', { tall: true });
      await v.set({ cpForm: false, cpLimits: false }); await v.page.locator('.nm-cp', { hasText: 'EID20' }).locator('.btn', { hasText: 'إيقاف مؤقت' }).click(); await v.page.waitForTimeout(300); await v.shot('coupons-after-pause.desk.ar');
      await v.set({ dialog: null }); await v.page.locator('.nm-cp', { hasText: 'EID20' }).locator('.btn', { hasText: 'حذف' }).click(); await v.page.waitForTimeout(300); await v.shot('coupons-after-delete.desk.ar');
      await v.close();
      const m = await open('m360', 'ar', 'owner', 'coupons');
      await m.shot('coupons-after.m360.ar');
      await m.set({ cpForm: true }); await m.shot('coupons-after-open.m360.ar', { tall: true });
      await m.set({ cpForm: false }); await m.page.locator('.nm-cp', { hasText: 'EID20' }).locator('.btn', { hasText: 'حذف' }).click(); await m.page.waitForTimeout(300); await m.shot('coupons-after-delete.m360.ar');
      await m.close();
      const f = await open('desk', 'ar', 'finance', 'coupons'); await f.shot('coupons-after-finance.desk.ar'); await f.close();
    },
    async cu() {
      const v = await open('desk', 'ar', 'owner', 'customers');
      await v.shot('customers-after.desk.ar');
      await v.set({ cuQ: '01033344455' }); await v.shot('customers-after-notfound.desk.ar');
      await v.set({ cuQ: '' }); await v.page.locator('.nm-cu', { hasText: '01012345678' }).locator('.btn', { hasText: 'الرصيد' }).click(); await v.page.waitForTimeout(300);
      await credit(v); await v.shot('customers-after-credit.desk.ar');
      await v.close();
      const o = await open('desk', 'ar', 'operations', 'customers'); await o.shot('customers-after-operations.desk.ar'); await o.close();
      const m = await open('m360', 'ar', 'owner', 'customers');
      await m.shot('customers-after.m360.ar', { tall: true });
      await m.set({ cuQ: '01033344455' }); await m.shot('customers-after-notfound.m360.ar');
      await m.set({ cuQ: '' }); await m.page.locator('.nm-cu', { hasText: '01012345678' }).locator('.btn', { hasText: 'الرصيد' }).click(); await m.page.waitForTimeout(300); await credit(m); await m.shot('customers-after-credit.m360.ar');
      await m.page.locator('#nm-layer .nm-credit input').nth(0).fill('٤٠'); await m.page.waitForTimeout(200); await m.shot('customers-after-credit-toomuch.m360.ar');
      await m.close();
    },
    async mg1() {
      const v = await open('desk', 'ar', 'owner', 'approvals');
      await v.shot('approvals-after.desk.ar', { tall: true });
      await v.set({ apView: 'all' }); await v.shot('approvals-after-all.desk.ar', { tall: true, max: 3000 });
      await v.page.locator('.nm-ap.pending .btn', { hasText: 'ارفض' }).first().click(); await v.page.waitForTimeout(300); await v.top(); await v.shot('approvals-after-refuse.desk.ar');
      await v.set({ dialog: null, apView: 'pending' });
      await v.go('staff'); await v.shot('staff-after.desk.ar', { tall: true });
      const sara = await v.member('sara'); const karim = await v.member('karim');
      await v.set({ stOpen: sara }); await v.shot('staff-after-open.desk.ar', { tall: true });
      await v.set({ stOpen: '', stAdd: true }); await v.shot('staff-after-add.desk.ar', { tall: true });
      await v.set({ stAdd: false, stLink: karim }); await v.shot('staff-after-link.desk.ar');
      await v.close();
      const f = await open('desk', 'ar', 'finance', 'approvals', { apView: 'all' }); await f.shot('approvals-after-mine.desk.ar', { tall: true }); await f.close();
    },
    async 'mg1-m'() {
      const m = await open('m360', 'ar', 'owner', 'approvals');
      await m.shot('approvals-after.m360.ar', { tall: true, max: 3200 });
      await m.go('staff'); await m.shot('staff-after.m360.ar', { tall: true, max: 3400 });
      await m.set({ stOpen: await m.member('sara') }); await m.shot('staff-after-open.m360.ar', { tall: true, max: 3400 });
      await m.close();
      const f = await open('m360', 'ar', 'finance', 'approvals', { apView: 'all' }); await f.shot('approvals-after-mine.m360.ar', { tall: true, max: 3200 }); await f.close();
    },
    async mg2() {
      const v = await open('desk', 'ar', 'owner', 'activity');
      await v.shot('activity-after.desk.ar', { tall: true, max: 1500 });
      await v.set({ acDays: 'none' }); await v.shot('activity-after-empty.desk.ar');
      await v.set({ acDays: 'all' });
      await v.go('rights'); await v.shot('rights-after.desk.ar', { tall: true });
      await v.set({ rtView: 'all' }); await v.shot('rights-after-all.desk.ar', { tall: true });
      await v.close();
      const o = await open('desk', 'ar', 'operations', 'rights'); await o.shot('rights-after-operations.desk.ar', { tall: true }); await o.close();
      const f = await open('desk', 'ar', 'finance', 'activity'); await f.shot('activity-after-mine.desk.ar', { tall: true }); await f.close();
    },
    async 'mg2-m'() {
      const m = await open('m360', 'ar', 'owner', 'activity');
      await m.shot('activity-after.m360.ar', { tall: true, max: 1700 });
      await m.set({ acDays: 'none' }); await m.shot('activity-after-empty.m360.ar'); await m.set({ acDays: 'all' });
      await m.go('rights'); await m.shot('rights-after.m360.ar', { tall: true });
      await m.close();
    },
    async mg3() {
      const v = await open('desk', 'ar', 'owner', 'preview');
      await v.shot('preview-after.desk.ar');
      await v.page.locator('.nm-pv-state .btn').click(); await v.page.waitForTimeout(300); await v.shot('preview-after-ask.desk.ar');
      await v.set({ dialog: null });
      await v.go('backup'); await v.shot('backup-after.desk.ar');
      await v.set({ bkMaking: true }); await v.shot('backup-after-making.desk.ar');
      await v.close();
      const m = await open('m360', 'ar', 'owner', 'preview');
      await m.shot('preview-after.m360.ar', { tall: true });
      await m.go('backup'); await m.shot('backup-after.m360.ar', { tall: true });
      await m.close();
    },
    // the seeded copy as it is: nobody on the team, no requests, nobody invited, no backup, one customer account
    async empty() {
      const v = await open('desk', 'ar', 'owner', 'approvals');
      await v.shot('approvals-after-empty.desk.ar');
      await v.go('staff'); await v.shot('staff-after-empty.desk.ar', { tall: true });
      await v.go('rights'); await v.shot('rights-after-empty.desk.ar');
      await v.go('preview'); await v.shot('preview-after-empty.desk.ar');
      await v.go('backup'); await v.shot('backup-after-empty.desk.ar');
      await v.go('customers'); await v.shot('customers-after-seed.desk.ar');
      await v.close();
      const f = await open('desk', 'ar', 'finance', 'approvals'); await f.shot('approvals-after-mine-empty.desk.ar'); await f.close();
      const m = await open('m360', 'ar', 'owner', 'approvals');
      await m.shot('approvals-after-empty.m360.ar');
      await m.go('rights'); await m.shot('rights-after-empty.m360.ar');
      await m.go('preview'); await m.shot('preview-after-empty.m360.ar', { tall: true });
      await m.go('backup'); await m.shot('backup-after-empty.m360.ar', { tall: true });
      await m.close();
    },
    // every control on the phone screens: anything under 44 px high is listed
    async m44() {
      const m = await open('m360', 'ar', 'owner', 'accounts');
      const check = async (label) => { const bad = await m.page.evaluate(() => [...document.querySelectorAll('.nm-view button, .nm-view a, .nm-view input:not([type=checkbox]), .nm-view select, .nm-view summary, .nm-view label.nm-check, #nm-layer button, #nm-layer input, #nm-layer select')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height < 43.5).map((e) => `${Math.round(e.getBoundingClientRect().height)} ${e.tagName} ${(e.className || '').toString().slice(0, 30)} ${(e.textContent || e.placeholder || '').trim().slice(0, 24)}`)); const wide = await m.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); console.log(label, bad.length ? bad : 'ok', wide ? 'SIDEWAYS ' + wide : ''); };
      await m.set({ accGone: true }); await check('accounts'); await m.set({ accOpen: 'x' });
      for (const part of ['prices', 'expenses', 'settings']) { await m.set({ part, priceOpen: 'tshirt', expForm: true }); await check(part); }
      await m.go('coupons'); await m.set({ cpForm: true, cpLimits: true }); await check('coupons');
      await m.go('customers'); await check('customers'); await m.page.locator('.nm-cu .btn', { hasText: 'الرصيد' }).first().click(); await m.page.waitForTimeout(300); await check('credit'); await m.set({ cuCredit: '' });
      await m.go('approvals'); await m.set({ apView: 'all' }); await check('approvals');
      await m.go('staff'); await m.set({ stOpen: await m.member('sara'), stAdd: true, stLink: true }); await check('staff');
      await m.go('activity'); await m.set({ acDays: 'custom' }); await check('activity');
      await m.go('rights'); await m.set({ rtView: 'all' }); await check('rights');
      await m.go('preview'); await m.set({ pvCode: true }); await check('preview');
      await m.go('backup'); await m.set({ bkMaking: true }); await check('backup');
      await m.set({ dialog: { title: 't', text: 'x', ok: 'ok', alt: 'alt' }, toast: { text: 'x', undo: true } }); await check('dialog and toast');
      await m.close();
      const f = await open('m360', 'ar', 'finance', 'accounts', { part: 'expenses' }); const badF = await f.page.evaluate(() => [...document.querySelectorAll('.nm-view button, .nm-view a, .nm-view input, .nm-view select')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height < 43.5).length); console.log('finance expenses', badF || 'ok');
      await f.go('coupons'); const badC = await f.page.evaluate(() => [...document.querySelectorAll('.nm-view button, .nm-view a')].filter((e) => e.getClientRects().length && e.getBoundingClientRect().height < 43.5).length); console.log('finance coupons', badC || 'ok'); await f.close();
    },
    // mod.js must not throw where the shell or a screen is missing
    async nothrow() {
      const v = await s.open('desk', 'ar', { shell: false });
      await v.page.evaluate(js()); await v.page.waitForTimeout(800); console.log('dashboard without the shell: errors', v.errors.length);
      await v.page.goto(s.base + '/', { waitUntil: 'load' }); await v.page.evaluate(js()); await v.page.waitForTimeout(500); console.log('a page with no dashboard: errors', v.errors.length, v.errors.join(' | '));
      await v.close(); await new Promise((r) => setTimeout(r, 2500)); // (the home page's pictures finish being written before the copy is removed)
    },
    // one English picture per screen (the rows added to the copy are added in English too)
    async en() {
      const e = await open('desk', 'en', 'owner', 'accounts');
      await e.shot('accounts-after.desk.en', { tall: true });
      await e.set({ part: 'prices', edits: EDITS }); await e.shot('accounts-prices-after-unsaved.desk.en');
      await e.set({ edits: {}, part: 'settings' }); await e.shot('accounts-settings-after.desk.en', { tall: true });
      await e.go('coupons'); await e.shot('coupons-after.desk.en');
      await e.go('customers'); await e.shot('customers-after.desk.en');
      await e.go('approvals'); await e.shot('approvals-after.desk.en', { tall: true });
      for (const t of ['staff', 'activity', 'rights', 'preview', 'backup']) { await e.go(t); await e.shot(`${t}-after.desk.en`, { tall: true, max: 1500 }); }
      await e.close();
    },
  };
  try {
    if (!JOBS[job]) console.log('jobs:', Object.keys(JOBS).join(', '));
    else {
      if (!PLAIN.includes(job)) await more(s.base, { ar: job !== 'en', private: true, backups: true, refunds: true });
      await JOBS[job]();
    }
  } finally { await s.close(); }
})().catch((e) => { console.error(e); process.exit(1); });
