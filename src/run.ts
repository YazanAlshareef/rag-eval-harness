// npm run run                 -> uses LLM_PROVIDER (default fixture)
// npm run run -- --fresh      -> ignore saved progress and start over
// Runs every question through every config and saves raw outputs to cache/<provider>/<config>.json
// after EACH question, so a crash or rate limit loses at most one question. Re-running resumes.
// report.ts scores those files later, offline.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { appDir, openJudge, openPipeline, providerName } from "./adapter.ts";
import { keepOnResume, questionHashes } from "./resume.ts";
import { withRetry } from "./retry.ts";
import type { Question, Rec } from "./score.ts";

const name = providerName();
const fresh = process.argv.includes("--fresh");
const cfg = JSON.parse(fs.readFileSync("configs.json", "utf8"))[name];
const qs: Question[] = fs.readFileSync("data/questions.jsonl", "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
const judge = openJudge(name);

let commit = "unknown";
try {
  commit = execFileSync("git", ["-C", appDir(), "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
} catch {
  /* app is not a git checkout */
}

fs.mkdirSync(path.join("cache", name), { recursive: true });
for (const c of cfg.configs as { name: string; topK: number; chatModel?: string }[]) {
  const file = path.join("cache", name, `${c.name}.json`);
  const save = (records: Rec[]) => {
    const meta = { provider: name, config: c, ranAt: new Date().toISOString(), appCommit: commit, questionsFile: "data/questions.jsonl", questionHashes: questionHashes(qs) };
    fs.writeFileSync(file + ".tmp", JSON.stringify({ meta, records }, null, 1) + "\n");
    fs.renameSync(file + ".tmp", file); // never leave a half-written cache file
  };

  let records: Rec[] = [];
  if (!fresh && fs.existsSync(file)) {
    const old = JSON.parse(fs.readFileSync(file, "utf8"));
    // only resume when the settings are identical, otherwise the old answers belong to another config
    if (JSON.stringify(old.meta.config) === JSON.stringify(c) && old.meta.appCommit === commit) {
      // drop answers to questions that were edited or removed since they were saved
      records = keepOnResume(old.records, old.meta.questionHashes, qs);
      if (records.length < old.records.length)
        console.log(`${name}/${c.name}: ${old.records.length - records.length} saved answers dropped (question edited, removed, or no question hashes saved)`);
    }
  }
  const done = new Set(records.map((r) => r.id));
  const todo = qs.filter((q) => !done.has(q.id));
  if (!todo.length) {
    console.log(`${name}/${c.name}: already complete (${records.length}), skipped. Use --fresh to redo.`);
    continue;
  }
  const run = await openPipeline(name, c.chatModel);
  for (const q of todo) {
    let latencyMs = 0; // timed per attempt so retry backoff sleeps are not counted
    const o = await withRetry(async () => {
      const t0 = performance.now();
      const r = await run(q.question, c.topK);
      latencyMs = Math.round(performance.now() - t0);
      return r;
    });
    let verdict = null;
    if (q.expect === "answer" && !o.refused) verdict = await withRetry(() => judge(q.question, q.key_fact ?? "", o.answer));
    if (q.expect === "answer" && o.refused && name === "gemini") verdict = { correct: false, reason: "app refused an answerable question" };
    records.push({ id: q.id, ...o, latencyMs, judge: verdict });
    save(records);
  }
  console.log(`${name}/${c.name}: ${records.length} questions saved (${todo.length} new)`);
}
