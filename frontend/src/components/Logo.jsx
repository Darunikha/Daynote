import { Link } from 'react-router-dom';

/** The little ink bow that goes with the wordmark. */
export const Bow = ({ className = '' }) => (
  <svg viewBox="0 0 110 78" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
    <path d="M52 32C38 12 14 4 9 14c-5 11 12 26 42 21M58 32c13-20 37-29 43-19 5 11-13 26-42 22" />
    <path d="M50 29c4-3 8-3 11 0 2 4 1 7-1 9-3 2-7 2-10 0-2-3-2-6 0-9Z" />
    <path d="M51 38c-3 14-11 26-24 35M59 38c5 13 13 24 27 32" />
  </svg>
);

/**
 * Daynote wordmark. `stacked` puts the bow above it, for the sidebar; with
 * `rail` the word is hidden while the sidebar is collapsed to icons.
 */
export default function Logo({ to = '/dashboard', size = 'md', stacked = false, rail = false, className = '' }) {
  const text = stacked ? 'text-[34px]' : size === 'lg' ? 'text-4xl' : 'text-3xl';

  const inner = (
    <span className={`inline-flex items-center ${stacked ? 'flex-col' : 'gap-2'} ${className}`}>
      <span style={{ color: 'rgb(var(--accent-ink))' }}>
        <Bow className={stacked ? 'h-9 w-[52px]' : 'h-6 w-9'} />
      </span>
      <span className={`font-hand font-semibold leading-none ${text} ${rail ? 'lg:hidden xl:inline' : ''}`} style={{ color: 'rgb(var(--heading))' }}>
        Daynote
      </span>
    </span>
  );

  return to ? (
    <Link to={to} aria-label="Daynote home" className="inline-flex">
      {inner}
    </Link>
  ) : (
    inner
  );
}
