import { Link } from 'react-router-dom';
import { chapters, getChapter } from '../data/chapters/index';
import { useStudy } from '../lib/store';
import { ContinueLink, ProgressBar, StatusPill } from '../components/ui';

export default function Home() {
  const { state, chapterStatusOf } = useStudy();
  const reviewed = chapters.filter((c) => chapterStatusOf(c.id) === 'reviewed').length;

  const allEssays = chapters.flatMap((c) =>
    c.essayPrompts.map((e) => ({ essay: e, chapter: c })),
  );
  const practiced = allEssays.filter((x) => state.essayDrafts[x.essay.id]?.practiced).length;
  const drafts = allEssays
    .filter((x) => (state.essayDrafts[x.essay.id]?.text.trim().length ?? 0) > 0)
    .sort(
      (a, b) =>
        (state.essayDrafts[b.essay.id]?.updatedAt ?? 0) -
        (state.essayDrafts[a.essay.id]?.updatedAt ?? 0),
    );

  const attempts = state.mcqAttempts;
  const attemptedMcqs = new Set(attempts.map((a) => a.mcqId)).size;
  const totalMcqs = chapters.reduce((n, c) => n + c.mcqs.length, 0);
  const correctAttempts = attempts.filter((a) => a.correct).length;

  const last = state.lastChapterId ? getChapter(state.lastChapterId) : undefined;

  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-line bg-card p-6 sm:p-8">
        <p className="text-[13px] font-semibold tracking-[0.1em] text-pine-700 uppercase">
          Sociology 101 · Exam reviewer
        </p>
        <h1 className="mt-2 max-w-[22ch] text-[32px] sm:text-[40px]">
          Read the lectures, then practice writing about them.
        </h1>
        <p className="mt-3 max-w-[62ch] text-[16px] text-ink-soft">
          {chapters.length} chapter notebooks drawn from the course slide decks, an essay-first
          reviewer with answer guides and self-assessment rubrics, plus concept quizzes for quick
          checks. The exam is expected to be mainly essay-based, so essay practice leads.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <ContinueLink />
          <Link to="/reviewer" className="font-medium text-pine-700 underline-offset-2 hover:underline">
            Go to the Reviewer
          </Link>
        </div>
        {last && (
          <p className="mt-4 text-[14px] text-ink-soft">
            Recently opened:{' '}
            <Link
              to={`/chapters/${last.id}`}
              className="font-medium text-pine-700 underline-offset-2 hover:underline"
            >
              {last.title}
            </Link>
          </p>
        )}
      </section>

      <section className="grid gap-4 sm:grid-cols-3" aria-label="Study progress">
        <div className="rounded-xl border border-line bg-card p-5">
          <ProgressBar value={reviewed} max={chapters.length} label="Chapters reviewed" />
          <div className="mt-3">
            <StatusPill status={reviewed === chapters.length ? 'reviewed' : 'in-progress'} />
          </div>
        </div>
        <div className="rounded-xl border border-line bg-card p-5">
          <ProgressBar value={practiced} max={allEssays.length} label="Essay prompts practiced" />
          <p className="mt-3 text-[13.5px] text-ink-soft">
            {drafts.length} unfinished {drafts.length === 1 ? 'draft' : 'drafts'}
          </p>
        </div>
        <div className="rounded-xl border border-line bg-card p-5">
          <ProgressBar value={attemptedMcqs} max={totalMcqs} label="Quiz questions attempted" />
          <p className="mt-3 text-[13.5px] text-ink-soft">
            {attempts.length === 0
              ? 'No attempts yet'
              : `${correctAttempts}/${attempts.length} attempts correct`}
          </p>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-3" aria-label="Quick links">
        {[
          {
            to: '/chapters',
            title: 'Chapters',
            body: 'Lecture discussion plus plain-language explanations, concepts, thinkers, and takeaways.',
          },
          {
            to: '/reviewer',
            title: 'Reviewer',
            body: 'Essay practice first, with answer guides and rubrics; concept quizzes second.',
          },
          {
            to: '/concepts',
            title: 'Concepts',
            body: 'Searchable glossary of terms, thinkers, and distinctions across all chapters.',
          },
        ].map((c) => (
          <Link
            key={c.to}
            to={c.to}
            className="group rounded-xl border border-line bg-card p-5 hover:border-pine-600"
          >
            <h2 className="text-[20px] group-hover:text-pine-800">{c.title}</h2>
            <p className="mt-1 text-[14.5px] text-ink-soft">{c.body}</p>
          </Link>
        ))}
      </section>

      {drafts.length > 0 && (
        <section aria-label="Unfinished essay drafts">
          <h2 className="text-[22px]">Pick up a draft</h2>
          <ul className="mt-3 space-y-2">
            {drafts.slice(0, 4).map((d) => (
              <li key={d.essay.id} className="rounded-xl border border-line bg-card px-5 py-3.5">
                <Link
                  to={`/reviewer?mode=essays&essay=${d.essay.id}`}
                  className="font-medium text-pine-800 underline-offset-2 hover:underline"
                >
                  {d.essay.question.length > 110
                    ? `${d.essay.question.slice(0, 110).trimEnd()}…`
                    : d.essay.question}
                </Link>
                <p className="mt-0.5 text-[13.5px] text-ink-soft">
                  {d.chapter.shortTitle} ·{' '}
                  {(state.essayDrafts[d.essay.id]?.text.trim().split(/\s+/).length ?? 0)} words ·{' '}
                  {state.essayDrafts[d.essay.id]?.practiced ? 'practiced' : 'not yet marked practiced'}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
