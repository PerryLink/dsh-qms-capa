# dsh-qms-capa

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (adapted for `0.4.1-alpha.1` PTC default mode) · Node `^24.22.3 || >=26.13.1` · Local `qms` storage domain only, no network calls, no model calls
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **5,901** (2026-10-31 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-qms-capa); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

![dsh-qms-capa tool result card screenshot](docs/assets/dsh-qms-capa-tool-card-2026-12-13.png)

## Overview

`dsh-qms-capa` is a local quality event (NCR / CAPA / 8D) plugin for DeepSeek Harness. It ingests fixed 8-column NCR CSV logs with 5-field deduplication, resolves MES lot aliases to canonical batch IDs, evaluates stock and in-transit impact snapshots with recall hints, and tracks CAPA and 8D lifecycles with evidence gates.

## Quick Start

1. Install the plugin:

```sh
dsh plugin --profile web add dsh-qms-capa
```

### Try this first after install

> 我有一批 NCR 不良记录，帮我入库去重，再查出这个批次在库存和途中命中了多少。

*(Bundled sample: `samples/quickstart/input/ncrs.csv`)*


2. Minimal configuration (`cordis.patch.yml`, requires host `tools` and `storageDomain` services):

```yaml
- insert:
    - id: dsh-qms-capa
      name: dsh-qms-capa
```

3. Build and verify with the bundled sample:

```sh
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

Uninstall with `dsh plugin --profile web remove dsh-qms-capa`.

**First-run chat prompt:** *"Ingest my non-conformance report CSV with `qms_ncr`, deduplicate rows, and list lots requiring CAPA follow-up."*

## Core Capabilities

- **NCR Ingest & Deduplication**: `qms_ncr` validates the 8-column header and deduplicates on normalized `plant + material + lot + defect_code + found_date`, returning existing `ncr_id` values without overwriting records.
- **Lot Aliases & Dual-Channel Impact**: `qms_batch_alias` maps temporary MES lot codes to canonical IDs; `qms_impact` scans both `stock` and `intransit` snapshots to report `affected`, `recall_hint`, and `evidence_sha256` (raising `E_QMS_IMPACT_INCOMPLETE` if either snapshot is missing).
- **CAPA & 8D State Machines**: `qms_capa` assigns grade-based due dates (A=7, B=14, C=30 days) across 6 states; `qms_8d` tracks D1–D8 and rejects transitions with fewer than 10 characters of evidence (`E_QMS_EVIDENCE_MISSING`).
- **Read-Only Readiness Reviews**: `qms_8d_check` and `qms_capa_effectiveness` inspect missing disciplines, overdue status, duplicates, and evidence completeness without mutating storage.

## How It Works

![dsh-qms-capa workflow diagram](docs/assets/dsh-qms-capa-flow-v5-light.svg)

`qms_ncr` deduplicates CSV rows into the local `qms` storage domain, `qms_batch_alias` normalizes lot codes, `qms_impact` evaluates stock and in-transit snapshots, and `qms_capa` / `qms_8d` manage state progression backed by read-only readiness checks.

![dsh-qms-capa quickstart terminal output](docs/assets/quickstart.png)

## Commands, Tools & UI

This is a host-only tool plugin with no slash commands, web routes, or client UI slots. It registers 7 tools:

| Tool | Risk Level | Description |
|---|---|---|
| `qms_ncr` | R1 local write | Ingests and deduplicates NCR CSV rows on 5 normalized fields |
| `qms_batch_alias` | R1 local write | Sets or resolves temporary lot aliases to canonical batch IDs |
| `qms_impact` | R0 read-only | Evaluates affected lots and recall hints across stock and in-transit snapshots |
| `qms_capa` | R1 local write | Opens, classifies, and advances CAPA records with grade-based due dates |
| `qms_8d` | R1 local write | Opens, updates, and advances D1–D8 records with evidence gates |
| `qms_8d_check` | R0 read-only | Audits D1–D8 completeness and `ready_to_close` status |
| `qms_capa_effectiveness` | R0 read-only | Checks CAPA closure readiness, overdue flags, duplicates, and evidence |

See [docs/configuration.md](docs/configuration.md) for the 4-table storage schema and all 8 error codes.

## Configuration

No Schemastery configuration keys are required. Storage lives under `$DSH_HOME/storages/qms/`. See [docs/configuration.md](docs/configuration.md) for schema, CSV column rules, and error codes.

## Security Boundaries, Permissions & Known Limitations

- **Local-Only & Zero Network**: No network, LLM, or MES/ERP connections. Input CSVs and snapshots remain read-only; writes stay inside `$DSH_HOME/storages/qms/`.
- **Input Constraints**: Requires the fixed 8-column English CSV header (`YYYY-MM-DD` dates, recommended ≤1 MB per batch). Does not perform OCR; duplicate imports return existing IDs without upsert.
- **Review Scope**: Validated on public/synthetic fixtures; readiness tools assist quality engineers and do not replace formal root-cause approval.

## Compatibility

| Dimension | Requirement |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` (adapted for `0.4.1-alpha.1` PTC default mode) |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| Host Services | `tools`, `storageDomain` |
| Runtime Dependencies | `fflate 0.8.3`, `zod 4.6.6` |

## Extensions & Advanced Usage

- **Quality Checker Composition**: Pair with `dsh-fmea-table-check`, `dsh-ppap-check`, `dsh-spc-gbt-adapter`, and `dsh-sop-sync-check` to verify upstream quality documentation alongside CAPA/8D tracking.
- **Isolated Test Runs**: Point `DSH_HOME` to a temporary directory to replay NCR batches without modifying your active profile.

## FAQ

**Why did re-importing a duplicate NCR with a new quantity not update the record?**  
Deduplication matches on the 5 normalized key fields and returns the existing `ncr_id` without overwriting it. Update the existing record or import under a new `found_date`.

**Why does `qms_impact` return `E_QMS_IMPACT_INCOMPLETE`?**  
Both `stock` and `intransit` snapshots are required so in-transit exposure is never silently skipped.

**Why do `qms_8d` or `qms_capa` reject advancing to the next stage?**  
Advancing requires at least 10 characters of evidence on the current 8D discipline or CAPA gate (`root_cause`, `corrective`, `verified`); otherwise `E_QMS_EVIDENCE_MISSING` is returned.

## Ecosystem & Interoperability

- Uses the `qms_*` tool namespace and an isolated `qms` (v1) storage domain. Pairs with [dsh-fmea-table-check](https://github.com/PerryLink/dsh-fmea-table-check), [dsh-ppap-check](https://github.com/PerryLink/dsh-ppap-check), [dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter), and [dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check).
- See [docs/family.md](docs/family.md) for the full 99-plugin PerryLink DSH catalog.

## Development & License

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` runs `lint`, `typecheck`, `test`, `check:readmes`, and `gate:sku08`. Licensed under [Apache License 2.0](LICENSE) (see also `NOTICE` and `THIRD-PARTY-NOTICES`). Community plugin, not affiliated with DeepSeek.

<!-- automd:footer -->
<!-- /automd:footer -->
