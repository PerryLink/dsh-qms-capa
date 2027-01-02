# `dsh-qms-capa` 截图分镜与资产清单

## 既有实拍与图示资产（均保留）

1. `docs/assets/dsh-qms-capa-tool-card-2026-12-13.png`：DSH 对话区 QMS 工具结果卡片（NCR 去重、影响面评估与 CAPA/8D 状态反馈）。
2. `docs/assets/quickstart.png`：随包样例 `samples/quickstart/input/ncrs.csv` 的 quickstart 终端验收输出。
3. `docs/assets/dsh-qms-capa-flow-v5-light.svg`：NCR → 批次别名 → 库存/在途影响 → CAPA/8D 状态机流程图。
4. `docs/social-preview.png`：仓库社交预览图。

## 补拍建议（如需刷新 1440×900 市场三图）

- **Shot 1（NCR 去重 + 影响面评估）**：运行自带样例 `samples/quickstart/input/ncrs.csv`，展示 `qms_ncr` 去重与 `qms_impact` 库存/在途双通道命中结果。
- **Shot 2（CAPA/8D 证据门槛）**：展示 `qms_capa` 分级到期日与 `qms_8d` 证据不足 10 字触发 `E_QMS_EVIDENCE_MISSING` 的拦截提示。
- **Shot 3（只读复核与市场页）**：展示 `qms_8d_check` / `qms_capa_effectiveness` 输出与 `docs/MARKET-zh.md` 渲染效果，确认脱敏无真实工厂/客户批号。
