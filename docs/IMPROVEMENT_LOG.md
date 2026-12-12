# Improvement log

## 2026-11-15, cycle 1

Baseline: 11 tests pass. There is no tsconfig, type checker or linter, so type and lint status could not be checked.

### Done this cycle (branches awaiting review, not merged)

| Item | Branch | Result |
|---|---|---|
| Rubric no longer matches 12 inside 12.5 (fa2f67d). Behaviour change: only for answers that contain decimals. | fix/rubric-decimal | 11/11 tests, replay outputs unchanged |
| Time only the successful attempt for latency (e279f52). Behaviour change: future live runs only, retry waits no longer count as latency. | fix/latency-retry | 11/11 tests, replay outputs unchanged |
| Count labels and system prompt on the refused-after-answer path (41d265e). Behaviour change: cost estimate only, for questions the model refused. | fix/refusal-tokens | 11/11 tests, replay outputs unchanged |

Each branch was reviewed on its own against main (7ae925c).

### Not verified

- The latency path was not exercised offline, because it only runs on live calls.
- The refusal-token path was not exercised offline for the same reason.
- No live model calls were made.
- Type and lint status.

### Backlog, top 5 not yet done

1. One unparseable judge verdict turns the whole judge row into "not run" (src/adapter.ts:109, src/score.ts:99, src/report.ts:64). Effort M, risk medium.
2. Network errors without a status are never retried (src/retry.ts:11-12). The header comment may describe this on purpose, so decide and document. Effort S, risk medium.
3. Resume ignores edits to the question set (src/run.ts:36-42). Effort S to M, risk medium.
4. report.ts reads every file in cache/ instead of the configs in configs.json (src/report.ts:28, 38, 76). Effort S, risk low.
5. Wording about how the project was built appears in README.md:74-76, WALKTHROUGH.md:114, src/report.ts:118-145, REPORT.md:39, 41, 67, 69 and data/spot_check.json. Held for an owner decision on the replacement text. REPORT.md is generated, so it must be regenerated and committed or CI fails. Effort M, risk low.

### Lessons

- The rubric fix was checked against the committed fixture first. The rubric count stays at 13 for both configs, so results.json and REPORT.md do not change.
- Text that appears in a generated file has to be fixed in the generator and the file regenerated.
- Replay outputs unchanged does not cover the live paths. Two of the three fixes sit on those paths and are untested offline.

### Diagrams

Diagrams live on the docs/diagrams branch, in docs/diagrams/ (components.md, live-run.md, replay.md).

### Status

All branches are local and await the owner's approval. Nothing is pushed or merged.

## 2026-12-12, status update

The three cycle 1 fixes above (rubric decimals, latency per attempt, refusal tokens) are on main.

| Backlog item | Status |
|---|---|
| 1. One bad judge verdict hid the judge row | Done in #3: the rate counts judged questions and says how many were not judged |
| 2. Network errors without a status not retried | Done in #7: ECONNRESET and similar codes on the cause chain, and timeouts, are retried |
| 3. Resume ignored edits to the question set | Done in #6: only answers whose question hash is unchanged are reused |
| 4. report.ts read every file in cache/ | Done in #4: only configs in configs.json, with a warning for stray or missing files |
| 5. Wording about how the project was built | Open: waits for the owner's replacement text |

Also fixed since cycle 1: the live run opened the app's old SQLite index after the app moved to a JSON index (#5).
