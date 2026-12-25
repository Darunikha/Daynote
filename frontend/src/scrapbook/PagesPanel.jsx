import { useDeferredValue } from 'react';
import { ArrowDown, ArrowUp, BookmarkPlus, Copy, LayoutTemplate, Plus, Trash2 } from 'lucide-react';
import { MAX_PAGES } from './constants';
import PageView from './PageView';

/** Page thumbnails: a column beside the canvas, or a strip under it on small screens. */
export default function PagesPanel({ pages, currentId, onSelect, onAdd, onAddFromTemplate, onDuplicate, onSaveLayout, onDelete, onMove }) {
  // Thumbnails may lag a frame or two behind while something is being dragged.
  const shown = useDeferredValue(pages);
  const full = pages.length >= MAX_PAGES;

  return (
    <aside aria-label="Pages" className="flex shrink-0 gap-3 overflow-auto px-3 py-2 lg:w-[172px] lg:flex-col lg:py-4 lg:pl-1 lg:pr-4">
      <ol className="flex gap-3 lg:flex-col">
        {shown.map((page, i) => {
          const active = page.id === currentId;
          return (
            <li key={page.id} className="group relative w-28 shrink-0 lg:w-full">
              <button
                type="button"
                onClick={() => onSelect(page.id)}
                aria-label={`Page ${i + 1}`}
                aria-current={active ? 'page' : undefined}
                className="block w-full rounded-lg p-1.5 transition-shadow"
                style={{ boxShadow: active ? 'inset 0 0 0 2px rgb(var(--accent))' : 'inset 0 0 0 1px rgb(var(--border))', backgroundColor: 'rgb(var(--surface))' }}
              >
                <PageView page={page} mode="preview" />
              </button>
              {active && (
                <div className="mt-1 flex items-center justify-center">
                  <PageAction label="Move page up" onClick={() => onMove(-1)} disabled={i === 0} icon={ArrowUp} />
                  <PageAction label="Move page down" onClick={() => onMove(1)} disabled={i === shown.length - 1} icon={ArrowDown} />
                  <PageAction label="Duplicate page" onClick={onDuplicate} disabled={full} icon={Copy} />
                  <PageAction label="Save page as a layout" onClick={onSaveLayout} icon={BookmarkPlus} />
                  <PageAction label="Delete page" onClick={onDelete} disabled={pages.length === 1} icon={Trash2} />
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <div className="flex w-28 shrink-0 gap-1.5 self-stretch lg:w-full lg:self-auto">
        <button
          type="button"
          onClick={onAdd}
          disabled={full}
          aria-label="Add a blank page"
          title="Add a blank page"
          className="flex min-h-[52px] flex-1 items-center justify-center rounded-lg transition-colors hover:bg-[rgb(var(--accent)/0.3)] disabled:opacity-40"
          style={{ backgroundColor: 'rgb(var(--accent) / 0.16)', color: 'rgb(var(--heading))' }}
        >
          <Plus size={20} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onAddFromTemplate}
          disabled={full}
          aria-label="Add a page from a layout"
          title="Add a page from a layout"
          className="flex min-h-[52px] flex-1 items-center justify-center rounded-lg transition-colors hover:bg-[rgb(var(--accent)/0.3)] disabled:opacity-40"
          style={{ backgroundColor: 'rgb(var(--accent) / 0.16)', color: 'rgb(var(--heading))' }}
        >
          <LayoutTemplate size={18} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}

const PageAction = ({ label, onClick, disabled, icon: Icon }) => (
  <button type="button" onClick={onClick} disabled={disabled} aria-label={label} title={label} className="muted rounded-md p-1.5 hover:bg-[rgb(var(--accent)/0.2)] disabled:opacity-30">
    <Icon size={14} aria-hidden="true" />
  </button>
);
