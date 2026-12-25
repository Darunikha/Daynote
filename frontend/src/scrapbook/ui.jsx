import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { patternStyle } from './surfaces';

/** Closes something when the person clicks elsewhere or presses Escape. */
export const useDismiss = (open, refs, onClose) => {
  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => {
      if (!refs.some((r) => r.current?.contains(e.target))) onClose();
    };
    const key = (e) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      onClose();
    };
    document.addEventListener('pointerdown', down, true);
    document.addEventListener('keydown', key, true);
    return () => {
      document.removeEventListener('pointerdown', down, true);
      document.removeEventListener('keydown', key, true);
    };
  });
};

/** A small menu button. The list is drawn over the page so a scrolling bar can't clip it. */
export function MiniMenu({ label, value, options, onChange, renderOption, icon, className = '' }) {
  const [open, setOpen] = useState(false);
  const [spot, setSpot] = useState(null);
  const button = useRef(null);
  const list = useRef(null);
  useDismiss(open, [button, list], () => setOpen(false));

  useLayoutEffect(() => {
    if (!open) {
      setSpot(null);
      return;
    }
    const b = button.current.getBoundingClientRect();
    const l = list.current.getBoundingClientRect();
    const above = b.top - l.height - 8;
    setSpot({
      left: Math.max(8, Math.min(b.left, window.innerWidth - l.width - 8)),
      top: above > 8 ? above : Math.min(b.bottom + 8, window.innerHeight - l.height - 8),
    });
    (list.current.querySelector('[aria-checked="true"]') || list.current.querySelector('button'))?.focus();
  }, [open]);

  const onListKey = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    e.stopPropagation();
    const items = [...list.current.querySelectorAll('button')];
    const next = items.indexOf(document.activeElement) + (e.key === 'ArrowDown' ? 1 : -1);
    items[(next + items.length) % items.length].focus();
  };

  const current = options.find((o) => o.value === value);
  return (
    <>
      <button ref={button} type="button" className={`sb-tool !h-9 !px-2.5 !text-[13px] ${className}`} aria-haspopup="menu" aria-expanded={open} aria-label={`${label}: ${current?.label || ''}`} title={label} onClick={() => setOpen((o) => !o)}>
        {icon}
        <span className="max-w-[108px] truncate">{current?.label || label}</span>
        <ChevronDown size={13} aria-hidden="true" className="opacity-60" />
      </button>
      {open &&
        createPortal(
          <div
            ref={list}
            role="menu"
            aria-label={label}
            onKeyDown={onListKey}
            className="card fixed z-[80] max-h-[60vh] min-w-[170px] overflow-y-auto !rounded-xl p-1.5 shadow-paper-lg"
            style={{ left: spot?.left ?? 0, top: spot?.top ?? 0, visibility: spot ? 'visible' : 'hidden' }}
          >
            {options.map((o) => (
              <button
                key={o.value}
                type="button"
                role="menuitemradio"
                aria-checked={o.value === value}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                  button.current?.focus();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm hover:bg-[rgb(var(--accent)/0.2)]"
              >
                <span className="flex-1">{renderOption ? renderOption(o) : o.label}</span>
                {o.value === value && <Check size={14} aria-hidden="true" style={{ color: 'rgb(var(--brandy))' }} />}
              </button>
            ))}
          </div>,
          document.body
        )}
    </>
  );
}

export const IconButton = ({ label, onClick, disabled, pressed, children, className = '', ...rest }) => (
  <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label} aria-pressed={pressed} className={`sb-tool !px-2 ${className}`} {...rest}>
    {children}
  </button>
);

export const PatternChip = ({ option, color }) => (
  <span className="flex items-center gap-2.5">
    <span className="h-6 w-6 rounded-md" style={{ ...patternStyle(option.value, color), boxShadow: 'inset 0 0 0 1px rgb(62 48 44 / .12)' }} />
    {option.label}
  </span>
);
