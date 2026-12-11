import { test } from "node:test";
import assert from "node:assert/strict";
import { keepOnResume, questionHash, questionHashes } from "../src/resume.ts";
import type { Question, Rec } from "../src/score.ts";

const q = (id: string, question: string, key_fact = "1 day"): Question =>
  ({ id, type: "answerable", question, expect: "answer", expected_doc: "d", expected_section: "s", key_fact }) as Question;
const rec = (id: string) => ({ id }) as unknown as Rec;

test("keeps answers to unchanged questions", () => {
  const qs = [q("q01", "a?"), q("q02", "b?")];
  assert.deepEqual(keepOnResume([rec("q01"), rec("q02")], questionHashes(qs), qs).map((r) => r.id), ["q01", "q02"]);
});

test("drops answers to edited or removed questions", () => {
  const before = [q("q01", "a?"), q("q02", "b?"), q("q03", "c?")];
  const after = [q("q01", "a?"), q("q02", "b, edited?"), q("q04", "d?")];
  assert.deepEqual(keepOnResume([rec("q01"), rec("q02"), rec("q03")], questionHashes(before), after).map((r) => r.id), ["q01"]);
});

test("a changed key fact counts as an edit", () => {
  assert.notEqual(questionHash(q("q01", "a?", "1 day")), questionHash(q("q01", "a?", "2 days")));
});

test("a cache file without question hashes is not resumed", () => {
  const qs = [q("q01", "a?")];
  assert.deepEqual(keepOnResume([rec("q01")], undefined, qs), []);
});
