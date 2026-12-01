# Territorio dataset pipeline

`packages/chile-utils/src/territorio/data/territorio.json` is generated, never edited by hand.

| File           | Role                                                                                   |
| -------------- | -------------------------------------------------------------------------------------- |
| `xls.ts`       | Dependency-free reader for the BIFF8 `.xls` format SUBDERE publishes                   |
| `dataset.ts`   | Header check, extraction to `cut.tsv`, validation and nesting into JSON                |
| `fetch-cut.ts` | Downloads the official workbook, records its SHA-256, rewrites `cut.tsv` + `meta.json` |
| `generate.ts`  | `cut.tsv` + `meta.json` → `territorio.json` (deterministic)                            |
| `cut.tsv`      | Reviewable snapshot of the official table (one line per región/provincia/comuna)       |
| `meta.json`    | Source, legal norm, URL, SHA-256 of the original file and dates                        |

Source: SUBDERE, _Códigos Únicos Territoriales_, `CUT_2018_v04.xls`, established by Decreto
Exento N° 1.115 (D.O. 21-09-2018).

```sh
node scripts/territorio/fetch-cut.ts   # needs network access to subdere.gov.cl
node scripts/territorio/generate.ts
pnpm test                              # integrity tests
```

The first snapshot (2026-12-01) was extracted with this same `xls.ts` code, executed in a
browser that could reach subdere.gov.cl; the SHA-256 of both the original workbook and of
the resulting `cut.tsv` were checked on both sides.
