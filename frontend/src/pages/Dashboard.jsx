import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Plus, Smile } from 'lucide-react';
import JournalCard from '../components/JournalCard';
import MemoryLaneCard from '../components/MemoryLaneCard';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import { WeekStrip } from '../components/MoodChart';
import WritingHeatmap from '../components/WritingHeatmap';
import { JournalCardSkeleton, SkeletonLines } from '../components/Loading';
import PageView from '../scrapbook/PageView';
import { TEMPLATES, buildTemplate } from '../scrapbook/templates';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import journalService from '../services/journalService';
import { getErrorMessage } from '../services/api';
import { greeting, firstName, isSameDay, writingStreak } from '../utils/format';

const STARTERS = TEMPLATES.filter((t) => ['blank', 'collage', 'daily', 'monthly'].includes(t.value)).map((t) => ({
  ...t,
  page: buildTemplate(t.value),
}));

const SectionTitle = ({ id, to, more, children }) => (
  <div className="mb-4 flex items-baseline justify-between gap-3">
    <h2 id={id} className="text-xl">{children}</h2>
    <Link to={to} className="muted inline-flex items-center gap-1 text-sm transition-colors hover:text-[rgb(var(--brandy))]">
      {more} <ArrowRight size={14} aria-hidden="true" />
    </Link>
  </div>
);

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();

  const [entries, setEntries] = useState([]);
  const [stats, setStats] = useState(null);
  const [memories, setMemories] = useState([]);
  const [heatmap, setHeatmap] = useState([]);
  const streak = useMemo(() => writingStreak(heatmap), [heatmap]);
  const [loading, setLoading] = useState(true);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [list, statsRes, memoryRes, heatmapRes] = await Promise.all([
        journalService.list({ limit: 8, sort: 'newest' }),
        journalService.stats(),
        journalService.onThisDay().catch(() => ({ data: { entries: [] } })),
        journalService.heatmap({ days: 371 }).catch(() => ({ data: { days: [] } })),
      ]);
      setEntries(list.data.entries);
      setStats(statsRes.data);
      setMemories(memoryRes.data?.entries || []);
      setHeatmap(heatmapRes.data?.days || []);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    load();
  }, [load]);

  const [featured, ...rest] = entries;
  const recent = rest.slice(0, 2);

  /** Last seven days, oldest first, with the mood of that day's first entry. */
  const week = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayEntries = entries.filter((e) => isSameDay(e.date, date));
      days.push({
        date: date.toDateString(),
        label: date.toLocaleDateString('en-GB', { weekday: 'short' }).slice(0, 3),
        count: dayEntries.length,
        mood: dayEntries[0]?.mood || null,
      });
    }
    return days;
  }, [entries]);

  const toggleFavorite = async (entry) => {
    const next = !entry.isFavorite;
    setEntries((list) => list.map((e) => (e._id === entry._id ? { ...e, isFavorite: next } : e)));
    try {
      await journalService.toggleFavorite(entry._id, next);
      toast.success(next ? 'Added to favourites' : 'Removed from favourites');
    } catch (err) {
      setEntries((list) =>
        list.map((e) => (e._id === entry._id ? { ...e, isFavorite: !next } : e))
      );
      toast.error(getErrorMessage(err));
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await journalService.remove(pendingDelete._id);
      setEntries((list) => list.filter((e) => e._id !== pendingDelete._id));
      toast.success('Journal entry deleted successfully');
      setPendingDelete(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-12">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl leading-tight sm:text-4xl">
            {greeting()}, {firstName(user?.name)}
          </h1>
          <p className="muted mt-2 text-sm">
            {new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}
            {!loading && streak > 1 && ` · ${streak} days in a row`}
          </p>
        </div>
        <Link to="/mood" className="btn btn-ghost">
          <Smile size={16} aria-hidden="true" />
          How are you today?
        </Link>
      </header>

      {/* Starting something new comes first */}
      <section aria-labelledby="new-page">
        <SectionTitle id="new-page" to="/journal/new" more="All layouts">Start a page</SectionTitle>
        <ul className="-mx-4 flex gap-5 overflow-x-auto px-4 pb-3 pt-1 sm:mx-0 sm:grid sm:grid-cols-4 sm:px-0">
          {STARTERS.map((t) => (
            <li key={t.value} className="w-48 shrink-0 sm:w-auto">
              <Link to={`/journal/new?template=${t.value}`} className="group block">
                <span className="relative block shadow-paper transition-transform duration-300 group-hover:-translate-y-1">
                  <PageView page={t.page} mode="preview" />
                  {t.value === 'blank' && (
                    <span className="absolute inset-0 flex items-center justify-center" style={{ color: '#6B4B5A' }}>
                      <Plus size={30} strokeWidth={1.4} aria-hidden="true" />
                    </span>
                  )}
                </span>
                <span className="mt-2 block text-sm font-medium" style={{ color: 'rgb(var(--heading))' }}>{t.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="latest">
        <SectionTitle id="latest" to="/journal" more="Open my journal">Lately in your journal</SectionTitle>
        {loading ? (
          <div className="grid gap-8 lg:grid-cols-[1.75fr_1fr]">
            <JournalCardSkeleton />
            <JournalCardSkeleton />
          </div>
        ) : featured ? (
          <div className="grid gap-x-8 gap-y-10 lg:grid-cols-[1.75fr_1fr] lg:items-start">
            <JournalCard entry={featured} variant="feature" onToggleFavorite={toggleFavorite} onDelete={setPendingDelete} />
            {recent.length > 0 && (
              <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-1">
                {recent.map((entry) => (
                  <JournalCard key={entry._id} entry={entry} variant="mini" showMenu={false} onToggleFavorite={toggleFavorite} />
                ))}
              </div>
            )}
          </div>
        ) : (
          <EmptyState
            title="Your journal is empty."
            description="Pick a layout above, or start with a few words. Even a single line counts."
            actionLabel="Make your first page"
            actionTo="/journal/new"
          />
        )}
      </section>

      {!loading && memories.length > 0 && (
        <section aria-label="Memory Lane">
          <MemoryLaneCard memories={memories} />
        </section>
      )}

      <section aria-labelledby="looking-back" className="border-t pt-8">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="looking-back" className="text-xl">Your year so far</h2>
          {stats && (
            <p className="muted text-sm">
              {stats.totalEntries} {stats.totalEntries === 1 ? 'entry' : 'entries'}, {stats.totalFavorites}{' '}
              {stats.totalFavorites === 1 ? 'favourite' : 'favourites'}
            </p>
          )}
        </div>
        {loading ? <SkeletonLines lines={3} /> : <WritingHeatmap days={heatmap} />}
        <div className="mt-8 max-w-xl">
          <h3 className="mb-3 text-base">This week</h3>
          {loading ? <SkeletonLines lines={2} /> : <WeekStrip days={week} />}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(pendingDelete)}
        title="Delete this entry?"
        message={`"${pendingDelete?.title || 'This entry'}" will be gone for good. This cannot be undone.`}
        confirmLabel="Delete entry"
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
        loading={deleting}
      />
    </div>
  );
}
