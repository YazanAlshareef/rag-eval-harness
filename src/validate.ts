// Checks the two input files before any model call is paid for. Throws with a line number or path.
import type { Question } from "./score.ts";

const TYPES = new Set(["answerable", "unanswerable", "tricky"]);
const EXPECTS = new Set(["answer", "refuse"]);

export function parseQuestions(text: string): Question[] {
  const out: Question[] = [];
  const ids = new Set<string>();
  text.split("\n").forEach((line, i) => {
    if (!line.trim()) return;
    const at = `data/questions.jsonl line ${i + 1}`;
    let q: Record<string, unknown>;
    try {
      q = JSON.parse(line);
    } catch {
      throw new Error(`${at}: not valid JSON`);
    }
    if (typeof q.id !== "string" || !q.id) throw new Error(`${at}: id must be a non-empty string`);
    if (ids.has(q.id)) throw new Error(`${at}: duplicate id "${q.id}"`);
    ids.add(q.id);
    if (typeof q.question !== "string" || !q.question.trim()) throw new Error(`${at}: question must be a non-empty string`);
    if (!TYPES.has(q.type as string)) throw new Error(`${at}: type must be answerable, unanswerable or tricky`);
    if (!EXPECTS.has(q.expect as string)) throw new Error(`${at}: expect must be answer or refuse`);
    if (q.expect === "answer" && (typeof q.key_fact !== "string" || !q.key_fact)) throw new Error(`${at}: an answerable question needs a key_fact`);
    out.push(q as unknown as Question);
  });
  if (!out.length) throw new Error("data/questions.jsonl has no questions");
  return out;
}

export type Config = { name: string; topK: number; chatModel?: string };

export function parseConfigs(json: unknown, provider: string): Config[] {
  const list = (json as Record<string, { configs?: unknown }> | null)?.[provider]?.configs;
  if (!Array.isArray(list) || !list.length) throw new Error(`configs.json has no configs for "${provider}"`);
  const names = new Set<string>();
  for (const c of list as Record<string, unknown>[]) {
    // the name becomes a file name under cache/, so it must not be able to leave that folder
    if (typeof c.name !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(c.name)) throw new Error(`configs.json: bad config name ${JSON.stringify(c.name)}`);
    if (names.has(c.name)) throw new Error(`configs.json: duplicate config name "${c.name}"`);
    names.add(c.name);
    if (!Number.isInteger(c.topK) || (c.topK as number) < 1 || (c.topK as number) > 50) throw new Error(`configs.json: ${c.name}.topK must be an integer from 1 to 50`);
    if (c.chatModel !== undefined && typeof c.chatModel !== "string") throw new Error(`configs.json: ${c.name}.chatModel must be a string`);
  }
  return list as Config[];
}
