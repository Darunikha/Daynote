import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PenLine } from 'lucide-react';
import PasswordModal from '../components/PasswordModal';
import { PageLoader } from '../components/Loading';
import { useAuth } from '../context/AuthContext';
import journalService from '../services/journalService';
import { getErrorMessage } from '../services/api';
import { backupKey, clearBackup, readBackup } from '../scrapbook/backup';
import { classicToPages } from '../scrapbook/convert';
import { pageFromLayout } from '../scrapbook/layouts';
import { createPage, dropSpot } from '../scrapbook/model';
import MyLayouts from '../scrapbook/MyLayouts';
import PageView from '../scrapbook/PageView';
import { TemplateGrid, stickerElement } from '../scrapbook/panels';
import ScrapbookEditor from '../scrapbook/ScrapbookEditor';
import { getSticker } from '../scrapbook/stickers';
import { buildTemplate, isTemplate } from '../scrapbook/templates';
import { formatLongDate, toDateInput } from '../utils/format';
import JournalEditor from './JournalEditor';

const metaFrom = (e = {}) => ({
  title: !e.title || e.title === 'Untitled entry' ? '' : e.title,
  date: toDateInput(e.date || new Date()),
  tags: e.tags || [],
  isFavorite: Boolean(e.isFavorite),
  isDraft: Boolean(e.isDraft),
  isTimeCapsule: Boolean(e.isTimeCapsule),
  unlockDate: e.unlockDate ? toDateInput(e.unlockDate) : '',
  audioUrl: e.audioUrl || '',
  audioTranscript: e.audioTranscript || '',
});

/** A blank page with the stickers chosen on the Stickers page laid out on it. `own` are the uploaded ones. */
const pageWithStickers = (names, own = []) => {
  const elements = [];
  names
    .map((name) => getSticker(name) || own.find((s) => s.value === name))
    .filter(Boolean)
    .forEach((s, i) => elements.push(stickerElement(s, { ...dropSpot(i, s.w, s.h), x: 90 + (i % 6) * 180, y: 90 + Math.floor(i / 6) * 180 })));
  return createPage('warm-cream', elements);
};

const Shell = ({ children }) => <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</div>;

/** First stop for a new entry: pick a layout, a blank page, or just write. */
function StartPage({ date, unfinished, onContinue, onDiscard, onPick, onPickMine }) {
  const columns = 'grid-cols-1 gap-x-6 gap-y-8 min-[480px]:grid-cols-2 lg:grid-cols-3';
  return (
    <Shell>
      <h1 className="text-3xl sm:text-4xl">Start a new page</h1>
      <p className="muted mt-2 text-sm">
        For {formatLongDate(`${date}T12:00`)}. A layout is only a starting point: move, change or remove anything on it.
      </p>

      {unfinished && (
        <div className="mt-6 flex flex-wrap items-center gap-5 rounded-xl p-4" style={{ backgroundColor: 'rgb(var(--accent-soft))' }}>
          <span className="w-40 shrink-0 rotate-[-1.5deg] shadow-paper"><PageView page={unfinished.pages[0]} mode="preview" /></span>
          <div className="min-w-[200px] flex-1">
            <p className="font-serif text-lg" style={{ color: 'rgb(var(--heading))' }}>{unfinished.meta?.title || 'A page you were making'}</p>
            <p className="muted text-sm">Never saved. It&apos;s only on this device.</p>
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn btn-plum" onClick={onContinue}>Continue</button>
            <button type="button" className="btn btn-ghost" onClick={onDiscard}>Discard</button>
          </div>
        </div>
      )}

      <MyLayouts
        onPick={onPickMine}
        removable
        className={`mb-12 ${columns}`}
        heading={<h2 className="mb-4 mt-8 text-xl">My layouts</h2>}
      />

      <div className="mt-8">
        <h2 className="mb-4 text-xl">Ready-made layouts</h2>
        <TemplateGrid
          className={columns}
          onPick={onPick}
          extra={
            <li>
              <Link to={`/journal/new?mode=write&date=${date}`} className="group block">
                <span className="flex aspect-[5/3] items-center justify-center border border-dashed transition-colors group-hover:bg-[rgb(var(--accent)/0.12)]" style={{ borderColor: 'rgb(var(--text-muted) / 0.5)' }}>
                  <PenLine size={26} strokeWidth={1.5} aria-hidden="true" style={{ color: 'rgb(var(--heading))' }} />
                </span>
                <span className="mt-2 block text-sm font-medium" style={{ color: 'rgb(var(--heading))' }}>Just write</span>
                <span className="muted block text-xs">The simple editor, words first.</span>
              </Link>
            </li>
          }
        />
      </div>
    </Shell>
  );
}

const Notice = ({ title, children }) => (
  <Shell>
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="mb-2 text-2xl">{title}</h1>
      <p className="muted mb-6 text-sm">{children}</p>
      <Link to="/journal" className="btn btn-primary">Back to my journal</Link>
    </div>
  </Shell>
);

/**
 * Chooses the right editor for /journal/new and /journal/:id/edit. New entries
 * and scrapbook entries open on the canvas; entries written in the classic
 * editor keep opening there, unless ?scrapbook=1 asks to lay them out as pages.
 */
export default function EntryEditor() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') || '') ? params.get('date') : toDateInput();
  const convert = params.get('scrapbook') === '1';

  // What the canvas is open on. Kept when a new entry gets its id on first
  // save, so the page, zoom and undo history all carry on uninterrupted.
  const [session, setSession] = useState(null);
  const createdId = useRef(null);
  const [entry, setEntry] = useState(null);
  const [state, setState] = useState(id ? 'loading' : 'ready');
  const [error, setError] = useState('');
  const [password, setPassword] = useState({ busy: false, error: '' });
  const [unfinished, setUnfinished] = useState(null);

  const open = (loaded) => {
    setEntry(loaded);
    if (loaded.isCapsuleLocked) {
      setState('sealed');
      return;
    }
    if (loaded.scrapbook || convert) {
      const pages = loaded.scrapbook?.pages || classicToPages(loaded);
      if (!pages) {
        setState('too-long');
        return;
      }
      const backup = readBackup(backupKey(user?._id, loaded._id));
      setSession({ key: loaded._id, pages, meta: metaFrom(loaded), isLocked: loaded.isLocked, dirty: !loaded.scrapbook, backup });
    }
    setState('ready');
  };

  useEffect(() => {
    if (id && id === createdId.current) return undefined;
    createdId.current = null;
    setSession(null);
    setEntry(null);
    setError('');
    if (!id) {
      setState('ready');
      setUnfinished(readBackup(backupKey(user?._id)));
      return undefined;
    }
    let active = true;
    setState('loading');
    journalService
      .get(id)
      .then((res) => {
        if (!active) return;
        if (res.data.isUnlocked) open(res.data.entry);
        else setState('locked');
      })
      .catch((err) => {
        if (!active) return;
        setError(getErrorMessage(err));
        setState('error');
      });
    return () => {
      active = false;
    };
    // `open` only reads values that are fixed for a given address.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, convert]);

  // A layout or a set of stickers in the address starts the canvas directly.
  const template = params.get('template');
  const stickers = params.get('stickers');
  const { state: passed } = useLocation();
  const layout = params.get('layout') ? passed?.layout : null;
  useEffect(() => {
    if (id || (!isTemplate(template) && !stickers && !layout)) {
      if (!id) setSession((s) => (s?.key?.startsWith('new') ? null : s));
      return;
    }
    const page = stickers ? pageWithStickers(stickers.split(',').slice(0, 24), passed?.stickers) : layout ? pageFromLayout(layout, date) : buildTemplate(template, `${date}T12:00`);
    setSession({ key: `new-${page.id}`, pages: [page], meta: metaFrom({ date: `${date}T12:00` }), dirty: Boolean(stickers) });
  }, [id, template, stickers, layout, passed, date]);

  const unlock = async (value) => {
    setPassword({ busy: true, error: '' });
    try {
      const res = await journalService.unlock(id, value);
      setPassword({ busy: false, error: '' });
      const e = res.data.entry;
      open({ ...e, isCapsuleLocked: Boolean(e.isTimeCapsule && e.unlockDate && new Date(e.unlockDate) > new Date()) });
    } catch (err) {
      setPassword({ busy: false, error: getErrorMessage(err) });
    }
  };

  if (session) {
    return (
      <ScrapbookEditor
        key={session.key}
        entryId={id}
        initialPages={session.pages}
        initialMeta={session.meta}
        startDirty={session.dirty}
        isLocked={session.isLocked}
        backup={session.backup}
        storageKey={backupKey(user?._id, id)}
        onCreated={(newId) => {
          createdId.current = newId;
          navigate(`/journal/${newId}/edit`, { replace: true });
        }}
        onLeave={() => navigate(id ? `/journal/${id}` : '/journal')}
      />
    );
  }

  if (!id) {
    if (params.get('mode') === 'write') return <Shell><JournalEditor /></Shell>;
    if (isTemplate(template) || stickers || layout) return null;
    return (
      <StartPage
        date={date}
        unfinished={unfinished}
        onContinue={() => setSession({ key: 'new-restored', pages: unfinished.pages, meta: { ...metaFrom(), ...unfinished.meta }, dirty: true })}
        onDiscard={() => {
          clearBackup(backupKey(user?._id));
          setUnfinished(null);
        }}
        onPick={(value) => navigate(`/journal/new?template=${value}&date=${date}`)}
        onPickMine={(l) => navigate(`/journal/new?layout=${l.id}&date=${date}`, { state: { layout: l } })}
      />
    );
  }

  if (state === 'error') return <Notice title="We could not open that entry">{error}</Notice>;
  if (state === 'sealed') return <Notice title="This time capsule is still sealed">It opens on {formatLongDate(entry.unlockDate)}. Until then it can&apos;t be read or changed.</Notice>;
  if (state === 'too-long') return <Notice title="This entry is too long for scrapbook pages">Nothing was changed. You can keep editing it in the simple editor.</Notice>;
  if (state === 'locked') {
    return (
      <>
        <PageLoader label="This entry is locked" />
        <PasswordModal open mode="unlock" onSubmit={unlock} onCancel={() => navigate(`/journal/${id}`)} loading={password.busy} error={password.error} />
      </>
    );
  }
  if (state === 'ready' && entry) return <Shell><JournalEditor initialEntry={entry} /></Shell>;
  return <PageLoader />;
}
