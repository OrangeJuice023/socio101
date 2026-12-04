import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import type {
  Concept,
  Connection,
  ContentExample,
  LectureSection,
  SourceReference,
  Takeaway,
  Thinker,
} from '../types';
import { KIND_LABEL, searchSite } from '../lib/search';
import type { SearchHit } from '../lib/search';
import { useStudy } from '../lib/store';
import type { ChapterStatus } from '../lib/store';
import { getChapter } from '../data/chapters/index';

/** "slide 4" or "slides 1–3, 5". */
export function formatSlides(nums: number[]): string {
  const sorted = [...new Set(nums)].sort((a, b) => a - b);
  const runs: string[] = [];
  let start = -1;
  let prev = -2;
  const flush = () => {
    if (start < 0) return;
    runs.push(start === prev ? `${start}` : `${start}–${prev}`);
  };
  for (const n of sorted) {
    if (n === prev + 1) prev = n;
    else {
      flush();
      start = n;
      prev = n;
    }
  }
  flush();
  return `${runs.length === 1 && sorted.length === 1 ? 'slide' : 'slides'} ${runs.join(', ')}`;
}

export function SourceRefs({ refs }: { refs: SourceReference[] }) {
  if (refs.length === 0) return null;
  return (
    <p className="mt-3 text-[13px] leading-relaxed text-ink-faint">
      {refs.map((r, i) => (
        <span key={i}>
          {i > 0 && <span aria-hidden="true"> · </span>}
          <span>
            Source: {r.sourceFile}, {formatSlides(r.slideNumbers)}
          </span>
        </span>
      ))}
    </p>
  );
}

export function NeedsReview({ note }: { note?: string }) {
  if (!note) return null;
  return (
    <p className="mt-3 rounded-md border border-clay-700/30 bg-clay-100 px-3 py-2 text-[13.5px] text-clay-700">
      <strong className="font-semibold">Needs source verification:</strong> {note}
    </p>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return (
    <p className="text-[12px] font-semibold tracking-[0.08em] text-pine-700 uppercase">{children}</p>
  );
}

export function ExampleLine({ example }: { example: ContentExample }) {
  const lecture = example.kind === 'lecture';
  return (
    <li className="flex gap-2 text-[15px] leading-relaxed">
      <span
        className={`mt-1.5 inline-block h-2 w-2 shrink-0 rounded-full ${lecture ? 'bg-pine-600' : 'bg-gold-700'}`}
        aria-hidden="true"
      />
      <span>
        <span className="font-medium">{lecture ? 'Lecture example: ' : 'Illustrative example: '}</span>
        {example.text}
      </span>
    </li>
  );
}

export function StatusPill({ status }: { status: ChapterStatus }) {
  const map: Record<ChapterStatus, { label: string; cls: string; dot: string }> = {
    'not-started': { label: 'Not started', cls: 'bg-stone-100 text-ink-soft', dot: 'bg-stone-400' },
    'in-progress': { label: 'In progress', cls: 'bg-gold-100 text-gold-700', dot: 'bg-gold-700' },
    reviewed: { label: 'Reviewed', cls: 'bg-pine-100 text-pine-800', dot: 'bg-pine-600' },
  };
  const m = map[status];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-medium ${m.cls}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} aria-hidden="true" />
      {m.label}
    </span>
  );
}

export function ProgressBar({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max === 0 ? 0 : Math.round((value / max) * 100);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="text-[13.5px] text-ink-soft">{label}</span>
        <span className="text-[13.5px] font-medium tabular-nums">
          {value}/{max} · {pct}%
        </span>
      </div>
      <div
        className="mt-1 h-2 overflow-hidden rounded-full bg-line"
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={max}
        aria-label={label}
      >
        <div className="h-full rounded-full bg-pine-600" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="rounded-xl border border-dashed border-line bg-card px-6 py-10 text-center">
      <p className="font-display text-[19px]">{title}</p>
      {hint && <p className="mt-1 text-[14.5px] text-ink-soft">{hint}</p>}
    </div>
  );
}

export function LectureSectionCard({ section }: { section: LectureSection }) {
  return (
    <article className="rounded-xl border border-line bg-card p-5 sm:p-6">
      <h3 className="text-[21px]">{section.heading}</h3>
      <div className="mt-4 space-y-4">
        <div>
          <Label>Lecture discussion</Label>
          <div className="mt-1.5 space-y-3 text-[15.5px] leading-relaxed">
            {section.lectureDiscussion.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
        <div className="rounded-lg bg-pine-50 px-4 py-3">
          <Label>In simple terms</Label>
          <div className="mt-1.5 space-y-3 text-[15.5px] leading-relaxed">
            {section.plainLanguage.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </div>
        {section.examples.length > 0 && (
          <ul className="space-y-2">
            {section.examples.map((e, i) => (
              <ExampleLine key={i} example={e} />
            ))}
          </ul>
        )}
      </div>
      <NeedsReview note={section.needsReview} />
      <SourceRefs refs={section.sourceReferences} />
    </article>
  );
}

export function MarkButtons({ entryId }: { entryId: string }) {
  const { state, setConceptMark } = useStudy();
  const current = state.conceptMarks[entryId] ?? null;
  const opts = [
    { v: 'saved', label: 'Saved' },
    { v: 'review', label: 'Need to review' },
    { v: 'understood', label: 'Understood' },
  ] as const;
  return (
    <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Mark this entry">
      {opts.map((o) => {
        const active = current === o.v;
        return (
          <button
            key={o.v}
            type="button"
            aria-pressed={active}
            onClick={() => setConceptMark(entryId, active ? null : o.v)}
            className={`rounded-full border px-3 py-1 text-[13px] font-medium ${
              active
                ? 'border-pine-700 bg-pine-700 text-white'
                : 'border-line bg-paper text-ink-soft hover:border-pine-600 hover:text-pine-800'
            }`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function ConceptCard({
  concept,
  chapterId,
  chapterTitle,
}: {
  concept: Concept;
  chapterId: string;
  chapterTitle?: string;
}) {
  return (
    <article className="rounded-xl border border-line bg-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[19px]">{concept.term}</h3>
        {chapterTitle && (
          <Link
            to={`/chapters/${chapterId}?tab=concepts`}
            className="text-[13.5px] font-medium text-pine-700 underline-offset-2 hover:underline"
          >
            {chapterTitle}
          </Link>
        )}
      </div>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed">
        <div>
          <Label>Lecture definition</Label>
          <p className="mt-1">{concept.lectureDefinition}</p>
        </div>
        <div className="rounded-lg bg-pine-50 px-4 py-3">
          <Label>In simple terms</Label>
          <p className="mt-1">{concept.plainLanguageDefinition}</p>
        </div>
        <p>
          <span className="font-medium">Why it matters: </span>
          {concept.whyItMatters}
        </p>
        {concept.example && (
          <ul className="space-y-2">
            <ExampleLine example={concept.example} />
          </ul>
        )}
        {concept.commonConfusion && (
          <p className="rounded-lg bg-gold-100 px-4 py-2.5 text-[14.5px]">
            <span className="font-medium">Common confusion: </span>
            {concept.commonConfusion}
          </p>
        )}
      </div>
      <NeedsReview note={concept.needsReview} />
      <SourceRefs refs={concept.sourceReferences} />
      <MarkButtons entryId={concept.id} />
    </article>
  );
}

export function ThinkerCard({
  thinker,
  chapterId,
  chapterTitle,
}: {
  thinker: Thinker;
  chapterId: string;
  chapterTitle?: string;
}) {
  return (
    <article className="rounded-xl border border-line bg-card p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-[19px]">{thinker.name}</h3>
        {chapterTitle && (
          <Link
            to={`/chapters/${chapterId}?tab=thinkers`}
            className="text-[13.5px] font-medium text-pine-700 underline-offset-2 hover:underline"
          >
            {chapterTitle}
          </Link>
        )}
      </div>
      <dl className="mt-3 space-y-2.5 text-[15px] leading-relaxed">
        <div>
          <dt className="inline font-medium">Contribution in this lecture: </dt>
          <dd className="inline">{thinker.contribution}</dd>
        </div>
        <div>
          <dt className="inline font-medium">Main argument: </dt>
          <dd className="inline">{thinker.mainArgument}</dd>
        </div>
        {thinker.keyTerms.length > 0 && (
          <div>
            <dt className="inline font-medium">Key terms: </dt>
            <dd className="inline">{thinker.keyTerms.join(' · ')}</dd>
          </div>
        )}
      </dl>
      <SourceRefs refs={thinker.sourceReferences} />
      <MarkButtons entryId={thinker.id} />
    </article>
  );
}

export function ConnectionCard({ connection }: { connection: Connection }) {
  return (
    <article className="rounded-xl border border-line bg-card p-5">
      <h3 className="text-[19px]">{connection.title}</h3>
      <div className="mt-2 space-y-2.5 text-[15px] leading-relaxed">
        {connection.points.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      {connection.relatedChapterIds.length > 0 && (
        <p className="mt-3 text-[14px]">
          <span className="font-medium">Related: </span>
          {connection.relatedChapterIds.map((id, i) => {
            const ch = getChapter(id);
            return (
              <span key={id}>
                {i > 0 && ', '}
                {ch ? (
                  <Link
                    to={`/chapters/${id}`}
                    className="font-medium text-pine-700 underline-offset-2 hover:underline"
                  >
                    {ch.shortTitle}
                  </Link>
                ) : (
                  id
                )}
              </span>
            );
          })}
        </p>
      )}
      <SourceRefs refs={connection.sourceReferences} />
    </article>
  );
}

export function TakeawayList({ takeaways }: { takeaways: Takeaway[] }) {
  if (takeaways.length === 0) return <EmptyState title="No takeaways recorded for this chapter." />;
  return (
    <ol className="space-y-3">
      {takeaways.map((t, i) => (
        <li key={i} className="rounded-xl border border-line bg-card p-5">
          <p className="text-[15.5px] leading-relaxed">
            <span className="mr-2 font-display font-bold text-pine-700" aria-hidden="true">
              {i + 1}.
            </span>
            {t.text}
          </p>
          <SourceRefs refs={t.sourceReferences} />
        </li>
      ))}
    </ol>
  );
}

export function SelfCheckList({ items, storageKey }: { items: string[]; storageKey: string }) {
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  if (items.length === 0) return null;
  const toggle = (i: number) => setChecked((c) => ({ ...c, [i]: !c[i] }));
  return (
    <fieldset className="rounded-xl border border-line bg-card p-5">
      <legend className="px-2 font-display text-[17px]">Explain it back — {storageKey}</legend>
      <p className="text-[14px] text-ink-soft">
        Try each one without looking at the notes, then tick it off.
      </p>
      <div className="mt-3 space-y-2.5">
        {items.map((q, i) => (
          <label
            key={i}
            className="flex cursor-pointer items-start gap-3 rounded-lg border border-line px-3 py-2.5 text-[15px] hover:border-pine-600"
          >
            <input
              type="checkbox"
              className="mt-1 h-4 w-4 accent-pine-700"
              checked={checked[i] === true}
              onChange={() => toggle(i)}
            />
            <span className={checked[i] ? 'text-ink-faint line-through' : ''}>{q}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function SearchBox() {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const hits: SearchHit[] = q.trim().length >= 2 ? searchSite(q) : [];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const onClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClick);
    };
  }, []);

  return (
    <div ref={boxRef} className="relative w-full max-w-md" role="search">
      <label htmlFor="site-search" className="sr-only">
        Search notes, concepts, thinkers, and practice questions
      </label>
      <input
        id="site-search"
        type="search"
        value={q}
        autoComplete="off"
        placeholder="Search notes, concepts, thinkers, questions…"
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && hits.length > 0) {
            e.preventDefault();
            setOpen(false);
            navigate(hits[0].href.slice(1));
          }
        }}
        className="w-full rounded-lg border border-line bg-card px-3.5 py-2 text-[14.5px] placeholder:text-ink-faint"
      />
      {open && q.trim().length >= 2 && (
        <div className="slim-scroll absolute top-full right-0 left-0 z-30 mt-1 max-h-96 overflow-auto rounded-lg border border-line bg-card shadow-lg">
          {hits.length === 0 ? (
            <p className="px-4 py-3 text-[14px] text-ink-soft">
              No matches for “{q.trim()}”.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {hits.map((h, i) => (
                <li key={`${h.kind}-${h.chapterId}-${i}`}>
                  <a
                    href={h.href}
                    onClick={() => setOpen(false)}
                    className="block px-4 py-2.5 hover:bg-pine-50"
                  >
                    <span className="flex items-center gap-2 text-[13px]">
                      <span className="rounded bg-pine-100 px-1.5 py-px font-semibold text-pine-800">
                        {KIND_LABEL[h.kind]}
                      </span>
                      <span className="text-ink-faint">{h.chapterTitle}</span>
                    </span>
                    <span className="mt-0.5 block text-[14.5px] font-medium">{h.title}</span>
                    <span className="block truncate text-[13.5px] text-ink-soft">{h.snippet}</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export function ContinueLink({ className = '' }: { className?: string }) {
  const { state } = useStudy();
  const last = state.lastChapterId ? getChapter(state.lastChapterId) : undefined;
  if (!last) {
    return (
      <Link
        to="/chapters"
        className={`inline-block rounded-lg bg-pine-700 px-5 py-2.5 font-medium text-white hover:bg-pine-800 ${className}`}
      >
        Start studying
      </Link>
    );
  }
  return (
    <Link
      to={`/chapters/${last.id}`}
      className={`inline-block rounded-lg bg-pine-700 px-5 py-2.5 font-medium text-white hover:bg-pine-800 ${className}`}
    >
      Continue studying: {last.shortTitle}
    </Link>
  );
}

const NAV = [
  { to: '/', label: 'Home' },
  { to: '/chapters', label: 'Chapters' },
  { to: '/reviewer', label: 'Reviewer' },
  { to: '/concepts', label: 'Concepts' },
  { to: '/progress', label: 'Progress' },
];

export function Layout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <Link to="/" className="flex items-baseline gap-2">
            <span className="font-display text-[20px] font-bold">Sociology 101</span>
            <span className="text-[13px] font-medium tracking-wide text-pine-700 uppercase">
              Reviewer
            </span>
          </Link>
          <nav aria-label="Main" className="order-3 w-full sm:order-2 sm:w-auto">
            <ul className="slim-scroll flex gap-1 overflow-x-auto">
              {NAV.map((n) => (
                <li key={n.to}>
                  <NavLink
                    to={n.to}
                    end={n.to === '/'}
                    className={({ isActive }) =>
                      `block rounded-lg px-3 py-1.5 text-[14.5px] font-medium whitespace-nowrap ${
                        isActive ? 'bg-pine-700 text-white' : 'text-ink-soft hover:bg-pine-50 hover:text-ink'
                      }`
                    }
                  >
                    {n.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="order-2 ml-auto w-full sm:order-3 sm:w-auto sm:flex-1 sm:justify-end sm:flex">
            <SearchBox />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 sm:py-8">{children}</main>
      <footer className="border-t border-line">
        <div className="mx-auto max-w-5xl px-4 py-5 text-[13px] leading-relaxed text-ink-faint">
          <p>
            Study notes derived from the course slide decks, with slide references throughout.
            Practice prompts are study aids, not confirmed exam questions. Your progress and drafts
            stay in this browser (local storage) unless you export a backup.
          </p>
        </div>
      </footer>
    </div>
  );
}
