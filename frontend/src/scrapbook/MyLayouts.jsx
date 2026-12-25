import { useState } from 'react';
import { X } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import layoutService from '../services/layoutService';
import PageView from './PageView';
import useMine from './useMine';

/** The layouts someone has saved. `empty` is shown while there are none; `heading` only when there are. */
export default function MyLayouts({ onPick, removable = false, className = 'grid-cols-2 gap-3', heading, empty = null }) {
  const toast = useToast();
  const { list, update, failed, reload } = useMine('layouts', layoutService.list);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);

  const remove = async () => {
    setBusy(true);
    try {
      await layoutService.remove(removing.id);
      update((l) => l.filter((x) => x.id !== removing.id));
      setRemoving(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (failed && !list) {
    return (
      <p role="alert" className="muted text-xs">
        Your own layouts could not be loaded.{' '}
        <button type="button" className="underline" onClick={reload}>Try again</button>
      </p>
    );
  }
  if (!list) return null;
  if (!list.length) return empty;

  return (
    <>
      {heading}
      <ul className={`grid ${className}`}>
        {list.map((l) => (
          <li key={l.id} className="group relative">
            <button type="button" className="block w-full text-left" onClick={() => onPick(l)}>
              <span className="block shadow-paper transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:rotate-[-0.4deg]">
                <PageView page={l.page} mode="preview" />
              </span>
              <span className="mt-2 block truncate text-sm font-medium" style={{ color: 'rgb(var(--heading))' }}>{l.name}</span>
            </button>
            {removable && (
              <button
                type="button"
                aria-label={`Remove ${l.name}`}
                title="Remove"
                onClick={() => setRemoving(l)}
                className="absolute right-1.5 top-1.5 flex h-8 w-8 items-center justify-center rounded-full border shadow-paper transition-opacity focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0"
                style={{ backgroundColor: 'rgb(var(--surface))', color: 'rgb(var(--heading))' }}
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {removable && (
        <ConfirmDialog
          open={Boolean(removing)}
          title="Remove this layout?"
          message={`"${removing?.name}" will leave your layouts. Pages you have already saved from it won't change.`}
          confirmLabel="Remove layout"
          onConfirm={remove}
          onCancel={() => setRemoving(null)}
          loading={busy}
        />
      )}
    </>
  );
}
