/**
 * Shared vocabulary for scrapbook pages. A page is a fixed 1200 x 720 sheet;
 * everything on it is placed in those units and the whole sheet is scaled to
 * fit wherever it is shown, so a page looks the same in the editor, the
 * reading view and a thumbnail.
 */
export const PAGE_W = 1200;
export const PAGE_H = 720;

// Keep the limits and font names in sync with backend/utils/scrapbook.js.
export const MAX_PAGES = 40;
export const MAX_ELEMENTS = 200;
export const MAX_TEXT = 5000;

export const FONTS = [
  { value: 'handwritten', label: 'Handwritten', family: '"Caveat", cursive', line: 1.2 },
  { value: 'script', label: 'Script', family: '"Nothing You Could Do", "Caveat", cursive', line: 1.5 },
  { value: 'print', label: 'Neat print', family: '"Patrick Hand", "Caveat", cursive', line: 1.35 },
  { value: 'typewriter', label: 'Typewriter', family: '"Special Elite", "Courier New", monospace', line: 1.5 },
  { value: 'elegant', label: 'Elegant', family: '"Cormorant Garamond", Georgia, serif', line: 1.3 },
  { value: 'serif', label: 'Serif', family: '"Fraunces", Georgia, serif', line: 1.35 },
  { value: 'clean', label: 'Clean', family: '"Inter", system-ui, sans-serif', line: 1.5 },
];
const FONT_MAP = Object.fromEntries(FONTS.map((f) => [f.value, f]));
export const getFont = (value) => FONT_MAP[value] || FONT_MAP.handwritten;

/** The Daynote palette, as ink and paper colours. */
export const INK = '#3E302C';
export const PLUM = '#6B4B5A';
export const FLAMINGO = '#E8B4B8';
export const ROSE = '#CC7A80';
export const OLIVE = '#8A9A7B';
export const BRANDY = '#8B4636';
export const VANILLA = '#FFF9F7';
export const KRAFT = '#DEC6A2';
export const SAND = '#F1E4D3';

export const SWATCHES = [
  { value: FLAMINGO, label: 'Flamingo' },
  { value: ROSE, label: 'Rose' },
  { value: PLUM, label: 'Plum' },
  { value: SAND, label: 'Sand' },
  { value: OLIVE, label: 'Olive' },
  { value: BRANDY, label: 'Brandy' },
  { value: INK, label: 'Ink' },
];

/** Page backgrounds offered first; the rest of the paper styles follow. */
export const FEATURED_BACKGROUNDS = [
  { value: 'warm-cream', label: 'Plain cream' },
  { value: 'vintage-beige-paper', label: 'Vintage beige' },
  { value: 'pink-gingham', label: 'Pink gingham' },
  { value: 'lavender-gingham', label: 'Lavender gingham' },
  { value: 'cream-grid', label: 'Grid' },
  { value: 'dot-grid', label: 'Dotted' },
  { value: 'ruled-notebook', label: 'Lined' },
  { value: 'linen', label: 'Textured' },
];

export const FRAMES = [
  { value: 'polaroid', label: 'Polaroid' },
  { value: 'print', label: 'White border' },
  { value: 'taped', label: 'Taped' },
  { value: 'torn', label: 'Torn edge' },
  { value: 'stamp', label: 'Stamp' },
  { value: 'corners', label: 'Photo corners' },
  { value: 'heart', label: 'Heart' },
  { value: 'circle', label: 'Circle' },
  { value: 'film', label: 'Film strip' },
  { value: 'plain', label: 'No frame' },
];

/** Paper a piece of text can sit on, besides the illustrated sticky notes. */
export const TEXT_PAPERS = [
  { value: 'none', label: 'No paper' },
  { value: 'torn', label: 'Torn paper' },
  { value: 'straight', label: 'Card' },
  { value: 'label', label: 'Label' },
  { value: 'scallop', label: 'Scalloped' },
];
