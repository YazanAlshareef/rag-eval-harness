# Live run sequence

Caption: what `npm run run` does for each config and question, including resume, retry and the judge step.

Sources: [src/run.ts](../../src/run.ts), [src/adapter.ts](../../src/adapter.ts), [src/retry.ts](../../src/retry.ts)

```mermaid
sequenceDiagram
  participant R as run.ts
  participant W as retry.ts withRetry
  participant A as adapter.ts
  participant P as RAG app (lib/*)
  participant G as Gemini judge
  participant C as cache file

  R->>R: providerName, read configs.json and questions.jsonl
  R->>A: openJudge(name)
  loop each config
    R->>C: read existing file (unless --fresh)
    Note over R,C: resume only if config and app commit match
    R->>A: openPipeline(name, chatModel)
    A->>P: import config.ts, llm.ts, store.ts
    A->>P: getProvider(name), openStore(index db)
    A-->>R: run(question, topK)
    loop each question not yet saved
      R->>W: withRetry(run)
      W->>A: run(question, topK)
      A->>P: provider.embed, search(db, vector, topK)
      alt top score below minScore
        A-->>W: refusal Output
      else enough support
        A->>P: provider.answer(question, passages)
        A-->>W: Output (refused if text empty or has REFUSAL)
      end
      W-->>R: Output
      opt answerable and not refused
        R->>W: withRetry(judge)
        W->>G: openJudge call (gemini only, else null)
        G-->>R: verdict or null
      end
      R->>C: write .tmp then rename
    end
  end
```

`withRetry` retries on status 429 and 5xx, up to 4 tries, with a doubling sleep. Other errors throw at once.
