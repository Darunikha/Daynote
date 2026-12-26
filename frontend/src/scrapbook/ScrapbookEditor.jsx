import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Image as ImageIcon, Maximize, Minus, Moon, PaintBucket, PenTool, Pencil, Plus, Redo2, Save, Scissors, Shapes, SlidersHorizontal, Sticker, Sun, Type, Undo2, X } from 'lucide-react';
import ConfirmDialog from '../components/ConfirmDialog';
import { Spinner } from '../components/Loading';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import journalService from '../services/journalService';
import { getErrorMessage } from '../services/api';
import { PAPER_STYLE_VALUES } from '../utils/paperStyles';
import { clearBackup, writeBackup } from './backup';
import Canvas from './Canvas';
import { MAX_ELEMENTS, MAX_PAGES, PAGE_H, PAGE_W, PLUM, SWATCHES } from './constants';
import DetailsPanel from './DetailsPanel';
import { uploadPhoto } from './images';
import { pageFromLayout } from './layouts';
import { cloneElements, clonePage, createElement, createPage, dropSpot, reorder } from './model';
import PagesPanel from './PagesPanel';
import { BackgroundPanel, DrawBar, LayoutPanel, PaperPanel, ShapePanel, StickerPanel, TextPanel, stickerElement } from './panels';
import SaveLayoutDialog from './SaveLayoutDialog';
import SelectionBar, { colorTargets } from './SelectionBar';
import { getSticker } from './stickers';
import { buildTemplate } from './templates';
import { IconButton, useDismiss } from './ui';
import useScrapbook from './useScrapbook';

const TOOLS = [
  { value: 'text', label: 'Text', icon: Type },
  { value: 'image', label: 'Image', icon: ImageIcon },
  { value: 'sticker', label: 'Sticker', icon: Sticker },
  { value: 'paper', label: 'Paper & tape', icon: Scissors },
  { value: 'shape', label: 'Shape', icon: Shapes },
  { value: 'draw', label: 'Draw', icon: PenTool },
  { value: 'background', label: 'Background', icon: PaintBucket },
];
const ZOOM_MIN = 0.25;
const ZOOM_MAX = 2.5;
const CLIP_MARK = 'daynote-scrapbook-pieces';
const isTyping = (target) => Boolean(target?.closest?.('input, textarea, select, [contenteditable="true"], [role="dialog"], [role="menu"]'));

export default function ScrapbookEditor({ entryId, initialPages, initialMeta, startDirty = false, isLocked: initiallyLocked = false, storageKey, backup, onCreated, onLeave }) {
  const toast = useToast();
  const { isDark, toggleTheme } = useTheme();

  const book = useScrapbook(initialPages, startDirty);
  const { pages, change, settle } = book;
  const [meta, setMetaState] = useState(initialMeta);
  const setMeta = useCallback((props) => setMetaState((m) => ({ ...m, ...props })), []);
  const [savedMeta, setSavedMeta] = useState(initialMeta);
  const [lockPassword, setLockPassword] = useState('');
  const [isLocked, setIsLocked] = useState(initiallyLocked);
  const [saving, setSaving] = useState(false);
  const [restorable, setRestorable] = useState(backup);
  const dirty = book.dirty || meta !== savedMeta || lockPassword !== '';

  const [currentId, setCurrentId] = useState(initialPages[0].id);
  const page = pages.find((p) => p.id === currentId) || pages[0];
  const pageIndex = pages.indexOf(page);

  const [tool, setTool] = useState(null);
  const [selectionState, setSelection] = useState([]);
  const [editingId, setEditing] = useState(null);
  const [color, setColor] = useState(PLUM);
  const [target, setTarget] = useState('color');
  const [penState, setPen] = useState({ mode: 'pen', size: 5 });
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [savingLayout, setSavingLayout] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [zoom, setZoom] = useState('fit');
  const [desk, setDesk] = useState({ w: 0, h: 0 });

  const deskRef = useRef(null);
  const fileRef = useRef(null);
  const photoTarget = useRef(null);
  const toolbarRef = useRef(null);
  const panelRef = useRef(null);
  const clipboard = useRef([]);

  // Undo can remove something that is still "selected"; only count what's there.
  const selection = useMemo(() => selectionState.filter((id) => page.elements.some((e) => e.id === id)), [selectionState, page.elements]);
  const selected = page.elements.filter((e) => selection.includes(e.id));
  const single = selected.length === 1 ? selected[0] : null;
  const targets = colorTargets(single);
  const activeTarget = targets.includes(target) ? target : targets[0];
  const pen = { ...penState, color };

  // --- Changing the page ---------------------------------------------------
  const pageId = page.id;
  const onPage = useCallback((update) => (all) => {
    const next = all.map((p) => (p.id === pageId ? update(p) : p));
    return next.every((p, i) => p === all[i]) ? all : next;
  }, [pageId]);
  const changePage = useCallback((update, key) => change(onPage(update), key), [change, onPage]);
  const settlePage = useCallback((update) => settle(onPage(update)), [settle, onPage]);
  const patchElements = useCallback(
    (ids, props, key) => changePage((p) => ({ ...p, elements: p.elements.map((e) => (ids.includes(e.id) ? { ...e, ...props } : e)) }), key),
    [changePage]
  );

  const roomFor = (count) => {
    if (page.elements.length + count <= MAX_ELEMENTS) return true;
    toast.error(`This page is full: ${MAX_ELEMENTS} pieces is the most it can hold.`);
    return false;
  };

  const addElement = (el, edit = false) => {
    if (!roomFor(1)) return;
    const placed = { ...el, ...dropSpot(page.elements.length, el.w, el.h) };
    changePage((p) => ({ ...p, elements: [...p.elements, placed] }));
    setSelection([placed.id]);
    setEditing(edit ? placed.id : null);
    // Notes and headings are typed straight away; stickers and scraps often go down several at a time.
    if (edit) setTool(null);
  };

  // Text left empty is cleared away, unless it is a layout's writing prompt.
  const setEditingId = useCallback(
    (id) => {
      setEditing((previous) => {
        if (previous && previous !== id) {
          queueMicrotask(() =>
            changePage((p) => {
              const el = p.elements.find((e) => e.id === previous);
              if (!el || el.text.trim() || el.placeholder || (el.variant && el.variant !== 'none')) return p;
              return { ...p, elements: p.elements.filter((e) => e.id !== previous) };
            })
          );
        }
        return id;
      });
      if (id) {
        setSelection([id]);
        setTool(null);
      }
    },
    [changePage]
  );

  const removeSelected = useCallback(() => {
    if (!selection.length) return;
    changePage((p) => ({ ...p, elements: p.elements.filter((e) => !selection.includes(e.id)) }));
    setSelection([]);
  }, [changePage, selection]);

  const paste = (elements) => {
    if (!elements.length || !roomFor(elements.length)) return;
    const copies = cloneElements(elements, 24, 24);
    changePage((p) => ({ ...p, elements: [...p.elements, ...copies] }));
    setSelection(copies.map((e) => e.id));
    clipboard.current = copies;
  };

  // --- Photos --------------------------------------------------------------
  const addPhotos = async (files, at) => {
    const images = files.filter((f) => f.type.startsWith('image/'));
    if (!images.length) {
      toast.error('Those files are not photos.');
      return;
    }
    if (!photoTarget.current && !roomFor(images.length)) return;
    const replaceId = images.length === 1 ? photoTarget.current : null;
    photoTarget.current = null;
    setUploading((n) => n + images.length);
    for (let i = 0; i < images.length; i += 1) {
      try {
        const { src, width, height } = await uploadPhoto(images[i]);
        if (replaceId) {
          patchElements([replaceId], { src });
          setSelection([replaceId]);
        } else {
          // Sized to the photo's own shape, allowing for the polaroid border.
          const long = 300;
          const ratio = width / height;
          const w = Math.round(ratio >= 1 ? long : long * ratio) + 30;
          const h = Math.round(ratio >= 1 ? long / ratio : long) + 56;
          const spot = at ? { x: at.x - w / 2 + i * 26, y: at.y - h / 2 + i * 26 } : dropSpot(page.elements.length + i, w, h);
          const el = createElement('image', { src, w, h, ...spot, rotation: [-3, 2, -2, 4][(page.elements.length + i) % 4] });
          changePage((p) => ({ ...p, elements: [...p.elements, el] }));
          setSelection([el.id]);
        }
      } catch (err) {
        toast.error(err.response || err.request ? getErrorMessage(err) : err.message);
      } finally {
        setUploading((n) => n - 1);
      }
    }
  };
  const pickPhoto = (id = null) => {
    photoTarget.current = id;
    fileRef.current.value = '';
    fileRef.current.click();
  };

  // --- Pages ---------------------------------------------------------------
  const goTo = (id) => {
    setCurrentId(id);
    setSelection([]);
    setEditing(null);
  };
  const insertPage = (next) => {
    if (pages.length >= MAX_PAGES) return;
    change((all) => [...all.slice(0, pageIndex + 1), next, ...all.slice(pageIndex + 1)]);
    goTo(next.id);
  };
  const deletePage = () => {
    const next = pages[pageIndex + 1] || pages[pageIndex - 1];
    if (!next) return;
    change((all) => all.filter((p) => p.id !== page.id));
    goTo(next.id);
    toast.success('Page removed. Undo brings it back.');
  };
  const movePage = (by) =>
    change((all) => {
      const next = [...all];
      [next[pageIndex], next[pageIndex + by]] = [next[pageIndex + by], next[pageIndex]];
      return next;
    });

  // --- Colour --------------------------------------------------------------
  const applyColor = (value) => {
    setColor(value);
    selected.forEach((el) => {
      const field = el === single ? activeTarget : colorTargets(el)[0];
      if (!field || (el.type === 'sticker' && !getSticker(el.variant)?.tint)) return;
      patchElements([el.id], { [field]: value }, `color-${selection.join()}`);
    });
  };

  // --- Saving --------------------------------------------------------------
  const save = async (asDraft = false, { silent = false } = {}) => {
    if (saving) return;
    setSaving(true);
    const snapshot = { pages, meta };
    const payload = {
      ...meta,
      title: meta.title.trim() || 'Untitled entry',
      isDraft: asDraft,
      scrapbook: { version: 1, pages },
      paperStyle: PAPER_STYLE_VALUES.includes(pages[0].background) ? pages[0].background : 'plain',
    };
    if (lockPassword.trim()) payload.lockPassword = lockPassword.trim();

    try {
      const res = entryId ? await journalService.update(entryId, payload) : await journalService.create(payload);
      book.markSaved(snapshot.pages);
      setSavedMeta(snapshot.meta);
      setLockPassword('');
      setIsLocked(Boolean(res.data.entry.isLocked));
      clearBackup(storageKey);
      setRestorable(null);
      if (!silent) toast.success(asDraft ? 'Draft saved' : 'Saved to your journal');
      if (!entryId) onCreated(res.data.entry._id);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  // Autosave: for an existing entry, save to the account a moment after the last
  // change. New entries and locked entries (or ones with a password being set)
  // still wait for Save, so nothing is created or exposed without a decision.
  // Autosave runs on edits only, so a failed save is not retried in a loop.
  useEffect(() => {
    if (!entryId || !dirty || saving || isLocked || lockPassword || restorable) return undefined;
    const timer = setTimeout(() => save(Boolean(meta.isDraft), { silent: true }), 2000);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pages, meta]);

  // Keep a copy on this device while there is unsaved work. Never for a locked
  // entry (it would sit there readable), and never the voice note (too large).
  const pending = useRef(null);
  pending.current = dirty && !restorable && !isLocked && !lockPassword ? { pages, meta: { ...meta, audioUrl: '' } } : null;
  const isClean = !dirty && !restorable;
  useEffect(() => {
    if (isClean) {
      clearBackup(storageKey);
      return undefined;
    }
    const timer = setTimeout(() => pending.current && writeBackup(storageKey, pending.current), 1000);
    return () => clearTimeout(timer);
  }, [pages, meta, isClean, storageKey]);

  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;
  const keyRef = useRef(storageKey);
  keyRef.current = storageKey;
  const discarded = useRef(false);
  useEffect(() => {
    const keep = () => pending.current && !discarded.current && writeBackup(keyRef.current, pending.current);
    const warn = (e) => {
      if (!dirtyRef.current) return;
      keep();
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => {
      window.removeEventListener('beforeunload', warn);
      keep(); // Leaving through the sidebar: the copy is offered next time.
    };
  }, []);

  const restore = () => {
    change(() => restorable.pages);
    setMeta({ ...restorable.meta, audioUrl: meta.audioUrl });
    goTo(restorable.pages[0].id);
    setRestorable(null);
  };
  const leave = () => {
    discarded.current = true;
    clearBackup(storageKey);
    onLeave();
  };

  // --- Zoom ----------------------------------------------------------------
  useLayoutEffect(() => {
    const node = deskRef.current;
    const measure = () => setDesk({ w: node.clientWidth, h: node.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  const narrow = desk.w < 700;
  const margin = narrow ? 20 : 40;
  // Handles and the options bar need a little room under the page.
  const fit = Math.max(0.2, Math.min(1.6, (desk.w - margin) / PAGE_W, narrow ? 9 : (desk.h - 100) / PAGE_H));
  const scale = zoom === 'fit' ? fit : zoom;
  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  const zoomTo = useCallback((next) => setZoom(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, next))), []);
  const zoomBy = (step) => zoomTo(Math.round((scale + step) * 10) / 10);

  useEffect(() => {
    const node = deskRef.current;
    const onWheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      zoomTo(scaleRef.current * Math.exp(-e.deltaY * 0.002));
    };
    node.addEventListener('wheel', onWheel, { passive: false });
    return () => node.removeEventListener('wheel', onWheel);
  }, [zoomTo]);

  // --- Keyboard and clipboard ----------------------------------------------
  const shortcuts = useRef(null);
  shortcuts.current = {
    keydown: (e) => {
      const mod = e.ctrlKey || e.metaKey;
      const key = e.key.toLowerCase();
      if (mod && key === 's') {
        e.preventDefault();
        save(Boolean(initialMeta.isDraft));
        return;
      }
      if (isTyping(e.target) || detailsOpen || confirmLeave || savingLayout) return;
      const run = (action) => {
        e.preventDefault();
        action();
      };
      if (mod && key === 'z') run(e.shiftKey ? book.redo : book.undo);
      else if (mod && key === 'y') run(book.redo);
      else if (mod && key === 'a') run(() => setSelection(page.elements.map((x) => x.id)));
      else if (mod && key === 'd') run(() => paste(selected));
      else if (mod && key === '0') run(() => setZoom('fit'));
      else if (mod && (key === '=' || key === '+')) run(() => zoomBy(0.1));
      else if (mod && key === '-') run(() => zoomBy(-0.1));
      else if (mod) return;
      else if (key === 'delete' || key === 'backspace') run(removeSelected);
      else if (key === 'escape') {
        if (tool) setTool(null);
        else setSelection([]);
      } else if ((key === ']' || key === '[') && selection.length)
        run(() => changePage((p) => ({ ...p, elements: reorder(p.elements, selection, key === ']' ? 'forward' : 'backward') })));
      else if (key.startsWith('arrow') && selection.length) {
        const by = e.shiftKey ? 10 : 1;
        const [dx, dy] = { arrowleft: [-by, 0], arrowright: [by, 0], arrowup: [0, -by], arrowdown: [0, by] }[key];
        run(() => changePage((p) => ({ ...p, elements: p.elements.map((x) => (selection.includes(x.id) ? { ...x, x: x.x + dx, y: x.y + dy } : x)) }), `nudge-${selection.join()}`));
      }
    },
    copy: (e) => {
      if (isTyping(e.target) || !selected.length) return;
      e.preventDefault();
      clipboard.current = selected;
      // Marks the system clipboard as ours, so an older copied photo isn't pasted instead.
      e.clipboardData.setData('text/plain', CLIP_MARK);
      if (e.type === 'cut') removeSelected();
    },
    paste: (e) => {
      if (isTyping(e.target) || detailsOpen || savingLayout) return;
      if (e.clipboardData.getData('text/plain') === CLIP_MARK) paste(clipboard.current);
      else if (e.clipboardData.files.length) addPhotos([...e.clipboardData.files]);
      else return;
      e.preventDefault();
    },
  };
  useEffect(() => {
    const on = (e) => shortcuts.current[e.type === 'cut' ? 'copy' : e.type](e);
    const types = ['keydown', 'copy', 'cut', 'paste'];
    types.forEach((t) => window.addEventListener(t, on));
    return () => types.forEach((t) => window.removeEventListener(t, on));
  }, []);

  const panelOpen = tool && tool !== 'draw';
  useDismiss(Boolean(panelOpen), [panelRef, toolbarRef], () => setTool(null));

  const chooseTool = (value) => {
    setEditing(null);
    if (value === 'image') {
      setTool(null);
      pickPhoto();
      return;
    }
    if (value === 'draw') setSelection([]);
    setTool((t) => (t === value ? null : value));
  };

  const openSaveLayout = () => {
    setTool(null);
    setEditing(null);
    setSavingLayout(true);
  };
  const closeSaveLayout = useCallback(() => setSavingLayout(false), []);

  const panel = {
    text: () => <TextPanel onAdd={addElement} />,
    sticker: () => <StickerPanel onPick={(s) => addElement(stickerElement(s))} />,
    paper: () => <PaperPanel onAdd={addElement} />,
    shape: () => <ShapePanel onAdd={addElement} color={color} />,
    background: () => <BackgroundPanel value={page.background} onChange={(background) => changePage((p) => ({ ...p, background }))} />,
    template: () => (
      <LayoutPanel
        onPick={(value) => {
          insertPage(buildTemplate(value, `${meta.date}T12:00`));
          setTool(null);
        }}
        onPickMine={(layout) => {
          insertPage(pageFromLayout(layout, meta.date));
          setTool(null);
        }}
        onSave={openSaveLayout}
      />
    ),
  }[tool];

  const status = saving ? 'Saving…' : uploading ? `Adding ${uploading === 1 ? 'photo' : `${uploading} photos`}…` : dirty ? 'Unsaved changes' : entryId ? 'All changes saved' : 'Not saved yet';
  const shownColor = single && activeTarget ? single[activeTarget] : color;

  return (
    <div className="sb-desk flex h-full min-h-0 flex-col">
      {/* Title row */}
      <header className="flex flex-wrap items-center gap-x-2 gap-y-2 px-3 pt-3 sm:px-5 sm:pt-4">
        <button type="button" onClick={() => (dirty ? setConfirmLeave(true) : leave())} className="sb-tool !px-2.5">
          <ArrowLeft size={17} aria-hidden="true" />
          <span className="hidden sm:inline">Back</span>
        </button>

        <label className="relative min-w-0 flex-1 basis-40 sm:max-w-[420px]">
          <span className="sr-only">Journal title</span>
          <input
            value={meta.title}
            maxLength={140}
            onChange={(e) => setMeta({ title: e.target.value })}
            placeholder="Name this page"
            className="input !h-10 !rounded-[10px] !py-0 !pr-9 !text-[15px] font-medium"
            style={{ color: 'rgb(var(--heading))' }}
          />
          <Pencil size={14} aria-hidden="true" className="muted pointer-events-none absolute right-3 top-1/2 -translate-y-1/2" />
        </label>

        <span className="muted hidden whitespace-nowrap px-1 text-xs xl:inline" role="status">{status}</span>

        <div className="ml-auto flex items-center">
          <IconButton label="Undo" onClick={book.undo} disabled={!book.canUndo}><Undo2 size={18} /></IconButton>
          <IconButton label="Redo" onClick={book.redo} disabled={!book.canRedo}><Redo2 size={18} /></IconButton>
          <span className="sb-divider hidden md:block" />
          <div className="hidden items-center md:flex">
            <IconButton label="Zoom out" onClick={() => zoomBy(-0.1)} disabled={scale <= ZOOM_MIN}><Minus size={16} /></IconButton>
            <button type="button" className="sb-tool !px-1 tabular-nums" onClick={() => setZoom(1)} title="Show at full size" aria-label={`Zoom ${Math.round(scale * 100)}%. Show at full size`}>
              <span className="w-10 text-center">{Math.round(scale * 100)}%</span>
            </button>
            <IconButton label="Zoom in" onClick={() => zoomBy(0.1)} disabled={scale >= ZOOM_MAX}><Plus size={16} /></IconButton>
          </div>
          <IconButton label={zoom === 'fit' && narrow ? 'Zoom in' : 'Fit the page to the screen'} onClick={() => setZoom(zoom === 'fit' && narrow ? 0.8 : 'fit')}><Maximize size={16} /></IconButton>
          <span className="sb-divider hidden md:block" />
          <IconButton label={isDark ? 'Switch to light mode' : 'Switch to dark mode'} onClick={toggleTheme} className="!hidden sm:!inline-flex">
            {isDark ? <Sun size={18} /> : <Moon size={18} />}
          </IconButton>
          <button type="button" className="sb-tool" onClick={() => setDetailsOpen(true)} aria-label="Entry details">
            <SlidersHorizontal size={16} aria-hidden="true" />
            <span className="hidden md:inline">Details</span>
          </button>
        </div>
      </header>

      {/* Tools */}
      <div className="relative z-40 px-3 pt-2.5 sm:px-5" ref={toolbarRef}>
        <div className="flex items-center rounded-xl border pr-1.5" style={{ backgroundColor: 'rgb(var(--surface))' }}>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-0.5 p-1.5 md:flex-nowrap md:overflow-x-auto [scrollbar-width:none]" role="toolbar" aria-label="Add to the page">
            {TOOLS.map(({ value, label, icon: Icon }) => (
              <button key={value} type="button" className="sb-tool" aria-pressed={tool === value} aria-label={label} title={label} onClick={() => chooseTool(value)}>
                <Icon size={18} strokeWidth={1.7} aria-hidden="true" />
                <span className="hidden min-[1180px]:inline">{label}</span>
              </button>
            ))}
            <span className="sb-divider hidden md:block" />
            <div className="flex items-center gap-2 px-1.5 py-1 md:py-0" role="group" aria-label="Colour">
              {SWATCHES.map((s) => (
                <button key={s.value} type="button" className="sb-swatch" style={{ backgroundColor: s.value }} aria-label={s.label} title={s.label} aria-pressed={shownColor === s.value} onClick={() => applyColor(s.value)} />
              ))}
              <label className="sb-swatch relative flex cursor-pointer items-center justify-center overflow-hidden" title="Any colour" style={{ backgroundColor: SWATCHES.some((s) => s.value === shownColor) ? 'rgb(var(--surface-alt))' : shownColor }}>
                <Plus size={12} aria-hidden="true" style={{ color: 'rgb(var(--heading))' }} />
                <input type="color" aria-label="Any colour" value={/^#[0-9a-f]{6}$/i.test(shownColor) ? shownColor : PLUM} onChange={(e) => applyColor(e.target.value.toUpperCase())} className="absolute inset-0 cursor-pointer opacity-0" />
              </label>
            </div>
          </div>
          <button type="button" onClick={() => save(false)} disabled={saving} className="btn btn-plum !px-4 !py-2 sm:!px-6">
            {saving ? <Spinner size={15} /> : <Save size={16} aria-hidden="true" />}
            Save
          </button>
        </div>

        {panelOpen && (
          <div
            ref={panelRef}
            role="region"
            aria-label={tool === 'template' ? 'Page layouts' : TOOLS.find((t) => t.value === tool)?.label}
            className={`card fixed inset-x-0 bottom-0 z-50 max-h-[56vh] overflow-y-auto !rounded-b-none p-4 shadow-paper-lg sm:absolute sm:bottom-auto sm:top-[calc(100%+8px)] sm:max-h-[min(62vh,560px)] sm:!rounded-xl ${tool === 'template' ? 'sm:left-auto sm:right-5 sm:w-[460px]' : 'sm:left-5 sm:right-auto sm:w-[340px]'}`}
          >
            <button type="button" aria-label="Close" className="sb-tool float-right !h-7 !px-1.5 sm:!hidden" onClick={() => setTool(null)}><X size={16} /></button>
            {panel()}
          </div>
        )}
      </div>

      {restorable && (
        <div role="status" className="mx-3 mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-sm sm:mx-5" style={{ backgroundColor: 'rgb(var(--accent-soft))' }}>
          <span>
            There are unsaved changes to this entry from{' '}
            {new Date(restorable.savedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}.
          </span>
          <span className="flex gap-1">
            <button type="button" className="sb-tool !h-8" onClick={restore}>Bring them back</button>
            <button type="button" className="sb-tool !h-8" onClick={() => { clearBackup(storageKey); setRestorable(null); }}>Discard</button>
          </span>
        </div>
      )}

      {/* Desk */}
      <div className="relative flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="relative min-h-0 min-w-0 flex-1">
          <div ref={deskRef} className="absolute inset-0 overflow-auto">
            <div className="flex min-h-full w-max min-w-full items-start justify-center px-[10px] pb-20 pt-4 sm:px-5">
              {desk.w > 0 && (
                <Canvas
                  key={page.id}
                  page={page}
                  scale={scale}
                  tool={tool}
                  pen={pen}
                  selection={selection}
                  setSelection={setSelection}
                  editingId={editingId}
                  setEditingId={setEditingId}
                  changePage={changePage}
                  settlePage={settlePage}
                  onPickPhoto={pickPhoto}
                  onDropFiles={(files, at) => { photoTarget.current = null; addPhotos(files, at); }}
                />
              )}
            </div>
          </div>

          {(selected.length > 0 || tool === 'draw') && (
            <div className="pointer-events-none absolute inset-x-2 bottom-3 z-30 flex justify-center">
              <div className="pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border px-1.5 py-1 shadow-paper-lg [scrollbar-width:none]" style={{ backgroundColor: 'rgb(var(--surface))' }} role="toolbar" aria-label={tool === 'draw' ? 'Drawing' : 'Selected piece'}>
                {tool === 'draw' ? (
                  <DrawBar pen={pen} setPen={setPen} onDone={() => setTool(null)} />
                ) : (
                  <SelectionBar
                    elements={selected}
                    patch={(id, props, key) => patchElements([id], props, key)}
                    target={activeTarget}
                    setTarget={setTarget}
                    onLayer={(direction) => changePage((p) => ({ ...p, elements: reorder(p.elements, selection, direction) }))}
                    onDuplicate={() => paste(selected)}
                    onDelete={removeSelected}
                    onPickPhoto={pickPhoto}
                    onEditText={() => setEditingId(single.id)}
                  />
                )}
              </div>
            </div>
          )}
        </div>

        <PagesPanel
          pages={pages}
          currentId={page.id}
          onSelect={goTo}
          onAdd={() => insertPage(createPage(page.background))}
          onAddFromTemplate={() => setTool((t) => (t === 'template' ? null : 'template'))}
          onDuplicate={() => insertPage(clonePage(page))}
          onSaveLayout={openSaveLayout}
          onDelete={deletePage}
          onMove={movePage}
        />
      </div>

      <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" data-testid="photo-input" onChange={(e) => e.target.files.length && addPhotos([...e.target.files])} />

      {detailsOpen && (
        <DetailsPanel
          meta={meta}
          setMeta={setMeta}
          isLocked={isLocked}
          lockPassword={lockPassword}
          setLockPassword={setLockPassword}
          saving={saving}
          onSaveDraft={() => save(true)}
          onClose={() => setDetailsOpen(false)}
        />
      )}
      {savingLayout && (
        <SaveLayoutDialog page={page} defaultName={meta.title} isPrivate={isLocked || lockPassword !== '' || meta.isTimeCapsule} onClose={closeSaveLayout} />
      )}
      <ConfirmDialog open={confirmLeave} title="Leave without saving?" message="The changes you made since your last save will be lost." confirmLabel="Leave without saving" cancelLabel="Keep editing" onConfirm={leave} onCancel={() => setConfirmLeave(false)} />
    </div>
  );
}
