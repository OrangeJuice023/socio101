/** Shared data model for the Sociology 101 reviewer.
 *  One file per chapter lives in src/data/chapters/<chapterId>.ts and must
 *  conform to these types exactly. See CHAPTER_SPEC.md for authoring rules.
 */

export interface SourceReference {
  /** Exact original filename, e.g. "Karl Marx and Conflict Theory.pptx" */
  sourceFile: string;
  /** 1-based slide numbers supporting this item */
  slideNumbers: number[];
}

export type ExampleKind = 'lecture' | 'illustrative';

export interface ContentExample {
  text: string;
  kind: ExampleKind;
}

export interface LectureSection {
  id: string;
  heading: string;
  /** Faithful lecture discussion; each string is one paragraph. */
  lectureDiscussion: string[];
  /** Plain-language translation answering: what it means, what it explains,
   *  why it matters in sociology. Each string is one paragraph. */
  plainLanguage: string[];
  examples: ContentExample[];
  sourceReferences: SourceReference[];
  /** Set when a point on the cited slides is unclear/image-based. Never blank-guess. */
  needsReview?: string;
}

export interface Concept {
  id: string;
  term: string;
  lectureDefinition: string;
  plainLanguageDefinition: string;
  whyItMatters: string;
  example?: ContentExample;
  /** Only when the slides support it (e.g. "often confused with X because..."). */
  commonConfusion?: string;
  sourceReferences: SourceReference[];
  needsReview?: string;
}

export interface Thinker {
  id: string;
  name: string;
  /** Contribution exactly as presented in this deck. */
  contribution: string;
  mainArgument: string;
  keyTerms: string[];
  sourceReferences: SourceReference[];
}

export interface Connection {
  id: string;
  title: string;
  /** Comparison/relationship points; each string is one paragraph or row. */
  points: string[];
  /** Ids of other chapters involved (empty when the connection is within-chapter). */
  relatedChapterIds: string[];
  sourceReferences: SourceReference[];
}

export interface Takeaway {
  text: string;
  sourceReferences: SourceReference[];
}

export interface RubricDimension {
  dimension: string;
  strong: string;
  developing: string;
  needsWork: string;
}

/** Shared default rubric shown for every essay prompt. */
export const DEFAULT_ESSAY_RUBRIC: RubricDimension[] = [
  {
    dimension: 'Accuracy of concepts and terminology',
    strong: 'Uses lecture terms correctly with faithful definitions.',
    developing: 'Mostly correct terms with minor imprecision.',
    needsWork: 'Misdefines terms or uses them interchangeably when the lecture distinguishes them.',
  },
  {
    dimension: 'Explanation and depth of understanding',
    strong: 'Explains mechanisms and reasoning, not just labels.',
    developing: 'Explains ideas partly; some claims lack support.',
    needsWork: 'Lists terms without explaining what they mean.',
  },
  {
    dimension: 'Relevance to the question',
    strong: 'Every paragraph answers the question asked.',
    developing: 'Mostly relevant with some drift.',
    needsWork: 'Answers a different question or stays generic.',
  },
  {
    dimension: 'Use of thinkers, theories, or evidence',
    strong: 'Attributes arguments to the right thinker with slide-grounded support.',
    developing: 'Mentions thinkers but links them loosely to the argument.',
    needsWork: 'Omits thinkers/theories the question requires.',
  },
  {
    dimension: 'Coherence and organization',
    strong: 'Clear central claim, logical flow, strong close.',
    developing: 'Understandable but uneven structure.',
    needsWork: 'Hard to follow; no clear claim.',
  },
  {
    dimension: 'Example or application',
    strong: 'Concrete example correctly tied to the concept.',
    developing: 'Example present but loosely connected.',
    needsWork: 'No example, or an example that misapplies the concept.',
  },
];

export interface EssayPrompt {
  id: string;
  question: string;
  /** What the question is testing (skills + knowledge). */
  tests: string;
  /** Concept terms (must match Concept.term entries in this chapter). */
  keyConcepts: string[];
  /** Thinker names (must match Thinker.name entries in this chapter, if any). */
  thinkers: string[];
  /** Suggested answer structure: ordered steps. */
  answerOutline: string[];
  /** Concise answer guide: what a strong answer must demonstrate. */
  answerGuide: string[];
  /** Full study answer only when the slides support one; otherwise omit. */
  sampleStudyAnswer?: string[];
  /** Prompt-specific rubric criteria, beyond DEFAULT_ESSAY_RUBRIC. */
  rubricCriteria: string[];
  sourceReferences: SourceReference[];
}

export interface MCQOption {
  id: string;
  text: string;
}

export interface MCQ {
  id: string;
  question: string;
  options: MCQOption[];
  correctOptionId: string;
  explanation: string;
  /** optionId -> why this distractor is wrong (at least for the tricky ones). */
  distractorExplanations: Record<string, string>;
  sourceReferences: SourceReference[];
}

export type ContentReviewStatus = 'draft' | 'needs-verification' | 'verified';

export interface Chapter {
  id: string;
  title: string;
  shortTitle: string;
  sourceFile: string;
  slideCount: number;
  /** Short orientation based on what the deck actually covers. */
  description: string;
  /** Only when supported by the slides. */
  centralQuestion?: string;
  sections: LectureSection[];
  concepts: Concept[];
  thinkers: Thinker[];
  connections: Connection[];
  takeaways: Takeaway[];
  /** Recall questions / explain-it-back checklist (separate from essay bank). */
  selfCheck: string[];
  essayPrompts: EssayPrompt[];
  mcqs: MCQ[];
  relatedChapterIds: string[];
  contentReviewStatus: ContentReviewStatus;
  /** Exact "presentation + slide" notes for anything unclear. */
  verificationNotes: string[];
}

/** Ordered chapter ids for default display; user-reorderable in the UI. */
export const CHAPTER_ORDER: string[] = [
  'metropolis-mental-life',
  'protestant-ethic',
  'marx-conflict-theory',
  'social-model-disability',
  'division-of-labour',
  'social-movements',
  'sociological-imagination',
  'patriarchy',
  'stratification',
  'sociological-research',
  'clothes-we-wear',
  'dramaturgy',
  'culture-socialization',
  'deviance-social-control',
  'production-of-space',
];
