import { chapters } from '../data/chapters/index';

export type SearchKind = 'chapter' | 'section' | 'concept' | 'thinker' | 'essay' | 'mcq';

export interface SearchHit {
  kind: SearchKind;
  chapterId: string;
  chapterTitle: string;
  title: string;
  snippet: string;
  href: string;
}

interface Entry extends SearchHit {
  hayTitle: string;
  hayText: string;
}

function trunc(s: string, n = 140): string {
  return s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s;
}

let cache: Entry[] | null = null;

function buildIndex(): Entry[] {
  if (cache) return cache;
  const entries: Entry[] = [];
  for (const ch of chapters) {
    entries.push({
      kind: 'chapter',
      chapterId: ch.id,
      chapterTitle: ch.shortTitle,
      title: ch.title,
      snippet: trunc(ch.description),
      href: `#/chapters/${ch.id}`,
      hayTitle: ch.title.toLowerCase(),
      hayText: ch.description.toLowerCase(),
    });
    for (const s of ch.sections) {
      entries.push({
        kind: 'section',
        chapterId: ch.id,
        chapterTitle: ch.shortTitle,
        title: s.heading,
        snippet: trunc(s.lectureDiscussion[0] ?? ''),
        href: `#/chapters/${ch.id}?tab=lecture`,
        hayTitle: s.heading.toLowerCase(),
        hayText: [...s.lectureDiscussion, ...s.plainLanguage].join(' ').toLowerCase(),
      });
    }
    for (const c of ch.concepts) {
      entries.push({
        kind: 'concept',
        chapterId: ch.id,
        chapterTitle: ch.shortTitle,
        title: c.term,
        snippet: trunc(c.lectureDefinition),
        href: `#/chapters/${ch.id}?tab=concepts`,
        hayTitle: c.term.toLowerCase(),
        hayText: `${c.lectureDefinition} ${c.plainLanguageDefinition} ${c.whyItMatters}`.toLowerCase(),
      });
    }
    for (const t of ch.thinkers) {
      entries.push({
        kind: 'thinker',
        chapterId: ch.id,
        chapterTitle: ch.shortTitle,
        title: t.name,
        snippet: trunc(t.contribution),
        href: `#/chapters/${ch.id}?tab=thinkers`,
        hayTitle: t.name.toLowerCase(),
        hayText: `${t.contribution} ${t.mainArgument} ${t.keyTerms.join(' ')}`.toLowerCase(),
      });
    }
    for (const e of ch.essayPrompts) {
      entries.push({
        kind: 'essay',
        chapterId: ch.id,
        chapterTitle: ch.shortTitle,
        title: trunc(e.question, 90),
        snippet: trunc(e.tests),
        href: `#/reviewer?mode=essays&essay=${e.id}`,
        hayTitle: e.question.toLowerCase(),
        hayText: `${e.tests} ${e.keyConcepts.join(' ')} ${e.thinkers.join(' ')}`.toLowerCase(),
      });
    }
    for (const m of ch.mcqs) {
      entries.push({
        kind: 'mcq',
        chapterId: ch.id,
        chapterTitle: ch.shortTitle,
        title: trunc(m.question, 90),
        snippet: trunc(m.explanation),
        href: `#/reviewer?mode=mcq&chapter=${ch.id}`,
        hayTitle: m.question.toLowerCase(),
        hayText: `${m.explanation} ${m.options.map((o) => o.text).join(' ')}`.toLowerCase(),
      });
    }
  }
  cache = entries;
  return entries;
}

export function searchSite(query: string, limit = 12): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  const scored: { e: Entry; score: number }[] = [];
  for (const e of buildIndex()) {
    let score = 0;
    if (e.hayTitle.startsWith(q)) score = 3;
    else if (e.hayTitle.includes(q)) score = 2;
    else if (e.hayText.includes(q)) score = 1;
    if (score > 0) scored.push({ e, score });
  }
  scored.sort((a, b) => b.score - a.score || a.e.title.localeCompare(b.e.title));
  return scored.slice(0, limit).map(({ e }) => ({
    kind: e.kind,
    chapterId: e.chapterId,
    chapterTitle: e.chapterTitle,
    title: e.title,
    snippet: e.snippet,
    href: e.href,
  }));
}

export const KIND_LABEL: Record<SearchKind, string> = {
  chapter: 'Chapter',
  section: 'Notes',
  concept: 'Concept',
  thinker: 'Thinker',
  essay: 'Essay',
  mcq: 'Quiz',
};
