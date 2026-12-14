# Walkthrough: every file in plain English

Two steps. `run` asks the app every question and saves the raw answers in `cache/`. `report` (the `replay` script) reads `cache/`, scores it with `score.ts` and writes the report. Because they are separate, I can re-score as often as I like without a key.

## Code

- `src/adapter.ts` is the only file that talks to the app or to Gemini. `LLM_PROVIDER` picks `fixture` (offline) or `gemini`. `openPipeline` loads the app's own embedder, vector store and answer function, and returns a function from a question and a top-k to the retrieved passages, the answer, whether it refused, and estimated tokens. `openJudge` calls Gemini to grade an answer as correct or not, and returns nothing in fixture mode. I keep everything provider-specific here so that swapping or dropping a provider touches one file.
- `src/run.ts` loops over configs and questions, times each call, runs the judge on answered questions and rewrites `cache/<provider>/<config>.json` after every question. It retries 429 and 5xx errors. It resumes from the saved file when the settings match (`--fresh` starts over), and it records the app's git commit and the run time.
- `src/score.ts` has pure functions with no I/O: `hit` (retrieval), `citationOk`, `rubric` (numbers in the key fact must appear in the answer), `cost`, `wilson` (confidence interval) and `metrics`, which combines them, plus `paired` and `signTest` for comparing two configs. It is the file I most need to be able to explain, and it has tests.
- `src/report.ts` reads `cache/` and `configs.json`, calls `metrics`, and writes `results.json`, the chart PNGs and `REPORT.md`. The "what the numbers say" lines compare the two configs question by question: how many only one config got right, plus a sign test. It says "cannot separate them" when the sample is too small. If a provider has no cache it writes "not run with live key".
- `src/retry.ts` holds `withRetry`: retry on 429 and 5xx with a growing wait, throw at once on other errors.
- `src/chart.ts` draws grouped bars as SVG text and turns it into a PNG with `sharp`.
- `tests/score.test.ts`, `tests/retry.test.ts` and `tests/resume.test.ts` have 20 tests. They cover retrieval hit, citation (wrong source, invented marker), rubric (missing number, no number), metrics (refusal rate, hit rate, cost), the Wilson interval, the paired comparison (including a cache with missing questions), the sign test, the judge rate, the misses list, the retry rules, which cached answers a resumed run keeps, and one check that the saved top-k 4 fixture output scores to the app's own numbers (27 answered, 22 with the source in the top 4, 20 cited, 7 refused).

## Data and config

- `data/questions.jsonl` is a copy of the app's 40 questions. Each has an id, a type, the question, whether to answer or refuse, the expected document and section, and a key fact.
- `data/spot_check.json` holds 10 answers read by hand, each with a verdict and a note. They are on fixture output and not yet checked by hand by me. I need to redo them, and again on live output.
- `configs.json` has the two configs per provider (top-k and model) and the price table with its source.
- `cache/fixture/topk2.json` and `cache/fixture/topk4.json` are the saved raw outputs of the fixture run. This is fixture data, not Gemini. `cache/gemini/` does not exist yet.
- `results.json`, `chart.png` and `REPORT.md` are generated. I do not edit them by hand. `npm run replay` rewrites them.

## Project files

- `package.json` and `package-lock.json` define the scripts (`replay`, `run`, `eval`, `test`, `typecheck`) and two dependencies: `@google/genai` for Gemini and `sharp` for SVG to PNG.
- `.github/workflows/ci.yml` runs `npm ci`, `npm run typecheck`, `npm test` and `npm run replay` on GitHub, then checks that `results.json` and `REPORT.md` did not change. It uses no secrets and never calls Gemini.
- `tsconfig.json` is only for `npm run typecheck` (strict, no output files); `tsx` still runs the code.
- `.env.example` lists the variable names. The real key goes in `.env.local`, which git ignores.
- `.gitignore`, `LICENSE` (MIT) and `README.md` round it out.
