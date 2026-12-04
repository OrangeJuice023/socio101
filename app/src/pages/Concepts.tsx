import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useSearchParams } from 'react-router-dom';
import { chapters } from '../data/chapters/index';
import { useStudy } from '../lib/store';
import { ConceptCard, EmptyState, ThinkerCard } from '../components/ui';

type EntryType = 'all' | 'concept' | 'thinker';

export default function Concepts() {
  const [params, setParams] = useSearchParams();
  const { state } = useStudy();
  const [type, setType] = useState<EntryType>('all');
  const q = params.get('q') ?? '';
  const chapterFilter = params.get('chapter') ?? 'all';
  const markFilter = params.get('mark') ?? 'all';

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '' || v === 'all') next.delete(k);
      else next.set(k, v);
    }
    setParams(next);
  };

  const entries = useMemo(() => {
    const list: (
      | { kind: 'concept'; id: string; term: string; chapterId: string; node: ReactNode }
      | { kind: 'thinker'; id: string; term: string; chapterId: string; node: ReactNode }
    )[] = [];
    for (const c of chapters) {
      for (const concept of c.concepts) {
        list.push({
          kind: 'concept',
          id: concept.id,
          term: concept.term,
          chapterId: c.id,
          node: (
            <ConceptCard
              key={concept.id}
              concept={concept}
              chapterId={c.id}
              chapterTitle={c.shortTitle}
            />
          ),
        });
      }
      for (const thinker of c.thinkers) {
        list.push({
          kind: 'thinker',
          id: thinker.id,
          term: thinker.name,
          chapterId: c.id,
          node: (
            <ThinkerCard
              key={thinker.id}
              thinker={thinker}
              chapterId={c.id}
              chapterTitle={c.shortTitle}
            />
          ),
        });
      }
    }
    return list.sort((a, b) => a.term.localeCompare(b.term));
  }, []);

  const needle = q.trim().toLowerCase();
  const filtered = entries.filter((e) => {
    if (type !== 'all' && e.kind !== type) return false;
    if (chapterFilter !== 'all' && e.chapterId !== chapterFilter) return false;
    if (markFilter !== 'all' && state.conceptMarks[e.id] !== markFilter) return false;
    if (needle && !e.term.toLowerCase().includes(needle)) return false;
    return true;
  });

  const marked = Object.keys(state.conceptMarks).length;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[30px]">Concepts</h1>
        <p className="mt-1 max-w-[64ch] text-[15px] text-ink-soft">
          Every key term and thinker across all chapters. Each entry links back to its chapter and
          slides. {marked} {marked === 1 ? 'entry' : 'entries'} marked.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-52 flex-1">
          <label htmlFor="concept-q" className="text-[13px] font-medium text-ink-soft">
            Search the glossary
          </label>
          <input
            id="concept-q"
            type="search"
            value={q}
            onChange={(e) => set({ q: e.target.value })}
            placeholder="Term or thinker…"
            className="mt-1 w-full rounded-lg border border-line bg-card px-3.5 py-2 text-[14.5px]"
          />
        </div>
        <div>
          <label htmlFor="concept-type" className="text-[13px] font-medium text-ink-soft">
            Type
          </label>
          <select
            id="concept-type"
            value={type}
            onChange={(e) => setType(e.target.value as EntryType)}
            className="mt-1 block rounded-lg border border-line bg-card px-3 py-2 text-[14.5px]"
          >
            <option value="all">Concepts + thinkers</option>
            <option value="concept">Concepts only</option>
            <option value="thinker">Thinkers only</option>
          </select>
        </div>
        <div>
          <label htmlFor="concept-chapter" className="text-[13px] font-medium text-ink-soft">
            Chapter
          </label>
          <select
            id="concept-chapter"
            value={chapterFilter}
            onChange={(e) => set({ chapter: e.target.value })}
            className="mt-1 block rounded-lg border border-line bg-card px-3 py-2 text-[14.5px]"
          >
            <option value="all">All chapters</option>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortTitle}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="concept-mark" className="text-[13px] font-medium text-ink-soft">
            Marked
          </label>
          <select
            id="concept-mark"
            value={markFilter}
            onChange={(e) => set({ mark: e.target.value })}
            className="mt-1 block rounded-lg border border-line bg-card px-3 py-2 text-[14.5px]"
          >
            <option value="all">Any</option>
            <option value="saved">Saved</option>
            <option value="review">Need to review</option>
            <option value="understood">Understood</option>
          </select>
        </div>
      </div>

      <p className="text-[13.5px] text-ink-soft" aria-live="polite">
        {filtered.length} of {entries.length} entries
      </p>

      {filtered.length === 0 ? (
        <EmptyState title="No entries match." hint="Clear the search or filters." />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">{filtered.map((e) => e.node)}</div>
      )}
    </div>
  );
}
