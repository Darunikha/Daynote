import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import PageView from './PageView';

/** Reads a finished scrapbook one page at a time. */
export default function Reader({ scrapbook }) {
  const [index, setIndex] = useState(0);
  const pages = scrapbook.pages;
  const page = pages[Math.min(index, pages.length - 1)];
  const go = (i) => setIndex(Math.min(pages.length - 1, Math.max(0, i)));

  return (
    <div
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') go(index + 1);
        if (e.key === 'ArrowLeft') go(index - 1);
      }}
    >
      {/* On a phone the page would be tiny at full width, so it can be scrolled sideways instead. */}
      <div className="-mx-4 overflow-x-auto px-4 pb-4 sm:mx-0 sm:px-0">
        <div className="min-w-[620px] shadow-paper-lg sm:min-w-0">
          <PageView key={page.id} page={page} interactive />
        </div>
      </div>

      {pages.length > 1 && (
        <nav className="mt-3 flex items-center justify-center gap-3" aria-label="Pages">
          <button type="button" className="sb-tool !px-2" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous page"><ChevronLeft size={18} /></button>
          <ol className="flex max-w-full gap-2.5 overflow-x-auto p-1">
            {pages.map((p, i) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Page ${i + 1} of ${pages.length}`}
                  aria-current={i === index ? 'page' : undefined}
                  className="block w-24 rounded-md p-1"
                  style={{ boxShadow: i === index ? 'inset 0 0 0 2px rgb(var(--accent))' : 'none' }}
                >
                  <PageView page={p} />
                </button>
              </li>
            ))}
          </ol>
          <button type="button" className="sb-tool !px-2" onClick={() => go(index + 1)} disabled={index === pages.length - 1} aria-label="Next page"><ChevronRight size={18} /></button>
        </nav>
      )}
    </div>
  );
}
