# Chapter Content Authoring Spec (for content agents)

You are authoring TypeScript chapter data for a Sociology 101 reviewer website.
Each assigned chapter becomes ONE file: `app/src/data/chapters/<chapterId>.ts`.

## Files you must read first

1. `app/src/types.ts` — the exact data model. Your file must conform to it.
2. `app/src/data/chapters/_template.ts` — the exact file shape to copy.
3. Your assigned extract(s) in `source/lecture-extracts/*.md` — read EVERY
   assigned extract file IN FULL (advance offset while "(more lines below)"
   appears). The extracts contain slide text in slide order plus speaker notes.
   They are your ONLY source of lecture content.

## Hard academic rules

- Every substantive claim must come from the assigned extract. Preserve the
  lecturer's terminology, definitions, distinctions, examples, and attributions.
- NEVER invent a definition, quotation, author, theory, historical claim,
  example, slide reference, or exam fact. Do not present plausible guesses as
  lecture facts.
- Quotation marks ONLY for wording actually visible in the extract.
- `lecture` examples = examples that appear in the slides. `illustrative`
  examples = ones you create; keep them everyday/Philippine-campus-relevant and
  never imply they came from the slides.
- If a slide is image-only/unclear in the extract, do NOT guess its content:
  set `needsReview` / `verificationNotes` with the exact file + slide number,
  e.g. `"SOCIAL MOVEMENTS AND COLLECTIVES.pptx slide 16: image-only, content unverified"`.
- `contentReviewStatus`: use `'verified'` only when every slide's text was
  reviewed; `'needs-verification'` when any slide was image-only/unclear
  (list each in `verificationNotes`); never leave `verificationNotes`
  non-empty with status `'verified'`.
- Every sections/concepts/thinkers/connections/takeaways/essayPrompts/mcqs item
  MUST carry at least one SourceReference with the EXACT sourceFile string
  (copy from the chapter table below) and real 1-based slideNumbers from the
  extract. Slide numbers must be within the deck's slide count.
- `centralQuestion` only when the slides support one; else omit.
- `relatedChapterIds` only when a genuine link exists; use ids from the table.
- Concept `id`s: `<chapterId>-c<N>`; section ids `<chapterId>-s<N>`; thinker
  ids `<chapterId>-t<N>`; connection ids `<chapterId>-x<N>`; essay ids
  `<chapterId>-e<N>`; mcq ids `<chapterId>-m<N>`; option ids `<mcqId>-o<a..d>`.
- Essay `keyConcepts` must exactly match this chapter's Concept.term values;
  `thinkers` must exactly match this chapter's Thinker.name values.
- MCQ: exactly 4 options, `correctOptionId` must equal one option id.
- No lorem ipsum, no filler, no duplicated questions. No emojis.
- TypeScript: `import type { Chapter } from '../../types';` then
  `const chapter: Chapter = {...}; export default chapter;`
  Use plain ASCII quotes/apostrophes carefully (escape as needed); file must
  compile under `tsc --noEmit`.

## Quantity targets (quality first; do not pad)

- sections: cover the deck's full arc (typically 4-8 sections).
- concepts: every important term (typically 6-14).
- thinkers: every thinker/theory actually discussed (omit none, add none).
- connections: only lecture-supported comparisons (typically 1-3; may be fewer).
- takeaways: 4-8, each traceable to slides.
- selfCheck: 4-6 recall questions.
- essayPrompts: 3-5 per chapter with outline + guide + rubric criteria;
  include `sampleStudyAnswer` for at least 1-2 prompts where slides support it.
- mcqs: 5-8 per chapter with explanations + distractor explanations.

## Chapter table (exact strings)

| chapterId | title | shortTitle | sourceFile | slides | extract |
|---|---|---|---|---|---|
| metropolis-mental-life | The Metropolis and Mental Life | Metropolis & Mental Life | The city and its strangers.pptx | 16 | the-city-and-its-strangers.md |
| protestant-ethic | The Protestant Ethic and the Spirit of Capitalism | Protestant Ethic | Weber and the Protestant Ethic.pptx | 18 | weber-and-the-protestant-ethic.md |
| marx-conflict-theory | Karl Marx and Conflict Theory | Marx & Conflict Theory | Karl Marx and Conflict Theory.pptx | 30 | karl-marx-and-conflict-theory.md |
| social-model-disability | The Social Model of Disability | Social Model of Disability | social model of disability.pptx | 16 | social-model-of-disability.md |
| division-of-labour | The Division of Labour in Society | Division of Labour | DURKHEIM (DIVISION OF LABOUR IN SOCIETY).pptx | 20 | durkheim-division-of-labour-in-society.md |
| social-movements | Collective Behavior and Social Movements | Social Movements | SOCIAL MOVEMENTS AND COLLECTIVES.pptx | 46 | social-movements-and-collectives.md |
| sociological-imagination | Sociological Imagination and Consciousness | Sociological Imagination | SOCIOLOGICAL IMAGINATION.pptx | 21 | sociological-imagination.md |
| patriarchy | Patriarchy | Patriarchy | Patriarchy.pptx | 23 | patriarchy.md |
| stratification | Social Stratification and Forms of Capital | Stratification & Capital | STRATIFICATION.pptx | 41 | stratification.md |
| sociological-research | Sociological Research | Sociological Research | Sociology Research.pptx | 23 | sociology-research.md |
| clothes-we-wear | The Clothes We Wear | Clothes We Wear | The Clothes We Wear.pptx | 21 | the-clothes-we-wear.md |
| dramaturgy | Dramaturgy | Dramaturgy | Goffman Dramaturgy.pptx | 38 | goffman-dramaturgy.md |
| culture-socialization | Culture and Socialization | Culture & Socialization | Culture and Socialization.pptx | 32 | culture-and-socialization.md |
| deviance-social-control | Deviance and Social Control | Deviance & Control | SOCIAL CONTROL AND FOCAULT .pptx | 46 | social-control-and-focault.md |
| production-of-space | The Production of Space and the Right to the City | Space & the City | SPACE AND CITY LIFE.pptx | 22 | space-and-city-life.md |

NOTE: `SOCIAL CONTROL AND FOCAULT .pptx` contains a space before ".pptx" — copy exactly.
