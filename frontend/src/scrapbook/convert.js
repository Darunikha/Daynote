import { formatLongDate } from '../utils/format.js';
import { getDecoration } from '../utils/decorations';
import { BRANDY, MAX_PAGES, PAGE_H, PAGE_W, PLUM } from './constants.js';
import { createElement, createPage } from './model.js';

const FRAME = { plain: 'print', polaroid: 'polaroid', pinned: 'taped', taped: 'taped', framed: 'corners' };
const NOTE_SIZE = { sm: 20, md: 24, lg: 30 };
// The note illustrations are 172 x 152; a page is wider than the old card was.
const NOTE_W = 206;
const NOTE_H = 182;

/** Splits writing into page-sized pieces, at a paragraph, sentence or word where there is one. */
export const splitText = (text, firstLimit, limit) => {
  const pieces = [];
  let rest = text.trim();
  while (rest) {
    const max = pieces.length ? limit : firstLimit;
    if (rest.length <= max) {
      pieces.push(rest);
      break;
    }
    const slice = rest.slice(0, max);
    const breaks = [slice.lastIndexOf('\n\n'), slice.lastIndexOf('. ') + 1, slice.lastIndexOf(' ')];
    const cut = breaks.find((b) => b > max * 0.5) || max;
    pieces.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  return pieces;
};

/** Newlines take up a line each, so writing with many short lines needs more room than its length suggests. */
const roomFor = (text, limit) => {
  const lines = (text.match(/\n/g) || []).length;
  return Math.max(180, Math.round(limit * (text.length / (text.length + lines * 30))));
};

/**
 * Lays a classic entry out as scrapbook pages, keeping every word, its photo,
 * charms and sticky notes. Returns null when the writing would not fit.
 */
export const classicToPages = (entry) => {
  const hasPhoto = Boolean(entry.imageUrl);
  const font = ['clean', 'serif', 'handwritten', 'typewriter'].includes(entry.font) ? entry.font : 'handwritten';
  const size = font === 'handwritten' ? 27 : 18;
  const content = entry.content || '';
  // Leave the right of the first page free for a photo and notes.
  const hasExtras = hasPhoto || entry.stickyNotes?.length > 0;
  const pieces = splitText(content, roomFor(content, hasExtras ? 700 : 1100), roomFor(content, 1500));
  if (pieces.length > MAX_PAGES) return null;

  const width = hasExtras ? 650 : 1000;
  const pages = (pieces.length ? pieces : ['']).map((text, i) =>
    createPage(
      entry.paperStyle && entry.paperStyle !== 'plain' ? entry.paperStyle : 'warm-cream',
      i === 0
        ? [
            createElement('text', { x: 80, y: 48, w: width, h: 30, size: 19, font: 'typewriter', color: BRANDY, text: formatLongDate(entry.date) }),
            createElement('text', { x: 78, y: 82, w: width, h: 80, size: 50, font: 'script', color: PLUM, text: entry.title === 'Untitled entry' ? '' : entry.title || '', placeholder: 'A title' }),
            createElement('text', { x: 80, y: 185, w: width, h: 400, size, font, text }),
          ]
        : [createElement('text', { x: 80, y: 60, w: 1040, h: 600, size, font, text })]
    )
  );

  const extras = [];
  if (hasPhoto) {
    extras.push(createElement('image', { x: 780, y: 90, w: 350, h: 400, src: entry.imageUrl, variant: FRAME[entry.photoStyle] || 'polaroid', rotation: 3 }));
  }
  (entry.decorationPlacements || []).forEach((p) => {
    const meta = getDecoration(p.type);
    if (!meta.Charm) return;
    const w = meta.width * (p.scale ?? 1);
    const h = meta.height * (p.scale ?? 1);
    extras.push(createElement('sticker', { variant: p.type, w, h, x: (p.x / 100) * PAGE_W - w / 2, y: (p.y / 100) * PAGE_H - h / 2, rotation: p.rotation || 0 }));
  });
  (entry.stickyNotes || []).forEach((n) => {
    const w = NOTE_W * (n.scale ?? 1);
    const h = NOTE_H * (n.scale ?? 1);
    extras.push(
      createElement('text', {
        variant: `note:${n.design}`,
        text: n.text || '',
        font: n.font || 'handwritten',
        size: NOTE_SIZE[n.fontSize] || 24,
        align: n.align || 'left',
        color: n.design === 'night-dot' || n.design === 'penguin' ? '#F3EFE8' : '#4A3830',
        w,
        h,
        minH: h,
        x: (n.x / 100) * PAGE_W - w / 2,
        y: (n.y / 100) * PAGE_H - h / 2,
        rotation: n.rotation || 0,
      })
    );
  });
  pages[0].elements.push(...extras);
  return pages;
};
