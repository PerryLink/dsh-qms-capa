# QMS NCR, CAPA & 8D (`dsh-qms-capa`)

A local quality event (NCR / CAPA / 8D) plugin for DeepSeek Harness. It ingests fixed 8-column NCR CSV logs with 5-field deduplication, resolves temporary MES lot aliases to canonical batch IDs, evaluates both stock and in-transit snapshots with recall hints, and advances CAPA and 8D lifecycles behind evidence gates.

![dsh-qms-capa tool result card screenshot](assets/dsh-qms-capa-tool-card-2026-12-13.png)

## Key Capabilities

- **NCR Ingest & Deduplication (`qms_ncr`)**: Validates the fixed 8-column header and deduplicates on `plant + material + lot + defect_code + found_date`, returning existing `ncr_id` values without overwriting records.
- **Lot Aliases & Dual-Channel Impact (`qms_batch_alias`, `qms_impact`)**: Maps temporary MES lot codes to canonical IDs and scans both `stock` and `intransit` snapshots (failing closed with `E_QMS_IMPACT_INCOMPLETE` if either snapshot is missing).
- **CAPA & 8D State Machines (`qms_capa`, `qms_8d`)**: Assigns grade-based due dates (A=7, B=14, C=30 days) and blocks stage transitions when evidence has fewer than 10 characters (`E_QMS_EVIDENCE_MISSING`).
- **Read-Only Readiness Checks (`qms_8d_check`, `qms_capa_effectiveness`)**: Audits missing disciplines, overdue items, duplicates, and evidence completeness without modifying storage.

## Try This First

> 我有一批 NCR 不良记录，帮我入库去重，再查出这个批次在库存和途中命中了多少。

*(Bundled sample: `samples/quickstart/input/ncrs.csv`; local writes stay inside `$DSH_HOME/storages/qms/`.)*

![dsh-qms-capa quickstart terminal output](assets/quickstart.png)

## Security & Scope Boundaries

- **Local-Only & Zero Network**: `network: false`, `external: []`—no MES/ERP or model calls; input CSVs remain read-only and writes stay within `$DSH_HOME/storages/qms/`.
- **Input Constraints**: Requires the fixed 8-column English UTF-8 CSV header (`YYYY-MM-DD`, recommended ≤1 MB per batch); no OCR and no upsert on duplicate rows.
- **Review Scope**: Validated on public/synthetic fixtures; readiness checks assist quality engineers and do not replace formal root-cause approval.
