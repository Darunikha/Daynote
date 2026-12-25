import test from 'node:test';
import assert from 'node:assert/strict';
import { boundsOf, centerOf, normalizeAngle, reorder, resizeElement, rotateVector, strokeToElement } from '../src/scrapbook/model.js';
import { initialScrapbook, scrapbookReducer as reduce } from '../src/scrapbook/useScrapbook.js';
import { TEMPLATES } from '../src/scrapbook/templates.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 0.01, `${a} is not close to ${b}`);
const cornerOf = (el, sx, sy) => {
  const c = centerOf(el);
  const v = rotateVector((sx * el.w) / 2, (sy * el.h) / 2, el.rotation);
  return { x: c.x + v.x, y: c.y + v.y };
};

test('resizing keeps the opposite corner still at any rotation', () => {
  for (const rotation of [0, 30, -75, 180]) {
    const el = { x: 100, y: 80, w: 200, h: 120, rotation };
    const after = { ...resizeElement(el, 1, 1, 40, 25, false), rotation };
    near(cornerOf(after, -1, -1).x, cornerOf(el, -1, -1).x);
    near(cornerOf(after, -1, -1).y, cornerOf(el, -1, -1).y);
  }
});

test('a proportional resize keeps the shape and never collapses', () => {
  const el = { x: 0, y: 0, w: 200, h: 100, rotation: 0 };
  const big = resizeElement(el, 1, 1, 100, 50, true);
  near(big.w / big.h, 2);
  const tiny = resizeElement(el, 1, 1, -900, -900, true);
  assert.ok(tiny.w >= 14 && tiny.h >= 14);
  near(tiny.w / tiny.h, 2);
});

test('bounds and angles', () => {
  const b = boundsOf({ x: 0, y: 0, w: 100, h: 40, rotation: 90 });
  near(b.w, 40);
  near(b.h, 100);
  assert.equal(normalizeAngle(190), -170);
  assert.equal(normalizeAngle(-190), 170);
});

test('layering moves a group without changing its own order', () => {
  const list = ['a', 'b', 'c', 'd'].map((id) => ({ id }));
  const ids = (l) => l.map((e) => e.id).join('');
  assert.equal(ids(reorder(list, ['a', 'b'], 'forward')), 'cabd');
  assert.equal(ids(reorder(list, ['c', 'd'], 'backward')), 'acdb');
  assert.equal(ids(reorder(list, ['c', 'd'], 'forward')), 'abcd');
  assert.equal(ids(reorder(list, ['a'], 'front')), 'bcda');
  assert.equal(ids(reorder(list, ['d'], 'back')), 'dabc');
});

test('a single dot is still a drawing', () => {
  const el = strokeToElement([{ x: 50, y: 50 }], '#000000', 4, 'pen');
  assert.equal(el.points.length, 2);
  assert.ok(el.w >= 14 && el.h >= 14);
});

test('one gesture is one undo step, and undoing to the saved version is not unsaved', () => {
  let s = initialScrapbook({ pages: [0] });
  const change = (v, key, at = 0) => reduce(s, { type: 'change', update: () => v, key, at });
  s = change([1], 'gesture-1');
  s = change([2], 'gesture-1', 99999);
  s = change([3], 'gesture-2');
  assert.equal(s.past.length, 2);
  s = reduce(s, { type: 'undo' });
  assert.deepEqual(s.pages, [2]);
  s = reduce(s, { type: 'undo' });
  assert.equal(s.pages, s.saved);
  s = reduce(s, { type: 'redo' });
  assert.deepEqual(s.pages, [2]);
});

test('measuring text is neither an undo step nor an unsaved change', () => {
  const s = reduce(initialScrapbook({ pages: [0] }), { type: 'settle', update: () => [1] });
  assert.equal(s.past.length, 0);
  assert.equal(s.pages, s.saved);
});

test('changes made while a save is running stay unsaved', () => {
  let s = reduce(initialScrapbook({ pages: [0] }), { type: 'change', update: () => [1], at: 0 });
  const sent = s.pages;
  s = reduce(s, { type: 'change', update: () => [2], at: 1 });
  s = reduce(s, { type: 'saved', pages: sent });
  assert.notEqual(s.pages, s.saved);
});

test('every layout builds, for every month', () => {
  for (const t of TEMPLATES) {
    for (let m = 0; m < 12; m += 1) {
      const page = t.build(new Date(2026, m, 15));
      assert.equal(new Set(page.elements.map((e) => e.id)).size, page.elements.length);
    }
  }
});
