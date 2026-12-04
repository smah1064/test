#!/usr/bin/env node
/*
 * The atlas: opens every place in the dashboard as each role, takes its picture, dumps its texts and controls,
 * and measures it. Task 2026-12-04-admin-panel. Local test data only (never the live site).
 *
 *   node atlas.js --port 4433 --out <folder> [--role mgmt|finance|ops|catalogue|store|marketing|all]
 *                 [--width 360|1366] [--lang ar|en]
 *   node atlas.js --out <folder> --collect     rebuild metrics.json from the folders of every run
 *   node atlas.js --out <folder> --sheets      contact sheets (needs the pictures)
 *   node atlas.js --out <folder> --report      study/atlas.md (league tables from metrics.json)
 *
 * With no --role/--width/--lang it runs the whole plan: Management in Arabic at both widths, then the other roles
 * in Arabic at both widths, then Management in English at both widths (--skip-en-desktop leaves out the last one).
 * Raw pictures and dumps go to <out>/<role>/<width>/<lang>/<nn>-<place>.webp / .json (not in the repository).
 * metrics.json, sheets/ and the report go to --repo (default: ../atlas next to this file).
 * Server (from the repository root):
 *   PREVIEW_LOCK=off PORT=4433 DATA_DIR=<copy of golden> ADMIN_PASSWORD=pw node server.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const REPO = '/home/user/test';
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const sharp = require(path.join(REPO, 'node_modules/sharp'));

const args = (() => {
  const a = process.argv.slice(2), o = {};
  for (let i = 0; i < a.length; i++) if (a[i].startsWith('--')) { const k = a[i].slice(2); o[k] = a[i + 1] && !a[i + 1].startsWith('--') ? a[++i] : true; }
  return o;
})();
const OUT = path.resolve(args.out || '/tmp/atlas-out');
const ATLAS_DIR = path.resolve(args.repo || path.join(__dirname, '..', 'atlas'));
const STUDY_DIR = path.resolve(path.join(ATLAS_DIR, '..', 'study'));
const PORT = args.port || 4433;
const BASE = `http://localhost:${PORT}`;

const ROLES = [
  { id: 'management', user: 'mona', pw: 'golden-test-2026' },
  { id: 'finance', user: 'sara', pw: 'golden-test-2026' },
  { id: 'operations', user: 'ahmed', pw: 'golden-test-2026' },
  { id: 'catalogue', user: 'karim', pw: 'golden-test-2026' },
  { id: 'storekeeper', user: 'hassan', pw: 'golden-test-2026' },
  { id: 'marketing', user: 'nada', pw: 'golden-test-2026' },
];
const ROLE_ALIAS = { mgmt: 'management', owner: 'management', ops: 'operations', store: 'storekeeper', warehouse: 'storekeeper' };
const VIEW = { 360: { width: 360, height: 780, cap: 3120 }, 1366: { width: 1366, height: 800, cap: 2400 } };

// The panels (opened from a menu screen). Each: where it starts, how to open it.
const PANELS = [
  { screen: 'orders', slug: 'order-waiting-payment', name: 'Order panel: waiting for payment (POD-1027)', open: (p) => openOrder(p, 'POD-1027') },
  { screen: 'orders', slug: 'order-in-production', name: 'Order panel: at a workshop, late (POD-1007)', open: (p) => openOrder(p, 'POD-1007') },
  { screen: 'orders', slug: 'order-shipped', name: 'Order panel: shipped (POD-1006)', open: (p) => openOrder(p, 'POD-1006') },
  { screen: 'housejobs', slug: 'job-panel', name: "A job's panel", open: (p) => clickFirst(p, '[data-hj-open]') },
  { screen: 'products', slug: 'product-editor', name: 'Product editor', open: (p) => clickFirst(p, '[data-pm-act="edit"]') },
  { screen: 'warehouse', slug: 'stock-item-card', name: "A stock item's card", open: async (p) => { if (!(await clickFirst(p, '[data-wh-view="items"]'))) return false; await settle(p); return clickFirst(p, '[data-wh-item]'); } },
  { screen: 'parties', slug: 'supplier-page', name: "A supplier's page", open: (p) => clickFirst(p, '[data-fin="open"]:not([data-id^="h-"])') },
  { screen: 'parties', slug: 'house-page', name: "A printer's / workshop's page", open: (p) => clickFirst(p, '[data-fin="open"][data-id^="h-"]') },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const slugify = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const log = (...a) => console.log(new Date().toISOString().slice(11, 19), ...a);

// ---------------------------------------------------------------- in-page helpers
const INIT = () => {
  window.__atl = { pend: 0, lastMut: performance.now(), lastNet: performance.now(), errs: [] };
  const A = window.__atl;
  const of = window.fetch;
  window.fetch = function () {
    A.pend++;
    const done = () => { A.pend--; A.lastNet = performance.now(); };
    return of.apply(this, arguments).then((r) => { if (r && r.status >= 400) A.errs.push('HTTP ' + r.status + ' ' + String(r.url).replace(location.origin, '').slice(0, 80)); done(); return r; }, (e) => { A.errs.push('fetch failed ' + String(arguments[0]).slice(0, 60)); done(); throw e; });
  };
  const ox = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.send = function () { A.pend++; this.addEventListener('loadend', () => { A.pend--; A.lastNet = performance.now(); }); return ox.apply(this, arguments); };
  const start = () => new MutationObserver(() => { A.lastMut = performance.now(); }).observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class', 'hidden', 'style', 'src'] });
  if (document.documentElement) start(); else document.addEventListener('DOMContentLoaded', start);
};

/** The time now in the page; also forgets earlier network errors, so a place keeps only its own. */
async function mark(page) { return page.evaluate(() => { window.__atl.errs.length = 0; return performance.now(); }).catch(() => 0); }

/** Wait until nothing is loading and the page stopped changing. Returns ms from t0 to the last change (the settle time). */
async function settle(page, t0) {
  const t = Date.now();
  if (t0 === undefined) t0 = await mark(page);
  let timedOut = false;
  for (;;) {
    await sleep(150);
    const s = await page.evaluate(() => ({ now: performance.now(), pend: window.__atl.pend, mut: window.__atl.lastMut, net: window.__atl.lastNet })).catch(() => null);
    if (!s) continue;
    if (s.pend === 0 && s.now - Math.max(s.mut, s.net) >= 500) return { ms: Math.max(0, Math.round(Math.max(s.mut, s.net) - t0)), timedOut };
    if (Date.now() - t > 14000) { timedOut = true; return { ms: Math.round(s.now - t0), timedOut }; }
  }
}

/** Everything measured on the page; runs in the browser. scope: 'page' or 'panel'. */
function MEASURE(opt) {
  const W = innerWidth, VH = innerHeight;
  const panel = opt.scope === 'panel' ? document.querySelector('aside.na-panel:not([hidden])') : null;
  const root = panel || document.body;
  const vis = (el) => {
    if (!el || !el.isConnected) return false;
    if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) return false;
    return true;
  };
  const inScope = (el) => root.contains(el);
  const y0 = panel ? 0 : scrollY;
  const top = (el) => el.getBoundingClientRect().top + y0;
  const norm = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const cap = (s, n) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  // accent colour of the main button
  const probe = document.createElement('button');
  probe.className = 'btn btn-primary';
  probe.style.cssText = 'position:absolute;left:-999px;top:0';
  document.body.appendChild(probe);
  const accent = getComputedStyle(probe).backgroundColor;
  probe.remove();
  const alpha0 = (c) => /rgba\(.*,\s*0\)$/.test(c) || c === 'transparent';

  // --- all visible elements in scope
  const all = [...root.querySelectorAll('*')].filter(vis);
  // --- texts in reading order (DOM order), from text nodes
  const texts = [], fontSizes = new Set(), fontW = new Set(), colors = new Set(), bgs = new Set();
  const fs1 = new Set(), fw1 = new Set(), co1 = new Set(), bg1 = new Set();
  let words = 0, words1 = 0;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n; (n = tw.nextNode());) {
    const s = norm(n.nodeValue);
    if (!s) continue;
    const el = n.parentElement;
    if (!el || /^(SCRIPT|STYLE|NOSCRIPT|OPTION)$/.test(el.tagName) || !vis(el)) continue;
    const r = el.getBoundingClientRect();
    const t = r.top + y0;
    const cs = getComputedStyle(el);
    const fz = Math.round(parseFloat(cs.fontSize) * 10) / 10, fw = cs.fontWeight, co = cs.color;
    const nw = s.split(' ').length;
    words += nw;
    fontSizes.add(fz); fontW.add(fw); colors.add(co);
    const first = t < VH;
    if (first) { words1 += nw; fs1.add(fz); fw1.add(fw); co1.add(co); }
    texts.push({ y: Math.round(t), text: cap(s, 300), size: fz, weight: fw, first });
  }
  for (const el of all) {
    const cs = getComputedStyle(el);
    if (!alpha0(cs.backgroundColor)) { bgs.add(cs.backgroundColor); if (top(el) < VH) bg1.add(cs.backgroundColor); }
  }
  // --- controls
  const SEL = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=tab], [role=link], [role=checkbox], [role=switch], [role=menuitem], [role=option], [tabindex]:not([tabindex="-1"])';
  const seen = new Set();
  const controls = [];
  const labelOf = (el) => {
    let l = el.getAttribute('aria-label') || '';
    if (!l && el.id) { const lb = document.querySelector('label[for="' + CSS.escape(el.id) + '"]'); if (lb) l = lb.innerText; }
    if (!l && el.labels && el.labels[0]) l = el.labels[0].innerText;
    if (!l) l = el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' ? '' : el.innerText;
    if (!l) l = el.placeholder || el.title || el.value || el.name || el.id || '';
    return cap(norm(l), 70);
  };
  const addControl = (el, forceKind) => {
    const r = el.getBoundingClientRect();
    const key = Math.round(r.left) + ',' + Math.round(r.top) + ',' + Math.round(r.width) + ',' + Math.round(r.height);
    if (seen.has(key)) return;
    seen.add(key);
    const tag = el.tagName, type = (el.getAttribute('type') || '').toLowerCase(), role = el.getAttribute('role') || '';
    let kind = 'button';
    if (forceKind) kind = forceKind;
    else if (role === 'tab' || el.closest('[role=tablist]')) kind = 'tab';
    else if (tag === 'A') kind = 'link';
    else if (tag === 'SELECT') kind = 'select';
    else if (tag === 'TEXTAREA') kind = 'field';
    else if (tag === 'INPUT') kind = /checkbox|radio/.test(type) ? 'toggle' : /button|submit|reset|image/.test(type) ? 'button' : 'field';
    else if (role === 'switch' || role === 'checkbox') kind = 'toggle';
    else if (role === 'link') kind = 'link';
    const cs = getComputedStyle(el);
    const primary = /(^|\s)btn-primary(\s|$)/.test(el.className) || (!alpha0(cs.backgroundColor) && cs.backgroundColor === accent && kind === 'button');
    const dark = /(^|\s)btn-dark(\s|$)/.test(el.className);
    controls.push({ label: labelOf(el), kind, w: Math.round(r.width), h: Math.round(r.height), primary, dark, first: r.top + y0 < VH, y: Math.round(r.top + y0), cls: cap(String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className), 40) });
  };
  const cands = [...root.querySelectorAll(SEL)];
  for (const el of cands) {
    if (el.closest('[inert]')) continue;
    if (el.disabled && el.tagName !== 'INPUT') { /* disabled controls still count as drawn but not tappable */ }
    if (vis(el)) addControl(el);
    else if (el.tagName === 'INPUT' && /checkbox|radio/.test(el.type)) { const lb = el.closest('label') || (el.id && document.querySelector('label[for="' + CSS.escape(el.id) + '"]')); if (lb && vis(lb)) addControl(lb, 'toggle'); }
  }
  // a wrapping element that holds other controls is not a control itself (a row with a button inside)
  const tappable = controls.filter((c) => !(c.kind === 'button' && false));
  // --- pills / tags
  const pills = [], pairs = new Set();
  for (const el of all) {
    const c = String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className);
    if (!/(^|\s|-)(pill|tg|tag|badge)(\s|$|-)|na-tag|na-badge/.test(c) || /chip|tab/.test(c)) continue;
    if (el.closest('button, a') && el.matches('svg *')) continue;
    const r = el.getBoundingClientRect();
    if (r.height > 60 || !norm(el.innerText)) continue;
    if (pills.some((p) => p.contains(el) || el.contains(p))) continue;
    pills.push(el);
    const cs = getComputedStyle(el);
    pairs.add(cs.color + ' on ' + (alpha0(cs.backgroundColor) ? 'none' : cs.backgroundColor));
  }
  // --- fields
  const fields = all.filter((e) => e.tagName === 'SELECT' || e.tagName === 'TEXTAREA' || (e.tagName === 'INPUT' && !/hidden|button|submit|reset|image/.test(e.type))).length;
  // --- cut-off texts
  const cut = [];
  for (const el of all) {
    const cs = getComputedStyle(el);
    if (!/(hidden|clip)/.test(cs.overflowX) && cs.textOverflow !== 'ellipsis') continue;
    if (el.scrollWidth <= el.clientWidth + 1 || el.clientWidth < 4) continue;
    let own = false;
    for (const n of el.childNodes) if (n.nodeType === 3 && norm(n.nodeValue)) own = true;
    if (!own) continue;
    cut.push(cap(norm(el.innerText), 50) + ' [' + cap(String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className), 30) + ']');
  }
  // --- sideways scroll
  const de = document.documentElement;
  const sideways = panel ? panel.scrollWidth > panel.clientWidth + 1 : de.scrollWidth > de.clientWidth + 1;
  const sticks = [];
  for (const el of all) {
    const r = el.getBoundingClientRect();
    if (r.width < 2) continue;
    if (r.right > W + 1 || r.left < -1) {
      if (el.closest('[class*="scroll"], .parts, [role=tablist], [class*="chips"], [class*="strip"], .na-nav, .table-wrap, table')) continue;
      sticks.push(cap(el.tagName.toLowerCase() + '.' + String(el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className).split(' ')[0], 40) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
      if (sticks.length >= 5) break;
    }
  }
  const scrollers = all.filter((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowX) && e.scrollWidth > e.clientWidth + 1 && e.clientWidth > 40 && e !== document.body && e.id !== 'na-nav').length;
  // --- strips of tabs (and filter chips)
  const stripOf = (el, kindName) => {
    const btns = [...el.querySelectorAll('[role=tab], button, a')].filter((b) => vis(b) && !/arrow|‹|›/.test(b.className + b.innerText) && norm(b.innerText || b.getAttribute('aria-label')).length > 0);
    const wrap = el.parentElement;
    return { kind: kindName, id: el.id || '', cls: cap(String(el.className).split(' ').slice(0, 2).join('.'), 30), tabs: btns.length, overflow: el.scrollWidth > el.clientWidth + 1 || (wrap && wrap !== document.body && /strip|wrap|parts/.test(String(wrap.className)) && wrap.scrollWidth > wrap.clientWidth + 1), labels: btns.map((b) => cap(norm(b.innerText || b.getAttribute('aria-label')), 24)) };
  };
  const strips = [...root.querySelectorAll('[role=tablist]')].filter(vis).map((e) => stripOf(e, 'tabs'));
  const chipGroups = [...root.querySelectorAll('.na-chips, [role=group][class*="chips"]')].filter(vis).filter((e, i, a) => !a.some((o) => o !== e && o.contains(e))).map((e) => stripOf(e, 'chips')).filter((s) => s.tabs > 1);
  // --- the main content's words, empty / loading signs
  const main = [...document.querySelectorAll('section[id^="tab-"]')].filter(vis);
  const mainText = panel ? norm(panel.innerText) : norm(main.map((m) => m.innerText).join(' '));
  const loading = /(جارٍ|جاري|بيحمّل|بيحمل|loading|…\s*$)/i.test(mainText.slice(0, 400)) && mainText.split(' ').length < 25;
  const docH = panel ? Math.max(panel.scrollHeight, ...[...panel.querySelectorAll('*')].map((e) => e.scrollHeight)) : Math.max(de.scrollHeight, document.body.scrollHeight);
  const A = window.__atl;
  const m = {
    trueHeight: Math.round(docH),
    screens: Math.round((docH / VH) * 100) / 100,
    tapFirst: tappable.filter((c) => c.first && c.kind !== 'field' || c.first && c.kind === 'field').length,
    tapAll: tappable.length,
    primary: tappable.filter((c) => c.primary).length,
    primaryFirst: tappable.filter((c) => c.primary && c.first).length,
    darkButtons: tappable.filter((c) => c.dark).length,
    fontSizesFirst: fs1.size, fontWeightsFirst: fw1.size, textColorsFirst: co1.size, bgColorsFirst: bg1.size,
    fontSizesAll: fontSizes.size, textColorsAll: colors.size, bgColorsAll: bgs.size,
    pills: pills.length, pillPairs: pairs.size,
    minTap: tappable.length ? Math.min(...tappable.map((c) => Math.min(c.w, c.h))) : null,
    under44: tappable.filter((c) => Math.min(c.w, c.h) < 44).length,
    under44First: tappable.filter((c) => c.first && Math.min(c.w, c.h) < 44).length,
    fields,
    wordsFirst: words1, wordsAll: words,
    sideways, sticks, innerScrollers: scrollers,
    cutOff: cut.length, cutSamples: cut.slice(0, 6),
    tabStrips: strips.length, tabsMax: strips.reduce((a, s) => Math.max(a, s.tabs), 0), tabsOverflow: strips.filter((s) => s.overflow).length,
    chipGroups: chipGroups.length, chipsMax: chipGroups.reduce((a, s) => Math.max(a, s.tabs), 0),
    mainWords: mainText ? mainText.split(' ').length : 0,
    loadingSeen: loading,
    netErrors: A ? A.errs.slice() : [],
  };
  return { m, texts, controls, strips, chipGroups, mainSample: cap(mainText, 160) };
}

// ---------------------------------------------------------------- page actions
async function clickFirst(page, sel) {
  const l = page.locator(sel + ':visible').first();
  try { if (!(await l.count())) return false; await l.click({ timeout: 15000 }); return true; } catch (e) { return false; }
}
async function openOrder(page, code) {
  const q = page.locator('#of-q');
  try {
    if (!(await q.isVisible())) return false;
    await q.fill(code);
    await q.press('Enter').catch(() => {});
    await sleep(1200);
    const row = page.locator('tr.order-row, .order-row, .ord-card, [data-ship-toggle]').filter({ hasText: code }).first();
    const btn = row.locator('[data-ship-toggle]').first();
    if (await btn.count()) { await btn.click({ timeout: 15000 }); return true; }
    return await clickFirst(page, '[data-ship-toggle]');
  } catch (e) { return false; }
}

async function login(page, role) {
  await page.goto(BASE + '/admin', { waitUntil: 'load', timeout: 60000 });
  await page.waitForSelector('#username', { timeout: 30000 });
  await page.fill('#username', role.user);
  await page.fill('#password', role.pw);
  await page.locator('#password').press('Enter');
  await page.waitForSelector('#na-nav .na-link:not([hidden])', { state: 'attached', timeout: 60000 });
  await page.waitForFunction(() => !document.getElementById('dash').hidden, null, { timeout: 60000 });
  await settle(page);
}
async function setLang(page, lang) {
  const cur = await page.evaluate(() => document.documentElement.lang);
  if (cur === lang) return;
  await page.evaluate(() => document.querySelector('.na-top [data-lang-toggle]').click());
  await page.waitForFunction((l) => document.documentElement.lang === l, lang, { timeout: 30000 });
  await settle(page);
}
/** The role's menu, read from the page: [{tab, label, group}] in order. */
async function readMenu(page) {
  return page.evaluate(() => {
    const out = []; let group = '';
    for (const el of document.querySelectorAll('#na-nav > *')) {
      if (el.classList.contains('na-group')) { group = el.hidden ? '' : el.textContent.trim(); continue; }
      if (el.hidden || !el.dataset.tab) continue;
      const sp = el.querySelector('span:not(.na-badge)');
      out.push({ tab: el.dataset.tab, label: (sp ? sp.textContent : el.textContent).trim(), group });
    }
    return out;
  });
}
/** Go to a menu screen the way a person does: the side menu on a computer, the bottom bar or «المزيد» on a phone. Returns the path. */
async function gotoTab(page, tab, phone, moreLabel) {
  if (!phone) {
    const l = page.locator(`#na-nav .na-link[data-tab="${tab}"]:visible`);
    await l.click({ timeout: 20000 });
    return [];
  }
  const bar = page.locator(`#na-bottom [data-go="${tab}"]`);
  if (await bar.count()) { await bar.click({ timeout: 20000 }); return ['bar']; }
  await page.locator('#na-bottom [data-more]').click({ timeout: 20000 });
  await page.waitForSelector('#na-sheet', { timeout: 10000 });
  await page.locator(`#na-sheet [data-go="${tab}"]`).click({ timeout: 20000 });
  return ['more'];
}
/** Close anything left open (a window, the «المزيد» sheet) so the next step starts clean. */
async function resetUi(page) {
  for (let i = 0; i < 3; i++) {
    const open = await page.evaluate(() => !!document.querySelector('dialog[open], #na-sheet')).catch(() => false);
    if (!open) return;
    await page.keyboard.press('Escape');
    await sleep(300);
  }
}
async function closePanel(page) {
  await resetUi(page);
  for (let i = 0; i < 2; i++) {
    const open = await page.evaluate(() => !!document.querySelector('aside.na-panel:not([hidden])') && !!document.querySelector('aside.na-panel:not([hidden])').offsetParent || !!document.querySelector('aside.na-panel:not([hidden])'));
    if (!open) return;
    await page.keyboard.press('Escape');
    await sleep(500);
  }
}
async function maskInvites(page) {
  await page.evaluate(() => {
    const grey = (el) => { el.style.setProperty('background', '#9aa0a8', 'important'); el.style.setProperty('color', '#9aa0a8', 'important'); el.style.setProperty('border-radius', '4px'); };
    const inPreview = !!document.querySelector('#tab-preview:not([hidden])');
    const root = document.body;
    for (const el of root.querySelectorAll('code, kbd')) { el.textContent = '▇▇▇▇▇▇▇▇'; grey(el); }
    const re = /https?:\/\/\S+|\b[A-Z0-9]{8}\b/g;
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    for (let n; (n = tw.nextNode());) nodes.push(n);
    for (const n of nodes) {
      const p = n.parentElement;
      if (!p || /^(SCRIPT|STYLE)$/.test(p.tagName)) continue;
      const hit = inPreview ? re.test(n.nodeValue) : /https?:\/\/\S*(invite|setup|token|code)\S*/i.test(n.nodeValue);
      re.lastIndex = 0;
      if (hit) { n.nodeValue = n.nodeValue.replace(re, '▇▇▇▇▇▇▇▇'); if (inPreview && !/\s/.test(p.textContent.trim())) grey(p); }
    }
    for (const i of root.querySelectorAll('input, textarea')) if (/https?:\/\/\S*(invite|setup|token|code|\/p\/)/i.test(i.value || '')) { i.value = '▇▇▇▇▇▇▇▇'; grey(i); }
    for (const a of root.querySelectorAll('a[href]')) if (/invite|setup|code=|token/i.test(a.getAttribute('href')) && !/\s/.test((a.textContent || '').trim()) && (a.textContent || '').length > 12) { a.textContent = '▇▇▇▇▇▇▇▇'; grey(a); }
  });
}
/** Scroll once through the page so lazy pictures load, back to the top; wait for the pictures in the first part. */
async function warmUp(page, vh, scopePanel) {
  await page.evaluate(async ({ vh, scopePanel }) => {
    const sc = scopePanel ? [...document.querySelectorAll('aside.na-panel:not([hidden]) *')].find((e) => /(auto|scroll)/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 5) : null;
    const h = sc ? sc.scrollHeight : document.documentElement.scrollHeight;
    for (let y = vh; y < Math.min(h, 5000); y += vh) { if (sc) sc.scrollTop = y; else scrollTo(0, y); await new Promise((r) => setTimeout(r, 90)); }
    if (sc) sc.scrollTop = 0; else scrollTo(0, 0);
    const imgs = [...document.images].filter((i) => !i.complete);
    await Promise.race([Promise.all(imgs.map((i) => new Promise((r) => { i.addEventListener('load', r); i.addEventListener('error', r); }))), new Promise((r) => setTimeout(r, 4000))]);
  }, { vh, scopePanel });
}

// ---------------------------------------------------------------- one place
async function capture(ctx, page, place, run) {
  const { view, outDir } = run;
  const t0 = place.t0 !== undefined ? place.t0 : await mark(page);
  const st = await settle(page, t0);
  const isPanel = place.scope === 'panel';
  let hasPanel = false;
  if (isPanel) hasPanel = await page.evaluate(() => !!document.querySelector('aside.na-panel:not([hidden])'));
  const scope = isPanel && hasPanel ? 'panel' : 'page';
  let res;
  const doMeasure = async () => { await maskInvites(page); await page.evaluate(() => { scrollTo(0, 0); }); return page.evaluate(MEASURE, { scope }); };
  res = await doMeasure();
  // empty or still loading: wait once more and measure again
  if (res.m.loadingSeen || res.m.mainWords < 6) { await sleep(3000); await settle(page); res = await doMeasure(); }
  const nn = String(++run.n).padStart(2, '0');
  const base = `${nn}-${place.slug}`;
  const shotPath = path.join(outDir, base + '.webp');
  // picture
  await warmUp(page, view.height, scope === 'panel');
  await maskInvites(page);
  let png, trueH = res.m.trueHeight;
  if (scope === 'panel') {
    const extra = await page.evaluate(() => { const p = document.querySelector('aside.na-panel:not([hidden])'); const sc = [...p.querySelectorAll('*')].concat([p]).filter((e) => e.scrollHeight > e.clientHeight + 5 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)); return sc.length ? Math.max(...sc.map((e) => e.scrollHeight - e.clientHeight)) : 0; });
    const h = Math.min(view.height + extra, view.cap);
    await page.setViewportSize({ width: view.width, height: h });
    await sleep(500);
    png = await page.screenshot({ type: 'png' });
    trueH = view.height + extra;
    await page.setViewportSize({ width: view.width, height: view.height });
    await sleep(300);
  } else {
    trueH = await page.evaluate(() => Math.max(document.documentElement.scrollHeight, document.body.scrollHeight));
    const h = Math.min(trueH, view.cap);
    png = await page.screenshot({ type: 'png', fullPage: true, clip: { x: 0, y: 0, width: view.width, height: h } });
  }
  await sharp(png).webp({ quality: 60 }).toFile(shotPath);
  res.m.trueHeight = trueH;
  res.m.screens = Math.round((trueH / view.height) * 100) / 100;
  res.m.cutAtPx = trueH > view.cap ? view.cap : null;
  const errs = (await page.evaluate(() => window.__atl.errs.slice()).catch(() => [])).concat(run.pageErrors.splice(0));
  const status = errs.length ? 'error' : res.m.mainWords < 6 ? 'empty' : res.m.loadingSeen ? 'loading' : 'ok';
  const rec = {
    role: run.role.id, width: view.width, lang: run.lang, nn, place: place.slug, name: place.name, kind: place.kind,
    path: place.path, picture: path.relative(OUT, shotPath), dump: path.relative(OUT, shotPath).replace(/\.webp$/, '.json'),
    status, errors: errs.slice(0, 8), settleMs: st.ms, settleTimedOut: st.timedOut,
    ...res.m, strips: res.strips.map((s) => ({ kind: s.kind, tabs: s.tabs, overflow: !!s.overflow, labels: s.labels })), chipStrips: res.chipGroups.map((s) => ({ tabs: s.tabs, overflow: !!s.overflow, labels: s.labels.slice(0, 14) })),
    mainSample: res.mainSample,
  };
  delete rec.netErrors;
  fs.writeFileSync(shotPath.replace(/\.webp$/, '.json'), JSON.stringify({ meta: rec, texts: res.texts, controls: res.controls }, null, 1));
  run.records.push(rec);
  fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(run.records, null, 1));
  log(`${run.role.id}/${view.width}/${run.lang} ${base} ${status} h=${trueH} tap=${rec.tapFirst} ${st.ms}ms`);
  return rec;
}

function failure(run, place, why) {
  run.failures.push({ role: run.role.id, width: run.view.width, lang: run.lang, place: place.slug, name: place.name, path: place.path, why });
  run.records.push({ role: run.role.id, width: run.view.width, lang: run.lang, place: place.slug, name: place.name, kind: place.kind, path: place.path, status: 'failed', why });
  fs.writeFileSync(path.join(run.outDir, 'index.json'), JSON.stringify(run.records, null, 1));
  log(`${run.role.id}/${run.view.width}/${run.lang} ${place.slug} FAILED: ${why}`);
}

// ---------------------------------------------------------------- one run: a role, a width, a language
async function runOne(browser, role, view, lang) {
  const phone = view.width < 700;
  const outDir = path.join(OUT, role.id, String(view.width), lang);
  fs.mkdirSync(outDir, { recursive: true });
  for (const f of fs.readdirSync(outDir)) fs.unlinkSync(path.join(outDir, f));
  const ctx = await browser.newContext({ viewport: { width: view.width, height: view.height }, locale: lang === 'ar' ? 'ar-EG' : 'en-US', deviceScaleFactor: 1, isMobile: false, hasTouch: false });
  ctx.setDefaultTimeout(60000);
  await ctx.addInitScript(INIT);
  const page = await ctx.newPage();
  const run = { role, view, lang, outDir, n: 0, records: [], failures: [], pageErrors: [] };
  page.on('pageerror', (e) => run.pageErrors.push('pageerror ' + String(e.message).slice(0, 120)));
  page.on('console', (m) => { if (m.type() === 'error' && !/favicon|Failed to load resource: the server responded with a status of (401|403|404)/.test(m.text())) run.pageErrors.push('console ' + m.text().slice(0, 120)); });
  const started = Date.now();
  try {
    await login(page, role);
    if (lang !== 'ar') await setLang(page, lang);
    const menu = await readMenu(page);
    log(`${role.id}/${view.width}/${lang}: menu has ${menu.length} entries`);
    const moreWord = await page.evaluate(() => (document.querySelector('#na-bottom [data-more] span, #na-bottom [data-more]') || {}).textContent || '').catch(() => '');
    const strip0 = (s) => String(s).replace(/\s+/g, ' ').trim();
    const visited = new Set();
    async function visitStrips(basePlace, depth) {
      if (depth > 2) return;
      const strips = await page.evaluate(() => [...document.querySelectorAll('[role=tablist]')].filter((e) => e.checkVisibility && e.checkVisibility() && e.getBoundingClientRect().width > 20).map((e, i) => ({ i, labels: [...e.querySelectorAll('[role=tab], button')].filter((b) => b.checkVisibility() && !/arrow/.test(b.className) && !b.hasAttribute('aria-haspopup') && b.innerText.trim() && !/^[‹›]$/.test(b.innerText.trim())).map((b) => b.innerText.replace(/\s+/g, ' ').trim()), sel: [...e.querySelectorAll('[role=tab], button')].filter((b) => b.checkVisibility() && !/arrow/.test(b.className) && !b.hasAttribute('aria-haspopup') && b.innerText.trim() && !/^[‹›]$/.test(b.innerText.trim())).map((b) => b.getAttribute('aria-selected') === 'true' || /(^|\s)(on|active)(\s|$)/.test(b.className)) })));
      for (const s of strips) {
        const sig = basePlace.tab + '|' + s.labels.join('|');
        if (visited.has(sig) || s.labels.length < 2) continue;
        visited.add(sig);
        for (let j = 0; j < s.labels.length; j++) {
          if (s.sel[j]) continue; // the part already showing is the screen's own picture
          // the strip may have been drawn again: find it by its first labels, then the button by position
          const findInfo = () => page.evaluate(({ labels, j }) => {
            const lists = [...document.querySelectorAll('[role=tablist]')].filter((e) => e.checkVisibility && e.checkVisibility());
            for (const [si, e] of lists.entries()) {
              const bs = [...e.querySelectorAll('[role=tab], button')].filter((b) => b.checkVisibility() && !/arrow/.test(b.className) && !b.hasAttribute('aria-haspopup') && b.innerText.trim() && !/^[‹›]$/.test(b.innerText.trim()));
              const txt = bs.map((x) => x.innerText.replace(/\s+/g, ' ').trim());
              const jj = txt.indexOf(labels[j]);
              if (jj >= 0) {
                const b = bs[jj]; if (!b) return null; j = jj;
                const attr = [...b.attributes].find((a) => /^data-/.test(a.name) && a.name !== 'data-icon' && a.value);
                return { si, j, attr: attr ? attr.value : '', dis: b.disabled || b.getAttribute('aria-disabled') === 'true' };
              }
            }
            return null;
          }, { labels: s.labels, j });
          let info = await findInfo();
          if (!info && depth === 1) { await resetUi(page); await gotoTab(page, basePlace.tab, phone); await settle(page); info = await findInfo(); }
          const label = s.labels[j].replace(/\s*[٠-٩0-9]+\s*$/, '').replace(/الإدارة بس|Management only/, '').trim();
          const slug = `${basePlace.slug}--${slugify(info && info.attr) || 'p' + (j + 1)}`;
          const place = { slug, tab: basePlace.tab, name: `${basePlace.name} › ${label}`, kind: 'part', path: basePlace.path.concat([label]), scope: 'page' };
          if (!info) { failure(run, place, 'strip changed, button not found'); continue; }
          if (info.dis) { failure(run, place, 'tab is disabled'); continue; }
          try {
            const t0 = await mark(page);
            const btn = page.locator('[role=tablist]:visible').nth(info.si).locator('[role=tab], button').filter({ hasNotText: /^[‹›]$/ }).nth(info.j);
            await btn.click({ timeout: 20000 });
            place.t0 = t0;
            await capture(ctx, page, place, run);
          } catch (e) { failure(run, place, String(e.message).split('\n')[0].slice(0, 120)); }
          if (depth < 2) await visitStrips(place, depth + 1);
        }
      }
      // a «المزيد ▾» button inside a strip (phones): the other parts are in a small window
      const expSel = '[role=tablist] button[aria-haspopup="dialog"]';
      if (await page.locator(expSel + ':visible').count() && !visited.has(basePlace.tab + '|expander')) {
        visited.add(basePlace.tab + '|expander');
        const open = async () => { await page.locator(expSel + ':visible').first().click({ timeout: 15000 }); await page.waitForSelector('dialog[open]', { timeout: 8000 }); };
        let items = [];
        try {
          await open();
          items = await page.evaluate(() => [...document.querySelectorAll('dialog[open] button:not([data-sheet-close])')].map((b) => ({ label: b.innerText.replace(/\s+/g, ' ').replace(/الإدارة بس|Management only/, '').trim(), attr: (([...b.attributes].find((a) => /^data-/.test(a.name) && a.value) || {}).value) || '' })));
          await page.keyboard.press('Escape'); await sleep(300);
        } catch (e) { /* no window */ }
        for (const [k, it] of items.entries()) {
          const place = { slug: `${basePlace.slug}--${slugify(it.attr) || 'm' + (k + 1)}`, tab: basePlace.tab, name: `${basePlace.name} › ${it.label}`, kind: 'part', path: basePlace.path.concat(['المزيد ▾', it.label]), scope: 'page' };
          try {
            await open();
            const t0 = await mark(page);
            await page.locator('dialog[open] button:not([data-sheet-close])').nth(k).click({ timeout: 15000 });
            place.t0 = t0;
            await capture(ctx, page, place, run);
          } catch (e) { failure(run, place, String(e.message).split('\n')[0].slice(0, 120)); await resetUi(page); }
        }
      }
    }
    for (const it of menu) {
      const pathLabels = [];
      const screenPlace = { slug: it.tab, tab: it.tab, name: it.label, kind: 'screen', path: [it.group, it.label].filter(Boolean), scope: 'page' };
      try {
        await closePanel(page);
        const t0 = await mark(page);
        const via = await gotoTab(page, it.tab, phone);
        if (phone) screenPlace.path = [via[0] === 'more' ? moreWord.trim() || 'More' : 'Bottom bar', it.label];
        screenPlace.t0 = t0;
        await capture(ctx, page, screenPlace, run);
      } catch (e) { failure(run, screenPlace, String(e.message).split('\n')[0].slice(0, 140)); continue; }
      await visitStrips(screenPlace, 1);
      // panels that start on this screen
      for (const pn of PANELS.filter((x) => x.screen === it.tab)) {
        const place = { slug: pn.slug, tab: it.tab, name: pn.name, kind: 'panel', path: screenPlace.path.concat([pn.name]), scope: pn.slug.includes('order') || pn.slug === 'job-panel' ? 'panel' : 'page' };
        try {
          await closePanel(page);
          // a clean start: leave the screen and come back
          const other = menu.find((m) => m.tab !== it.tab);
          if (other) { await gotoTab(page, other.tab, phone); await settle(page); }
          await gotoTab(page, it.tab, phone);
          await settle(page);
          const t0 = await mark(page);
          const ok = await pn.open(page);
          if (!ok) { failure(run, place, 'nothing to open (no matching row or button)'); continue; }
          place.t0 = t0;
          await capture(ctx, page, place, run);
        } catch (e) { failure(run, place, String(e.message).split('\n')[0].slice(0, 140)); }
      }
    }
  } catch (e) {
    failure(run, { slug: 'run', name: 'run', kind: 'run', path: [] }, 'run stopped: ' + String(e.message).split('\n')[0].slice(0, 160));
  } finally {
    await ctx.close().catch(() => {});
  }
  log(`${role.id}/${view.width}/${lang}: ${run.records.filter((r) => r.picture).length} pictures, ${run.failures.length} failed, ${Math.round((Date.now() - started) / 1000)} s`);
  return run;
}

// ---------------------------------------------------------------- collect metrics.json from every run folder
function collect() {
  const recs = [];
  for (const role of fs.existsSync(OUT) ? fs.readdirSync(OUT) : []) {
    const rd = path.join(OUT, role);
    if (!fs.statSync(rd).isDirectory()) continue;
    for (const w of fs.readdirSync(rd)) for (const l of fs.readdirSync(path.join(rd, w))) {
      const f = path.join(rd, w, l, 'index.json');
      if (fs.existsSync(f)) recs.push(...JSON.parse(fs.readFileSync(f, 'utf8')));
    }
  }
  fs.mkdirSync(ATLAS_DIR, { recursive: true });
  fs.writeFileSync(path.join(ATLAS_DIR, 'metrics.json'), JSON.stringify(recs, null, 1));
  log('metrics.json:', recs.length, 'records,', recs.filter((r) => r.picture).length, 'pictures');
  return recs;
}

// ---------------------------------------------------------------- contact sheets
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
async function sheets() {
  const recs = JSON.parse(fs.readFileSync(path.join(ATLAS_DIR, 'metrics.json'), 'utf8')).filter((r) => r.picture);
  const dir = path.join(ATLAS_DIR, 'sheets');
  fs.mkdirSync(dir, { recursive: true });
  for (const f of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, f));
  const groups = {};
  for (const r of recs) (groups[`${r.role}-${r.width}-${r.lang}`] = groups[`${r.role}-${r.width}-${r.lang}`] || []).push(r);
  const made = [];
  for (const [key, list] of Object.entries(groups)) {
    const w = list[0].width;
    const phone = w < 700;
    const TW = phone ? 240 : 420, vh = phone ? 780 : 800;
    const TH = Math.round((vh * TW) / w);
    const LAB = 44, GAP = 10, cols = phone ? 6 : 4, perSheet = phone ? 12 : 12;
    for (let s = 0; s * perSheet < list.length; s++) {
      const part = list.slice(s * perSheet, (s + 1) * perSheet);
      const rows = Math.ceil(part.length / cols);
      const SW = cols * (TW + GAP) + GAP, SH = rows * (TH + LAB + GAP) + GAP;
      const comps = [];
      let svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${SW}" height="${SH}"><rect width="100%" height="100%" fill="#e8eaee"/>`;
      for (const [i, r] of part.entries()) {
        const x = GAP + (i % cols) * (TW + GAP), y = GAP + Math.floor(i / cols) * (TH + LAB + GAP);
        const img = await sharp(path.join(OUT, r.picture)).extract({ left: 0, top: 0, width: w, height: Math.min(vh, (await sharp(path.join(OUT, r.picture)).metadata()).height) }).resize({ width: TW }).png().toBuffer();
        const meta = await sharp(img).metadata();
        comps.push({ input: img, left: x, top: y });
        const mark = r.status !== 'ok' ? ` [${r.status}]` : '';
        svg += `<rect x="${x - 1}" y="${y - 1}" width="${TW + 2}" height="${meta.height + 2}" fill="none" stroke="#9aa0a8"/>`;
        svg += `<text x="${x}" y="${y + TH + 15}" font-family="DejaVu Sans, sans-serif" font-size="12" font-weight="bold" fill="#111">${esc(`${r.nn} ${r.place}${mark}`).slice(0, phone ? 34 : 60)}</text>`;
        svg += `<text x="${x}" y="${y + TH + 31}" font-family="DejaVu Sans, sans-serif" font-size="11" fill="#444">${esc(String(r.name).slice(0, phone ? 34 : 60))}</text>`;
      }
      svg += '</svg>';
      const base = await sharp({ create: { width: SW, height: SH, channels: 3, background: '#e8eaee' } }).composite(comps).png().toBuffer();
      let q = 70, buf;
      for (; q >= 25; q -= 10) { buf = await sharp(base).composite([{ input: Buffer.from(svg), left: 0, top: 0 }]).webp({ quality: q }).toBuffer(); if (buf.length < 390 * 1024) break; }
      const file = `${key}-${s + 1}.webp`;
      fs.writeFileSync(path.join(dir, file), buf);
      made.push({ file, key, from: part[0].nn, to: part[part.length - 1].nn, kb: Math.round(buf.length / 1024), q });
    }
  }
  fs.writeFileSync(path.join(dir, 'index.json'), JSON.stringify(made, null, 1));
  log('sheets:', made.length, 'largest', Math.max(...made.map((m) => m.kb)), 'KB');
  return made;
}

function report() { throw new Error('report: not written yet'); }

// ---------------------------------------------------------------- main
(async () => {
  if (args.collect) return void collect();
  if (args.sheets) return void (await sheets());
  if (args.report) return void report();
  const only = args.role && args.role !== 'all' ? [ROLE_ALIAS[args.role] || args.role] : null;
  const roles = ROLES.filter((r) => !only || only.includes(r.id));
  const widths = args.width ? [Number(args.width)] : [360, 1366];
  const langs = args.lang ? [args.lang] : ['ar', 'en'];
  const plan = [];
  for (const lang of langs) {
    const rs = lang === 'ar' ? roles : roles.filter((r) => r.id === 'management');
    for (const r of lang === 'ar' ? rs.slice().sort((a, b) => (a.id === 'management' ? -1 : b.id === 'management' ? 1 : 0)) : rs) for (const w of widths) {
      if (lang === 'en' && w === 1366 && args['skip-en-desktop']) continue;
      plan.push([r, VIEW[w], lang]);
    }
  }
  const browser = await chromium.launch();
  const failures = [];
  try {
    for (const [r, v, l] of plan) {
      let run = null;
      for (let attempt = 0; attempt < 2; attempt++) {
        run = await runOne(browser, r, v, l);
        if (run.records.some((x) => x.picture)) break;
        log('nothing captured, retrying once');
      }
      failures.push(...run.failures);
      collect();
    }
  } finally {
    await browser.close().catch(() => {});
  }
  fs.writeFileSync(path.join(OUT, 'failures-last-run.json'), JSON.stringify(failures, null, 1));
  collect();
})().catch((e) => { console.error(e); process.exit(1); });
