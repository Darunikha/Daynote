import test from 'node:test';
import assert from 'node:assert/strict';
import { layoutFromPage, pageFromLayout } from '../src/scrapbook/layouts.js';

const page = {
  id: 'p1',
  background: 'pink-gingham',
  elements: [
    { id: 'a', type: 'image', src: '/api/upload/files/x', caption: 'us', x: 5, y: 6, w: 100, h: 100, rotation: 3 },
    { id: 'b', type: 'text', text: 'a secret', x: 1, y: 1, w: 50, h: 20, size: 30, font: 'script' },
    { id: 'c', type: 'sticker', variant: 'my-sticker', src: '/api/upload/files/y' },
    { id: 'd', type: 'calendar', month: '2026-08' },
    { id: 'e', type: 'tracker', variant: 'stars', value: 80 },
  ],
};

test('clearing photos and writing leaves places for new ones, where they were', () => {
  const { elements, background } = layoutFromPage(page, { keepText: false, keepPhotos: false });
  assert.equal(background, 'pink-gingham');
  assert.ok(!JSON.stringify(elements).includes('secret'));
  assert.deepEqual(elements[0], { ...page.elements[0], src: '', caption: '' });
  assert.deepEqual(elements[1], { ...page.elements[1], text: '', placeholder: 'Write here…' });
  assert.equal(elements[2].src, '/api/upload/files/y');
  assert.equal(elements[4].value, 0);
});

test('a photo caption is only kept along with both its photo and the writing', () => {
  const caption = (keepText, keepPhotos) => layoutFromPage(page, { keepText, keepPhotos }).elements[0].caption;
  assert.deepEqual([caption(true, true), caption(true, false), caption(false, true)], ['us', '', '']);
  assert.deepEqual(layoutFromPage(page, { keepText: true, keepPhotos: true }), page);
});

test('a page from a layout has its own ids and the right month', () => {
  const made = pageFromLayout({ page }, '2027-01-15');
  assert.equal(made.elements[3].month, '2027-01');
  assert.equal(page.elements[3].month, '2026-08');
  assert.notEqual(made.id, page.id);
  assert.ok(made.elements.every((el, i) => el.id !== page.elements[i].id));
});
