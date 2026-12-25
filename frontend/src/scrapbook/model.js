import { KRAFT, FLAMINGO, INK, PLUM, PAGE_W, PAGE_H, SAND, VANILLA } from './constants.js';

let counter = 0;
export const uid = (prefix = 'el') => {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}-${Math.random().toString(36).slice(2, 7)}`;
};

const DEFAULTS = {
  text: { w: 320, h: 40, text: '', font: 'handwritten', size: 30, color: INK, align: 'left', variant: 'none' },
  image: { w: 280, h: 320, src: '', variant: 'polaroid', caption: '' },
  sticker: { w: 90, h: 90, variant: 'heart' },
  tape: { w: 170, h: 40, pattern: 'plain', color: KRAFT },
  paper: { w: 320, h: 240, variant: 'torn', pattern: 'plain', color: SAND },
  shape: { w: 160, h: 160, variant: 'ellipse', color: PLUM, fill: FLAMINGO, strokeWidth: 0 },
  drawing: { w: 100, h: 100, color: PLUM, strokeWidth: 4, points: [] },
  calendar: { w: 250, h: 270, color: INK, fill: VANILLA },
  tracker: { w: 200, h: 36, variant: 'stars', value: 0, color: '#CC7A80' },
};

export const createElement = (type, props = {}) => ({
  id: uid(),
  type,
  x: 0,
  y: 0,
  rotation: 0,
  ...DEFAULTS[type],
  ...props,
});

export const createPage = (background = 'warm-cream', elements = []) => ({ id: uid('page'), background, elements });

/** A deep-enough copy with fresh ids: element fields are plain values apart from `points`, which is never mutated. */
export const cloneElements = (elements, dx = 0, dy = 0) =>
  elements.map((el) => ({ ...el, id: uid(), x: el.x + dx, y: el.y + dy }));

export const clonePage = (page) => ({ ...page, id: uid('page'), elements: cloneElements(page.elements) });

// ---------------------------------------------------------------------------
// Geometry. x/y/w/h describe the box before rotation; it turns about its centre.
// ---------------------------------------------------------------------------

const rad = (deg) => (deg * Math.PI) / 180;
export const rotateVector = (x, y, deg) => {
  const c = Math.cos(rad(deg));
  const s = Math.sin(rad(deg));
  return { x: x * c - y * s, y: x * s + y * c };
};

export const centerOf = (el) => ({ x: el.x + el.w / 2, y: el.y + el.h / 2 });

/** The upright box that contains a rotated element. */
export const boundsOf = (el) => {
  const c = centerOf(el);
  const cos = Math.abs(Math.cos(rad(el.rotation)));
  const sin = Math.abs(Math.sin(rad(el.rotation)));
  const w = el.w * cos + el.h * sin;
  const h = el.w * sin + el.h * cos;
  return { x: c.x - w / 2, y: c.y - h / 2, w, h };
};

export const intersects = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

const MIN_SIZE = 14;

/**
 * Resizes `el` as handle (sx, sy) is dragged by (dx, dy) in page units. The
 * opposite edge or corner stays put, whatever the rotation. With `keepRatio`
 * a corner scales both sides together.
 */
export const resizeElement = (el, sx, sy, dx, dy, keepRatio) => {
  const local = rotateVector(dx, dy, -el.rotation);
  let w = el.w + sx * local.x;
  let h = el.h + sy * local.y;
  if (keepRatio && sx && sy) {
    const min = MIN_SIZE / Math.min(el.w, el.h);
    const scale = Math.max(min, (w / el.w + h / el.h) / 2);
    w = el.w * scale;
    h = el.h * scale;
  }
  w = Math.max(MIN_SIZE, w);
  h = Math.max(MIN_SIZE, h);
  const shift = rotateVector((sx * (w - el.w)) / 2, (sy * (h - el.h)) / 2, el.rotation);
  const c = centerOf(el);
  return { x: c.x + shift.x - w / 2, y: c.y + shift.y - h / 2, w, h, scale: w / el.w };
};

/** Angle for a pointer around a centre, 0 pointing straight up, in (-180, 180]. */
export const normalizeAngle = (deg) => {
  const a = ((((deg + 180) % 360) + 360) % 360) - 180;
  return a === -180 ? 180 : a;
};

export const angleFrom = (center, point) =>
  (Math.atan2(point.x - center.x, -(point.y - center.y)) * 180) / Math.PI;

/** Moves the given elements one step or all the way through the layers. */
export const reorder = (elements, ids, direction) => {
  const picked = new Set(ids);
  if (direction === 'front') return [...elements.filter((e) => !picked.has(e.id)), ...elements.filter((e) => picked.has(e.id))];
  if (direction === 'back') return [...elements.filter((e) => picked.has(e.id)), ...elements.filter((e) => !picked.has(e.id))];

  const next = [...elements];
  const swap = (i, j) => {
    if (next[j] && picked.has(next[i].id) && !picked.has(next[j].id)) [next[i], next[j]] = [next[j], next[i]];
  };
  if (direction === 'forward') for (let i = next.length - 2; i >= 0; i -= 1) swap(i, i + 1);
  else for (let i = 1; i < next.length; i += 1) swap(i, i - 1);
  return next;
};

/** Turns a freehand stroke (page units) into an element that can be moved and resized. */
export const strokeToElement = (points, color, strokeWidth, variant) => {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const pad = strokeWidth / 2 + 2;
  const x = Math.min(...xs) - pad;
  const y = Math.min(...ys) - pad;
  const w = Math.max(MIN_SIZE, Math.max(...xs) - x + pad);
  const h = Math.max(MIN_SIZE, Math.max(...ys) - y + pad);
  return createElement('drawing', {
    x,
    y,
    w,
    h,
    color,
    strokeWidth,
    variant,
    // Stored in thousandths of the box so a resize simply stretches them.
    points: points.flatMap((p) => [
      Math.round(((p.x - x) / w) * 10000) / 10,
      Math.round(((p.y - y) / h) * 10000) / 10,
    ]),
  });
};

/** A smooth path through flattened [x, y, x, y, …] points. */
export const strokePath = (points, scaleX = 1, scaleY = 1) => {
  const at = (i) => [points[i * 2] * scaleX, points[i * 2 + 1] * scaleY];
  const count = Math.floor(points.length / 2);
  if (!count) return '';
  const f = (n) => Math.round(n * 10) / 10;
  const [x0, y0] = at(0);
  if (count === 1) return `M${f(x0)} ${f(y0)}l0.1 0`;
  let d = `M${f(x0)} ${f(y0)}`;
  for (let i = 1; i < count - 1; i += 1) {
    const [x, y] = at(i);
    const [nx, ny] = at(i + 1);
    d += `Q${f(x)} ${f(y)} ${f((x + nx) / 2)} ${f((y + ny) / 2)}`;
  }
  const [lx, ly] = at(count - 1);
  return `${d}L${f(lx)} ${f(ly)}`;
};

/** A spot near the middle of the page that steps along, so new pieces don't stack exactly. */
export const dropSpot = (count, w, h) => {
  const step = (count % 6) * 22;
  return { x: PAGE_W / 2 - w / 2 + step - 55, y: PAGE_H / 2 - h / 2 + step - 55 };
};
