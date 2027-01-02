# Changelog

## [Unreleased]

## [0.2.16] - 2027-01-02

- Docs: standardize the 11-language READMEs, market docs, and documentation gate.
- Release: patch version bump.

## [0.2.15] - 2026-12-27

- Compatibility: support DeepSeek Harness `0.4.0-rc.1` and Node `>=24.9.0 <25 || >=26.13.1`.

## [0.2.14] - 2026-12-24

- Compatibility: align with DeepSeek Harness 0.4.0-alpha.1 (`dsh-v0.4.0-alpha.1`); refresh devDependencies/toolchain pins, append-only peer/engines clauses, and the five-language README verification stamps.

## [0.2.13] - 2026-12-23

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.2.12] - 2026-12-21

- Maintenance release: sync the latest repository state, metadata and documentation.

## [0.2.11] - 2026-12-20

- Add v2 modules, tests and main-entry wiring.

## [0.2.10] - 2026-12-18

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.4 and refresh the README verification stamps; devDependencies/toolchain pins are aligned to 0.3.0-rc.4 (engines.dsh/peers only append >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.9] - 2026-12-15

### Fixed

- Release 0.2.9: bumped package/docs version and refreshed the five-language README npm-lag comments to point at 0.2.9; published as GitHub Release while the npm channel remains pending.
- Security, correctness, documentation, and DSH 0.3.x compatibility fixes from the 2026-12-14 audit are included in this release.

## [0.2.0] — 2026-11-13

### Breaking

- **Tool names now use underscores (`qms_*`) instead of dots.** The provider
  validates every `tools[].name` against `^[a-zA-Z0-9_-]+$`; a single dot makes
  it reject the entire `tools` array, so the 0.1.x dotted surface could register
  locally but never reach a model. All seven registered names now use `qms_`
  plus the same suffix as before: `ncr`, `batch_alias`, `impact`, `capa`, `8d`,
  `8d_check`, `capa_effectiveness` — that is, `qms_ncr`, `qms_batch_alias`,
  `qms_impact`, `qms_capa`, `qms_8d`, `qms_8d_check`, `qms_capa_effectiveness`.
  No dotted aliases or shims are kept.
- Update prompts, scripts, saved tool references and integrations to the
  underscore names. This is a breaking change to the tool surface, shipped as a
  minor bump under the 0.1.0 compatibility promise.

### Added

- `test/tool-name-wire.test.mjs`: regression test asserting every registered
  tool name matches `^[a-zA-Z0-9_-]+$`, contains no dot, and is unique.

### Changed

- Five-language READMEs, troubleshooting, docs diagrams, the quickstart sample
  and earlier release notes now use the underscore names.
- The README compatibility tables document the provider wire-name constraint and
  the 0.2.0 rename.

## [0.1.0] — 2026-11-03

### Stable

- First non-alpha release: tool names and the CLI surface are covered by a
  compatibility promise (breaking changes require a minor bump).
- Ships a quickstart sample, a one-line prompt, a permission block and real captures.

## [0.1.0] — 2026-11-01

### Security / Fixes

- Release configuration hardening: wider host peer range and a build step before publish.


### Added

- `qms_capa_effectiveness`: close-readiness review for a CAPA — state gate, overdue flag and a recurrence blocker when the NCR is a repeat, per ISO 9001:2015 10.2's effectiveness expectation. Verified by `node --test test/*.test.mjs` (13/13).

## [0.2.8] - 2026-12-13

### Changed

- Docs: the five-language README hero is now a **real tool-result-card screenshot** instead of an illustrative banner — `docs/assets/dsh-qms-capa-tool-card-2026-12-13.png`, captured with Playwright from the live DeepSeek Harness `dsh-v0.3.0-rc.1` Web UI rendering a fixture session whose tool results are this plugin's genuine `qms_ncr` / `qms_batch_alias` / `qms_impact` / `qms_capa` / `qms_capa_effectiveness` output on `samples/quickstart/input` (12 new NCRs / 3 duplicates; L-1001 → LOT-A; impact affected=2, recall=true; CAPA grade A opened; effectiveness ready=false with blocker state_not_verified). `capture.json` (new) and `screenshots.json` record the capture as `real: true` together with the session fixture, generation command, selectors, assertions and sha256. The five READMEs also gain the synced current-version line. Generated banner/flow/demo images stay in docs/assets. No code/API change.

## [0.2.7] - 2026-12-13

### Changed

- Image assets are now labelled as **Illustrative mockup** (frames rendered from real command output, not screenshots): README captions/alt text were corrected, and `capture.json`/`screenshots.json` record the illustrative flag. No code/API change.

## [0.2.6] - 2026-12-13

### Changed

- README language filenames switched from `README.<lang>.md` to `README-<lang>.md` so the npm package page selects `README.md` (npm takes the alphabetically last `README*` file). Five-language switch links, `package.json#files`, and packaging checks were updated accordingly. No code/API change.

## [0.2.5] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-rc.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-rc.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.4] - 2026-12-12

- Compatibility: verify against DeepSeek Harness 0.3.0-alpha.1 and refresh the five-language README verification stamps; declared ranges are aligned to 0.3.0-alpha.1 (engines.dsh/peers only gain >=0.3.0-0 <0.4.0-0 where the previous range did not already admit it).

## [0.2.3] - 2026-12-05

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.4 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

## [0.2.2] - 2026-11-22

### Changed

- Marketplace display metadata: icon, localized title/description, author.

## [0.2.1] - 2026-11-22

- Compatibility: declare DeepSeek Harness 0.2.3-alpha.1 support (>=0.2.3-0 <0.3.0-0 in engines.dsh and every @deepseek-ai/dsh-* peer range) and refresh README verification stamps.

### Added

- `qms_8d_check`: read-only completeness check for an 8D record — missing or too-thin D1-D8 disciplines and a `ready_to_close` verdict, aligned with the ISO 9001:2015 10.2 corrective-action expectation. Verified by `node --test test/*.test.mjs` (9/9).

## [0.1.0-alpha.8] — 2026-11-01

### Changed

- Documentation: five-language fixture/acceptance links now resolve on npm; added specific related-checker/tool links.
- Marketplace metadata: taxonomy category, archetype, domains and status; docs page now shows the same.

All notable changes to `dsh-qms-capa` are documented here. The format follows Keep a Changelog; this project uses alpha versions.

## [0.1.0-alpha.7] — 2026-11-01

### Added

- Five-language READMEs: English, 简体中文, Español, Português, हिन्दी.
- Local workflow SVG at `docs/assets/dsh-qms-capa-flow.svg`.
- Family cross-links (domain index, checker family, `perrylink-dsh-kit`), compatibility, permissions, and related-work sections.
- Standard repository files: `SECURITY.md`, `PRIVACY.md`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, and `icon.svg`.

### Changed

- README aligned with the PerryLink DSH checker/plugin family style; package remains public/synthetic, alpha, not GA.

### Maintenance

- 2026-11-01: active again — feature work, hardening and fresh evidence resumed.

## [Earlier]

Earlier alpha builds are available from npm and GitHub Releases; this file starts at the family-standard documentation wave.
