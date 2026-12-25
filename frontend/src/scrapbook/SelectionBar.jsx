import { AlignCenter, AlignLeft, AlignRight, ArrowDown, ArrowDownToLine, ArrowUp, ArrowUpToLine, Bold, ChevronLeft, ChevronRight, Copy, ImagePlus, Italic, Minus, Plus, Trash2, Type } from 'lucide-react';
import { FONTS, FRAMES, TEXT_PAPERS, getFont } from './constants';
import { IconButton, MiniMenu, PatternChip } from './ui';
import { PATTERNS } from './surfaces';

const PAPER_SHAPES = [
  { value: 'torn', label: 'Torn' },
  { value: 'straight', label: 'Straight' },
  { value: 'scallop', label: 'Scalloped' },
  { value: 'stamp', label: 'Stamp' },
  { value: 'label', label: 'Label' },
  { value: 'tag', label: 'Gift tag' },
  { value: 'round', label: 'Rounded' },
];
const NEXT_ALIGN = { left: 'center', center: 'right', right: 'left' };
const ALIGN_ICON = { left: AlignLeft, center: AlignCenter, right: AlignRight };

/** Which of an element's two colours the swatches change. */
export const colorTargets = (el) => {
  if (!el) return [];
  const isLine = el.type === 'shape' && ['line', 'arrow'].includes(el.variant);
  if (el.type === 'text') return el.variant && el.variant !== 'none' && !el.variant.startsWith('note:') ? ['color', 'fill'] : ['color'];
  if (el.type === 'shape' && !isLine) return el.strokeWidth ? ['fill', 'color'] : ['fill'];
  if (el.type === 'calendar') return ['color', 'fill'];
  if (el.type === 'image' || (el.type === 'sticker' && el.src)) return [];
  return ['color'];
};
const TARGET_LABEL = { text: { color: 'Ink', fill: 'Paper' }, calendar: { color: 'Ink', fill: 'Paper' }, shape: { color: 'Outline', fill: 'Fill' } };

const stepMonth = (month, by) => {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(y, m - 1 + by, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

/** Options for whatever is selected, in one slim bar under the page. */
export default function SelectionBar({ elements, patch, target, setTarget, onLayer, onDuplicate, onDelete, onPickPhoto, onEditText }) {
  const el = elements.length === 1 ? elements[0] : null;
  const set = (props, field) => patch(el.id, props, field && `prop-${field}-${el.id}`);
  const targets = colorTargets(el);
  const AlignIcon = ALIGN_ICON[el?.align] || AlignLeft;

  return (
    <>
      {!el && <span className="whitespace-nowrap px-2 text-[13px]" style={{ color: 'rgb(var(--heading))' }}>{elements.length} pieces</span>}

      {el?.type === 'text' && (
        <>
          <IconButton label="Edit text" onClick={onEditText}><Type size={16} /></IconButton>
          <MiniMenu label="Font" value={el.font} options={FONTS} onChange={(font) => set({ font })} renderOption={(o) => <span style={{ fontFamily: getFont(o.value).family, fontSize: 17 }}>{o.label}</span>} />
          <IconButton label="Smaller text" onClick={() => set({ size: Math.max(8, Math.round(el.size - 2)) }, 'size')}><Minus size={14} /></IconButton>
          <span className="w-7 text-center text-[13px] tabular-nums" aria-label="Text size">{Math.round(el.size)}</span>
          <IconButton label="Larger text" onClick={() => set({ size: Math.min(240, Math.round(el.size + 2)) }, 'size')}><Plus size={14} /></IconButton>
          <IconButton label="Bold" pressed={Boolean(el.bold)} onClick={() => set({ bold: !el.bold })}><Bold size={15} /></IconButton>
          <IconButton label="Italic" pressed={Boolean(el.italic)} onClick={() => set({ italic: !el.italic })}><Italic size={15} /></IconButton>
          <IconButton label={`Aligned ${el.align}`} onClick={() => set({ align: NEXT_ALIGN[el.align] || 'center' })}><AlignIcon size={16} /></IconButton>
          <MiniMenu
            label="Paper behind the text"
            value={el.variant || 'none'}
            options={el.variant?.startsWith('note:') ? [...TEXT_PAPERS, { value: el.variant, label: 'Sticky note' }] : TEXT_PAPERS}
            onChange={(variant) => set({ variant, minH: variant === 'none' ? undefined : el.minH, fill: el.fill || '#F7E5E6' })}
          />
        </>
      )}

      {el?.type === 'image' && (
        <>
          <button type="button" className="sb-tool !h-9" onClick={() => onPickPhoto(el.id)}>
            <ImagePlus size={16} aria-hidden="true" />
            {el.src ? 'Replace' : 'Add photo'}
          </button>
          <MiniMenu label="Frame" value={el.variant} options={FRAMES} onChange={(variant) => set({ variant })} />
          {el.variant === 'polaroid' && (
            <input
              value={el.caption || ''}
              maxLength={120}
              onChange={(e) => set({ caption: e.target.value }, 'caption')}
              placeholder="Caption"
              aria-label="Photo caption"
              className="input !h-8 !w-36 !rounded-lg !px-2.5 !py-0 !text-[13px]"
            />
          )}
        </>
      )}

      {el?.type === 'paper' && !el.variant.startsWith('note:') && <MiniMenu label="Paper shape" value={el.variant} options={PAPER_SHAPES} onChange={(variant) => set({ variant })} />}
      {(el?.type === 'paper' || el?.type === 'tape') && (
        <MiniMenu label="Pattern" value={el.pattern || 'plain'} options={PATTERNS} onChange={(pattern) => set({ pattern })} renderOption={(o) => <PatternChip option={o} color={el.color} />} />
      )}
      {el?.type === 'text' && targets.length === 2 && (
        <MiniMenu label="Paper pattern" value={el.pattern || 'plain'} options={PATTERNS} onChange={(pattern) => set({ pattern })} renderOption={(o) => <PatternChip option={o} color={el.fill || '#F7E5E6'} />} />
      )}

      {el?.type === 'shape' && (
        <MiniMenu
          label="Outline"
          value={String(el.strokeWidth || 0)}
          options={[...(['line', 'arrow'].includes(el.variant) ? [] : [{ value: '0', label: 'No outline' }]), { value: '2', label: 'Fine line' }, { value: '4', label: 'Medium line' }, { value: '8', label: 'Bold line' }]}
          onChange={(v) => set({ strokeWidth: Number(v) })}
        />
      )}
      {el?.type === 'tracker' && (
        <input type="range" min="0" max="100" step={el.variant === 'progress' ? 1 : 20} value={el.value} onChange={(e) => set({ value: Number(e.target.value) }, 'value')} aria-label={el.variant === 'progress' ? 'Progress' : 'Rating'} className="mx-2 w-32 accent-[#CC7A80]" />
      )}
      {el?.type === 'calendar' && (
        <>
          <IconButton label="Previous month" onClick={() => set({ month: stepMonth(el.month, -1) }, 'month')}><ChevronLeft size={16} /></IconButton>
          <span className="text-[13px] tabular-nums">{el.month}</span>
          <IconButton label="Next month" onClick={() => set({ month: stepMonth(el.month, 1) }, 'month')}><ChevronRight size={16} /></IconButton>
        </>
      )}

      {targets.length > 1 && (
        <div className="flex rounded-lg p-0.5" style={{ backgroundColor: 'rgb(var(--accent) / 0.18)' }} role="group" aria-label="Colour applies to">
          {targets.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={target === t}
              onClick={() => setTarget(t)}
              className="rounded-md px-2 py-1 text-xs font-medium"
              style={{ backgroundColor: target === t ? 'rgb(var(--surface))' : 'transparent', color: 'rgb(var(--heading))' }}
            >
              {TARGET_LABEL[el.type]?.[t] || t}
            </button>
          ))}
        </div>
      )}

      <span className="sb-divider" />
      <IconButton label="Bring to front" onClick={() => onLayer('front')} className="!hidden sm:!inline-flex"><ArrowUpToLine size={16} /></IconButton>
      <IconButton label="Bring forward" onClick={() => onLayer('forward')}><ArrowUp size={16} /></IconButton>
      <IconButton label="Send backward" onClick={() => onLayer('backward')}><ArrowDown size={16} /></IconButton>
      <IconButton label="Send to back" onClick={() => onLayer('back')} className="!hidden sm:!inline-flex"><ArrowDownToLine size={16} /></IconButton>
      <span className="sb-divider" />
      <IconButton label="Duplicate" onClick={onDuplicate}><Copy size={16} /></IconButton>
      <IconButton label="Delete" onClick={onDelete}><Trash2 size={16} style={{ color: 'rgb(var(--brandy))' }} /></IconButton>
    </>
  );
}
