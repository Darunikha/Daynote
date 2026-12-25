import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import MyStickers from '../scrapbook/MyStickers';
import { StickerGrid } from '../scrapbook/panels';
import { STICKERS, STICKER_GROUPS, StickerArt } from '../scrapbook/stickers';

const MAX_PICKED = 24;

/** The sticker drawer: browse everything, pull out a few, and start a page with them. */
export default function Stickers() {
  const navigate = useNavigate();
  const [picked, setPicked] = useState([]);

  const without = (list, sticker) => list.filter((s) => s.value !== sticker.value);
  const toggle = (sticker) =>
    setPicked((list) => (list.some((s) => s.value === sticker.value) ? without(list, sticker) : list.length < MAX_PICKED ? [...list, sticker] : list));
  const values = picked.map((s) => s.value);
  const grid = { onPick: toggle, selected: values, size: 92, columns: 'grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7' };

  return (
    <div className="pb-24">
      <header className="mb-8">
        <h1 className="text-3xl sm:text-4xl">Stickers</h1>
        <p className="muted mt-2 max-w-xl text-sm leading-relaxed">
          {STICKERS.length} stickers to decorate with, plus any you upload. They&apos;re all in the editor too; pick a few here to start a page with them.
        </p>
      </header>

      <div className="space-y-10">
        <section aria-labelledby="stickers-mine">
          <h2 id="stickers-mine" className="mb-3 text-xl">My stickers</h2>
          <MyStickers {...grid} onRemove={(s) => setPicked((list) => without(list, s))} />
        </section>
        {STICKER_GROUPS.map((g) => (
          <section key={g.value} aria-labelledby={`stickers-${g.value}`}>
            <h2 id={`stickers-${g.value}`} className="mb-3 text-xl">{g.label}</h2>
            <StickerGrid group={g.value} {...grid} />
          </section>
        ))}
      </div>

      {picked.length > 0 && (
        <div className="fixed inset-x-3 bottom-20 z-30 flex justify-center lg:bottom-6 lg:left-[236px]">
          <div className="flex max-w-full items-center gap-3 rounded-xl border px-3 py-2 shadow-paper-lg" style={{ backgroundColor: 'rgb(var(--surface))' }}>
            <div className="hidden min-w-0 items-center gap-1.5 overflow-hidden sm:flex" aria-hidden="true">
              {picked.slice(0, 7).map((s) => (
                <span key={s.value} className="flex h-9 w-9 shrink-0 items-center justify-center">
                  <span style={{ width: Math.min(34, (34 * s.w) / s.h), height: Math.min(34, (34 * s.h) / s.w) }}>
                    <StickerArt value={s.value} src={s.src} />
                  </span>
                </span>
              ))}
            </div>
            <span className="muted whitespace-nowrap text-sm">{picked.length} picked</span>
            <button type="button" className="btn btn-ghost !px-4 !py-2" onClick={() => setPicked([])}>Clear</button>
            <button type="button" className="btn btn-plum whitespace-nowrap !px-4 !py-2" onClick={() => navigate(`/journal/new?stickers=${values.join(',')}`, { state: { stickers: picked.filter((s) => s.src) } })}>
              Start a page
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
