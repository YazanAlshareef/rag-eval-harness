# rag-eval-harness

A small tool that scores the RAG app in [handbook-rag-chatbot](https://github.com/YazanAlshareef/handbook-rag-chatbot) on its 40 test questions and compares two settings of it.

I wanted to know whether a change to the app made answers better or only felt better. This gives me numbers I can re-run, with the sample size and the weak spots written next to them.

**Status: not run with live key.** The numbers below come from the offline fixture, a word-matching stand-in that is not Gemini. They show the harness works. They say nothing about how Gemini performs. The live path is written but I have never called it.

![Fixture results, top-k 2 vs top-k 4](chart.png)

The chart is `chart.png`, drawn by `npm run replay` from the saved fixture outputs. The full table, per-question misses and caveats are in [REPORT.md](REPORT.md).

## At a glance

![How rag-eval-harness fits together (animated)](docs/assets/hero.svg)

![Fixture results. Same data as `chart.png`, with counts and the sign-test note.](docs/assets/results.svg)

*Fixture results. Same data as `chart.png`, with counts and the sign-test note. FIXTURE numbers, not Gemini. Both images are SVG; PNG copies are in `docs/assets/`.*

## Quick start

```bash
git clone https://github.com/YazanAlshareef/rag-eval-harness && cd rag-eval-harness
npm install
npm test           # 20 tests: scoring, retry and resume logic
npm run typecheck  # tsc in strict mode (tsx runs the code without type checks)
npm run replay     # re-scores the saved outputs, rewrites results.json, chart.png, REPORT.md
```

Replay needs Node 22.13 or newer and nothing else: no key, no app, no network. The live run needs the app checked out next to this repo (`../handbook-rag-chatbot`, or set `RAG_APP_DIR`).

## How it fits together

```mermaid
flowchart LR
  Q[data/questions.jsonl<br/>40 questions] --> R[run.ts]
  A[adapter.ts<br/>fixture or Gemini] --> R
  R --> C[cache/provider/config.json<br/>raw answers]
  C --> P[report.ts<br/>scores with score.ts]
  P --> O[results.json<br/>chart.png<br/>REPORT.md]
```

`run.ts` is the only step that talks to a model. `report.ts` works from the cache alone, so re-scoring is free.

## Diagrams

- [Components](docs/diagrams/components.md): files, data flow, and the outside app and Gemini
- [Live run sequence](docs/diagrams/live-run.md): `npm run run`, per config and per question
- [Replay sequence](docs/diagrams/replay.md): `npm run replay`, cache to report and chart

## What it measures

Each configuration answers all 40 questions: 30 that the handbook can answer and 10 that it cannot, where the right reply is a refusal.

| Metric | Meaning |
|---|---|
| Retrieval hit rate | The expected document and section is among the top-k retrieved passages |
| Answer correct, rubric | Every number in the question's key fact appears in the answer. Only possible when the key fact has a number |
| Answer correct, LLM judge | A Gemini call grades the answer against the key fact. Live runs only |
| Citation accuracy | The answer's `[n]` markers are valid and one points at the expected section |
| Refusal accuracy | Unanswerable questions get the refusal sentence |
| Latency and cost | Median and p95 per question. Cost is characters / 4 as a token estimate, times the published price |

Rates carry 95% Wilson confidence intervals because 40 questions is a small sample. When I compare the two configs I count the questions where they differ and run a sign test on those, since both configs see the same questions.

## The two configurations

They live in `configs.json`.

- **Fixture, committed:** top-k 2 against top-k 4, same offline stand-in model. Changing top-k needs no re-indexing, so it runs anywhere.
- **Live, not run:** `gemini-2.5-flash` against `gemini-2.5-flash-lite`, both top-k 4.

Google's docs (read through Context7) say the two 2.5 models have no shutdown date, but access is limited for users who did not already use them, and Google suggests newer Flash models for new projects. If your key cannot call them, change the model names in `configs.json`. The docs describe rate limits as requests per minute, tokens per minute and requests per day, with exact values per project. I did not record any, and I have not hit one.

## Live run with Gemini

1. In the app, put `GEMINI_API_KEY` in its `.env.local` and run `npm run ingest` to build `data/index.gemini.json`.
2. Here, copy `.env.example` to `.env.local` and set `LLM_PROVIDER=gemini` and `GEMINI_API_KEY`. The key stays in that git-ignored file.
3. Run `npm run eval`. Live outputs go to `cache/gemini/`, and the report adds a live section and `chart-gemini.png`.
4. Read 10 judged answers by hand and record them in `data/spot_check.json`.

## What broke

- A shell command that wrote several files at once died on an unbalanced quote and left only some of them. I rewrote the files one at a time.
- The app's `ask()` has a fixed top-k of 4, so it cannot test top-k 2. The harness reuses the app's embedder, store and answer code and repeats the few lines of `ask()` with top-k as a parameter. At top-k 4 it reproduces the app's own fixture numbers (answered 27, source in top-4 22, cited 20, refused 7), and a test checks that.

## Limits

- 40 questions, one run per config. Differences under about 15 points are noise.
- Fixture results are not Gemini results. Fixture latency is the speed of local code.
- The rubric only sees numbers. The judge is uncalibrated. Citation accuracy does not check that the cited text supports the claim.
- Cost uses estimated tokens and prices I read from Google's pricing page on 2026-11-10.
- `src/adapter.ts` repeats the app's `ask()` logic, so it needs updating when the app changes.
- I used the app's questions to tune the fixture threshold, so fixture scores are optimistic.
- Nothing here ran against a live Gemini model, the judge call included. `run.ts` retries 429 and 5xx errors and saves after every question (a re-run resumes, `--fresh` starts over), but the retry path has never met a real rate limit.
- CI runs `npm run typecheck`, `npm test` and the offline replay and checks that `results.json` and `REPORT.md` match the cache. It never touches Gemini.

## License

MIT
