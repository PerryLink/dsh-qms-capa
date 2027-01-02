# dsh-qms-capa

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（`0.4.1-alpha.1` PTC デフォルトモード対応） · Node `^24.22.3 || >=26.13.1` · ローカル `qms` ストレージドメインのみ、ネットワーク通信・モデル呼び出しなし
<!-- /automd:compat -->

![dsh-qms-capa ツール結果カード画面](docs/assets/dsh-qms-capa-tool-card-2026-12-13.png)

## 概要

`dsh-qms-capa` は DeepSeek Harness 向けのローカル品質イベント（NCR / CAPA / 8D）管理プラグインです。固定 8 列の NCR CSV 台帳を 5 項目正規化キーで重複排除しながら取り込み、MES 仮ロット番号を正式ロット番号へ変換し、在庫・輸送中スナップショットから影響ロットとリコール目安を評価、さらに証跡ゲート付きで CAPA と 8D のライフサイクルを管理します。

## クイックスタート

1. プラグインをインストールします。

```sh
dsh plugin --profile web add dsh-qms-capa
```

### インストール後の最初の確認

> 我有一批 NCR 不良记录，帮我入库去重，再查出这个批次在库存和途中命中了多少。

*(同梱サンプル：`samples/quickstart/input/ncrs.csv`)*

2. 最小構成（`cordis.patch.yml`、ホストに `tools` および `storageDomain` サービスが必要）：

```yaml
- insert:
    - id: dsh-qms-capa
      name: dsh-qms-capa
```

3. ビルドして同梱サンプルで検証します。

```sh
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

アンインストール：`dsh plugin --profile web remove dsh-qms-capa`。

## 主な機能

- **NCR 取り込み・重複排除**：`qms_ncr` は固定 8 列ヘッダーと必須 5 項目を検証し、`plant + material + lot + defect_code + found_date` で重複排除します（重複行は既存 `ncr_id` を返し上書きしません）。
- **ロット別名解決と二重影響評価**：`qms_batch_alias` で仮ロットを正式ロットに紐付け、`qms_impact` が `stock` と `intransit` の両スナップショットを走査して `affected`、`recall_hint`、`evidence_sha256` を返します（片方欠落時は `E_QMS_IMPACT_INCOMPLETE`）。
- **CAPA・8D 状態機械**：`qms_capa` は A/B/C 等級に応じて 7/14/30 日の期限を設定し、`qms_8d` は D1–D8 を管理します（証跡が 10 文字未満の場合は `E_QMS_EVIDENCE_MISSING`）。
- **読み取り専用レディネス監査**：`qms_8d_check` と `qms_capa_effectiveness` が欠落・期限超過・重複・証跡不足を非破壊で検査します。

## 動作の仕組み

![dsh-qms-capa ワークフロー図](docs/assets/dsh-qms-capa-flow-v5-light.svg)

`qms_ncr` で重複排除取り込みしたデータを `qms_batch_alias` で正規化し、`qms_impact` で在庫・輸送中スナップショットを評価した後、CAPA と 8D の状態遷移および読み取り専用チェックへ連携します。

![dsh-qms-capa クイックスタート出力](docs/assets/quickstart.png)

## コマンド・ツール・UI

ホスト専用ツールプラグイン（スラッシュコマンド・Web ルート・UI スロットなし）で 7 ツールを提供します。

| ツール | リスク区分 | 説明 |
|---|---|---|
| `qms_ncr` | R1 ローカル書込 | 固定 8 列 NCR CSV を 5 項目重複排除で取り込み |
| `qms_batch_alias` | R1 ローカル書込 | 仮ロット別名の登録・正式ロット解決 |
| `qms_impact` | R0 読み取り専用 | 在庫・輸送中スナップショットから影響ロットとリコール目安を評価 |
| `qms_capa` | R1 ローカル書込 | CAPA の起票・等級期限設定・状態遷移 |
| `qms_8d` | R1 ローカル書込 | 証跡ゲート付き D1–D8 レコードの起票・更新・遷移 |
| `qms_8d_check` | R0 読み取り専用 | D1–D8 の欠落・証跡不足と `ready_to_close` を検査 |
| `qms_capa_effectiveness` | R0 読み取り専用 | CAPA クローズ条件・期限超過・重複・証跡完全性を監査 |

4 テーブル構造と全 8 エラーコードは [docs/configuration.md](docs/configuration.md) を参照してください。

## 設定

Schemastery 設定キーは不要です。保存先は環境変数 `DSH_HOME` により決まります（既定 `$DSH_HOME/storages/qms/`）。詳細は [docs/configuration.md](docs/configuration.md) に記載しています。

## セキュリティ境界・権限・既知の制限

- **完全ローカル・ゼロ外部通信**：ネットワーク接続・外部 LLM・MES/ERP 連携は一切なく、書き込みは `$DSH_HOME/storages/qms/` に限定されます。
- **入力制約**：固定 8 列英語ヘッダー UTF-8 CSV（日付 `YYYY-MM-DD`、1 バッチ ≤1 MB 推奨）が必要です。OCR 非対応、重複取り込みは上書きしません。
- **監査境界**：公開・合成フィクスチャで検証済みです。レディネス監査は品質技術者の事前確認を補助するものであり、正式承認を代替しません。

## 互換性

| 項目 | 要件 |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0`（`0.4.1-alpha.1` PTC デフォルトモード対応） |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| ホストサービス | `tools`、`storageDomain` |
| ランタイム依存 | `fflate 0.8.3`、`zod 4.6.6` |

## 拡張と応用

- **品質チェック連携**：`dsh-fmea-table-check`、`dsh-ppap-check`、`dsh-spc-gbt-adapter`、`dsh-sop-sync-check` と組み合わせて上流文書を検証できます。
- **隔離テスト実行**：`DSH_HOME` を一時ディレクトリへ向けて本番プロファイルに影響を与えずにリプレイ検証できます。

## FAQ

**重複する NCR の `quantity` を変えて再取り込みしても更新されないのはなぜですか？**
5 項目正規化キーで重複判定された場合は既存 `ncr_id` を返し上書きしません。既存レコードを更新するか、新しい `found_date` で取り込んでください。

**`qms_impact` が `E_QMS_IMPACT_INCOMPLETE` を返す理由は？**
輸送中リスクの見落としを防ぐため、`stock` と `intransit` の両スナップショットが揃っていない場合は fail-closed でエラーを返します。

**`qms_8d` や `qms_capa` が次段階への遷移を拒否するのはなぜですか？**
現在のステップ（`root_cause` / `corrective` / `verified` 等）の証跡が 10 文字未満だと `E_QMS_EVIDENCE_MISSING` が発生します。

## エコシステムと相互運用

- `qms_*` 名前空間と独立した `qms`（v1）ストレージドメインを使用し、`dsh-fmea-table-check`、`dsh-ppap-check`、`dsh-spc-gbt-adapter`、`dsh-sop-sync-check` と連携します。
- 全プラグイン一覧は [docs/family.md](docs/family.md) を参照してください。

## 開発とライセンス

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` は `lint`、`typecheck`、`test`、`check:readmes`、`gate:sku08` を実行します。[Apache License 2.0](LICENSE) で公開されています（`NOTICE`、`THIRD-PARTY-NOTICES` も参照）。コミュニティプラグインであり、DeepSeek 公式とは無関係です。

<!-- automd:footer -->
<!-- /automd:footer -->
