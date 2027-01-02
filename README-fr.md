# dsh-qms-capa

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (adapté au mode PTC par défaut `0.4.1-alpha.1`) · Node `^24.22.3 || >=26.13.1` · Domaine de stockage local `qms` uniquement, sans réseau ni appel de modèle
<!-- /automd:compat -->

![Capture de carte de résultat dsh-qms-capa](docs/assets/dsh-qms-capa-tool-card-2026-12-13.png)

## Présentation

`dsh-qms-capa` est un plugin local de gestion des événements qualité (NCR / CAPA / 8D) pour DeepSeek Harness. Il importe des journaux CSV NCR à 8 colonnes fixes avec déduplication sur 5 champs, résout les alias de lots MES vers des identifiants canoniques, évalue les instantanés de stock et de transit avec indicateurs de rappel et pilote les cycles CAPA et 8D avec contrôles de preuves.

## Démarrage rapide

1. Installez le plugin :

```sh
dsh plugin --profile web add dsh-qms-capa
```

### À essayer juste après l'installation

> 我有一批 NCR 不良记录，帮我入库去重，再查出这个批次在库存和途中命中了多少。

*(Exemple inclus : `samples/quickstart/input/ncrs.csv`)*

2. Configuration minimale (`cordis.patch.yml`, requiert les services hôtes `tools` et `storageDomain`) :

```yaml
- insert:
    - id: dsh-qms-capa
      name: dsh-qms-capa
```

3. Compilez et vérifiez avec l'exemple inclus :

```sh
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

Désinstallation : `dsh plugin --profile web remove dsh-qms-capa`.

## Capacités clés

- **Import et déduplication NCR** : `qms_ncr` valide l'en-tête fixe de 8 colonnes et déduplique sur `plant + material + lot + defect_code + found_date` sans écraser les enregistrements existants.
- **Alias de lot et impact double canal** : `qms_batch_alias` associe les lots MES temporaires aux IDs canoniques ; `qms_impact` analyse `stock` et `intransit` et renvoie `affected`, `recall_hint` et `evidence_sha256` (`E_QMS_IMPACT_INCOMPLETE` si l'un manque).
- **Machines d'états CAPA et 8D** : `qms_capa` attribue des échéances selon le grade (A=7, B=14, C=30 jours) et `qms_8d` gère D1–D8 en bloquant toute transition avec moins de 10 caractères de preuve (`E_QMS_EVIDENCE_MISSING`).
- **Audits de préparation en lecture seule** : `qms_8d_check` et `qms_capa_effectiveness` vérifient étapes manquantes, retards, doublons et preuves sans modifier le stockage.

## Fonctionnement

![Diagramme de flux dsh-qms-capa](docs/assets/dsh-qms-capa-flow-v5-light.svg)

`qms_ncr` déduplique les lignes CSV dans le domaine local `qms`, `qms_batch_alias` normalise les lots, `qms_impact` évalue stock et transit, puis `qms_capa` / `qms_8d` gèrent l'avancement avec contrôles en lecture seule.

![Sortie terminal quickstart dsh-qms-capa](docs/assets/quickstart.png)

## Commandes, outils et interface

Plugin d'outils côté hôte uniquement (sans commande slash, route web ni panneau UI), enregistrant 7 outils :

| Outil | Niveau de risque | Description |
|---|---|---|
| `qms_ncr` | R1 écriture locale | Importe et déduplique les lignes CSV NCR sur 5 champs normalisés |
| `qms_batch_alias` | R1 écriture locale | Définit ou résout les alias de lots temporaires en IDs canoniques |
| `qms_impact` | R0 lecture seule | Évalue les lots impactés et rappels sur stock et transit |
| `qms_capa` | R1 écriture locale | Crée, classe et fait avancer les CAPA avec échéances par grade |
| `qms_8d` | R1 écriture locale | Crée, met à jour et fait avancer D1–D8 avec contrôle de preuves |
| `qms_8d_check` | R0 lecture seule | Audite la complétude D1–D8 et `ready_to_close` |
| `qms_capa_effectiveness` | R0 lecture seule | Vérifie clôture CAPA, retards, doublons et preuves |

Schéma à 4 tables et 8 codes d'erreur dans [docs/configuration.md](docs/configuration.md).

## Configuration

Aucune clé Schemastery requise. Le répertoire de stockage dépend de `DSH_HOME` (par défaut `$DSH_HOME/storages/qms/`). Détails dans [docs/configuration.md](docs/configuration.md).

## Limites de sécurité, permissions et restrictions connues

- **100 % local et sans réseau** : Aucune connexion réseau, LLM ou MES/ERP ; les entrées restent en lecture seule et les écritures se limitent à `$DSH_HOME/storages/qms/`.
- **Contraintes d'entrée** : Exige un CSV UTF-8 à 8 colonnes anglaises (`YYYY-MM-DD`, ≤1 Mo recommandé par lot) ; pas d'OCR ni d'écrasement des doublons.
- **Périmètre de revue** : Validé sur jeux de données publics/synthétiques ; les contrôles de préparation assistent les ingénieurs qualité sans remplacer l'approbation formelle.

## Compatibilité

| Dimension | Exigence |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` (adapté au mode PTC par défaut `0.4.1-alpha.1`) |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| Services hôtes | `tools`, `storageDomain` |
| Dépendances runtime | `fflate 0.8.3`, `zod 4.6.6` |

## Extensions et usage avancé

- **Combinaison avec les vérificateurs qualité** : Associez-le à `dsh-fmea-table-check`, `dsh-ppap-check`, `dsh-spc-gbt-adapter` et `dsh-sop-sync-check`.
- **Exécutions isolées** : Pointez `DSH_HOME` vers un dossier temporaire pour rejouer des lots sans modifier votre profil actif.

## FAQ

**Pourquoi la réimportation d'une NCR en doublon avec une nouvelle `quantity` ne met-elle pas à jour l'enregistrement ?**
La déduplication sur 5 champs renvoie le `ncr_id` existant sans écrasement. Modifiez l'enregistrement existant ou importez sous une nouvelle `found_date`.

**Pourquoi `qms_impact` renvoie-t-il `E_QMS_IMPACT_INCOMPLETE` ?**
Les deux instantanés `stock` et `intransit` sont requis afin de ne jamais ignorer silencieusement l'exposition en transit.

**Pourquoi `qms_8d` ou `qms_capa` refuse-t-il de passer à l'étape suivante ?**
L'avancement exige au moins 10 caractères de preuve sur la discipline 8D ou l'étape CAPA courante (`root_cause`, `corrective`, `verified`) ; sinon `E_QMS_EVIDENCE_MISSING` est renvoyé.

## Écosystème et interopérabilité

- Utilise l'espace de noms `qms_*` et le domaine isolé `qms` (v1), en synergie avec `dsh-fmea-table-check`, `dsh-ppap-check`, `dsh-spc-gbt-adapter` et `dsh-sop-sync-check`.
- Catalogue complet dans [docs/family.md](docs/family.md).

## Développement et licence

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` exécute `lint`, `typecheck`, `test`, `check:readmes` et `gate:sku08`. Distribué sous licence [Apache License 2.0](LICENSE) (voir `NOTICE` et `THIRD-PARTY-NOTICES`). Plugin communautaire, non affilié à DeepSeek.

<!-- automd:footer -->
<!-- /automd:footer -->
