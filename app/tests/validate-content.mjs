// Content validation for Sociology 101 chapter data.
// Run: node tests/validate-content.mjs   (Node 22.6+ type stripping, no build step)
// Fails (exit 1) on contract violations; prints warnings for soft issues.
import { CHAPTER_ORDER } from '../src/types.ts';

const EXPECTED_SLIDES = {
  'metropolis-mental-life': 16,
  'protestant-ethic': 18,
  'marx-conflict-theory': 30,
  'social-model-disability': 16,
  'division-of-labour': 20,
  'social-movements': 46,
  'sociological-imagination': 21,
  patriarchy: 23,
  stratification: 41,
  'sociological-research': 23,
  'clothes-we-wear': 21,
  dramaturgy: 38,
  'culture-socialization': 32,
  'deviance-social-control': 46,
  'production-of-space': 22,
};

const errors = [];
const warnings = [];
const err = (id, msg) => errors.push(`[${id}] ${msg}`);
const warn = (id, msg) => warnings.push(`[${id}] ${msg}`);

const PLACEHOLDER = /lorem ipsum|TODO|FIXME|\bplaceholder\b|XXX|undefined/i;

function checkRefs(ch, label, refs) {
  if (!Array.isArray(refs) || refs.length === 0) {
    err(ch.id, `${label}: missing sourceReferences`);
    return;
  }
  for (const r of refs) {
    if (r.sourceFile !== ch.sourceFile) {
      err(ch.id, `${label}: sourceFile "${r.sourceFile}" !== chapter "${ch.sourceFile}"`);
    }
    if (!Array.isArray(r.slideNumbers) || r.slideNumbers.length === 0) {
      err(ch.id, `${label}: empty slideNumbers`);
      continue;
    }
    for (const n of r.slideNumbers) {
      if (!Number.isInteger(n) || n < 1 || n > ch.slideCount) {
        err(ch.id, `${label}: slide ${n} out of range 1..${ch.slideCount}`);
      }
    }
  }
}

function scanStrings(ch, label, value) {
  if (typeof value === 'string') {
    if (PLACEHOLDER.test(value)) err(ch.id, `${label}: looks like placeholder/filler text`);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((v, i) => scanStrings(ch, `${label}[${i}]`, v));
    return;
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (k === 'sourceReferences') continue;
      scanStrings(ch, `${label}.${k}`, v);
    }
  }
}

async function loadChapter(id) {
  const mod = await import(`../src/data/chapters/${id}.ts`);
  return mod.default;
}

const chapters = [];
for (const id of CHAPTER_ORDER) {
  try {
    chapters.push(await loadChapter(id));
  } catch (e) {
    err(id, `failed to load: ${e.message}`);
  }
}

for (const ch of chapters) {
  if (!ch || typeof ch !== 'object') {
    err('?', 'chapter default export is not an object');
    continue;
  }
  const id = ch.id;
  if (EXPECTED_SLIDES[id] !== ch.slideCount) {
    err(id, `slideCount ${ch.slideCount} !== expected ${EXPECTED_SLIDES[id]}`);
  }
  for (const f of ['title', 'shortTitle', 'sourceFile', 'description']) {
    if (typeof ch[f] !== 'string' || ch[f].trim() === '') err(id, `missing ${f}`);
  }
  scanStrings(ch, 'chapter', ch);

  const terms = new Set((ch.concepts ?? []).map((c) => c.term));
  const names = new Set((ch.thinkers ?? []).map((t) => t.name));
  const seenQ = new Set();
  const dup = (kind, qid, text) => {
    const key = `${kind}:${text.trim().toLowerCase()}`;
    if (seenQ.has(key)) warn(id, `${qid}: duplicate ${kind} text in chapter`);
    seenQ.add(key);
  };

  for (const s of ch.sections ?? []) {
    if (!s.id?.startsWith(`${id}-s`)) err(id, `section id "${s.id}" breaks naming scheme`);
    checkRefs(ch, s.id, s.sourceReferences);
    if (!Array.isArray(s.lectureDiscussion) || s.lectureDiscussion.length === 0) {
      err(id, `${s.id}: empty lectureDiscussion`);
    }
    if (!Array.isArray(s.plainLanguage) || s.plainLanguage.length === 0) {
      err(id, `${s.id}: empty plainLanguage`);
    }
  }
  for (const c of ch.concepts ?? []) {
    if (!c.id?.startsWith(`${id}-c`)) err(id, `concept id "${c.id}" breaks naming scheme`);
    checkRefs(ch, c.id, c.sourceReferences);
    for (const f of ['term', 'lectureDefinition', 'plainLanguageDefinition', 'whyItMatters']) {
      if (typeof c[f] !== 'string' || c[f].trim() === '') err(id, `${c.id}: missing ${f}`);
    }
  }
  for (const t of ch.thinkers ?? []) {
    if (!t.id?.startsWith(`${id}-t`)) err(id, `thinker id "${t.id}" breaks naming scheme`);
    checkRefs(ch, t.id, t.sourceReferences);
  }
  for (const x of ch.connections ?? []) {
    if (!x.id?.startsWith(`${id}-x`)) err(id, `connection id "${x.id}" breaks naming scheme`);
    checkRefs(ch, x.id, x.sourceReferences);
    for (const rid of x.relatedChapterIds ?? []) {
      if (!CHAPTER_ORDER.includes(rid)) err(id, `${x.id}: unknown relatedChapterId "${rid}"`);
    }
  }
  for (const [i, t] of (ch.takeaways ?? []).entries()) checkRefs(ch, `takeaway#${i + 1}`, t.sourceReferences);

  for (const e of ch.essayPrompts ?? []) {
    if (!e.id?.startsWith(`${id}-e`)) err(id, `essay id "${e.id}" breaks naming scheme`);
    checkRefs(ch, e.id, e.sourceReferences);
    dup('essay', e.id, e.question);
    for (const kc of e.keyConcepts ?? []) {
      if (!terms.has(kc)) err(id, `${e.id}: keyConcept "${kc}" matches no Concept.term`);
    }
    for (const th of e.thinkers ?? []) {
      if (!names.has(th)) err(id, `${e.id}: thinker "${th}" matches no Thinker.name`);
    }
    if (!Array.isArray(e.answerOutline) || e.answerOutline.length === 0) {
      err(id, `${e.id}: empty answerOutline`);
    }
    if (!Array.isArray(e.answerGuide) || e.answerGuide.length === 0) {
      err(id, `${e.id}: empty answerGuide`);
    }
  }
  for (const m of ch.mcqs ?? []) {
    if (!m.id?.startsWith(`${id}-m`)) err(id, `mcq id "${m.id}" breaks naming scheme`);
    checkRefs(ch, m.id, m.sourceReferences);
    dup('mcq', m.id, m.question);
    const opts = m.options ?? [];
    if (opts.length !== 4) err(id, `${m.id}: has ${opts.length} options, need exactly 4`);
    const oids = new Set(opts.map((o) => o.id));
    if (oids.size !== opts.length) err(id, `${m.id}: duplicate option ids`);
    if (!oids.has(m.correctOptionId)) {
      err(id, `${m.id}: correctOptionId "${m.correctOptionId}" matches no option`);
    }
    for (const k of Object.keys(m.distractorExplanations ?? {})) {
      if (!oids.has(k)) err(id, `${m.id}: distractorExplanation for unknown option "${k}"`);
      if (k === m.correctOptionId) err(id, `${m.id}: distractorExplanation on the correct option`);
    }
    if (typeof m.explanation !== 'string' || m.explanation.trim() === '') {
      err(id, `${m.id}: missing explanation`);
    }
  }

  // Review-status honesty.
  if ((ch.verificationNotes ?? []).length > 0 && ch.contentReviewStatus === 'verified') {
    err(id, 'status is verified but verificationNotes is non-empty');
  }
  if (!['draft', 'needs-verification', 'verified'].includes(ch.contentReviewStatus)) {
    err(id, `bad contentReviewStatus "${ch.contentReviewStatus}"`);
  }

  // Soft quantity signals (warnings only).
  const n = (a) => (a ?? []).length;
  if (n(ch.sections) < 3) warn(id, `only ${n(ch.sections)} sections`);
  if (n(ch.concepts) < 4) warn(id, `only ${n(ch.concepts)} concepts`);
  if (n(ch.essayPrompts) < 3) warn(id, `only ${n(ch.essayPrompts)} essay prompts`);
  if (n(ch.mcqs) < 5) warn(id, `only ${n(ch.mcqs)} mcqs`);
  if (n(ch.selfCheck) < 3) warn(id, `only ${n(ch.selfCheck)} self-check questions`);
}

for (const w of warnings) console.log(`WARN ${w}`);
for (const e of errors) console.log(`ERROR ${e}`);
const counts = chapters.map(
  (c) => `${c.id}: s${c.sections?.length ?? 0}/c${c.concepts?.length ?? 0}/t${c.thinkers?.length ?? 0}/e${c.essayPrompts?.length ?? 0}/m${c.mcqs?.length ?? 0}/${c.contentReviewStatus}`,
);
console.log(`\nchecked ${chapters.length}/${CHAPTER_ORDER.length} chapters`);
console.log(counts.join('\n'));
console.log(`\n${errors.length} errors, ${warnings.length} warnings`);
process.exit(errors.length > 0 ? 1 : 0);
