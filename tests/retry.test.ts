import { test } from "node:test";
import assert from "node:assert/strict";
import { withRetry } from "../src/retry.ts";

const err = (status?: number) => Object.assign(new Error("boom"), { status });
const noSleep = async () => {};

test("retries 429 and 5xx, then returns the result", async () => {
  let calls = 0;
  const out = await withRetry(async () => { if (++calls < 3) throw err(calls === 1 ? 429 : 503); return "ok"; }, 4, noSleep);
  assert.equal(out, "ok");
  assert.equal(calls, 3);
});

test("throws at once on a 4xx that is not 429, and when tries run out", async () => {
  let calls = 0;
  await assert.rejects(withRetry(async () => { calls++; throw err(400); }, 4, noSleep));
  assert.equal(calls, 1);
  calls = 0;
  await assert.rejects(withRetry(async () => { calls++; throw err(500); }, 3, noSleep));
  assert.equal(calls, 3);
});

test("waits longer after each failure", async () => {
  const waits: number[] = [];
  await assert.rejects(withRetry(async () => { throw err(429); }, 3, async (ms) => { waits.push(ms); }));
  assert.deepEqual(waits, [2000, 4000]);
});

const netErr = (code: string) => Object.assign(new TypeError("fetch failed"), { cause: Object.assign(new Error("socket"), { code }) });

test("retries a dropped connection (code on the cause), then returns the result", async () => {
  let calls = 0;
  const out = await withRetry(async () => { if (++calls < 3) throw netErr(calls === 1 ? "ECONNRESET" : "UND_ERR_SOCKET"); return "ok"; }, 4, noSleep);
  assert.equal(out, "ok");
  assert.equal(calls, 3);
});

test("retries a timeout error", async () => {
  let calls = 0;
  const timeout = Object.assign(new Error("timed out"), { name: "TimeoutError" });
  await assert.rejects(withRetry(async () => { calls++; throw timeout; }, 3, noSleep));
  assert.equal(calls, 3);
});

test("does not retry an error with no status that is not a network error", async () => {
  let calls = 0;
  await assert.rejects(withRetry(async () => { calls++; throw new TypeError("x is not a function"); }, 4, noSleep));
  assert.equal(calls, 1);
  calls = 0;
  await assert.rejects(withRetry(async () => { calls++; throw netErr("ENOTFOUND"); }, 4, noSleep));
  assert.equal(calls, 1);
});
