// Which saved records a resumed run may keep. A record is kept only when its question is still in
// data/questions.jsonl and is unchanged (same text, expectation and key fact) since it was answered.
import { createHash } from "node:crypto";
import type { Question, Rec } from "./score.ts";

export function questionHash(q: Question): string {
  return createHash("sha256").update(JSON.stringify(q)).digest("hex").slice(0, 16);
}

export function questionHashes(qs: Question[]): Record<string, string> {
  return Object.fromEntries(qs.map((q) => [q.id, questionHash(q)]));
}

// savedHashes is meta.questionHashes from the cache file. Files written before it existed have
// none, so nothing in them can be checked and nothing is kept.
export function keepOnResume(records: Rec[], savedHashes: Record<string, string> | undefined, qs: Question[]): Rec[] {
  if (!savedHashes) return [];
  const now = questionHashes(qs);
  return records.filter((r) => now[r.id] !== undefined && savedHashes[r.id] === now[r.id]);
}
