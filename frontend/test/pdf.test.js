import test from 'node:test';
import assert from 'node:assert/strict';
import { fileNameFrom, imagesToPdf } from '../src/scrapbook/pdf.js';

test('every object in the PDF is where its index says', () => {
  const bytes = new Uint8Array([0xff, 0xd8, 0x80, 0xfe, 0xff, 0xd9]);
  const pdf = Buffer.from(imagesToPdf([1, 2, 3].map(() => ({ bytes, width: 2400, height: 1440 })))).toString('latin1');
  assert.ok(pdf.startsWith('%PDF-1.4'));
  assert.match(pdf, /\/Count 3 /);
  assert.equal(pdf.match(/MediaBox \[0 0 720 432\]/g).length, 3);
  const start = Number(pdf.match(/startxref\n(\d+)/)[1]);
  assert.ok(pdf.slice(start).startsWith('xref\n0 12\n'));
  const offsets = [...pdf.slice(start).matchAll(/(\d{10}) 00000 n /g)].map((m) => Number(m[1]));
  assert.equal(offsets.length, 11);
  offsets.forEach((offset, i) => assert.ok(pdf.slice(offset).startsWith(`${i + 1} 0 obj`)));
});

test('titles become safe file names', () => {
  assert.equal(fileNameFrom('Day 1/2: "sea" & sun?'), 'Day 1 2 sea & sun');
  assert.equal(fileNameFrom('..'), 'Daynote page');
  assert.equal(fileNameFrom('கடல் 🌊'), 'கடல் 🌊');
});
