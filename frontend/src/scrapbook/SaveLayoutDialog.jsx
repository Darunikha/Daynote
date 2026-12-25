import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Spinner } from '../components/Loading';
import { useToast } from '../context/ToastContext';
import { getErrorMessage } from '../services/api';
import layoutService from '../services/layoutService';
import { layoutFromPage } from './layouts';
import PageView from './PageView';

/** Saves the page being edited as a layout, showing exactly what will be kept. */
export default function SaveLayoutDialog({ page, defaultName, isPrivate, onClose }) {
  const toast = useToast();
  const [name, setName] = useState(defaultName.slice(0, 60));
  const [keepText, setKeepText] = useState(!isPrivate);
  const [keepPhotos, setKeepPhotos] = useState(false);
  const [saving, setSaving] = useState(false);
  const nameRef = useRef(null);
  const layout = useMemo(() => layoutFromPage(page, { keepText, keepPhotos }), [page, keepText, keepPhotos]);

  useEffect(() => {
    const before = document.activeElement;
    nameRef.current?.select();
    return () => before?.focus?.();
  }, []);
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && !saving && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [saving, onClose]);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await layoutService.add(name, layout);
      toast.success('Saved to your layouts');
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSaving(false);
    }
  };

  const option = (label, checked, onChange) => (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm" style={{ color: 'rgb(var(--heading))' }}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[#6B4B5A]" />
      {label}
    </label>
  );

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-end justify-center p-4 sm:items-center" role="dialog" aria-modal="true" aria-labelledby="layout-title">
      <div className="absolute inset-0 animate-fade-in bg-[rgb(31,29,29)]/40 backdrop-blur-[2px]" onClick={() => !saving && onClose()} aria-hidden="true" />
      <form onSubmit={save} className="card relative max-h-full w-full max-w-md animate-fade-up overflow-y-auto p-6 shadow-paper-lg">
        <h2 id="layout-title" className="mb-1 text-xl">Save as a layout</h2>
        <p className="muted mb-4 text-sm">Start new pages from this one. This page stays as it is.</p>

        <div className="mb-5 shadow-paper"><PageView page={layout} mode="preview" /></div>

        <label htmlFor="layout-name" className="label">Name</label>
        <input ref={nameRef} id="layout-name" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} placeholder="My layout" className="input mb-4" />

        <div className="space-y-2.5">
          {option('Keep the writing', keepText, setKeepText)}
          {option('Keep the photos', keepPhotos, setKeepPhotos)}
        </div>
        {isPrivate && (
          <p className="mt-3 text-xs leading-relaxed" style={{ color: 'rgb(var(--brandy))' }}>
            This entry is private, but layouts have no password. Anything in the preview above can be seen without one.
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" className="btn btn-ghost" onClick={onClose} disabled={saving}>Cancel</button>
          <button type="submit" className="btn btn-plum" disabled={saving}>
            {saving && <Spinner size={15} />}
            Save layout
          </button>
        </div>
      </form>
    </div>,
    document.body
  );
}
