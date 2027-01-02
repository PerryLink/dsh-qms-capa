# dsh-qms-capa

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (angepasst an den Standard-PTC-Modus `0.4.1-alpha.1`) · Node `^24.22.3 || >=26.13.1` · Nur lokale `qms`-Speicherdomäne, kein Netzwerk, keine Modellaufrufe
<!-- /automd:compat -->

![dsh-qms-capa Tool-Ergebniskarte](docs/assets/dsh-qms-capa-tool-card-2026-12-13.png)

## Überblick

`dsh-qms-capa` ist ein lokales Qualitätsereignis-Plugin (NCR / CAPA / 8D) für DeepSeek Harness. Es importiert feste 8-spaltige NCR-CSV-Listen mit 5-Feld-Deduplizierung, löst temporäre MES-Chargenaliase in kanonische Chargen-IDs auf, bewertet Bestands- und Transit-Snapshots samt Rückrufhinweisen und steuert CAPA- und 8D-Lebenszyklen über Nachweis-Gates.

## Schnellstart

1. Plugin installieren:

```sh
dsh plugin --profile web add dsh-qms-capa
```

### Direkt nach der Installation testen

> 我有一批 NCR 不良记录，帮我入库去重，再查出这个批次在库存和途中命中了多少。

*(Mitgeliefertes Beispiel: `samples/quickstart/input/ncrs.csv`)*

2. Minimalkonfiguration (`cordis.patch.yml`, erfordert Host-Dienste `tools` und `storageDomain`):

```yaml
- insert:
    - id: dsh-qms-capa
      name: dsh-qms-capa
```

3. Bauen und mit dem Beispiel prüfen:

```sh
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

Deinstallation: `dsh plugin --profile web remove dsh-qms-capa`.

## Kernfunktionen

- **NCR-Import & Deduplizierung**: `qms_ncr` prüft den festen 8-Spalten-Header und dedupliziert anhand von `plant + material + lot + defect_code + found_date`, ohne bestehende Datensätze zu überschreiben.
- **Chargenaliase & Dual-Impact-Analyse**: `qms_batch_alias` ordnet temporäre MES-Lose kanonischen IDs zu; `qms_impact` prüft `stock`- und `intransit`-Snapshots und liefert `affected`, `recall_hint` und `evidence_sha256` (`E_QMS_IMPACT_INCOMPLETE` bei fehlendem Snapshot).
- **CAPA- & 8D-Zustandsautomaten**: `qms_capa` berechnet Fristen nach Klasse (A=7, B=14, C=30 Tage) und `qms_8d` prüft D1–D8 mit mindestens 10 Zeichen Nachweis (`E_QMS_EVIDENCE_MISSING`).
- **Nur-Lese-Reifegradprüfungen**: `qms_8d_check` und `qms_capa_effectiveness` prüfen fehlende Schritte, Überfälligkeiten, Duplikate und Nachweise ohne Schreibzugriff.

## Funktionsweise

![dsh-qms-capa Ablaufdiagramm](docs/assets/dsh-qms-capa-flow-v5-light.svg)

`qms_ncr` speichert deduplizierte Zeilen in der lokalen `qms`-Domäne, `qms_batch_alias` normalisiert Chargen, `qms_impact` bewertet Bestand/Transit und `qms_capa` / `qms_8d` führen Zustandsübergänge mit schreibgeschützten Audits.

![dsh-qms-capa Quickstart-Ausgabe](docs/assets/quickstart.png)

## Befehle, Tools und Oberfläche

Host-Tool-Plugin ohne Slash-Befehle, Web-Routen oder Client-UI-Slots; registriert 7 Tools:

| Tool | Risikostufe | Beschreibung |
|---|---|---|
| `qms_ncr` | R1 lokal schreibend | Importiert und dedupliziert NCR-CSV-Zeilen über 5 normalisierte Felder |
| `qms_batch_alias` | R1 lokal schreibend | Setzt oder löst temporäre Chargenaliase auf kanonische IDs auf |
| `qms_impact` | R0 nur lesend | Bewertet betroffene Chargen und Rückrufhinweise über Bestand und Transit |
| `qms_capa` | R1 lokal schreibend | Erstellt, klassifiziert und treibt CAPA mit klassenbasierten Fristen voran |
| `qms_8d` | R1 lokal schreibend | Erstellt, aktualisiert und steuert D1–D8 mit Nachweis-Gates |
| `qms_8d_check` | R0 nur lesend | Prüft D1–D8-Vollständigkeit und `ready_to_close` |
| `qms_capa_effectiveness` | R0 nur lesend | Prüft CAPA-Abschlussreife, Überfälligkeiten, Duplikate und Nachweise |

4-Tabellen-Schema und 8 Fehlercodes siehe [docs/configuration.md](docs/configuration.md).

## Konfiguration

Keine Schemastery-Konfigurationsschlüssel erforderlich. Der Speicherpfad richtet sich nach `DSH_HOME` (Standard `$DSH_HOME/storages/qms/`). Details in [docs/configuration.md](docs/configuration.md).

## Sicherheitsgrenzen, Berechtigungen und bekannte Einschränkungen

- **Lokal & ohne Netzwerk**: Keine Netzwerk-, LLM- oder MES/ERP-Verbindungen; Eingaben bleiben schreibgeschützt, Schreibvorgänge bleiben in `$DSH_HOME/storages/qms/`.
- **Eingabebeschränkungen**: Erfordert festen 8-spaltigen englischen UTF-8-CSV-Header (`YYYY-MM-DD`, ≤1 MB empfohlen pro Batch); kein OCR, kein Überschreiben von Duplikaten.
- **Prüfumfang**: An öffentlichen/synthetischen Fixtures validiert; Reifegradprüfungen unterstützen Qualitätsingenieure und ersetzen keine formale Freigabe.

## Kompatibilität

| Dimension | Anforderung |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` (angepasst an den Standard-PTC-Modus `0.4.1-alpha.1`) |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| Host-Dienste | `tools`, `storageDomain` |
| Laufzeitabhängigkeiten | `fflate 0.8.3`, `zod 4.6.6` |

## Erweiterungen und fortgeschrittene Nutzung

- **Kombination mit Qualitätsprüfern**: Zusammen mit `dsh-fmea-table-check`, `dsh-ppap-check`, `dsh-spc-gbt-adapter` und `dsh-sop-sync-check` einsetzbar.
- **Isolierte Testläufe**: `DSH_HOME` auf ein temporäres Verzeichnis setzen, um Batches ohne Einfluss auf das Produktivprofil zu testen.

## FAQ

**Warum aktualisiert ein erneuter Import einer doppelten NCR mit neuer `quantity` den Datensatz nicht?**
Die 5-Feld-Deduplizierung gibt die bestehende `ncr_id` unverändert zurück. Aktualisieren Sie den Datensatz oder importieren Sie mit neuem `found_date`.

**Warum meldet `qms_impact` den Fehler `E_QMS_IMPACT_INCOMPLETE`?**
Sowohl `stock`- als auch `intransit`-Snapshots sind Pflicht, damit Transitrisiken niemals stillschweigend übergangen werden.

**Warum blockieren `qms_8d` oder `qms_capa` den Übergang zum nächsten Schritt?**
Mindestens 10 Zeichen Nachweis sind für die aktuelle 8D-Disziplin bzw. CAPA-Stufe (`root_cause`, `corrective`, `verified`) erforderlich; sonst erfolgt `E_QMS_EVIDENCE_MISSING`.

## Ökosystem und Interoperabilität

- Nutzt den Namensraum `qms_*` und die isolierte Speicherdomäne `qms` (v1) und ergänzt `dsh-fmea-table-check`, `dsh-ppap-check`, `dsh-spc-gbt-adapter` sowie `dsh-sop-sync-check`.
- Gesamtkatalog in [docs/family.md](docs/family.md).

## Entwicklung und Lizenz

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` führt `lint`, `typecheck`, `test`, `check:readmes` und `gate:sku08` aus. Lizenziert unter [Apache License 2.0](LICENSE) (siehe auch `NOTICE` und `THIRD-PARTY-NOTICES`). Community-Plugin, nicht mit DeepSeek verbunden.

<!-- automd:footer -->
<!-- /automd:footer -->
