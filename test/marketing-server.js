'use strict';

/**
 * Tests only: the real shop (createApp) with the «التسويق» routes in front of it, wired the way src/app.js will wire
 * them (the [MERGE] issue's list: mount before the pages; the order's source; the page policy). Until the main chat
 * wires src/app.js (this branch must not edit it), the Marketing tests run against this. The gate stands in for
 * src/app.js's adminGate: who is signed in (the Management password or a team member), and the route's permission
 * from src/roles.js, as adminGate decides it.
 */
const express = require('express');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { createApp } = require('../src/app');
const roles = require('../src/roles');
const security = require('../src/security');
const marketingRoutes = require('../src/marketing-routes');

const OPEN_LIMITS = Object.fromEntries(['designs', 'designsAll', 'orders', 'shares', 'artwork', 'draftSave'].map((k) => [k, [{ max: 1e6, ms: 1000 }]]));

/** An outer app: the Marketing routes, then the shop. `options`: more createApp options. */
function buildApp(options = {}) {
  const dataDir = options.dataDir || fs.mkdtempSync(path.join(os.tmpdir(), 'pod-mk-'));
  // (As test/e2e/helpers.js: an order placed through the server without a way to pay arrives paid; paying in advance
  // is the only way, so the test shop gets where to pay below.)
  const inner = createApp({ ordersArrivePaid: true, dataDir, adminPassword: 'secret', limits: OPEN_LIMITS, cleanupEvery: 0, ...options, dataDir });
  // (Once src/app.js mounts the routes itself, the shop is used as it is.)
  if (inner.locals.marketing) return { app: inner, inner, store: inner.locals.store, dataDir, marketing: inner.locals.marketing };
  return { ...wrap(inner, dataDir), dataDir };
}

/** The shop `inner` with the Marketing routes in front: { app, inner, store, marketing }. */
function wrap(inner, dataDir) {
  const { store, auth } = inner.locals;
  const outer = express();
  outer.set('trust proxy', 1);
  outer.disable('x-powered-by');
  const HttpError = class extends Error { constructor(status, code) { super(code); this.status = status; this.code = code; } };
  const guard = (req, res, next) => {
    store.sync();
    const token = security.bearer(req);
    let who = null;
    if (auth.verify(token)) who = { id: 'owner', roles: ['owner'], role: 'owner', perms: roles.permsOf(['owner']) };
    else {
      const u = auth.verifyStaff(token, (store.db.staff || []).filter((x) => x.active !== false && x.hash));
      if (u) { const rs = roles.rolesOf(u); who = { id: u.id, roles: rs, role: roles.mainRole(rs), perms: roles.permsOf(rs) }; }
    }
    if (!who) return res.status(401).json({ error: 'signInAgain' });
    const route = roles.routeOf(req.method, req.route.path);
    const ok = route.perm === 'owner-only' ? who.role === 'owner' : !route.perm || who.perms.has(route.perm);
    if (!ok) return res.status(403).json({ error: 'noPermission' });
    req.adminWho = who;
    return next();
  };
  const mk = marketingRoutes.mount(outer, { store, dataDir, guard, HttpError });
  // (src/app.js: the order keeps its source, as the [MERGE] issue asks: `source: marketing.cleanSource(req.body.source)`.)
  outer.post('/api/orders', express.json({ limit: '100kb' }), (req, res, next) => {
    const src = mk.cleanSource(req.body && req.body.source);
    if (src) {
      const send = res.json.bind(res);
      res.json = (body) => {
        if (body && body.id && res.statusCode < 300) store.mutate((db) => { const o = (db.orders || []).find((x) => x.id === body.id); if (o) o.source = src; });
        return send(body);
      };
    }
    // (The body was read here: the shop's own body reader sees req._body and keeps it.)
    next();
  });
  // (Stage 2, src/app.js POST /api/designs: a design saved for the cart keeps today's visitor key: `cartKey:
  // marketing.visitorKey(req)` in the design record.)
  outer.post('/api/designs', (req, res, next) => {
    const key = mk.visitorKey(req);
    const send = res.json.bind(res);
    res.json = (body) => {
      if (body && body.id && res.statusCode === 201) store.mutate((db) => { if (db.designs[body.id]) db.designs[body.id].cartKey = key; });
      return send(body);
    };
    next();
  });
  // (Stage 3, src/app.js POST /api/admin/expenses: an expense of type «إعلانات» keeps its channel and campaign:
  // `Object.assign(expense, marketing.adFields(req.body, expense.category))` before it is saved.)
  outer.post('/api/admin/expenses', express.json(), (req, res, next) => {
    const extra = mk.adFields(req.body, req.body && req.body.category);
    const send = res.json.bind(res);
    res.json = (body) => {
      if (body && body.id && res.statusCode === 201 && Object.keys(extra).length) store.mutate((db) => { const e = (db.expenses || []).find((x) => x.id === body.id); if (e) Object.assign(e, extra); });
      return send(body && body.id ? { ...body, ...extra } : body);
    };
    next();
  });
  // (src/app.js sendPage: the page policy with the tools that are on.)
  outer.use((req, res, next) => {
    const set = res.set.bind(res);
    res.set = (k, v) => (k === 'Content-Security-Policy' && typeof v === 'string' && v.includes("script-src 'self'") ? set(k, mk.csp(v)) : v === undefined ? set(k) : set(k, v));
    next();
  });
  outer.use(inner);
  return { app: outer, inner, store, marketing: mk };
}

/** The outer app on a free port: { base, dataDir, store, marketing, close() }. */
async function startServer(options = {}) {
  const b = buildApp(options);
  const server = await new Promise((resolve) => { const s = b.app.listen(0, '127.0.0.1', () => resolve(s)); });
  const base = `http://127.0.0.1:${server.address().port}`;
  if (!options.noPayDetails) {
    const { token } = await (await fetch(`${base}/api/admin/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'secret' }) })).json();
    await fetch(`${base}/api/admin/pay-settings`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify({ wallet: '01012345678', instapay: 'shop@instapay', holdHours: 48 }) });
  }
  return {
    ...b,
    base,
    async close() {
      b.marketing.close();
      if (server.closeAllConnections) server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      fs.rmSync(b.dataDir, { recursive: true, force: true });
    },
  };
}

module.exports = { buildApp, startServer, wrap };
