import { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getMood } from '../utils/moods';
import { excerpt, formatDate, toParagraphs } from '../utils/format';

/**
 * A book of journal entries. Each entry is one leaf: its front is the page you
 * read (the entry itself), its back is the left-hand page (the date and mood).
 * Turning a leaf moves it from the right side of the book to the left.
 */
export default function FlipBook({ title, entries, emptyText = 'Nothing written this month yet.' }) {
  const [turned, setTurned] = useState(0);
  const count = entries.length;
  const shellRef = useRef(null);

  const go = (next) => setTurned(Math.min(count, Math.max(0, next)));
  const next = () => go(turned + 1);
  const prev = () => go(turned - 1);

  const onKeyDown = (e) => {
    if (e.key === 'ArrowRight') next();
    if (e.key === 'ArrowLeft') prev();
  };

  // Clicking the right page turns forward, clicking the left page turns back.
  const onClick = (e) => {
    const box = shellRef.current.getBoundingClientRect();
    if (e.clientX - box.left > box.width / 2) next();
    else prev();
  };

  if (count === 0) {
    return (
      <div className="flex min-h-[420px] items-center justify-center rounded-card bg-vanilla p-8 text-center shadow-paper-lg dark:bg-night-card">
        <div>
          <p className="font-serif text-2xl text-plum dark:text-night-text">{title}</p>
          <p className="mt-2 text-sm text-plum/70 dark:text-night-muted">{emptyText}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center gap-4">
      <div
        ref={shellRef}
        role="group"
        aria-label={`${title}, ${count} ${count === 1 ? 'entry' : 'entries'}. Use the arrow keys to turn pages.`}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onClick={onClick}
        className="relative aspect-[1.5/1] w-full max-w-[960px] cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-flamingo-400 min-h-[420px] max-h-[640px]"
        style={{ perspective: '2200px' }}
      >
        {/* Cover and the paper beneath the stack. */}
        <div className="absolute inset-y-0 left-0 w-1/2 rounded-l-card bg-plum-light/10 shadow-paper-lg dark:bg-night-border" />
        <div className="absolute inset-y-0 right-0 flex w-1/2 items-center justify-center rounded-r-card bg-vanilla p-8 text-center dark:bg-night-card">
          <p className="font-hand text-3xl text-plum/60 dark:text-night-muted">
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
              className="absolute inset-y-0 left-1/2 w-1/2 origin-left transition-transform duration-[900ms] ease-in-out motion-reduce:transition-none [transform-style:preserve-3d]"
              style={{
                transform: flipped ? 'rotateY(-180deg)' : 'rotateY(0deg)',
                zIndex: flipped ? i + 1 : count - i,
              }}
              aria-hidden={flipped}
            >
              {/* Front: the entry, on the right page. */}
              <div className="absolute inset-0 flex flex-col overflow-hidden rounded-r-card bg-vanilla p-6 shadow-paper-lg [backface-visibility:hidden] dark:bg-night-card sm:p-8">
                <p className="font-serif text-xl text-plum dark:text-night-text">{entry.title || 'Untitled entry'}</p>
                {entry.imageUrl && !entry.isLocked && (
                  <img src={entry.imageUrl} alt="" className="mt-3 max-h-[35%] w-full rounded-lg object-cover" />
                )}
                <div className="mt-3 flex-1 space-y-2 overflow-hidden text-[15px] leading-relaxed text-plum/90 dark:text-night-text/90">
                  {entry.isLocked ? (
                    <p className="italic text-plum/60 dark:text-night-muted">🔒 This entry is password protected.</p>
                  ) : paragraphs.length ? (
                    paragraphs.slice(0, 6).map((p, j) => <p key={j}>{excerpt(p, 320)}</p>)
                  ) : (
                    <p className="italic text-plum/50 dark:text-night-muted">No words on this page.</p>
                  )}
                </div>
                <p className="pt-3 text-right text-xs text-plum/50 dark:text-night-muted">{i + 1} / {count}</p>
              </div>

              {/* Back: the left page, with the date and mood. */}
              <div className="absolute inset-0 flex flex-col justify-between overflow-hidden rounded-l-card bg-vanilla p-6 shadow-paper-lg [backface-visibility:hidden] [transform:rotateY(180deg)] dark:bg-night-card sm:p-8">
                <div>
                  <p className="font-serif text-4xl text-plum dark:text-night-text">
                    {new Date(entry.date).getDate()}
                  </p>
                  <p className="text-sm uppercase tracking-wide text-plum/70 dark:text-night-muted">
                    {formatDate(entry.date, { weekday: 'long', day: undefined, month: 'long', year: 'numeric' })}
                  </p>
                </div>
                {mood && (
                  <p className="font-hand text-2xl text-plum dark:text-night-text">
                    {mood.emoji} {mood.label}
                  </p>
                )}
              </div>
            </div>
          );
        })}

        {/* Spine */}
        <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-plum/25 to-transparent" />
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
