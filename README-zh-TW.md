# dsh-qms-capa

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（已適配 `0.4.1-alpha.1` PTC 預設模式） · Node `^24.22.3 || >=26.13.1` · 僅本機 `qms` 儲存域、無網路請求、無模型呼叫
<!-- /automd:compat -->

![dsh-qms-capa 工具結果卡片截圖](docs/assets/dsh-qms-capa-tool-card-2026-12-13.png)

## 簡介

`dsh-qms-capa` 是面向 DeepSeek Harness 的本機品質事件（NCR / CAPA / 8D）管理外掛。它讀取固定 8 欄 CSV 不良紀錄台帳，按五欄位規範化鍵去重入庫，將 MES 臨時批號映射至正式批號，對照庫存與在途快照評估受影響批次與召回提示，並按等級到期日與證據門檻推進 CAPA 與 8D 生命週期。

## 快速上手

1. 安裝外掛：

```sh
dsh plugin --profile web add dsh-qms-capa
```

### 裝完後第一句試試

> 我有一批 NCR 不良记录，帮我入库去重，再查出这个批次在库存和途中命中了多少。

*(內建範例路徑：`samples/quickstart/input/ncrs.csv`，零準備直接可測)*

2. 最小設定（`cordis.patch.yml`，宿主 profile 須提供 `tools` 與 `storageDomain` 服務）：

```yaml
- insert:
    - id: dsh-qms-capa
      name: dsh-qms-capa
```

3. 建置並執行隨包範例驗證：

```sh
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

解除安裝命令：`dsh plugin --profile web remove dsh-qms-capa`。

## 核心能力

- **NCR 去重入庫**：`qms_ncr` 校驗 8 欄固定表頭與 5 個必填欄位，按 `plant + material + lot + defect_code + found_date` 規範化去重，重複列僅回傳既有 `ncr_id` 且不覆寫原數量。
- **批次別名與雙通道影響面**：`qms_batch_alias` 建立臨時批號到正式批號的映射；`qms_impact` 同步掃描 `stock` 與 `intransit` 快照，回傳 `affected`、`recall_hint` 與 `evidence_sha256`（缺任一快照報 `E_QMS_IMPACT_INCOMPLETE`）。
- **CAPA 與 8D 狀態機**：`qms_capa` 按 A/B/C 等級自動設定 7/14/30 天到期日並沿 6 階狀態推進；`qms_8d` 按 D1–D8 留痕，關鍵步驟證據不足 10 字即報 `E_QMS_EVIDENCE_MISSING` 拒絕推進。
- **唯讀就緒度覆核**：`qms_8d_check` 與 `qms_capa_effectiveness` 唯讀檢查缺失步驟、超期、重複單與證據完整性，不修改庫狀態。

## 工作原理

![dsh-qms-capa 流程圖](docs/assets/dsh-qms-capa-flow-v5-light.svg)

NCR CSV 經 `qms_ncr` 去重寫入本機 `qms` 儲存域後，經 `qms_batch_alias` 歸一化批號，再由 `qms_impact` 彙總庫存/在途快照給出影響結論；隨後沿 CAPA 與 8D 兩條狀態軌推進，並由兩項唯讀覆核工具核查關閉就緒度。

![dsh-qms-capa quickstart 終端輸出](docs/assets/quickstart.png)

## 命令、工具與介面

本外掛為純 Host 工具外掛，不註冊斜線命令、Web 路由或用戶端 UI 面板，共提供 7 個工具：

| 工具 | 風險級別 | 說明 |
|---|---|---|
| `qms_ncr` | R1 本機寫 | 匯入並按 5 欄位去重 NCR CSV 列 |
| `qms_batch_alias` | R1 本機寫 | 設定或解析批次別名至正式批號 |
| `qms_impact` | R0 唯讀 | 對照庫存/在途快照評估受影響批次與召回提示 |
| `qms_capa` | R1 本機寫 | 建立、分級與推進 CAPA（按 A/B/C 計算到期日） |
| `qms_8d` | R1 本機寫 | 建立、更新與按 D1–D8 證據門檻推進 8D |
| `qms_8d_check` | R0 唯讀 | 檢查 D1–D8 缺失/過薄項與 `ready_to_close` |
| `qms_capa_effectiveness` | R0 唯讀 | 覆核 CAPA 狀態門檻、超期、重複單與證據完整性 |

完整資料表模型與 8 項錯誤碼見 [docs/configuration.md](docs/configuration.md)。

## 設定

本外掛無 Schemastery 設定鍵；儲存根目錄由 `DSH_HOME` 決定（預設 `$DSH_HOME/storages/qms/`）。詳細 4 表結構、CSV 表頭規範與錯誤碼表見 [docs/configuration.md](docs/configuration.md)。

## 安全邊界、權限與已知限制

- **純本機與零外聯**：不聯網、不呼叫外部模型、不直連 MES/ERP；使用者 CSV 與快照唯讀，寫操作僅限 `$DSH_HOME/storages/qms/`。
- **輸入與規模限制**：要求固定 8 欄英文表頭 UTF-8 CSV（日期 `YYYY-MM-DD`，單批建議 ≤1 MB）；不支援掃描件 OCR 或手寫台帳；重複匯入只回傳舊 ID 不做覆寫。
- **覆核邊界**：目前基於公開/合成範例完成驗證；`qms_8d_check` 與 `qms_capa_effectiveness` 僅作就緒度預檢，不替代品質工程師根因分析與正式簽署核准。

## 相容性

| 維度 | 要求 |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0`（已適配 `0.4.1-alpha.1` PTC 預設模式） |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| 宿主服務依賴 | `tools`、`storageDomain` |
| 執行期依賴 | `fflate 0.8.3`、`zod 4.6.6` |

## 擴充與進階

- **品質合規核查聯動**：在 CAPA/8D 閉環前後，可結合 `dsh-fmea-table-check`、`dsh-ppap-check`、`dsh-spc-gbt-adapter` 與 `dsh-sop-sync-check` 檢查上游設計/過程文件同步性。
- **獨立環境驗證**：將 `DSH_HOME` 設為暫存路徑即可隔離測試不同批次的 NCR 匯入與影響面回放。

## FAQ

**重複匯入同一條 NCR 並修改了 `quantity`，為什麼沒有更新？**
5 欄位規範化命中去重時僅回傳既有 `ncr_id` 而不覆寫原紀錄；如需修正數量，請在原紀錄更新或使用新的 `found_date` 匯入。

**為什麼 `qms_impact` 報錯 `E_QMS_IMPACT_INCOMPLETE`？**
影響面評估要求同時提供 `stock`（庫存）與 `intransit`（在途）兩份快照，缺少任一份會 fail-closed 報錯，避免遺漏在途風險批次。

**為什麼 `qms_8d` 或 `qms_capa` 拒絕推進到下一步？**
目前 discipline 或 CAPA 關鍵步驟（`root_cause` / `corrective` / `verified`）的證據少於 10 個字時會觸發 `E_QMS_EVIDENCE_MISSING`，補齊證據文字即可繼續推進。

## 生態與互操作

- 所有工具均位於 `qms_*` 命名空間，獨立使用 `qms`（v1）儲存域；可與 `dsh-fmea-table-check`、`dsh-ppap-check`、`dsh-spc-gbt-adapter`、`dsh-sop-sync-check` 協同使用。
- 完整 PerryLink DSH 外掛目錄見 [docs/family.md](docs/family.md)。

## 開發與授權條款

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` 依序執行 `lint`、`typecheck`、`test`、`check:readmes` 與 `gate:sku08`。本專案採用 [Apache License 2.0](LICENSE) 開源，另見 `NOTICE` 與 `THIRD-PARTY-NOTICES`。社群外掛，與 DeepSeek 官方無關。

<!-- automd:footer -->
<!-- /automd:footer -->
