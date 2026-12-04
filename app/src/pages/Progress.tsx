import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { chapters, getChapter } from '../data/chapters/index';
import { useStudy } from '../lib/store';
import { ProgressBar, StatusPill } from '../components/ui';

export default function Progress() {
  const { state, chapterStatusOf, resetAll, exportJson, importJson } = useStudy();
  const [notice, setNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const reviewed = chapters.filter((c) => chapterStatusOf(c.id) === 'reviewed').length;
  const inProgress = chapters.filter((c) => chapterStatusOf(c.id) === 'in-progress').length;

  const allEssays = chapters.flatMap((c) =>
    c.essayPrompts.map((e) => ({ essay: e, chapter: c })),
  );
  const practiced = allEssays.filter((x) => state.essayDrafts[x.essay.id]?.practiced).length;
  const drafts = allEssays.filter((x) => (state.essayDrafts[x.essay.id]?.text.trim().length ?? 0) > 0);

  const marks = Object.values(state.conceptMarks);
  const savedCount = marks.filter((m) => m === 'saved').length;
  const reviewCount = marks.filter((m) => m === 'review').length;
  const understoodCount = marks.filter((m) => m === 'understood').length;

  const attemptsByChapter = new Map<string, { total: number; correct: number }>();
  for (const a of state.mcqAttempts) {
    const e = attemptsByChapter.get(a.chapterId) ?? { total: 0, correct: 0 };
    e.total += 1;
    if (a.correct) e.correct += 1;
    attemptsByChapter.set(a.chapterId, e);
  }
  const totalAttempts = state.mcqAttempts.length;
  const totalCorrect = state.mcqAttempts.filter((a) => a.correct).length;

  const doExport = () => {
    const blob = new Blob([exportJson()], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'socio101-backup.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setNotice('Backup downloaded as socio101-backup.json.');
  };

  const doImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      if (!text) {
        setNotice('Could not read that file.');
        return;
      }
      if (
        !window.confirm(
          'Replace your current progress and drafts with this backup? This cannot be undone.',
        )
      ) {
        return;
      }
      const err = importJson(text);
      setNotice(err ?? 'Backup imported. Your progress has been replaced.');
    };
    reader.onerror = () => setNotice('Could not read that file.');
    reader.readAsText(file);
  };

  const doReset = () => {
    if (
      window.confirm(
        'Reset all study progress, marks, drafts, and quiz history? This cannot be undone. Consider exporting a backup first.',
      )
    ) {
      resetAll();
      setNotice('Progress reset. Fresh start.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[30px]">Progress</h1>
        <p className="mt-1 max-w-[64ch] text-[15px] text-ink-soft">
          Everything is stored in this browser. Quiz scores are study feedback — they are not
          course grades.
        </p>
      </div>

      {notice && (
        <p className="rounded-lg border border-pine-700/30 bg-pine-50 px-4 py-2.5 text-[14.5px]" role="status">
          {notice}
        </p>
      )}

      <section className="grid gap-4 sm:grid-cols-2" aria-label="Overall progress">
        <div className="rounded-xl border border-line bg-card p-5">
          <ProgressBar value={reviewed} max={chapters.length} label="Chapters reviewed" />
          <p className="mt-2 text-[13.5px] text-ink-soft">
            {inProgress} in progress · {chapters.length - reviewed - inProgress} not started
          </p>
        </div>
        <div className="rounded-xl border border-line bg-card p-5">
          <ProgressBar value={practiced} max={allEssays.length} label="Essay prompts practiced" />
          <p className="mt-2 text-[13.5px] text-ink-soft">{drafts.length} unfinished drafts</p>
        </div>
        <div className="rounded-xl border border-line bg-card p-5">
          <h2 className="text-[18px]">Marked entries</h2>
          <p className="mt-1 text-[14.5px] text-ink-soft">
            {savedCount} saved · {reviewCount} need review · {understoodCount} understood
          </p>
          <p className="mt-2">
            <Link
              to="/concepts?mark=review"
              className="text-[14px] font-medium text-pine-700 underline-offset-2 hover:underline"
            >
              Review flagged entries
            </Link>
          </p>
        </div>
        <div className="rounded-xl border border-line bg-card p-5">
          <h2 className="text-[18px]">Quiz attempts</h2>
          <p className="mt-1 text-[14.5px] text-ink-soft">
            {totalAttempts === 0
              ? 'No attempts yet.'
              : `${totalCorrect}/${totalAttempts} correct overall (${Math.round((totalCorrect / totalAttempts) * 100)}%).`}
          </p>
        </div>
      </section>

      <section aria-label="Chapters detail">
        <h2 className="text-[22px]">Chapters</h2>
        <ul className="mt-3 space-y-2">
          {chapters.map((c) => {
            const acc = attemptsByChapter.get(c.id);
            return (
              <li
                key={c.id}
                className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-line bg-card px-5 py-3"
              >
                <Link
                  to={`/chapters/${c.id}`}
                  className="min-w-48 flex-1 font-medium hover:text-pine-800 hover:underline hover:underline-offset-2"
                >
                  {c.shortTitle}
                </Link>
                <StatusPill status={chapterStatusOf(c.id)} />
                <span className="text-[13.5px] text-ink-soft">
                  {acc
                    ? `Quiz ${acc.correct}/${acc.total} (${Math.round((acc.correct / acc.total) * 100)}%)`
                    : 'Quiz: no attempts'}
                </span>
              </li>
            );
          })}
        </ul>
      </section>

      {drafts.length > 0 && (
        <section aria-label="Unfinished drafts">
          <h2 className="text-[22px]">Unfinished drafts</h2>
          <ul className="mt-3 space-y-2">
            {drafts.map((d) => (
              <li key={d.essay.id} className="rounded-xl border border-line bg-card px-5 py-3">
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
                  {state.essayDrafts[d.essay.id]?.text.trim().split(/\s+/).length ?? 0} words
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-label="Backup and reset" className="rounded-xl border border-line bg-card p-5 sm:p-6">
        <h2 className="text-[22px]">Backup &amp; reset</h2>
        <p className="mt-1 max-w-[62ch] text-[14.5px] text-ink-soft">
          Export a JSON backup of your progress and drafts, or import one from another browser.
          Importing replaces everything currently stored here.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={doExport}
            className="rounded-lg bg-pine-700 px-4 py-2 text-[14.5px] font-medium text-white hover:bg-pine-800"
          >
            Export backup (JSON)
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="rounded-lg border border-line px-4 py-2 text-[14.5px] font-medium hover:border-pine-600 hover:text-pine-800"
          >
            Import backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            aria-label="Choose a backup file to import"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) doImportFile(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={doReset}
            className="rounded-lg border border-line px-4 py-2 text-[14.5px] font-medium text-clay-700 hover:border-clay-700"
          >
            Reset all progress
          </button>
        </div>
        {getChapter('template') === undefined && chapters.length < 15 && (
          <p className="mt-3 text-[13.5px] text-ink-faint">
            {chapters.length} of 15 chapters are loaded in this build.
          </p>
        )}
      </section>
    </div>
  );
}
