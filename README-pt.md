# dsh-qms-capa

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

<!-- automd:compat -->
DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (adaptado ao modo padrão PTC `0.4.1-alpha.1`) · Node `^24.22.3 || >=26.13.1` · Apenas domínio de armazenamento local `qms`, sem rede e sem chamadas a modelos
<!-- /automd:compat -->

![Captura do cartão de resultado dsh-qms-capa](docs/assets/dsh-qms-capa-tool-card-2026-12-13.png)

## Visão geral

`dsh-qms-capa` é um plugin local de eventos de qualidade (NCR / CAPA / 8D) para o DeepSeek Harness. Importa planilhas CSV de NCR de 8 colunas fixas com deduplicação por 5 campos, resolve aliases de lotes MES para IDs canônicos, avalia snapshots de estoque e trânsito com alertas de recall e gerencia os ciclos de CAPA e 8D com barreiras de evidência.

## Início rápido

1. Instale o plugin:

```sh
dsh plugin --profile web add dsh-qms-capa
```

### Experimente primeiro após instalar

> 我有一批 NCR 不良记录，帮我入库去重，再查出这个批次在库存和途中命中了多少。

*(Exemplo incluído: `samples/quickstart/input/ncrs.csv`)*

2. Configuração mínima (`cordis.patch.yml`, exige serviços de host `tools` e `storageDomain`):

```yaml
- insert:
    - id: dsh-qms-capa
      name: dsh-qms-capa
```

3. Compile e verifique com o exemplo incluído:

```sh
pnpm install && pnpm build
node samples/quickstart/run.mjs --check
```

Desinstalação: `dsh plugin --profile web remove dsh-qms-capa`.

## Principais recursos

- **Ingestão e deduplicação de NCR**: `qms_ncr` valida o cabeçalho fixo de 8 colunas e deduplica por `plant + material + lot + defect_code + found_date` sem sobrescrever registros existentes.
- **Aliases de lote e impacto duplo**: `qms_batch_alias` mapeia códigos temporários MES para lotes canônicos; `qms_impact` verifica snapshots `stock` e `intransit` retornando `affected`, `recall_hint` e `evidence_sha256` (`E_QMS_IMPACT_INCOMPLETE` se algum faltar).
- **Máquinas de estado CAPA e 8D**: `qms_capa` define prazos por grau (A=7, B=14, C=30 dias) e `qms_8d` controla D1–D8 bloqueando avanços com menos de 10 caracteres de evidência (`E_QMS_EVIDENCE_MISSING`).
- **Revisões de prontidão somente leitura**: `qms_8d_check` e `qms_capa_effectiveness` auditam etapas ausentes, atrasos, duplicatas e evidências sem alterar o banco local.

## Como funciona

![Diagrama de fluxo dsh-qms-capa](docs/assets/dsh-qms-capa-flow-v5-light.svg)

`qms_ncr` grava linhas deduplicadas no domínio local `qms`, `qms_batch_alias` normaliza lotes, `qms_impact` avalia estoque e trânsito e `qms_capa` / `qms_8d` conduzem as transições com auditorias somente leitura.

![Saída de terminal quickstart dsh-qms-capa](docs/assets/quickstart.png)

## Comandos, ferramentas e interface

Plugin de ferramentas somente no host (sem comandos slash, rotas web ou painéis de cliente), registrando 7 ferramentas:

| Ferramenta | Nível de risco | Descrição |
|---|---|---|
| `qms_ncr` | R1 escrita local | Importa e deduplica linhas CSV de NCR por 5 campos normalizados |
| `qms_batch_alias` | R1 escrita local | Define ou resolve aliases de lotes temporários para IDs canônicos |
| `qms_impact` | R0 somente leitura | Avalia lotes afetados e alertas de recall em estoque e trânsito |
| `qms_capa` | R1 escrita local | Cria, classifica e avança CAPA com prazos por grau |
| `qms_8d` | R1 escrita local | Cria, atualiza e avança registros D1–D8 com barreiras de evidência |
| `qms_8d_check` | R0 somente leitura | Audita integridade D1–D8 e status `ready_to_close` |
| `qms_capa_effectiveness` | R0 somente leitura | Verifica prontidão de fechamento CAPA, atrasos, duplicatas e evidências |

Veja o esquema de 4 tabelas e os 8 códigos de erro em [docs/configuration.md](docs/configuration.md).

## Configuração

Nenhuma chave Schemastery é exigida. O diretório de armazenamento é definido por `DSH_HOME` (padrão `$DSH_HOME/storages/qms/`). Consulte [docs/configuration.md](docs/configuration.md).

## Limites de segurança, permissões e limitações conhecidas

- **Somente local e sem rede**: Sem rede, LLM ou integração MES/ERP; entradas permanecem somente leitura e escritas ficam restritas a `$DSH_HOME/storages/qms/`.
- **Restrições de entrada**: Exige CSV UTF-8 de 8 colunas em inglês (`YYYY-MM-DD`, ≤1 MB recomendado por lote); sem OCR e sem sobrescrita de duplicatas.
- **Escopo de revisão**: Validado com dados públicos/sintéticos; verificações de prontidão auxiliam engenheiros da qualidade e não substituem aprovação formal.

## Compatibilidade

| Dimensão | Requisito |
|---|---|
| DeepSeek Harness | `>=0.4.0-rc.1 <0.5.0-0` (adaptado ao modo padrão PTC `0.4.1-alpha.1`) |
| Node.js | `^24.22.3 \|\| >=26.13.1` |
| Serviços de host | `tools`, `storageDomain` |
| Dependências em runtime | `fflate 0.8.3`, `zod 4.6.6` |

## Extensões e uso avançado

- **Composição de verificadores de qualidade**: Combine com `dsh-fmea-table-check`, `dsh-ppap-check`, `dsh-spc-gbt-adapter` e `dsh-sop-sync-check`.
- **Execuções isoladas**: Aponte `DSH_HOME` para uma pasta temporária para testar lotes sem afetar seu perfil ativo.

## FAQ

**Por que reimportar uma NCR duplicada com nova `quantity` não atualizou o registro?**
A deduplicação por 5 campos retorna o `ncr_id` existente sem sobrescrever. Atualize o registro existente ou importe com uma nova `found_date`.

**Por que `qms_impact` retorna `E_QMS_IMPACT_INCOMPLETE`?**
Os snapshots `stock` e `intransit` são ambos obrigatórios para evitar omissão silenciosa de lotes em trânsito.

**Por que `qms_8d` ou `qms_capa` recusa avançar para a próxima etapa?**
Avançar exige pelo menos 10 caracteres de evidência na etapa 8D ou portão CAPA atual (`root_cause`, `corrective`, `verified`); caso contrário retorna `E_QMS_EVIDENCE_MISSING`.

## Ecossistema e interoperabilidade

- Usa o namespace `qms_*` e o domínio isolado `qms` (v1), integrando-se com `dsh-fmea-table-check`, `dsh-ppap-check`, `dsh-spc-gbt-adapter` e `dsh-sop-sync-check`.
- Veja o catálogo completo em [docs/family.md](docs/family.md).

## Desenvolvimento e licença

```sh
pnpm install --frozen-lockfile
pnpm run check
pnpm run build
node samples/quickstart/run.mjs --check
```

`pnpm run check` executa `lint`, `typecheck`, `test`, `check:readmes` e `gate:sku08`. Licenciado sob [Apache License 2.0](LICENSE) (veja `NOTICE` e `THIRD-PARTY-NOTICES`). Plugin comunitário, sem afiliação com a DeepSeek.

<!-- automd:footer -->
<!-- /automd:footer -->
