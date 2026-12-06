'use strict';

// QA #369: a work plan's step must be one of the item's methods: a mug (sublimation) gets no embroidery step, from the
// dialog («ضيف مرحلة» starts with one of its own methods) or from the server (planSteps). A T-shirt keeps print, then
// embroidery. QA #370: after a send on a phone, the message line takes its own full line.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const plans = require('../src/plans');

const mug = { productId: 'mug', process: 'sublimation', sides: [{ id: 'wrap', process: 'sublimation' }], copies: 1 };
const shirt = { productId: 'tshirt', process: 'dtf', sides: [{ id: 'front' }, { id: 'back' }], copies: 3 };

test('#369: the methods a step may use fit the item; the server refuses embroidery on a mug', () => {
  assert.ok(!plans.stepMethods(mug).includes('embroidery'));
  assert.deepStrictEqual(plans.stepMethods(mug), ['sublimation', 'uv']);
  assert.ok(plans.stepMethods(shirt).includes('embroidery'));
  // (A DTF film's own plan, film then heat pressing (#240), stays allowed.)
  assert.ok(plans.stepMethods(shirt).includes('press'));
  assert.strictEqual(plans.cleanPlan(shirt, { parts: [{ lines: [{ key: 0, qty: 3 }] }], steps: [{ process: 'dtf', sides: ['front'] }, { process: 'press', sides: ['front'] }] }, 3).steps[1].process, 'press');
  const parts = [{ lines: [{ key: 0, qty: 1 }] }];
  assert.throws(() => plans.cleanPlan(mug, { parts, steps: [{ process: 'sublimation', sides: ['wrap'] }, { process: 'embroidery', sides: ['wrap'] }] }, 1), (e) => e.code === 'planStepMethod');
  assert.strictEqual(plans.cleanPlan(mug, { parts, steps: [{ process: 'sublimation', sides: ['wrap'] }, { process: 'uv', sides: ['wrap'] }] }, 1).steps.length, 2);
  assert.strictEqual(plans.cleanPlan(shirt, { parts: [{ lines: [{ key: 0, qty: 3 }] }], steps: [{ process: 'dtf', sides: ['back'] }, { process: 'embroidery', sides: ['front'] }] }, 3).steps[1].process, 'embroidery');
});

test('#369: «ضيف مرحلة» starts with one of the item\'s own methods; #370: the send message on its own line on a phone', () => {
  const js = fs.readFileSync(path.join(__dirname, '../public/js/admin.js'), 'utf8');
  assert.doesNotMatch(js, /st\.steps\.push\(\{ process: 'embroidery'/);
  assert.match(js, /const keys = stepKeysFor\(item\);/);
  const css = fs.readFileSync(path.join(__dirname, '../public/css/admin-orders.css'), 'utf8');
  assert.match(css, /@media \(max-width: 600px\) \{\s*\.send-panel \.send-msg \{ flex-basis: 100%; \}/);
});
