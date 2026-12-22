# `dsh-qms-capa` 配置与参考手册

本文档汇总 `dsh-qms-capa` 的环境变量、7 个工具接口、本地 `qms` 存储域数据模型与 8 项错误码表。

## 1. 插件配置与环境变量

本插件无 Schemastery 配置键，在 `cordis.patch.yml` 中插入一行即可（宿主 profile 须提供 `tools` 与 `storageDomain` 服务）：

```yaml
- insert:
    - id: dsh-qms-capa
      name: dsh-qms-capa
```

| 配置项 | 默认值 | 说明 |
|---|---|---|
| `DSH_HOME` | 宿主默认 | 决定本地存储根目录 `$DSH_HOME/storages/qms/` |
| CSV 表头 | 固定 8 列 | `plant,material,lot,defect_code,found_date,quantity,source,recurrence_of`（日期 `YYYY-MM-DD`，单批建议 ≤1 MB） |
| 去重判据 | 5 字段组合 | `plant + material + lot + defect_code + found_date`（trim/折叠空白/小写后比对） |
| CAPA 到期日 | A=7 / B=14 / C=30 天 | `open` / `classify` 时按等级自动计算 `due_date` |
| 8D / CAPA 证据门槛 | 至少 10 个字 | `qms_8d` 当前 discipline 与 `qms_capa` 关键步骤证据不足 10 字时拒绝推进 |

## 2. 工具清单与风险级别

| 工具 | 风险 | 用途 |
|---|---|---|
| `qms_ncr` | R1 本地写 | 导入并按 5 字段去重 NCR 行，返回新增 ID、重复 ID 与 `field_f1` |
| `qms_batch_alias` | R1 本地写 | 设置或解析 MES 临时批号到正式批号（`set` / `resolve`） |
| `qms_impact` | R0 只读 | 结合 `stock` 与 `intransit` 快照评估受影响批次与 `recall_hint`，生成 `evidence_sha256` |
| `qms_capa` | R1 本地写 | 执行 CAPA `open` / `classify` / `advance`（状态轨：`opened → contained → root_cause → corrective → verified → closed`） |
| `qms_8d` | R1 本地写 | 执行 8D `open` / `update` / `advance`，按 D1–D8 逐阶留痕 |
| `qms_8d_check` | R0 只读 | 8D 完整性预检，输出缺失/过薄步骤与 `ready_to_close` |
| `qms_capa_effectiveness` | R0 只读 | CAPA 关闭就绪度复核，检查状态门槛、超期、重复单与证据完整性 |

## 3. 本地存储域模型（`qms` v1，4 张表）

| 表名 | 主键 | 核心字段 |
|---|---|---|
| `ncrs` | `ncr_id` | `plant`、`material`、`lot`、`defect_code`、`found_date`、`quantity`、`source`、`recurrence_of`、`created_at` |
| `aliases` | `alias` | `alias`、`canonical` |
| `capas` | `capa_id` | `ncr_id`、`grade`（A/B/C）、`owner`、`due_date`、`state`、`root_cause`、`corrective`、`verification`、`created_at`、`updated_at` |
| `eightd` | `eightd_id` | `ncr_id`、`state`（`d1`…`d8`/`closed`）、`data`（D1–D8 证据）、`created_at`、`updated_at` |

## 4. 常见错误码

| 错误码 | 含义 |
|---|---|
| `E_QMS_NCR_FIELD_MISSING` | NCR 记录缺少必填字段或表头不匹配 |
| `E_QMS_NCR_DUPLICATE` | NCR 5 字段去重命中已有记录（不覆盖原数量） |
| `E_QMS_LOT_UNRESOLVED` | 批次别名缺少对应的正式批号 |
| `E_QMS_IMPACT_INCOMPLETE` | 影响面评估缺少 `stock` 或 `intransit` 快照 |
| `E_QMS_STEP_ILLEGAL` | 当前状态下不允许执行该推进动作 |
| `E_QMS_EVIDENCE_MISSING` | 当前步骤证据不足 10 个字 |
| `E_QMS_NCR_NOT_FOUND` | 指定的 `ncr_id` 不存在 |
| `E_QMS_RECORD_NOT_FOUND` | 指定的 `capa_id` 或 `eightd_id` 不存在 |
