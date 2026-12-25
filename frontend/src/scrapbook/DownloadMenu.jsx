import { useEffect, useRef, useState } from 'react';
import { Download, FileText, Image as ImageIcon } from 'lucide-react';
import { Spinner } from '../components/Loading';
import { useToast } from '../context/ToastContext';

/** Saves the page being read as a picture, or the whole entry as a PDF. */
export default function DownloadMenu({ scrapbook, index, title }) {
  const toast = useToast();
  const ref = useRef(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState('');
  const count = scrapbook.pages.length;

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const run = async (kind) => {
    setOpen(false);
    setBusy('Preparing…');
    try {
      const { downloadImage, downloadPdf } = await import('./download');
      if (kind === 'pdf') await downloadPdf(scrapbook, title, (n) => count > 1 && setBusy(`Page ${n} of ${count}`));
      else await downloadImage(scrapbook, index, title);
      toast.success(kind === 'pdf' ? 'Your PDF is ready' : 'Your picture is ready');
    } catch (err) {
      toast.error(err.message || 'That could not be downloaded. Please try again.');
    } finally {
      setBusy('');
    }
  };

  const item = 'flex w-full items-center gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[rgb(var(--surface-alt))]';
  return (
    <div className="relative" ref={ref}>
      <button type="button" className="btn btn-ghost !px-3.5 !py-2 text-sm" onClick={() => setOpen((o) => !o)} disabled={Boolean(busy)} aria-haspopup="menu" aria-expanded={open} aria-label={busy || 'Download'} title="Download">
        {busy ? <Spinner size={14} /> : <Download size={14} aria-hidden="true" />}
        <span className="hidden sm:inline">{busy || 'Download'}</span>
      </button>
      {open && (
        <div role="menu" className="card absolute right-0 top-full z-30 mt-1.5 p-1.5">
          <button type="button" role="menuitem" className={item} onClick={() => run('image')}>
            <ImageIcon size={15} aria-hidden="true" /> {count > 1 ? 'This page as an image' : 'As an image'}
          </button>
          <button type="button" role="menuitem" className={item} onClick={() => run('pdf')}>
            <FileText size={15} aria-hidden="true" /> {count > 1 ? `All ${count} pages as a PDF` : 'As a PDF'}
          </button>
        </div>
      )}
    </div>
  );
}
