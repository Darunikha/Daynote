const test = require('node:test');
const assert = require('node:assert/strict');
const {
  MAX_ELEMENTS,
  cleanScrapbook,
  scrapbookProblem,
  scrapbookText,
  scrapbookFiles,
  scrapbookCover,
  isImageSrc,
} = require('../utils/scrapbook');
const { sniffImageType } = require('../config/fileStore');

const FILE = `/api/upload/files/${'a'.repeat(48)}`;
const wrap = (...elements) => ({ pages: [{ id: 'p1', background: 'pink-gingham', elements }] });
const first = (el) => cleanScrapbook(wrap(el)).pages[0].elements[0];

test('keeps position, size, rotation, styling and layer order', () => {
  const a = { id: 'a', type: 'sticker', variant: 'heart', x: 10.5, y: -20, w: 80, h: 70, rotation: -12.25 };
  const b = { id: 'b', type: 'tape', variant: 'zigzag', pattern: 'gingham', color: '#E8B4B8', x: 1, y: 2, w: 3000, h: 30, rotation: 4 };
  const { pages } = cleanScrapbook(wrap(a, b));
  assert.equal(pages[0].background, 'pink-gingham');
  assert.deepEqual(pages[0].elements[0], a);
  assert.deepEqual(pages[0].elements.map((e) => e.id), ['a', 'b']);
  assert.equal(pages[0].elements[1].w, 2400);
});

test('drops unknown types, unknown fields and unsafe values', () => {
  assert.equal(cleanScrapbook(wrap({ type: 'script' })).pages[0].elements.length, 0);
  const el = first({ id: 'x', type: 'shape', onclick: 'x', color: 'red;background:url(x)', x: 'NaN' });
  assert.equal(el.onclick, undefined);
  assert.equal(el.color, undefined);
  assert.equal(el.x, 0);
});

test('only accepts stored files and https images', () => {
  assert.ok(isImageSrc(FILE));
  assert.ok(isImageSrc('https://res.cloudinary.com/demo/a.jpg'));
  for (const bad of ['javascript:alert(1)', 'data:image/svg+xml,x', 'http://a.b/c.jpg', 'blob:http://x/1', '/api/journals']) {
    assert.equal(first({ type: 'image', src: bad }).src, '', bad);
  }
});

test('refuses rather than trims when a page is over the limit', () => {
  const many = Array.from({ length: MAX_ELEMENTS + 1 }, () => ({ type: 'shape' }));
  assert.match(scrapbookProblem(wrap(...many)), /up to/);
  assert.match(scrapbookProblem(wrap({ type: 'text', text: 'x'.repeat(5001) })), /characters/);
  assert.match(scrapbookProblem({ pages: [] }), /could not be read/);
  assert.equal(scrapbookProblem(wrap({ type: 'text', text: 'hi' })), null);
});

test('text reads top to bottom and includes captions but not placeholders', () => {
  const book = cleanScrapbook(
    wrap(
      { type: 'text', text: 'second', y: 200 },
      { type: 'text', text: 'first', y: 10 },
      { type: 'text', text: '', placeholder: 'Write here', y: 0 },
      { type: 'image', caption: 'the beach', y: 300 }
    )
  );
  assert.equal(scrapbookText(book), 'first\n\nsecond\n\nthe beach');
});

test('finds stored files and trims lists to the cover page', () => {
  const book = cleanScrapbook({
    pages: [wrap({ type: 'image', src: FILE }).pages[0], { id: 'p2', elements: [{ type: 'image', src: 'https://a.b/c.png' }] }],
  });
  assert.deepEqual(scrapbookFiles({ imageUrl: FILE, scrapbook: book }), ['a'.repeat(48)]);
  assert.equal(scrapbookCover(book).pages.length, 1);
  assert.equal(scrapbookCover(book).pageCount, 2);
  assert.equal(scrapbookCover(undefined), undefined);
});

test('image type comes from the bytes, and SVG is refused', () => {
  assert.equal(sniffImageType(Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(12)])), 'image/png');
  assert.equal(sniffImageType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg">')), null);
});

test('an uploaded sticker keeps its picture, and only a safe one', () => {
  const mine = first({ type: 'sticker', variant: 'my-sticker', src: FILE });
  assert.equal(mine.src, FILE);
  assert.equal(first({ type: 'sticker', variant: 'my-sticker', src: 'javascript:alert(1)' }).src, undefined);
  assert.equal(first({ type: 'tape', src: FILE }).src, undefined);
  assert.deepEqual(scrapbookFiles({ scrapbook: { pages: [{ elements: [mine] }] } }), ['a'.repeat(48)]);
});
