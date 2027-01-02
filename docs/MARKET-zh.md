# QMS NCR、CAPA 与 8D（`dsh-qms-capa`）

面向 DeepSeek Harness 的本地质量事件管理插件。读取固定 8 列 CSV 不良记录台账，按五字段规范化键去重入库，将 MES 临时批号解析为正式批号，对照库存与在途快照评估影响面与召回提示，并按等级到期日与证据门槛推进 CAPA 与 8D 生命周期。

![dsh-qms-capa 工具结果卡片截图](assets/dsh-qms-capa-tool-card-2026-12-13.png)

## 解决什么问题

- **NCR 去重入库（`qms_ncr`）**：校验 8 列固定表头与 5 项必填字段，按 `plant + material + lot + defect_code + found_date` 去重，重复行返回既有 `ncr_id` 且不覆盖原记录。
- **批次别名与双通道影响面（`qms_batch_alias`、`qms_impact`）**：映射 MES 临时批号至正式批号，同步扫描 `stock` 与 `intransit` 快照，输出 `affected`、`recall_hint` 与 `evidence_sha256`（缺任一快照 fail-closed 报错 `E_QMS_IMPACT_INCOMPLETE`）。
- **CAPA 与 8D 证据门槛状态机（`qms_capa`、`qms_8d`）**：按 A/B/C 等级自动设定 7/14/30 天到期日，关键步骤证据不足 10 字报 `E_QMS_EVIDENCE_MISSING` 拒绝推进。
- **只读就绪度复核（`qms_8d_check`、`qms_capa_effectiveness`）**：检查缺失步骤、超期、重复单与证据完整性，不修改本地库状态。

## 装完后第一句试试

> 我有一批 NCR 不良记录，帮我入库去重，再查出这个批次在库存和途中命中了多少。

*(自带样例：`samples/quickstart/input/ncrs.csv`，本地写范围仅限 `$DSH_HOME/storages/qms/`)*

![dsh-qms-capa quickstart 终端输出](assets/quickstart.png)

## 安全与使用边界

- **纯本地零外联**：`network: false`、`external: []`，不连接 MES/ERP、不调用外部模型；输入 CSV 与快照只读，写入仅限 `$DSH_HOME/storages/qms/`。
- **输入约束**：要求固定 8 列英文表头 UTF-8 CSV（`YYYY-MM-DD`，单批建议 ≤1 MB），不做 OCR，重复导入不覆盖既有记录。
- **复核边界**：基于公开/合成样例验证；只读就绪度工具辅助质量工程师预检，不替代正式根因分析与签署批准。
