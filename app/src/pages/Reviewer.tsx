import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { chapters } from '../data/chapters/index';
import type { Chapter, EssayPrompt, MCQ } from '../types';
import { DEFAULT_ESSAY_RUBRIC } from '../types';
import { useStudy } from '../lib/store';
import type { RubricRating } from '../lib/store';
import { EmptyState, Label, ProgressBar, SourceRefs } from '../components/ui';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function trunc(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n).trimEnd()}…` : s;
}

type Mode = 'essays' | 'mcq';
type EssayStatus = 'all' | 'unpracticed' | 'practiced' | 'draft';

const RATING_LABEL: Record<RubricRating, string> = {
  'needs-work': 'Needs work',
  developing: 'Developing',
  strong: 'Strong',
};

export default function Reviewer() {
  const [params, setParams] = useSearchParams();
  const modeParam = params.get('mode');
  const mode: Mode = modeParam === 'mcq' ? 'mcq' : 'essays';

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === '') next.delete(k);
      else next.set(k, v);
    }
    setParams(next);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[30px]">Reviewer</h1>
        <p className="mt-1 max-w-[64ch] text-[15px] text-ink-soft">
          Essay practice first — the exam is expected to be mainly essay-based. Concept quizzes
          are here for quick checks. Scores are study feedback, not grades.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2" role="tablist" aria-label="Reviewer mode">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'essays'}
          onClick={() => set({ mode: 'essays' })}
          className={`rounded-xl border-2 p-4 text-left ${
            mode === 'essays'
              ? 'border-pine-700 bg-card'
              : 'border-line bg-card opacity-80 hover:opacity-100'
          }`}
        >
          <span className="font-display text-[20px]">Essay Practice</span>
          <span className="mt-0.5 block text-[14px] text-ink-soft">
            Write answers, compare against guides, assess with rubrics.
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'mcq'}
          onClick={() => set({ mode: 'mcq' })}
          className={`rounded-xl border p-4 text-left ${
            mode === 'mcq' ? 'border-pine-700 bg-card' : 'border-line bg-card hover:border-pine-600'
          }`}
        >
          <span className="text-[17px] font-medium">Concept Quiz</span>
          <span className="mt-0.5 block text-[14px] text-ink-soft">
            Multiple-choice checks on concepts and thinkers.
          </span>
        </button>
      </div>

      {mode === 'essays' ? (
        <EssayBank chapterFilter={params.get('chapter') ?? 'all'} statusFilter={(params.get('status') as EssayStatus) ?? 'all'} selectedId={params.get('essay')} onChange={set} />
      ) : (
        <McqRunner chapterFilter={params.get('chapter') ?? 'all'} onChange={set} />
      )}
    </div>
  );
}

function EssayBank({
  chapterFilter,
  statusFilter,
  selectedId,
  onChange,
}: {
  chapterFilter: string;
  statusFilter: EssayStatus;
  selectedId: string | null;
  onChange: (patch: Record<string, string | null>) => void;
}) {
  const { state } = useStudy();
  const all = useMemo(
    () => chapters.flatMap((c) => c.essayPrompts.map((e) => ({ essay: e, chapter: c }))),
    [],
  );
  const filtered = all.filter(({ essay, chapter }) => {
    if (chapterFilter !== 'all' && chapter.id !== chapterFilter) return false;
    const d = state.essayDrafts[essay.id];
    if (statusFilter === 'practiced' && !d?.practiced) return false;
    if (statusFilter === 'unpracticed' && d?.practiced) return false;
    if (statusFilter === 'draft' && !(d && d.text.trim().length > 0)) return false;
    return true;
  });
  const selected =
    filtered.find((x) => x.essay.id === selectedId) ??
    all.find((x) => x.essay.id === selectedId) ??
    null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="essay-chapter" className="text-[13px] font-medium text-ink-soft">
            Chapter
          </label>
          <select
            id="essay-chapter"
            value={chapterFilter}
            onChange={(e) => onChange({ chapter: e.target.value === 'all' ? null : e.target.value })}
            className="mt-1 block rounded-lg border border-line bg-card px-3 py-2 text-[14.5px]"
          >
            <option value="all">Mixed review — all chapters</option>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortTitle}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="essay-status" className="text-[13px] font-medium text-ink-soft">
            Practice status
          </label>
          <select
            id="essay-status"
            value={statusFilter}
            onChange={(e) => onChange({ status: e.target.value === 'all' ? null : e.target.value })}
            className="mt-1 block rounded-lg border border-line bg-card px-3 py-2 text-[14.5px]"
          >
            <option value="all">All prompts</option>
            <option value="unpracticed">Not yet practiced</option>
            <option value="practiced">Practiced</option>
            <option value="draft">Has a draft</option>
          </select>
        </div>
        <p className="ml-auto text-[13.5px] text-ink-soft" aria-live="polite">
          {filtered.length} of {all.length} prompts
        </p>
      </div>

      {selected ? (
        <div className="space-y-3">
          <button
            type="button"
            onClick={() => onChange({ essay: null })}
            className="text-[14.5px] font-medium text-pine-700 underline-offset-2 hover:underline"
          >
            ← Back to all prompts
          </button>
          <EssayWorkspace key={selected.essay.id} essay={selected.essay} chapter={selected.chapter} />
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState title="No prompts match these filters." hint="Try mixed review across all chapters." />
      ) : (
        <ol className="space-y-2.5">
          {filtered.map(({ essay, chapter }) => {
            const d = state.essayDrafts[essay.id];
            const words = d && d.text.trim().length > 0 ? d.text.trim().split(/\s+/).length : 0;
            return (
              <li key={essay.id} className="rounded-xl border border-line bg-card px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => onChange({ essay: essay.id })}
                  className="w-full text-left"
                >
                  <span className="font-medium hover:text-pine-800 hover:underline hover:underline-offset-2">
                    {trunc(essay.question, 140)}
                  </span>
                </button>
                <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[13.5px] text-ink-soft">
                  <span>{chapter.shortTitle}</span>
                  {d?.practiced && (
                    <span className="rounded-full bg-pine-100 px-2 py-px font-medium text-pine-800">
                      Practiced
                    </span>
                  )}
                  {words > 0 && <span>{words} words drafted</span>}
                  {words > 0 && !d?.practiced && (
                    <button
                      type="button"
                      onClick={() => onChange({ essay: essay.id })}
                      className="font-medium text-pine-700 underline-offset-2 hover:underline"
                    >
                      Resume draft
                    </button>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

function EssayWorkspace({ essay, chapter }: { essay: EssayPrompt; chapter: Chapter }) {
  const {
    state,
    saveDraftText,
    setDraftPracticed,
    setGuideRevealed,
    setRubricRating,
    clearDraft,
  } = useStudy();
  const draft = state.essayDrafts[essay.id];
  const [text, setText] = useState(draft?.text ?? '');
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');
  const timer = useRef<number | null>(null);
  const textRef = useRef(text);

  // Flush any pending keystrokes when leaving the prompt.
  useEffect(() => {
    const id = essay.id;
    return () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      saveDraftText(id, textRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [essay.id]);

  const onChange = (v: string) => {
    setText(v);
    textRef.current = v;
    setSaveState('saving');
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      saveDraftText(essay.id, v);
      setSaveState('saved');
    }, 600);
  };

  const words = text.trim().length === 0 ? 0 : text.trim().split(/\s+/).length;
  const revealed = draft?.guideRevealed ?? false;
  const practiced = draft?.practiced ?? false;

  return (
    <div className="space-y-4">
      <article className="rounded-xl border-2 border-pine-700 bg-card p-5 sm:p-6">
        <p className="inline-block rounded bg-gold-100 px-2 py-0.5 text-[12.5px] font-semibold text-gold-700">
          Practice essay prompt — not an actual or confirmed exam question
        </p>
        <h2 className="mt-2 max-w-[60ch] text-[22px]">{essay.question}</h2>
        <p className="mt-2 text-[14.5px] text-ink-soft">
          <span className="font-medium text-ink">Tests: </span>
          {essay.tests}
        </p>
        <p className="mt-1.5 text-[14px] text-ink-soft">
          <span className="font-medium text-ink">Key concepts: </span>
          {essay.keyConcepts.join(' · ') || '—'}
          {essay.thinkers.length > 0 && (
            <>
              {' '}
              <span className="font-medium text-ink">· Thinkers: </span>
              {essay.thinkers.join(' · ')}
            </>
          )}
        </p>
        <p className="mt-1 text-[13.5px]">
          <Link
            to={`/chapters/${chapter.id}`}
            className="font-medium text-pine-700 underline-offset-2 hover:underline"
          >
            {chapter.title}
          </Link>
        </p>
        <SourceRefs refs={essay.sourceReferences} />
      </article>

      <div className="rounded-xl border border-line bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <label htmlFor={`draft-${essay.id}`} className="font-display text-[19px]">
            Your answer
          </label>
          <p className="text-[13.5px] text-ink-soft" aria-live="polite" role="status">
            {words} {words === 1 ? 'word' : 'words'} ·{' '}
            {saveState === 'saving' ? (
              'Saving…'
            ) : (
              <>Saved{draft ? ` · edited ${new Date(draft.updatedAt).toLocaleString()}` : ''}</>
            )}
          </p>
        </div>
        <textarea
          id={`draft-${essay.id}`}
          value={text}
          onChange={(e) => onChange(e.target.value)}
          rows={12}
          placeholder="Write your answer here. Drafts save automatically in this browser."
          className="mt-2 w-full rounded-lg border border-line bg-paper px-4 py-3 text-[15.5px] leading-relaxed placeholder:text-ink-faint"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setDraftPracticed(essay.id, !practiced)}
            aria-pressed={practiced}
            className={`rounded-lg px-4 py-2 text-[14.5px] font-medium ${
              practiced ? 'bg-pine-700 text-white' : 'bg-pine-700/10 text-pine-800 hover:bg-pine-700/20'
            }`}
          >
            {practiced ? '✓ Marked as practiced' : 'Mark as practiced'}
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm('Clear this draft? This cannot be undone.')) {
                if (timer.current !== null) window.clearTimeout(timer.current);
                clearDraft(essay.id);
                setText('');
              }
            }}
            disabled={text.trim().length === 0 && !draft}
            className="rounded-lg border border-line px-4 py-2 text-[14.5px] font-medium text-ink-soft disabled:opacity-40 hover:border-clay-700 hover:text-clay-700"
          >
            Clear draft
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-line bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-[19px]">Answer guide</h3>
          <button
            type="button"
            onClick={() => setGuideRevealed(essay.id, !revealed)}
            aria-expanded={revealed}
            className="rounded-lg border border-line px-4 py-1.5 text-[14.5px] font-medium hover:border-pine-600 hover:text-pine-800"
          >
            {revealed ? 'Hide guide' : 'Reveal guide'}
          </button>
        </div>
        {revealed && (
          <div className="mt-3 space-y-4 text-[15px] leading-relaxed">
            <div>
              <Label>Suggested structure</Label>
              <ol className="mt-1.5 list-decimal space-y-1.5 pl-5">
                {essay.answerOutline.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>
            <div>
              <Label>What a strong answer demonstrates</Label>
              <ul className="mt-1.5 list-disc space-y-1.5 pl-5">
                {essay.answerGuide.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            </div>
            {essay.sampleStudyAnswer && essay.sampleStudyAnswer.length > 0 && (
              <div className="rounded-lg bg-pine-50 px-4 py-3">
                <Label>Sample study answer</Label>
                <div className="mt-1.5 space-y-2.5">
                  {essay.sampleStudyAnswer.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="rounded-xl border border-line bg-card p-5 sm:p-6">
        <h3 className="font-display text-[19px]">Assess your answer</h3>
        <p className="mt-1 text-[14px] text-ink-soft">
          Rate each dimension honestly after writing. There is no official professor rubric —
          this is a study aid.
        </p>
        <div className="mt-4 space-y-4">
          {DEFAULT_ESSAY_RUBRIC.map((dim) => {
            const current = draft?.rubric[dim.dimension] ?? null;
            return (
              <fieldset key={dim.dimension} className="rounded-lg border border-line p-4">
                <legend className="px-1.5 text-[15px] font-medium">{dim.dimension}</legend>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={dim.dimension}>
                  {(Object.keys(RATING_LABEL) as RubricRating[]).map((r) => {
                    const active = current === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setRubricRating(essay.id, dim.dimension, r)}
                        className={`rounded-full border px-3.5 py-1 text-[13.5px] font-medium ${
                          active
                            ? 'border-pine-700 bg-pine-700 text-white'
                            : 'border-line text-ink-soft hover:border-pine-600 hover:text-pine-800'
                        }`}
                      >
                        {RATING_LABEL[r]}
                      </button>
                    );
                  })}
                </div>
                {current && (
                  <p className="mt-2 text-[14px] text-ink-soft">
                    {current === 'strong'
                      ? dim.strong
                      : current === 'developing'
                        ? dim.developing
                        : dim.needsWork}
                  </p>
                )}
              </fieldset>
            );
          })}
        </div>
        {essay.rubricCriteria.length > 0 && (
          <div className="mt-4">
            <Label>Prompt-specific criteria</Label>
            <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[14.5px]">
              {essay.rubricCriteria.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

function McqRunner({
  chapterFilter,
  onChange,
}: {
  chapterFilter: string;
  onChange: (patch: Record<string, string | null>) => void;
}) {
  const { recordAttempt } = useStudy();
  const [round, setRound] = useState(0);
  const [picks, setPicks] = useState<Record<string, string>>({});

  const pool = useMemo(() => {
    const list: { mcq: MCQ; chapter: Chapter }[] = [];
    for (const c of chapters) {
      if (chapterFilter !== 'all' && c.id !== chapterFilter) continue;
      for (const m of c.mcqs) list.push({ mcq: m, chapter: c });
    }
    return list;
  }, [chapterFilter]);

  const questions = useMemo(
    () =>
      shuffle(pool).map(({ mcq, chapter }) => ({
        mcq,
        chapter,
        options: shuffle(mcq.options),
      })),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pool, round],
  );

  const answered = Object.keys(picks).length;
  const correct = questions.filter(
    (q) => picks[q.mcq.id] === q.mcq.correctOptionId,
  ).length;

  const pick = (mcqId: string, chapterId: string, correctOptionId: string, optionId: string) => {
    if (picks[mcqId]) return;
    setPicks((p) => ({ ...p, [mcqId]: optionId }));
    recordAttempt({
      mcqId,
      chapterId,
      pickedOptionId: optionId,
      correct: optionId === correctOptionId,
    });
  };

  const restart = (chapter: string) => {
    onChange({ chapter: chapter === 'all' ? null : chapter });
    setPicks({});
    setRound((r) => r + 1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="mcq-chapter" className="text-[13px] font-medium text-ink-soft">
            Chapter
          </label>
          <select
            id="mcq-chapter"
            value={chapterFilter}
            onChange={(e) => restart(e.target.value)}
            className="mt-1 block rounded-lg border border-line bg-card px-3 py-2 text-[14.5px]"
          >
            <option value="all">Mixed review — all chapters</option>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.shortTitle}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={() => {
            setPicks({});
            setRound((r) => r + 1);
          }}
          className="rounded-lg border border-line bg-card px-4 py-2 text-[14.5px] font-medium hover:border-pine-600 hover:text-pine-800"
        >
          Shuffle &amp; retry
        </button>
        <div className="min-w-52 flex-1">
          <ProgressBar value={answered} max={questions.length} label="Answered this round" />
        </div>
      </div>

      {questions.length === 0 ? (
        <EmptyState title="No quiz questions here yet." />
      ) : (
        <>
          <p className="text-[14px] text-ink-soft" aria-live="polite">
            {answered === 0
              ? `${questions.length} questions. Pick an answer to reveal the explanation.`
              : `${correct}/${answered} correct so far this round.`}
          </p>
          <ol className="space-y-3">
            {questions.map(({ mcq, chapter, options }, i) => {
              const picked = picks[mcq.id];
              const done = Boolean(picked);
              return (
                <li key={`${round}-${mcq.id}`} className="rounded-xl border border-line bg-card p-5">
                  <p className="text-[13px] text-ink-faint">
                    Question {i + 1} of {questions.length} · {chapter.shortTitle}
                  </p>
                  <p className="mt-1 text-[16px] font-medium">{mcq.question}</p>
                  <div className="mt-3 grid gap-2" role="radiogroup" aria-label={`Question ${i + 1}`}>
                    {options.map((o) => {
                      const isPicked = picked === o.id;
                      const isCorrect = mcq.correctOptionId === o.id;
                      let cls = 'border-line hover:border-pine-600';
                      if (done && isCorrect) cls = 'border-pine-700 bg-pine-50 font-medium';
                      else if (done && isPicked) cls = 'border-clay-700 bg-clay-100';
                      else if (done) cls = 'border-line opacity-70';
                      return (
                        <button
                          key={o.id}
                          type="button"
                          role="radio"
                          aria-checked={isPicked}
                          disabled={done}
                          onClick={() => pick(mcq.id, chapter.id, mcq.correctOptionId, o.id)}
                          className={`rounded-lg border px-4 py-2.5 text-left text-[15px] disabled:cursor-default ${cls}`}
                        >
                          {o.text}
                          {done && isCorrect && (
                            <span className="ml-2 text-[13px] font-semibold text-pine-700">
                              ✓ Correct
                            </span>
                          )}
                          {done && isPicked && !isCorrect && (
                            <span className="ml-2 text-[13px] font-semibold text-clay-700">
                              ✗ Your answer
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  {done && (
                    <div className="mt-3 space-y-2 rounded-lg bg-paper px-4 py-3 text-[14.5px]">
                      <p>
                        <span className="font-medium">Why: </span>
                        {mcq.explanation}
                      </p>
                      {Object.entries(mcq.distractorExplanations).map(([oid, why]) => (
                        <p key={oid} className="text-ink-soft">
                          <span className="font-medium text-ink">Not {options.find((o) => o.id === oid)?.text ?? 'this'}: </span>
                          {why}
                        </p>
                      ))}
                      <SourceRefs refs={mcq.sourceReferences} />
                      <p>
                        <Link
                          to={`/chapters/${chapter.id}`}
                          className="text-[13.5px] font-medium text-pine-700 underline-offset-2 hover:underline"
                        >
                          Re-read {chapter.shortTitle}
                        </Link>
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}

