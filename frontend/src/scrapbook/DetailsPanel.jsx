import { useEffect, useRef, useState } from 'react';
import { Hourglass, KeyRound, Plus, Star, X } from 'lucide-react';
import VoiceRecorder from '../components/VoiceRecorder';
import { toDateInput } from '../utils/format';

const SUGGESTED_TAGS = ['personal', 'work', 'college', 'memories', 'travel', 'ideas'];
const tomorrow = () => toDateInput(new Date(Date.now() + 86400000));

/** Everything about the entry that isn't on the page: date, tags, privacy, voice note. */
export default function DetailsPanel({ meta, setMeta, isLocked, lockPassword, setLockPassword, onSaveDraft, saving, onClose }) {
  const [tagInput, setTagInput] = useState('');
  const closeRef = useRef(null);

  useEffect(() => {
    closeRef.current?.focus();
    const key = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [onClose]);

  const addTag = (raw) => {
    const tag = raw.trim().toLowerCase();
    setTagInput('');
    if (tag && !meta.tags.includes(tag) && meta.tags.length < 12) setMeta({ tags: [...meta.tags, tag] });
  };

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Entry details">
      <div className="absolute inset-0 animate-fade-in bg-[rgb(31,29,29)]/25" onClick={onClose} aria-hidden="true" />
      <div className="absolute inset-y-0 right-0 flex w-[340px] max-w-[92vw] animate-slide-in-right flex-col border-l shadow-paper-lg" style={{ backgroundColor: 'rgb(var(--surface))' }}>
        <div className="flex items-center justify-between px-5 pb-2 pt-5">
          <h2 className="text-xl">Entry details</h2>
          <button ref={closeRef} type="button" onClick={onClose} aria-label="Close details" className="sb-tool !px-2">
            <X size={17} />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-3">
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <label htmlFor="sb-date" className="label">Date</label>
              <input id="sb-date" type="date" value={meta.date} max={toDateInput()} onChange={(e) => e.target.value && setMeta({ date: e.target.value })} className="input" />
            </div>
            <button type="button" className="sb-tool !h-[42px]" aria-pressed={meta.isFavorite} onClick={() => setMeta({ isFavorite: !meta.isFavorite })}>
              <Star size={16} aria-hidden="true" style={{ color: meta.isFavorite ? '#E0A94E' : undefined }} fill={meta.isFavorite ? '#E8C87C' : 'none'} />
              Favourite
            </button>
          </div>

          <div>
            <label htmlFor="sb-tag" className="label">Tags</label>
            {meta.tags.length > 0 && (
              <ul className="mb-2.5 flex flex-wrap gap-1.5">
                {meta.tags.map((tag) => (
                  <li key={tag} className="chip" style={{ backgroundColor: 'rgb(var(--olive) / 0.16)', color: 'rgb(var(--text))' }}>
                    #{tag}
                    <button type="button" onClick={() => setMeta({ tags: meta.tags.filter((t) => t !== tag) })} aria-label={`Remove tag ${tag}`} className="rounded-full hover:opacity-60">
                      <X size={11} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex gap-2">
              <input
                id="sb-tag"
                value={tagInput}
                maxLength={24}
                placeholder="Add a tag"
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' && e.key !== ',') return;
                  e.preventDefault();
                  addTag(tagInput);
                }}
                className="input flex-1"
              />
              <button type="button" onClick={() => addTag(tagInput)} aria-label="Add tag" className="btn btn-ghost !rounded-xl !px-3">
                <Plus size={15} />
              </button>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {SUGGESTED_TAGS.filter((t) => !meta.tags.includes(t)).map((t) => (
                <button key={t} type="button" onClick={() => addTag(t)} className="chip hover:opacity-70">+ {t}</button>
              ))}
            </div>
          </div>

          <div>
            <label className="flex cursor-pointer items-center gap-2.5 text-sm" style={{ color: 'rgb(var(--heading))' }}>
              <input
                type="checkbox"
                checked={meta.isTimeCapsule}
                onChange={(e) => setMeta({ isTimeCapsule: e.target.checked, unlockDate: e.target.checked && !meta.unlockDate ? tomorrow() : meta.unlockDate })}
                className="h-4 w-4 accent-[#6B4B5A]"
              />
              <Hourglass size={15} aria-hidden="true" />
              Seal as a time capsule
            </label>
            {meta.isTimeCapsule && (
              <div className="mt-2.5 pl-7">
                <label htmlFor="sb-unlock" className="label">Opens on</label>
                <input id="sb-unlock" type="date" min={tomorrow()} value={meta.unlockDate} onChange={(e) => setMeta({ unlockDate: e.target.value })} className="input" />
                <p className="muted mt-1.5 text-xs leading-relaxed">Once saved, the pages stay sealed until this date. You won&apos;t be able to edit them either.</p>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="sb-lock" className="label flex items-center gap-1.5">
              <KeyRound size={13} aria-hidden="true" />
              {isLocked ? 'Change the password' : 'Lock with a password'}
            </label>
            <input id="sb-lock" type="password" autoComplete="new-password" value={lockPassword} onChange={(e) => setLockPassword(e.target.value)} placeholder={isLocked ? 'New password (optional)' : 'Optional'} className="input" />
          </div>

          <div>
            <span className="label">Voice note</span>
            <VoiceRecorder audioUrl={meta.audioUrl} audioTranscript={meta.audioTranscript} onAudioChange={(audioUrl) => setMeta({ audioUrl })} onTranscriptChange={(audioTranscript) => setMeta({ audioTranscript })} />
          </div>
        </div>

        <div className="flex gap-2 border-t px-5 py-4">
          <button type="button" onClick={onSaveDraft} disabled={saving} className="btn btn-ghost flex-1">Save as draft</button>
          <button type="button" onClick={onClose} className="btn btn-primary flex-1">Done</button>
        </div>
      </div>
    </div>
  );
}
