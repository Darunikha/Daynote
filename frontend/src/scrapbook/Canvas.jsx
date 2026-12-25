import { memo, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { MAX_TEXT, PAGE_H, PAGE_W } from './constants';
import { ElementContent, boxStyle, textStyle } from './ElementView';
import { PageBackground } from './PageView';
import { angleFrom, boundsOf, centerOf, intersects, normalizeAngle, resizeElement, strokePath, strokeToElement } from './model';

const DRAG_THRESHOLD = 3; // screen px before a press counts as a drag
let gestureCount = 0;
const gestureKey = () => {
  gestureCount += 1;
  return `gesture-${gestureCount}`;
};

/** Runs a pointer gesture to its end, wherever on the screen the pointer goes. */
const track = (pointerId, onMove, onEnd) => {
  const move = (e) => e.pointerId === pointerId && onMove(e);
  const end = (e) => {
    if (e.pointerId !== pointerId) return;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
    onEnd?.(e);
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
};

const nameOf = (el) => {
  if (el.type === 'text') return `Text: ${el.text.slice(0, 40) || el.placeholder || 'empty'}`;
  if (el.type === 'image') return el.src ? `Photo${el.caption ? `: ${el.caption}` : ''}` : 'Empty photo spot';
  return `${el.type[0].toUpperCase()}${el.type.slice(1)}${el.variant ? `: ${el.variant.replace(/[-:]/g, ' ')}` : ''}`;
};

/** Types directly on the page: a textarea laid exactly over the text it is editing. */
function TextEditor({ el, onChange, onDone }) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    node.focus({ preventScroll: true });
    node.setSelectionRange(node.value.length, node.value.length);
  }, []);
  const style = textStyle(el);
  return (
    <div className="grid" style={style}>
      {/* Same text, invisible, so the box grows with the writing. */}
      <span aria-hidden="true" className="invisible" style={{ gridArea: '1 / 1' }}>
        {el.text || el.placeholder}
        {'\u200b'}
      </span>
      <textarea
        ref={ref}
        value={el.text}
        maxLength={MAX_TEXT}
        placeholder={el.placeholder || 'Write something…'}
        aria-label="Text"
        onChange={(e) => onChange(e.target.value)}
        onBlur={onDone}
        onKeyDown={(e) => {
          e.stopPropagation();
          if (e.key === 'Escape') e.currentTarget.blur();
        }}
        className="sb-text-input block h-full w-full resize-none overflow-hidden border-0 bg-transparent p-0"
        style={{ ...style, gridArea: '1 / 1', color: el.color }}
      />
    </div>
  );
}

const Item = memo(function Item({ el, selected, editing, passive, onSettle, onText, onDone }) {
  const ref = useRef(null);
  const isText = el.type === 'text';

  // Text is as tall as its words need; keep the stored height in step so
  // rotation, selection and the read-only view all agree with what's on screen.
  useLayoutEffect(() => {
    const node = isText ? ref.current?.querySelector('[data-measure]') : null;
    if (!node) return undefined;
    const sync = () => onSettle(el.id, node.offsetHeight);
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(node);
    return () => observer.disconnect();
  }, [isText, el.id, onSettle]);

  const isDrawing = el.type === 'drawing';
  return (
    <div
      ref={ref}
      data-el={el.id}
      role="button"
      tabIndex={passive || editing ? -1 : 0}
      aria-label={nameOf(el)}
      aria-pressed={selected}
      className={`sb-item absolute ${isDrawing ? 'sb-drawing' : ''} ${editing ? '' : 'cursor-move select-none'}`}
      style={{ ...boxStyle(el), touchAction: selected && !editing ? 'none' : undefined, pointerEvents: passive || isDrawing ? 'none' : undefined }}
    >
      <ElementContent
        el={el}
        mode="edit"
        editor={editing ? <TextEditor el={el} onChange={(v) => onText(el.id, v)} onDone={onDone} /> : undefined}
      />
    </div>
  );
});

const CORNERS = [
  [-1, -1, 'nwse-resize'],
  [1, -1, 'nesw-resize'],
  [1, 1, 'nwse-resize'],
  [-1, 1, 'nesw-resize'],
];
const SIDES = [
  [0, -1, 'ns-resize'],
  [1, 0, 'ew-resize'],
  [0, 1, 'ns-resize'],
  [-1, 0, 'ew-resize'],
];

const sidesFor = (el) => {
  if (el.type === 'text') return SIDES.filter(([sx, sy]) => sx || (sy === 1 && el.variant && el.variant !== 'none'));
  if (el.type === 'sticker' || el.type === 'calendar') return [];
  if (el.type === 'tracker') return el.variant === 'progress' ? SIDES.filter(([sx]) => sx) : [];
  return SIDES;
};

/** Outline, grips and turning handle for one piece. Sized in screen pixels at any zoom. */
function Handles({ el, scale, onResize, onRotate }) {
  const px = 1 / scale;
  const grip = (sx, sy, cursor, side) => {
    const long = 20 * px;
    const short = (side ? 8 : 12) * px;
    const w = side && sy ? long : short;
    const h = side && sx ? long : short;
    return (
      <span
        key={`${sx}${sy}`}
        data-handle={`${sx},${sy}`}
        onPointerDown={(e) => onResize(e, sx, sy)}
        className="sb-grip pointer-events-auto absolute"
        style={{
          width: w,
          height: h,
          left: `calc(${(sx + 1) * 50}% - ${w / 2}px)`,
          top: `calc(${(sy + 1) * 50}% - ${h / 2}px)`,
          borderWidth: 1.5 * px,
          borderRadius: 99,
          cursor,
        }}
      />
    );
  };
  const knob = 26 * px;
  // Kept inside the page when a piece sits against the bottom edge.
  const above = el.y + el.h + 50 * px > PAGE_H + 20;
  return (
    <div className="pointer-events-none absolute" style={{ ...boxStyle(el), zIndex: 2 }}>
      <span className="absolute" style={{ inset: -2 * px, border: `${1.5 * px}px solid ${'rgb(204 122 128)'}` }} />
      {/* On a small piece the side grips would cover it, so only the corners show. */}
      {sidesFor(el).filter(([sx]) => (sx ? el.h : el.w) * scale > 56).map(([sx, sy, c]) => grip(sx, sy, c, true))}
      {CORNERS.map(([sx, sy, c]) => grip(sx, sy, c, false))}
      <span
        data-handle="rotate"
        onPointerDown={onRotate}
        title="Drag to turn"
        className="sb-grip pointer-events-auto absolute flex cursor-grab items-center justify-center active:cursor-grabbing"
        style={{ width: knob, height: knob, borderWidth: 1.5 * px, borderRadius: 99, left: `calc(50% - ${knob / 2}px)`, [above ? 'top' : 'bottom']: -40 * px }}
      >
        <RotateCw size={13 * px} aria-hidden="true" />
      </span>
    </div>
  );
}

/**
 * The sheet being decorated. Owns pointer gestures only: every change goes out
 * through `changePage(update, key)`, which records it for undo.
 */
export default function Canvas({ page, scale, tool, pen, selection, setSelection, editingId, setEditingId, changePage, settlePage, onPickPhoto, onDropFiles }) {
  const stageRef = useRef(null);
  const [marquee, setMarquee] = useState(null);
  const [stroke, setStroke] = useState(null);
  const drawing = tool === 'draw';

  const byId = (id) => page.elements.find((e) => e.id === id);
  const selected = page.elements.filter((e) => selection.includes(e.id));
  const single = selected.length === 1 ? selected[0] : null;

  const toPage = (e) => {
    const rect = stageRef.current.getBoundingClientRect();
    return { x: (e.clientX - rect.left) / scale, y: (e.clientY - rect.top) / scale };
  };

  const patch = useCallback(
    (id, props, key) =>
      changePage((p) => ({ ...p, elements: p.elements.map((e) => (e.id === id ? { ...e, ...(typeof props === 'function' ? props(e) : props) } : e)) }), key),
    [changePage]
  );

  const settleHeight = useCallback(
    (id, height) =>
      settlePage((p) => {
        const el = p.elements.find((e) => e.id === id);
        if (!el || !height || Math.abs(el.h - height) < 1) return p;
        return { ...p, elements: p.elements.map((e) => (e.id === id ? { ...e, h: height } : e)) };
      }),
    [settlePage]
  );
  const onText = useCallback((id, text) => patch(id, { text }, `text-${id}`), [patch]);
  const onDone = useCallback(() => setEditingId(null), [setEditingId]);

  const activate = (el) => {
    if (el.type === 'text') setEditingId(el.id);
    else if (el.type === 'image') onPickPhoto(el.id);
  };

  const startStroke = (e) => {
    e.preventDefault();
    if (pen.mode === 'eraser') {
      const key = gestureKey();
      // Check all along the swipe, with a little width to it: the browser only
      // reports the pointer every so often, and a pen line is easy to jump over.
      let last = { x: e.clientX, y: e.clientY };
      const erase = (ev) => {
        const hits = new Set();
        const steps = Math.ceil(Math.hypot(ev.clientX - last.x, ev.clientY - last.y) / 4) || 1;
        for (let i = 0; i <= steps; i += 1) {
          const x = last.x + ((ev.clientX - last.x) * i) / steps;
          const y = last.y + ((ev.clientY - last.y) * i) / steps;
          [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5]].forEach(([ox, oy]) => {
            const id = document.elementFromPoint(x + ox, y + oy)?.closest?.('.sb-drawing')?.dataset.el;
            if (id) hits.add(id);
          });
        }
        last = { x: ev.clientX, y: ev.clientY };
        if (hits.size) changePage((p) => ({ ...p, elements: p.elements.filter((x) => !hits.has(x.id)) }), key);
      };
      erase(e);
      track(e.pointerId, erase);
      return;
    }
    let points = [toPage(e)];
    setStroke(points);
    track(
      e.pointerId,
      (ev) => {
        const p = toPage(ev);
        const last = points[points.length - 1];
        if (Math.hypot(p.x - last.x, p.y - last.y) < 2.5) return;
        points = [...points, p];
        // The server keeps 2000 points; thin a very long stroke instead of cutting it off.
        if (points.length > 1900) points = points.filter((_, i) => i % 2 === 0);
        setStroke(points);
      },
      () => {
        setStroke(null);
        const el = strokeToElement(points, pen.color, pen.mode === 'highlighter' ? pen.size * 5 : pen.size, pen.mode);
        changePage((p) => ({ ...p, elements: [...p.elements, el] }));
      }
    );
  };

  const startMarquee = (e) => {
    const keep = e.shiftKey ? selection : [];
    if (!e.shiftKey) setSelection([]);
    if (e.pointerType === 'touch') return; // a finger on empty paper scrolls instead
    const from = toPage(e);
    track(
      e.pointerId,
      (ev) => {
        const to = toPage(ev);
        const box = { x: Math.min(from.x, to.x), y: Math.min(from.y, to.y), w: Math.abs(to.x - from.x), h: Math.abs(to.y - from.y) };
        setMarquee(box);
        setSelection([...new Set([...keep, ...page.elements.filter((x) => intersects(boundsOf(x), box)).map((x) => x.id)])]);
      },
      () => setMarquee(null)
    );
  };

  const startMove = (e, el) => {
    const wasOnly = selection.length === 1 && selection[0] === el.id;
    let ids = selection;
    if (e.shiftKey) {
      ids = selection.includes(el.id) ? selection.filter((x) => x !== el.id) : [...selection, el.id];
      setSelection(ids);
      if (!ids.includes(el.id)) return;
    } else if (!selection.includes(el.id)) {
      ids = [el.id];
      setSelection(ids);
      // On touch the first tap only selects, so a page full of pieces can still be scrolled.
      if (e.pointerType === 'touch') return;
    }

    const key = gestureKey();
    const start = { x: e.clientX, y: e.clientY };
    const origin = new Map(page.elements.filter((x) => ids.includes(x.id)).map((x) => [x.id, { x: x.x, y: x.y }]));
    let moved = false;
    track(
      e.pointerId,
      (ev) => {
        let dx = (ev.clientX - start.x) / scale;
        let dy = (ev.clientY - start.y) / scale;
        if (!moved && Math.hypot(dx, dy) * scale < DRAG_THRESHOLD) return;
        moved = true;
        if (ev.shiftKey) {
          if (Math.abs(dx) > Math.abs(dy)) dy = 0;
          else dx = 0;
        }
        changePage(
          (p) => ({ ...p, elements: p.elements.map((x) => (origin.has(x.id) ? { ...x, x: origin.get(x.id).x + dx, y: origin.get(x.id).y + dy } : x)) }),
          key
        );
      },
      (ev) => {
        if (moved || ev.type === 'pointercancel' || e.shiftKey) return;
        // A plain click on something already selected opens it; an empty photo spot opens straight away.
        if ((wasOnly && el.type === 'text') || (el.type === 'image' && !el.src)) activate(el);
        else if (ids.length > 1) setSelection([el.id]);
      }
    );
  };

  const startResize = (e, sx, sy) => {
    e.preventDefault();
    e.stopPropagation();
    const el = single;
    const key = gestureKey();
    const from = toPage(e);
    const corner = Boolean(sx && sy);
    track(e.pointerId, (ev) => {
      const to = toPage(ev);
      // Shift lets the corner of a photo, paper or shape stretch freely.
      const free = ['shape', 'paper', 'tape', 'image'].includes(el.type) && ev.shiftKey;
      const { scale: ratio, ...box } = resizeElement(el, sx, sy, to.x - from.x, to.y - from.y, corner && !free);
      if (el.type === 'text') {
        if (corner) {
          const size = Math.min(240, Math.max(8, el.size * ratio));
          patch(el.id, { ...box, size, minH: el.minH ? el.minH * ratio : undefined }, key);
        } else if (sx) patch(el.id, { x: box.x, w: Math.max(40, box.w) }, key);
        else patch(el.id, { minH: box.h }, key);
      } else patch(el.id, box, key);
    });
  };

  const startRotate = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const el = single;
    const key = gestureKey();
    const center = centerOf(el);
    const from = angleFrom(center, toPage(e));
    track(e.pointerId, (ev) => {
      let angle = normalizeAngle(el.rotation + angleFrom(center, toPage(ev)) - from);
      if (ev.shiftKey) angle = Math.round(angle / 15) * 15;
      else if (Math.abs(angle) < 1.5) angle = 0; // easy to set straight again
      patch(el.id, { rotation: Math.round(angle * 10) / 10 }, key);
    });
  };

  const onPointerDown = (e) => {
    if (e.button !== 0) return;
    if (drawing) {
      startStroke(e);
      return;
    }
    const id = e.target.closest('[data-el]')?.dataset.el;
    if (id && id === editingId) return;
    if (editingId) setEditingId(null);
    const el = id && byId(id);
    if (el) startMove(e, el);
    else startMarquee(e);
  };

  return (
    <div
      ref={stageRef}
      data-testid="canvas"
      className={`relative shrink-0 ${drawing ? `sb-drawing-mode ${pen.mode === 'eraser' ? 'sb-erasing' : ''}` : ''}`}
      style={{ width: PAGE_W * scale, height: PAGE_H * scale, touchAction: drawing ? 'none' : undefined, cursor: drawing ? 'crosshair' : undefined }}
      onPointerDown={onPointerDown}
      onDoubleClick={(e) => {
        const el = !drawing && byId(e.target.closest('[data-el]')?.dataset.el);
        if (el && el.type === 'text' && el.id !== editingId) activate(el);
      }}
      onKeyDown={(e) => {
        const id = e.target.dataset?.el;
        if (!id || (e.key !== 'Enter' && e.key !== ' ')) return;
        e.preventDefault();
        if (selection.length === 1 && selection[0] === id) activate(byId(id));
        else setSelection([id]);
      }}
      onDragOver={(e) => {
        if ([...e.dataTransfer.types].includes('Files')) e.preventDefault();
      }}
      onDrop={(e) => {
        if (!e.dataTransfer.files.length) return;
        e.preventDefault();
        onDropFiles([...e.dataTransfer.files], toPage(e));
      }}
    >
      <div className="absolute left-0 top-0" style={{ width: PAGE_W, height: PAGE_H, transformOrigin: '0 0', transform: `scale(${scale})` }}>
        <div className="sb-sheet absolute inset-0 overflow-hidden shadow-paper-lg">
          <PageBackground value={page.background} />
          {page.elements.map((el) => (
            <Item key={el.id} el={el} selected={selection.includes(el.id)} editing={el.id === editingId} passive={drawing} onSettle={settleHeight} onText={onText} onDone={onDone} />
          ))}
          {stroke && (
            <svg className="pointer-events-none absolute inset-0" width={PAGE_W} height={PAGE_H} aria-hidden="true">
              <path
                d={strokePath(stroke.flatMap((p) => [p.x, p.y]))}
                fill="none"
                stroke={pen.color}
                strokeWidth={pen.mode === 'highlighter' ? pen.size * 5 : pen.size}
                strokeLinecap={pen.mode === 'highlighter' ? 'butt' : 'round'}
                strokeLinejoin="round"
                opacity={pen.mode === 'highlighter' ? 0.42 : 1}
              />
            </svg>
          )}
        </div>

        {/* Selection lives outside the sheet so handles aren't cut off at its edge. */}
        {single && !editingId && !drawing && <Handles el={single} scale={scale} onResize={startResize} onRotate={startRotate} />}
        {single && editingId && (
          <span className="pointer-events-none absolute" style={{ ...boxStyle(single), outline: `${1.5 / scale}px dashed rgb(204 122 128)`, outlineOffset: 2 / scale }} />
        )}
        {selected.length > 1 &&
          selected.map((el) => (
            <span key={el.id} className="pointer-events-none absolute" style={{ ...boxStyle(el), outline: `${1.5 / scale}px solid rgb(204 122 128)` }} />
          ))}
        {marquee && (
          <span
            className="pointer-events-none absolute"
            style={{ left: marquee.x, top: marquee.y, width: marquee.w, height: marquee.h, border: `${1 / scale}px solid rgb(204 122 128)`, backgroundColor: 'rgb(232 180 184 / .2)' }}
          />
        )}
      </div>
    </div>
  );
}
