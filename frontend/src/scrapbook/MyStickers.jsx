import { useCallback, useEffect, useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import { Spinner } from '../components/Loading';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import stickerService from '../services/stickerService';
import { prepareSticker } from './images';
import { StickerArt } from './stickers';

// Kept between visits so the panel opens with the stickers already in it. Tied
// to the account, so signing in as someone else starts empty.
let remembered = { userId: null, list: null };

/**
 * The stickers someone has uploaded, with a tile to add more. `onRemove` turns
 * on the remove buttons and is told which sticker went.
 */
export default function MyStickers({ onPick, onRemove, selected = [], size = 56, columns = 'grid-cols-4' }) {
  const { user } = useAuth();
  const toast = useToast();
  const userId = user?._id;
  const inputRef = useRef(null);
  const [list, setList] = useState(remembered.userId === userId ? remembered.list : null);
  const [failed, setFailed] = useState(false);
  const [adding, setAdding] = useState(0);
  const [removing, setRemoving] = useState(null);
  const [busy, setBusy] = useState(false);

  const update = useCallback(
    (change) => {
      const before = remembered.userId === userId ? remembered.list : null;
      remembered = { userId, list: change(before || []) };
      setList(remembered.list);
    },
    [userId]
  );

  const load = useCallback(() => {
    setFailed(false);
    return stickerService.list().then((stickers) => update(() => stickers));
  }, [update]);

  useEffect(() => {
    let active = true;
    load().catch(() => active && setFailed(true));
    return () => {
      active = false;
    };
  }, [load]);

  const add = async (files) => {
    setAdding(files.length);
    let added = 0;
    for (const file of files) {
      try {
        const sticker = await stickerService.add(await prepareSticker(file));
        update((l) => [sticker, ...l.filter((s) => s.id !== sticker.id)]);
        added += 1;
      } catch (err) {
        const reason = err.response || err.request ? getErrorMessage(err) : err.message;
        toast.error(files.length > 1 ? `${file.name}: ${reason}` : reason);
      }
      setAdding((n) => n - 1);
    }
    if (added) toast.success(added === 1 ? 'Sticker added' : `${added} stickers added`);
  };

  const remove = async () => {
    setBusy(true);
    try {
      await stickerService.remove(removing.id);
      update((l) => l.filter((s) => s.id !== removing.id));
      onRemove(removing);
      setRemoving(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className={`grid gap-1 ${columns}`}>
        <button
          type="button"
          className="sb-pick flex flex-col items-center justify-center gap-1.5 text-center text-xs leading-tight"
          style={{ minHeight: size + 14, backgroundColor: 'rgb(var(--accent) / 0.14)', color: 'rgb(var(--heading))' }}
          disabled={adding > 0}
          onClick={() => inputRef.current.click()}
        >
          {adding > 0 ? <Spinner size={18} /> : <ImagePlus size={18} strokeWidth={1.7} aria-hidden="true" />}
          {adding > 0 ? 'Adding…' : 'Upload'}
        </button>

        {(list || []).map((s) => {
          const scale = Math.min(size / s.w, size / s.h);
          return (
            <div key={s.id} className="group relative">
              <button type="button" className="sb-pick flex w-full items-center justify-center" style={{ minHeight: size + 14 }} title={s.label} aria-label={s.label} aria-pressed={selected.includes(s.value)} onClick={() => onPick(s)}>
                <span className="block" style={{ width: s.w * scale, height: s.h * scale }}>
                  <StickerArt value={s.value} src={s.src} />
                </span>
              </button>
              {onRemove && (
                <button
                  type="button"
                  aria-label={`Remove ${s.label}`}
                  title="Remove"
                  onClick={() => setRemoving(s)}
                  className="absolute right-0.5 top-0.5 flex h-7 w-7 items-center justify-center rounded-full border shadow-paper transition-opacity focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:hover)]:opacity-0"
                  style={{ backgroundColor: 'rgb(var(--surface))', color: 'rgb(var(--heading))' }}
                >
                  <X size={13} aria-hidden="true" />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {failed && (
        <p role="alert" className="muted mt-2 text-xs">
          Your own stickers could not be loaded.{' '}
          <button type="button" className="underline" onClick={() => load().catch(() => setFailed(true))}>Try again</button>
        </p>
      )}
      {list?.length === 0 && !failed && <p className="muted mt-2 text-xs leading-relaxed">PNGs with a see-through background look best.</p>}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        data-testid="sticker-input"
        onChange={(e) => {
          const files = [...e.target.files];
          e.target.value = '';
          if (files.length) add(files);
        }}
      />
      {onRemove && (
        <ConfirmDialog
          open={Boolean(removing)}
          title="Remove this sticker?"
          message="It will leave your collection. Pages you have already saved with it will keep it."
          confirmLabel="Remove sticker"
          onConfirm={remove}
          onCancel={() => setRemoving(null)}
          loading={busy}
        />
      )}
    </>
  );
}
