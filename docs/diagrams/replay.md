# Replay sequence

Caption: how `npm run replay` turns saved cache files into `results.json`, `REPORT.md` and the chart.

Sources: [src/report.ts](../../src/report.ts), [src/score.ts](../../src/score.ts), [src/chart.ts](../../src/chart.ts)

```mermaid
sequenceDiagram
  participant R as report.ts
  participant F as cache, data, configs.json
  participant S as score.ts
  participant H as chart.ts
  participant O as output files

  R->>F: read questions.jsonl, configs.json, spot_check.json
  loop provider fixture, gemini
    R->>F: list cache/provider/*.json
    alt no cache files
      R->>R: write "not run with live key" section
    else files found
      loop each config
        R->>S: metrics(records, questions, model, pricing)
        S-->>R: rates, latency, estimated cost
      end
      opt exactly two configs
        R->>S: paired(a, b, questions, check)
        S-->>R: counts and sign test p value
      end
      R->>R: add misses and spot-check tables
    end
  end
  R->>O: write results.json
  loop provider with data
    R->>H: chartPng(file, title, subtitle, labels, series)
    H->>O: write chart.png or chart-gemini.png
  end
  R->>O: write REPORT.md
```
