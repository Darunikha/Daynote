import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getMood } from '../utils/moods';
import { excerpt, formatDate, toParagraphs } from '../utils/format';
import { PAPER_GRAIN } from '../scrapbook/surfaces';

/** How long one page takes to turn. Keep in step with the duration classes below. */
const TURN_MS = 900;

// Cream paper: a base colour, a soft warm wash, and the fine fibre texture.
const PAPER = {
  backgroundColor: '#FBF6EC',
  backgroundImage: `${PAPER_GRAIN}, radial-gradient(ellipse at 30% 20%, rgba(255,255,255,0.55), transparent 60%)`,
};
const INK = '#4A3840';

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
 */
export default function FlipBook({ title, entries, emptyText = 'Nothing written this month yet.' }) {
  const [turned, setTurned] = useState(0);
  // Which leaf is mid-turn, and a counter so the light sweep restarts on each turn.
  const [turning, setTurning] = useState({ index: -1, id: 0 });
  const count = entries.length;
  const shellRef = useRef(null);
  const swiped = useRef(false);
  const touchX = useRef(null);

  useEffect(() => {
    if (turning.index < 0) return undefined;
    const timer = setTimeout(() => setTurning((t) => ({ ...t, index: -1 })), TURN_MS);
    return () => clearTimeout(timer);
  }, [turning.id, turning.index]);

  const go = (next) => {
    const target = Math.min(count, Math.max(0, next));
    if (target === turned) return;
    // Forward turns the leaf at `turned`; backward turns the leaf before it.
    const leaf = target > turned ? turned : target;
    setTurning((t) => ({ index: leaf, id: t.id + 1 }));
    setTurned(target);
  };
  const next = () => go(turned + 1);
  const prev = () => go(turned - 1);

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') next();
    if (e.key === 'ArrowLeft') prev();
  };

  // Clicking the right page turns forward, clicking the left page turns back.
  const onClick = (e) => {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    const box = shellRef.current.getBoundingClientRect();
    if (e.clientX - box.left > box.width / 2) next();
    else prev();
  };

  // A swipe turns one page in the direction of the finger.
  const onTouchStart = (e) => {
    touchX.current = e.touches[0].clientX;
  };
  const onTouchEnd = (e) => {
    if (touchX.current == null) return;
    const dx = e.changedTouches[0].clientX - touchX.current;
    touchX.current = null;
    if (Math.abs(dx) < 40) return;
    swiped.current = true;
    if (dx < 0) next();
    else prev();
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
          aria-label={`${title}, ${count} ${count === 1 ? 'entry' : 'entries'}. Use the arrow keys or swipe to turn pages.`}
          tabIndex={0}
          onKeyDown={onKeyDown}
          onClick={onClick}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          className="relative aspect-[1.5/1] min-h-[400px] w-full max-h-[640px] cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-flamingo-400"
          style={{ perspective: '2400px' }}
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
            const mood = entry.mood ? getMood(entry.mood) : null;
            const paragraphs = entry.isLocked ? [] : toParagraphs(entry.content);
            return (
              <div
                key={entry._id}
                className="absolute inset-y-0 left-1/2 w-1/2 origin-left transition-transform ease-[cubic-bezier(.45,.05,.3,1)] motion-reduce:transition-none [transform-style:preserve-3d]"
                style={{
                  transitionDuration: `${TURN_MS}ms`,
                  transform: flipped ? 'rotateY(-180deg)' : 'rotateY(0deg)',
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
                  <p className="font-serif text-xl" style={{ color: INK }}>{entry.title || 'Untitled entry'}</p>
                  {entry.imageUrl && !entry.isLocked && (
                    <img src={entry.imageUrl} alt="" className="mt-3 max-h-[35%] w-full rounded-sm object-cover shadow-md" />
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
    </div>
  );
}
