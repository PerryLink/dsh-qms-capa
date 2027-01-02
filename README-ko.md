# dsh-qms-capa

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (`0.4.1-alpha.1` PTC 기본 모드 지원) · Node `^24.22.3 || >=26.13.1` · 로컬 `qms` 스토리지 도메인 전용, 네트워크 요청·모델 호출 없음
<!-- /automd:compat -->

![dsh-qms-capa 도구 결과 카드 스크린샷](docs/assets/dsh-qms-capa-tool-card-2026-12-13.png)

## 개요

`dsh-qms-capa`는 DeepSeek Harness용 로컬 품질 이벤트(NCR / CAPA / 8D) 관리 플러그인입니다. 고정 8열 NCR CSV 대장을 5개 정규화 필드로 중복 제거해 저장하고, MES 임시 로트 번호를 정식 배치 ID로 해석하며, 재고 및 운송 중 스냅샷으로 영향 배치와 리콜 힌트를 평가하고, 증거 게이트를 거쳐 CAPA 및 8D 수명주기를 관리합니다.

## 빠른 시작

1. 플러그인 설치:

```sh
dsh plugin --profile web add dsh-qms-capa
```

### 설치 후 첫 실행 예시

> 我有一批 NCR 不良记录，帮我入库去重，再查出这个批次在库存和途中命中了多少。

*(내장 샘플: `samples/quickstart/input/ncrs.csv`)*

2. 최소 구성(`cordis.patch.yml`, 호스트에 `tools` 및 `storageDomain` 서비스 필요):

```yaml
- insert:
    - id: dsh-qms-capa
      name: dsh-qms-capa
```

3. 빌드 및 내장 샘플 검증:

```sh
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

제거 명령: `dsh plugin --profile web remove dsh-qms-capa`.

## 핵심 기능

- **NCR 적재 및 중복 제거**: `qms_ncr`가 고정 8열 헤더와 필수 5개 필드를 검증하고 `plant + material + lot + defect_code + found_date` 기준으로 중복을 제거하며 기존 레코드를 덮어쓰지 않습니다.
- **배치 별칭 및 이중 채널 영향 평가**: `qms_batch_alias`로 임시 로트를 정식 ID로 매핑하고 `qms_impact`가 `stock`과 `intransit` 스냅샷을 함께 검사해 `affected`, `recall_hint`, `evidence_sha256`를 반환합니다(한쪽 누락 시 `E_QMS_IMPACT_INCOMPLETE`).
- **CAPA 및 8D 상태 머신**: `qms_capa`는 A/B/C 등급별 7/14/30일 기한을 자동 계산하며, `qms_8d`는 D1–D8 단계에서 증거가 10자 미만이면 `E_QMS_EVIDENCE_MISSING`으로 진행을 차단합니다.
- **읽기 전용 준비도 점검**: `qms_8d_check`와 `qms_capa_effectiveness`가 누락 단계, 기한 초과, 중복, 증거 완전성을 저장소 변경 없이 점검합니다.

## 작동 방식

![dsh-qms-capa 워크플로 다이어그램](docs/assets/dsh-qms-capa-flow-v5-light.svg)

`qms_ncr`로 중복 제거 적재한 데이터를 `qms_batch_alias`로 정규화하고 `qms_impact`로 재고/운송 중 스냅샷을 평가한 뒤 CAPA/8D 상태 전환 및 읽기 전용 점검으로 이어집니다.

![dsh-qms-capa quickstart 터미널 출력](docs/assets/quickstart.png)

## 명령, 도구 및 UI

슬래시 명령·웹 라우트·클라이언트 UI 슬롯 없는 호스트 전용 플러그인으로 7개 도구를 등록합니다.

| 도구 | 위험 등급 | 설명 |
|---|---|---|
| `qms_ncr` | R1 로컬 쓰기 | 고정 8열 NCR CSV 행을 5개 필드 기준으로 중복 제거 적재 |
| `qms_batch_alias` | R1 로컬 쓰기 | 임시 로트 별칭 설정 및 정식 배치 ID 해석 |
| `qms_impact` | R0 읽기 전용 | 재고/운송 중 스냅샷 기반 영향 배치 및 리콜 힌트 평가 |
| `qms_capa` | R1 로컬 쓰기 | CAPA 생성, 등급별 기한 산정 및 상태 전환 |
| `qms_8d` | R1 로컬 쓰기 | 증거 게이트 기반 D1–D8 생성·갱신·단계 전환 |
| `qms_8d_check` | R0 읽기 전용 | D1–D8 누락·증거 부족 및 `ready_to_close` 점검 |
| `qms_capa_effectiveness` | R0 읽기 전용 | CAPA 종료 조건, 기한 초과, 중복 및 증거 완전성 감사 |

4개 테이블 스키마와 8개 오류 코드는 [docs/configuration.md](docs/configuration.md)를 참고하세요.

## 구성

Schemastery 구성 키는 필요하지 않습니다. 저장 경로는 환경 변수 `DSH_HOME`에 의해 결정됩니다(기본값 `$DSH_HOME/storages/qms/`). 자세한 내용은 [docs/configuration.md](docs/configuration.md)를 확인하세요.

## 보안 경계, 권한 및 알려진 제한 사항

- **완전 로컬·무네트워크**: 네트워크·외부 모델·MES/ERP 연결 없이 동작하며 쓰기는 `$DSH_HOME/storages/qms/`로 제한됩니다.
- **입력 제약**: 고정 8열 영문 헤더 UTF-8 CSV(`YYYY-MM-DD`, 배치당 ≤1 MB 권장)가 필요합니다. OCR 미지원, 중복 행은 덮어쓰지 않습니다.
- **검토 범위**: 공개/합성 픽스처로 검증되었으며 준비도 점검 도구는 품질 엔지니어의 공식 승인을 대체하지 않습니다.

## 호환성

| 항목 | 요구 사항 |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` (`0.4.1-alpha.1` PTC 기본 모드 지원) |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| 호스트 서비스 | `tools`, `storageDomain` |
| 런타임 의존성 | `fflate 0.8.3`, `zod 4.6.6` |

## 확장 및 고급 활용

- **품질 점검 연계**: `dsh-fmea-table-check`, `dsh-ppap-check`, `dsh-spc-gbt-adapter`, `dsh-sop-sync-check`와 연계해 상위 품질 문서를 점검할 수 있습니다.
- **격리 테스트 실행**: `DSH_HOME`을 임시 디렉터리로 지정해 운영 프로필에 영향 없이 배치 리플레이를 테스트할 수 있습니다.

## FAQ

**중복 NCR의 `quantity`를 바꿔 재적재했는데 갱신되지 않는 이유는?**
5개 정규화 키로 중복 일치 시 기존 `ncr_id`를 반환하고 덮어쓰지 않습니다. 기존 레코드를 수정하거나 새 `found_date`로 적재하세요.

**`qms_impact`가 `E_QMS_IMPACT_INCOMPLETE` 오류를 반환하는 이유는?**
운송 중 리스크 누락을 막기 위해 `stock`과 `intransit` 두 스냅샷이 모두 필요하며 하나라도 없으면 fail-closed로 거부합니다.

**`qms_8d`나 `qms_capa`가 다음 단계 진행을 거부하는 이유는?**
현재 단계(`root_cause` / `corrective` / `verified` 등)의 증거가 10자 미만이면 `E_QMS_EVIDENCE_MISSING`이 발생합니다.

## 생태계 및 상호운용성

- `qms_*` 네임스페이스와 독립된 `qms`(v1) 스토리지 도메인을 사용하며 `dsh-fmea-table-check`, `dsh-ppap-check`, `dsh-spc-gbt-adapter`, `dsh-sop-sync-check`와 연동됩니다.
- 전체 플러그인 목록은 [docs/family.md](docs/family.md)에서 확인할 수 있습니다.

## 개발 및 라이선스

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check`는 `lint`, `typecheck`, `test`, `check:readmes`, `gate:sku08`를 실행합니다. [Apache License 2.0](LICENSE) 라이선스로 공개됩니다(`NOTICE`, `THIRD-PARTY-NOTICES` 참조). 커뮤니티 플러그인이며 DeepSeek 공식과 무관합니다.

<!-- automd:footer -->
<!-- /automd:footer -->
