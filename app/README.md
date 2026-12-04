# Sociology 101 Reviewer

A chapter-based study website for Sociology 101: lecture-grounded notes with
slide references, plain-language explanations, an essay-first reviewer with
answer guides and self-assessment rubrics, concept quizzes, a searchable
glossary, and local study progress with JSON backup/restore.

Built with React 19 + TypeScript + Vite + Tailwind CSS v4 + React Router.
No backend, no API keys, no tracking — all study state lives in the browser.

## Project layout

```text
D:\Documents\socio101-reviewer\
├── app\                    # the Vite + React application (run commands here)
│   ├── src\
│   │   ├── data\chapters\  # one TypeScript module per chapter (15) + index.ts
│   │   ├── pages\          # Home, Chapters, ChapterPage, Reviewer, Concepts, Progress
│   │   ├── components\     # layout, search, notes/concept/quiz cards
│   │   ├── lib\            # study store (localStorage) + site search
│   │   └── types.ts        # shared data model
│   ├── tests\
│   │   └── validate-content.mjs  # chapter-data honesty gate (no build step)
│   ├── CHAPTER_SPEC.md     # content-authoring contract the chapters follow
│   └── dist\               # production build output (generated)
└── source\                 # lecture extracts + manifest (NOT part of the web app)
    ├── lecture-extracts\   # one Markdown extraction per .pptx, in slide order
    ├── manifest.json
    └── extract_pptx.py     # extractor used to build lecture-extracts\
```

## Run it (PowerShell)

```powershell
cd D:\Documents\socio101-reviewer\app
npm install     # once
npm run dev     # start the dev server
```

Then open the printed URL (usually http://localhost:5173/).

Other commands:

```powershell
npm run build   # typecheck + production build into dist\
npm run preview # serve the production build locally
npm run lint    # oxlint
node tests/validate-content.mjs  # validate all 15 chapters (refs, answers, honesty)
```

## Content coverage

15 chapters / 413 slides. Every note, concept, thinker, essay prompt, and quiz
question carries its source `.pptx` filename and slide number(s). Chapters
whose decks contain image-only slides are marked `needs-verification` in the
app, with the exact slides listed — 5 chapters are fully verified, 10 carry
image-only-slide notes (see the chapter header in the app for the exact list).

## Study data

Progress, marks, drafts, and quiz attempts persist in `localStorage` under the
versioned key `socio101-study-v1`. Use Progress → Export backup (JSON) to move
between browsers; importing validates the file and asks for confirmation
before replacing anything. Reset clears everything after a confirmation step.

## GitHub

Intended remote: `https://github.com/OrangeJuice023/socio101` (currently
public and empty). Because it is public, lecture notes were deliberately NOT
pushed. To publish, from `D:\Documents\socio101-reviewer`:

```powershell
git init
git add app CHAPTER_SPEC.md README.md .gitignore
git commit -m "Sociology 101 reviewer"
git branch -M main
git remote add origin https://github.com/OrangeJuice023/socio101.git
git push -u origin main
```

Keep `source\` lecture assets and `node_modules\`/`dist\` out of the public
repo (see `.gitignore`). Do not commit secrets.
