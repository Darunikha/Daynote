import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getMood } from '../utils/moods';
import { excerpt, formatDate, toParagraphs } from '../utils/format';
import { PAPER_GRAIN } from '../scrapbook/surfaces';

/** How long a page takes to finish turning once let go. */
const TURN_MS = 900;
/** Movement under this many pixels is a click, not a drag. */
const DRAG_SLOP = 6;

// Cream paper: a base colour, a soft warm wash, and the fine fibre texture.
const PAPER = {
  backgroundColor: '#FBF6EC',
  backgroundImage: `${PAPER_GRAIN}, radial-gradient(ellipse at 30% 20%, rgba(255,255,255,0.55), transparent 60%)`,
};
const INK = '#4A3840';

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

/** Darkens the part of a page that sits in the gutter, where the paper bends into the spine. */
const Gutter = ({ side }) => (
  <span
    aria-hidden="true"
    className="pointer-events-none absolute inset-y-0 w-16"
    style={{
      [side]: 0,
      background: side === 'left'
        ? 'linear-gradient(to right, rgba(70,45,30,0.22), transparent)'
        : 'linear-gradient(to left, rgba(70,45,30,0.22), transparent)',
    }}
  />
);

/**
 * A book of journal entries. Each entry is one leaf of paper: its front is the
 * right-hand page (the entry itself), its back is the left-hand page (the date
 * and mood). Turning a leaf lifts it off the right side and lays it on the left.
 *
 * A page can be turned by clicking it, or by pressing on it and dragging: the
 * page follows the cursor, and letting go turns it only if it was pulled far
 * enough, otherwise it settles back where it was.
 */
export default function FlipBook({ title, entries, emptyText = 'Nothing written this month yet.' }) {
  const [turned, setTurned] = useState(0);
  // Which leaf is mid-turn after a commit, and a counter so the light sweep restarts each time.
  const [turning, setTurning] = useState({ index: -1, id: 0 });
  // The page currently being dragged: which leaf, which way, and how far (0 to 1).
  const [drag, setDrag] = useState(null);
  const count = entries.length;
  const shellRef = useRef(null);
  const press = useRef(null); // pointer down, before it has become a drag
  const moved = useRef(false); // true once a press has become a drag, so the click that follows is ignored

  useEffect(() => {
    if (turning.index < 0) return undefined;
    const timer = setTimeout(() => setTurning((t) => ({ ...t, index: -1 })), TURN_MS);
    return () => clearTimeout(timer);
  }, [turning.id, turning.index]);

  /** Moves the book to `target` pages turned, animating the leaf that crosses. */
  const settle = (target, leaf) => {
    const goal = Math.min(count, Math.max(0, target));
    if (goal === turned) return;
    setTurning((t) => ({ index: leaf, id: t.id + 1 }));
    setTurned(goal);
  };
  const next = () => settle(turned + 1, turned);
  const prev = () => settle(turned - 1, turned - 1);

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') next();
    if (e.key === 'ArrowLeft') prev();
  };

  // A click on the right page turns forward, on the left page turns back.
  const onClick = (e) => {
    if (moved.current) {
      moved.current = false;
      return;
    }
    const box = shellRef.current.getBoundingClientRect();
    if (e.clientX - box.left > box.width / 2) next();
    else prev();
  };

  const onPointerDown = (e) => {
    const box = shellRef.current.getBoundingClientRect();
    const half = box.width / 2;
    const onRight = e.clientX - box.left > half;
    // Pressing the right page pulls it forward; pressing the left page pulls it back.
    const dir = onRight ? (turned < count ? 1 : 0) : turned > 0 ? -1 : 0;
    if (!dir) return;
    press.current = { x: e.clientX, dir, leaf: dir > 0 ? turned : turned - 1 };
  };

  const onPointerMove = (e) => {
    const p = press.current;
    if (!p) return;
    if (!drag) {
      if (Math.abs(e.clientX - p.x) < DRAG_SLOP) return;
      // Only now does it count as a drag: capture the pointer so it can leave the book.
      moved.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    // The page's free edge sits under the cursor, so its angle depends only on
    // where the cursor is relative to the spine. The paper moves with the hand.
    const box = e.currentTarget.getBoundingClientRect();
    const half = box.width / 2;
    const fromSpine = e.clientX - (box.left + half);
    const angle = -(Math.acos(clamp(fromSpine / half, -1, 1)) * 180) / Math.PI;
    setDrag({ leaf: p.leaf, dir: p.dir, angle });
  };

  const release = (cancelled) => {
    const p = press.current;
    press.current = null;
    if (!drag || !p) return;
    // Past the spine the page has turned over: let go there and the turn completes.
    const turnIt = !cancelled && (drag.dir > 0 ? drag.angle < -90 : drag.angle > -90);
    if (turnIt) settle(turned + drag.dir, drag.leaf);
    setDrag(null);
  };

  if (count === 0) {
    return (
      <div className="flex min-h-[420px] items-center justify-center rounded-card p-8 text-center shadow-paper-lg" style={PAPER}>
        <div>
          <p className="font-serif text-2xl" style={{ color: INK }}>{title}</p>
          <p className="mt-2 text-sm opacity-70" style={{ color: INK }}>{emptyText}</p>
        </div>
      </div>
    );
  }

  const sweep = (i) =>
    turning.index === i ? (
      <span
        key={turning.id}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 animate-page-sweep"
        style={{ background: 'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.45) 50%, transparent 70%)' }}
      />
    ) : null;

  return (
    <div className="flex flex-col items-center gap-5">
      {/* The book's cover, with the pages set inside it. */}
      <div
        className="relative w-full max-w-[1000px] rounded-[1.1rem] p-3.5 sm:p-4"
        style={{
          background: 'linear-gradient(135deg, #7d5b6b 0%, #5e4252 55%, #4a3340 100%)',
          boxShadow: '0 1px 0 rgba(255,255,255,0.12) inset, 0 30px 50px -24px rgba(40,25,35,0.55), 0 12px 18px -10px rgba(40,25,35,0.4)',
        }}
      >
        <div
          ref={shellRef}
          role="group"
          aria-label={`${title}, ${count} ${count === 1 ? 'entry' : 'entries'}. Click, drag or use the arrow keys to turn pages.`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onClick={onClick}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={() => release(false)}
          onPointerCancel={() => release(true)}
          className="relative aspect-[1.5/1] min-h-[400px] w-full max-h-[640px] cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-flamingo-400"
          style={{ perspective: '2400px', touchAction: 'pan-y' }}
        >
          {/* Paper underneath the stack, with the page edges showing as thin layers. */}
          <div
            className="absolute inset-y-0 left-0 w-1/2 overflow-hidden rounded-l-md"
            style={{ ...PAPER, boxShadow: '-1px 0 0 #e9dfcc, -2px 0 0 #e2d6bf, -3px 1px 0 #d6c9b0, inset -8px 0 14px -10px rgba(70,45,30,0.3)' }}
          >
            <Gutter side="right" />
          </div>
          <div
            className="absolute inset-y-0 right-0 flex w-1/2 items-center justify-center overflow-hidden rounded-r-md p-8 text-center"
            style={{ ...PAPER, boxShadow: '1px 0 0 #e9dfcc, 2px 0 0 #e2d6bf, 3px 1px 0 #d6c9b0, inset 8px 0 14px -10px rgba(70,45,30,0.3)' }}
          >
            <Gutter side="left" />
            <p className="font-hand text-3xl" style={{ color: `${INK}99` }}>
              {turned === count ? 'The end of the month' : title}
            </p>
          </div>

          {entries.map((entry, i) => {
            const flipped = i < turned;
            const dragging = drag && drag.leaf === i;
            // While dragged, the leaf follows the pointer; otherwise it rests flat or turned.
            const angle = dragging ? drag.angle : flipped ? -180 : 0;
            // A page bent past flat catches less light: shade it as it turns through the middle.
            const shade = dragging ? 0.35 * Math.abs(Math.sin((angle * Math.PI) / 180)) : 0;
            const shading = dragging ? (
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[rgb(60,35,25)]" style={{ opacity: shade }} />
            ) : null;
            const mood = entry.mood ? getMood(entry.mood) : null;
            const paragraphs = entry.isLocked ? [] : toParagraphs(entry.content);
            return (
              <div
                key={entry._id}
                className={`absolute inset-y-0 left-1/2 w-1/2 origin-left [transform-style:preserve-3d] ${
                  dragging ? '' : 'transition-transform ease-[cubic-bezier(.45,.05,.3,1)] motion-reduce:transition-none'
                }`}
                style={{
                  transitionDuration: dragging ? '0ms' : `${TURN_MS}ms`,
                  transform: `rotateY(${angle}deg)`,
                  // Leaves not yet turned stack with the first on top. Turned leaves
                  // stack above all of those, the latest on top, so a page in flight
                  // is never hidden behind the pages it passes over.
                  zIndex: flipped ? count + i + 1 : count - i,
                }}
                aria-hidden={flipped}
              >
                {/* Front: the entry, on the right-hand page. */}
                <div
                  className="absolute inset-0 flex flex-col overflow-hidden rounded-r-md p-6 [backface-visibility:hidden] sm:p-9"
                  style={{ ...PAPER, boxShadow: '0 0 18px -6px rgba(70,45,30,0.25)' }}
                >
                  <Gutter side="left" />
                  {sweep(i)}
                  {shading}
                  <p className="font-serif text-xl" style={{ color: INK }}>{entry.title || 'Untitled entry'}</p>
                  {entry.imageUrl && !entry.isLocked && (
                    <img src={entry.imageUrl} alt="" draggable={false} className="mt-3 max-h-[35%] w-full rounded-sm object-cover shadow-md" />
                  )}
                  <div className="mt-3 flex-1 space-y-2 overflow-hidden font-serif text-[15px] leading-[1.7]" style={{ color: INK }}>
                    {entry.isLocked ? (
                      <p className="italic opacity-70">🔒 This entry is password protected.</p>
                    ) : paragraphs.length ? (
                      paragraphs.slice(0, 6).map((p, j) => <p key={j}>{excerpt(p, 320)}</p>)
                    ) : (
                      <p className="italic opacity-60">No words on this page.</p>
                    )}
                  </div>
                  <p className="pt-3 text-right font-serif text-xs opacity-50" style={{ color: INK }}>{i + 1}</p>
                </div>

                {/* Back: the left-hand page, with the date and mood. */}
                <div
                  className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-l-md p-6 [backface-visibility:hidden] [transform:rotateY(180deg)] sm:p-9"
                  style={{ ...PAPER, boxShadow: '0 0 18px -6px rgba(70,45,30,0.25)' }}
                >
                  <Gutter side="right" />
                  {sweep(i)}
                  {shading}
                  <div>
                    <p className="font-serif text-5xl" style={{ color: INK }}>{new Date(entry.date).getDate()}</p>
                    <p className="font-serif text-sm uppercase tracking-wide opacity-70" style={{ color: INK }}>
                      {formatDate(entry.date, { weekday: 'long', day: undefined, month: 'long', year: 'numeric' })}
                    </p>
                  </div>
                  {mood && (
                    <p className="font-hand text-2xl" style={{ color: INK }}>
                      {mood.emoji} {mood.label}
                    </p>
                  )}
                </div>
              </div>
            );
          })}

          {/* The spine: the pages curve into the binding. */}
          <div
            className="pointer-events-none absolute inset-y-0 left-1/2 w-10 -translate-x-1/2"
            style={{ background: 'linear-gradient(to right, transparent, rgba(60,35,25,0.2) 50%, transparent)' }}
          />
        </div>

        {/* Shadow the book casts on the table. */}
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-5 left-8 right-8 -z-10 h-8 rounded-full bg-black/25 blur-xl" />
      </div>

      <nav className="flex items-center gap-4" aria-label="Turn pages">
        <button type="button" className="sb-tool !px-2" onClick={prev} disabled={turned === 0} aria-label="Previous page">
          <ChevronLeft size={18} />
        </button>
        <span className="min-w-[8rem] text-center text-sm text-plum/70 dark:text-night-muted">
          {turned === 0 ? 'Cover' : turned === count ? 'End of month' : `Entry ${turned} of ${count}`}
        </span>
        <button type="button" className="sb-tool !px-2" onClick={next} disabled={turned === count} aria-label="Next page">
          <ChevronRight size={18} />
        </button>
      </nav>
      <p className="-mt-2 text-xs text-plum/60 dark:text-night-muted">Click a page, or press and drag it, to turn it.</p>
    </div>
  );
}
