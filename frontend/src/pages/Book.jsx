import { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import FlipBook from '../components/FlipBook';
import { SkeletonGrid } from '../components/Loading';
import useJournals from '../hooks/useJournals';

const pad = (n) => String(n).padStart(2, '0');
const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;

/** "2026-12" -> Date at the first of that month, in local time. */
const parseMonth = (key) => {
  const match = /^(\d{4})-(\d{2})$/.exec(key || '');
  if (!match) return null;
  const d = new Date(Number(match[1]), Number(match[2]) - 1, 1);
  return Number.isNaN(d.getTime()) ? null : d;
};

// Up to this many entries per book. The API caps a page at 60.
const BOOK_LIMIT = 60;

/** Your journal as a book: one book per month, turned page by page. */
export default function Book() {
  const [params, setParams] = useSearchParams();
  const current = new Date();
  const month = parseMonth(params.get('month')) || new Date(current.getFullYear(), current.getMonth(), 1);
  const key = monthKey(month);

  const filters = useMemo(() => {
    const start = new Date(month.getFullYear(), month.getMonth(), 1);
    const end = new Date(month.getFullYear(), month.getMonth() + 1, 0, 23, 59, 59, 999);
    return {
      from: start.toISOString(),
      to: end.toISOString(),
      sort: 'oldest',
      drafts: 'false',
      limit: BOOK_LIMIT,
    };
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  const { entries, pagination, loading, error } = useJournals(filters);

  const goToMonth = (offset) => {
    const d = new Date(month.getFullYear(), month.getMonth() + offset, 1);
    setParams({ month: monthKey(d) });
  };

  const title = month.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const isCurrent = key === monthKey(current);
  const truncated = pagination.total > entries.length;

  return (
    <div className="mx-auto w-full max-w-5xl">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl text-plum dark:text-night-text">Your book</h1>
          <p className="text-sm text-plum/70 dark:text-night-muted">One book for each month. Turn the pages to read it.</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" className="sb-tool !px-2" onClick={() => goToMonth(-1)} aria-label="Previous month">
            <ChevronLeft size={18} />
          </button>
          <span className="min-w-[10rem] text-center font-serif text-lg text-plum dark:text-night-text">{title}</span>
          <button type="button" className="sb-tool !px-2" onClick={() => goToMonth(1)} disabled={isCurrent} aria-label="Next month">
            <ChevronRight size={18} />
          </button>
        </div>
      </header>

      {loading ? (
        <SkeletonGrid />
      ) : error ? (
        <p role="alert" className="rounded-card bg-flamingo-50 p-6 text-center text-sm text-brandy">{error}</p>
      ) : (
        <>
          <FlipBook key={key} title={title} entries={entries} />
          {truncated && (
            <p className="mt-4 text-center text-xs text-plum/60 dark:text-night-muted">
              This month has {pagination.total} entries. The book shows the first {entries.length}.
            </p>
          )}
        </>
      )}
    </div>
  );
}
