# dsh-qms-capa

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） · Node `^24.22.3 || >=26.13.1` · 仅本地 `qms` 存储域、无网络请求、无模型调用
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**5,901**（2026-10-31 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-qms-capa)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->

![dsh-qms-capa 工具结果卡片截图](docs/assets/dsh-qms-capa-tool-card-2026-12-13.png)

## 简介

`dsh-qms-capa` 是面向 DeepSeek Harness 的本地质量事件（NCR / CAPA / 8D）管理插件。它读取固定 8 列 CSV 不良记录台账，按五字段规范化键去重入库，将 MES 临时批号映射至正式批号，对照库存与在途快照评估受影响批次与召回提示，并按等级到期日和证据门槛推进 CAPA 与 8D 生命周期。

## 快速上手

1. 安装插件：

```sh
dsh plugin --profile web add dsh-qms-capa
```

### 装完后第一句试试

> 我有一批 NCR 不良记录，帮我入库去重，再查出这个批次在库存和途中命中了多少。

*(自带样例路径：`samples/quickstart/input/ncrs.csv`，零准备直接可测)*


2. 最小配置（`cordis.patch.yml`，宿主 profile 须提供 `tools` 与 `storageDomain` 服务）：

```yaml
- insert:
    - id: dsh-qms-capa
      name: dsh-qms-capa
```

3. 构建并运行随包样例验证：

```sh
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

卸载命令：`dsh plugin --profile web remove dsh-qms-capa`。

**首跑对话示例**：*「用 `qms_ncr` 导入我的不合格品报告 CSV，自动去重并列出待启动 CAPA 整改的批次与缺陷代码。」*


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **NCR 去重入库**：`qms_ncr` 校验 8 列固定表头与 5 个必填字段，按 `plant + material + lot + defect_code + found_date` 规范化去重，重复行仅返回既有 `ncr_id` 且不覆盖原数量。
- **批次别名与双通道影响面**：`qms_batch_alias` 建立临时批号到正式批号的映射；`qms_impact` 同步扫描 `stock` 与 `intransit` 快照，返回 `affected`、`recall_hint` 与 `evidence_sha256`（缺任一快照报 `E_QMS_IMPACT_INCOMPLETE`）。
- **CAPA 与 8D 状态机**：`qms_capa` 按 A/B/C 等级自动设定 7/14/30 天到期日并沿 6 阶状态推进；`qms_8d` 按 D1–D8 留痕，关键步骤证据不足 10 字即报 `E_QMS_EVIDENCE_MISSING` 拒绝推进。
- **只读就绪度复核**：`qms_8d_check` 与 `qms_capa_effectiveness` 只读检查缺失步骤、超期、重复单与证据完整性，不修改库状态。

## 工作原理

![dsh-qms-capa 流程图](docs/assets/dsh-qms-capa-flow-v5-light.svg)

NCR CSV 经 `qms_ncr` 去重写入本地 `qms` 存储域后，经 `qms_batch_alias` 归一化批号，再由 `qms_impact` 汇总库存/在途快照给出影响结论；随后沿 CAPA 与 8D 两条状态轨推进，并由两项只读复核工具核查关闭就绪度。

![dsh-qms-capa quickstart 终端输出](docs/assets/quickstart.png)

## 命令、工具与界面

本插件为纯 Host 工具插件，不注册斜杠命令、Web 路由或客户端 UI 面板，共提供 7 个工具：

| 工具 | 风险级别 | 说明 |
|---|---|---|
| `qms_ncr` | R1 本地写 | 导入并按 5 字段去重 NCR CSV 行 |
| `qms_batch_alias` | R1 本地写 | 设置或解析批次别名至正式批号 |
| `qms_impact` | R0 只读 | 对照库存/在途快照评估受影响批次与召回提示 |
| `qms_capa` | R1 本地写 | 创建、分级与推进 CAPA（按 A/B/C 计算到期日） |
| `qms_8d` | R1 本地写 | 创建、更新与按 D1–D8 证据门槛推进 8D |
| `qms_8d_check` | R0 只读 | 检查 D1–D8 缺失/过薄项与 `ready_to_close` |
| `qms_capa_effectiveness` | R0 只读 | 复核 CAPA 状态门槛、超期、重复单与证据完整性 |

完整数据表模型与 8 项错误码见 [docs/configuration.md](docs/configuration.md)。

## 配置

本插件无 Schemastery 配置键；存储根目录由 `DSH_HOME` 决定（默认 `$DSH_HOME/storages/qms/`）。详细 4 表结构、CSV 表头规范与错误码表见 [docs/configuration.md](docs/configuration.md)。

## 安全边界、权限与已知限制

- **纯本地与零外联**：不联网、不调用外部模型、不直连 MES/ERP；用户 CSV 与快照只读，写操作仅限 `$DSH_HOME/storages/qms/`。
- **输入与规模限制**：要求固定 8 列英文表头 UTF-8 CSV（日期 `YYYY-MM-DD`，单批建议 ≤1 MB）；不支持扫描件 OCR 或手写台账；重复导入只返回旧 ID 不做覆盖。
- **复核边界**：当前基于公开/合成样例完成验证；`qms_8d_check` 与 `qms_capa_effectiveness` 仅作就绪度预检，不替代质量工程师根因分析与正式签署批准。

## 兼容性

| 维度 | 要求 |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| 宿主服务依赖 | `tools`、`storageDomain` |
| 运行时依赖 | `fflate 0.8.3`、`zod 4.6.6` |

## 扩展与进阶

- **质量合规核查联动**：在 CAPA/8D 闭环前后，可结合 `dsh-fmea-table-check`、`dsh-ppap-check`、`dsh-spc-gbt-adapter` 与 `dsh-sop-sync-check` 检查上游设计/过程文件同步性。
- **独立环境验证**：将 `DSH_HOME` 设为临时路径即可隔离测试不同批次的 NCR 导入与影响面回放。

## FAQ

**重复导入同一条 NCR 并修改了 `quantity`，为什么没有更新？**  
5 字段规范化命中去重时仅返回既有 `ncr_id` 而不覆盖原记录；如需修正数量，请在原记录更新或使用新的 `found_date` 导入。

**为什么 `qms_impact` 报错 `E_QMS_IMPACT_INCOMPLETE`？**  
影响面评估要求同时提供 `stock`（库存）与 `intransit`（在途）两份快照，缺少任一份会 fail-closed 报错，避免遗漏在途风险批次。

**为什么 `qms_8d` 或 `qms_capa` 拒绝推进到下一步？**  
当前 discipline 或 CAPA 关键步骤（`root_cause` / `corrective` / `verified`）的证据少于 10 个字时会触发 `E_QMS_EVIDENCE_MISSING`，补齐证据文本即可继续推进。

## 生态与互操作

- 所有工具均位于 `qms_*` 命名空间，独立使用 `qms`（v1）存储域；可与 [dsh-fmea-table-check](https://github.com/PerryLink/dsh-fmea-table-check)、[dsh-ppap-check](https://github.com/PerryLink/dsh-ppap-check)、[dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter)、[dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check) 协同使用。
- 完整 99 个 PerryLink DSH 插件目录见 [docs/family.md](docs/family.md)。

## 开发与许可证

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` 依次执行 `lint`、`typecheck`、`test`、`check:readmes` 与 `gate:sku08`。本项目采用 [Apache License 2.0](LICENSE) 开源，另见 `NOTICE` 与 `THIRD-PARTY-NOTICES`。社区插件，与 DeepSeek 官方无关。

<!-- automd:footer -->
<!-- /automd:footer -->
