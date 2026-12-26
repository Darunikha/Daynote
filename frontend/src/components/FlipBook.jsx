import { memo, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getMood } from '../utils/moods';
import { excerpt, formatDate, toParagraphs } from '../utils/format';
import { PAPER_GRAIN } from '../scrapbook/surfaces';

/** How long a page takes to finish turning once it is let go or clicked. */
const GLIDE_MS = 760;
/** Movement under this many pixels is a click, not a drag. */
const DRAG_SLOP = 6;
/** A turning page is cut into this many strips, so it can bend. */
const STRIPS = 24;
/** How sharply the page bends: near the spine it stays flat, towards the free edge it curls. */
const BEND_POWER = 2.2;

// Cream paper: a base colour, a soft warm wash, and the fine fibre texture.
const PAPER = {
  backgroundColor: '#FBF6EC',
  backgroundImage: `${PAPER_GRAIN}, radial-gradient(ellipse at 30% 20%, rgba(255,255,255,0.55), transparent 60%)`,
};
const INK = '#4A3840';
const SHADOW = '0 0 18px -6px rgba(70,45,30,0.25)';

const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Lays a bent page out as strips. Each strip starts where the last one ended
 * and is angled a little more, so the sheet curves. `base` is the angle the
 * hinge side rests at (0 for a right-hand page, -180 for a left-hand one), and
 * `angle` is where the free edge is now. Positions are in px from the spine.
 */
function bendStrips(pageW, angle, base) {
  const ds = pageW / STRIPS;
  const strips = [];
  let x = 0;
  let z = 0;
  for (let k = 0; k < STRIPS; k += 1) {
    const a = base + (angle - base) * Math.pow((k + 0.5) / STRIPS, BEND_POWER);
    strips.push({ k, x, z, a });
    const r = (a * Math.PI) / 180;
    x += ds * Math.cos(r);
    z -= ds * Math.sin(r); // CSS rotateY(a) turns the x axis towards -z, so this matches it
  }
  return { ds, strips };
}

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

/** The right-hand side of an entry: its title and text. Fills its parent. */
function PageFront({ entry, index }) {
  const paragraphs = entry.isLocked ? [] : toParagraphs(entry.content);
  return (
    <div className="absolute inset-0 flex flex-col p-6 sm:p-9" style={PAPER}>
      <Gutter side="left" />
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
      <p className="pt-3 text-right font-serif text-xs opacity-50" style={{ color: INK }}>{index + 1}</p>
    </div>
  );
}

/** The left-hand side of an entry: the date and mood. Fills its parent. */
function PageBack({ entry }) {
  const mood = entry.mood ? getMood(entry.mood) : null;
  return (
    <div className="absolute inset-0 flex flex-col justify-between p-6 sm:p-9" style={PAPER}>
      <Gutter side="right" />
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
  );
}

/**
 * One leaf of paper. At rest it is a flat sheet, rotated about the spine. While
 * it is moving (`bend` is set) it is drawn as bent strips instead.
 * Memoised, so only the leaf in motion re-renders as the page turns.
 */
const Leaf = memo(function Leaf({ entry, index, flipped, zIndex, bend }) {
  const base = 'absolute inset-y-0 left-1/2 w-1/2 origin-left [transform-style:preserve-3d]';

  if (bend) {
    const { ds, strips } = bendStrips(bend.pageW, bend.angle, bend.base);
    return (
      <div className={base} style={{ zIndex }}>
        {strips.map(({ k, x, z, a }) => {
          // Strips tilted away from the light are shaded, so the curl reads as a curve.
          const shade = (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[rgb(60,35,25)]"
              style={{ opacity: 0.16 * Math.abs(Math.sin((a * Math.PI) / 180)) }}
            />
          );
          return (
            <div
              key={k}
              className="absolute inset-y-0 left-0 origin-left [transform-style:preserve-3d]"
              style={{ width: ds + 0.6, transform: `translate3d(${x}px, 0, ${z}px) rotateY(${a}deg)` }}
            >
              {/* Front: this strip's slice of the right-hand page. */}
              <div className="absolute inset-0 overflow-hidden [backface-visibility:hidden]">
                <div className="absolute inset-y-0" style={{ width: bend.pageW, left: -k * ds }}>
                  <PageFront entry={entry} index={index} />
                </div>
                {shade}
              </div>
              {/* Back: this strip's slice of the left-hand page, mirrored as it lies flipped. */}
              <div className="absolute inset-0 overflow-hidden [backface-visibility:hidden] [transform:rotateY(180deg)]">
                <div className="absolute inset-y-0" style={{ width: bend.pageW, left: -(STRIPS - 1 - k) * ds }}>
                  <PageBack entry={entry} />
                </div>
                {shade}
              </div>
            </div>
          );
        })}
      </div>
    );
  }

  return (
    <div className={base} style={{ zIndex, transform: `rotateY(${flipped ? -180 : 0}deg)` }}>
      <div className="absolute inset-0 overflow-hidden rounded-r-md [backface-visibility:hidden]" style={{ boxShadow: SHADOW }}>
        <PageFront entry={entry} index={index} />
      </div>
      <div className="absolute inset-0 overflow-hidden rounded-l-md [backface-visibility:hidden] [transform:rotateY(180deg)]" style={{ boxShadow: SHADOW }}>
        <PageBack entry={entry} />
      </div>
    </div>
  );
});

/** Where a leaf rests: flat on the right (0) when unturned, flat on the left (-180) once turned. */
const restAngle = (leaf, turned) => (leaf < turned ? -180 : 0);

/**
 * A book of journal entries. Each entry is one leaf of paper: its front is the
 * right-hand page (the entry itself), its back is the left-hand page (the date
 * and mood).
 *
 * A page turns by clicking it, pressing and dragging it, pressing an arrow key
 * or swiping. While it turns it bends, the free edge curling over, and
 * releasing a drag past the spine completes the turn.
 */
export default function FlipBook({ title, entries, emptyText = 'Nothing written this month yet.' }) {
  const [turned, setTurned] = useState(0);
  // The leaf being moved: which one, the angle of its free edge, and the angle its hinge side rests at.
  const [motion, setMotion] = useState(null);
  const count = entries.length;
  const shellRef = useRef(null);
  const press = useRef(null); // pointer is down: { x, dir, leaf, active }
  const moved = useRef(false); // a drag just happened, so the click that follows is ignored
  const frame = useRef(0); // requestAnimationFrame id of the turn in progress; 0 when idle
  const angleNow = useRef(0); // mirror of the moving leaf's angle, read by the pointer handlers

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const showAt = (leaf, angle, base) => {
    angleNow.current = angle;
    setMotion({ leaf, angle, base, pageW: shellRef.current.clientWidth / 2 });
  };

  /** Eases a leaf from one angle to another over GLIDE_MS. */
  const glide = (leaf, from, to, base) => {
    cancelAnimationFrame(frame.current);
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(1, (now - start) / GLIDE_MS);
      showAt(leaf, from + (to - from) * easeInOut(t), base);
      if (t < 1) {
        frame.current = requestAnimationFrame(step);
      } else {
        frame.current = 0;
        setMotion(null);
      }
    };
    frame.current = requestAnimationFrame(step);
  };

  /** Turns the book to `target` pages turned. Turns are ignored while a page is already moving. */
  const turnTo = (target) => {
    if (frame.current) return;
    const goal = clamp(target, 0, count);
    if (goal === turned) return;
    const forward = goal > turned;
    const leaf = forward ? turned : goal;
    setTurned(goal);
    glide(leaf, restAngle(leaf, turned), restAngle(leaf, goal), forward ? 0 : -180);
  };
  const next = () => turnTo(turned + 1);
  const prev = () => turnTo(turned - 1);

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
    moved.current = false;
    if (frame.current) return;
    const box = shellRef.current.getBoundingClientRect();
    const onRight = e.clientX - box.left > box.width / 2;
    // Pressing the right page pulls it forward; pressing the left page pulls it back.
    const dir = onRight ? (turned < count ? 1 : 0) : turned > 0 ? -1 : 0;
    if (!dir) return;
    press.current = { x: e.clientX, dir, leaf: dir > 0 ? turned : turned - 1, active: false };
  };

  const onPointerMove = (e) => {
    const p = press.current;
    if (!p) return;
    if (!p.active) {
      if (Math.abs(e.clientX - p.x) < DRAG_SLOP) return;
      // Only now does it count as a drag: capture the pointer so it can leave the book.
      p.active = true;
      moved.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
    }
    // The free edge sits under the cursor: its angle depends only on where the cursor is from the spine.
    const box = e.currentTarget.getBoundingClientRect();
    const half = box.width / 2;
    const fromSpine = e.clientX - (box.left + half);
    const angle = -(Math.acos(clamp(fromSpine / half, -1, 1)) * 180) / Math.PI;
    showAt(p.leaf, angle, p.dir > 0 ? 0 : -180);
  };

  const release = (cancelled) => {
    const p = press.current;
    press.current = null;
    if (!p || !p.active) return;
    const angle = angleNow.current;
    const base = p.dir > 0 ? 0 : -180;
    // Past the spine the page has turned over: let go there and the turn completes.
    const commit = !cancelled && (p.dir > 0 ? angle < -90 : angle > -90);
    if (commit) {
      const goal = turned + p.dir;
      setTurned(goal);
      glide(p.leaf, angle, restAngle(p.leaf, goal), base);
    } else {
      glide(p.leaf, angle, restAngle(p.leaf, turned), base);
    }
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
            return (
              <Leaf
                key={entry._id}
                entry={entry}
                index={i}
                flipped={flipped}
                // Leaves not yet turned stack with the first on top. Turned leaves stack
                // above them, the latest on top, so a page in motion is never hidden.
                zIndex={flipped ? count + i + 1 : count - i}
                bend={motion && motion.leaf === i ? motion : null}
              />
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
