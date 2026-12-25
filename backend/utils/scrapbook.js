/**
 * Validation for scrapbook pages (the freeform canvas saved with a journal
 * entry). Elements are deliberately stored loosely - the editor owns which
 * sticker or tape designs exist - so everything is cleaned here instead: only
 * known fields survive, numbers are clamped, and colours and image addresses
 * have to look like colours and image addresses.
 *
 * Layer order is the order of the `elements` array, back to front.
 */
const PAGE_WIDTH = 1200;
const PAGE_HEIGHT = 720;

const MAX_PAGES = 40;
const MAX_ELEMENTS = 200;
const MAX_TEXT = 5000;
const MAX_POINTS = 4000; // x,y pairs, flattened

const ELEMENT_TYPES = ['text', 'image', 'sticker', 'tape', 'paper', 'shape', 'drawing', 'calendar', 'tracker'];
const TEXT_FONTS = ['clean', 'serif', 'handwritten', 'typewriter', 'script', 'print', 'elegant'];
const ALIGNMENTS = ['left', 'center', 'right'];

const COLOR_RE = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const SLUG_RE = /^[a-z0-9:-]{1,48}$/;
const ID_RE = /^[\w:-]{1,64}$/;
const FILE_URL_RE = /^\/api\/upload\/files\/([a-f0-9]{32,64})$/;

const num = (value, min, max, fallback) =>
  Number.isFinite(value) ? Math.min(max, Math.max(min, Math.round(value * 100) / 100)) : fallback;
const str = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '');
const slug = (value, fallback = '') => (typeof value === 'string' && SLUG_RE.test(value) ? value : fallback);

/** Uploads stored by this server, or an https address (Cloudinary). Never data: or javascript:. */
const isImageSrc = (value) =>
  typeof value === 'string' && value.length <= 600 && (FILE_URL_RE.test(value) || /^https:\/\/[^\s"'<>]+$/i.test(value));

const cleanElement = (el, index) => {
  if (!el || typeof el !== 'object' || !ELEMENT_TYPES.includes(el.type)) return null;

  const out = {
    id: typeof el.id === 'string' && ID_RE.test(el.id) ? el.id : `el-${Date.now()}-${index}`,
    type: el.type,
    // Elements may hang off the edge of the page, but not wander off for good.
    x: num(el.x, -PAGE_WIDTH, PAGE_WIDTH * 2, 0),
    y: num(el.y, -PAGE_HEIGHT * 2, PAGE_HEIGHT * 3, 0),
    w: num(el.w, 4, PAGE_WIDTH * 2, 100),
    h: num(el.h, 4, PAGE_HEIGHT * 6, 100),
    rotation: num(el.rotation, -360, 360, 0),
  };

  if (slug(el.variant)) out.variant = el.variant;
  if (slug(el.pattern)) out.pattern = el.pattern;
  if (typeof el.color === 'string' && COLOR_RE.test(el.color)) out.color = el.color;
  if (typeof el.fill === 'string' && COLOR_RE.test(el.fill)) out.fill = el.fill;
  if (Number.isFinite(el.strokeWidth)) out.strokeWidth = num(el.strokeWidth, 0, 60, 3);

  if (el.type === 'text') {
    out.text = str(el.text, MAX_TEXT);
    if (el.placeholder) out.placeholder = str(el.placeholder, 160);
    out.font = TEXT_FONTS.includes(el.font) ? el.font : 'handwritten';
    out.size = num(el.size, 8, 240, 26);
    out.align = ALIGNMENTS.includes(el.align) ? el.align : 'left';
    out.bold = Boolean(el.bold);
    out.italic = Boolean(el.italic);
    if (Number.isFinite(el.minH)) out.minH = num(el.minH, 0, PAGE_HEIGHT * 2, 0);
  }
  if (el.type === 'image') {
    out.src = isImageSrc(el.src) ? el.src : '';
    out.caption = str(el.caption, 120);
  }
  // One of the user's own stickers: a picture instead of a built-in drawing.
  if (el.type === 'sticker' && isImageSrc(el.src)) out.src = el.src;
  if (el.type === 'drawing') {
    const points = Array.isArray(el.points) ? el.points.filter(Number.isFinite) : [];
    out.points = points.slice(0, MAX_POINTS - (MAX_POINTS % 2)).map((p) => num(p, -100, 1100, 0));
    if (out.points.length < 2) return null;
  }
  if (el.type === 'calendar') {
    out.month = /^\d{4}-(0[1-9]|1[0-2])$/.test(el.month) ? el.month : new Date().toISOString().slice(0, 7);
  }
  if (el.type === 'tracker') out.value = num(el.value, 0, 100, 0);

  return out;
};

/** Returns a clean copy of a scrapbook, or null when there isn't one to save. */
const cleanScrapbook = (input) => {
  if (!input || typeof input !== 'object' || !Array.isArray(input.pages)) return null;

  const pages = input.pages
    .filter((p) => p && typeof p === 'object')
    .slice(0, MAX_PAGES)
    .map((page, i) => ({
      id: typeof page.id === 'string' && ID_RE.test(page.id) ? page.id : `page-${Date.now()}-${i}`,
      background: slug(page.background, 'warm-cream'),
      elements: (Array.isArray(page.elements) ? page.elements : [])
        .slice(0, MAX_ELEMENTS)
        .map(cleanElement)
        .filter(Boolean),
    }));

  return pages.length ? { version: 1, pages } : null;
};

/**
 * Why a scrapbook can't be saved as sent, or null. Being over a limit is an
 * error rather than a silent trim, so nobody loses part of a page.
 */
const scrapbookProblem = (input) => {
  if (!input || typeof input !== 'object' || !Array.isArray(input.pages) || !input.pages.length) {
    return 'That scrapbook page could not be read';
  }
  if (input.pages.length > MAX_PAGES) return `An entry can hold up to ${MAX_PAGES} pages`;
  for (const page of input.pages) {
    const elements = Array.isArray(page?.elements) ? page.elements : [];
    if (elements.length > MAX_ELEMENTS) return `A page can hold up to ${MAX_ELEMENTS} pieces`;
    if (elements.some((el) => typeof el?.text === 'string' && el.text.length > MAX_TEXT)) {
      return `A single piece of text can be up to ${MAX_TEXT} characters`;
    }
  }
  return null;
};

/** Everything written on the pages, top to bottom, so search and previews keep working. */
const scrapbookText = (scrapbook) =>
  (scrapbook?.pages || [])
    .flatMap((page) =>
      [...page.elements]
        .sort((a, b) => a.y - b.y || a.x - b.x)
        .map((el) => (el.type === 'text' ? el.text : el.type === 'image' ? el.caption : ''))
    )
    .map((t) => (t || '').trim())
    .filter(Boolean)
    .join('\n\n');

/** The stored file an address points at, or undefined when it lives elsewhere. */
const fileNameOf = (url) => FILE_URL_RE.exec(url || '')?.[1];

/** Names of files this server stores that the entry points at. */
const scrapbookFiles = (entry) => {
  const urls = [
    entry?.imageUrl,
    ...(entry?.scrapbook?.pages || []).flatMap((p) => (p.elements || []).map((el) => el.src)),
  ];
  return [...new Set(urls.map(fileNameOf).filter(Boolean))];
};

/** Lists only need the cover, not every page of every entry. */
const scrapbookCover = (scrapbook) =>
  scrapbook?.pages?.length
    ? { version: scrapbook.version, pageCount: scrapbook.pages.length, pages: scrapbook.pages.slice(0, 1) }
    : undefined;

module.exports = {
  MAX_PAGES,
  MAX_ELEMENTS,
  MAX_TEXT,
  cleanScrapbook,
  scrapbookProblem,
  scrapbookText,
  scrapbookFiles,
  fileNameOf,
  scrapbookCover,
  isImageSrc,
};
