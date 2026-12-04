import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import type { ReactNode } from 'react';
import { CHAPTER_ORDER } from '../types';

export type ChapterStatus = 'not-started' | 'in-progress' | 'reviewed';
export type ConceptMark = 'saved' | 'review' | 'understood';
export type RubricRating = 'needs-work' | 'developing' | 'strong';

export interface EssayDraft {
  text: string;
  updatedAt: number;
  practiced: boolean;
  guideRevealed: boolean;
  rubric: Record<string, RubricRating>;
}

export interface McqAttempt {
  mcqId: string;
  chapterId: string;
  pickedOptionId: string;
  correct: boolean;
  at: number;
}

export interface StudyState {
  version: 1;
  chapterStatus: Record<string, ChapterStatus>;
  chapterOrder: string[];
  lastChapterId: string | null;
  lastEssayId: string | null;
  conceptMarks: Record<string, ConceptMark>;
  essayDrafts: Record<string, EssayDraft>;
  mcqAttempts: McqAttempt[];
}

const STORAGE_KEY = 'socio101-study-v1';
const MAX_ATTEMPTS = 500;
const VALID_STATUS: ChapterStatus[] = ['not-started', 'in-progress', 'reviewed'];
const VALID_MARKS: ConceptMark[] = ['saved', 'review', 'understood'];
const VALID_RATINGS: RubricRating[] = ['needs-work', 'developing', 'strong'];

export function defaultState(): StudyState {
  return {
    version: 1,
    chapterStatus: {},
    chapterOrder: [...CHAPTER_ORDER],
    lastChapterId: null,
    lastEssayId: null,
    conceptMarks: {},
    essayDrafts: {},
    mcqAttempts: [],
  };
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

/** Merge untrusted parsed JSON onto defaults; never throws. */
export function sanitize(raw: unknown): StudyState {
  const out = defaultState();
  if (!isRecord(raw)) return out;
  if (isRecord(raw.chapterStatus)) {
    for (const [k, v] of Object.entries(raw.chapterStatus)) {
      if (VALID_STATUS.includes(v as ChapterStatus)) out.chapterStatus[k] = v as ChapterStatus;
    }
  }
  if (Array.isArray(raw.chapterOrder)) {
    const known = new Set(CHAPTER_ORDER);
    const seen = new Set<string>();
    const order: string[] = [];
    for (const id of raw.chapterOrder) {
      if (typeof id === 'string' && known.has(id) && !seen.has(id)) {
        seen.add(id);
        order.push(id);
      }
    }
    for (const id of CHAPTER_ORDER) if (!seen.has(id)) order.push(id);
    out.chapterOrder = order;
  }
  if (typeof raw.lastChapterId === 'string' && CHAPTER_ORDER.includes(raw.lastChapterId)) {
    out.lastChapterId = raw.lastChapterId;
  }
  if (typeof raw.lastEssayId === 'string') out.lastEssayId = raw.lastEssayId;
  if (isRecord(raw.conceptMarks)) {
    for (const [k, v] of Object.entries(raw.conceptMarks)) {
      if (VALID_MARKS.includes(v as ConceptMark)) out.conceptMarks[k] = v as ConceptMark;
    }
  }
  if (isRecord(raw.essayDrafts)) {
    for (const [k, v] of Object.entries(raw.essayDrafts)) {
      if (!isRecord(v) || typeof v.text !== 'string') continue;
      const rubric: Record<string, RubricRating> = {};
      if (isRecord(v.rubric)) {
        for (const [rk, rv] of Object.entries(v.rubric)) {
          if (VALID_RATINGS.includes(rv as RubricRating)) rubric[rk] = rv as RubricRating;
        }
      }
      out.essayDrafts[k] = {
        text: v.text.slice(0, 200000),
        updatedAt: typeof v.updatedAt === 'number' ? v.updatedAt : Date.now(),
        practiced: v.practiced === true,
        guideRevealed: v.guideRevealed === true,
        rubric,
      };
    }
  }
  if (Array.isArray(raw.mcqAttempts)) {
    const attempts: McqAttempt[] = [];
    for (const a of raw.mcqAttempts) {
      if (!isRecord(a)) continue;
      if (
        typeof a.mcqId === 'string' &&
        typeof a.chapterId === 'string' &&
        typeof a.pickedOptionId === 'string' &&
        typeof a.correct === 'boolean' &&
        typeof a.at === 'number'
      ) {
        attempts.push({
          mcqId: a.mcqId,
          chapterId: a.chapterId,
          pickedOptionId: a.pickedOptionId,
          correct: a.correct,
          at: a.at,
        });
      }
      if (attempts.length >= MAX_ATTEMPTS) break;
    }
    out.mcqAttempts = attempts;
  }
  return out;
}

function loadState(): StudyState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return sanitize(JSON.parse(raw));
  } catch {
    return defaultState();
  }
}

export interface StudyApi {
  state: StudyState;
  chapterStatusOf: (chapterId: string) => ChapterStatus;
  setChapterStatus: (chapterId: string, status: ChapterStatus) => void;
  visitChapter: (chapterId: string) => void;
  moveChapter: (chapterId: string, dir: -1 | 1) => void;
  setConceptMark: (entryId: string, mark: ConceptMark | null) => void;
  saveDraftText: (essayId: string, text: string) => void;
  setDraftPracticed: (essayId: string, practiced: boolean) => void;
  setGuideRevealed: (essayId: string, revealed: boolean) => void;
  setRubricRating: (essayId: string, dimension: string, rating: RubricRating) => void;
  clearDraft: (essayId: string) => void;
  recordAttempt: (attempt: Omit<McqAttempt, 'at'>) => void;
  resetAll: () => void;
  exportJson: () => string;
  importJson: (text: string) => string | null;
}

const StudyContext = createContext<StudyApi | null>(null);

function blankDraft(): EssayDraft {
  return { text: '', updatedAt: Date.now(), practiced: false, guideRevealed: false, rubric: {} };
}

export function StudyProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<StudyState>(loadState);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* Storage full or unavailable: the app keeps working in memory. */
    }
  }, [state]);

  const chapterStatusOf = useCallback(
    (chapterId: string): ChapterStatus => state.chapterStatus[chapterId] ?? 'not-started',
    [state.chapterStatus],
  );

  const setChapterStatus = useCallback((chapterId: string, status: ChapterStatus) => {
    setState((s) => ({ ...s, chapterStatus: { ...s.chapterStatus, [chapterId]: status } }));
  }, []);

  const visitChapter = useCallback((chapterId: string) => {
    setState((s) => ({
      ...s,
      lastChapterId: chapterId,
      chapterStatus:
        s.chapterStatus[chapterId] === 'reviewed' || s.chapterStatus[chapterId] === 'in-progress'
          ? s.chapterStatus
          : { ...s.chapterStatus, [chapterId]: 'in-progress' as ChapterStatus },
    }));
  }, []);

  const moveChapter = useCallback((chapterId: string, dir: -1 | 1) => {
    setState((s) => {
      const order = [...s.chapterOrder];
      const i = order.indexOf(chapterId);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= order.length) return s;
      [order[i], order[j]] = [order[j], order[i]];
      return { ...s, chapterOrder: order };
    });
  }, []);

  const setConceptMark = useCallback((entryId: string, mark: ConceptMark | null) => {
    setState((s) => {
      const conceptMarks = { ...s.conceptMarks };
      if (mark === null) delete conceptMarks[entryId];
      else conceptMarks[entryId] = mark;
      return { ...s, conceptMarks };
    });
  }, []);

  const patchDraft = useCallback((essayId: string, patch: Partial<EssayDraft>) => {
    setState((s) => ({
      ...s,
      lastEssayId: essayId,
      essayDrafts: {
        ...s.essayDrafts,
        [essayId]: { ...(s.essayDrafts[essayId] ?? blankDraft()), ...patch, updatedAt: Date.now() },
      },
    }));
  }, []);

  const saveDraftText = useCallback(
    (essayId: string, text: string) => patchDraft(essayId, { text: text.slice(0, 200000) }),
    [patchDraft],
  );
  const setDraftPracticed = useCallback(
    (essayId: string, practiced: boolean) => patchDraft(essayId, { practiced }),
    [patchDraft],
  );
  const setGuideRevealed = useCallback(
    (essayId: string, revealed: boolean) => patchDraft(essayId, { guideRevealed: revealed }),
    [patchDraft],
  );
  const setRubricRating = useCallback(
    (essayId: string, dimension: string, rating: RubricRating) =>
      setState((s) => {
        const prev = s.essayDrafts[essayId] ?? blankDraft();
        return {
          ...s,
          lastEssayId: essayId,
          essayDrafts: {
            ...s.essayDrafts,
            [essayId]: {
              ...prev,
              rubric: { ...prev.rubric, [dimension]: rating },
              updatedAt: Date.now(),
            },
          },
        };
      }),
    [],
  );

  const clearDraft = useCallback((essayId: string) => {
    setState((s) => {
      const essayDrafts = { ...s.essayDrafts };
      delete essayDrafts[essayId];
      return {
        ...s,
        essayDrafts,
        lastEssayId: s.lastEssayId === essayId ? null : s.lastEssayId,
      };
    });
  }, []);

  const recordAttempt = useCallback((attempt: Omit<McqAttempt, 'at'>) => {
    setState((s) => ({
      ...s,
      mcqAttempts: [{ ...attempt, at: Date.now() }, ...s.mcqAttempts].slice(0, MAX_ATTEMPTS),
    }));
  }, []);

  const resetAll = useCallback(() => setState(defaultState()), []);

  const exportJson = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const importJson = useCallback((text: string): string | null => {
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      return 'That file is not valid JSON.';
    }
    if (typeof parsed !== 'object' || parsed === null) return 'That file is not a study backup.';
    setState(sanitize(parsed));
    return null;
  }, []);

  const api = useMemo<StudyApi>(
    () => ({
      state,
      chapterStatusOf,
      setChapterStatus,
      visitChapter,
      moveChapter,
      setConceptMark,
      saveDraftText,
      setDraftPracticed,
      setGuideRevealed,
      setRubricRating,
      clearDraft,
      recordAttempt,
      resetAll,
      exportJson,
      importJson,
    }),
    [
      state,
      chapterStatusOf,
      setChapterStatus,
      visitChapter,
      moveChapter,
      setConceptMark,
      saveDraftText,
      setDraftPracticed,
      setGuideRevealed,
      setRubricRating,
      clearDraft,
      recordAttempt,
      resetAll,
      exportJson,
      importJson,
    ],
  );

  return <StudyContext.Provider value={api}>{children}</StudyContext.Provider>;
}

export function useStudy(): StudyApi {
  const api = useContext(StudyContext);
  if (!api) throw new Error('useStudy must be used inside <StudyProvider>');
  return api;
}

