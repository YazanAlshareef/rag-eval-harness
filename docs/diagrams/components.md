# Components

Caption: which files make up the harness, what they read and write, and where the external RAG app and Gemini sit.

Sources: [src/run.ts](../../src/run.ts), [src/adapter.ts](../../src/adapter.ts), [src/retry.ts](../../src/retry.ts), [src/report.ts](../../src/report.ts), [src/score.ts](../../src/score.ts), [src/chart.ts](../../src/chart.ts), [configs.json](../../configs.json)

```mermaid
flowchart LR
  subgraph inputs["Inputs"]
    Q["data/questions.jsonl"]
    CFG["configs.json"]
    SPOT["data/spot_check.json"]
  end

  subgraph live["npm run run (src/run.ts)"]
    RUN["run.ts"]
    RETRY["retry.ts<br/>withRetry"]
    ADAPT["adapter.ts<br/>openPipeline, openJudge"]
  end

  subgraph ext["Outside this repo"]
    APP["RAG app: handbook-rag-chatbot<br/>lib/config.ts, lib/llm.ts, lib/store.ts"]
    GEM["Gemini API<br/>gemini provider only"]
  end

  CACHE[("cache/provider/config.json<br/>raw outputs")]

  subgraph replay["npm run replay (src/report.ts)"]
    REP["report.ts"]
    SCORE["score.ts<br/>metrics, paired, signTest"]
    CHART["chart.ts<br/>chartPng"]
  end

  OUT["results.json<br/>REPORT.md<br/>chart.png"]

  Q --> RUN
  CFG --> RUN
  RUN --> RETRY
  RETRY --> ADAPT
  ADAPT -->|"dynamic import"| APP
  ADAPT -->|"judge call"| GEM
  APP -.->|"embed and answer calls"| GEM
  RUN -->|"save after each question"| CACHE

  CACHE --> REP
  Q --> REP
  CFG --> REP
  SPOT --> REP
  REP --> SCORE
  REP --> CHART
  REP --> OUT
  CHART --> OUT
```

`run.ts` is the only step that calls a model. `report.ts` reads the cache only, so it works offline.
