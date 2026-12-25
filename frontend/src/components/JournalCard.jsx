import { Link } from 'react-router-dom';
import { Star, MoreVertical, Pencil, Trash2, BookOpen, Lock, Hourglass, Mic } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import MoodBadge from './MoodBadge';
import EntryCharm from './EntryCharm';
import PageView, { PageBackground } from '../scrapbook/PageView';
import { relativeDay, excerpt } from '../utils/format';
import { mediaUrl } from '../services/uploadService';
import { INK } from '../scrapbook/constants';

/** The front of an entry: its scrapbook page, or its words on the paper it was written on. */
function Cover({ entry, isFeature, isMini }) {
  if (entry.scrapbook?.pages?.length) {
    return (
      <span className="relative block shadow-paper-lg">
        <PageView page={entry.scrapbook.pages[0]} />
      </span>
    );
  }

  const hidden = entry.isLocked || entry.isCapsuleLocked;
  const Icon = entry.isLocked ? Lock : Hourglass;
  return (
    <span className="relative block shadow-paper-lg">
      <EntryCharm values={entry.decorations} scale={0.6} />
      <span className="sb-sheet relative block aspect-[5/3] overflow-hidden">
        <PageBackground value={entry.paperStyle} />
        {hidden ? (
          <span className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-6 text-center text-sm" style={{ color: '#6B4B5A' }}>
            <Icon size={22} strokeWidth={1.6} aria-hidden="true" />
            {entry.isLocked ? 'This entry is password protected.' : entry.content.replace(/^\S+\s/, '')}
          </span>
        ) : (
          <span className="absolute inset-0 flex gap-4 p-[7%]" style={{ color: INK }}>
            <span className={`min-w-0 flex-1 overflow-hidden font-hand leading-snug ${isFeature ? 'text-2xl' : isMini ? 'text-base' : 'text-xl'}`}>
              {excerpt(entry.content, isFeature ? 420 : 230)}
            </span>
            {entry.imageUrl && (
              <img src={mediaUrl(entry.imageUrl)} alt="" loading="lazy" className="h-[78%] w-[36%] shrink-0 rotate-2 border-[5px] border-[#FFFDFA] object-cover shadow-paper-lg" />
            )}
          </span>
        )}
      </span>
    </span>
  );
}

/**
 * An entry shown as the page itself with a caption underneath, rather than a
 * card about it. `variant="feature"` is the large version on the home page,
 * `variant="mini"` the compact one.
 */
export default function JournalCard({ entry, variant = 'default', onToggleFavorite, onDelete, showMenu = true }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const close = (e) => {
      if (!menuRef.current?.contains(e.target)) setMenuOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [menuOpen]);

  const isFeature = variant === 'feature';
  const isMini = variant === 'mini';
  const pageCount = entry.scrapbook?.pageCount || 1;
  const menuItem = 'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors hover:bg-[rgb(var(--surface-alt))]';

  return (
    <article className="group relative flex flex-col">
      <Link to={`/journal/${entry._id}`} aria-label={`Open ${entry.title || 'Untitled entry'}`} className="relative block transition-transform duration-300 hover:-translate-y-1">
        {/* A second sheet peeks out when there's more than one page. */}
        {pageCount > 1 && <span aria-hidden="true" className="sb-sheet absolute inset-0 rotate-[1.6deg] bg-[#F7EFE6] shadow-paper" />}
        <Cover entry={entry} isFeature={isFeature} isMini={isMini} />
      </Link>

      <div className="mt-3 flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <h3 className={`truncate leading-snug ${isFeature ? 'text-xl' : 'text-[17px]'}`}>
            <Link to={`/journal/${entry._id}`} className="transition-colors hover:text-[rgb(var(--brandy))]">
              {entry.title || 'Untitled entry'}
            </Link>
          </h3>
          <p className="muted mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
            <time dateTime={new Date(entry.date).toISOString()}>{relativeDay(entry.date)}</time>
            {pageCount > 1 && <span>{pageCount} pages</span>}
            {entry.isDraft && <span style={{ color: 'rgb(var(--olive))' }}>Draft</span>}
            {entry.isTimeCapsule && (
              <span className="inline-flex items-center gap-1" title={entry.isCapsuleLocked ? 'Sealed time capsule' : 'Opened time capsule'}>
                <Hourglass size={11} aria-hidden="true" />
                {entry.isCapsuleLocked ? 'Sealed' : 'Capsule'}
              </span>
            )}
            {entry.audioUrl && (
              <span className="inline-flex items-center gap-1" title="Has a voice note">
                <Mic size={11} aria-hidden="true" /> Voice
              </span>
            )}
            {entry.isLocked && (
              <span className="inline-flex items-center gap-1" title="Password protected">
                <Lock size={11} aria-hidden="true" /> Locked
              </span>
            )}
          </p>
        </div>

        <div className="flex shrink-0 items-center">
          {onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(entry)}
              aria-label={entry.isFavorite ? 'Remove from favourites' : 'Add to favourites'}
              aria-pressed={entry.isFavorite}
              className="rounded-full p-1.5 transition-colors hover:bg-[rgb(var(--accent-soft))]"
            >
              <Star
                size={16}
                style={{ color: entry.isFavorite ? '#E0A94E' : 'rgb(var(--text-muted))' }}
                fill={entry.isFavorite ? '#E8C87C' : 'none'}
              />
            </button>
          )}

          {showMenu && (
            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Entry options"
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                className="muted rounded-full p-1.5 transition-colors hover:bg-[rgb(var(--accent-soft))] hover:text-[rgb(var(--heading))]"
              >
                <MoreVertical size={16} />
              </button>

              {menuOpen && (
                <div role="menu" className="card absolute bottom-9 right-0 z-20 w-40 animate-fade-up overflow-hidden !rounded-xl p-1 shadow-paper-lg">
                  <Link to={`/journal/${entry._id}`} role="menuitem" className={menuItem}>
                    <BookOpen size={14} /> Read
                  </Link>
                  <Link to={`/journal/${entry._id}/edit`} role="menuitem" className={menuItem}>
                    <Pencil size={14} /> Edit
                  </Link>
                  {onDelete && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onDelete(entry);
                      }}
                      className={menuItem}
                      style={{ color: 'rgb(var(--brandy))' }}
                    >
                      <Trash2 size={14} /> Delete
                    </button>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {!isMini && (entry.mood !== 'neutral' || entry.tags?.length > 0) && (
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {entry.mood !== 'neutral' && <MoodBadge mood={entry.mood} />}
          {entry.tags?.slice(0, 3).map((tag) => (
            <span key={tag} className="chip">#{tag}</span>
          ))}
          {entry.tags?.length > 3 && <span className="muted text-xs">+{entry.tags.length - 3}</span>}
        </div>
      )}
    </article>
  );
}
