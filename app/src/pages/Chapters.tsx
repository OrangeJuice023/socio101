import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { chapters, getChapter } from '../data/chapters/index';
import { useStudy } from '../lib/store';
import type { ChapterStatus } from '../lib/store';
import { EmptyState, StatusPill } from '../components/ui';

type StatusFilter = 'all' | ChapterStatus;

export default function Chapters() {
  const { state, chapterStatusOf, moveChapter } = useStudy();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');

  const ordered = useMemo(
    () =>
      state.chapterOrder
        .map((id) => getChapter(id))
        .filter((c) => c !== undefined)
        .concat(chapters.filter((c) => !state.chapterOrder.includes(c.id))),
    [state.chapterOrder],
  );

  const filtered = ordered.filter((c) => {
    if (status !== 'all' && chapterStatusOf(c.id) !== status) return false;
    const needle = q.trim().toLowerCase();
    if (!needle) return true;
    return (
      c.title.toLowerCase().includes(needle) ||
      c.description.toLowerCase().includes(needle) ||
      c.thinkers.some((t) => t.name.toLowerCase().includes(needle))
    );
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[30px]">Chapters</h1>
        <p className="mt-1 max-w-[64ch] text-[15px] text-ink-soft">
          One notebook per lecture deck. The order below is the source inventory order, not a
          confirmed teaching sequence — use the arrows to arrange chapters your own way.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-52 flex-1">
          <label htmlFor="chapter-q" className="text-[13px] font-medium text-ink-soft">
            Search chapters
          </label>
          <input
            id="chapter-q"
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Title, topic, or thinker…"
            className="mt-1 w-full rounded-lg border border-line bg-card px-3.5 py-2 text-[14.5px]"
          />
        </div>
        <div>
          <label htmlFor="chapter-status" className="text-[13px] font-medium text-ink-soft">
            Status
          </label>
          <select
            id="chapter-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as StatusFilter)}
            className="mt-1 block rounded-lg border border-line bg-card px-3 py-2 text-[14.5px]"
          >
            <option value="all">All</option>
            <option value="not-started">Not started</option>
            <option value="in-progress">In progress</option>
            <option value="reviewed">Reviewed</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState title="No chapters match." hint="Clear the search or status filter." />
      ) : (
        <ol className="space-y-3">
          {filtered.map((c, i) => (
            <li
              key={c.id}
              className="flex gap-3 rounded-xl border border-line bg-card p-5 sm:items-center"
            >
              <div className="hidden flex-col gap-1 sm:flex" role="group" aria-label="Reorder chapter">
                <button
                  type="button"
                  onClick={() => moveChapter(c.id, -1)}
                  disabled={i === 0}
                  aria-label={`Move ${c.shortTitle} earlier`}
                  className="rounded border border-line px-2 py-0.5 text-[13px] disabled:opacity-30 hover:border-pine-600"
                >
                  ↑
                </button>
                <button
                  type="button"
                  onClick={() => moveChapter(c.id, 1)}
                  disabled={i === filtered.length - 1}
                  aria-label={`Move ${c.shortTitle} later`}
                  className="rounded border border-line px-2 py-0.5 text-[13px] disabled:opacity-30 hover:border-pine-600"
                >
                  ↓
                </button>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                  <Link
                    to={`/chapters/${c.id}`}
                    className="font-display text-[20px] hover:text-pine-800 hover:underline hover:underline-offset-2"
                  >
                    {c.title}
                  </Link>
                  <StatusPill status={chapterStatusOf(c.id)} />
                </div>
                <p className="mt-1 text-[14.5px] leading-relaxed text-ink-soft">
                  {c.description.length > 180 ? `${c.description.slice(0, 180).trimEnd()}…` : c.description}
                </p>
                <p className="mt-1.5 text-[13px] text-ink-faint">
                  {c.sourceFile} · {c.slideCount} slides · {c.concepts.length} concepts ·{' '}
                  {c.essayPrompts.length} essays · {c.mcqs.length} quiz questions
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
