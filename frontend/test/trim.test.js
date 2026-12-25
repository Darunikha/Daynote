import test from 'node:test';
import assert from 'node:assert/strict';
import { visibleBounds } from '../src/scrapbook/trim.js';

const pixels = (rows) => new Uint8ClampedArray(rows.flat().flatMap((alpha) => [0, 0, 0, alpha]));

test('finds the box around what can be seen', () => {
  const data = pixels([
    [0, 0, 0, 5],
    [0, 255, 0, 0],
    [0, 0, 90, 0],
  ]);
  assert.deepEqual(visibleBounds(data, 4, 3), { x: 1, y: 1, w: 2, h: 2 });
});

test('a solid picture is left whole and an empty one is reported', () => {
  assert.deepEqual(visibleBounds(pixels([[255, 255]]), 2, 1), { x: 0, y: 0, w: 2, h: 1 });
  assert.equal(visibleBounds(pixels([[0, 0]]), 2, 1), null);
});
