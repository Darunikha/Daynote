import { useState } from 'react';
import { BookmarkPlus, Eraser, Highlighter, PenLine } from 'lucide-react';
import PaperStylePicker from '../components/PaperStylePicker';
import JournalPrompt from '../components/JournalPrompt';
import { STICKY_NOTE_DESIGNS } from '../utils/stickyNotes';
import { BRANDY, FEATURED_BACKGROUNDS, FLAMINGO, INK, KRAFT, OLIVE, PLUM, ROSE, SAND, VANILLA, getFont } from './constants';
import { ElementContent } from './ElementView';
import PageView, { pageBackground } from './PageView';
import { createElement } from './model';
import MyLayouts from './MyLayouts';
import MyStickers from './MyStickers';
import { STICKERS, STICKER_GROUPS, StickerArt } from './stickers';
import { TEMPLATES, buildTemplate } from './templates';

const Heading = ({ children }) => (
  <h3 className="mb-2 mt-5 !font-sans text-xs !font-medium first:mt-0" style={{ color: 'rgb(var(--text-muted))' }}>
    {children}
  </h3>
);

/** Draws an element at thumbnail size, exactly as it will look on the page. */
function Preview({ el, box }) {
  const scale = Math.min(box / el.w, box / el.h);
  return (
    <span className="relative mx-auto block" style={{ width: el.w * scale, height: el.h * scale }} aria-hidden="true">
      <span className="absolute left-0 top-0 block" style={{ width: el.w, height: el.h, transformOrigin: '0 0', transform: `scale(${scale})` }}>
        <ElementContent el={el} mode="preview" />
      </span>
    </span>
  );
}

const TEXT_STARTS = [
  { label: 'Heading', props: { font: 'script', size: 54, w: 480, color: PLUM, placeholder: 'A heading' } },
  { label: 'Paragraph', props: { font: 'handwritten', size: 28, w: 420, placeholder: 'Write here…' } },
  { label: 'Typed note', props: { font: 'typewriter', size: 18, w: 320, placeholder: 'Typed on an old typewriter' } },
  { label: 'List', props: { font: 'handwritten', size: 27, w: 280, text: '♡ \n♡ \n♡ ' } },
];

export function TextPanel({ onAdd }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-1.5">
        {TEXT_STARTS.map((t) => (
          <button key={t.label} type="button" className="sb-pick flex h-16 items-center justify-center text-center" onClick={() => onAdd(createElement('text', t.props), true)}>
            <span style={{ fontFamily: getFont(t.props.font).family, fontSize: t.label === 'Heading' ? 24 : 18, color: 'rgb(var(--heading))' }}>
              {t.label === 'List' ? '♡ List' : t.label}
            </span>
          </button>
        ))}
      </div>
      <Heading>Small notes</Heading>
      <div className="grid grid-cols-4 gap-1">
        {[
          { variant: 'torn', fill: '#F0D2D4', label: 'Torn note' },
          { variant: 'torn', fill: SAND, pattern: 'lined', label: 'Lined scrap' },
          { variant: 'label', fill: VANILLA, label: 'Label' },
          { variant: 'scallop', fill: '#F7E5E6', label: 'Scalloped note' },
        ].map(({ label, ...props }) => (
          <button key={label} type="button" className="sb-pick" title={label} aria-label={label} onClick={() => onAdd(createElement('text', { w: 220, h: 170, minH: props.variant === 'label' ? 60 : 170, size: 25, ...props }), true)}>
            <Preview box={54} el={createElement('paper', { ...props, color: props.fill, w: 220, h: 170 })} />
          </button>
        ))}
        {STICKY_NOTE_DESIGNS.map((d) => (
          <button
            key={d.value}
            type="button"
            className="sb-pick"
            title={d.label}
            aria-label={`${d.label} note`}
            onClick={() =>
              onAdd(createElement('text', { variant: `note:${d.value}`, w: 206, h: 182, minH: 182, size: 24, color: ['night-dot', 'penguin'].includes(d.value) ? '#F3EFE8' : '#4A3830' }), true)
            }
          >
            <Preview box={54} el={createElement('paper', { variant: `note:${d.value}`, w: 206, h: 182 })} />
          </button>
        ))}
      </div>
      <Heading>Not sure what to write?</Heading>
      <JournalPrompt onUse={(text) => onAdd(createElement('text', { text, font: 'script', size: 26, w: 460, color: PLUM }))} />
    </>
  );
}

export function StickerGrid({ onPick, selected = [], size = 56, columns = 'grid-cols-4', group }) {
  const groups = group ? STICKER_GROUPS.filter((g) => g.value === group) : STICKER_GROUPS;
  return groups.map((g) => (
    <section key={g.value} className={group ? '' : 'mt-5'}>
      {!group && <Heading>{g.label}</Heading>}
      <div className={`grid gap-1 ${columns}`}>
        {STICKERS.filter((s) => s.group === g.value).map((s) => {
          const scale = Math.min(size / s.w, size / s.h);
          return (
            <button key={s.value} type="button" className="sb-pick flex items-center justify-center" style={{ minHeight: size + 14 }} title={s.label} aria-label={s.label} aria-pressed={selected.includes(s.value)} onClick={() => onPick(s)}>
              <span className="block" style={{ width: s.w * scale, height: s.h * scale }}>
                <StickerArt value={s.value} />
              </span>
            </button>
          );
        })}
      </div>
    </section>
  ));
}

/** Everything the sticker tool offers: the user's own, then the built-in ones. */
export function StickerPanel({ onPick }) {
  return (
    <>
      <section>
        <Heading>My stickers</Heading>
        <MyStickers onPick={onPick} />
      </section>
      <StickerGrid onPick={onPick} />
    </>
  );
}

export const stickerElement = (s, props) =>
  createElement('sticker', { ...(s.src ? { variant: 'my-sticker', src: s.src } : { variant: s.value }), w: s.w, h: s.h, ...props });

const TAPES = [
  { color: KRAFT }, { color: FLAMINGO }, { color: OLIVE }, { color: '#CBB9D3' },
  { color: FLAMINGO, pattern: 'gingham' }, { color: OLIVE, pattern: 'gingham' }, { color: '#B9A7C6', pattern: 'gingham' }, { color: BRANDY, pattern: 'gingham' },
  { color: FLAMINGO, pattern: 'stripe' }, { color: KRAFT, pattern: 'stripe' }, { color: FLAMINGO, pattern: 'dot' }, { color: ROSE, pattern: 'floral' },
  { color: FLAMINGO, pattern: 'chevron' }, { color: OLIVE, pattern: 'checker' }, { color: '#B9A7C6', pattern: 'diagonal' }, { color: BRANDY, pattern: 'stars' },
];
const SCRAPS = [
  { color: SAND }, { color: FLAMINGO }, { color: VANILLA, pattern: 'lined' }, { color: '#E3D0AC' },
  { color: FLAMINGO, pattern: 'gingham' }, { color: OLIVE, pattern: 'gingham' }, { color: VANILLA, pattern: 'grid' }, { color: ROSE, pattern: 'floral' },
];
const CUTOUTS = [
  { variant: 'scallop', color: '#F0D2D4', label: 'Scalloped card' },
  { variant: 'stamp', color: VANILLA, label: 'Blank stamp' },
  { variant: 'tag', color: '#E3D0AC', label: 'Gift tag', w: 130, h: 220 },
  { variant: 'label', color: SAND, label: 'Label', w: 260, h: 110 },
  { variant: 'round', color: OLIVE, label: 'Circle', w: 180, h: 180, pattern: 'gingham' },
  { variant: 'straight', color: VANILLA, label: 'Card' },
  { variant: 'straight', color: FLAMINGO, label: 'Dotted card', pattern: 'dot' },
  { variant: 'round', color: '#F0D2D4', label: 'Pill', w: 260, h: 80 },
];

export function PaperPanel({ onAdd }) {
  const item = (type, props, label, box = 56) => {
    const el = createElement(type, props);
    return (
      <button key={`${label}-${props.color}-${props.pattern}-${props.variant}`} type="button" className="sb-pick flex items-center justify-center" title={label} aria-label={label} onClick={() => onAdd(createElement(type, props))}>
        <Preview el={el} box={box} />
      </button>
    );
  };
  return (
    <>
      <Heading>Washi tape</Heading>
      <div className="grid grid-cols-4 gap-1">
        {TAPES.map((t, i) => item('tape', { pattern: 'plain', ...t, w: 170, h: 44, rotation: [-6, 4, -3, 8][i % 4] }, `${t.pattern || 'plain'} tape`, 60))}
      </div>
      <Heading>Torn paper</Heading>
      <div className="grid grid-cols-4 gap-1">
        {SCRAPS.map((s) => item('paper', { variant: 'torn', pattern: 'plain', ...s, w: 320, h: 240 }, `Torn ${s.pattern || 'plain'} paper`))}
      </div>
      <Heading>Cutouts and labels</Heading>
      <div className="grid grid-cols-4 gap-1">
        {CUTOUTS.map(({ label, ...c }) => item('paper', { pattern: 'plain', w: 240, h: 180, ...c }, label))}
      </div>
      <Heading>Calendar and trackers</Heading>
      <div className="grid grid-cols-4 gap-1">
        {item('calendar', { month: `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}` }, 'Month calendar')}
        {item('tracker', { variant: 'stars', value: 60 }, 'Star rating')}
        {item('tracker', { variant: 'hearts', value: 60 }, 'Heart rating')}
        {item('tracker', { variant: 'progress', value: 40, w: 240, h: 26, color: OLIVE }, 'Progress bar')}
      </div>
    </>
  );
}

const SHAPES = [
  { variant: 'ellipse', label: 'Circle' },
  { variant: 'rect', label: 'Rectangle' },
  { variant: 'heart', label: 'Heart', w: 160, h: 148 },
  { variant: 'star', label: 'Star' },
  { variant: 'arch', label: 'Arch', h: 220 },
  { variant: 'triangle', label: 'Triangle' },
  { variant: 'line', label: 'Line', w: 260, h: 20, strokeWidth: 4 },
  { variant: 'arrow', label: 'Arrow', w: 220, h: 36, strokeWidth: 4 },
];

export function ShapePanel({ onAdd, color }) {
  return (
    <div className="grid grid-cols-4 gap-1">
      {SHAPES.map(({ label, ...props }) => {
        const line = props.variant === 'line' || props.variant === 'arrow';
        const make = () => createElement('shape', { ...props, ...(line ? { color, fill: undefined } : { fill: color }) });
        return (
          <button key={label} type="button" className="sb-pick flex h-16 items-center justify-center" title={label} aria-label={label} onClick={() => onAdd(make())}>
            <Preview el={make()} box={44} />
          </button>
        );
      })}
    </div>
  );
}

const PENS = [
  { value: 'pen', label: 'Pen', icon: PenLine },
  { value: 'highlighter', label: 'Highlighter', icon: Highlighter },
  { value: 'eraser', label: 'Eraser', icon: Eraser },
];

/** Shown in the bottom bar while drawing, so the page stays uncovered. */
export function DrawBar({ pen, setPen, onDone }) {
  return (
    <>
      {PENS.map(({ value, label, icon: Icon }) => (
        <button key={value} type="button" className="sb-tool !h-9" aria-pressed={pen.mode === value} aria-label={label} onClick={() => setPen({ ...pen, mode: value })}>
          <Icon size={16} aria-hidden="true" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
      {pen.mode !== 'eraser' && (
        <>
          <span className="sb-divider" />
          {[2.5, 5, 10].map((size, i) => (
            <button key={size} type="button" className="sb-tool !h-9 !w-9 justify-center !px-0" aria-pressed={pen.size === size} aria-label={['Thin', 'Medium', 'Thick'][i]} title={['Thin', 'Medium', 'Thick'][i]} onClick={() => setPen({ ...pen, size })}>
              <span className="rounded-full" style={{ width: 4 + size * 1.2, height: 4 + size * 1.2, backgroundColor: pen.color || INK }} />
            </button>
          ))}
        </>
      )}
      <span className="sb-divider" />
      <button type="button" className="sb-tool !h-9" onClick={onDone}>
        Done
      </button>
    </>
  );
}

export function BackgroundPanel({ value, onChange }) {
  const featured = FEATURED_BACKGROUNDS.some((b) => b.value === value);
  const [more, setMore] = useState(!featured);
  return (
    <>
      <div className="grid grid-cols-4 gap-1">
        {FEATURED_BACKGROUNDS.map((b) => (
          <button key={b.value} type="button" className="sb-pick text-center text-[11px] leading-tight" aria-pressed={value === b.value} onClick={() => onChange(b.value)}>
            <span className="mb-1.5 block h-14 rounded-md" style={{ ...pageBackground(b.value), boxShadow: 'inset 0 0 0 1px rgb(62 48 44 / .12)' }} aria-hidden="true" />
            {b.label}
          </button>
        ))}
      </div>
      <button type="button" className="sb-tool mt-3 !px-2 !text-xs" aria-expanded={more} onClick={() => setMore((m) => !m)}>
        {more ? 'Show fewer papers' : 'More papers'}
      </button>
      {more && (
        <div className="mt-3">
          <PaperStylePicker value={value} onChange={onChange} />
        </div>
      )}
    </>
  );
}

// Built once: thumbnails don't need fresh ids, and this keeps them from redrawing.
const TEMPLATE_PAGES = TEMPLATES.map((t) => ({ ...t, page: buildTemplate(t.value) }));

export function TemplateGrid({ onPick, className = 'grid-cols-2 gap-3', extra }) {
  return (
    <ul className={`grid ${className}`}>
      {TEMPLATE_PAGES.map((t) => (
        <li key={t.value}>
          <button type="button" className="group block w-full text-left" onClick={() => onPick(t.value)}>
            <span className="block shadow-paper transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:rotate-[-0.4deg]">
              <PageView page={t.page} mode="preview" />
            </span>
            <span className="mt-2 block text-sm font-medium" style={{ color: 'rgb(var(--heading))' }}>{t.label}</span>
            <span className="muted block text-xs">{t.description}</span>
          </button>
        </li>
      ))}
      {extra}
    </ul>
  );
}

/** What the layout button offers: the person's own layouts, a way to add one, and the ready-made ones. */
export function LayoutPanel({ onPick, onPickMine, onSave }) {
  return (
    <>
      <section>
        <Heading>My layouts</Heading>
        <MyLayouts onPick={onPickMine} empty={<p className="muted text-xs leading-relaxed">Made a page you love? Save it here and start others from it.</p>} />
        <button type="button" className="sb-tool mt-3 !px-2.5" onClick={onSave}>
          <BookmarkPlus size={16} aria-hidden="true" />
          Save this page as a layout
        </button>
      </section>
      <section className="mt-5">
        <Heading>Ready-made</Heading>
        <TemplateGrid onPick={onPick} />
      </section>
    </>
  );
}
