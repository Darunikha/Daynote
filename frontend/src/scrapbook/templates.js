import { MONTH_NAMES, formatDate, formatLongDate, toDateInput } from '../utils/format.js';
import { BRANDY, FLAMINGO, KRAFT, OLIVE, PLUM, ROSE, SAND, VANILLA } from './constants.js';
import { createElement, createPage } from './model.js';

/**
 * Starting points for a page. Each builds ordinary elements, so everything can
 * be moved, changed or thrown away. Words the person should replace are
 * `placeholder`s rather than text: left alone, they never become part of the
 * saved entry.
 */
const add = (type) => (x, y, w, h, props) => createElement(type, { x, y, w, h, ...props });
const photo = add('image');
const sticker = add('sticker');
const tape = add('tape');
const paper = add('paper');
const text = (x, y, w, size, content, props) =>
  createElement('text', { x, y, w, h: Math.round(size * 1.6), size, text: content, ...props });
const prompt = (x, y, w, size, placeholder, props) => text(x, y, w, size, '', { placeholder, ...props });

const collage = () =>
  createPage('warm-cream', [
    tape(-40, 18, 290, 74, { pattern: 'gingham', color: FLAMINGO, rotation: -9 }),
    paper(330, 250, 430, 300, { variant: 'torn', color: SAND, rotation: 2 }),
    photo(60, 150, 300, 350, { rotation: -6 }),
    photo(735, 40, 400, 300, { variant: 'print', rotation: 4 }),
    photo(800, 375, 260, 300, { rotation: -4 }),
    photo(330, 440, 300, 225, { variant: 'taped', rotation: 3 }),
    tape(150, 128, 130, 36, { rotation: -10 }),
    tape(880, 358, 120, 34, { rotation: 7, color: OLIVE, pattern: 'gingham' }),
    prompt(345, 62, 390, 46, 'A day to keep', { font: 'script', color: PLUM, align: 'center', rotation: -3 }),
    sticker(498, 158, 150, 20, { variant: 'underline', rotation: -2 }),
    prompt(400, 290, 300, 28, 'What happened, who was there, what made you laugh…', { rotation: 2 }),
    sticker(1050, 300, 120, 180, { variant: 'gypsophila', rotation: 16 }),
    sticker(690, 575, 74, 56, { variant: 'hearts', rotation: -8 }),
    sticker(288, 545, 30, 38, { variant: 'sparkle' }),
    sticker(715, 30, 34, 80, { variant: 'color-clip', rotation: 12 }),
  ]);

const daily = (date) =>
  createPage('ruled-notebook', [
    paper(720, 70, 420, 575, { variant: 'torn', color: '#F7E5E6', pattern: 'plain', rotation: 1.5 }),
    tape(850, 52, 170, 40, { rotation: -3 }),
    text(80, 48, 580, 25, formatLongDate(date), { font: 'typewriter', color: BRANDY }),
    prompt(76, 88, 580, 50, 'Dear diary…', { font: 'script', color: PLUM }),
    prompt(80, 184, 570, 30, 'Write about your day here. Small things count.', { minH: 380 }),
    photo(785, 110, 290, 270, { variant: 'polaroid', rotation: -3 }),
    text(775, 415, 310, 30, 'Three good things', { font: 'print', color: PLUM }),
    prompt(775, 465, 310, 26, '♡ \n♡ \n♡ ', { minH: 120 }),
    sticker(1050, 545, 92, 122, { variant: 'rose', rotation: 10 }),
    sticker(610, 60, 64, 48, { variant: 'hearts', rotation: 8 }),
    sticker(580, 620, 62, 47, { variant: 'sparkles' }),
  ]);

const photoDiary = (date) =>
  createPage('linen', [
    photo(50, 50, 650, 470, { variant: 'print', rotation: -1 }),
    photo(745, 50, 390, 270, { variant: 'print', rotation: 1.5 }),
    photo(770, 350, 320, 310, { variant: 'polaroid', rotation: -2.5 }),
    tape(300, 30, 160, 38, { rotation: 2, color: FLAMINGO }),
    tape(870, 332, 120, 34, { rotation: -6 }),
    prompt(60, 545, 460, 46, 'A title for these', { font: 'script', color: PLUM }),
    prompt(66, 622, 520, 26, 'Where was this? What did it feel like?'),
    text(530, 560, 170, 18, formatDate(date), { font: 'typewriter', color: BRANDY, align: 'right' }),
    sticker(1085, 565, 66, 150, { variant: 'eucalyptus', rotation: 14 }),
  ]);

const monthly = (date) => {
  const d = new Date(date);
  const name = MONTH_NAMES[d.getMonth()];
  return createPage('warm-cream', [
    tape(-30, 20, 250, 76, { pattern: 'gingham', color: FLAMINGO, rotation: -11 }),
    tape(850, 645, 400, 100, { pattern: 'gingham', color: FLAMINGO, rotation: -1 }),
    paper(275, 245, 260, 170, { variant: 'torn', color: SAND, rotation: 2 }),
    paper(45, 480, 335, 220, { variant: 'torn', color: VANILLA, rotation: -1 }),
    text(120, 40, 370, name.length > 7 ? 54 : 70, name, { font: 'script', color: PLUM, align: 'center', rotation: -4 }),
    sticker(462, 48, 44, 41, { variant: 'heart-line', color: ROSE, rotation: 8 }),
    prompt(165, 162, 330, 17, 'A MONTH FULL OF SMALL JOYS', { font: 'clean', align: 'center', color: PLUM }),
    photo(22, 200, 235, 250, { rotation: -6 }),
    tape(80, 183, 110, 34, { rotation: -4 }),
    prompt(300, 268, 215, 26, 'This month felt like…', { rotation: 2 }),
    createElement('calendar', { x: 500, y: 45, w: 250, h: 275, month: toDateInput(d).slice(0, 7), rotation: 1 }),
    sticker(668, 20, 30, 72, { variant: 'color-clip', rotation: -14 }),
    photo(770, 25, 245, 315, { variant: 'polaroid', rotation: 5 }),
    text(945, 130, 235, 26, 'Little reminders:\n♡ Be kind\n♡ Do what you love\n♡ Take breaks', { h: 196, variant: 'torn', fill: '#F0D2D4', rotation: 1 }),
    sticker(1075, 5, 105, 160, { variant: 'gypsophila', rotation: 14 }),
    text(85, 488, 205, 32, 'This month…', { h: 78, variant: 'torn', fill: FLAMINGO, rotation: -2, color: PLUM }),
    prompt(80, 584, 280, 25, '♡ A goal\n♡ Something to try\n♡ A place to go', { rotation: -1 }),
    sticker(40, 462, 66, 48, { variant: 'bow-line', rotation: -8 }),
    photo(405, 410, 280, 265, { variant: 'polaroid', rotation: -4 }),
    tape(490, 392, 125, 38, { rotation: -8 }),
    sticker(715, 395, 82, 82, { variant: 'headphones', rotation: 5 }),
    sticker(805, 392, 44, 38, { variant: 'music' }),
    text(745, 520, 200, 24, 'Collect\nbeautiful\nmoments ♡', { h: 148, font: 'typewriter', variant: 'torn', fill: SAND, rotation: -2 }),
    sticker(1015, 455, 124, 156, { variant: 'tulip-stamp', rotation: 5 }),
    sticker(222, 442, 28, 35, { variant: 'sparkle', color: BRANDY }),
    sticker(905, 455, 28, 35, { variant: 'sparkle', color: BRANDY }),
  ]);
};

const moodBoard = () =>
  createPage('vintage-beige-paper', [
    paper(40, 330, 330, 350, { variant: 'torn', pattern: 'gingham', color: OLIVE, rotation: -2 }),
    paper(800, 35, 360, 250, { variant: 'torn', color: FLAMINGO, rotation: 2 }),
    photo(60, 45, 350, 260, { variant: 'torn', rotation: -2 }),
    photo(425, 70, 260, 350, { variant: 'print', rotation: 2 }),
    photo(880, 80, 240, 290, { variant: 'plain', rotation: -2 }),
    photo(95, 385, 220, 260, { rotation: 4 }),
    photo(700, 405, 330, 250, { variant: 'corners', rotation: -2 }),
    prompt(395, 480, 280, 52, 'the feeling', { font: 'script', align: 'center', color: PLUM, rotation: -3 }),
    prompt(395, 580, 280, 24, 'words, colours, textures', { font: 'typewriter', align: 'center' }),
    ...[FLAMINGO, ROSE, PLUM, OLIVE, KRAFT].map((fill, i) =>
      createElement('shape', { x: 1085, y: 405 + i * 54, w: 42, h: 42, variant: 'ellipse', fill, color: PLUM })
    ),
    tape(500, 52, 120, 34, { rotation: -4, color: SAND, pattern: 'floral' }),
    sticker(720, 65, 72, 160, { variant: 'eucalyptus', rotation: -10 }),
    sticker(330, 630, 66, 66, { variant: 'wax-seal', rotation: 10 }),
  ]);

const reading = () =>
  createPage('cream-grid', [
    paper(430, 45, 720, 330, { variant: 'torn', color: VANILLA, pattern: 'lined', rotation: 0.6 }),
    photo(70, 60, 300, 430, { variant: 'taped', rotation: -3 }),
    prompt(475, 72, 520, 50, 'Book title', { font: 'elegant', bold: true, color: PLUM }),
    prompt(478, 142, 400, 25, 'by …', { font: 'typewriter', color: BRANDY }),
    createElement('tracker', { x: 910, y: 145, w: 200, h: 36, variant: 'stars', value: 0 }),
    prompt(478, 200, 620, 28, 'What I thought of it…', { minH: 140 }),
    text(80, 535, 200, 30, 'How far I am', { font: 'print', color: PLUM }),
    createElement('tracker', { x: 80, y: 585, w: 300, h: 26, variant: 'progress', value: 0, color: OLIVE }),
    paper(450, 420, 430, 245, { variant: 'torn', color: '#F7E5E6', rotation: -1.5 }),
    text(485, 445, 340, 30, 'A line worth keeping', { font: 'print', color: PLUM, rotation: -1.5 }),
    prompt(485, 495, 350, 28, '“ … ”', { rotation: -1.5, minH: 110 }),
    sticker(925, 480, 190, 138, { variant: 'books', rotation: 3 }),
    tape(585, 400, 150, 38, { rotation: -4, pattern: 'gingham', color: FLAMINGO }),
    sticker(1090, 25, 66, 66, { variant: 'pressed-flower', rotation: 12 }),
    sticker(870, 610, 62, 47, { variant: 'sparkles' }),
  ]);

export const TEMPLATES = [
  { value: 'blank', label: 'Blank page', description: 'Clean paper, all yours.', build: () => createPage() },
  { value: 'collage', label: 'Memory collage', description: 'Photos, captions and notes.', build: collage },
  { value: 'daily', label: 'Daily journal', description: 'A handwritten diary page.', build: daily },
  { value: 'photo', label: 'Photo diary', description: 'Big photos, small words.', build: photoDiary },
  { value: 'monthly', label: 'Monthly spread', description: 'Calendar, goals and memories.', build: monthly },
  { value: 'mood-board', label: 'Mood board', description: 'Images, colours and scraps.', build: moodBoard },
  { value: 'reading', label: 'Reading journal', description: 'Cover, rating and progress.', build: reading },
];

export const buildTemplate = (value, date) =>
  (TEMPLATES.find((t) => t.value === value) || TEMPLATES[0]).build(new Date(date || Date.now()));

export const isTemplate = (value) => TEMPLATES.some((t) => t.value === value);

