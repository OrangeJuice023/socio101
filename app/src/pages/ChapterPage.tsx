import { useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { chapters, getChapter } from '../data/chapters/index';
import { useStudy } from '../lib/store';
import {
  ConceptCard,
  ConnectionCard,
  EmptyState,
  Label,
  LectureSectionCard,
  ExampleLine,
  SelfCheckList,
  SourceRefs,
  StatusPill,
  TakeawayList,
  ThinkerCard,
} from '../components/ui';

const TABS = [
  { id: 'overview', label: 'Overview' },
  { id: 'lecture', label: 'Lecture Discussion' },
  { id: 'plain', label: 'Plain Language' },
  { id: 'concepts', label: 'Key Concepts' },
  { id: 'thinkers', label: 'Thinkers & Theories' },
  { id: 'connections', label: 'Connections' },
  { id: 'takeaways', label: 'Takeaways' },
  { id: 'practice', label: 'Practice' },
] as const;

type TabId = (typeof TABS)[number]['id'];

function isTab(v: string | null): v is TabId {
  return TABS.some((t) => t.id === v);
}

export default function ChapterPage() {
  const { id = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const tab: TabId = isTab(params.get('tab')) ? (params.get('tab') as TabId) : 'overview';
  const { state, chapterStatusOf, setChapterStatus, visitChapter } = useStudy();
  const chapter = getChapter(id);

  useEffect(() => {
    if (chapter) visitChapter(chapter.id);
  }, [chapter, visitChapter]);

  if (!chapter) {
    return (
      <div className="space-y-4">
        <EmptyState title="Chapter not found." hint="It may not be written yet." />
        <Link to="/chapters" className="font-medium text-pine-700 underline-offset-2 hover:underline">
          Back to all chapters
        </Link>
      </div>
    );
  }

  const setTab = (t: TabId) => setParams({ tab: t }, { replace: false });
  const status = chapterStatusOf(chapter.id);
  const order = state.chapterOrder.filter((cid) => getChapter(cid));
  const pos = order.indexOf(chapter.id);
  const prev = pos > 0 ? getChapter(order[pos - 1]) : undefined;
  const next = pos >= 0 && pos < order.length - 1 ? getChapter(order[pos + 1]) : undefined;
  const practicedEssays = chapter.essayPrompts.filter(
    (e) => state.essayDrafts[e.id]?.practiced,
  ).length;

  return (
    <div className="space-y-5">
      <div>
        <p className="text-[13px] font-semibold tracking-[0.1em] text-pine-700 uppercase">
          Chapter {pos >= 0 ? pos + 1 : '–'} of {chapters.length}
        </p>
        <h1 className="mt-1 text-[30px] sm:text-[34px]">{chapter.title}</h1>
        <p className="mt-1 text-[14px] text-ink-soft">
          {chapter.sourceFile} · {chapter.slideCount} slides
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <StatusPill status={status} />
          <button
            type="button"
            onClick={() =>
              setChapterStatus(chapter.id, status === 'reviewed' ? 'in-progress' : 'reviewed')
            }
            className="rounded-lg border border-line bg-card px-3.5 py-1.5 text-[14px] font-medium hover:border-pine-600 hover:text-pine-800"
          >
            {status === 'reviewed' ? 'Mark as still studying' : 'Mark as reviewed'}
          </button>
        </div>
        {chapter.contentReviewStatus !== 'verified' && (
          <div className="mt-3 rounded-lg border border-gold-700/30 bg-gold-100 px-4 py-2.5 text-[14px]">
            <strong className="font-semibold">Content status: {chapter.contentReviewStatus}.</strong>{' '}
            {chapter.verificationNotes.length > 0 ? (
              <span>Open points: {chapter.verificationNotes.join(' — ')}</span>
            ) : (
              <span>Some slides still need a check against the original deck.</span>
            )}
          </div>
        )}
      </div>

      {/* Mobile: dropdown. Desktop: tab rail. */}
      <div className="sm:hidden">
        <label htmlFor="chapter-tab" className="sr-only">
          Chapter section
        </label>
        <select
          id="chapter-tab"
          value={tab}
          onChange={(e) => setTab(e.target.value as TabId)}
          className="w-full rounded-lg border border-line bg-card px-3 py-2 text-[15px]"
        >
          {TABS.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      </div>
      <div className="slim-scroll hidden overflow-x-auto border-b border-line sm:block" role="tablist" aria-label="Chapter sections">
        <div className="flex gap-1 pb-px">
          {TABS.map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(t.id)}
                className={`rounded-t-lg border-b-2 px-3.5 py-2 text-[14.5px] font-medium whitespace-nowrap ${
                  active
                    ? 'border-pine-700 bg-card text-pine-800'
                    : 'border-transparent text-ink-soft hover:bg-pine-50 hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {tab === 'overview' && (
        <div className="max-w-[72ch] space-y-5">
          <p className="text-[16.5px] leading-relaxed">{chapter.description}</p>
          {chapter.centralQuestion && (
            <div className="rounded-xl border border-line bg-card p-5">
              <Label>Central question</Label>
              <p className="mt-1 font-display text-[19px]">{chapter.centralQuestion}</p>
            </div>
          )}
          <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [`${chapter.sections.length}`, 'note sections'],
              [`${chapter.concepts.length}`, 'key concepts'],
              [`${chapter.thinkers.length}`, 'thinkers'],
              [`${chapter.essayPrompts.length} essays · ${chapter.mcqs.length} quiz`, 'practice items'],
            ].map(([v, k]) => (
              <div key={k} className="rounded-xl border border-line bg-card p-4">
                <dt className="order-2 text-[13px] text-ink-soft">{k}</dt>
                <dd className="font-display text-[22px]">{v}</dd>
              </div>
            ))}
          </dl>
          {chapter.relatedChapterIds.length > 0 && (
            <p className="text-[15px]">
              <span className="font-medium">Related chapters: </span>
              {chapter.relatedChapterIds.map((rid, i) => {
                const rel = getChapter(rid);
                return (
                  <span key={rid}>
                    {i > 0 && ', '}
                    {rel ? (
                      <Link
                        to={`/chapters/${rid}`}
                        className="font-medium text-pine-700 underline-offset-2 hover:underline"
                      >
                        {rel.shortTitle}
                      </Link>
                    ) : (
                      rid
                    )}
                  </span>
                );
              })}
            </p>
          )}
        </div>
      )}

      {tab === 'lecture' && (
        <div className="max-w-[76ch] space-y-4">
          {chapter.sections.map((s) => (
            <LectureSectionCard key={s.id} section={s} />
          ))}
        </div>
      )}

      {tab === 'plain' && (
        <div className="max-w-[76ch] space-y-4">
          <p className="text-[14.5px] text-ink-soft">
            Every major concept in everyday English. Academic definitions stay on the other tabs —
            nothing here replaces them.
          </p>
          {chapter.sections.map((s) => (
            <article key={s.id} className="rounded-xl border border-line bg-card p-5 sm:p-6">
              <h3 className="text-[20px]">{s.heading}</h3>
              <div className="mt-2 space-y-3 text-[15.5px] leading-relaxed">
                {s.plainLanguage.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
              {s.examples.filter((e) => e.kind === 'illustrative').length > 0 && (
                <ul className="mt-3 space-y-2">
                  {s.examples
                    .filter((e) => e.kind === 'illustrative')
                    .map((e, i) => (
                      <ExampleLine key={i} example={e} />
                    ))}
                </ul>
              )}
              <SourceRefs refs={s.sourceReferences} />
            </article>
          ))}
        </div>
      )}

      {tab === 'concepts' && (
        <div className="grid max-w-[100ch] gap-4 lg:grid-cols-2">
          {chapter.concepts.map((c) => (
            <ConceptCard key={c.id} concept={c} chapterId={chapter.id} />
          ))}
        </div>
      )}

      {tab === 'thinkers' && (
        <div className="grid max-w-[100ch] gap-4 lg:grid-cols-2">
          {chapter.thinkers.length === 0 && (
            <EmptyState title="No named thinker in this deck." hint="The chapter stands on its concepts." />
          )}
          {chapter.thinkers.map((t) => (
            <ThinkerCard key={t.id} thinker={t} chapterId={chapter.id} />
          ))}
        </div>
      )}

      {tab === 'connections' && (
        <div className="max-w-[76ch] space-y-4">
          {chapter.connections.length === 0 && (
            <EmptyState
              title="No lecture-supported comparisons recorded."
              hint="Connections appear only when the slides support them."
            />
          )}
          {chapter.connections.map((c) => (
            <ConnectionCard key={c.id} connection={c} />
          ))}
        </div>
      )}

      {tab === 'takeaways' && (
        <div className="max-w-[76ch]">
          <TakeawayList takeaways={chapter.takeaways} />
        </div>
      )}

      {tab === 'practice' && (
        <div className="max-w-[76ch] space-y-4">
          <SelfCheckList items={chapter.selfCheck} storageKey={chapter.shortTitle} />
          <div className="grid gap-3 sm:grid-cols-2">
            <Link
              to={`/reviewer?mode=essays&chapter=${chapter.id}`}
              className="rounded-xl border border-line bg-card p-5 hover:border-pine-600"
            >
              <h3 className="text-[19px]">Essay practice</h3>
              <p className="mt-1 text-[14.5px] text-ink-soft">
                {practicedEssays}/{chapter.essayPrompts.length} prompts practiced in this chapter.
              </p>
            </Link>
            <Link
              to={`/reviewer?mode=mcq&chapter=${chapter.id}`}
              className="rounded-xl border border-line bg-card p-5 hover:border-pine-600"
            >
              <h3 className="text-[19px]">Concept quiz</h3>
              <p className="mt-1 text-[14.5px] text-ink-soft">
                {chapter.mcqs.length} questions on this chapter's concepts.
              </p>
            </Link>
          </div>
        </div>
      )}

      <nav
        aria-label="More chapters"
        className="flex items-stretch justify-between gap-3 border-t border-line pt-4"
      >
        {prev ? (
          <Link
            to={`/chapters/${prev.id}?tab=${tab}`}
            className="max-w-[45%] rounded-lg border border-line bg-card px-4 py-2.5 text-[14.5px] hover:border-pine-600"
          >
            <span className="block text-[12.5px] text-ink-faint">← Previous</span>
            <span className="font-medium">{prev.shortTitle}</span>
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            to={`/chapters/${next.id}?tab=${tab}`}
            className="max-w-[45%] rounded-lg border border-line bg-card px-4 py-2.5 text-right text-[14.5px] hover:border-pine-600"
          >
            <span className="block text-[12.5px] text-ink-faint">Next →</span>
            <span className="font-medium">{next.shortTitle}</span>
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </div>
  );
}
